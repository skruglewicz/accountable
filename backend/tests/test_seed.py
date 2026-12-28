"""The sample data against R42 to R44, the reset, and the large set used to test speed."""

import os
import subprocess
import sys
from collections import Counter
from datetime import date, timedelta
from pathlib import Path

import large_data
import pytest
from app import sample_data, seed
from app.db import (
    OPEN_STAGES,
    STAGES,
    STATUSES,
    activities,
    contacts,
    deals,
    metadata,
    open_database,
    organizations,
    stage_changes,
)
from app.rules import USUAL_PROBABILITY
from conftest import TODAY
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

# The first and last day of a month, a leap day, and the days around a new year.
DAYS = [TODAY, date(2027, 1, 1), date(2027, 1, 2), date(2027, 3, 31), date(2028, 2, 29), date(2026, 12, 31)]


@pytest.fixture(params=DAYS, ids=str)
def today(request):
    return request.param


@pytest.fixture
def rows(today):
    return sample_data.rows(today)


def day_of(moment):
    return moment.astimezone().date()


def last_12_months(today):
    months = [(today.year, today.month)]
    while len(months) < 12:
        year, month = months[-1]
        months.append((year, month - 1) if month > 1 else (year - 1, 12))
    return set(months)


def test_how_much_there_is(rows):
    assert len(rows[organizations]) == 25
    assert len({row["industry"] for row in rows[organizations]}) >= 6
    assert (len(rows[contacts]), len(rows[deals]), len(rows[activities])) == (60, 70, 150)
    assert all(5_000 <= deal["value"] <= 100_000 for deal in rows[deals])


def test_every_status_and_stage_is_there(rows):
    assert {contact["status"] for contact in rows[contacts]} == set(STATUSES)
    assert {deal["stage"] for deal in rows[deals]} == set(STAGES)


def test_wins_in_each_of_the_last_12_months_and_losses_from_different_stages(rows, today):
    won = {(d["close_date"].year, d["close_date"].month) for d in rows[deals] if d["stage"] == "Won"}
    assert won == last_12_months(today)
    assert {change["from_stage"] for change in rows[stage_changes] if change["to_stage"] == "Lost"} == set(OPEN_STAGES)


def test_open_deals_close_over_the_next_three_months_and_a_few_are_late(rows, today):
    ahead = [(deal["close_date"] - today).days for deal in rows[deals] if deal["stage"] in OPEN_STAGES]
    assert 4 <= sum(days < 0 for days in ahead) <= 6
    assert max(ahead) <= 92
    for start in (0, 31, 62):
        assert any(start <= days <= start + 30 for days in ahead)


def test_follow_ups_are_overdue_due_today_due_soon_and_done(rows, today):
    due = [(a["follow_up_date"] - today).days for a in rows[activities] if a["follow_up_date"] and not a["done_at"]]
    assert sum(days < 0 for days in due) >= 3
    assert due.count(0) >= 1
    assert sum(1 <= days <= 14 for days in due) >= 5
    assert sum(a["done_at"] is not None for a in rows[activities]) >= 10


def test_stage_histories_agree_with_each_deal(rows, today):
    history = {deal["id"]: [] for deal in rows[deals]}
    for change in rows[stage_changes]:
        history[change["deal_id"]].append(change)
    for deal in rows[deals]:
        changes = history[deal["id"]]
        reached = ["New"]
        at = deal["created_at"]
        for change in changes:
            assert change["from_stage"] == reached[-1]
            assert at < change["changed_at"]
            reached.append(change["to_stage"])
            at = change["changed_at"]
        assert deal["stage"] == reached[-1]
        assert day_of(at) <= today
        furthest = max((stage for stage in reached if stage in OPEN_STAGES), key=OPEN_STAGES.index)
        assert deal["furthest_stage"] == furthest
        if deal["stage"] in ("Won", "Lost"):
            assert deal["probability"] == USUAL_PROBABILITY[deal["stage"]]
            assert deal["close_date"] == day_of(at) <= today


def test_nothing_happens_in_the_future_or_before_its_deal(rows, today):
    created = {deal["id"]: deal["created_at"] for deal in rows[deals]}
    for activity in rows[activities]:
        assert day_of(activity["occurred_at"]) < today
        if activity["deal_id"]:
            assert activity["occurred_at"] >= created[activity["deal_id"]]
        if activity["follow_up_date"]:
            assert activity["follow_up_date"] >= day_of(activity["occurred_at"])
        if activity["done_at"]:
            assert activity["occurred_at"] <= activity["done_at"]
            assert day_of(activity["done_at"]) < today


def test_people_and_deals_make_sense_together(rows):
    status = {contact["id"]: contact["status"] for contact in rows[contacts]}
    employer = {contact["id"]: contact["organization_id"] for contact in rows[contacts]}
    for deal in rows[deals]:
        if deal["contact_id"]:
            assert employer[deal["contact_id"]] == deal["organization_id"], deal["name"]
            if deal["stage"] == "Won":
                assert status[deal["contact_id"]] == "customer", deal["name"]
    winners = {deal["contact_id"] for deal in rows[deals] if deal["stage"] == "Won"}
    assert {contact for contact in status if status[contact] == "customer"} <= winners


def test_places_run_from_the_top_of_each_column(rows):
    for stage in STAGES:
        places = [deal["position"] for deal in rows[deals] if deal["stage"] == stage]
        assert sorted(places) == list(range(len(places)))


def test_names_are_different_and_addresses_are_examples(rows):
    for table in (organizations, contacts, deals):
        name, times = Counter(row["name"] for row in rows[table]).most_common(1)[0]
        assert times == 1, name
    assert all(
        row["website"].startswith("https://") and row["website"].endswith(".example.com") for row in rows[organizations]
    )
    assert all(contact["email"].endswith("example.com") for contact in rows[contacts])
    assert len({contact["email"] for contact in rows[contacts]}) == 60


def test_the_data_is_the_same_on_every_load_apart_from_its_dates():
    def without_dates(rows):
        return {
            table.name: [{k: v for k, v in row.items() if not isinstance(v, date)} for row in found]
            for table, found in rows.items()
        }

    assert sample_data.rows(TODAY) == sample_data.rows(TODAY)
    assert without_dates(sample_data.rows(TODAY)) == without_dates(sample_data.rows(TODAY + timedelta(days=100)))


def stored(engine):
    with engine.connect() as conn:
        return {
            table.name: conn.execute(select(table).order_by(table.c.id)).mappings().all()
            for table in metadata.sorted_tables
        }


def names(client):
    return [row["name"] for row in client.get("/api/organizations").json()]


def run_seed(settings):
    env = os.environ | {"ACCOUNTABLE_DB": str(settings.database), "ACCOUNTABLE_TODAY": TODAY.isoformat()}
    return subprocess.run(
        [sys.executable, "-m", "app.seed"],
        cwd=Path(seed.__file__).parents[1],
        env=env,
        text=True,
        capture_output=True,
        check=False,
    )


def test_npm_run_seed_works_while_the_app_is_running(start, settings):
    with start() as client:
        original = names(client)
        client.delete("/api/organizations/1")
        client.post("/api/organizations", json={"name": "Made by hand"})
        assert names(client) != original
        done = run_seed(settings)
        assert (done.returncode, done.stderr) == (0, "")
        assert names(client) == original
        assert client.post("/api/organizations", json={"name": "After the reset"}).status_code == 201


def test_npm_run_seed_works_with_the_app_stopped(start, settings):
    done = run_seed(settings)
    assert (done.returncode, done.stderr) == (0, "")
    with start() as client:
        assert len(names(client)) == 25


def test_a_reset_that_fails_keeps_the_old_records(settings, monkeypatch):
    engine = open_database(settings.database)
    seed.reset(engine, TODAY)
    before = stored(engine)
    rows = sample_data.rows(TODAY)
    monkeypatch.setattr(sample_data, "rows", lambda today: rows | {stage_changes: [{"deal_id": 9999}]})
    with pytest.raises(IntegrityError):
        seed.reset(engine, TODAY)
    assert stored(engine) == before
    engine.dispose()


def test_the_large_set_has_1000_of_each_kind(settings, start):
    engine = open_database(settings.database)
    large_data.load(engine, TODAY)
    engine.dispose()
    with start() as client:
        for kind in ("organizations", "contacts", "deals"):
            assert len(client.get(f"/api/{kind}").json()) == 1000
        with client.app.state.engine.connect() as conn:
            assert len(conn.execute(select(activities)).all()) == 1000
        assert {deal["stage"] for deal in client.get("/api/deals").json()} == set(STAGES)
        moved = client.post("/api/deals/1/move", json={"stage": "Won"})
        assert moved.status_code == 200

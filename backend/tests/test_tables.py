"""The limits and links the database itself enforces, whatever the code above it does."""

from datetime import UTC, date, datetime

import pytest
from app.db import activities, contacts, deals, metadata, open_database, organizations, stage_changes
from sqlalchemy import delete, insert, select
from sqlalchemy.exc import IntegrityError

NOON = datetime(2026, 12, 26, 12, tzinfo=UTC)
DEAL = {
    "name": "Deal",
    "stage": "New",
    "value": 5000,
    "probability": 10,
    "close_date": date(2027, 1, 31),
    "position": 0,
    "furthest_stage": "New",
}
NOTE = {"type": "note", "description": "Hello", "occurred_at": NOON}


@pytest.fixture
def conn(settings):
    engine = open_database(settings.database)
    with engine.connect() as conn:
        metadata.create_all(conn)
        conn.execute(insert(organizations).values(id=1, name="Org"))
        conn.execute(insert(contacts).values(id=1, name="Contact", status="lead", organization_id=1))
        conn.execute(insert(deals).values(id=1, organization_id=1, contact_id=1, **DEAL))
        yield conn
    engine.dispose()


@pytest.mark.parametrize(
    ("table", "values"),
    [
        (organizations, {"name": "  "}),
        (contacts, {"name": "", "status": "lead"}),
        (contacts, {"name": "C", "status": "friend"}),
        (contacts, {"name": "C", "status": "lead", "organization_id": 99}),
        (deals, DEAL | {"name": " "}),
        (deals, DEAL | {"stage": "Maybe"}),
        (deals, DEAL | {"value": -1}),
        (deals, DEAL | {"probability": -1}),
        (deals, DEAL | {"probability": 101}),
        (deals, DEAL | {"stage": "Won", "probability": 60}),
        (deals, DEAL | {"stage": "Lost", "probability": 10}),
        (deals, DEAL | {"furthest_stage": "Won"}),
        (deals, DEAL | {"position": -1}),
        (deals, DEAL | {"contact_id": 99}),
        (activities, NOTE),
        (activities, NOTE | {"contact_id": 1, "deal_id": 1}),
        (activities, NOTE | {"contact_id": 1, "type": "fax"}),
        (activities, NOTE | {"contact_id": 1, "description": " "}),
        (activities, NOTE | {"contact_id": 1, "done_at": NOON}),
        (stage_changes, {"deal_id": 1, "from_stage": "New", "to_stage": "New", "changed_at": NOON}),
        (stage_changes, {"deal_id": 1, "from_stage": "New", "to_stage": "Maybe", "changed_at": NOON}),
        (stage_changes, {"deal_id": 99, "from_stage": "New", "to_stage": "Won", "changed_at": NOON}),
    ],
)
def test_bad_rows_are_refused(conn, table, values):
    with pytest.raises(IntegrityError):
        conn.execute(insert(table).values(**values))


def test_deleting_an_organization_keeps_its_contacts_and_deals(conn):
    conn.execute(delete(organizations))
    assert conn.execute(select(contacts.c.id, contacts.c.organization_id)).all() == [(1, None)]
    assert conn.execute(select(deals.c.id, deals.c.organization_id)).all() == [(1, None)]


def test_deleting_a_contact_keeps_the_deal_and_removes_the_contacts_activities(conn):
    conn.execute(insert(activities).values(id=1, contact_id=1, **NOTE))
    conn.execute(insert(activities).values(id=2, deal_id=1, **NOTE))
    conn.execute(delete(contacts))
    assert conn.execute(select(deals.c.id, deals.c.contact_id)).all() == [(1, None)]
    assert conn.scalars(select(activities.c.id)).all() == [2]


def test_deleting_a_deal_removes_its_activities_and_stage_changes(conn):
    conn.execute(insert(activities).values(deal_id=1, **NOTE))
    conn.execute(insert(stage_changes).values(deal_id=1, from_stage="New", to_stage="Won", changed_at=NOON))
    conn.execute(delete(deals))
    assert conn.execute(select(activities)).all() == []
    assert conn.execute(select(stage_changes)).all() == []


def test_a_deleted_records_id_is_not_used_again(conn):
    """Otherwise a bookmark to a deleted record would open a different one."""
    conn.execute(delete(organizations))
    assert conn.execute(insert(organizations).values(name="Next")).inserted_primary_key == (2,)


def test_moments_come_back_in_utc(conn):
    conn.execute(insert(activities).values(contact_id=1, **NOTE))
    assert conn.scalar(select(activities.c.occurred_at)) == NOON
    assert conn.scalar(select(organizations.c.created_at)).tzinfo is UTC


def test_a_moment_without_a_time_zone_is_refused(conn):
    with pytest.raises(Exception, match="time zone"):
        conn.execute(insert(activities).values(contact_id=1, **NOTE | {"occurred_at": datetime(2026, 12, 26)}))

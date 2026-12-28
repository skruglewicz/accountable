from datetime import date

import pytest
from app import config, sample_data, seed
from app.db import activities, contacts, deals, metadata, open_database, organizations, stage_changes
from conftest import TODAY, fingerprint
from sqlalchemy import delete, func, insert, inspect, select
from sqlalchemy.exc import IntegrityError

RECORDS = [organizations, contacts, deals, activities, stage_changes]


@pytest.fixture
def database(settings):
    engine = open_database(settings.database)
    yield engine
    engine.dispose()


def count(engine, table):
    with engine.connect() as conn:
        return conn.scalar(select(func.count()).select_from(table))


def test_a_new_database_is_created_and_filled(start, database):
    with start():
        assert set(inspect(database).get_table_names()) >= {table.name for table in RECORDS}
        for table in RECORDS:
            assert count(database, table) > 0, table.name


def test_an_existing_database_is_left_alone(start, settings):
    with start():
        pass
    before = fingerprint(settings.database)
    with start():
        pass
    assert fingerprint(settings.database) == before


def test_a_database_emptied_by_hand_is_not_filled_again(start, database):
    with start(), database.begin() as conn:
        for table in reversed(metadata.sorted_tables):
            conn.execute(delete(table))
    with start():
        assert count(database, organizations) == 0


def test_changes_survive_a_restart(start, database):
    with start(), database.begin() as conn:
        conn.execute(insert(organizations).values(name="Made by hand"))
    with start(), database.connect() as conn:
        assert "Made by hand" in conn.scalars(select(organizations.c.name)).all()


def test_a_first_start_that_fails_leaves_nothing_behind(start, database, monkeypatch):
    rows = sample_data.rows

    def broken(today):
        return rows(today) | {deals: [{"name": "No stage or value"}]}

    monkeypatch.setattr(sample_data, "rows", broken)
    with pytest.raises(IntegrityError), start():
        pass
    assert inspect(database).get_table_names() == []

    monkeypatch.setattr(sample_data, "rows", rows)
    with start():
        assert count(database, organizations) > 0


def test_reset_brings_the_sample_data_back(start, database):
    with start():
        with database.connect() as conn:
            before = conn.execute(select(organizations.c.id, organizations.c.name)).all()
        with database.begin() as conn:
            conn.execute(delete(organizations))
            conn.execute(insert(organizations).values(name="Made by hand"))
        seed.reset(database, TODAY)
        with database.connect() as conn:
            assert conn.execute(select(organizations.c.id, organizations.c.name)).all() == before


@pytest.mark.parametrize("host", ["127.0.0.1", "127.0.0.1:5173", "localhost:5173"])
def test_this_computer_is_answered(start, host):
    with start() as client:
        assert client.get("/api/openapi.json", headers={"host": host}).status_code == 200


@pytest.mark.parametrize("host", ["accountable.example.com", "192.168.1.20:8000", "127.0.0.1.example.com"])
def test_other_host_names_are_refused(start, host):
    with start() as client:
        assert client.get("/api/openapi.json", headers={"host": host}).status_code == 400


def test_the_server_listens_only_on_this_computer():
    assert config.HOST == "127.0.0.1"


def test_settings_come_from_the_environment(tmp_path):
    settings = config.load_settings(
        {"ACCOUNTABLE_DB": str(tmp_path / "x.db"), "ACCOUNTABLE_API_PORT": "8123", "ACCOUNTABLE_TODAY": "2026-02-28"}
    )
    assert settings.database == tmp_path / "x.db"
    assert settings.api_port == 8123
    assert settings.today() == date(2026, 2, 28)


def test_settings_without_an_environment():
    settings = config.load_settings({})
    assert settings.database == config.DEFAULT_DATABASE
    assert settings.api_port == 8000
    assert settings.today() == date.today()

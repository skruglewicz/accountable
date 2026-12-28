import hashlib
import os
from dataclasses import replace
from datetime import date
from pathlib import Path
from typing import cast

import pytest
from app import config
from app.db import metadata, open_database
from app.main import create_app
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import select

# Nothing in the tests may open the real database, even by mistake.
os.environ.pop("ACCOUNTABLE_DB", None)

TODAY = date(2026, 12, 26)


def fingerprint(file: Path) -> tuple[int, str] | None:
    """When the file last changed and a hash of what's in it, or None if there's no file."""
    if not file.exists():
        return None
    return file.stat().st_mtime_ns, hashlib.sha256(file.read_bytes()).hexdigest()


@pytest.fixture(scope="session", autouse=True)
def real_database_unchanged():
    before = fingerprint(config.DEFAULT_DATABASE)
    yield
    assert fingerprint(config.DEFAULT_DATABASE) == before, "The tests changed the real database"


@pytest.fixture
def settings(tmp_path):
    return config.Settings(database=tmp_path / "data" / "test.db", fixed_today=TODAY)


@pytest.fixture
def start(settings):
    """Starts the app on the test's own database. Use it in a `with` block; leaving it stops the app."""

    def _start():
        return TestClient(create_app(settings), base_url="http://127.0.0.1")

    return _start


class Api:
    """The running app on a database with no records, with short ways to add and read them."""

    def __init__(self, client: TestClient):
        self.client = client
        self.app = cast(FastAPI, client.app)

    @property
    def engine(self):
        return self.app.state.engine

    def set_today(self, today: date):
        self.app.state.settings = replace(self.app.state.settings, fixed_today=today)

    def request(self, method: str, path: str, status: int = 200, /, **json):
        reply = (
            self.client.request(method, f"/api{path}", json=json)
            if json
            else self.client.request(method, f"/api{path}")
        )
        assert reply.status_code == status, reply.text
        return reply.json() if reply.content else None

    def get(self, path, status=200):
        return self.request("GET", path, status)

    def post(self, path, status=201, /, **json):
        return self.request("POST", path, status, **json)

    def patch(self, path, status=200, /, **json):
        return self.request("PATCH", path, status, **json)

    def delete(self, path, status=204):
        return self.request("DELETE", path, status)

    def organization(self, **values):
        return self.post("/organizations", **{"name": "Tarn Logistics"} | values)

    def contact(self, **values):
        return self.post("/contacts", **{"name": "Priya Shah"} | values)

    def deal(self, **values):
        return self.post("/deals", **{"name": "Network upgrade", "value": 10000, "close_date": "2027-01-31"} | values)

    def activity(self, **values):
        return self.post("/activities", **{"type": "note", "description": "Budget agreed"} | values)

    def column(self, stage):
        """The names of a column's deals, from top to bottom."""
        found = sorted((deal["position"], deal["name"]) for deal in self.get("/deals") if deal["stage"] == stage)
        return [name for _, name in found]

    def everything(self):
        """Every row of every table, to show that nothing changed."""
        with self.engine.connect() as conn:
            return {
                table.name: conn.execute(select(table).order_by(table.c.id)).all() for table in metadata.sorted_tables
            }


@pytest.fixture
def api(settings, start):
    engine = open_database(settings.database)
    metadata.create_all(engine)
    engine.dispose()
    with start() as client:
        yield Api(client)

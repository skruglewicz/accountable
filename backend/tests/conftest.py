import hashlib
import os
from datetime import date
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import config
from app.main import create_app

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

"""Fills the database with the sample data. `npm run seed` runs this file to reset it, which can't be undone."""

from datetime import date

from sqlalchemy import Connection, Engine, Table, delete, insert, inspect

from app import sample_data
from app.config import load_settings
from app.db import claim_writing, metadata, open_database


def fill(conn: Connection, rows: dict[Table, list[dict]]) -> None:
    for table in metadata.sorted_tables:
        conn.execute(insert(table), rows[table])


def fill_if_new(engine: Engine, today: date) -> None:
    """Creates and fills a new database, all or nothing. One that already has tables is left alone."""
    with engine.begin() as conn:
        if not inspect(conn).get_table_names():
            metadata.create_all(conn)
            fill(conn, sample_data.rows(today))


def reset(engine: Engine, today: date) -> None:
    """Replaces every record. The file stays in place, because Windows won't delete one that's in use."""
    fill_if_new(engine, today)
    with engine.begin() as conn:
        claim_writing(conn)
        for table in reversed(metadata.sorted_tables):
            conn.execute(delete(table))
        fill(conn, sample_data.rows(today))


if __name__ == "__main__":
    settings = load_settings()
    reset(open_database(settings.database), settings.today())
    print("The database now holds the sample data. Refresh the page if Accountable is open.")

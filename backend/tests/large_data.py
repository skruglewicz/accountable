"""For testing speed only: 1,000 of each kind of record, in every stage and status.

Run as a file, it fills the database named in ACCOUNTABLE_DB, which must be a test's own.
"""

import os
from datetime import date, datetime, time, timedelta

from app.config import load_settings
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
from app.seed import fill
from sqlalchemy import Engine, Table, delete

EACH = 1000


def rows(today: date) -> dict[Table, list[dict]]:
    noon = datetime.combine(today - timedelta(days=1), time(12)).astimezone()
    industries = ["Logistics", "Healthcare", "Finance", "Retail", "Education", "Energy"]
    numbers = range(1, EACH + 1)

    def deal(n: int) -> dict:
        stage = STAGES[n % len(STAGES)]
        is_open = stage in OPEN_STAGES
        return {
            "id": n,
            "name": f"Deal {n:04}",
            "organization_id": n,
            "contact_id": n,
            "stage": stage,
            "value": 5000 + n * 7919 % 95000,
            "probability": USUAL_PROBABILITY[stage],
            "close_date": today + timedelta(days=n % 100 - 10 if is_open else -(n % 360)),
            "position": n // len(STAGES),
            "furthest_stage": stage if is_open else "New",
        }

    all_deals = [deal(n) for n in numbers]
    return {
        organizations: [
            {
                "id": n,
                "name": f"Company {n * 7919 % 10007:05}",
                "website": f"https://company{n}.example.com",
                "industry": industries[n % len(industries)],
                "notes": None,
            }
            for n in numbers
        ],
        contacts: [
            {
                "id": n,
                "name": f"Person {n * 7919 % 10007:05}",
                "email": f"person{n}@example.com",
                "phone": None,
                "job_title": "Manager",
                "status": STATUSES[n % len(STATUSES)],
                "organization_id": n,
            }
            for n in numbers
        ],
        deals: all_deals,
        # The first deal and the first contact have hundreds each, for a long timeline.
        activities: [
            {
                "id": n,
                "type": "note",
                "description": f"Note {n}",
                "occurred_at": noon - timedelta(hours=n),
                "contact_id": (1 if n % 4 == 0 else n) if n % 2 == 0 else None,
                "deal_id": (1 if n % 4 == 1 else n) if n % 2 else None,
                "follow_up_date": today + timedelta(days=n % 60 - 20) if n % 3 == 0 else None,
                "done_at": None,
            }
            for n in numbers
        ],
        stage_changes: [
            {
                "id": d["id"],
                "deal_id": d["id"],
                "from_stage": "New",
                "to_stage": d["stage"],
                "changed_at": noon - timedelta(hours=d["id"]),
            }
            for d in all_deals
            if d["stage"] != "New"
        ],
    }


def load(engine: Engine, today: date) -> None:
    """Replaces everything in a test's own database."""
    with engine.begin() as conn:
        metadata.create_all(conn)
        for table in reversed(metadata.sorted_tables):
            conn.execute(delete(table))
        fill(conn, rows(today))


if __name__ == "__main__":
    if not os.environ.get("ACCOUNTABLE_DB"):
        raise SystemExit("Set ACCOUNTABLE_DB to a test's own database first. This replaces everything in it.")
    settings = load_settings()
    load(open_database(settings.database), settings.today())

"""The dashboard's figures, worked out from the deals each time they're asked for."""

from collections.abc import Iterable
from datetime import date
from typing import Any

from sqlalchemy import Connection, Row, select

from app import timeline
from app.db import OPEN_STAGES, deals

FUNNEL = (*OPEN_STAGES, "Won")
MONTHS = 12


def read(conn: Connection, today: date) -> dict:
    found = conn.execute(
        select(deals.c.stage, deals.c.value, deals.c.probability, deals.c.close_date, deals.c.furthest_stage)
    ).all()
    still_open = [deal for deal in found if deal.stage in OPEN_STAGES]
    return {
        "today": today,
        "months": _won_by_month(found, today),
        "open": _totals(still_open),
        "stages": [{"stage": stage, **_totals(d for d in still_open if d.stage == stage)} for stage in OPEN_STAGES],
        "funnel": _funnel(found),
        "follow_ups": timeline.follow_ups(conn, today),
        "recently_done": timeline.recently_done(conn, today, 10),
        "recent": timeline.latest(conn, today, 10),
    }


def _won_by_month(found: Iterable[Row], today: date) -> list[dict]:
    """The last twelve months, oldest first, including this one and any with no wins."""
    this_month = today.year * 12 + today.month - 1
    months = {
        f"{month // 12}-{month % 12 + 1:02}": {"revenue": 0, "deals": 0}
        for month in range(this_month - MONTHS + 1, this_month + 1)
    }
    for deal in found:
        month = months.get(f"{deal.close_date:%Y-%m}")
        if deal.stage == "Won" and month:
            month["revenue"] += deal.value
            month["deals"] += 1
    return [{"month": month, **won} for month, won in months.items()]


def _totals(some: Iterable[Row]) -> dict:
    """Expected revenue is added up exactly and rounded once. Halves round up, the same as on the board."""
    count = value = hundredths = 0
    for deal in some:
        count += 1
        value += deal.value
        hundredths += deal.value * deal.probability
    return {"count": count, "value": value, "expected": (hundredths + 50) // 100}


def _funnel(found: Iterable[Row]) -> list[dict]:
    """A won deal reached every stage. Any other reached up to its furthest open one."""
    steps: list[dict[str, Any]] = [{"stage": stage, "count": 0, "value": 0} for stage in FUNNEL]
    for deal in found:
        furthest = "Won" if deal.stage == "Won" else deal.furthest_stage
        for step in steps[: FUNNEL.index(furthest) + 1]:
            step["count"] += 1
            step["value"] += deal.value
    return steps

"""Activities and stage changes as one list, newest first."""

from datetime import date

from sqlalchemy import ColumnElement, Connection, select

from app.db import activities, contacts, deals, stage_changes
from app.rules import days_past


def for_contact(conn: Connection, contact_id: int, today: date) -> list[dict]:
    """The contact's own activities, and everything on the deals where they're the main contact now."""
    theirs = deals.c.contact_id == contact_id
    return _newest_first(_activities(conn, (activities.c.contact_id == contact_id) | theirs, today), _stage_changes(conn, theirs))


def for_deal(conn: Connection, deal_id: int, today: date) -> list[dict]:
    return _newest_first(
        _activities(conn, activities.c.deal_id == deal_id, today), _stage_changes(conn, stage_changes.c.deal_id == deal_id)
    )


def one_activity(conn: Connection, activity_id: int, today: date) -> dict:
    return _activities(conn, activities.c.id == activity_id, today)[0]


def _newest_first(*lists: list[dict]) -> list[dict]:
    entries = [entry for found in lists for entry in found]
    return sorted(entries, key=lambda entry: (entry["occurred_at"], entry["kind"], entry["id"]), reverse=True)


def _activities(conn: Connection, which: ColumnElement[bool], today: date) -> list[dict]:
    found = conn.execute(
        select(
            activities.c.id,
            activities.c.type,
            activities.c.description,
            activities.c.occurred_at,
            activities.c.follow_up_date,
            activities.c.done_at,
            activities.c.contact_id,
            contacts.c.name.label("contact_name"),
            activities.c.deal_id,
            deals.c.name.label("deal_name"),
        )
        .select_from(
            activities.outerjoin(contacts, activities.c.contact_id == contacts.c.id).outerjoin(
                deals, activities.c.deal_id == deals.c.id
            )
        )
        .where(which)
    )
    return [
        {
            "kind": "activity",
            **row,
            "overdue_days": None if row["done_at"] else days_past(row["follow_up_date"], today),
        }
        for row in found.mappings()
    ]


def _stage_changes(conn: Connection, which: ColumnElement[bool]) -> list[dict]:
    found = conn.execute(
        select(
            stage_changes.c.id,
            stage_changes.c.from_stage,
            stage_changes.c.to_stage,
            stage_changes.c.changed_at.label("occurred_at"),
            stage_changes.c.deal_id,
            deals.c.name.label("deal_name"),
        )
        .join_from(stage_changes, deals)
        .where(which)
    )
    return [
        {"kind": "stage_change", **row, "description": f"Moved from {row['from_stage']} to {row['to_stage']}"}
        for row in found.mappings()
    ]

from datetime import date

from fastapi import APIRouter
from sqlalchemy import Connection, delete, select

from app import rules, timeline
from app.db import OPEN_STAGES, activities, contacts, deals, organizations, stage_changes
from app.routes.shared import Now, Reading, Writing, check_links, count, find
from app.schemas import DealChanges, DealMove, NewDeal

router = APIRouter(prefix="/deals")


def read(conn: Connection, today: date, deal_id: int | None = None) -> list[dict]:
    """Every deal, or just one, with the names it's linked to and how many days late it is."""
    query = (
        select(deals, organizations.c.name.label("organization_name"), contacts.c.name.label("contact_name"))
        .select_from(
            deals.outerjoin(organizations, deals.c.organization_id == organizations.c.id).outerjoin(
                contacts, deals.c.contact_id == contacts.c.id
            )
        )
        .order_by(deals.c.id)
    )
    if deal_id:
        query = query.where(deals.c.id == deal_id)
    return [
        {**row, "late_days": rules.days_past(row["close_date"], today) if row["stage"] in OPEN_STAGES else None}
        for row in conn.execute(query).mappings()
    ]


@router.get("")
def list_all(conn: Reading, now: Now):
    return read(conn, now.date())


@router.post("", status_code=201)
def add(conn: Writing, now: Now, body: NewDeal):
    # The stage is always passed on, because the rules need it even when it's left to start as New.
    values = {"stage": body.stage, **body.sent()}
    check_links(conn, values)
    return read(conn, now.date(), rules.add_deal(conn, values, now))[0]


@router.get("/{deal_id}")
def read_one(conn: Reading, now: Now, deal_id: str):
    return read(conn, now.date(), find(conn, deals, deal_id)["id"])[0]


@router.patch("/{deal_id}")
def change(conn: Writing, now: Now, deal_id: str, body: DealChanges):
    deal, changes = find(conn, deals, deal_id), body.sent()
    check_links(conn, changes)
    rules.edit_deal(conn, deal, changes, now)
    return read(conn, now.date(), deal["id"])[0]


@router.post("/{deal_id}/move")
def move(conn: Writing, now: Now, deal_id: str, body: DealMove):
    deal = find(conn, deals, deal_id)
    rules.move_deal(conn, deal, body.stage, body.before_deal_id, body.close_date, now)
    return read(conn, now.date(), deal["id"])[0]


@router.delete("/{deal_id}", status_code=204)
def remove(conn: Writing, deal_id: str):
    deal = find(conn, deals, deal_id)
    conn.execute(delete(deals).where(deals.c.id == deal["id"]))


@router.get("/{deal_id}/links")
def links(conn: Reading, deal_id: str):
    deal = find(conn, deals, deal_id)
    return {
        "activities": count(conn, activities, "deal_id", deal["id"]),
        "stage_changes": count(conn, stage_changes, "deal_id", deal["id"]),
    }


@router.get("/{deal_id}/timeline")
def read_timeline(conn: Reading, now: Now, deal_id: str):
    return timeline.for_deal(conn, find(conn, deals, deal_id)["id"], now.date())

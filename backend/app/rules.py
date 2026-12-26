"""The rules for a deal's stage, the same for adding, editing and moving one, and what counts as late.

Every function here runs inside the caller's transaction, so a change is saved whole or not at all.
"""

from datetime import date, datetime

from sqlalchemy import Connection, bindparam, insert, select, update

from app.db import OPEN_STAGES, contacts, deals, stage_changes

USUAL_PROBABILITY = {"New": 10, "Qualified": 25, "Proposal": 50, "Negotiation": 75, "Won": 100, "Lost": 0}


class Invalid(Exception):
    """A change the rules don't allow, with a message for each field."""

    def __init__(self, fields: dict[str, str]):
        super().__init__(fields)
        self.fields = fields


def days_past(day: date | None, today: date) -> int | None:
    """How many days late something is. None if it isn't: on the day itself, it's still on time."""
    return (today - day).days if day and day < today else None


def add_deal(conn: Connection, values: dict, now: datetime) -> int:
    values = _apply({}, _with_organization(conn, {}, values), now.date())
    deal_id = conn.execute(insert(deals).values(position=0, **values)).inserted_primary_key[0]
    _place(conn, deal_id, values["stage"], at_top=True)
    if values["stage"] == "Won":
        _make_customer(conn, values.get("contact_id"))
    return deal_id


def edit_deal(conn: Connection, deal: dict, changes: dict, now: datetime) -> None:
    if _save(conn, deal, _with_organization(conn, deal, changes), now):
        _place(conn, deal["id"], changes["stage"], at_top=True)
        _close_gap(conn, deal["stage"])


def move_deal(
    conn: Connection, deal: dict, stage: str, before_deal_id: int | None, close_date: date | None, now: datetime
) -> None:
    changes = {"stage": stage}
    if close_date:
        if deal["stage"] in OPEN_STAGES or stage not in OPEN_STAGES:
            raise Invalid({"close_date": "Only a deal being reopened needs a new close date"})
        changes["close_date"] = close_date
    changed = _save(conn, deal, changes, now)
    _place(conn, deal["id"], stage, before=before_deal_id)
    if changed:
        _close_gap(conn, deal["stage"])


def _save(conn: Connection, deal: dict, changes: dict, now: datetime) -> bool:
    """Saves the changes and everything that follows from them, except the place. Says whether the stage changed."""
    after = _apply(deal, changes, now.date())
    different = {field: value for field, value in after.items() if value != deal[field]}
    if different:
        conn.execute(update(deals).where(deals.c.id == deal["id"]).values(different))
    if "stage" in different:
        conn.execute(
            insert(stage_changes).values(
                deal_id=deal["id"], from_stage=deal["stage"], to_stage=after["stage"], changed_at=now
            )
        )
    if after["stage"] == "Won" and ("stage" in different or "contact_id" in different):
        _make_customer(conn, after["contact_id"])
    return "stage" in different


def _apply(deal: dict, changes: dict, today: date) -> dict:
    """The deal as it will be. An empty `deal` means one being added."""
    after = deal | changes
    was, stage = deal.get("stage"), after["stage"]
    problems = {}

    if changes.get("probability") is None and (stage != was or "probability" in changes):
        after["probability"] = USUAL_PROBABILITY[stage]

    if stage in OPEN_STAGES:
        if was and was not in OPEN_STAGES:
            if not changes.get("close_date"):
                problems["close_date"] = "Choose a new expected close date"
            elif changes["close_date"] < today:
                problems["close_date"] = "Choose today or a later date"
        after["furthest_stage"] = max(stage, deal.get("furthest_stage", "New"), key=OPEN_STAGES.index)
    else:
        if stage != was and not changes.get("close_date"):
            after["close_date"] = today
        # A date that isn't changing is left alone: travelling west can put today before the day a deal closed.
        if after["close_date"] > today and (stage != was or "close_date" in changes):
            problems["close_date"] = f"A {stage.lower()} deal can't close in the future"
        if after["probability"] != USUAL_PROBABILITY[stage]:
            problems["probability"] = f"A {stage.lower()} deal's probability is always {USUAL_PROBABILITY[stage]}%"
        after.setdefault("furthest_stage", "New")

    if problems:
        raise Invalid(problems)
    return after


def _with_organization(conn: Connection, deal: dict, changes: dict) -> dict:
    """Choosing a main contact fills in an empty organization, unless the request says what it should be."""
    contact = changes.get("contact_id")
    if not contact or contact == deal.get("contact_id") or deal.get("organization_id") or "organization_id" in changes:
        return changes
    employer = conn.scalar(select(contacts.c.organization_id).where(contacts.c.id == contact))
    return changes | {"organization_id": employer}


def _make_customer(conn: Connection, contact_id: int | None) -> None:
    conn.execute(
        update(contacts).where(contacts.c.id == contact_id, contacts.c.status != "customer").values(status="customer")
    )


def _place(conn: Connection, deal_id: int, stage: str, before: int | None = None, at_top: bool = False) -> None:
    """Puts a deal at the top of its column, just above another deal, or last."""
    order = [other for other in _column(conn, stage) if other != deal_id]
    if at_top:
        order.insert(0, deal_id)
    elif before is None:
        order.append(deal_id)
    elif before in order:
        order.insert(order.index(before), deal_id)
    else:
        raise Invalid({"before_deal_id": "That place on the board has changed. Refresh and try again"})
    _renumber(conn, stage, order)


def _close_gap(conn: Connection, stage: str) -> None:
    _renumber(conn, stage, list(_column(conn, stage)))


def _column(conn: Connection, stage: str) -> dict[int, int]:
    """Each deal in a column and its place, from the top."""
    found = conn.execute(select(deals.c.id, deals.c.position).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id))
    return {deal.id: deal.position for deal in found}


def _renumber(conn: Connection, stage: str, order: list[int]) -> None:
    places = _column(conn, stage)
    moved = [{"deal": deal, "place": place} for place, deal in enumerate(order) if places[deal] != place]
    if moved:
        # A new place isn't an edit, so updated_at stays as it was.
        conn.execute(
            update(deals)
            .where(deals.c.id == bindparam("deal"))
            .values(position=bindparam("place"), updated_at=deals.c.updated_at),
            moved,
        )

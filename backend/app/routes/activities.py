from datetime import datetime

from fastapi import APIRouter
from sqlalchemy import delete, insert, update

from app import timeline
from app.db import activities
from app.routes.shared import Now, Writing, check_links, find
from app.rules import Invalid
from app.schemas import ActivityChanges, NewActivity

router = APIRouter(prefix="/activities")


def settle(activity: dict, changes: dict, now: datetime) -> dict:
    """The values to save. "Done" is kept as the moment it was done, and needs a follow-up date.

    A new follow-up date is something new to do, so it isn't done yet unless the request says so.
    """
    values = {field: value for field, value in changes.items() if field != "done"}
    if "occurred_at" in values and values["occurred_at"] > now:
        raise Invalid({"occurred_at": "This can't be in the future. Use the follow-up date for what comes next"})
    follow_up = values.get("follow_up_date", activity.get("follow_up_date"))
    if changes.get("done"):
        if not follow_up:
            raise Invalid({"done": "Add a follow-up date first"})
        values["done_at"] = activity.get("done_at") or now
    elif "done" in changes or not follow_up or follow_up != activity.get("follow_up_date"):
        values["done_at"] = None
    return values


@router.post("", status_code=201)
def add(conn: Writing, now: Now, body: NewActivity):
    if bool(body.contact_id) == bool(body.deal_id):
        raise Invalid({"contact_id": "Choose one contact or one deal"})
    values = settle({}, {"occurred_at": now, **body.sent()}, now)
    check_links(conn, values)
    added = conn.execute(insert(activities).values(values))
    return timeline.one_activity(conn, added.inserted_primary_key[0], now.date())


@router.patch("/{activity_id}")
def change(conn: Writing, now: Now, activity_id: str, body: ActivityChanges):
    activity = find(conn, activities, activity_id)
    if changes := body.sent():
        conn.execute(update(activities).where(activities.c.id == activity["id"]).values(settle(activity, changes, now)))
    return timeline.one_activity(conn, activity["id"], now.date())


@router.delete("/{activity_id}", status_code=204)
def remove(conn: Writing, activity_id: str):
    activity = find(conn, activities, activity_id)
    conn.execute(delete(activities).where(activities.c.id == activity["id"]))

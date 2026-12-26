from fastapi import APIRouter
from sqlalchemy import Connection, delete, insert, select, update

from app import timeline
from app.db import activities, contacts, deals, organizations
from app.routes.shared import Now, Reading, Writing, check_links, count, find
from app.schemas import ContactChanges, NewContact

router = APIRouter(prefix="/contacts")


def read(conn: Connection, contact_id: int | None = None) -> list[dict]:
    """Every contact, or just one, with the name of their organization."""
    query = (
        select(contacts, organizations.c.name.label("organization_name"))
        .outerjoin_from(contacts, organizations)
        .order_by(contacts.c.id)
    )
    if contact_id:
        query = query.where(contacts.c.id == contact_id)
    return [dict(row) for row in conn.execute(query).mappings()]


@router.get("")
def list_all(conn: Reading):
    return read(conn)


@router.post("", status_code=201)
def add(conn: Writing, body: NewContact):
    values = body.model_dump()
    check_links(conn, values)
    return read(conn, conn.execute(insert(contacts).values(values)).inserted_primary_key[0])[0]


@router.get("/{contact_id}")
def read_one(conn: Reading, contact_id: str):
    return read(conn, find(conn, contacts, contact_id)["id"])[0]


@router.patch("/{contact_id}")
def change(conn: Writing, contact_id: str, body: ContactChanges):
    contact = find(conn, contacts, contact_id)
    if changes := body.sent():
        check_links(conn, changes)
        conn.execute(update(contacts).where(contacts.c.id == contact["id"]).values(changes))
    return read(conn, contact["id"])[0]


@router.delete("/{contact_id}", status_code=204)
def remove(conn: Writing, contact_id: str):
    contact = find(conn, contacts, contact_id)
    conn.execute(delete(contacts).where(contacts.c.id == contact["id"]))


@router.get("/{contact_id}/links")
def links(conn: Reading, contact_id: str):
    contact = find(conn, contacts, contact_id)
    return {
        "deals": count(conn, deals, "contact_id", contact["id"]),
        "activities": count(conn, activities, "contact_id", contact["id"]),
    }


@router.get("/{contact_id}/timeline")
def read_timeline(conn: Reading, now: Now, contact_id: str):
    return timeline.for_contact(conn, find(conn, contacts, contact_id)["id"], now.date())

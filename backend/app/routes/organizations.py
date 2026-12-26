from fastapi import APIRouter
from sqlalchemy import Connection, delete, func, insert, select, update

from app.db import OPEN_STAGES, contacts, deals, organizations
from app.routes.shared import Reading, Writing, count, find
from app.schemas import NewOrganization, OrganizationChanges

router = APIRouter(prefix="/organizations")


def read(conn: Connection, organization_id: int | None = None) -> list[dict]:
    """Every organization, or just one, with its number of contacts and its open deals."""
    people = select(func.count()).where(contacts.c.organization_id == organizations.c.id).scalar_subquery()
    theirs = (deals.c.organization_id == organizations.c.id, deals.c.stage.in_(OPEN_STAGES))
    query = select(
        organizations,
        people.label("contacts"),
        select(func.count()).where(*theirs).scalar_subquery().label("open_deals"),
        select(func.coalesce(func.sum(deals.c.value), 0)).where(*theirs).scalar_subquery().label("open_value"),
    ).order_by(organizations.c.id)
    if organization_id:
        query = query.where(organizations.c.id == organization_id)
    return [dict(row) for row in conn.execute(query).mappings()]


@router.get("")
def list_all(conn: Reading):
    return read(conn)


@router.post("", status_code=201)
def add(conn: Writing, body: NewOrganization):
    added = conn.execute(insert(organizations).values(body.model_dump()))
    return read(conn, added.inserted_primary_key[0])[0]


@router.get("/{organization_id}")
def read_one(conn: Reading, organization_id: str):
    return read(conn, find(conn, organizations, organization_id)["id"])[0]


@router.patch("/{organization_id}")
def change(conn: Writing, organization_id: str, body: OrganizationChanges):
    organization = find(conn, organizations, organization_id)
    if changes := body.sent():
        conn.execute(update(organizations).where(organizations.c.id == organization["id"]).values(changes))
    return read(conn, organization["id"])[0]


@router.delete("/{organization_id}", status_code=204)
def remove(conn: Writing, organization_id: str):
    organization = find(conn, organizations, organization_id)
    conn.execute(delete(organizations).where(organizations.c.id == organization["id"]))


@router.get("/{organization_id}/links")
def links(conn: Reading, organization_id: str):
    organization = find(conn, organizations, organization_id)
    return {
        "contacts": count(conn, contacts, "organization_id", organization["id"]),
        "deals": count(conn, deals, "organization_id", organization["id"]),
    }

"""What every section of the API needs: a connection, the time, and looking records up."""

from datetime import datetime
from typing import Annotated

from fastapi import Depends, HTTPException, Request
from sqlalchemy import Connection, Table, func, select

from app.db import activities, claim_writing, contacts, deals, organizations
from app.rules import Invalid
from app.schemas import LARGEST_ID

SINGULAR: dict[Table, str] = {organizations: "organization", contacts: "contact", deals: "deal", activities: "activity"}
LINKS = {"organization_id": organizations, "contact_id": contacts, "deal_id": deals}


def reading(request: Request):
    with request.app.state.engine.connect() as conn:
        yield conn


def writing(request: Request):
    """One transaction for the whole request: saved if it succeeds, undone if anything goes wrong."""
    with request.app.state.engine.begin() as conn:
        claim_writing(conn)
        yield conn


def now(request: Request) -> datetime:
    return request.app.state.settings.now()


# With "function", the change is saved before the reply is sent, so the app can't report a success that didn't happen.
Reading = Annotated[Connection, Depends(reading, scope="function")]
Writing = Annotated[Connection, Depends(writing, scope="function")]
Now = Annotated[datetime, Depends(now)]


def find(conn: Connection, table: Table, record_id: str) -> dict:
    """A record's own row. The id is text because it's from the address, where anything can be typed."""
    row = None
    if record_id.isascii() and record_id.isdigit() and len(record_id) < 20 and int(record_id) <= LARGEST_ID:
        row = conn.execute(select(table).where(table.c.id == int(record_id))).mappings().first()
    if not row:
        raise HTTPException(404, f"That {SINGULAR[table]} doesn't exist. It may have been deleted.")
    return dict(row)


def check_links(conn: Connection, values: dict) -> None:
    """Refuses links to records that are gone, such as one deleted in another tab while a form was open."""
    problems = {}
    for field, table in LINKS.items():
        linked = values.get(field)
        if linked and not conn.scalar(select(table.c.id).where(table.c.id == linked)):
            problems[field] = f"That {SINGULAR[table]} no longer exists. Choose another"
    if problems:
        raise Invalid(problems)


def count(conn: Connection, table: Table, field: str, record_id: int) -> int:
    return conn.execute(select(func.count()).select_from(table).where(table.c[field] == record_id)).scalar_one()

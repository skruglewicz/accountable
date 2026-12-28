"""The database tables, with the limits and links the database enforces itself."""

from datetime import UTC, datetime
from pathlib import Path
from typing import Any, Literal, get_args

from sqlalchemy import (
    CheckConstraint,
    Column,
    Connection,
    Date,
    DateTime,
    Engine,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    TypeDecorator,
    and_,
    column,
    create_engine,
    event,
    false,
    func,
    insert,
    or_,
    update,
)

Stage = Literal["New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"]
Status = Literal["lead", "qualified", "customer"]
ActivityType = Literal["note", "call", "email"]

STAGES: tuple[str, ...] = get_args(Stage)
OPEN_STAGES = tuple(stage for stage in STAGES if stage not in ("Won", "Lost"))
STATUSES: tuple[str, ...] = get_args(Status)
ACTIVITY_TYPES: tuple[str, ...] = get_args(ActivityType)


class Moment(TypeDecorator):
    """A point in time, stored in UTC. SQLite has no time zones, so this puts UTC back on the way out."""

    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError("A moment needs a time zone")
        return value.astimezone(UTC).replace(tzinfo=None)

    def process_result_value(self, value, dialect):
        return value and value.replace(tzinfo=UTC)


def now() -> datetime:
    return datetime.now(UTC)


def not_blank(name: str) -> CheckConstraint:
    return CheckConstraint(func.trim(column(name)) != "", name=f"{name}_not_blank")


def one_of(name: str, allowed: tuple[str, ...]) -> CheckConstraint:
    return CheckConstraint(column(name).in_(allowed), name=f"{name}_allowed")


def link(name: str, target: str, ondelete: str, **options) -> Column:
    return Column(name, ForeignKey(f"{target}.id", ondelete=ondelete), index=True, **options)


def record_dates() -> list[Column]:
    return [
        Column("created_at", Moment, nullable=False, default=now),
        Column("updated_at", Moment, nullable=False, default=now, onupdate=now),
    ]


metadata = MetaData(
    naming_convention={"ck": "ck_%(table_name)s_%(constraint_name)s", "ix": "ix_%(table_name)s_%(column_0_name)s"}
)

# With autoincrement, a deleted record's id is never used again, so an old bookmark can't open a different record.
KEEP_IDS_UNIQUE: dict[str, Any] = {"sqlite_autoincrement": True}

organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", String),
    *record_dates(),
    not_blank("name"),
    **KEEP_IDS_UNIQUE,
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("status", String, nullable=False),
    link("organization_id", "organizations", "SET NULL"),
    *record_dates(),
    not_blank("name"),
    one_of("status", STATUSES),
    **KEEP_IDS_UNIQUE,
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    link("organization_id", "organizations", "SET NULL"),
    link("contact_id", "contacts", "SET NULL"),
    Column("stage", String, nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date, nullable=False),
    Column("position", Integer, nullable=False),
    Column("furthest_stage", String, nullable=False),
    *record_dates(),
    not_blank("name"),
    one_of("stage", STAGES),
    one_of("furthest_stage", OPEN_STAGES),
    CheckConstraint(column("value") >= 0, name="value_not_negative"),
    CheckConstraint(column("position") >= 0, name="position_not_negative"),
    CheckConstraint(column("probability").between(0, 100), name="probability_range"),
    CheckConstraint(or_(column("stage") != "Won", column("probability") == 100), name="won_is_certain"),
    CheckConstraint(or_(column("stage") != "Lost", column("probability") == 0), name="lost_is_zero"),
    **KEEP_IDS_UNIQUE,
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String, nullable=False),
    link("contact_id", "contacts", "CASCADE"),
    link("deal_id", "deals", "CASCADE"),
    Column("description", String, nullable=False),
    Column("occurred_at", Moment, nullable=False),
    Column("follow_up_date", Date),
    Column("done_at", Moment),
    *record_dates(),
    not_blank("description"),
    one_of("type", ACTIVITY_TYPES),
    CheckConstraint(
        or_(
            and_(column("contact_id").is_not(None), column("deal_id").is_(None)),
            and_(column("contact_id").is_(None), column("deal_id").is_not(None)),
        ),
        name="one_contact_or_deal",
    ),
    CheckConstraint(
        or_(column("done_at").is_(None), column("follow_up_date").is_not(None)), name="done_needs_follow_up"
    ),
    **KEEP_IDS_UNIQUE,
)

stage_changes = Table(
    "stage_changes",
    metadata,
    Column("id", Integer, primary_key=True),
    link("deal_id", "deals", "CASCADE", nullable=False),
    Column("from_stage", String, nullable=False),
    Column("to_stage", String, nullable=False),
    Column("changed_at", Moment, nullable=False),
    one_of("from_stage", STAGES),
    one_of("to_stage", STAGES),
    CheckConstraint(column("from_stage") != column("to_stage"), name="stage_changed"),
    **KEEP_IDS_UNIQUE,
)


def add_row(conn: Connection, table: Table, values: dict) -> int:
    """Adds a record and gives its new id."""
    return conn.execute(insert(table).values(values).returning(table.c.id)).scalar_one()


def claim_writing(conn: Connection) -> None:
    """Waits for this transaction's turn to write, before it reads anything.

    SQLite refuses a transaction that reads, then writes after another has started writing. Two quick drags would do
    that. Writing first, even to no rows, makes the second one wait instead.
    """
    conn.execute(update(organizations).where(false()).values(name=""))


def open_database(file: Path) -> Engine:
    file.parent.mkdir(parents=True, exist_ok=True)
    # autocommit=False makes creating tables part of the transaction too, so a failed first start leaves nothing behind.
    engine = create_engine(f"sqlite:///{file}", connect_args={"autocommit": False})

    @event.listens_for(engine, "connect")
    def enforce_links(connection, _record):
        # SQLite ignores links between tables unless asked, and ignores the asking inside a transaction.
        connection.autocommit = True
        connection.execute("PRAGMA foreign_keys=ON")
        connection.autocommit = False

    return engine

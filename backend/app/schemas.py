"""What each request may contain, and the message for each field that isn't valid."""

import re
from collections.abc import Sequence
from datetime import date
from typing import Annotated, Any
from urllib.parse import urlsplit

from pydantic import (
    AfterValidator,
    AwareDatetime,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    StringConstraints,
    field_validator,
)

from app.db import OPEN_STAGES, ActivityType, Stage, Status

MOST_DOLLARS = 1_000_000_000
LARGEST_ID = 2**63 - 1

DOMAIN = r"[^\s@.:/]+(\.[^\s@.:/]+)+"

MESSAGES = {
    "name": "Enter a name",
    "website": "Enter a web address, such as acme.com",
    "email": "Enter an email address, such as name@example.com",
    "status": "Choose lead, qualified or customer",
    "stage": "Choose a stage",
    "value": "Enter a whole number of dollars, zero or more",
    "probability": "Enter a whole number from 0 to 100",
    "close_date": "Choose a date",
    "organization_id": "Choose an organization from the list",
    "contact_id": "Choose a contact from the list",
    "deal_id": "Choose a deal from the list",
    "type": "Choose note, call or email",
    "description": "Enter a description",
    "occurred_at": "Enter when it happened",
    "follow_up_date": "Choose a date",
}


def field_messages(errors: Sequence[dict]) -> dict[str, str]:
    """One plain message for each field, in place of the validation library's own."""
    messages = {}
    for error in errors:
        field = error["loc"][1] if len(error["loc"]) > 1 else None
        if not isinstance(field, str):
            continue
        if error["type"] == "extra_forbidden":
            messages[field] = "This can't be changed here"
        elif field == "value" and error["type"] == "less_than_equal":
            messages[field] = f"Enter ${MOST_DOLLARS:,} or less"
        else:
            messages[field] = MESSAGES.get(field, "This isn't valid")
    return messages


def blank_is_empty(text):
    return None if isinstance(text, str) and not text.strip() else text


def written_out(shape: str):
    """Otherwise a number, even one in quotes, would be read as a count of seconds since 1970."""

    def check(value):
        if value is not None and not (isinstance(value, str) and re.fullmatch(shape, value)):
            raise ValueError("Not written out")
        return value

    return BeforeValidator(check)


def web_address(text: str) -> str:
    if not re.match(r"[a-z][a-z0-9+.-]*://", text, re.IGNORECASE):
        text = f"https://{text}"
    parts = urlsplit(text)
    _ = parts.port  # Raises an error if it isn't a number.
    if (
        parts.scheme not in ("http", "https")
        or re.search(r"\s", text)
        or not re.fullmatch(rf"{DOMAIN}(:\d+)?", parts.netloc)
    ):
        raise ValueError("Not a web address")
    return text


Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
OptionalText = Annotated[Text | None, BeforeValidator(blank_is_empty)]
Email = Annotated[Text, StringConstraints(pattern=rf"^[^\s@]+@{DOMAIN}$")]
Website = Annotated[Text, AfterValidator(web_address)]
Day = Annotated[date, written_out(r"[1-9]\d{3}-\d\d-\d\d")]
Moment = Annotated[AwareDatetime, written_out(r"[1-9]\d{3}-\d\d-\d\dT.+")]
Id = Annotated[int, Field(strict=True, ge=1, le=LARGEST_ID)]
Dollars = Annotated[int, Field(strict=True, ge=0, le=MOST_DOLLARS)]
Percent = Annotated[int, Field(strict=True, ge=0, le=100)]


class Body(BaseModel):
    model_config = ConfigDict(extra="forbid")

    def sent(self) -> dict:
        """Only the fields the request included, so a change leaves the others alone."""
        return self.model_dump(exclude_unset=True)


# In each `Changes` class every field may be left out. A field whose type doesn't allow None can't be emptied.
LEFT_OUT: Any = None


class OrganizationChanges(Body):
    name: Text = LEFT_OUT
    website: Annotated[Website | None, BeforeValidator(blank_is_empty)] = None
    industry: OptionalText = None
    notes: OptionalText = None


class NewOrganization(OrganizationChanges):
    name: Text


class ContactChanges(Body):
    name: Text = LEFT_OUT
    email: Annotated[Email | None, BeforeValidator(blank_is_empty)] = None
    phone: OptionalText = None
    job_title: OptionalText = None
    status: Status = LEFT_OUT
    organization_id: Id | None = None


class NewContact(ContactChanges):
    name: Text
    status: Status = "lead"


class DealDetails(Body):
    """What adding and changing a deal have in common: all but the close date."""

    name: Text = LEFT_OUT
    organization_id: Id | None = None
    contact_id: Id | None = None
    stage: Stage = LEFT_OUT
    value: Dollars = LEFT_OUT
    probability: Percent | None = None


class DealChanges(DealDetails):
    close_date: Day = LEFT_OUT


class NewDeal(DealDetails):
    name: Text
    stage: Stage = "New"
    value: Dollars
    close_date: Day | None = Field(None, validate_default=True)

    @field_validator("close_date")
    @classmethod
    def open_deals_need_a_date(cls, value, info):
        """A deal added as Won or Lost closes today unless told otherwise."""
        if value is None and info.data.get("stage", "New") in OPEN_STAGES:
            raise ValueError("No date")
        return value


class DealMove(Body):
    stage: Stage
    before_deal_id: Id | None = None
    close_date: Day | None = None


class ActivityChanges(Body):
    type: ActivityType = LEFT_OUT
    description: Text = LEFT_OUT
    occurred_at: Moment = LEFT_OUT
    follow_up_date: Day | None = None
    done: bool = LEFT_OUT


class NewActivity(ActivityChanges):
    type: ActivityType
    description: Text
    contact_id: Id | None = None
    deal_id: Id | None = None

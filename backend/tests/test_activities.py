"""Activities, follow-ups and timelines: R11, R17 to R20."""

from datetime import UTC, datetime, timedelta

import pytest

NOTE = {"type": "note", "description": "Budget agreed"}
AT = "2026-12-20T09:30:00+00:00"


@pytest.fixture
def people(api):
    """Two contacts, and a deal with the first as its main contact."""
    api.contact()
    api.contact(name="Omar Bell")
    api.deal(contact_id=1)


def described(entries):
    return [entry["description"] for entry in entries]


def refused(api, method, path, /, **json):
    return api.request(method, path, 422, **json)["fields"]


def test_an_activity_is_logged_changed_and_deleted(api, people):
    added = api.activity(type="call", contact_id=1, occurred_at=AT, follow_up_date="2027-01-05")
    assert added == {
        "kind": "activity",
        "id": 1,
        "type": "call",
        "description": "Budget agreed",
        "occurred_at": AT,
        "follow_up_date": "2027-01-05",
        "done_at": None,
        "overdue_days": None,
        "contact_id": 1,
        "contact_name": "Priya Shah",
        "deal_id": None,
        "deal_name": None,
    }
    assert api.get("/contacts/1/timeline") == [added]
    changed = api.patch("/activities/1", type="email", description=" Sent the quote ")
    assert changed == added | {"type": "email", "description": "Sent the quote"}
    assert api.get("/contacts/1/timeline") == [changed]
    api.delete("/activities/1")
    assert api.get("/contacts/1/timeline") == []
    api.patch("/activities/1", 404, type="note")
    api.delete("/activities/1", 404)


def test_when_it_happened_starts_as_now(api, people):
    at = datetime.fromisoformat(api.activity(deal_id=1)["occurred_at"])
    now = api.client.app.state.settings.now()
    assert timedelta(0) <= now - at < timedelta(minutes=1)


def test_an_activity_belongs_to_one_contact_or_one_deal(api, people):
    message = {"contact_id": "Choose one contact or one deal"}
    assert refused(api, "POST", "/activities", **NOTE) == message
    assert refused(api, "POST", "/activities", **NOTE, contact_id=1, deal_id=1) == message
    assert refused(api, "POST", "/activities", **NOTE, contact_id=99).keys() == {"contact_id"}
    assert refused(api, "POST", "/activities", **NOTE, deal_id=99).keys() == {"deal_id"}


@pytest.mark.parametrize(
    ("field", "value", "message"),
    [
        ("type", "fax", "Choose note, call or email"),
        ("description", "  ", "Enter a description"),
        ("occurred_at", "yesterday", "Enter when it happened"),
        ("occurred_at", "2027", "Enter when it happened"),
        ("occurred_at", "0001-01-01T00:00:00+14:00", "Enter when it happened"),
        ("occurred_at", None, "Enter when it happened"),
        ("occurred_at", "2026-12-20T09:30:00", "Enter when it happened"),
        ("follow_up_date", "soon", "Choose a date"),
        ("done", True, "Add a follow-up date first"),
    ],
)
def test_bad_fields(api, people, field, value, message):
    api.activity(contact_id=1)
    assert refused(api, "POST", "/activities", **NOTE | {"contact_id": 1, field: value}) == {field: message}
    assert refused(api, "PATCH", "/activities/1", **{field: value}) == {field: message}


def test_an_activity_cannot_be_in_the_future(api, people):
    now = api.client.app.state.settings.now()
    soon, just_now = ((now + timedelta(minutes=m)).astimezone(UTC).isoformat() for m in (5, -5))
    message = {"occurred_at": "This can't be in the future. Use the follow-up date for what comes next"}
    assert refused(api, "POST", "/activities", **NOTE, contact_id=1, occurred_at=soon) == message
    api.activity(contact_id=1, occurred_at=just_now)
    assert refused(api, "PATCH", "/activities/1", occurred_at=soon) == message


def test_a_follow_up_is_marked_done_and_not_done(api, people):
    api.activity(deal_id=1, follow_up_date="2026-12-24")
    done = api.patch("/activities/1", done=True)
    assert done["done_at"]
    assert done["overdue_days"] is None
    assert api.patch("/activities/1", done=True, description="Edited")["done_at"] == done["done_at"]
    assert api.patch("/activities/1", done=False)["done_at"] is None


def test_a_new_follow_up_date_clears_done(api, people):
    done = api.activity(deal_id=1, follow_up_date="2026-12-24", done=True)
    assert api.patch("/activities/1", follow_up_date="2026-12-24")["done_at"] == done["done_at"]
    assert api.patch("/activities/1", follow_up_date="2027-01-09")["done_at"] is None
    assert [entry["id"] for entry in api.get("/dashboard")["follow_ups"]] == [1]
    assert api.patch("/activities/1", follow_up_date="2027-01-10", done=True)["done_at"]


def test_removing_the_follow_up_date_clears_done(api, people):
    assert api.activity(deal_id=1, follow_up_date="2026-12-24", done=True)["done_at"]
    after = api.patch("/activities/1", follow_up_date=None)
    assert (after["follow_up_date"], after["done_at"]) == (None, None)
    assert api.patch("/activities/1", follow_up_date="2026-12-24")["done_at"] is None


def test_a_timeline_runs_newest_first(api, people):
    api.activity(deal_id=1, description="Middle", occurred_at="2026-12-10T12:00:00Z")
    api.activity(deal_id=1, description="Oldest", occurred_at="2026-12-10T13:00:00+02:00")
    api.activity(deal_id=1, description="Newest", occurred_at="2026-12-10T12:30:00Z")
    api.patch("/deals/1", stage="Qualified")
    api.patch("/deals/1", stage="Won")
    entries = api.get("/deals/1/timeline")
    assert described(entries) == [
        "Moved from Qualified to Won",
        "Moved from New to Qualified",
        "Newest",
        "Middle",
        "Oldest",
    ]
    assert entries[0] | {"id": 0, "occurred_at": ""} == {
        "kind": "stage_change",
        "id": 0,
        "description": "Moved from Qualified to Won",
        "from_stage": "Qualified",
        "to_stage": "Won",
        "occurred_at": "",
        "deal_id": 1,
        "deal_name": "Network upgrade",
    }


def test_a_contacts_timeline_includes_their_deals_and_names_them(api, people):
    api.deal(name="Someone else's", contact_id=2)
    api.activity(contact_id=1, description="Own", occurred_at=AT)
    api.activity(deal_id=1, description="On the deal", occurred_at="2026-12-21T09:30:00Z")
    api.activity(deal_id=2, description="Not theirs")
    api.activity(contact_id=2, description="Not theirs either")
    api.patch("/deals/1", stage="Won")
    assert [(entry["description"], entry["deal_name"]) for entry in api.get("/contacts/1/timeline")] == [
        ("Moved from New to Won", "Network upgrade"),
        ("On the deal", "Network upgrade"),
        ("Own", None),
    ]


def test_history_follows_a_changed_main_contact(api, people):
    api.activity(contact_id=1, description="Own", occurred_at=AT)
    api.activity(deal_id=1, description="On the deal", occurred_at=AT)
    api.patch("/deals/1", stage="Proposal")
    api.patch("/deals/1", contact_id=2)
    assert described(api.get("/contacts/1/timeline")) == ["Own"]
    assert described(api.get("/contacts/2/timeline")) == ["Moved from New to Proposal", "On the deal"]


def test_a_missing_records_timeline(api):
    api.get("/contacts/99/timeline", 404)
    api.get("/deals/99/timeline", 404)

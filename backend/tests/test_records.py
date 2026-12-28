"""Adding, reading, changing and deleting organizations, contacts and deals, and what counts as valid."""

from datetime import date

import pytest

DEAL = {"name": "Deal", "value": 5000, "close_date": "2027-01-31"}


def refused(api, method, path, /, **json):
    """The message for each field of a refused request."""
    reply = api.request(method, path, 422, **json)
    assert reply["detail"]
    return reply["fields"]


def test_an_organization_is_added_read_changed_and_deleted(api):
    added = api.post(
        "/organizations", name="Tarn Logistics", website="tarn.example.com", industry="Logistics", notes="Two sites"
    )
    assert added | {"created_at": 0, "updated_at": 0} == {
        "id": 1,
        "name": "Tarn Logistics",
        "website": "https://tarn.example.com",
        "industry": "Logistics",
        "notes": "Two sites",
        "contacts": 0,
        "open_deals": 0,
        "open_value": 0,
        "created_at": 0,
        "updated_at": 0,
    }
    assert api.get("/organizations/1") == added
    assert api.get("/organizations") == [added]

    changed = api.patch("/organizations/1", industry=None)
    assert changed["industry"] is None
    assert changed["notes"] == "Two sites"
    assert api.get("/organizations/1") == changed

    api.delete("/organizations/1")
    assert api.get("/organizations") == []


def test_a_contact_is_added_read_changed_and_deleted(api):
    api.organization()
    added = api.post(
        "/contacts",
        name="Priya Shah",
        email="priya@tarn.example.com",
        phone="555-0101",
        job_title="Director",
        organization_id=1,
    )
    assert added["status"] == "lead"
    assert added["organization_name"] == "Tarn Logistics"
    assert api.get("/contacts/1") == added
    assert api.get("/contacts") == [added]

    changed = api.patch("/contacts/1", status="qualified", organization_id=None)
    assert (changed["status"], changed["organization_id"], changed["organization_name"]) == ("qualified", None, None)
    assert changed["phone"] == "555-0101"

    api.delete("/contacts/1")
    assert api.get("/contacts") == []


def test_a_deal_is_added_read_changed_and_deleted(api):
    api.organization()
    api.contact()
    added = api.post("/deals", **DEAL, organization_id=1, contact_id=1)
    assert (added["stage"], added["probability"], added["value"]) == ("New", 10, 5000)
    assert (added["organization_name"], added["contact_name"]) == ("Tarn Logistics", "Priya Shah")
    assert api.get("/deals/1") == added
    assert api.get("/deals") == [added]

    changed = api.patch("/deals/1", value=0)
    assert changed["value"] == 0
    assert changed["close_date"] == "2027-01-31"

    api.delete("/deals/1")
    assert api.get("/deals") == []


def test_an_organization_counts_its_contacts_and_open_deals(api):
    api.organization()
    api.organization(name="Other")
    api.contact(organization_id=1)
    api.contact(organization_id=1)
    api.deal(organization_id=1, value=1000)
    api.deal(organization_id=1, value=200, stage="Negotiation")
    api.deal(organization_id=1, value=50, stage="Won", close_date="2026-12-01")
    api.deal(organization_id=1, value=50, stage="Lost", close_date="2026-12-01")
    first, other = api.get("/organizations")
    assert (first["contacts"], first["open_deals"], first["open_value"]) == (2, 2, 1200)
    assert (other["contacts"], other["open_deals"], other["open_value"]) == (0, 0, 0)


@pytest.mark.parametrize(("kind", "values"), [("organizations", {}), ("contacts", {}), ("deals", DEAL)])
def test_names_are_trimmed_required_and_may_repeat(api, kind, values):
    assert api.post(f"/{kind}", **values | {"name": "  Same name "})["name"] == "Same name"
    assert api.post(f"/{kind}", **values | {"name": "Same name"})["id"] == 2
    message = {"name": "Enter a name"}
    assert refused(api, "POST", f"/{kind}", **values | {"name": " \t"}) == message
    assert refused(api, "POST", f"/{kind}", **values | {"name": None}) == message
    assert refused(api, "PATCH", f"/{kind}/1", name="") == message
    assert refused(api, "PATCH", f"/{kind}/1", name=None) == message


def test_missing_fields_are_all_named(api):
    fields = refused(api, "POST", "/deals", stage="New")
    assert fields == {
        "name": "Enter a name",
        "value": "Enter a whole number of dollars, zero or more",
        "close_date": "Choose a date",
    }


def test_optional_text_is_trimmed_and_blank_means_empty(api):
    contact = api.contact(email="  ", phone=" 555-0101 ", job_title="")
    assert (contact["email"], contact["phone"], contact["job_title"]) == (None, "555-0101", None)
    assert api.organization(website=" ")["website"] is None


@pytest.mark.parametrize("email", ["priya@tarn.example.com", "p.shah+work@example.co.uk"])
def test_good_emails(api, email):
    assert api.contact(email=email)["email"] == email


@pytest.mark.parametrize(
    "email",
    ["priya", "priya@", "@example.com", "priya@example", "a b@example.com", "a@b@example.com", "a@example..com"],
)
def test_bad_emails(api, email):
    assert refused(api, "POST", "/contacts", name="C", email=email) == {
        "email": "Enter an email address, such as name@example.com"
    }


@pytest.mark.parametrize(
    ("typed", "saved"),
    [
        ("acme.com", "https://acme.com"),
        (" www.acme.com/about?a=b ", "https://www.acme.com/about?a=b"),
        ("acme.com:8080", "https://acme.com:8080"),
        ("acme.com/?next=http://other.com", "https://acme.com/?next=http://other.com"),
        ("http://acme.com", "http://acme.com"),
        ("HTTPS://acme.com", "HTTPS://acme.com"),
    ],
)
def test_good_websites(api, typed, saved):
    assert api.organization(website=typed)["website"] == saved


@pytest.mark.parametrize(
    "website",
    [
        "acme",
        "ftp://acme.com",
        "javascript:alert(1)",
        "javascript://acme.com/%0aalert(1)",
        "mailto:a@acme.com",
        "https://",
        "https://acme",
        "two words.com",
        "acme.com:port",
        "https://acme..com",
        "http://[acme.com",
    ],
)
def test_bad_websites(api, website):
    assert refused(api, "POST", "/organizations", name="O", website=website) == {
        "website": "Enter a web address, such as acme.com"
    }


@pytest.mark.parametrize("value", [-1, 1.5, "lots", None, True])
def test_bad_values(api, value):
    assert refused(api, "POST", "/deals", **DEAL | {"value": value}) == {
        "value": "Enter a whole number of dollars, zero or more"
    }


def test_a_value_has_an_upper_limit(api):
    assert api.deal(value=1_000_000_000)["value"] == 1_000_000_000
    assert refused(api, "PATCH", "/deals/1", value=1_000_000_001) == {"value": "Enter $1,000,000,000 or less"}


@pytest.mark.parametrize("probability", [-1, 101, 33.3, "half"])
def test_bad_probabilities(api, probability):
    assert refused(api, "POST", "/deals", **DEAL, probability=probability) == {
        "probability": "Enter a whole number from 0 to 100"
    }


@pytest.mark.parametrize("probability", [0, 100])
def test_an_open_deal_may_have_any_probability(api, probability):
    assert api.deal(probability=probability)["probability"] == probability


@pytest.mark.parametrize(
    ("kind", "field", "value", "message"),
    [
        ("contacts", "status", "friend", "Choose lead, qualified or customer"),
        ("deals", "stage", "Maybe", "Choose a stage"),
        ("deals", "close_date", "31/01/2027", "Choose a date"),
        ("deals", "close_date", 20000, "Choose a date"),
        ("deals", "close_date", 0, "Choose a date"),
        ("deals", "close_date", "86400", "Choose a date"),
        ("deals", "close_date", "2027-01-31T00:00:00", "Choose a date"),
        ("contacts", "organization_id", 99, "That organization no longer exists. Choose another"),
        ("deals", "organization_id", 99, "That organization no longer exists. Choose another"),
        ("deals", "contact_id", 99, "That contact no longer exists. Choose another"),
        ("deals", "contact_id", 10**30, "Choose a contact from the list"),
        ("deals", "position", 3, "This can't be changed here"),
    ],
)
def test_other_bad_fields(api, kind, field, value, message):
    api.contact()
    api.deal()
    base = DEAL if kind == "deals" else {"name": "C"}
    assert refused(api, "POST", f"/{kind}", **base | {field: value}) == {field: message}
    assert refused(api, "PATCH", f"/{kind}/1", **{field: value}) == {field: message}


@pytest.mark.parametrize(("stage", "fixed"), [("Won", 100), ("Lost", 0)])
def test_closed_deals_keep_their_probability_and_cannot_close_in_the_future(api, stage, fixed):
    late = {"close_date": f"A {stage.lower()} deal can't close in the future"}
    odd = {"probability": f"A {stage.lower()} deal's probability is always {fixed}%"}
    assert refused(api, "POST", "/deals", **DEAL | {"stage": stage}) == late
    assert (
        refused(api, "POST", "/deals", **DEAL | {"stage": stage, "close_date": "2026-12-26", "probability": 60}) == odd
    )
    deal = api.deal(stage=stage, close_date="2026-12-26")
    assert deal["probability"] == fixed
    path = f"/deals/{deal['id']}"
    assert refused(api, "PATCH", path, close_date="2026-12-27") == late
    assert refused(api, "PATCH", path, probability=60) == odd
    assert refused(api, "PATCH", path, close_date="2026-12-27", probability=60) == late | odd
    assert api.patch(path, close_date="2026-11-30", probability=fixed)["close_date"] == "2026-11-30"


def test_a_main_contact_fills_in_an_empty_organization(api):
    api.organization()
    api.organization(name="Other")
    api.contact(organization_id=1)
    assert api.deal(contact_id=1)["organization_id"] == 1
    assert api.deal(contact_id=1, organization_id=2)["organization_id"] == 2
    assert api.deal(contact_id=1, organization_id=None)["organization_id"] is None
    assert api.patch(f"/deals/{api.deal()['id']}", contact_id=1)["organization_id"] == 1
    assert api.patch(f"/deals/{api.deal(organization_id=2)['id']}", contact_id=1)["organization_id"] == 2


@pytest.mark.parametrize("kind", ["organizations", "contacts", "deals"])
@pytest.mark.parametrize("wrong", ["99", "abc", "0", str(10**30)])
def test_a_record_that_does_not_exist(api, kind, wrong):
    for reply in (
        api.get(f"/{kind}/{wrong}", 404),
        api.patch(f"/{kind}/{wrong}", 404, name="New name"),
        api.delete(f"/{kind}/{wrong}", 404),
        api.get(f"/{kind}/{wrong}/links", 404),
    ):
        assert reply == {"detail": f"That {kind[:-1]} doesn't exist. It may have been deleted."}


def test_an_address_with_too_many_digits_does_not_open_another_record(api):
    api.organization()
    api.get("/organizations/" + "0" * 19 + "19", 404)


def test_a_request_that_is_not_json(api):
    reply = api.client.post("/api/organizations", content="{oops", headers={"content-type": "application/json"})
    assert reply.status_code == 422
    assert reply.json() == {"detail": "The request couldn't be read", "fields": {}}


def test_a_refused_change_changes_nothing(api):
    api.deal()
    before = api.everything()
    refused(api, "PATCH", "/deals/1", name="New name", contact_id=99)
    assert api.everything() == before


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_a_closed_deal_can_be_edited_and_moved_when_the_computers_date_goes_back(api, stage):
    """Travelling west can put today before the day a deal closed."""
    deal = api.deal(stage=stage, close_date="2026-12-26")
    path = f"/deals/{deal['id']}"
    api.set_today(date(2026, 12, 25))
    assert api.patch(path, name="Renamed")["close_date"] == "2026-12-26"
    assert api.post(f"{path}/move", 200, stage=stage)["close_date"] == "2026-12-26"
    assert refused(api, "PATCH", path, close_date="2026-12-26").keys() == {"close_date"}

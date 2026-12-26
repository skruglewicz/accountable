"""R41: what stays, what goes, and the counts shown before deleting."""

import pytest


@pytest.fixture
def linked(api):
    """An organization with two contacts and two deals, activities on each, and one deal that has moved."""
    api.organization()
    for name in ("Priya Shah", "Omar Bell"):
        api.contact(name=name, organization_id=1)
    api.deal(contact_id=1)
    api.deal(contact_id=1)
    for _ in range(3):
        api.activity(contact_id=1, follow_up_date="2027-01-05")
    api.activity(contact_id=2)
    for _ in range(2):
        api.activity(deal_id=1)
    api.patch("/deals/1", stage="Proposal")


def test_an_organization_leaves_its_contacts_and_deals(api, linked):
    assert api.get("/organizations/1/links") == {"contacts": 2, "deals": 2}
    api.delete("/organizations/1")
    assert [contact["organization_id"] for contact in api.get("/contacts")] == [None, None]
    assert [deal["organization_id"] for deal in api.get("/deals")] == [None, None]
    assert len(api.everything()["activities"]) == 6


def test_a_contact_leaves_their_deals_and_takes_their_own_activities(api, linked):
    assert api.get("/contacts/1/links") == {"deals": 2, "activities": 3}
    api.delete("/contacts/1")
    assert [deal["contact_id"] for deal in api.get("/deals")] == [None, None]
    assert len(api.get("/deals/1/timeline")) == 3
    assert len(api.get("/contacts/2/timeline")) == 1
    assert len(api.everything()["activities"]) == 3


def test_a_deal_takes_its_activities_and_stage_changes(api, linked):
    assert api.get("/deals/1/links") == {"activities": 2, "stage_changes": 1}
    assert api.get("/deals/2/links") == {"activities": 0, "stage_changes": 0}
    api.delete("/deals/1")
    assert len(api.get("/organizations")) == 1
    assert len(api.get("/contacts")) == 2
    left = api.everything()
    assert (len(left["activities"]), len(left["stage_changes"])) == (4, 0)


def test_an_activity_leaves_its_contact(api, linked):
    api.delete("/activities/1")
    assert api.get("/contacts/1/links")["activities"] == 2


def test_closed_deals_count_too(api, linked):
    api.patch("/deals/1", stage="Won")
    assert api.get("/organizations/1/links")["deals"] == 2

"""R21 to R25: the same rules, whichever route a stage change comes in by."""

import pytest
from app.db import OPEN_STAGES, STAGES

USUAL = {"New": 10, "Qualified": 25, "Proposal": 50, "Negotiation": 75, "Won": 100, "Lost": 0}
CLOSED = ("Won", "Lost")
TODAY = "2026-12-26"
LATER = "2027-02-28"


@pytest.fixture(params=["edit", "move"])
def change(request, api):
    """Changes a deal's stage, once by the form and once by the board."""

    def _change(deal, stage, status=200, **extra):
        if request.param == "edit":
            return api.patch(f"/deals/{deal['id']}", status, stage=stage, **extra)
        return api.post(f"/deals/{deal['id']}/move", status, stage=stage, **extra)

    return _change


def add(api, stage, **values):
    closed = {"close_date": "2026-11-15"} if stage in CLOSED else {}
    return api.deal(stage=stage, **closed | values)


def moves(api, deal):
    return [
        entry["description"] for entry in api.get(f"/deals/{deal['id']}/timeline") if entry["kind"] == "stage_change"
    ]


@pytest.mark.parametrize("was", STAGES)
@pytest.mark.parametrize("end", STAGES)
def test_every_change_sets_the_probability_and_adds_an_entry(api, change, was, end):
    if was == end:
        return
    deal = add(api, was, value=100)
    reopening = was in CLOSED and end in OPEN_STAGES
    after = change(deal, end, **{"close_date": LATER} if reopening else {})
    assert (after["stage"], after["probability"]) == (end, USUAL[end])
    assert moves(api, deal) == [f"Moved from {was} to {end}"]
    assert after["close_date"] == (TODAY if end in CLOSED else LATER if reopening else deal["close_date"])
    assert api.get(f"/deals/{deal['id']}") == after


@pytest.mark.parametrize("stage", STAGES)
def test_adding_a_deal_sets_the_probability_and_adds_no_entry(api, stage):
    deal = add(api, stage)
    assert deal["probability"] == USUAL[stage]
    assert api.get(f"/deals/{deal['id']}/timeline") == []


@pytest.mark.parametrize("stage", CLOSED)
def test_a_deal_added_as_won_or_lost_closes_today_unless_told_otherwise(api, stage):
    assert api.post("/deals", name="D", value=1, stage=stage)["close_date"] == TODAY
    assert api.post("/deals", name="D", value=1, stage=stage, close_date="2026-10-01")["close_date"] == "2026-10-01"


def test_a_probability_set_by_hand_stays_until_the_stage_changes(api, change):
    deal = api.deal(probability=40)
    assert deal["probability"] == 40
    assert api.patch(f"/deals/{deal['id']}", name="Renamed", stage="New")["probability"] == 40
    assert api.post(f"/deals/{deal['id']}/move", 200, stage="New")["probability"] == 40
    assert change(deal, "Qualified")["probability"] == 25
    assert api.patch(f"/deals/{deal['id']}", probability=33)["probability"] == 33


def test_an_empty_probability_means_the_usual_one(api):
    deal = api.deal(stage="Proposal", probability=None)
    assert deal["probability"] == 50
    api.patch(f"/deals/{deal['id']}", probability=60)
    assert api.patch(f"/deals/{deal['id']}", probability=None)["probability"] == 50


def test_the_form_can_set_the_probability_and_closing_date_with_the_stage(api):
    deal = api.deal()
    after = api.patch(f"/deals/{deal['id']}", stage="Proposal", probability=65)
    assert (after["probability"], moves(api, deal)) == (65, ["Moved from New to Proposal"])
    assert api.patch(f"/deals/{deal['id']}", stage="Won", close_date="2026-12-20")["close_date"] == "2026-12-20"


def test_a_closing_date_can_be_edited_afterwards(api, change):
    deal = api.deal()
    change(deal, "Won")
    assert api.patch(f"/deals/{deal['id']}", close_date="2026-12-01")["close_date"] == "2026-12-01"
    assert api.patch(f"/deals/{deal['id']}", name="Renamed")["close_date"] == "2026-12-01"


@pytest.mark.parametrize("was", CLOSED)
def test_reopening_needs_a_date_from_today_on(api, change, was):
    deal = add(api, was)
    before = api.everything()
    assert change(deal, "Proposal", 422)["fields"] == {"close_date": "Choose a new expected close date"}
    assert change(deal, "Proposal", 422, close_date="2026-12-25")["fields"] == {
        "close_date": "Choose today or a later date"
    }
    assert api.everything() == before
    assert change(deal, "Proposal", close_date=TODAY)["close_date"] == TODAY


def test_an_open_deal_may_be_moved_or_edited_with_a_past_date(api, change):
    deal = api.deal(close_date="2026-12-01")
    assert change(deal, "Qualified")["close_date"] == "2026-12-01"


def status(api, contact):
    return api.get(f"/contacts/{contact['id']}")["status"]


def test_winning_makes_the_main_contact_a_customer(api, change):
    winner, other = api.contact(), api.contact()
    deal = api.deal(contact_id=winner["id"])
    for stage in ("Negotiation", "Lost"):
        change(deal, stage)
        assert status(api, winner) == "lead"
    change(deal, "Won")
    assert (status(api, winner), status(api, other)) == ("customer", "lead")


def test_adding_a_won_deal_makes_the_main_contact_a_customer(api):
    winner, loser = api.contact(), api.contact(status="qualified")
    add(api, "Won", contact_id=winner["id"])
    add(api, "Lost", contact_id=loser["id"])
    assert (status(api, winner), status(api, loser)) == ("customer", "qualified")


def test_a_new_main_contact_on_a_won_deal_becomes_a_customer(api):
    first, second = api.contact(), api.contact()
    deal = add(api, "Won", contact_id=first["id"])
    api.patch(f"/deals/{deal['id']}", contact_id=second["id"])
    assert status(api, second) == "customer"
    api.patch(f"/deals/{deal['id']}", contact_id=None)
    assert status(api, first) == "customer"


def test_a_main_contact_chosen_while_winning_becomes_a_customer(api):
    first, second = api.contact(), api.contact()
    deal = api.deal(contact_id=first["id"])
    api.patch(f"/deals/{deal['id']}", contact_id=second["id"], stage="Won")
    assert (status(api, first), status(api, second)) == ("lead", "customer")


def test_a_status_is_kept_after_reopening_or_a_change_by_hand(api, change):
    contact = api.contact()
    deal = api.deal(contact_id=contact["id"])
    change(deal, "Won")
    change(deal, "Negotiation", close_date=LATER)
    assert status(api, contact) == "customer"
    change(deal, "Won")
    api.patch(f"/contacts/{contact['id']}", status="qualified")
    api.patch(f"/deals/{deal['id']}", name="Renamed", contact_id=contact["id"], stage="Won")
    api.post(f"/deals/{deal['id']}/move", 200, stage="Won")
    assert status(api, contact) == "qualified"


@pytest.mark.parametrize(
    ("stages", "furthest"),
    [
        (["Qualified"], "Qualified"),
        (["Negotiation", "New"], "Negotiation"),
        (["Won"], "New"),
        (["Proposal", "Lost"], "Proposal"),
        (["Proposal", "Won", "Qualified"], "Proposal"),
        (["Won", "Negotiation"], "Negotiation"),
    ],
)
def test_the_furthest_open_stage_is_kept(api, change, stages, furthest):
    deal = api.deal()
    for stage in stages:
        extra = {"close_date": LATER} if deal["stage"] in CLOSED else {}
        deal = change(deal, stage, **extra)
    assert deal["furthest_stage"] == furthest


@pytest.mark.parametrize(
    ("stage", "furthest"), [("New", "New"), ("Proposal", "Proposal"), ("Won", "New"), ("Lost", "New")]
)
def test_the_furthest_stage_of_a_new_deal(api, stage, furthest):
    assert add(api, stage)["furthest_stage"] == furthest

"""The dashboard's figures and lists, against a small set of deals worked out by hand: R32 to R39."""

from datetime import date, timedelta

import pytest

NOTHING = {"count": 0, "value": 0, "expected": 0}


@pytest.fixture
def dashboard(api):
    return lambda: api.get("/dashboard")


@pytest.fixture
def worked(api):
    """Ten deals. Today is 26 December 2026, so the twelve months start in January."""
    api.deal(name="A", value=10000, stage="New")  # 10%: 1,000
    api.deal(name="B", value=20001, stage="Qualified")  # 25%: 5,000.25
    api.deal(name="C", value=30001, stage="Qualified", probability=33)  # 9,900.33
    api.deal(name="D", value=40000, stage="Negotiation")  # 75%: 30,000
    api.deal(name="E", value=1000, stage="Won", close_date="2026-12-01")
    api.deal(name="F", value=2000, stage="Won", close_date="2026-12-26")
    api.deal(name="G", value=4000, stage="Won", close_date="2026-11-30")
    api.deal(name="H", value=8000, stage="Won", close_date="2026-01-01")
    api.deal(name="I", value=16000, stage="Won", close_date="2025-12-31")
    api.deal(name="J", value=32000, stage="Lost", close_date="2026-12-10")


def months(found):
    return {month["month"]: (month["revenue"], month["deals"]) for month in found["months"]}


def funnel(found):
    return [(step["stage"], step["count"], step["value"]) for step in found["funnel"]]


def described(entries):
    return [entry["description"] for entry in entries]


def test_deals_won_are_counted_in_the_month_they_closed(worked, dashboard):
    found = dashboard()
    assert found["today"] == "2026-12-26"
    assert [month["month"] for month in found["months"]] == [f"2026-{month:02}" for month in range(1, 13)]
    wins = {month: won for month, won in months(found).items() if won != (0, 0)}
    assert wins == {"2026-01": (8000, 1), "2026-11": (4000, 1), "2026-12": (3000, 2)}


@pytest.mark.parametrize(
    ("today", "first", "last"),
    [
        (date(2027, 1, 1), "2026-02", "2027-01"),
        (date(2028, 2, 29), "2027-03", "2028-02"),
        (date(2026, 12, 31), "2026-01", "2026-12"),
    ],
)
def test_the_twelve_months_end_with_this_one(api, dashboard, today, first, last):
    api.set_today(today)
    found = [month["month"] for month in dashboard()["months"]]
    assert (len(found), found[0], found[-1]) == (12, first, last)


def test_open_pipeline_by_stage(worked, dashboard):
    found = dashboard()
    assert found["stages"] == [
        {"stage": "New", "count": 1, "value": 10000, "expected": 1000},
        {"stage": "Qualified", "count": 2, "value": 50002, "expected": 14901},
        {"stage": "Proposal", **NOTHING},
        {"stage": "Negotiation", "count": 1, "value": 40000, "expected": 30000},
    ]
    assert found["open"] == {"count": 4, "value": 100002, "expected": 45901}


def test_expected_revenue_is_rounded_once_at_the_end(api, dashboard):
    """Half a dollar in each of two stages is a dollar in all. Halves round up, as on the board."""
    api.deal(value=5, stage="New")
    api.deal(value=1, stage="Proposal")
    found = dashboard()
    assert [stage["expected"] for stage in found["stages"]] == [1, 0, 1, 0]
    assert found["open"]["expected"] == 1


def test_the_funnel_counts_every_deal_that_reached_each_stage(worked, dashboard):
    # Won: E to I, 31,000. J was created as Lost, so it only counts in New.
    assert funnel(dashboard()) == [
        ("New", 10, 163002),
        ("Qualified", 8, 121002),
        ("Proposal", 6, 71000),
        ("Negotiation", 6, 71000),
        ("Won", 5, 31000),
    ]


def test_the_funnel_keeps_the_furthest_stage_of_lost_reopened_and_returned_deals(api, dashboard):
    api.deal(value=100)
    api.patch("/deals/1", stage="Proposal")
    reached_proposal = [
        ("New", 1, 100),
        ("Qualified", 1, 100),
        ("Proposal", 1, 100),
        ("Negotiation", 0, 0),
        ("Won", 0, 0),
    ]
    assert funnel(dashboard()) == reached_proposal
    api.patch("/deals/1", stage="Lost")
    assert funnel(dashboard()) == reached_proposal
    api.patch("/deals/1", stage="Won")
    assert funnel(dashboard()) == [(stage, 1, 100) for stage in ("New", "Qualified", "Proposal", "Negotiation", "Won")]
    api.patch("/deals/1", stage="New", close_date="2027-01-31")
    assert funnel(dashboard()) == reached_proposal
    assert months(dashboard())["2026-12"] == (0, 0)


def test_with_no_data_every_figure_is_zero(dashboard):
    found = dashboard()
    assert set(months(found).values()) == {(0, 0)}
    assert found["open"] == NOTHING
    assert found["stages"] == [{"stage": stage, **NOTHING} for stage in ("New", "Qualified", "Proposal", "Negotiation")]
    assert funnel(found) == [(stage, 0, 0) for stage in ("New", "Qualified", "Proposal", "Negotiation", "Won")]
    assert found["follow_ups"] == found["recently_done"] == found["recent"] == []


def test_follow_ups_are_soonest_first_so_overdue_ones_lead(api, dashboard):
    api.contact()
    api.deal()
    for day, about in [
        ("2027-01-05", {"deal_id": 1}),
        ("2026-12-26", {"contact_id": 1}),
        ("2026-12-24", {"deal_id": 1}),
    ]:
        api.activity(description=day, follow_up_date=day, **about)
    api.activity(description="No follow-up", contact_id=1)
    api.activity(description="Done", contact_id=1, follow_up_date="2026-12-20", done=True)
    found = dashboard()["follow_ups"]
    assert described(found) == ["2026-12-24", "2026-12-26", "2027-01-05"]
    assert [entry["overdue_days"] for entry in found] == [2, None, None]
    assert [entry["deal_name"] or entry["contact_name"] for entry in found] == [
        "Network upgrade",
        "Priya Shah",
        "Network upgrade",
    ]


def test_the_last_ten_done_can_be_marked_not_done_again(api, dashboard):
    api.contact()
    for n in range(1, 13):
        api.activity(description=f"{n}", contact_id=1, follow_up_date="2026-12-20")
    for n in range(1, 13):
        api.patch(f"/activities/{n}", done=True)
    assert described(dashboard()["recently_done"]) == [str(n) for n in range(12, 2, -1)]
    assert dashboard()["follow_ups"] == []
    api.patch("/activities/7", done=False)
    assert described(dashboard()["follow_ups"]) == ["7"]
    assert described(dashboard()["recently_done"]) == ["12", "11", "10", "9", "8", "6", "5", "4", "3", "2"]


def test_recent_activity_is_the_ten_latest_activities_and_stage_changes_together(api, dashboard):
    api.contact()
    api.deal()
    yesterday = api.client.app.state.settings.now() - timedelta(days=1)
    for n in range(12):
        api.activity(description=f"{n}", contact_id=1, occurred_at=(yesterday - timedelta(hours=n)).isoformat())
    api.patch("/deals/1", stage="Qualified")
    api.patch("/deals/1", stage="Proposal")
    found = dashboard()["recent"]
    assert described(found) == ["Moved from Qualified to Proposal", "Moved from New to Qualified", *map(str, range(8))]
    assert (found[0]["kind"], found[0]["deal_name"]) == ("stage_change", "Network upgrade")
    assert (found[2]["kind"], found[2]["contact_name"]) == ("activity", "Priya Shah")

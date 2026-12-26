"""R26 and R37: late from the day after the date, not on it."""

from datetime import date

import pytest

DAYS = [
    (date(2027, 2, 27), None),
    (date(2027, 2, 28), None),
    (date(2027, 3, 1), 1),
    (date(2027, 3, 5), 5),
    (date(2028, 2, 28), 365),
]


@pytest.mark.parametrize(("today", "days"), DAYS)
def test_a_deal_is_late_from_the_day_after_its_close_date(api, today, days):
    api.deal(close_date="2027-02-28")
    api.set_today(today)
    assert api.get("/deals/1")["late_days"] == days
    assert api.get("/deals")[0]["late_days"] == days


@pytest.mark.parametrize("stage", ["Won", "Lost"])
def test_a_closed_deal_is_never_late(api, stage):
    assert api.deal(stage=stage, close_date="2026-01-01")["late_days"] is None


@pytest.mark.parametrize(("today", "days"), DAYS)
def test_a_follow_up_is_overdue_from_the_day_after_its_date(api, today, days):
    api.contact()
    api.activity(contact_id=1, follow_up_date="2027-02-28")
    api.set_today(today)
    assert api.get("/contacts/1/timeline")[0]["overdue_days"] == days


def test_a_follow_up_that_is_done_is_not_overdue(api):
    api.contact()
    assert api.activity(contact_id=1, follow_up_date="2026-12-01")["overdue_days"] == 25
    assert api.patch("/activities/1", done=True)["overdue_days"] is None


def test_winning_uses_the_day_it_happens(api):
    api.deal()
    api.set_today(date(2027, 1, 1))
    assert api.patch("/deals/1", stage="Won")["close_date"] == "2027-01-01"

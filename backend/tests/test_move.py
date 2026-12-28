"""R28 and R31: where a card lands, and that a move is saved whole or not at all."""

from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import event


@pytest.fixture
def board(api):
    """Three deals in New, a at the top, and two in Won."""
    contact = api.contact()["id"]
    ids = {name: api.deal(name=name, contact_id=contact)["id"] for name in "cba"}
    api.patch("/contacts/1", status="lead")
    return ids | {name: api.deal(name=name, stage="Won", close_date="2026-12-01")["id"] for name in "yx"}


def move(api, board, name, stage, before=None, status=200, **extra):
    return api.post(f"/deals/{board[name]}/move", status, stage=stage, before_deal_id=board.get(before), **extra)


def test_new_deals_go_to_the_top(api, board):
    assert api.column("New") == ["a", "b", "c"]


@pytest.mark.parametrize(
    ("name", "before", "expected"),
    [
        ("c", "a", "cab"),
        ("a", "c", "bac"),
        ("a", None, "bca"),
        ("b", "c", "abc"),
        ("c", None, "abc"),
        ("c", "b", "acb"),
    ],
)
def test_moving_within_a_column_changes_only_the_place(api, board, name, before, expected):
    deal = api.get(f"/deals/{board[name]}")
    after = move(api, board, name, "New", before)
    assert "".join(api.column("New")) == expected
    assert after | {"position": 0} == deal | {"position": 0}
    assert api.get(f"/deals/{board[name]}/timeline") == []


@pytest.mark.parametrize(("before", "expected"), [("x", "bxy"), ("y", "xby"), (None, "xyb")])
def test_moving_across_columns(api, board, before, expected):
    move(api, board, "b", "Won", before)
    assert "".join(api.column("Won")) == expected
    assert api.column("New") == ["a", "c"]
    assert sorted(deal["position"] for deal in api.get("/deals")) == [0, 0, 1, 1, 2]


def test_moving_to_an_empty_column(api, board):
    move(api, board, "b", "Proposal")
    assert api.column("Proposal") == ["b"]


def test_moving_leaves_other_deals_dates_alone(api, board):
    before = api.get(f"/deals/{board['a']}")
    move(api, board, "c", "New", "a")
    assert api.get(f"/deals/{board['a']}")["updated_at"] == before["updated_at"]


def test_a_stage_changed_in_the_form_goes_to_the_top(api, board):
    api.patch(f"/deals/{board['c']}", stage="Won")
    assert api.column("Won") == ["c", "x", "y"]
    api.patch(f"/deals/{board['y']}", name="y2", stage="Won")
    assert api.column("Won") == ["c", "x", "y2"]


def test_order_holds_after_a_deal_is_deleted(api, board):
    api.delete(f"/deals/{board['b']}")
    move(api, board, "c", "New", "a")
    assert api.column("New") == ["c", "a"]


@pytest.mark.parametrize("before", ["x", "a"])
def test_a_place_that_is_not_in_the_column_is_refused(api, board, before):
    reply = move(api, board, "a", "New", before, 422)
    assert reply["fields"] == {"before_deal_id": "That place on the board has changed. Refresh and try again"}


def test_a_close_date_is_only_for_reopening(api, board):
    assert move(api, board, "a", "Qualified", None, 422, close_date="2027-03-01")["fields"].keys() == {"close_date"}


def test_moving_needs_a_stage_and_a_deal(api, board):
    assert api.post(f"/deals/{board['a']}/move", 422, before_deal_id=None)["fields"] == {"stage": "Choose a stage"}
    api.post("/deals/99/move", 404, stage="Won")


@pytest.mark.parametrize("step", ["UPDATE deals", "INSERT INTO stage_changes", "UPDATE contacts"])
@pytest.mark.parametrize("route", ["move", "edit"])
def test_a_change_that_fails_halfway_changes_nothing(api, board, step, route):
    before = api.everything()
    reached = []

    def fail(conn, cursor, statement, *_):
        if statement.startswith(step):
            reached.append(statement)
            raise RuntimeError("The disk is full")

    # After the statement has run, so there's something to undo.
    event.listen(api.engine, "after_cursor_execute", fail)
    with pytest.raises(RuntimeError, match="disk is full"):
        if route == "move":
            move(api, board, "b", "Won", "y")
        else:
            api.patch(f"/deals/{board['b']}", stage="Won")
    event.remove(api.engine, "after_cursor_execute", fail)
    assert reached
    assert api.everything() == before


def test_a_reply_is_sent_only_after_the_change_is_saved(api, board):
    """If saving itself fails, the app must not report success."""

    def fail(conn):
        raise RuntimeError("The disk is full")

    event.listen(api.engine, "commit", fail)
    # What a browser would get, in place of the error itself.
    browser = TestClient(api.client.app, base_url="http://127.0.0.1", raise_server_exceptions=False)
    assert browser.post(f"/api/deals/{board['b']}/move", json={"stage": "Won"}).status_code == 500
    event.remove(api.engine, "commit", fail)
    assert api.column("New") == ["a", "b", "c"]


def test_moves_at_the_same_moment_are_all_saved(api, board):
    """Quick drags overlap. SQLite refuses one of two overlapping changes that both read before they write."""
    stages = ["Qualified", "Proposal", "Negotiation", "New"] * 10
    with ThreadPoolExecutor(8) as pool:
        list(pool.map(lambda pair: move(api, board, pair[1], stages[pair[0]]), enumerate("abc" * 13)))
    deals = [deal for deal in api.get("/deals") if deal["stage"] != "Won"]
    for stage in set(stages):
        places = sorted(deal["position"] for deal in deals if deal["stage"] == stage)
        assert places == list(range(len(places)))

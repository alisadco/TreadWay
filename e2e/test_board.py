import pytest


@pytest.fixture
def board(app):
    """Two tickets in Estimate and an empty Working column."""
    app.tickets = [app.new_ticket(("Flat repair", 25)), app.new_ticket(("Rotate", 40))]
    app.post("/board", {"columns": [{"id": "work", "name": "Working"}], "placements": []})
    app.reload()
    app.card(app.tickets[0])
    return app


def shows(app, column, tickets):
    app.until(lambda: app.cards(column) == [f"#{t}" for t in tickets], f"{column} should show {tickets}")


def test_drag_a_ticket_to_another_column(board):
    one, two = board.tickets
    board.drag(board.card(one), board.column("Working"), y=200)
    shows(board, "Working", [one])
    board.until(lambda: {"ticketId": one, "columnId": "work"} in board.get("/board")["placements"], "the move was not saved")
    board.reload()
    shows(board, "Working", [one])
    shows(board, "Estimate", [two])


def test_drag_a_ticket_above_another(board):
    one, two = board.tickets
    shows(board, "Estimate", [one, two])
    board.drag(board.card(two), board.card(one), y=-40)
    shows(board, "Estimate", [two, one])


def test_drag_a_ticket_with_a_finger(board):
    one, two = board.tickets
    board.touch_drag(board.card(one), board.column("Working"), y=200)
    shows(board, "Working", [one])
    board.until(lambda: {"ticketId": one, "columnId": "work"} in board.get("/board")["placements"], "the move was not saved")
    board.not_see("Grand total")  # letting go doesn't open the ticket
    board.touch_drag(board.card(two), board.column("Working"), y=200, hold=0)  # a swipe
    shows(board, "Estimate", [two])


def test_an_unpaid_ticket_cannot_go_to_invoice(board):
    one, two = board.tickets
    board.drag(board.card(one), board.column("Invoice"), y=200)
    board.answer("fully paid")
    shows(board, "Invoice", [])
    shows(board, "Estimate", [one, two])


def test_add_a_column(board):
    board.click("+ Add column")
    board.fill("Column name", "working")
    board.click("Add column")
    board.see("You already have a column with that name.")
    board.fill("Column name", "Waiting")
    board.click("Add column")
    board.column("Waiting")
    board.until(lambda: len(board.get("/board")["columns"]) == 2, "the column was not saved")
    board.reload()
    board.column("Waiting")


def test_reorder_and_delete_columns(board):
    one, _ = board.tickets
    board.post("/board", {"columns": [{"id": "work", "name": "Working"}, {"id": "wait", "name": "Waiting"}],
                          "placements": [{"ticketId": one, "columnId": "work"}]})
    board.reload()
    board.open("Shops")
    board.click("Move Waiting up")
    board.until(lambda: [c["id"] for c in board.get("/board")["columns"]] == ["wait", "work"], "the order was not saved")
    board.click("Delete", nth=1)
    board.see("Move the 1 ticket(s) out of “Working” before deleting it.")
    board.click("Delete", nth=0)
    board.answer("Delete the empty “Waiting” column?")
    board.not_see("Waiting")
    board.open("Workflow")
    board.column("Working")
    assert "Waiting" not in board.words()


def test_search_and_tags(board):
    one, two = board.tickets
    board.click("Add tag")
    board.fill("Tag name", "Rush")
    board.click("Color #c81e1e")
    board.click("Add")
    board.see("Rush")
    board.until(lambda: not board.window().find_elements("css selector", ".tag-form"), "the tag form did not close")
    board.click("Add tag")
    board.click("Remove tag Rush")
    board.not_see("Rush")
    board.fill("Search tickets", "rotate")
    shows(board, "Estimate", [two])
    board.fill("Search tickets", f"#{one}")
    shows(board, "Estimate", [one])

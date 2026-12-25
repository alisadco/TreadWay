def saved(app, ticket):
    return next(t for t in app.get("/tickets") if t["id"] == ticket)


def test_new_ticket_with_a_new_customer_and_car(app):
    app.click("+ New ticket")
    app.see("New ticket")
    app.fill("Customer", "Bo Diaz")
    app.click("+ New customer")
    assert app.value("First") == "Bo" and app.value("Last") == "Diaz"
    app.click("+ Add car")
    app.see("Phone number is required")
    app.fill("Phone number", "313-555-0123")
    app.click("+ Add car")
    app.fill("Year", 2020)
    app.click("Red")
    app.fill("Make", "Ford")
    app.fill("Model", "Escape")
    app.fill("License plate", "XYZ789")
    app.fill("Odometer in", 41000)
    app.close()
    app.until(lambda: "Red 2020 Ford Escape" in app.value("Vehicle"), "the car was not added")
    app.close()
    app.see("Bo Diaz", "Red 2020 Ford Escape", "XYZ789")
    app.reload()
    app.see("Bo Diaz", "Red 2020 Ford Escape", "XYZ789")


def test_picking_a_customer_fills_in_their_only_car(app):
    app.new_car(app.new_customer())
    ticket = app.new_ticket()
    app.reload()
    app.open_ticket(ticket)
    app.fill("Customer", "0199")
    app.find('//div[contains(@class, "menu")]//button[contains(., "Ann Lee")]').click()
    app.until(lambda: "Blue 2019 Honda Civic" in app.value("Vehicle"), "the car was not filled in")
    app.until(lambda: saved(app, ticket)["customerName"] == "Ann Lee", "the customer was not saved")
    app.close()

    # the ticket is now part of the customer's history, and an edit shows up on the card
    app.open_ticket(ticket)
    app.click("Edit", nth=0)
    app.click("Customer history")
    app.see(f"#{ticket},")
    app.fill("Last", "Smith")
    app.close()
    app.until(lambda: "Ann Smith" in app.value("Customer"), "the new name is not shown")


def test_parts_labor_tax_and_discount_add_up(app):
    app.new_item(price=100, quantity=10)
    app.post("/profile", {"taxRate": 10, "taxLabor": False, "address": "1 Main", "phone": "", "logo": ""})
    ticket = app.new_ticket()
    app.reload()
    app.open_ticket(ticket)
    app.click("+ New service")
    app.fill("Service name", "New tires")
    app.choose("Add a part from inventory", "Tire")
    app.fill("Qty", 2)
    app.click("+ Labor")
    app.see("Subtotal: $350.00", "Tax: $20.00", "Grand total: $370.00")
    app.fill("Amount", 50)
    app.see("Discount $50.00, now $300.00")
    app.fill("Amount", "")
    app.see("Grand total: $370.00")
    app.close()

    # saved, and the parts came out of stock
    app.until(lambda: saved(app, ticket)["price"] == 370, "the total was not saved")
    assert app.get("/inventory")[0]["quantity"] == 8
    app.see("New tires", "$370.00")


def test_a_canned_service(app):
    app.post("/services", {"services": [{"name": "Alignment", "items": '[{"kind":"misc","name":"Alignment","qty":1,"price":90}]'}]})
    ticket = app.new_ticket()
    app.reload()
    app.open_ticket(ticket)
    app.choose("Add a canned service", "Alignment")
    app.see("Services (1)")
    assert app.value("Service name") == "Alignment"
    app.close()
    app.until(lambda: saved(app, ticket)["service"] == "Alignment", "the service was not saved")


def test_pay_a_deposit_then_the_rest_and_invoice(app):
    ticket = app.new_ticket(("Flat repair", 100))
    app.post("/profile", {"taxRate": 0, "taxLabor": False, "address": "1 Main", "phone": "", "logo": ""})
    app.reload()
    app.open_ticket(ticket)
    app.see("Unpaid", "Grand total: $100.00")
    app.choose("Workflow status", "Invoice")
    app.see("This ticket isn’t fully paid, so it can’t go to Invoice.")

    app.fill("Amount ($)", 500)
    app.click("Record payment")
    app.see("Enter an amount up to $100.00.")
    app.fill("Amount ($)", 30)
    app.choose("Method", "Cash")
    app.click("Record payment")
    app.see("Deposit paid: $30.00, $70.00 due")
    app.until(lambda: app.value("Amount ($)") == "70.00", "the rest was not filled in")
    app.click("Record payment")
    app.see("Paid in full")

    app.click("Print")
    receipt = app.printed()
    for text in [f"Receipt for ticket #{ticket}", "Test Tires", "1 Main", "Flat repair", "$30.00", "$70.00"]:
        assert text in receipt

    app.choose("Workflow status", "Invoice")
    app.close()
    app.until(lambda: app.cards("Invoice") == [f"#{ticket}"], "the ticket did not move")
    app.see("Paid")
    app.reload()
    app.until(lambda: app.cards("Invoice") == [f"#{ticket}"], "the move was not saved")


def test_remove_a_payment(app):
    ticket = app.new_ticket(("Flat repair", 100))
    app.post(f"/tickets/{ticket}/payments", {"method": "CARD", "amount": 30})
    app.reload()
    app.see("Deposit $30.00")
    app.open_ticket(ticket)
    app.click("Remove")
    app.answer("Remove this payment record?", yes=False)
    app.see("Deposit paid: $30.00")
    app.click("Remove")
    app.answer("Remove this payment record?")
    app.see("Unpaid")


def test_warns_before_losing_a_service_without_a_name(app):
    ticket = app.new_ticket()
    app.reload()
    app.open_ticket(ticket)
    app.click("+ New service")
    app.fill("Price", 25)
    app.see("Name this service to save it.")
    app.click("Close")
    app.answer("Close without saving?", yes=False)
    app.fill("Service name", "Patch")
    app.not_see("Name this service to save it.")
    app.close()
    app.until(lambda: saved(app, ticket)["service"] == "Patch", "the service was not saved")


def test_delete_a_ticket(app):
    ticket = app.new_ticket(("Flat repair", 25))
    app.reload()
    app.open_ticket(ticket)
    app.click("Delete ticket")
    app.answer("Delete this ticket?")
    app.until(lambda: app.cards("Estimate") == [], "the ticket is still there")
    assert app.get("/tickets") == []


def test_messages_need_consent_and_twilio(app):
    app.new_customer()
    ticket = app.new_ticket(("Flat repair", 25))
    app.reload()
    app.open_ticket(ticket)
    app.click("Send")
    app.see("Add a customer before sending a message.")
    app.fill("Customer", "Ann")
    app.find('//div[contains(@class, "menu")]//button[contains(., "Ann Lee")]').click()
    app.until(lambda: "Ann Lee" in app.value("Customer"), "the customer was not picked")
    app.click("Send")
    app.see("No messages yet.", "Twilio is not set up")
    app.choose("Pre-made messages", "Car is ready")
    app.until(lambda: app.value("Message").startswith("Hi Ann, your car is ready for pick up. - Test Tires"), "wrong message")
    app.field("Customer agreed").click()
    customer = app.get("/customers?q=Ann")[0]["id"]
    app.until(lambda: app.get(f"/customers/{customer}/messages")["consent"], "consent was not saved")
    assert not app.find('//button[.="Send message"]').is_enabled()

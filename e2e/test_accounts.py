import uuid

from conftest import PASSWORD


def log_in(app, email, password=PASSWORD):
    app.fill("Email", email)
    app.fill("Password", password)
    app.click("Log in")


def test_register_and_create_a_shop(visitor):
    email = f"{uuid.uuid4().hex[:10]}@example.com"
    visitor.click("Create a new account")
    visitor.fill("Full name", "Test User")
    visitor.fill("Email", email)
    visitor.fill("Password", PASSWORD)
    visitor.click("Create account")
    visitor.see("Welcome, Test User")
    visitor.fill("Shop name", "Test Tires")
    visitor.fill("Phone", "313-555-0100")
    visitor.click("Create shop")
    visitor.see("Test Tires", "+ New ticket")


def test_registering_explains_what_is_wrong(visitor):
    email = visitor.new_account()
    visitor.driver.delete_all_cookies()
    visitor.reload()
    visitor.click("Create a new account")
    visitor.fill("Email", "not an email")
    visitor.fill("Password", "short")
    visitor.click("Create account")
    visitor.see("Full name is required", "Password must have 8 to 72 characters")
    visitor.fill("Full name", "Test User")
    visitor.fill("Email", email)
    visitor.fill("Password", PASSWORD)
    visitor.click("Create account")
    visitor.see("That email already has an account")


def test_log_out_and_in_again(app):
    email = app.api("GET", "/api/auth/me")["email"]
    app.open("Account settings")
    app.click("Log out")
    log_in(app, email, "wrong-password")
    app.see("Wrong email or password.")
    log_in(app, email)
    app.see("+ New ticket")
    app.reload()  # still logged in
    app.see("+ New ticket")


def test_font_size_is_remembered(app):
    app.open("Account settings")
    app.choose("Font size", "Extra large")
    app.reload()
    app.see("+ New ticket")
    assert app.driver.execute_script("return getComputedStyle(document.documentElement).fontSize") == "18px"

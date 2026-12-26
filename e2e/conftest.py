import json
import os
import time
import uuid
from urllib.request import urlopen

import pytest
from selenium import webdriver
from selenium.common.exceptions import (ElementClickInterceptedException, ElementNotInteractableException,
                                        NoAlertPresentException, StaleElementReferenceException, TimeoutException,
                                        UnexpectedAlertPresentException)
from selenium.webdriver import ActionChains, Keys
from selenium.webdriver.common.actions.action_builder import ActionBuilder
from selenium.webdriver.common.actions.pointer_input import PointerInput
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait

BASE = os.getenv("BASE_URL", "http://web")
GRID = os.getenv("SELENIUM_URL", "http://browser:4444/wd/hub")
PASSWORD = "password123"

# calls the server the way the app does, as whoever is logged in
API = """
const [method, path, body, form, done] = arguments
const token = () => decodeURIComponent((document.cookie.match(/XSRF-TOKEN=([^;]*)/) || [])[1] || '')
fetch('/api/health').then(() => fetch(path, method === 'GET' ? {} : {
  method, headers: { 'X-XSRF-TOKEN': token(), ...(form ? {} : { 'Content-Type': 'application/json' }) },
  body: form ? new URLSearchParams(body) : body && JSON.stringify(body),
})).then(async (r) => done([r.status, await r.text()]), (e) => done([0, String(e)]))
"""

# keeps errors for the test report, and what would have been printed instead of opening the print window
WATCH_PAGE = """
window.errors = []
window.printed = []
window.addEventListener('error', (e) => window.errors.push(e.message))
window.addEventListener('unhandledrejection', (e) => window.errors.push(String(e.reason)))
document.addEventListener('load', ({ target }) => {
  if (target.tagName !== 'IFRAME') return
  target.contentWindow.print = () => {
    window.printed.push(target.contentDocument.body.innerText)
    target.contentWindow.onafterprint()
  }
}, true)
"""


class App:
    """Uses the app the way a person does: by the words on the screen."""

    def __init__(self, driver):
        self.driver = driver
        self.shop = None

    def until(self, check, message=""):
        ignored = [StaleElementReferenceException, ElementClickInterceptedException, ElementNotInteractableException]
        try:
            return WebDriverWait(self.driver, 15, 0.1, ignored).until(lambda _: check())
        except TimeoutException:
            pass
        try:
            screen = self.window().text
        except UnexpectedAlertPresentException as e:
            pytest.fail(f"{message}\n--- a pop-up was open ---\n{e.alert_text}")
        errors = self.driver.execute_script("return window.errors") or []
        pytest.fail(f"{message}\n--- on screen ---\n{screen}\n--- browser errors ---\n" + "\n".join(errors[-5:]))

    def window(self):
        """The window opened last, or the whole page when there is none."""
        dialogs = self.driver.find_elements(By.CSS_SELECTOR, "dialog[open]")
        return dialogs[-1] if dialogs else self.driver.find_element(By.TAG_NAME, "body")

    def words(self):
        """Everything on screen as one line, however it is laid out."""
        return " ".join(self.window().text.split())

    def _shown(self, xpath):
        return [e for e in self.window().find_elements(By.XPATH, "." + xpath) if e.is_displayed()]

    def find(self, xpath):
        return self.until(lambda: next(iter(self._shown(xpath)), None), f"could not find {xpath}")

    def click(self, name, nth=0):
        """Clicks a button by its words or its label."""
        xpath = f'//button[normalize-space()="{name}" or @aria-label="{name}"]'

        def attempt():
            buttons = [b for b in self._shown(xpath) if b.is_enabled()]
            if len(buttons) <= nth:
                return False
            buttons[nth].click()
            return True
        self.until(attempt, f"could not click {name}")

    def open(self, panel):
        self.find(f'//nav//button[contains(., "{panel}")]').click()
        self.find(f'//h2[.="{panel}"]')

    def field(self, label, nth=0):
        tags = "self::input or self::select or self::textarea"
        xpath = f'//*[{tags}][@aria-label="{label}" or ancestor::label[starts-with(normalize-space(), "{label}")]]'
        return self.until(lambda: (self._shown(xpath) + [None] * (nth + 1))[nth], f"could not find the {label} box")

    def fill(self, label, value, nth=0):
        def attempt():
            box = self.field(label, nth)
            box.click()  # typing alone skips the mouse, which looks to the app like clicking outside a form
            box.send_keys(Keys.CONTROL, "a")
            box.send_keys(Keys.DELETE)
            box.send_keys(str(value))
            return True
        self.until(attempt, f"could not fill {label}")

    def choose(self, label, option):
        """Picks the first option that contains these words."""
        self.until(lambda: self.field(label).find_element(By.XPATH, f'.//option[contains(., "{option}")]').click() or True,
                   f"could not choose {option}")

    def value(self, label, nth=0):
        return self.field(label, nth).get_attribute("value")

    def see(self, *texts):
        for text in texts:
            self.until(lambda: text in self.words(), f"could not see: {text}")

    def not_see(self, text):
        self.until(lambda: text not in self.words(), f"still there: {text}")

    def answer(self, words, yes=True):
        """Checks what a question or notice says, then answers it."""
        box = self.until(lambda: next(iter(self.driver.find_elements(By.CSS_SELECTOR, "dialog.ask[open]")), None),
                         f"no question saying: {words}")
        assert words in box.text
        box.find_elements(By.TAG_NAME, "button")[-1 if yes else 0].click()

    def close(self):
        """Closes the window on top and waits for it to go."""
        count = len(self.driver.find_elements(By.CSS_SELECTOR, "dialog[open]"))
        self.click("Close")
        self.until(lambda: len(self.driver.find_elements(By.CSS_SELECTOR, "dialog[open]")) < count, "the window stayed open")

    def reload(self):
        self.driver.get(BASE)
        self.driver.execute_script(WATCH_PAGE)

    def printed(self):
        return self.until(lambda: self.driver.execute_script("return window.printed.pop()"), "nothing was printed")

    # the board

    def column(self, name):
        return self.find(f'//section[@aria-label="{name}"]')

    def cards(self, column):
        return [c.text.split(" ")[0] for c in self.column(column).find_elements(By.CSS_SELECTOR, ".ticket header > span:first-child")]

    def card(self, ticket):
        return self.find(f'//div[@draggable="true"][.//header/span[1][starts-with(., "#{ticket}")]]')

    def open_ticket(self, ticket):
        self.card(ticket).find_element(By.TAG_NAME, "h3").click()
        self.see("Grand total")

    def drag(self, thing, target, y=0):
        """Really drags with the mouse. y moves the drop above or below the middle."""
        (ActionChains(self.driver).move_to_element(thing).click_and_hold().move_by_offset(8, 8).pause(0.1)
         .move_to_element_with_offset(target, 0, y).pause(0.1).move_by_offset(1, 1).pause(0.1).release().perform())

    def touch_drag(self, thing, target, y=0, hold=0.6):
        """Presses with a finger, holds, slides to the target and lets go."""
        actions = ActionBuilder(self.driver, mouse=PointerInput("touch", "finger"), duration=300)
        finger = actions.pointer_action
        finger.move_to(thing, 0, 0).pointer_down().pause(hold)
        finger.move_to(target, 0, y).pause(0.3).pointer_up()
        actions.perform()

    # straight to the server, to prepare a test quickly or to check what was really saved

    def api(self, method, path, body=None, form=False, expect=(200, 201, 204)):
        status, text = self.driver.execute_async_script(API, method, path, body, form)
        assert status in expect, f"{method} {path}: {status} {text}"
        return json.loads(text) if text[:1] in ("{", "[") else None

    def get(self, path):
        return self.api("GET", f"/api/shops/{self.shop}{path}")

    def post(self, path, body=None):
        return self.api("POST", f"/api/shops/{self.shop}{path}", body)

    def new_account(self):
        """Logs in as someone new, without going through the screens."""
        email = f"{uuid.uuid4().hex[:10]}@example.com"
        self.driver.delete_all_cookies()
        self.api("POST", "/api/auth/register", {"fullName": "Test User", "email": email, "password": PASSWORD})
        self.api("POST", "/api/auth/login", {"email": email, "password": PASSWORD}, form=True)
        return email

    def new_shop(self, name="Test Tires"):
        self.shop = self.api("POST", "/api/shops", {"name": name, "phone": "313-555-0100"})["id"]
        return self.shop

    def new_ticket(self, *services):
        """Each service is a name and a price."""
        ticket = self.post("/tickets")["id"]
        if services:
            self.post(f"/tickets/{ticket}", {"customerId": None, "vehicleId": None, "odoIn": None, "odoOut": None, "tags": [],
                                             "services": [{"name": n, "price": p, "items": "[]", "extra": "{}"} for n, p in services]})
        return ticket

    def new_customer(self, first="Ann", last="Lee", phone="313-555-0199"):
        return self.post("/customers", {"firstName": first, "lastName": last, "phone": phone, "email": "ann@example.com",
                                        "address": "", "city": "", "state": "MI", "zip": ""})["id"]

    def new_car(self, customer, **changes):
        return self.post(f"/customers/{customer}/cars", {"year": 2019, "make": "Honda", "model": "Civic", "trim": "", "color": "Blue",
                                                         "vin": "", "plate": "ABC123", "plateState": "MI", **changes})["id"]

    def new_item(self, name="Tire", price=100, quantity=10, minimum=4, maximum=12):
        self.post("/inventory", {"name": name, "cost": 35, "price": price, "quantity": quantity, "minQty": minimum, "maxQty": maximum})


def wait_for(url):
    for _ in range(90):
        try:
            urlopen(url, timeout=3)
            return
        except OSError:
            time.sleep(2)
    raise RuntimeError(f"{url} never came up")


@pytest.fixture(scope="session")
def driver():
    wait_for(f"{BASE}/api/health")
    wait_for(GRID + "/status")
    options = webdriver.ChromeOptions()
    options.add_argument("--window-size=1600,1000")
    options.unhandled_prompt_behavior = "ignore"
    driver = webdriver.Remote(GRID, options=options)
    driver.set_script_timeout(20)
    yield driver
    driver.quit()


@pytest.fixture
def visitor(driver):
    """The app with nobody logged in."""
    try:
        driver.switch_to.alert.dismiss()  # left open by a test that failed
    except NoAlertPresentException:
        pass
    app = App(driver)
    driver.get(BASE)
    driver.delete_all_cookies()
    driver.execute_script("localStorage.clear()")
    app.reload()
    return app


@pytest.fixture
def app(visitor):
    """The app with a new account and an empty shop, so tests never depend on each other."""
    visitor.new_account()
    visitor.new_shop()
    visitor.reload()
    visitor.see("+ New ticket")
    return visitor

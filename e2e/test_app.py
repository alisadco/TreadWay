import os
import time
import uuid
from urllib.request import urlopen

import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
from selenium.webdriver.support.ui import WebDriverWait

BASE = os.getenv("BASE_URL", "http://web")
GRID = os.getenv("SELENIUM_URL", "http://browser:4444/wd/hub")


def wait_for(url):
    for _ in range(90):
        try:
            urlopen(url, timeout=3)
            return
        except OSError:
            time.sleep(2)
    raise RuntimeError(f"{url} never came up")


@pytest.fixture(scope="module")
def browser():
    wait_for(f"{BASE}/api/health")
    wait_for(GRID + "/status")
    options = webdriver.ChromeOptions()
    options.add_argument("--window-size=1600,1000")
    driver = webdriver.Remote(GRID, options=options)
    yield driver
    driver.quit()


def find(driver, xpath):
    return WebDriverWait(driver, 20).until(lambda d: next((e for e in d.find_elements(By.XPATH, xpath) if e.is_displayed()), False))


def click(driver, text):
    find(driver, f"//button[contains(., '{text}')]").click()


def fill(driver, label, value):
    find(driver, f"//label[contains(., '{label}')]//input").send_keys(value)


def test_register_and_create_shop(browser):
    email = f"{uuid.uuid4().hex[:8]}@example.com"
    browser.get(BASE)
    click(browser, "Create a new account")
    fill(browser, "Full name", "Test User")
    fill(browser, "Email", email)
    fill(browser, "Password", "password123")
    click(browser, "Create account")
    find(browser, "//label[contains(., 'Shop name')] | //button[.='Log in']")
    if browser.find_elements(By.XPATH, "//button[.='Log in']"):
        fill(browser, "Email", email)
        fill(browser, "Password", "password123")
        click(browser, "Log in")
    fill(browser, "Shop name", "Test Tires")
    click(browser, "Create shop")
    assert find(browser, "//button[contains(., 'New ticket')]")


def test_add_inventory_item(browser):
    click(browser, "Inventory")
    click(browser, "New item")
    values = {"Item name": "225/45R18", "Cost": "35", "Sell price": "145", "Stock": "10", "Min": "4", "Max": "12"}
    for label, value in values.items():
        find(browser, f"//input[@aria-label='{label}']").send_keys(value)
    find(browser, "//input[@aria-label='Max']").send_keys(Keys.ENTER)
    assert find(browser, "//span[.='225/45R18']")

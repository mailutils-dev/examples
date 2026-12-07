import os
import uuid

import pytest
import requests
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

API = os.environ.get("MAILUTILS_API_URL", "https://api.mailutils.dev")
APP = os.environ.get("APP_URL", "http://localhost:3000")
HEADERS = {"Authorization": f"Bearer {os.environ['MAILUTILS_API_KEY']}"}


@pytest.fixture
def driver():
    options = webdriver.ChromeOptions()
    options.add_argument("--headless=new")
    d = webdriver.Chrome(options=options)
    yield d
    d.quit()


def test_sign_up_with_emailed_code(driver):
    # A fresh address for this test run, at your project's domain.
    project = requests.get(f"{API}/v1/project", headers=HEADERS, timeout=10).json()
    to = f"signup+{uuid.uuid4().hex[:8]}@{project['domain']}"

    driver.get(APP)
    driver.find_element(By.ID, "email").send_keys(to)
    driver.find_element(By.ID, "send-code").click()

    # Waits for the email to arrive (up to 30 s) and returns it with the code extracted.
    res = requests.get(
        f"{API}/v1/messages/wait",
        params={"to": to, "timeout": 30},
        headers=HEADERS,
        timeout=40,
    )
    res.raise_for_status()
    email = res.json()
    assert email["subject"] == "Your sign-up code"

    WebDriverWait(driver, 10).until(EC.presence_of_element_located((By.ID, "code"))).send_keys(email["otp"])
    driver.find_element(By.ID, "verify").click()
    result = WebDriverWait(driver, 10).until(EC.presence_of_element_located((By.ID, "result")))
    assert "is verified" in result.text

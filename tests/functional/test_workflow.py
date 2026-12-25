import os
from pathlib import Path

import pytest
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait


APP_URL = os.getenv("NOTEFLOW_APP_URL", "http://127.0.0.1:8080")
SCREENSHOTS = Path(os.getenv("SCREENSHOT_DIR", "screenshots"))


@pytest.fixture
def driver():
    options = Options()
    options.add_argument("--headless=new")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    browser = webdriver.Chrome(options=options)
    browser.set_window_size(1440, 1000)
    yield browser
    browser.quit()


def test_landing_page_loads(driver):
    try:
        driver.get(APP_URL)
        WebDriverWait(driver, 20).until(EC.presence_of_element_located((By.TAG_NAME, "body")))
        assert driver.title
        assert "Note" in driver.find_element(By.TAG_NAME, "body").text
    except Exception:
        SCREENSHOTS.mkdir(parents=True, exist_ok=True)
        driver.save_screenshot(str(SCREENSHOTS / "landing-page-failure.png"))
        raise

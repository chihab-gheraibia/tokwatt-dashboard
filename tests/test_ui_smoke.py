import os
import subprocess
import time
import urllib.request
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "web"
PORT = int(os.environ.get("TOKWATT_PREVIEW_PORT", "4180"))
BASE = f"http://127.0.0.1:{PORT}/tokwatt-dashboard/"


@pytest.fixture(scope="module")
def preview_url():
    process = subprocess.Popen(
        ["node", str(WEB / "node_modules" / "vite" / "bin" / "vite.js"), "preview", "--host", "127.0.0.1", "--port", str(PORT), "--strictPort"],
        cwd=WEB,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        for _ in range(60):
            try:
                with urllib.request.urlopen(BASE, timeout=1) as response:
                    if response.status == 200:
                        break
            except Exception:
                time.sleep(0.5)
        else:
            raise RuntimeError("Vite preview did not start")
        yield BASE
    finally:
        process.terminate()
        try:
            process.wait(timeout=10)
        except subprocess.TimeoutExpired:
            process.kill()


def test_all_routes_render_with_shared_controls(preview_url):
    from playwright.sync_api import sync_playwright

    executable = os.environ.get("TOKWATT_CHROMIUM_EXECUTABLE")
    routes = ["/", "/explore", "/charts", "/studio", "/stats", "/simulator", "/carbon", "/data"]
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=executable, headless=True) if executable else playwright.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        context.add_init_script("try { localStorage.setItem('tokwatt-guide-complete', '1') } catch (e) {}")
        page = context.new_page()
        errors = []
        page.on("console", lambda message: errors.append(message.text) if message.type in ("error", "pageerror") else None)
        page.on("pageerror", lambda error: errors.append(str(error)))

        for route in routes:
            page.goto(f"{preview_url}/#{route}", wait_until="load", timeout=30000)
            page.wait_for_timeout(500)
            assert page.locator("[data-testid=global-filter-bar]").count() == 1
            assert page.locator("h1").count() == 1
            assert page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1")

        assert not errors, errors[:5]
        browser.close()


def test_chart_controls_filters_exports_and_persistence(preview_url):
    from playwright.sync_api import sync_playwright

    executable = os.environ.get("TOKWATT_CHROMIUM_EXECUTABLE")
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=executable, headless=True) if executable else playwright.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        context.add_init_script("try { localStorage.setItem('tokwatt-guide-complete', '1') } catch (e) {}")
        page = context.new_page()
        errors = []
        page.on("console", lambda message: errors.append(message.text) if message.type in ("error", "pageerror") else None)
        page.on("pageerror", lambda error: errors.append(str(error)))

        page.goto(f"{preview_url}/#/charts", wait_until="load", timeout=30000)
        page.wait_for_timeout(700)
        assert page.locator("[data-testid=chart-panel]").count() == 24

        before = page.locator("[data-testid=live-count]").inner_text()
        page.locator("[data-testid=global-filter-bar] select").nth(0).select_option("text")
        page.wait_for_timeout(250)
        after = page.locator("[data-testid=live-count]").inner_text()
        assert before != after
        assert "s=" in page.url

        page.get_by_role("button", name="Undo").click()
        page.wait_for_timeout(200)
        assert page.locator("[data-testid=live-count]").inner_text() == before

        page.locator("[data-testid=chart-controls]").first.click()
        assert page.locator("[data-testid=control-drawer]").count() == 1
        assert page.locator("[data-testid=control-drawer] select").count() >= 6

        page.locator(".chart-panel .bar-row").first.click()
        page.wait_for_timeout(200)
        assert page.locator(".chip").count() >= 1

        assert page.get_by_role("button", name="PNG", exact=True).count() == 24
        assert page.get_by_role("button", name="JSON", exact=True).count() == 24

        page.keyboard.press("Control+k")
        page.wait_for_timeout(150)
        assert page.locator(".cmd-modal").count() == 1

        assert not errors, errors[:5]
        browser.close()

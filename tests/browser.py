"""Run with Python Playwright and Chromium installed."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None)
    page = browser.new_page(viewport={"width": 1280, "height": 800})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto((root / "examples/triage.html").as_uri())
    expect(page.get_by_role("heading", name="Operations inbox")).to_be_visible()
    print("PASS desktop loaded")
    row = page.get_by_role("button", name="Review elevated error rate")
    dialog = page.get_by_role("dialog", name="Incident details")
    row.focus()
    page.keyboard.press("Enter")
    expect(dialog).to_be_visible()
    expect(dialog.get_by_role("button", name="Close")).to_be_focused()
    page.keyboard.press("Shift+Tab")
    expect(dialog.get_by_role("button", name="Acknowledge")).to_be_focused()
    page.keyboard.press("Escape")
    expect(dialog).not_to_be_visible()
    expect(row).to_be_focused()
    print("PASS keyboard open / focus containment / Escape / focus return")
    page.get_by_role("button", name="Theme").click()
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")
    page.screenshot(path=os.getenv("SCREENSHOTS", "/tmp") + "/magpie-triage-desktop.png")
    page.set_viewport_size({"width": 360, "height": 740})
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.emulate_media(reduced_motion="reduce")
    row.click()
    expect(dialog).to_be_visible()
    assert page.locator("dialog").evaluate("e => parseFloat(getComputedStyle(e).animationDuration)") < 0.02
    dialog.get_by_role("button", name="Acknowledge").click()
    expect(page.get_by_role("status")).to_have_text("Incident acknowledged")
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    page.screenshot(path=os.getenv("SCREENSHOTS", "/tmp") + "/magpie-triage-mobile.png")
    print("PASS dark theme / 360px no overflow / reduced motion / acknowledgement")
    page.emulate_media(reduced_motion="no-preference")
    row.click()
    page.keyboard.press("Escape")
    row.click()
    expect(dialog).to_be_visible()
    assert not errors, errors
    print("PASS rapid reopen / no JS errors")

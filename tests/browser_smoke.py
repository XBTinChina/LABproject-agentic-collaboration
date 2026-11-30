"""Run the student workflow in Chromium. Uses demonstration data and a dummy key.

Run with python tests/browser_smoke.py or use --url to check an already running
local workbench. The student application itself has no Playwright dependency.
"""
import argparse
from contextlib import contextmanager
import csv
import json
from pathlib import Path
import subprocess
import sys
import tempfile
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
WORKBENCH_VERSION = (ROOT / "VERSION").read_text(encoding="ascii").strip()
sys.path.insert(0, str(ROOT))
from workbench_version import WORKBENCH_COMMIT
FAKE_KEY = "dummy-browser-smoke-key"
CUSTOM_TITLE = "Student accessibility committee"
SUPPLIER_IDEA = "Does a manager stating a supplier preference early or late affect correction of a mistaken choice?"


@contextmanager
def local_workbench(existing):
    if existing:
        if urlsplit(existing).hostname not in {"localhost", "127.0.0.1", "::1"}:
            raise ValueError("Use the URL of a local test server.")
        yield existing.rstrip("/")
        return
    process = subprocess.Popen(
        [sys.executable, "-u", "app.py", "--port", "0", "--no-browser"],
        cwd=ROOT, stdout=subprocess.PIPE, text=True,
    )
    try:
        for line in process.stdout:
            if line.strip().startswith("http://127.0.0.1:"):
                yield line.strip().rstrip("/")
                return
        raise RuntimeError("Server exited before printing its address")
    finally:
        process.terminate()
        process.wait(timeout=10)
        process.stdout.close()


def download_bytes(page, selector, directory):
    with page.expect_download() as event:
        page.locator(selector).click()
    path = directory / event.value.suggested_filename
    event.value.save_as(path)
    return path.read_bytes()


def select_all_conditions(page):
    options = page.locator("#conditions input[type=checkbox]")
    assert options.count() >= 2
    for option in options.all():
        option.check()


def run_demo(page):
    page.locator("#scripted").check()
    select_all_conditions(page)
    page.locator("#run").click()
    expect(page.locator("#results")).to_be_visible()
    expect(page.locator("#metrics")).to_contain_text("complete")
    assert page.locator("#events details").count() > 0


def check_student_setup(page, directory):
    expect(page.locator("#workbench-version")).to_have_text("v" + WORKBENCH_VERSION)
    revision = WORKBENCH_COMMIT or "main"
    expect(page.locator("#proposal-guide-link")).to_have_attribute(
        "href", f"https://github.com/XBTinChina/LABproject-agentic-collaboration/blob/{revision}/docs/proposal-guide.md")
    expect(page.locator("#scripted")).to_be_checked()
    expect(page.locator("#provider-fields")).to_be_hidden()
    run_demo(page)
    page.locator("#trace-condition").select_option(index=1)
    page.locator("#trace-person").select_option(index=1)
    page.locator("#events summary").first.click()
    expect(page.locator("#events details[open] pre").first).to_be_visible()

    page.locator("#clone").click()
    title = page.locator("#edit-title")
    if not title.is_visible():
        page.locator("#about-edit summary").click()
    title.fill("Student-edited study")
    page.locator("#context").fill("The procurement committee needs a portable unit.")
    page.locator("#role-edit summary").click()
    page.locator("#roles textarea").first.fill("Check the carrying weight before deciding.")
    run_demo(page)

    saved = json.loads(download_bytes(page, "#export", directory))
    assert saved["title"] == "Student-edited study"
    assert "portable unit" in saved["context"]
    assert any("carrying weight" in brief for brief in saved["roles"].values())
    saved_run = download_bytes(page, "#download-run", directory)
    assert b"portable unit" in saved_run and b"carrying weight" in saved_run
    bundle = json.loads(saved_run)
    assert bundle["workbench_version"] == WORKBENCH_VERSION and bundle["workbench_commit"] == WORKBENCH_COMMIT
    scores = download_bytes(page, "#download-scores", directory).decode("utf-8")
    provenance = {(row["workbench_version"], row["workbench_commit"]) for row in csv.DictReader(scores.splitlines())}
    assert provenance == {(WORKBENCH_VERSION, WORKBENCH_COMMIT or "")}

    page.locator("#create-study").click()
    dialog = page.locator("#builder-dialog")
    expect(dialog).to_be_visible()
    dialog.get_by_label("Study title", exact=True).fill(CUSTOM_TITLE)
    dialog.get_by_role("button", name="Use this study").click()
    expect(dialog).to_be_hidden()
    expect(page.locator("#title")).to_have_text(CUSTOM_TITLE)
    run_demo(page)
    conditions = set(page.locator("#trace-condition option").evaluate_all(
        "(options) => options.map(option => option.value)"
    ))
    assert conditions == {"open", "routed"}
    return json.loads(download_bytes(page, "#export", directory))


def check_experiment_planner(page, directory):
    supplier = json.loads((ROOT / "studies" / "xinyi_supplier.json").read_text(encoding="utf-8"))
    prediction = "A late announcement will increase the fraction of mistaken preferences corrected."
    falsifier = "An equal or lower correction rate in the late condition contradicts my prediction."
    page.locator("#plan-experiment").click()
    dialog = page.locator("#planner-dialog")
    expect(dialog).to_be_visible()
    page.locator("#plan-idea").fill(SUPPLIER_IDEA)
    page.locator("#plan-suggest").click()
    choice = page.locator("#plan-choice")
    expect(choice).to_be_visible()
    assert choice.locator("option").count() >= 2
    page.locator("#plan-prediction").fill(prediction)
    page.locator("#plan-falsifier").fill(falsifier)
    choice.select_option(index=1)
    choice.select_option(index=0)
    expect(page.locator("#plan-falsifier")).to_have_value(falsifier)
    page.locator("#plan-close").click()
    expect(page.locator("#title")).to_have_text(CUSTOM_TITLE)
    page.locator("#plan-experiment").click()
    expect(page.locator("#plan-prediction")).to_have_value(prediction)
    markdown = download_bytes(page, "#plan-download", directory).decode("utf-8")
    assert all(value in markdown for value in (SUPPLIER_IDEA, prediction, falsifier))
    assert "## Workbench version\n\n" + WORKBENCH_VERSION in markdown
    if WORKBENCH_COMMIT:
        assert "## Workbench commit\n\n" + WORKBENCH_COMMIT in markdown

    page.locator("#plan-use").click()
    expect(dialog).to_be_hidden()
    copied = json.loads(download_bytes(page, "#export", directory))
    assert copied["id"] != supplier["id"]
    assert copied["protocol"] == supplier["protocol"] and copied["cases"] == supplier["cases"]
    assert copied["conditions"] == supplier["conditions"]
    run_demo(page)
    report = json.loads(download_bytes(page, "#download-run", directory))
    assert {run["condition"] for run in report["runs"]} == {"early", "late"}
    assert all(run["status"] == "complete" for run in report["runs"])


def check_live_planner(page, directory):
    idea = "How does the communication route affect whether a team chooses an accessible venue?"
    card = {
        "id": "discussion_route", "title": "Compare two team communication routes",
        "question": "How does routing affect the team's final choice?",
        "contrast": "Compare open discussion with messages routed through the leader.",
        "prediction": "Open discussion will improve accuracy.", "outcome": "Fraction correct.",
        "controls": "Hold tasks and roles fixed.", "check": "Inspect what each role received.",
        "rival": "One member can solve the task alone.", "falsifier": "Open discussion performs worse.",
        "analysis": "Compare paired team outcomes by case.", "pilot": "Try one fictional case.",
    }
    received = []

    def mock_design(route):
        data = route.request.post_data_json
        received.append(data)
        route.fulfill(json={"designs": [card, {**card, "id": "manual", "title": "Vary option order"}]})

    page.route("**/api/design", mock_design)
    try:
        page.locator("#live").check()
        page.locator("#provider").select_option("openai")
        page.locator("#model").fill("test-design-model")
        page.locator("#api-key").fill(FAKE_KEY)
        page.locator("#plan-experiment").click()
        page.locator("#plan-idea").fill(idea)
        with page.expect_response(lambda response: response.url.endswith("/api/design")):
            page.locator("#plan-live").click()
        expect(page.locator("#plan-question")).to_have_value(card["question"])
        assert len(received) == 1
        assert set(received[0]) == {"idea", "connection"}
        assert received[0]["idea"] == idea
        assert received[0]["connection"]["api_key"] == FAKE_KEY
        assert received[0]["connection"]["model"] == "test-design-model"
        prediction = "Private ballots will preserve the access officer's influence on the final choice."
        page.locator("#plan-prediction").fill(prediction)
        markdown = download_bytes(page, "#plan-download", directory).decode("utf-8")
        assert card["question"] in markdown and prediction in markdown and FAKE_KEY not in markdown

        choice = page.locator("#plan-choice")
        guided = choice.input_value()
        manual = choice.locator("option").filter(has_text="Vary option order")
        choice.select_option(manual.get_attribute("value"))
        expect(page.locator("#plan-use")).to_be_hidden()
        choice.select_option(guided)
        expect(page.locator("#plan-prediction")).to_have_value(prediction)
        page.locator("#plan-use").click()
        builder = page.locator("#guided-builder")
        expect(builder).to_be_visible()
        builder.get_by_role("button", name="Use this study").click()
        expect(page.locator("#builder-dialog")).to_be_hidden()
        exported = download_bytes(page, "#export", directory).decode("utf-8")
        assert all(value not in exported for value in (idea, prediction, FAKE_KEY))
        pack = json.loads(exported)
        settings = pack["study_builder"]
        assert len(pack["roles"]) == 3 and settings["rule"] == "vote"
        assert settings["rounds"] == 2 and settings["routing"] == "compare"
        assert set(pack["conditions"]) == {"open", "routed"}
        page.locator("#scripted").check()
        expect(page.locator("#api-key")).to_have_value("")
    finally:
        page.unroute("**/api/design", mock_design)


def check_connections(page, directory):
    # Intercept model-run requests at the browser boundary. A dummy key never
    # reaches a provider, even if a developer has valid keys in their shell.
    submitted = []

    def offline_run(route):
        data = route.request.post_data_json
        if data.get("mode") != "live":
            assert FAKE_KEY not in json.dumps(data)
            route.continue_()
            return
        connection = dict(data["connection"])
        assert connection.pop("api_key") == FAKE_KEY
        assert FAKE_KEY not in json.dumps(data["pack"])
        submitted.append(connection)
        route.fulfill(status=400, json={"error": "Offline connection check."})

    page.route("**/api/run", offline_run)
    page.route("**/api/jobs", offline_run)
    page.locator("#live").check()
    field = page.locator("#api-key")
    expect(field).to_have_attribute("type", "password")
    for provider in ("kimi", "deepseek", "azure", "openai", "gemini"):
        page.locator("#provider").select_option(provider)
        expect(field).to_have_value("")
        if provider == "kimi":
            page.locator("#region").select_option("cn")
        if provider == "azure":
            page.locator("#resource").fill("campus-research")
        model = "student-deployment" if provider == "azure" else "test-chat-model"
        page.locator("#model").fill(model)
        field.fill(FAKE_KEY)
        expect(page.locator("#run")).to_be_enabled()
        before = len(submitted)
        with page.expect_response(lambda response: response.url.endswith("/api/jobs")):
            page.locator("#run").click()
        assert len(submitted) == before + 1
        assert submitted[-1]["provider"] == provider and submitted[-1]["model"] == model
        if provider == "kimi":
            assert submitted[-1]["region"] == "cn"
        if provider == "azure":
            assert submitted[-1]["resource"] == "campus-research"
        assert FAKE_KEY.encode() not in download_bytes(page, "#export", directory)

    page.locator("#clear-key").click()
    expect(field).to_have_value("")
    field.fill(FAKE_KEY)
    page.locator("#scripted").check()
    expect(field).to_have_value("")
    run_demo(page)
    assert FAKE_KEY.encode() not in download_bytes(page, "#download-run", directory)
    assert FAKE_KEY.encode() not in download_bytes(page, "#download-scores", directory)
    assert FAKE_KEY not in page.evaluate("JSON.stringify([localStorage, sessionStorage])")
    assert FAKE_KEY not in page.url


def check_mobile(browser, url):
    mobile = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    try:
        mobile.goto(url)
        expect(mobile.locator("#create-study")).to_be_enabled()
        assert mobile.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        mobile.locator("#create-study").click()
        expect(mobile.locator("#builder-dialog")).to_be_visible()
        mobile.locator("#builder-close").click()
        mobile.locator("#plan-experiment").click()
        expect(mobile.locator("#planner-dialog")).to_be_visible()
        mobile.locator("#plan-idea").fill(SUPPLIER_IDEA)
        mobile.locator("#plan-suggest").click()
        expect(mobile.locator("#plan-prediction")).to_be_visible()
        assert mobile.locator("#planner-dialog").evaluate("(el) => el.scrollWidth <= el.clientWidth + 1")
        mobile.locator("#plan-close").click()
        run_demo(mobile)
        assert mobile.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    finally:
        mobile.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", help="URL of an already running local test server.")
    parser.add_argument("--browser-channel", choices=["chrome", "msedge"], help="Use an installed browser instead of bundled Chromium.")
    args = parser.parse_args()
    with local_workbench(args.url) as url, tempfile.TemporaryDirectory() as temp, sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.browser_channel)
        try:
            page = browser.new_page(accept_downloads=True, viewport={"width": 1360, "height": 900})
            errors, logs = [], []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("console", lambda msg: logs.append(msg.text))
            page.on("dialog", lambda dialog: dialog.accept())
            page.goto(url)
            custom = check_student_setup(page, Path(temp))
            assert set(custom["conditions"]) == {"open", "routed"}
            check_experiment_planner(page, Path(temp))
            check_live_planner(page, Path(temp))
            check_connections(page, Path(temp))
            assert not errors, errors
            assert all(FAKE_KEY not in message for message in logs)
            check_mobile(browser, url)
            print("Passed Chromium study planning, model suggestions, student runs, five provider forms, exports, and mobile.")
        finally:
            browser.close()


if __name__ == "__main__":
    main()

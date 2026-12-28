"""Test the complete calculation and local storage workflow on a phone."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import threading

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def run():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=ROOT.parent))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/{ROOT.name}/dist/"
    screenshots = ROOT / "browser-checks"
    screenshots.mkdir(exist_ok=True)
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=os.environ.get("COOLCODE_CHROMIUM"))
            page = browser.new_page(viewport={"width": 390, "height": 844})
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.route("**/assets/tool-metrics.js", lambda route: route.fulfill(content_type="text/javascript", body=""))
            page.on("dialog", lambda dialog: dialog.accept())
            page.goto(url)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert page.locator("h1").count() == 1
            assert page.evaluate("localStorage.length") == 0
            requests = []
            page.on("request", lambda request: requests.append(request.url))
            assert page.locator("#person").bounding_box()["y"] < 844
            assert page.locator("#add").is_disabled()
            for name in ["Private payer", "Jo", "Cam"]:
                page.locator("#person").fill(name)
                page.get_by_role("button", name="Add person").click()
            page.locator("#name").fill("Private receipt")
            page.locator("#amount").fill("50")
            page.locator("#add").click()
            expect(page.locator("#transfers")).to_contain_text("Cam pays Private payer $16.66")
            page.locator("#name").fill("Taxi")
            page.locator("#amount").fill("12")
            page.locator("#payer").select_option("Jo")
            page.locator("#participants").get_by_label("Cam").uncheck()
            page.locator("#add").click()
            expect(page.locator("#transfers")).to_contain_text("Jo pays Private payer $10.67")
            assert not requests and page.url == url
            assert page.evaluate("localStorage.length") == 0
            page.locator("#save").click()
            page.reload()
            expect(page.locator("#total")).to_have_text("$62.00")
            page.locator("#records").get_by_role("button", name="Edit").last.click()
            page.locator("#amount").fill("14")
            page.locator("#add").click()
            expect(page.locator("#total")).to_have_text("$64.00")
            page.locator("#forget").click()
            page.reload()
            expect(page.locator("#total")).to_have_text("$0.00")
            # Reject the whole list for one duplicate. Preview without committing any amounts.
            requests.clear()
            page.locator("#mode").click()
            page.locator("#many").fill("Mina, Jo, mina")
            page.locator("#join").click()
            expect(page.locator("#people li")).to_have_count(0)
            page.locator("#many").fill("Mina, Jo\nCam, Chris")
            page.locator("#join").click()
            expect(page.locator("#people li")).to_have_count(4)
            expect(page.locator("#name")).to_be_focused()
            page.locator("#name").fill("Pizza")
            page.locator("#amount").fill("50")
            page.locator("#people").get_by_role("button", name="Remove Chris").click()
            expect(page.locator("#amount")).to_have_value("50")
            expect(page.locator("#shares strong")).to_have_text(["$16.67", "$16.67", "$16.66"])
            expect(page.locator("#total")).to_have_text("$0.00")
            page.locator("#participants").get_by_label("Mina").uncheck()
            expect(page.locator("#shares strong")).to_have_text(["$25.00", "$25.00"])
            page.locator("#add").click()
            expect(page.locator("#preview")).to_be_hidden()
            page.locator("#review").click()
            expect(page.locator("#receipt")).to_be_focused()
            expect(page.locator("#transfers li")).to_have_text(["Jo pays Mina $25.00", "Cam pays Mina $25.00"])
            page.locator("#records").get_by_role("button", name="Edit").click()
            page.locator("#amount").fill("20.01")
            expect(page.locator("#shares strong")).to_have_text(["$10.01", "$10.00"])
            page.locator("#cancel").click()
            expect(page.locator("#total")).to_have_text("$50.00")
            assert not requests and page.url == url
            assert page.evaluate("localStorage.length") == 0
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.goto(url + "examples/roommate-groceries/")
            expect(page.locator("main")).to_contain_text("$17.20")
            page.get_by_role("link", name="Try these figures in Split Tab").click()
            expect(page.locator("#transfers")).to_contain_text("Jo pays Mina $17.20")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            page.screenshot(path=str(screenshots / "mobile.png"), full_page=True)
            page.set_viewport_size({"width": 1200, "height": 900})
            page.screenshot(path=str(screenshots / "desktop.png"), full_page=True)
            page.evaluate("sessionStorage.setItem('coolcode:salestax:split', JSON.stringify({amount:'114.98', expires:Date.now()+60000}))")
            page.goto(url + '#from-sales-tax')
            expect(page.locator('#amount')).to_have_value('114.98')
            expect(page.locator('#total')).to_have_text('$0.00')
            assert page.evaluate("sessionStorage.getItem('coolcode:salestax:split')") is None
            assert page.locator('#tax-link').get_attribute('target') == '_blank'
            page.reload()
            expect(page.locator('#amount')).to_have_value('')
            expect(page.locator('#tax-note')).to_contain_text('unavailable')
            page.evaluate("sessionStorage.setItem('coolcode:salestax:split', JSON.stringify({amount:'11.11', expires:1}))")
            page.reload()
            expect(page.locator('#amount')).to_have_value('')
            page.goto(url + '#bc-example')
            page.reload()
            expect(page.locator('#amount')).to_have_value('112.00')
            assert not errors, errors
            browser.close()
    finally:
        server.shutdown()


if __name__ == "__main__":
    run()

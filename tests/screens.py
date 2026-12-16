"""Shows the warning screens for our own harmless copies of scam pages. Nothing here contacts a real fake site.
  python tests/screens.py picture_folder [name ...]"""
import json, sys, tempfile, urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright
HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE)); from patterns import PATTERNS
ext, out, only = str(HERE.parent / "extension"), Path(sys.argv[1]), sys.argv[2:]; out.mkdir(parents=True, exist_ok=True)
ID = "goccoijclkccckjcjblhminndejjgiao"; good = []
PAGES = {h: html for h, _, _, html in PATTERNS}
with sync_playwright() as p, tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as home:
    service = p.chromium.launch(channel="chromium"); shots = {}
    def take(url, script):
        c = service.new_context(viewport={"width": 1100, "height": 760}); c.route("**/*", lambda r: r.fulfill(status=200, content_type="text/html", body=PAGES.get(urllib.parse.urlsplit(r.request.url).hostname, "")))
        g = c.new_page(); g.goto(url); g.wait_for_timeout(2200); g.evaluate(script); g.wait_for_timeout(100); facts = g.get_attribute("html", "data-linklens"); shots["x"] = g.screenshot(); c.close(); return facts
    ctx = p.chromium.launch_persistent_context(home, channel="chromium", headless=True, viewport={"width": 1366, "height": 860}, args=[f"--disable-extensions-except={ext}", f"--load-extension={ext}"])
    asked = []
    def microlink(r):
        q = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(r.request.url).query)); asked.append(q["url"])
        r.fulfill(status=200, content_type="application/json", body=json.dumps({"status": "success", "data": {"facts": take(q["url"], q["scripts"]), "screenshot": {"url": "https://iad.microlink.io/x.png"}}}))
    ctx.route("https://api.microlink.io/**", microlink); ctx.route("https://iad.microlink.io/**", lambda r: r.fulfill(status=200, content_type="image/png", body=shots["x"]))
    ctx.route("https://lookyloo.circl.lu/**", lambda r: r.abort())
    for host, want, real, _ in PATTERNS:
        if want != "fake" or (only and host not in only): continue
        g = ctx.new_page(); errors = []; g.on("pageerror", lambda e: errors.append(str(e)))
        g.goto(f"chrome-extension://{ID}/pages/warning/warning-page.html?url=" + urllib.parse.quote(f"https://{host}/", safe="") + "&or=cloudflare&rs=phishing"); g.wait_for_selector("html[data-picture]", timeout=30000)
        name = host.replace(".", "_"); g.screenshot(path=out / f"{name}_1.png"); title = g.inner_text("#title"); goes = g.inner_text("#realAddress") if g.is_visible("#realRow") else None
        g.click("#why"); seen = []
        for n in range(3):
            g.wait_for_timeout(900); seen.append((g.inner_text("#see"), "circle" if g.is_visible("#circle") else "address" if g.evaluate("barHost.classList.contains('mark')") else "-"))
            if n < 2 or only: g.screenshot(path=out / f"{name}_{n + 2}.png")
            last = g.inner_text("#next").startswith("What"); g.click("#next")
            if last: break
        expected = None if host == "tamper-page.org" else real  # that page sabotages every scanner, so we only ask for a warning that claims nothing
        ok = not errors and ((goes is None) if expected is None else (goes or "").endswith(expected)) and g.is_visible("#after"); good.append(ok)
        print(("PASS  " if ok else "FAIL  ") + f"{host}\n        {title}  ->  {goes}  {errors or ''}"); [print("       ", w, "|", s) for s, w in seen]; g.close()
    ctx.close(); service.close()
print(sum(good), "of", len(good))

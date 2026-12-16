"""Asks the extension about a list of addresses WITHOUT contacting those sites: the browser is given a blank page instead.
  python tests/detect.py addresses.txt report.json [count] [extension folder]"""
import json, sys, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright
rows = [x.strip() for x in Path(sys.argv[1]).read_text(encoding="utf-8").splitlines() if x.strip()][:int(sys.argv[3]) if len(sys.argv) > 3 else None]
ext = str(Path(sys.argv[4] if len(sys.argv) > 4 else Path(__file__).resolve().parent.parent / "extension").resolve())
out = []
with sync_playwright() as p, tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as home:
    ctx = p.chromium.launch_persistent_context(home, channel="chromium", headless=True, chromium_sandbox=True, args=[f"--disable-extensions-except={ext}", f"--load-extension={ext}"])
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(("chrome-extension:", "https://api.osprey.ac/")) else r.fulfill(status=200, content_type="text/html", body="<title>blank</title>"))
    time.sleep(3)
    for u in rows:
        page = ctx.new_page(); t = time.time(); stopped = None
        try: page.goto(u, timeout=10000)
        except Exception: pass
        while time.time() - t < 9:
            if page.url.startswith("chrome-extension://"): stopped = round(time.time() - t, 2); break
            page.wait_for_timeout(60)
        if stopped: page.wait_for_timeout(2500)
        info = page.url.split("?", 1)[-1] if stopped else ""
        out.append({"url": u, "stopped": stopped, "warning": info}); page.close(); time.sleep(1)
        print(f"{'STOPPED ' + str(stopped) + 's' if stopped else 'opened':16} {u[:80]}", flush=True)
    ctx.close()
Path(sys.argv[2]).write_text(json.dumps(out, indent=1), encoding="utf-8")
print(sum(bool(x["stopped"]) for x in out), "of", len(out), "stopped")

"""The whole journey with the real services. This computer never contacts the fake sites: the browser gets a blank page
instead, Osprey judges the address, and the online service takes the picture.
  python tests/real.py addresses.txt out_folder [how many] [--no-microlink]"""
import json, sys, tempfile, time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
rows = [x.strip() for x in Path(sys.argv[1]).read_text(encoding="utf-8").splitlines() if x.strip()][:int(sys.argv[3]) if len(sys.argv) > 3 else 5]
out = Path(sys.argv[2]); out.mkdir(parents=True, exist_ok=True); ext = str(Path(__file__).resolve().parent.parent / "extension"); report = []
ALLOWED = ("chrome-extension:", "data:", "https://api.osprey.ac/", "https://lookyloo.circl.lu/") + (() if "--no-microlink" in sys.argv else ("https://api.microlink.io/", "https://iad.microlink.io/", "https://cdn.microlink.io/"))
with sync_playwright() as p, tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as home:
    ctx = p.chromium.launch_persistent_context(home, channel="chromium", headless=True, viewport={"width": 1366, "height": 860}, args=[f"--disable-extensions-except={ext}", f"--load-extension={ext}"])
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(ALLOWED) else r.abort() if "microlink" in r.request.url else r.fulfill(status=200, content_type="text/html", body=""))
    time.sleep(2)
    for i, u in enumerate(rows):
        g = ctx.new_page(); log = []; g.on("console", lambda m: log.append(m.text[:120])); t = time.time(); x = {"id": f"{i:02}", "url": u}
        try: g.goto(u, timeout=8000)
        except Exception: pass
        try: g.wait_for_url("chrome-extension://**", timeout=8000)
        except Exception: x["stopped"] = False; report.append(x); print(f"{i:02} not stopped {u}", flush=True); g.close(); continue
        x["stopped"] = round(time.time() - t, 1)
        try: g.wait_for_selector("html[data-picture]", timeout=130000)
        except Exception: pass
        x |= {"picture": g.get_attribute("html", "data-picture"), "picture_after": round(time.time() - t, 1), "title": g.inner_text("#title"), "wants": g.inner_text("#wants"), "by": g.inner_text("#by"), "real": g.inner_text("#realAddress") if g.is_visible("#realRow") else None, "reasons": [], "log": [m for m in log if "LinkLens" in m]}
        g.screenshot(path=out / f"{i:02}_1.png"); g.click("#why")
        for n in range(3):
            g.wait_for_timeout(1000); x["reasons"].append(g.inner_text("#see")); g.screenshot(path=out / f"{i:02}_{n + 2}.png", animations="disabled"); last = g.inner_text("#next").startswith("What"); g.click("#next")
            if last: break
        report.append(x); print(f"{i:02} stopped {x['stopped']}s picture {x['picture']} {x['picture_after']}s | {urlsplit(u).hostname}\n     {x['title']} -> {x['real']} | {x['wants']} | {x['by']}", *x["log"], sep="\n     ", flush=True); [print("       -", r) for r in x["reasons"]]; g.close()
    ctx.close()
(out / "report.json").write_text(json.dumps(report, indent=1, ensure_ascii=False), encoding="utf-8")

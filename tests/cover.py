"""Is a fake ever visible, and do genuine sites stay usable? The pages are stand-ins; the real sites are not contacted.
  python tests/cover.py <an address that Osprey reports>"""
import sys, tempfile, time
from pathlib import Path
from playwright.sync_api import sync_playwright
ext = str(Path(__file__).resolve().parent.parent / "extension"); good = []
BODY = "<title>t</title><h1>PAGE</h1><input id=i autofocus><script>window.typed=[];addEventListener('keydown',e=>typed.push(e.key))</script>"
def ok(n, v, d=""): good.append(bool(v)); print(("PASS  " if v else "FAIL  ") + n, d, flush=True)
with sync_playwright() as p, tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as home:
    ctx = p.chromium.launch_persistent_context(home, channel="chromium", headless=True, args=[f"--disable-extensions-except={ext}", f"--load-extension={ext}"]); state = {"delay": 0, "osprey": True}
    def route(r):
        u = r.request.url
        if u.startswith("https://api.osprey.ac"): return r.continue_() if state["osprey"] else r.abort()
        if u.startswith("chrome-extension:"): return r.continue_()
        if r.request.resource_type != "document": return r.abort()
        time.sleep(state["delay"]); r.fulfill(status=200, content_type="text/html", body=BODY)
    ctx.route("**/*", route); time.sleep(2.5)
    def visit(u, seconds=6):
        g = ctx.new_page(); t = time.time(); uncovered = None; seen = 0
        try: g.goto(u, wait_until="commit")
        except Exception: pass
        while time.time() - t < seconds:
            try:
                if g.url.startswith("chrome-extension"): return g, "warning", round(time.time() - t, 2), seen
                top = g.evaluate("document.elementFromPoint(innerWidth/2,innerHeight/2)?.tagName||''"); g.keyboard.press("a")
                if top and top != "LINKLENS-COVER": seen += 1; uncovered = uncovered or round(time.time() - t, 2)
                if uncovered and time.time() - t > uncovered + 1.2: break
            except Exception: pass
            g.wait_for_timeout(40)
        return g, "open", uncovered, seen
    for d in (0, .3, 1):
        state["delay"] = d; g, end, at, seen = visit(sys.argv[1] + f"?{d}"); ok(f"Reported fake, page answers after {d}s: warning shown, page never visible", end == "warning" and seen == 0, f"{end} after {at}s, seen {seen} times"); g.close()
    state["delay"] = 0
    for u, limit in (("https://www.wikipedia.org/", .7), ("https://www.onlinesbi.sbi/", .7), ("https://small-garden-club-example.org/", 4.6)):
        g, end, at, seen = visit(u); ok(f"{u} opens", end == "open" and at and at <= limit, f"usable after {at}s"); g.keyboard.press("b"); ok("   and typing works", g.evaluate("typed.includes('b')")); g.close()
    state["osprey"] = False; g, end, at, seen = visit("https://another-small-club-example.org/", 8); ok("With Osprey unreachable, a site still opens", end == "open" and at and at < 5.5, f"after {at}s"); g.close(); ctx.close()
print(sum(good), "of", len(good)); sys.exit(not all(good))

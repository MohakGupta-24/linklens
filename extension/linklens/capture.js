// Gets a safe picture of a dangerous page. The page is opened by an online service on ITS computer, never here.
//   1. Microlink: about 4 seconds, but only a few free pictures a day
//   2. Lookyloo:  about 40 seconds, used when the first one cannot help
// Both run probe() inside the page they opened, which writes down what is on the page and where.
globalThis.LinkLensCapture = (() => {
  const VIEW = { width: 1100, height: 760 }, KEEP_HOURS = 24;

  // Runs on the service's computer, inside the dangerous page. Its answer is treated as untrusted text.
  function probe() {
    const look = () => {
      const shift = new Map(), box = e => { const r = e.getBoundingClientRect(), o = shift.get(e.ownerDocument) || [0, scrollY]; return [r.x + o[0], r.y + o[1], r.width, r.height].map(Math.round); };
      const seen = (e, b) => { const s = getComputedStyle(e); return b[2] > 4 && b[3] > 4 && b[1] < 2200 && s.visibility != 'hidden' && s.opacity != 0; };
      const clean = (t, n) => (t || '').replace(/\s+/g, ' ').trim().slice(0, n);
      const roots = [document]; for (let i = 0; i < roots.length && i < 30; i++) for (const e of roots[i].querySelectorAll('*')) { if (e.shadowRoot) roots.push(e.shadowRoot); let d = null; try { d = e.tagName == 'IFRAME' && e.contentDocument; } catch {} if (d && d.body) { const b = box(e); shift.set(d, [b[0], b[1]]); roots.push(d); } }
      const all = q => roots.flatMap(r => [...r.querySelectorAll(q)]), host = u => { try { return new URL(u, location.href).hostname; } catch { return ''; } };
      const texts = [], inputs = [], logos = [], refs = {};
      for (const e of all('body *')) {
        if (texts.length > 150) break; if (/^(SCRIPT|STYLE|NOSCRIPT|OPTION|TEXTAREA|SVG|IFRAME)$/i.test(e.tagName) || (e.tagName == 'INPUT' && e.type != 'submit')) continue;
        const own = e.value || [...e.childNodes].filter(n => n.nodeType == 3).map(n => n.data).join(' ').trim(); if (own.length < 2) continue;
        const b = box(e); if (seen(e, b)) texts.push([clean(e.value || e.textContent, 180), b, e.closest('h1,h2,h3,h4') ? 1 : 0]);
      }
      for (const e of all('input,textarea,select')) {
        if (/hidden|submit|button|checkbox|radio|image|search/.test(e.type) || inputs.length > 25) continue;
        const b = box(e); if (seen(e, b)) inputs.push([e.type, clean([e.name, e.id, e.placeholder, e.autocomplete, e.getAttribute('aria-label'), ...[...(e.labels || [])].map(l => l.textContent)].join(' '), 160), b, e.form ? host(e.form.action && typeof e.form.action == 'string' ? e.form.action : location.href) : '']);
      }
      for (const e of all('img,svg[aria-label],[class*=logo i]').slice(0, 60)) {
        const b = box(e), f = (e.getAttribute('src') || ''); if (seen(e, b) && !e.closest('footer')) logos.push([clean([e.alt, e.getAttribute('aria-label'), f.startsWith('data:') ? '' : f.split(/[?#]/)[0].split('/').pop()].join(' '), 80), b]);
      }
      for (const e of all('a[href],img[src],link[href],script[src]')) { const h = host(e.href || e.src); if (h && typeof h == 'string') refs[h] = (refs[h] || 0) + 1; }
      const site = document.querySelector('meta[property="og:site_name"],meta[property="og:title"]');
      document.documentElement.setAttribute('data-linklens', JSON.stringify({ view: innerWidth, title: clean(document.title, 200), site: clean(site && site.content, 100), end: location.hostname, texts, inputs, logos: logos.filter(l => l[0]).slice(0, 30), refs: Object.fromEntries(Object.entries(refs).sort((a, b) => b[1] - a[1]).slice(0, 25)) }));
    };
    const safe = () => { try { look(); } catch {} };
    safe(); setInterval(safe, 350);
  }

  // Personal details in the link (an email address, a phone number) never leave this computer.
  function withoutPersonal(url) {
    const u = new URL(url); u.hash = ''; u.username = u.password = '';
    const hide = t => t.replace(/[^/?&=\s]+(@|%40)[^/?&=\s]+/gi, 'someone@example.com').replace(/(^|\D)\+?\d{10,13}(?!\d)/g, '$10000000000');
    u.pathname = hide(u.pathname); u.search = hide(u.search);
    return u.href;
  }

  function check(text) { // never trust the shape of what comes back
    let f = text; try { if (typeof f === 'string') f = JSON.parse(f); } catch { return null; }
    if (!f || typeof f !== 'object') return null;
    const str = (x, n) => typeof x === 'string' ? x.slice(0, n) : '', box = b => Array.isArray(b) && b.length === 4 && b.every(Number.isFinite) ? b : null, list = x => Array.isArray(x) ? x : [];
    return {
      view: f.view > 200 && f.view < 5000 ? f.view : VIEW.width, title: str(f.title, 200), site: str(f.site, 100), end: str(f.end, 253).toLowerCase(),
      texts: list(f.texts).slice(0, 160).map(t => ({ text: str(t?.[0], 180), box: box(t?.[1]), big: !!t?.[2] })).filter(t => t.text && t.box),
      inputs: list(f.inputs).slice(0, 30).map(i => ({ type: str(i?.[0], 20), label: str(i?.[1], 160).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').toLowerCase(), box: box(i?.[2]), to: str(i?.[3], 253).toLowerCase() })).filter(i => i.box),
      logos: list(f.logos).slice(0, 30).map(l => ({ text: str(l?.[0], 80), box: box(l?.[1]) })).filter(l => l.box),
      refs: Object.entries(f.refs || {}).slice(0, 25).map(([h, n]) => [str(h, 253).toLowerCase(), +n || 0]),
    };
  }

  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function asPicture(response) {
    const b = await response.blob();
    if (!response.ok || !/^image\/(png|jpe?g|webp)/.test(b.type)) throw new Error('no picture');
    return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  }
  const script = `(${probe})()`;

  async function microlink(url, signal) {
    const q = new URLSearchParams({ url, screenshot: 'true', meta: 'false', adblock: 'false', waitForTimeout: '2500', 'viewport.width': VIEW.width, 'viewport.height': VIEW.height, 'viewport.deviceScaleFactor': 1, scripts: script, 'data.facts.selector': 'html', 'data.facts.attr': 'data-linklens' });
    const r = await fetch('https://api.microlink.io/?' + q, { signal }), j = await r.json();
    const shot = new URL(j.data?.screenshot?.url || 'x:');
    if (!r.ok || j.status !== 'success' || !/(^|\.)microlink\.io$/.test(shot.hostname)) throw new Error('microlink ' + (j.code || r.status));
    return { facts: check(j.data.facts), picture: await asPicture(await fetch(shot, { signal })), from: 'Microlink' };
  }

  async function lookyloo(url, signal) {
    const at = 'https://lookyloo.circl.lu';
    const r = await fetch(at + '/submit', { method: 'POST', signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url, listing: false, private: true, viewport: VIEW, init_script: `addEventListener('DOMContentLoaded',()=>{${script}})`, final_wait: 2, with_favicon: false }) });
    const { uuid, seed } = await r.json();
    if (!/^[\w-]{30,40}$/.test(uuid || '')) throw new Error('lookyloo refused');
    const get = p => fetch(`${at}/${p}?seed=${encodeURIComponent(seed || '')}`, { signal });
    for (let i = 0; ; i++) {
      await wait(i ? 2500 : 12000);
      if ((await (await get(`json/${uuid}/status`)).json()).status_code === 1) break;
    }
    const [shot, page] = await Promise.all([get(`bin/${uuid}/screenshot`), get(`tree/${uuid}/html`).then(r => r.text())]);
    const found = new DOMParser().parseFromString(page, 'text/html').documentElement.getAttribute('data-linklens'); // parsed as plain data; nothing in it runs
    return { facts: check(found), picture: await asPicture(shot), from: 'Lookyloo' };
  }

  const size = c => c?.facts ? c.facts.inputs.length * 3 + c.facts.texts.length + c.facts.logos.length : 0; // how much there is to see

  async function get(rawUrl) {
    const url = withoutPersonal(rawUrl), store = await caches.open('linklens-pictures'), key = 'https://linklens.invalid/?' + encodeURIComponent(url);
    const old = await (await store.match(key))?.json();
    if (old && Date.now() - old.at < KEEP_HOURS * 36e5) return old;
    let best = null;
    for (const [service, limit] of [[microlink, 28000], [lookyloo, 90000]]) {
      try {
        const got = await service(url, AbortSignal.timeout(limit));
        if (!best || size(got) > size(best)) best = got;
        if (size(got) > 1) break; // an almost empty page may look different to the other service
      } catch (e) { console.info('LinkLens picture:', e.message); }
    }
    if (!best) return null;
    best.at = Date.now(); best.blank = !size(best);
    if (!best.blank) {
      for (const k of (await store.keys()).slice(0, -20)) await store.delete(k);
      await store.put(key, new Response(JSON.stringify(best)));
    }
    return best;
  }
  return Object.freeze({ get, withoutPersonal, check, probe });
})();

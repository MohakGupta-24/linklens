// The LinkLens warning. Screen 1 gives the answer at once; the picture joins in when it arrives.
(async () => {
  const $ = id => document.getElementById(id), bus = globalThis.OspreyMessageBus, api = globalThis.OspreyBrowserAPI;
  const asked = new URLSearchParams(location.search), result = globalThis.OspreyProtectionResult.normalize(asked.get('rs'));
  let url; try { url = new URL(asked.get('url')); if (!/^https?:$/.test(url.protocol)) throw 0; url = url.href; } catch { url = null; }
  const screens = ['answer', 'reasons', 'after', 'help', 'check'];
  const show = (id, focus) => { for (const s of screens) $(s).hidden = s !== id; scrollTo(0, 0); $(focus)?.focus({ preventScroll: true }); };
  const goBack = () => api.runtimeSendMessage({ messageType: bus.Messages.CONTINUE_TO_SAFETY, blockedUrl: url, origin: asked.get('or') }).catch(() => {});
  $('back').onclick = $('back2').onclick = goBack;
  if (!url) { $('realArea').hidden = $('addresses').hidden = $('hint').hidden = $('why').hidden = true; return; }

  // Which security services reported it? More can join in while this page is open.
  const by = new Set(), serviceName = id => globalThis.OspreyProviderCatalog.getDefinition(id)?.displayName || null;
  const note = id => { const n = id && id !== 'unknown' && serviceName(id); if (n) by.add(n); };
  note(asked.get('or'));
  let facts = null, picture = null, pictureDone = false, view, at = 0;

  await globalThis.LinkLensRealSite.load(path => fetch(chrome.runtime.getURL('linklens/' + path)).then(r => r.text()));
  const address = (element, host, site) => { element.replaceChildren(host.slice(0, host.length - site.length), Object.assign(document.createElement('b'), { textContent: site })); };

  function refresh() {
    view = globalThis.LinkLensExplain.explain(url, { result, by: [...by] }, facts);
    if (!$('answer').hidden) {
      $('title').textContent = view.title; $('wants').textContent = view.gone ? 'It has been reported as dangerous. The page seems to have been taken down already.' : view.wants;
      address($('fakeAddress'), view.host, view.site);
      $('by').textContent = by.size ? `Reported by ${globalThis.LinkLensExplain.names([...by].slice(0, 5))}.` : '';
    }
    const waiting = !view.real && !pictureDone;
    $('looking').hidden = !waiting; $('noReal').hidden = waiting || !!view.real; $('realRow').hidden = !view.real;
    for (const b of [$('real'), $('real2')]) { b.hidden = !view.real; if (view.real) { b.textContent = `Take me to the real ${view.real.name} website`; b.onclick = () => location.assign(view.real.official); } }
    if (view.real) { $('realName').textContent = `The real ${view.real.name}`; address($('realAddress'), view.real.host, globalThis.LinkLensRealSite.siteOf(view.real.host)); }
    if (!$('reasons').hidden) drawPicture(); // the words being read stay as they are
  }

  let steps = [];
  function drawPicture() {
    const flag = steps[at], size = $('shot');
    $('barHost').textContent = view.host; $('barHost').classList.toggle('mark', flag.where === 'address');
    $('note').textContent = picture ? '' : pictureDone ? 'We could not get a picture of this page. Our reasons come from its address and from the security services.' : 'Getting a safe picture of the page. This can take up to a minute. You can keep reading.';
    $('safe').hidden = !picture; $('circle').hidden = true; $('view').style.transform = 'none';
    if (!picture) return;
    if (size.src !== picture) size.src = picture;
    if (!Array.isArray(flag.where)) return;
    const W = $('frame').clientWidth, H = $('frame').clientHeight, k = W / facts.view, pad = 5;
    let [x, y, w, h] = flag.where.map(n => n * k); x = Math.max(4, x - pad); y = Math.max(4, y - pad); w = Math.min(W - x - 4, w + 2 * pad); h += 2 * pad;
    if (y + h > size.clientHeight + 2 || size.clientHeight < 20) return; // outside the picture
    Object.assign($('circle').style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); $('circle').hidden = false;
    const z = Math.max(1, Math.min(1.9, W * .72 / w, H * .6 / h)), tall = Math.max(H, size.clientHeight);
    const tx = Math.min(0, Math.max(W - W * z, W / 2 - (x + w / 2) * z)), ty = Math.min(0, Math.max(H - tall * z, H / 2 - (y + h / 2) * z));
    $('view').style.transform = `translate(${tx}px,${ty}px) scale(${z})`;
  }
  $('shot').onload = () => { if (!$('reasons').hidden) drawPicture(); };
  addEventListener('resize', () => { if (!$('reasons').hidden) drawPicture(); });

  function step(to) {
    at = to; const f = steps[at];
    $('count').textContent = `${view.trick ? view.trick + ' ' : ''}Reason ${at + 1} of ${steps.length}`;
    $('see').textContent = f.see; $('because').textContent = f.why; $('remember').textContent = f.remember;
    $('next').textContent = at + 1 < steps.length ? 'Next reason' : 'What should I do now?';
    show('reasons', 'see'); drawPicture();
  }
  // New facts may add reasons. The ones already read keep their place.
  const merge = () => { const read = steps.slice(0, at + 1); steps = [...read, ...view.flags.filter(f => !read.some(r => r.id === f.id))].slice(0, 3); };
  $('why').onclick = () => { steps = view.flags; step(0); };
  $('next').onclick = () => { merge(); at + 1 < steps.length ? step(at + 1) : show('after', 'afterTitle'); };
  $('previous').onclick = () => at ? step(at - 1) : (show('answer', 'title'), refresh());
  $('typed').onclick = () => show('help', 'helpTitle');
  $('helpBack').onclick = () => show('after', 'afterTitle');
  $('report').onclick = () => window.open('https://cybercrime.gov.in/', '_blank', 'noopener');
  $('mistake').onclick = () => { $('checkAddress').textContent = view.host; show('check', 'checkTitle'); };
  $('checkBack').onclick = () => show('after', 'afterTitle');
  $('allow').onclick = () => api.runtimeSendMessage({ messageType: bus.Messages.ALLOW_WEBSITE, blockedUrl: url, origin: asked.get('or') }).catch(() => {});

  refresh();
  try { // Osprey tells us when more services agree
    const port = chrome.runtime.connect({ name: bus.Ports.BLOCKED_COUNTER });
    port.onMessage.addListener(m => { if (m?.messageType !== bus.Messages.BLOCKED_COUNTER_PONG) return; note(m.primaryOrigin); (m.systems || []).forEach(note); refresh(); });
    port.postMessage({ messageType: bus.Messages.BLOCKED_COUNTER_PING });
  } catch {}

  const got = await globalThis.LinkLensCapture.get(url).catch(() => null);
  pictureDone = true; facts = got?.facts || null; picture = got && !got.blank ? got.picture : null;
  document.documentElement.dataset.picture = got ? got.from + (got.blank ? ' blank' : '') : 'none';
  refresh();
  if (!$('reasons').hidden) { merge(); $('next').textContent = at + 1 < steps.length ? 'Next reason' : 'What should I do now?'; $('count').textContent = `Reason ${at + 1} of ${steps.length}`; }
})();

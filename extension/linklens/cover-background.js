// Tells the page when to lift its cover: at once for well-known sites, otherwise when Osprey has finished its check.
globalThis.LinkLensCover = (() => {
  const finished = new Map(), waiting = new Map(), LIMIT = 4000, hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  let lists = null;
  const load = () => lists ||= (async () => {
    const text = n => fetch(chrome.runtime.getURL('linklens/data/' + n)).then(r => r.text()), words = async n => (await text(n)).split('\n').filter(Boolean);
    const [known, anyone, companies] = await Promise.all([words('popular.txt'), words('anyone.txt'), text('companies.json').then(JSON.parse)]);
    return { known: new Set([...known, ...companies.flatMap(c => c.domains)]), anyone: new Set(anyone) };
  })().catch(() => { lists = null; return { known: new Set(), anyone: new Set() }; });
  async function isKnown(host) {
    const { known, anyone } = await load(), p = host.split('.'), ends = p.map((_, i) => p.slice(i).join('.'));
    return !ends.some(e => anyone.has(e)) && ends.some(e => known.has(e)); // on "anyone can publish here" sites, fame means nothing
  }
  function done(tabId, url) { // called by Osprey's blocking service when its check of a page ends
    const key = tabId + ' ' + hostOf(url);
    if (finished.size > 300) finished.clear();
    setTimeout(() => { finished.set(key, Date.now()); waiting.get(key)?.(); waiting.delete(key); }, 300); // if it is a fake, the warning is already on its way
  }
  chrome.runtime.onMessage.addListener((m, sender, reply) => {
    if (m?.type !== 'linklens-cover' || !sender.tab) return undefined;
    const host = hostOf(sender.url), key = sender.tab.id + ' ' + host;
    isKnown(host).then(known => {
      if (known || Date.now() - (finished.get(key) || 0) < 60000) return reply(true);
      waiting.set(key, () => reply(true)); setTimeout(() => { waiting.get(key)?.(); waiting.delete(key); }, LIMIT);
    });
    return true;
  });
  return Object.freeze({ done });
})();

// Which company is a page pretending to be, and where is that company's real website?
// Says nothing when it is not sure. It never guesses.
globalThis.LinkLensRealSite = (() => {
  let companies = [], suffixes = new Set(), popular = new Map(), anyone = new Set();
  async function load(read) {
    const lines = async n => (await read(`data/${n}.txt`)).split('\n').map(x => x.trim()).filter(Boolean);
    const [c, s, p, a] = await Promise.all([read('data/companies.json'), lines('suffixes'), lines('popular'), lines('anyone')]);
    companies = JSON.parse(c); suffixes = new Set(s); popular = new Map(p.map((d, i) => [d, i])); anyone = new Set(a);
    for (const b of companies) b.find = new RegExp(`(^|[^a-z0-9])(${[...b.keywords, b.name].map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})([^a-z0-9]|$)`, 'i');
  }
  const under = (h, d) => h === d || h.endsWith('.' + d), isIp = h => /^[\d.]+$/.test(h) || h.startsWith('[');
  function siteOf(host) { // "a.b.example.co.in" -> "example.co.in"
    if (isIp(host)) return host;
    const p = host.split('.');
    for (let i = 0; i < p.length; i++) if (suffixes.has(p.slice(i).join('.')) || suffixes.has('*.' + p.slice(i + 1).join('.'))) return p.slice(Math.max(0, i - 1)).join('.');
    return p.slice(-2).join('.');
  }
  const builderOf = host => { const p = host.split('.'); for (let i = 0; i < p.length; i++) if (anyone.has(p.slice(i).join('.'))) return p.slice(i).join('.'); return null; };
  const isOfficial = (host, c) => !builderOf(host) && c.domains.some(d => under(host, d));
  // "KuCōin" -> "KuCoin": fakes use odd letters so that safety checks miss the name.
  const TWIN = { 'а': 'a', 'е': 'e', 'о': 'o', 'р': 'p', 'с': 'c', 'х': 'x', 'у': 'y', 'і': 'i', 'ѕ': 's', 'ԁ': 'd', 'ɡ': 'g', 'ı': 'i', 'ł': 'l', 'ο': 'o', 'α': 'a', 'ν': 'v', 'τ': 't', 'ρ': 'p' };
  const fold = t => [...(t || '').normalize('NFKD')].map(c => TWIN[c.toLowerCase()] || c).join('').replace(/[̀-ͯ​-‏­⁠﻿®™©#*~^]/g, '');
  const unmask = s => s.replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/rn/g, 'm').replace(/vv/g, 'w');

  function oneTypo(a, b) { // one letter changed, missing, extra or swapped
    if (a === b || Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    const x = a.slice(i), y = b.slice(i);
    return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  }
  // The company that merely rents out the space ("Netlify" on netlify.app) is not the one being copied.
  const LANDLORD = { 'workers.dev': 'cloudflare', 'pages.dev': 'cloudflare', 'r2.dev': 'cloudflare', 'trycloudflare.com': 'cloudflare', 'web.app': 'firebase', 'firebaseapp.com': 'firebase', 'blogspot.com': 'blogger', 'azurewebsites.net': 'azure', 'square.site': 'square' };
  const landlord = (host, word) => { const b = builderOf(host); return !!b && (b.split('.').some(l => l === word || l.startsWith(word)) || LANDLORD[b] === word || (b.startsWith('blogspot.') && word === 'blogger')); };
  const rents = (host, c) => [c.name.toLowerCase(), ...c.keywords].some(k => k.length >= 5 && landlord(host, k.replace(/[^a-z0-9]/g, '')));
  const misspelt = host => { // a likely typing trick, which the page itself must confirm
    const parts = host.split(/[._-]/);
    return companies.filter(c => !c.common && c.keywords.map(k => k.replace(/[\s-]/g, '')).some(k => k.length >= 7 && parts.some(p => p[0] === k[0] && !popular.has(p + '.com') && oneTypo(p, k))));
  };
  function inAddress(host) {
    const site = siteOf(host), tail = site.split('.').slice(1).join('.'), body = host.slice(0, -(tail.length + 1)), parts = body.split(/[._-]/).filter(Boolean), joined = body.replace(/[._-]/g, '');
    const keys = c => c.keywords.map(k => k.replace(/[\s-]/g, '')).filter(k => /^[a-z0-9]{3,}$/.test(k));
    for (const c of companies) if (keys(c).some(k => parts.includes(k))) return c;
    for (const c of companies) if (!c.common && keys(c).some(k => k.length >= 5 && (parts.some(p => p !== k && unmask(p) === k) || (k.length >= 6 && joined.includes(k))))) return c;
    return null;
  }

  // Gives { name, official, host, company } or null. "facts" may still be missing.
  function find(host, facts) {
    const named = inAddress(host), score = new Map(), add = (c, n) => score.set(c, (score.get(c) || 0) + n);
    if (companies.some(c => isOfficial(host, c))) return null; // it IS the company's own address
    if (named) add(named, named.common ? 1 : 2);
    for (const c of misspelt(host)) add(c, 1);
    if (facts) {
      const strip = t => t.replace(/\b(sign|log)(ed)?[ -]?(in|on|up) (with|using|via) (\w+)/gi, ' ').replace(/\b(continue|connect|share|follow|pay) (with|on|via|us on) (\w+)/gi, ' ').replace(/\b(powered|built|made|hosted|secured|designed) (by|with|on) [\w ]{2,24}/gi, ' ');
      const title = fold(strip(facts.title + ' | ' + facts.site)), heads = fold(strip(facts.texts.filter(t => t.big).map(t => t.text).join(' | '))), logos = fold(facts.logos.map(l => l.text.replace(/[_-]/g, ' ')).join(' | '));
      const rights = fold((facts.texts.find(t => /©|\(c\)|copyright/i.test(t.text)) || {}).text), body = fold(facts.texts.map(t => t.text).join(' | '));
      for (const c of companies) {
        if (rents(host, c) && c !== named) continue;
        const n = (c.find.test(title) ? 1.5 : 0) + (c.find.test(heads) ? 1 : 0) + (c.find.test(logos) && c.kind !== 'social' ? 1 : 0) + (c.find.test(rights) ? 1 : 0) + (c.find.test(body) ? .4 : 0);
        if (n) add(c, n);
      }
    }
    const ranked = [...score].sort((a, b) => b[1] - a[1]), [top, next] = ranked;
    if (top && top[1] >= (facts ? 1.5 : 2) && (!next || top[1] - next[1] >= .5)) return { name: top[0].name, official: top[0].official, host: new URL(top[0].official).hostname.replace(/^www\./, ''), company: top[0] };
    // Not on our list: copies often still link to the site they copied.
    if (facts) {
      const own = siteOf(host), sites = new Map(), words = ' ' + fold([facts.title, facts.site, ...facts.texts.filter(t => t.big).map(t => t.text), ...facts.logos.map(l => l.text)].join(' ')).toLowerCase().replace(/[^a-z0-9]+/g, ' ') + ' ';
      for (const [h, n] of facts.refs) { const s = siteOf(h); if (s !== own) sites.set(s, (sites.get(s) || 0) + n); }
      const sum = [...sites.values()].reduce((a, b) => a + b, 0);
      for (const [s, n] of [...sites].sort((a, b) => b[1] - a[1])) {
        const word = s.split('.')[0];
        if (n >= 2 && !landlord(host, word) && n / sum >= .25 && word.length >= 4 && popular.has(s) && !anyone.has(s) && words.includes(' ' + word + ' ')) return { name: word[0].toUpperCase() + word.slice(1), official: `https://${s}/`, host: s, company: null };
      }
    }
    return null;
  }
  return Object.freeze({ load, find, siteOf, builderOf, isIp, fold, unmask, isOfficial: h => companies.some(c => isOfficial(h, c)) });
})();

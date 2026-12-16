// What LinkLens says must be true. These check that it names the right company, or nobody.   node --test tests/explain.test.mjs
import test from 'node:test'; import assert from 'node:assert'; import { readFileSync } from 'node:fs';
const at = p => new URL('../extension/linklens/' + p, import.meta.url);
await import(at('realsite.js')); await import(at('explain.js'));
const S = globalThis.LinkLensRealSite, E = globalThis.LinkLensExplain; await S.load(async p => readFileSync(at(p), 'utf8'));
const page = (title, texts = [], inputs = [], refs = []) => ({ view: 1100, title, site: '', end: '', texts: texts.map(t => ({ text: t, box: [10, 10, 100, 20], big: true })), inputs: inputs.map(([type, label]) => ({ type, label, box: [10, 40, 100, 20], to: '' })), logos: [], refs });
const name = (host, facts) => E.explain(`https://${host}/`, { result: 'phishing', by: ['Quad9'] }, facts).real?.name ?? null, LOGIN = [['email', 'email'], ['password', 'password']];
test('names the copied company', () => {
  assert.equal(name('sbi-yono-kyc.in', null), 'State Bank of India');
  assert.equal(name('quiet-lake.net', page('Netflix - Sign in', ['Netflix'], LOGIN)), 'Netflix');
  assert.equal(name('xfiity-login.weebly.com', page('Sign in', ['Sign in to Xfinity'], LOGIN)), 'Xfinity');
});
test('does not blame the company that only hosts the page', () => {
  assert.equal(name('abc-123.netlify.app', page('Site not found', ['Netlify'])), null);
  assert.equal(name('abc.def.workers.dev', page('Suspected Phishing | Cloudflare', ['Cloudflare'])), null);
  assert.equal(name('abc.blogspot.com', page('My blog', ['Powered by Blogger'], [], [['www.blogger.com', 9]])), null);
  assert.equal(name('someone.github.io', page('GitHub Pages demo', ['GitHub'], LOGIN)), null);
});
test('a similar name alone is not enough', () => {
  for (const h of ['login-nubank.vercel.app', 'my-finance-notes.in', 'amazing-shop.net', 'applefarm.in', 'goggle-store.com']) assert.equal(name(h, null), null, h);
});
test('never calls a company’s own website a copy', () => {
  const x = E.explain('https://www.onlinesbi.sbi/', { result: 'malicious', by: ['Quad9'] }, page('State Bank of India', ['State Bank of India'], LOGIN)); assert.equal(x.real, null); assert.doesNotMatch(x.title, /not the real/);
});
test('finds swapped letters but leaves normal words alone', () => {
  const ids = t => E.explain('https://x-y.top/', { result: 'phishing', by: [] }, page('x', [t], LOGIN)).flags.map(f => f.id);
  assert.ok(ids('Passvvord').includes('disguised')); for (const t of ['Password', 'Sign in 2026', 'Savvy shoppers', 'Modern banking', 'Learn more']) assert.ok(!ids(t).includes('disguised'), t);
});
test('at most three reasons, and always at least one when someone reported it', () => {
  const f = E.explain('https://xn--pypal-4ve.vercel.app/', { result: 'phishing', by: ['A', 'B', 'C', 'D', 'E'] }, page('PayPal', ['Your account is suspended', 'You have won a prize'], LOGIN)).flags; assert.equal(f.length, 3);
  assert.ok(E.explain('https://plain-name.net/', { result: 'malicious', by: ['Quad9'] }, null).flags.length >= 1);
});
test('personal details are removed from the link', async () => {
  await import(at('capture.js')); const c = globalThis.LinkLensCapture.withoutPersonal;
  assert.equal(c('https://a.top/x/ravi@mail.com?e=ravi%40mail.com&p=9876543210&id=42#ravi'), 'https://a.top/x/someone@example.com?e=someone@example.com&p=0000000000&id=42');
});

// Covers a website we do not know until the security services have answered, so a fake is never seen or typed into.
(() => {
  if (window.top !== window || !/^https?:$/.test(location.protocol) || /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(location.hostname)) return;
  const holder = document.createElement('linklens-cover'), root = holder.attachShadow({ mode: 'closed' });
  holder.style.cssText = 'all:initial!important;position:fixed!important;inset:0!important;z-index:2147483647!important;display:block!important';
  root.innerHTML = '<style>div{position:fixed;inset:0;background:#fbfaf6;display:grid;place-content:center;justify-items:center;gap:18px;font:26px/1.4 "Segoe UI",Verdana,sans-serif;color:#1c2a2e;text-align:center}p{margin:0;opacity:0;animation:s .3s .45s forwards}i{width:18px;height:18px;border-radius:50%;background:#0b5d4e;opacity:0;animation:s .3s .45s forwards,b 1.4s .75s ease-in-out infinite}@keyframes s{to{opacity:1}}@keyframes b{50%{opacity:.25}}</style><div role="status"><i></i><p>Checking this website for you</p></div>';
  const stop = e => { e.preventDefault(); e.stopImmediatePropagation(); }, kinds = ['keydown', 'keypress', 'beforeinput', 'mousedown', 'click', 'touchstart', 'submit'];
  let gone = false;
  const lift = () => { if (gone) return; gone = true; clearTimeout(limit); holder.remove(); for (const k of kinds) removeEventListener(k, stop, true); };
  const limit = setTimeout(lift, 4800); // never lock anyone out: if the answer is late, Osprey still replaces the page when it comes
  for (const k of kinds) addEventListener(k, stop, { capture: true, passive: false });
  document.documentElement.append(holder);
  chrome.runtime.sendMessage({ type: 'linklens-cover' }).then(lift, lift);
})();

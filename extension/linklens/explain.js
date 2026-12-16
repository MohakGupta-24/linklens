// Turns plain facts about a stopped page into at most three short, true explanations.
// It never decides whether a page is dangerous: that decision came from Osprey's security services.
// Each flag: see (what you see), why (why it is a trick), remember, and where to draw the circle.
globalThis.LinkLensExplain = (() => {
  const S = globalThis.LinkLensRealSite;
  const HURRY = /\b(within \d+ ?(hours?|minutes?|hrs?|mins?|days?)|expires? (today|soon|in \d+)|act now|immediately|urgent(ly)?|last (chance|warning)|(account|card|service|wallet|mailbox|page|access|payment|parcel|package)[^.!]{0,50}(blocked|suspended|closed|disconnected|deactivated|restricted|disabled|limited|terminated|on hold|locked)|final notice|unusual (activity|sign-?in)|suspicious (activity|login))\b/i;
  const PRIZE = /\b(you (have |’ve |'ve )?(won|been selected)|congratulations|lucky (draw|winner)|claim (your|the) (prize|reward|gift|airdrop|bonus)|(9\d|8[5-9])% ?off|free (iphone|gift|phone|robux|skins?|diamonds?)|airdrop)\b/i;
  const WALLET = /\b(recovery|seed|secret|backup) phrase\b|\bprivate key\b|\b(12|24)[- ]words?\b|\bmnemonic\b/i;
  const WARNED = /suspected phishing|reported (as|for) (a )?phishing|this (site|website|page) (has been|was) (reported|flagged|disabled|suspended)[^.]{0,60}(phishing|abuse|violat|fraud)|deceptive site ahead|warning: phishing/i;
  const GONE = /\b(404|not[ _]found|no longer (available|exists)|deployment (is )?(unavailable|not found)|site (is )?(unavailable|not available|suspended)|page (does ?n['’]t|does not) exist|has been (removed|taken down|deleted))\b/i;
  const LOGIN = /\b(sign|log)[ -]?(in|on)\b|\blogin\b|\bverify\b|\bpassword\b|\biniciar sesi|\bconnexion\b|\banmelden\b|\bentrar\b|\baccedi\b/i;
  const quote = t => { const s = t.length > 90 ? t.slice(0, 88).replace(/\s\S*$/, '') + '…' : t; return `It says: “${s}”`; };
  const names = list => list.length < 2 ? list.join('') : list.slice(0, -1).join(', ') + ' and ' + list.at(-1);

  // "Passvvord" or "L0gin": letters swapped for look-alikes, so that safety programs do not notice the word.
  const KEYWORDS = /\b(password|passcode|login|sign in|email|username|account|verify|secure|security|bank|card|microsoft|paypal|amazon)\b/i;
  function disguised(text) {
    for (const w of text.split(/[^\p{L}\p{N}]+/u)) {
      const low = w.toLowerCase(), plain = S.unmask(S.fold(low));
      if (w.length > 4 && plain !== low && KEYWORDS.test(plain) && !KEYWORDS.test(low) && /^\p{L}/u.test(w)) return [w, plain];
    }
    return null;
  }

  function asksFor(facts) {
    const found = [], add = (id, i) => i && found.push([id, i.box, i]), has = re => facts.inputs.find(i => re.test(i.label));
    const words = facts.texts.map(t => t.text).join(' ');
    add('wallet', WALLET.test(words) && facts.inputs.find(i => i.type === 'textarea' || /phrase|seed|key|word|mnemonic/.test(i.label) || facts.inputs.length >= 12));
    add('pin', has(/\b(atm|card|debit|upi) ?pin\b/));
    add('card', has(/card ?(no\b|num)|cc ?num|\bcvv\b|\bcvc\b|credit ?card|debit ?card/));
    add('otp', has(/\botp\b|one ?time ?(code|password)|verification code|\bsms code/));
    add('password', facts.inputs.find(i => i.type === 'password' && !/\b(cvv|cvc|pin)\b/.test(i.label)) || facts.inputs.find(i => /\b(password|passwort|contraseña|senha|mot de passe)\b/.test(S.unmask(S.fold(i.label)))));
    add('identity', has(/aadhaar|aadhar|\bpan (no|num|card)|\bssn\b|social security|passport/));
    const id = facts.inputs.find(i => i.type === 'email' || i.type === 'tel' || /\b(e ?mail|user ?(name|id)?|login|phone|mobile|customer ?id|account)\b/.test(i.label));
    if (!found.length && id) add(LOGIN.test(facts.title + ' ' + facts.texts.filter(t => t.big || t.text.length < 30).map(t => t.text).join(' ')) ? 'login' : 'details', id);
    return found;
  }
  const ASKS = {
    wallet: ['the secret words of your crypto wallet', 'It asks for the secret words of your crypto wallet.', 'Anyone who has those words can take all your money.', 'Never give your secret words to anyone.'],
    pin: ['your card PIN', 'It asks for your card PIN.', 'With your PIN, thieves can use your card.', 'Never type your card PIN into a website.'],
    card: ['your card details', 'It asks for your card details.', 'With these, a thief can try to spend your money.', 'Only type your card number on a website you opened yourself.'],
    otp: ['a one-time code (OTP)', 'It asks for a one-time code (OTP).', 'This code unlocks your account or a payment. Thieves need it to get in.', 'Never give out an OTP because a message told you to.'],
    password: ['your password', 'It asks for your password.', 'If you type it here, strangers could get into your account.', 'Only type your password on a website you opened yourself.'],
    identity: ['your identity number', 'It asks for your identity number.', 'Thieves can use it to pretend to be you.', 'Do not type it on a page that came from a message.'],
    login: ['you to sign in', 'It asks for your email or phone number first.', 'Many fake pages ask for the password on the next screen.', 'Do not start signing in on a page that came from a message.'],
    details: ['your personal details', 'It asks for your personal details.', 'Thieves use these to call you and sound convincing.', 'Do not fill in a form that came from a message.'],
  };

  // report: { result, by: ['Cloudflare', ...] }   facts: from capture.js, or null while the picture is still coming
  function explain(url, report, facts) {
    const u = new URL(url), host = u.hostname.toLowerCase(), builder = S.builderOf(host), flags = [];
    const add = (id, see, why, remember, where) => flags.push({ id, see, why, remember, where });
        const text = re => facts?.texts.filter(t => re.test(t.text)).sort((a, b) => a.text.length - b.text.length)[0];
    const warned = facts && (WARNED.test(facts.title) || text(WARNED)), gone = !!facts && !warned && facts.texts.length < 14 && !facts.inputs.length && (GONE.test(facts.title) || !!text(GONE));
    // A removed page, or a warning put up by the host, says nothing about which company was copied.
    const own = S.isOfficial(host), real = own ? null : S.find(host, warned || gone ? null : facts);
    const asks = facts && !warned && !gone ? asksFor(facts) : [];

    if (real) {
      const claim = facts && !warned && real.company && [...facts.logos, ...facts.texts.filter(t => t.big)].find(t => real.company.find.test(S.fold(t.text)));
      const inName = real.company && S.find(host, null);
      add('address', claim || !inName ? `The page uses the name ${real.name}, but its address is “${host}”.` : `The address “${host}” uses the name ${real.name}, but it is not theirs.`, 'Anyone can copy a name or a logo. The address gives a copy away.', `The real address is ${real.host}.`, claim ? claim.box : 'address');
    }
    for (const [id, box] of asks.slice(0, 1)) add(id, ...ASKS[id].slice(1), box);
    const odd = !warned && !gone && facts?.texts.map(t => [disguised(t.text), t.box]).find(x => x[0]);
    if (odd) add('disguised', `It writes “${odd[0][0]}” instead of “${odd[0][1]}”.`, 'The letters are swapped on purpose, so that safety programs do not notice.', 'Strange spelling on a sign-in page is a warning sign.', odd[1]);
    const prize = !warned && !gone && text(PRIZE), hurry = !warned && !gone && text(HURRY);
    if (hurry) add('hurry', quote(hurry.text), 'Fear and hurry make people act before they think.', 'Take your time. Call the company on a number you already have.', hurry.box);
    if (prize) add('prize', quote(prize.text), 'A surprise prize is bait, so that you type your details.', 'If you did not enter a competition, you did not win one.', prize.box);
    const away = asks.map(a => a[2]).find(i => i.to && S.siteOf(i.to) !== S.siteOf(host) && S.siteOf(i.to) !== S.siteOf(facts.end || host));
    if (away) add('away', `What you type here is sent to “${away.to}”.`, 'That is a different website from the one you see.', 'When a page hides where your details go, leave it.', away.box);
    if (warned) add('warned', 'The company that runs this web address has put up its own warning.', 'Other people reported this page before you arrived.', 'When you see a warning like this, go back.', typeof warned === 'object' ? warned.box : null);
    if (S.isIp(host)) add('numbers', `The address is only numbers: “${host}”.`, 'Real companies use a name that you can read.', 'An address made of numbers is a warning sign.', 'address');
    if (host.includes('xn--')) add('letters', 'The address uses special letters that look like normal ones.', 'It can look right, even though it is a different website.', 'If you are not sure, type the address yourself.', 'address');
    if (builder && !own) add('builder', `This page is on “${builder}”, where anyone can make a page.`, 'Banks and large companies use their own address.', 'Check who the address belongs to, not how the page looks.', 'address');
    if (report.by.length) add('reported', `${report.by.length === 1 ? 'A security service has' : report.by.length + ' security services have'} reported this website: ${report.by.length > 4 ? report.by.slice(0, 4).join(', ') + ' and others' : names(report.by)}.`, 'They keep lists of websites that harm people.', 'You do not have to judge it yourself. When LinkLens stops a page, go back.', 'address');

    const words = (facts ? [facts.title, ...facts.texts.map(t => t.text)].join(' ') : '').toLowerCase(), kind = real?.company?.kind;
    const trick = !facts || warned || gone ? null : asks.some(a => a[0] === 'wallet') || kind === 'wallet' ? 'This looks like a trick to empty crypto wallets.' : prize ? 'This looks like a fake prize.' : /\b(parcel|package|delivery|shipment|customs)\b/.test(words) && asks.length ? 'This looks like a fake parcel message.'
      : kind === 'bank' && /\b(kyc|aadhaar|pan card)\b/.test(words) ? 'This looks like a fake bank KYC page.' : asks.some(a => ['password', 'login'].includes(a[0])) ? 'This looks like a copied sign-in page.' : null;
    return {
      host, site: S.siteOf(host), real, own, trick, gone, flags: flags.slice(0, 3), by: report.by,
      title: real ? `This is not the real ${real.name} website` : own || report.result !== 'phishing' && !asks.length ? 'This website is not safe' : 'This looks like a fake website',
      wants: asks.length ? `It is trying to get ${names(asks.filter(a => !['login', 'details'].includes(a[0]) || asks.length === 1).sort((a, b) => (b[0] === 'password') - (a[0] === 'password')).slice(0, 3).map(a => ASKS[a[0]][0]))}.` : report.result === 'phishing' ? 'Pages like this try to get your private details.' : 'It has been reported as dangerous.',
    };
  }
  return Object.freeze({ explain, names });
})();

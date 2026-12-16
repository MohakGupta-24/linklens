<p align="center"><img src="extension/linklens/icons/128.png" width="88" alt=""></p>
<h1 align="center">LinkLens</h1>
<p align="center"><b>Security tools say "blocked". LinkLens shows you why, then takes you to the real website.</b></p>
<p align="center">
<a href="https://github.com/MohakGupta-24/linklens/actions/workflows/test.yml"><img src="https://github.com/MohakGupta-24/linklens/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/license-GPL--3.0-0b5d4e" alt="GPL-3.0"></a>
<img src="https://img.shields.io/badge/Chrome-Manifest%20V3-0b5d4e" alt="Chrome, Manifest V3">
</p>

LinkLens is a Chrome extension for older and less technical people. When a fake website is stopped, it explains what is wrong in plain words, circles the warning signs on a picture of the page, and offers the real website.

[![Demo: a fake website is stopped, explained and replaced by the real one](docs/demo.gif)](docs/demo.mp4)

**[Watch the 37-second demo](docs/demo.mp4)**, with subtitles. It is made from LinkLens screenshots of three reported fake websites, and the loading time for pictures is cut.

## Why
A red page full of technical words leaves people scared. They do not learn what went wrong, and they still cannot reach their bank. Blocking protects someone once. Understanding protects them next time.

## What it does
- **Hides unknown websites while they are checked**, so a reported fake is normally never seen
- **Names the copied company** and shows the fake and real addresses together
- **Takes you to the real website**, when it is sure which one that is
- **Explains up to three warning signs**, one at a time: what you see, why it is a trick and what to remember
- **Helps if it is too late**, with clear steps for people who have already typed something
- **Warns about phishing emails** in Gmail, through the included Unmask extension

| The answer | Show me why | I already typed something |
|---|---|---|
| ![The warning, with the fake address above the real one](docs/1-answer.png) | ![A card number box circled on a picture of a fake page](docs/2-why.png) | ![Steps to take after typing on a fake page](docs/3-help.png) |

The fake pages in these three pictures are our own harmless examples.

## Install
There is no account, server or other program to set up. You need Chrome and the internet.

1. Press **Code > Download ZIP** on this page and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Press **Load unpacked** and choose the `extension` folder.
4. For Gmail, press **Load unpacked** again, choose the `unmask-gmail` folder, then reload Gmail.

## How it works
```mermaid
flowchart LR
  A[You open a link] --> B{Osprey asks its<br>security services}
  B -- not reported --> C[The website opens]
  B -- reported --> D[LinkLens warning]
  D --> E[An online service opens the page<br>and takes a picture]
  E --> F[Reasons, circles<br>and the real website]
```

1. **Osprey** checks the address with online security services. Well-known websites open at once.
2. If enough services report it, the LinkLens warning replaces the page. It does not wait for the picture.
3. **Microlink** opens the fake page on its own computer and returns a picture, and a list of what is on the page and where. **Lookyloo** is the backup.
4. LinkLens turns those facts into reasons. It never decides whether a website is dangerous, and it names a company only when the evidence is clear.

There is no AI model in LinkLens. Every reason comes from something on the page, in its address or in a security service's report.

## Results
Tested on 16 December 2026. The fakes had been reported in December and were set aside before this version was built.

| Test | Result |
|---|---|
| Reported fakes, all on free website builders | 40 of 40 stopped |
| Genuine websites, 10 of them on free website builders | 39 of 40 opened |
| Explanations checked by eye | 9 fakes: 5 still online, 3 already removed, 1 without a picture |
| The 5 that were online | Circles in the right place. Company named correctly 3 times, left unnamed twice, never wrong |

**What this does not show:** how well brand-new fakes are stopped. These fakes came from a public list that security services also use. The numbers are small, and the waiting time and the last screens were adjusted after the tests.

## Privacy
- The address of each website you open goes to Osprey's server to be checked.
- Only stopped addresses go to Microlink or Lookyloo. LinkLens first removes email addresses and phone numbers that it recognises in the link. The services see the rest of the address.
- Up to about 20 pictures are kept in your browser and reused for 24 hours.
- Unmask checks emails on your computer. See its [privacy policy](https://github.com/praneeth132006/Unmask/blob/main/PRIVACY.md).

## Limits
- A brand-new fake opens normally until a security service has reported it.
- Unknown websites can stay covered for up to about 4 seconds. If an answer takes longer, the page shows until the warning arrives.
- Microlink allowed 5 free pictures a day when tested. After that, Lookyloo takes about 40 seconds or more.
- Some fakes hide from online services or are already gone, so a picture can be missing.
- Warning phrases are recognised in English, and sign-in words in a few other languages. Odd spellings such as "P@ssword" are not noticed yet.
- Unmask has not been tested here with a real Gmail account.
- The free services suit a demonstration, not a public product.

## Project layout
```
extension/                 the LinkLens extension, built on Osprey
  linklens/
    capture.js             asks for the picture and the facts about the page
    explain.js             turns facts into plain reasons
    realsite.js            finds the copied company and its real website
    cover-*.js             hides an unknown page while it is checked
    data/                  161 companies, popular websites, address rules
  pages/warning/           the warning screens
unmask-gmail/              Unmask 0.7.0, unchanged
tests/                     tests, with harmless copies of scam pages
```

## Tests
Using the extension needs none of this. The first test needs only Node.js. The others need Python.
```bash
node --test tests/explain.test.mjs

pip install -r tests/requirements.txt
python -m playwright install chromium
python tests/screens.py pictures                   # every warning screen, with harmless pages
python tests/cover.py https://reported.example/    # is a reported fake ever visible?
python tests/detect.py addresses.txt report.json   # is it stopped? the sites are not contacted
python tests/real.py addresses.txt results 5       # the whole journey with the real services
```
The last three contact free public services, so keep the lists short.

## Ideas for later
- Explanations in Hindi and other Indian languages
- A phone app that checks shared links, because Chrome on Android has no extensions
- Our own picture service, for speed and privacy

## Built on
LinkLens would not exist without [Osprey](https://github.com/OspreyProject/Osprey), [Unmask](https://github.com/praneeth132006/Unmask), [Lookyloo](https://github.com/Lookyloo/lookyloo) and [Microlink](https://microlink.io). [CREDITS.md](CREDITS.md) lists what comes from whom and what was changed. LinkLens is not affiliated with any of them.

## Licence
[GPL-3.0](LICENSE), because LinkLens includes Osprey. `unmask-gmail` keeps its own [MIT licence](unmask-gmail/LICENSE.txt).

LinkLens is an aid, not a guarantee. If you are unsure about a message, call the company on a number you already have.

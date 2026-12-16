# Credits

## Included in this repository
| Project | Version | Licence | Where |
|---|---|---|---|
| [Osprey: Browser Protection](https://github.com/OspreyProject/Osprey), Osprey Project | 2.0.5 | GPL-3.0-or-later | `extension/`, except the LinkLens parts below |
| [Unmask](https://github.com/praneeth132006/Unmask) | 0.7.0 | MIT, with [third-party notices](unmask-gmail/THIRD_PARTY_LICENSES.txt) | `unmask-gmail/`, unchanged |

### Changes made to Osprey, December 2026
- Replaced the warning page with the LinkLens screens in `pages/warning/`
- Added `linklens/`
- Added one line to `background/blocking-service.js`, so that the cover knows when a check has ended
- Loaded the cover in `background.js`, and removed the uninstall web page
- Changed the name, icons, some texts and `manifest.json`
- Removed every language except English

The detection code is unchanged.

## Online services
- **Osprey's service** checks addresses. Its [terms](https://github.com/OspreyProject/Osprey/blob/main/.github/TERMS.md) limit it to non-commercial use.
- **[Microlink](https://microlink.io)** and **[Lookyloo](https://www.lookyloo.eu)**, hosted by [CIRCL](https://www.circl.lu), take the pictures.

## Data in `extension/linklens/data`
- `popular.txt`: the most-visited sites from the [Tranco list](https://tranco-list.eu)
- `suffixes.txt`: based on the [Public Suffix List](https://publicsuffix.org), MPL-2.0
- `companies.json` and `anyone.txt`: made for LinkLens

Addresses used in testing came from [PhishTank](https://phishtank.org). They are not included here.

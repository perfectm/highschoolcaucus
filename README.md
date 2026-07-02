# Congressional High School Caucus

Enter the year you graduated high school and see every member of the House and
Senate who has held their seat continuously ever since, with a Ballotpedia link
for each seat to help find a primary challenger.

## Run it

The site is fully static. The data is committed, so you can just open it:

```
open site/index.html          # macOS; double-clicking works too
```

No server or build step is required.

## Refresh the data

```
python3 generate_data.py
```

This fetches the current members of Congress from the public
[@unitedstates/congress-legislators](https://github.com/unitedstates/congress-legislators)
dataset and rewrites:

- `site/data/congress-data.js`: `window.CONGRESS_DATA = {...}` (what the site loads)
- `site/data/congress.json`: the same data as raw JSON

Python 3 standard library only, no `pip install` needed.

## How "in office since" is computed

For each current member, the script walks their terms (across both chambers) and
finds the start of their current *unbroken* run of service. Consecutive
congressional terms abut on Jan 3, so any real gap in service resets the clock.
A member who moved from the House to the Senate without a break is counted from
their very first term. Non-voting delegates (DC, territories) are excluded.

## Ballotpedia links

- **House** → the member's Congressional district page
  (`Connecticut's_3rd_Congressional_District`)
- **Senate** → the next U.S. Senate election page for that state
  (`United_States_Senate_election_in_Connecticut,_2028`)

These follow Ballotpedia's canonical URL scheme. Ballotpedia serves a bot
challenge (HTTP 202) to automated requests, so links can't be status-checked
with `curl`; verify by opening in a browser.

## Next primary dates

The "Next primary" column uses a `PRIMARY_DATES` table in `generate_data.py`,
populated with the 2026 congressional primary dates (source: NCSL). For each
member the script shows the date only if it is still upcoming as of the
generation date; a primary that has already been held, or a Senate race in a
later cycle whose date isn't set yet, shows "No primary scheduled." Edit the
table and re-run to correct dates or add a future cycle.

## Files

```
generate_data.py          data build step (run to refresh)
site/index.html           the app
site/style.css            styling
site/app.js               filtering + rendering
site/data/congress-data.js   generated; the site's data (committed)
site/data/congress.json      generated; raw JSON (committed)
```

## Deploy

Copy the `site/` folder to any static host (GitHub Pages, Netlify, a VPS, or the
Mac Mini). Nothing server-side is required.

---
type: project
name: Congressional High School Caucus
status: active
category: dev
github:
tech: [HTML, CSS, JavaScript, Python]
hosted:
last_worked: 2026-07-01
---

# Congressional High School Caucus

## Overview

A lightweight, static web app that answers a simple civic question: **how much of Congress has been in office your entire adult life?** You enter the year you graduated high school and it lists every sitting member of the House and Senate whose continuous service began that year or earlier — with a Ballotpedia link for each seat to help you find a primary challenger.

The inspiration is personal: I'm a father of two high schoolers, and my hometown district — Connecticut's 3rd — has had the same representative (Rosa DeLauro, in office since 1991) since *I* was in high school. The point isn't that long tenure is automatically bad; it's to make durable incumbency visible and give voters a starting point for engagement.

## What It Does

- Enter a high school graduation year → filters to members serving continuously since then
- Combined House + Senate table: name, party, chamber, seat, "in office since," years served
- Per-seat Ballotpedia link ("Find a challenger"): House → district page, Senate → next Senate-race page
- Member name links to their Ballotpedia profile when available
- Filters for chamber and state; sort by tenure, name, or state
- Shareable URLs — the graduation year is stored in the URL hash (e.g. `#1995`)
- "In office since" counts a member's current *unbroken* run in Congress, across both chambers (so House-then-Senate service like Grassley's or Sanders's is counted from the start)

## How It Works

Two moving parts — a data build step and a fully static front end:

1. **`generate_data.py`** — fetches the public [@unitedstates/congress-legislators](https://github.com/unitedstates/congress-legislators) current-members dataset, computes each member's continuous-service start year and Ballotpedia URL, filters to the 50 states (voting members only), and writes `site/data/congress-data.js` + `site/data/congress.json`. Standard library only; re-run any time to refresh.
2. **`site/`** — `index.html` + `style.css` + `app.js`. The app reads the generated data from a global (`window.CONGRESS_DATA`), so the site works by double-clicking `index.html` — no server, no build, no CORS issues.

## Tech Stack

- **Frontend**: Vanilla HTML / CSS / JavaScript (no framework, no dependencies)
- **Data pipeline**: Python 3 standard library (`urllib`, `json`) — `generate_data.py`
- **Data source**: @unitedstates/congress-legislators (public domain)
- **Deployment**: Static — any host (GitHub Pages, Netlify, VPS, or the Mac Mini)

## Current Status

**Active** — built July 1, 2026. Fully functional locally: data generates correctly (531 members, DeLauro CT-03 since 1991 verified) and the front end renders/filters correctly across scenarios. Not yet published to a repo or a host.

## Next Steps

- [ ] Create a GitHub repo and push
- [ ] Deploy to a static host (GitHub Pages or the [[Home Network|Mac Mini]])
- [ ] Spot-check a sample of Ballotpedia links in a browser (their bot-challenge returns 202 to scripts, so links can't be status-checked via curl)
- [ ] Consider a "regenerate on a schedule" cron so the data stays current
- [ ] Optional: add district partisan lean / margin so challengers know what they're up against

## Known Issues / Bugs

- Ballotpedia district-page URLs follow Ballotpedia's standard scheme; a handful of unusual seats (recent redistricting, at-large edge cases) may need a manual override if a link 404s.
- Senate "next election" links point to future-year election pages that may be thin until the cycle nears.

---

## Claude Code Sessions

- 2026-07-01 — Initial build: data pipeline, static site, verification.

## Notes & Ideas

- Ties into the [[School Board Index|civic engagement]] theme and could be a Substack piece for [[Substack/Index|YDHTMED]] ("Congress has been the same my kids' whole lives").
- Could add a "who represents me" lookup by ZIP to make the primary-challenger link personal.
- Could surface the longest-serving member in each chamber as a headline stat.

---

## Links

- Data source: [@unitedstates/congress-legislators](https://github.com/unitedstates/congress-legislators)
- Seat links: [Ballotpedia](https://ballotpedia.org)

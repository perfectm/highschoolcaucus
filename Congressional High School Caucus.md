---
type: project
name: Congressional High School Caucus
status: active
category: dev
github: https://github.com/perfectm/highschoolcaucus
tech: [HTML, CSS, JavaScript, Python]
hosted: Cloudflare Workers (static assets)
last_worked: 2026-07-06
---

# Congressional High School Caucus

## Overview

A lightweight, static web app that answers a simple civic question: **how much of Congress has been in office your entire adult life?** You enter the year you graduated high school and it lists every sitting member of the House and Senate whose continuous service began that year or earlier, with a Ballotpedia link for each seat to help you find a primary challenger.

The inspiration is personal: I'm a father of two high schoolers, and my hometown district (Connecticut's 3rd) has had the same representative (Rosa DeLauro, in office since 1991) since *I* was in high school. The point isn't that long tenure is automatically bad; it's to make durable incumbency visible and give voters a starting point for engagement.

## What It Does

- Enter a high school graduation year → filters to members serving continuously since then
- Separate House and Senate tables, sorted by state alphabetically, then longest-serving first within each state
- Columns: name, party, state, seat, "in office since," years served, a "Find a challenger" Ballotpedia link, and the next primary date
- Ballotpedia links: House → district page, Senate → next Senate-race page; member name links to their Ballotpedia profile when available
- State filter; results shown on submit
- "Next primary" shows the 2026 congressional primary date when it is still upcoming, otherwise "no primary scheduled"
- Shareable URLs: the graduation year is stored in the URL hash (e.g. `#1995`)
- "In office since" counts a member's current *unbroken* run in Congress, across both chambers (so House-then-Senate service like Grassley's or Sanders's is counted from the start)

## How It Works

Two moving parts: a data build step and a fully static front end.

1. **`generate_data.py`** fetches the public [@unitedstates/congress-legislators](https://github.com/unitedstates/congress-legislators) current-members dataset, computes each member's continuous-service start year, Ballotpedia URL, and next primary date, filters to the 50 states (voting members only), and writes `site/data/congress-data.js` + `site/data/congress.json`. Standard library only; re-run any time to refresh. The 2026 primary dates live in an editable `PRIMARY_DATES` table in this script (source: NCSL).
2. **`site/`**: `index.html` + `style.css` + `app.js`. The app reads the generated data from a global (`window.CONGRESS_DATA`), so the site works by double-clicking `index.html`, with no server, build step, or CORS issues.

## Tech Stack

- **Frontend**: Vanilla HTML / CSS / JavaScript (no framework, no dependencies)
- **Data pipeline**: Python 3 standard library (`urllib`, `json`) via `generate_data.py`
- **Data source**: @unitedstates/congress-legislators (public domain); primary dates from NCSL
- **Deployment**: Cloudflare Workers static assets (`npx wrangler deploy`, auto-deploys on push to `main`, output dir `site`). Live at https://highschoolcaucus.highschoolcaucus.workers.dev; custom domain pending. Growth path: add serverless Functions + a D1 database in the same project if dynamic features are needed later. `site/_headers` sets basic security headers.

## Current Status

**Active and live**. Built July 1, 2026; deployed July 6, 2026. Data generates correctly (531 members, DeLauro CT-03 since 1991 verified) and the front end renders/filters correctly across scenarios. Source on GitHub ([perfectm/highschoolcaucus](https://github.com/perfectm/highschoolcaucus)); deployed on Cloudflare Workers and live at https://highschoolcaucus.highschoolcaucus.workers.dev (verified in production: all assets 200, security headers applied). Custom domain still to be attached.

## Next Steps

- [x] Create a GitHub repo and push
- [x] Deploy to Cloudflare (Workers static assets); live at the workers.dev URL, auto-deploys on push
- [ ] Register a custom domain (e.g. highschoolcaucus.com) and attach it in the Worker's Domains and Routes
- [ ] Spot-check a sample of Ballotpedia links in a browser (their bot-challenge returns 202 to scripts, so links can't be status-checked via curl)
- [ ] Verify the 2026 primary dates against state election offices; add later-cycle dates when set
- [ ] Consider a "regenerate on a schedule" cron so the data stays current
- [ ] Optional: add district partisan lean / margin so challengers know what they're up against

## Known Issues / Bugs

- Ballotpedia district-page URLs follow Ballotpedia's standard scheme; a handful of unusual seats (recent redistricting, at-large edge cases) may need a manual override if a link 404s.
- Senate "next election" links point to future-year election pages that may be thin until the cycle nears.
- Primary dates cover the 2026 cycle only; a few states have quirks (Louisiana's partisan-primary system, Alabama runoff districts) where the main statewide date is used.

---

## Claude Code Sessions

- 2026-07-01: Initial build (data pipeline, static site, verification), then submit button, split Senate/House tables, next-primary-date column, and intro copy.

## Notes & Ideas

- Ties into the [[School Board Index|civic engagement]] theme and could be a Substack piece for [[Substack/Index|YDHTMED]] ("Congress has been the same my kids' whole lives").
- Could add a "who represents me" lookup by ZIP to make the primary-challenger link personal.
- Could surface the longest-serving member in each chamber as a headline stat.

---

## Links

- [GitHub](https://github.com/perfectm/highschoolcaucus)
- Data source: [@unitedstates/congress-legislators](https://github.com/unitedstates/congress-legislators)
- Primary dates: [NCSL 2026 State Primary Election Dates](https://www.ncsl.org/elections-and-campaigns/2026-state-primary-election-dates)
- Seat links: [Ballotpedia](https://ballotpedia.org)

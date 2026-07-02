#!/usr/bin/env python3
"""
generate_data.py -- Congressional High School Caucus

Fetches the public @unitedstates/congress-legislators dataset (current members)
and produces the data file the static site consumes.

For every sitting voting member of the House and Senate (the 50 states) it
computes the year that member's *continuous* service in Congress began, how
many years that is, and a Ballotpedia link that helps a voter find a primary
challenger:

  - House  -> the member's Congressional district page
  - Senate -> the next U.S. Senate election page for that state

Outputs (written next to the site so it can be opened by double-click):

  site/data/congress-data.js   ->  window.CONGRESS_DATA = {...};  (used by the site)
  site/data/congress.json      ->  raw JSON, for reuse or fetch()-based hosting

Re-run any time to refresh:

  python3 generate_data.py

Requires only the Python standard library (no pip install needed).
"""

from __future__ import annotations

import json
import sys
import urllib.request
from datetime import date, datetime
from pathlib import Path

SOURCE_URL = "https://unitedstates.github.io/congress-legislators/legislators-current.json"

HERE = Path(__file__).resolve().parent
OUT_DIR = HERE / "site" / "data"

STATE_NAMES = {
    "AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas",
    "CA": "California", "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware",
    "FL": "Florida", "GA": "Georgia", "HI": "Hawaii", "ID": "Idaho",
    "IL": "Illinois", "IN": "Indiana", "IA": "Iowa", "KS": "Kansas",
    "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine", "MD": "Maryland",
    "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota", "MS": "Mississippi",
    "MO": "Missouri", "MT": "Montana", "NE": "Nebraska", "NV": "Nevada",
    "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico", "NY": "New York",
    "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio", "OK": "Oklahoma",
    "OR": "Oregon", "PA": "Pennsylvania", "RI": "Rhode Island", "SC": "South Carolina",
    "SD": "South Dakota", "TN": "Tennessee", "TX": "Texas", "UT": "Utah",
    "VT": "Vermont", "VA": "Virginia", "WA": "Washington", "WV": "West Virginia",
    "WI": "Wisconsin", "WY": "Wyoming",
}
STATES_50 = set(STATE_NAMES)

# 2026 statewide primary dates (congressional), by state. Source: NCSL,
# "2026 State Primary Election Dates" (current as of mid-2026). A few states run
# more than one primary date; the main federal/congressional primary is used.
# EDIT THIS TABLE and re-run to correct dates or add a future cycle. Verify with
# each state's election office before relying on it.
PRIMARY_DATES = {
    "AL": "2026-05-19", "AK": "2026-08-18", "AZ": "2026-07-21", "AR": "2026-03-03",
    "CA": "2026-06-02", "CO": "2026-06-30", "CT": "2026-08-11", "DE": "2026-09-15",
    "FL": "2026-08-18", "GA": "2026-05-19", "HI": "2026-08-08", "ID": "2026-05-19",
    "IL": "2026-03-17", "IN": "2026-05-05", "IA": "2026-06-02", "KS": "2026-08-04",
    "KY": "2026-05-19", "LA": "2026-05-16", "ME": "2026-06-09", "MD": "2026-06-23",
    "MA": "2026-09-01", "MI": "2026-08-04", "MN": "2026-08-11", "MS": "2026-03-10",
    "MO": "2026-08-04", "MT": "2026-06-02", "NE": "2026-05-12", "NV": "2026-06-09",
    "NH": "2026-09-08", "NJ": "2026-06-02", "NM": "2026-06-02", "NY": "2026-06-23",
    "NC": "2026-03-03", "ND": "2026-06-09", "OH": "2026-05-05", "OK": "2026-06-16",
    "OR": "2026-05-19", "PA": "2026-05-19", "RI": "2026-09-09", "SC": "2026-06-09",
    "SD": "2026-06-02", "TN": "2026-08-06", "TX": "2026-03-03", "UT": "2026-06-23",
    "VT": "2026-08-11", "VA": "2026-08-04", "WA": "2026-08-04", "WV": "2026-05-12",
    "WI": "2026-08-11", "WY": "2026-08-18",
}
# The election cycle the dates above belong to.
PRIMARY_YEAR = 2026


def fetch_legislators() -> list:
    """Download the current-legislators dataset, or read a cached copy."""
    cache = OUT_DIR / "legislators-current.json"
    try:
        print(f"Fetching {SOURCE_URL} ...")
        req = urllib.request.Request(SOURCE_URL, headers={"User-Agent": "chs-caucus/1.0"})
        with urllib.request.urlopen(req, timeout=60) as resp:
            raw = resp.read()
        cache.parent.mkdir(parents=True, exist_ok=True)
        cache.write_bytes(raw)
        print(f"  ok -- {len(raw):,} bytes (cached to {cache.name})")
        return json.loads(raw)
    except Exception as exc:  # network down -> fall back to cache if we have one
        if cache.exists():
            print(f"  fetch failed ({exc}); using cached {cache.name}")
            return json.loads(cache.read_text())
        print(f"ERROR: could not fetch data and no cache available: {exc}", file=sys.stderr)
        raise


def parse_day(s: str) -> date:
    return datetime.strptime(s, "%Y-%m-%d").date()


def ordinal(n: int) -> str:
    if 10 <= n % 100 <= 20:
        suffix = "th"
    else:
        suffix = {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")
    return f"{n}{suffix}"


def continuous_start(terms: list) -> date:
    """Start date of the member's current unbroken run of service in Congress.

    Terms are treated as contiguous when one ends within a year of the next
    beginning (consecutive congressional terms abut on Jan 3). A real gap in
    service resets the clock -- this counts the current streak only, across
    both chambers.
    """
    ordered = sorted(terms, key=lambda t: t["start"])
    streak = [ordered[-1]]
    for term in reversed(ordered[:-1]):
        gap = (parse_day(streak[0]["start"]) - parse_day(term["end"])).days
        if gap <= 366:
            streak.insert(0, term)
        else:
            break
    return parse_day(streak[0]["start"])


def whole_years(start: date, today: date) -> int:
    return today.year - start.year - ((today.month, today.day) < (start.month, start.day))


def bp_slug(text: str) -> str:
    return text.replace(" ", "_").replace("'", "%27")


def house_district_url(state_name: str, district: int) -> str:
    if district == 0:
        seat = f"{state_name}'s At-Large Congressional District"
    else:
        seat = f"{state_name}'s {ordinal(district)} Congressional District"
    return "https://ballotpedia.org/" + bp_slug(seat)


def senate_election_url(state_name: str, election_year: int) -> str:
    page = f"United States Senate election in {state_name}, {election_year}"
    return "https://ballotpedia.org/" + bp_slug(page)


def member_ballotpedia_url(ids: dict) -> str | None:
    name = ids.get("ballotpedia")
    if name:
        return "https://ballotpedia.org/" + bp_slug(name)
    return None


def next_house_election_year(today: date) -> int:
    """House seats are up every even year; the general is in early November."""
    year = today.year
    if year % 2 == 1:
        return year + 1
    return year if today <= date(year, 11, 3) else year + 2


def next_primary(state: str, election_year: int, today: date) -> str | None:
    """The member's next primary date, if one is scheduled and still upcoming.

    We only know dates for PRIMARY_YEAR. A primary that has already been held
    (or an election in a later cycle whose date isn't set yet) returns None so
    the site shows "No primary scheduled."
    """
    if election_year != PRIMARY_YEAR:
        return None
    iso = PRIMARY_DATES.get(state)
    if not iso or parse_day(iso) < today:
        return None
    return iso


def build() -> None:
    legislators = fetch_legislators()
    today = date.today()
    members = []

    for person in legislators:
        terms = person.get("terms") or []
        if not terms:
            continue
        current = terms[-1]
        state = current.get("state")
        if state not in STATES_50:
            continue  # skip non-voting delegates (DC, PR, territories)

        state_name = STATE_NAMES[state]
        chamber = "Senate" if current.get("type") == "sen" else "House"
        party = current.get("party", "Unknown")

        name = person.get("name", {})
        full = name.get("official_full") or f"{name.get('first', '')} {name.get('last', '')}".strip()

        start = continuous_start(terms)
        years = whole_years(start, today)

        record = {
            "name": full,
            "last_name": name.get("last", full.split()[-1]),
            "party": party,
            "chamber": chamber,
            "state": state,
            "state_name": state_name,
            "serving_since": start.year,
            "serving_since_date": start.isoformat(),
            "years": years,
            "bioguide": person.get("id", {}).get("bioguide"),
            "member_ballotpedia_url": member_ballotpedia_url(person.get("id", {})),
        }

        if chamber == "House":
            district = current.get("district", 0) or 0
            record["district"] = district
            record["seat_label"] = f"{state}-AL" if district == 0 else f"{state}-{district:02d}"
            record["seat_long"] = (
                f"{state_name} At-Large" if district == 0
                else f"{state_name}'s {ordinal(district)} District"
            )
            record["ballotpedia_url"] = house_district_url(state_name, district)
            record["ballotpedia_label"] = "District on Ballotpedia"
        else:
            sen_class = current.get("class")
            rank = current.get("state_rank", "")
            election_year = parse_day(current["end"]).year - 1
            record["district"] = None
            record["seat_label"] = f"{state} · Senate"
            record["seat_long"] = f"U.S. Senate{f' ({rank})' if rank else ''}"
            record["senate_class"] = sen_class
            record["next_election"] = election_year
            record["ballotpedia_url"] = senate_election_url(state_name, election_year)
            record["ballotpedia_label"] = f"{election_year} Senate race on Ballotpedia"

        next_year = next_house_election_year(today) if chamber == "House" else record["next_election"]
        record["next_primary"] = next_primary(state, next_year, today)

        members.append(record)

    # Longest-serving first.
    members.sort(key=lambda m: (m["serving_since"], m["last_name"]))

    house = [m for m in members if m["chamber"] == "House"]
    senate = [m for m in members if m["chamber"] == "Senate"]
    dean = members[0] if members else None

    data = {
        "generated": today.isoformat(),
        "source": SOURCE_URL,
        "counts": {"total": len(members), "house": len(house), "senate": len(senate)},
        "longest_serving": {
            "name": dean["name"], "serving_since": dean["serving_since"], "years": dean["years"]
        } if dean else None,
        "members": members,
    }

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    json_path = OUT_DIR / "congress.json"
    js_path = OUT_DIR / "congress-data.js"

    json_path.write_text(json.dumps(data, indent=2))
    js_path.write_text(
        "// Auto-generated by generate_data.py -- do not edit by hand.\n"
        "// Regenerate with: python3 generate_data.py\n"
        "window.CONGRESS_DATA = " + json.dumps(data, indent=2) + ";\n"
    )

    print(f"\nWrote {json_path.relative_to(HERE)}")
    print(f"Wrote {js_path.relative_to(HERE)}")
    print(f"  members: {len(members)}  (House {len(house)}, Senate {len(senate)})")
    if dean:
        print(f"  longest serving: {dean['name']} -- since {dean['serving_since']} ({dean['years']} yrs)")


if __name__ == "__main__":
    build()

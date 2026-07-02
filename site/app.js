/* Congressional High School Caucus -- front-end logic.
   Reads window.CONGRESS_DATA (see data/congress-data.js, built by generate_data.py). */

(function () {
  "use strict";

  var DATA = window.CONGRESS_DATA;
  var els = {
    form: document.getElementById("controls"),
    year: document.getElementById("gradYear"),
    state: document.getElementById("stateFilter"),
    summary: document.getElementById("summary"),
    resultsWrap: document.getElementById("resultsWrap"),
    senateTable: document.getElementById("senateTable"),
    senateBody: document.getElementById("senateBody"),
    senateCount: document.getElementById("senateCount"),
    senateEmpty: document.getElementById("senateEmpty"),
    houseTable: document.getElementById("houseTable"),
    houseBody: document.getElementById("houseBody"),
    houseCount: document.getElementById("houseCount"),
    houseEmpty: document.getElementById("houseEmpty"),
    meta: document.getElementById("dataMeta")
  };

  var PARTY = {
    Democrat: { cls: "dem", label: "Democrat" },
    Republican: { cls: "rep", label: "Republican" },
    Independent: { cls: "ind", label: "Independent" }
  };

  if (!DATA || !DATA.members) {
    els.summary.innerHTML =
      '<p class="prompt">Could not load member data. Run <code>python3 generate_data.py</code> to build <code>data/congress-data.js</code>.</p>';
    return;
  }

  var MAX_YEAR = parseInt(DATA.generated, 10) || new Date().getFullYear();
  els.year.max = MAX_YEAR;
  els.year.min = 1930;

  // --- footer meta ---
  var c = DATA.counts;
  els.meta.textContent =
    "Current members: " + c.total + " (" + c.house + " House, " + c.senate +
    " Senate). Data current as of " + DATA.generated + ".";

  // --- populate the state dropdown from members present in the data ---
  (function populateStates() {
    var seen = {};
    DATA.members.forEach(function (m) { seen[m.state] = m.state_name; });
    Object.keys(seen)
      .sort(function (a, b) { return seen[a].localeCompare(seen[b]); })
      .forEach(function (abbr) {
        var opt = document.createElement("option");
        opt.value = abbr;
        opt.textContent = seen[abbr];
        els.state.appendChild(opt);
      });
  })();

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function partyCell(party) {
    var p = PARTY[party] || { cls: "ind", label: party };
    return '<span class="party ' + p.cls + '"><span class="dot"></span>' + esc(p.label) + "</span>";
  }

  function nameCell(m) {
    if (m.member_ballotpedia_url) {
      return '<a href="' + esc(m.member_ballotpedia_url) + '" target="_blank" rel="noopener">' +
        esc(m.name) + "</a>";
    }
    return esc(m.name);
  }

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  // Format an ISO date ("2026-08-11") without going through Date(), which would
  // shift it by the local timezone.
  function fmtDate(iso) {
    var p = iso.split("-");
    return MONTHS[parseInt(p[1], 10) - 1] + " " + parseInt(p[2], 10) + ", " + p[0];
  }

  function primaryCell(m) {
    if (m.next_primary) {
      return '<span class="primary-date">' + fmtDate(m.next_primary) + "</span>";
    }
    return '<span class="no-primary">No primary scheduled</span>';
  }

  // Senate "seat" = the member's rank (senior / junior), pulled from seat_long
  // ("U.S. Senate (senior)"). Falls back to an em dash if not present.
  function senateSeat(m) {
    var mm = (m.seat_long || "").match(/\(([^)]+)\)/);
    if (mm && mm[1]) return esc(mm[1].charAt(0).toUpperCase() + mm[1].slice(1));
    return "Senate";
  }

  // Sort: state alphabetically, then longest-serving first within the state.
  function byStateThenTenure(a, b) {
    return a.state_name.localeCompare(b.state_name) ||
      a.serving_since - b.serving_since ||
      a.last_name.localeCompare(b.last_name);
  }

  function render() {
    var year = parseInt(els.year.value, 10);
    var valid = !isNaN(year) && year >= 1930 && year <= MAX_YEAR;

    if (valid && location.hash !== "#" + year) {
      history.replaceState(null, "", "#" + year);
    }

    if (!valid) {
      els.resultsWrap.hidden = true;
      els.senateBody.innerHTML = "";
      els.houseBody.innerHTML = "";
      els.summary.innerHTML =
        '<p class="prompt">Enter the year you finished high school and press <strong>Show members</strong>.</p>';
      return;
    }

    var list = DATA.members.filter(function (m) { return m.serving_since <= year; });
    if (els.state.value !== "all") {
      list = list.filter(function (m) { return m.state === els.state.value; });
    }

    renderSummary(list, year);

    if (!list.length) {
      els.resultsWrap.hidden = true;
      els.senateBody.innerHTML = "";
      els.houseBody.innerHTML = "";
      return;
    }

    els.resultsWrap.hidden = false;
    var senate = list.filter(function (m) { return m.chamber === "Senate"; }).sort(byStateThenTenure);
    var house = list.filter(function (m) { return m.chamber === "House"; }).sort(byStateThenTenure);
    renderChamber("senate", senate, year);
    renderChamber("house", house, year);
  }

  function renderChamber(kind, list, year) {
    var isSenate = kind === "senate";
    var body = isSenate ? els.senateBody : els.houseBody;
    var table = isSenate ? els.senateTable : els.houseTable;
    var countEl = isSenate ? els.senateCount : els.houseCount;
    var emptyEl = isSenate ? els.senateEmpty : els.houseEmpty;
    var noun = isSenate ? "senators" : "representatives";

    countEl.textContent = list.length ? "(" + list.length + ")" : "";

    if (!list.length) {
      body.innerHTML = "";
      table.hidden = true;
      emptyEl.hidden = false;
      emptyEl.textContent = "No " + noun + " have served continuously since " + year + ".";
      return;
    }

    table.hidden = false;
    emptyEl.hidden = true;
    body.innerHTML = list.map(function (m) {
      var seat = isSenate ? senateSeat(m) : esc(m.seat_label);
      return "<tr>" +
        '<td class="member-name">' + nameCell(m) + "</td>" +
        "<td>" + partyCell(m.party) + "</td>" +
        "<td>" + esc(m.state_name) + "</td>" +
        '<td class="seat">' + seat + "</td>" +
        '<td class="num since">' + m.serving_since + "</td>" +
        '<td class="num">' + m.years + "</td>" +
        '<td><a class="challenge" href="' + esc(m.ballotpedia_url) +
        '" target="_blank" rel="noopener" title="' + esc(m.ballotpedia_label) +
        '">Find a challenger &rarr;</a></td>' +
        '<td class="primary">' + primaryCell(m) + "</td>" +
        "</tr>";
    }).join("");
  }

  function renderSummary(list, year) {
    var house = list.filter(function (m) { return m.chamber === "House"; }).length;
    var senate = list.length - house;
    var scope = els.state.value === "all" ? "" :
      " from " + els.state.options[els.state.selectedIndex].text;

    if (!list.length) {
      els.summary.innerHTML =
        '<p class="headline">No sitting members' + esc(scope) +
        " have served continuously since <strong>" + year + "</strong>.</p>" +
        '<p class="sub">Congress does turn over. Try an earlier graduation year.</p>';
      return;
    }

    // Longest-serving in the filtered set (independent of the current sort order).
    var dean = list.reduce(function (a, b) { return b.serving_since < a.serving_since ? b : a; });

    var html =
      '<p class="headline"><strong>' + list.length + "</strong> member" +
      (list.length === 1 ? "" : "s") + " of Congress" + esc(scope) +
      " ha" + (list.length === 1 ? "s" : "ve") +
      " held office continuously since you graduated in <strong>" + year + "</strong>.</p>" +
      '<p class="sub">' + house + " in the House, " + senate + " in the Senate.</p>" +
      '<p><span class="dean">Longest serving: ' + esc(dean.name) +
      ", in office since " + dean.serving_since + " (" + dean.years + " years)</span></p>";

    els.summary.innerHTML = html;
  }

  // --- wire up events ---
  // The year is applied on submit (button click or Enter in the field), so the
  // results don't churn while the user is still typing the year.
  els.form.addEventListener("submit", function (e) {
    e.preventDefault();
    render();
  });
  // The state filter re-renders immediately once a valid year is in place.
  els.state.addEventListener("change", render);

  // --- initial year: URL hash (shareable links) or a sensible default ---
  var DEFAULT_YEAR = 1995;
  var fromHash = parseInt((location.hash || "").replace("#", ""), 10);
  els.year.value = !isNaN(fromHash) ? fromHash : DEFAULT_YEAR;

  render();
})();

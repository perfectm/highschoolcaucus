/* Congressional High School Caucus -- front-end logic.
   Reads window.CONGRESS_DATA (see data/congress-data.js, built by generate_data.py). */

(function () {
  "use strict";

  var DATA = window.CONGRESS_DATA;
  var els = {
    year: document.getElementById("gradYear"),
    chamber: document.getElementById("chamberFilter"),
    state: document.getElementById("stateFilter"),
    sort: document.getElementById("sortBy"),
    summary: document.getElementById("summary"),
    resultsWrap: document.getElementById("resultsWrap"),
    results: document.getElementById("results"),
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

  function seatCell(m) {
    return '<span class="seat">' + esc(m.seat_label) +
      "<small>" + esc(m.seat_long) + "</small></span>";
  }

  function render() {
    var year = parseInt(els.year.value, 10);
    var valid = !isNaN(year) && year >= 1930 && year <= MAX_YEAR;

    if (valid) {
      if (location.hash !== "#" + year) history.replaceState(null, "", "#" + year);
    }

    if (!valid) {
      els.resultsWrap.hidden = true;
      els.results.innerHTML = "";
      els.summary.innerHTML =
        '<p class="prompt">Type the year you finished high school above to see who has represented Americans ever since.</p>';
      return;
    }

    var list = DATA.members.filter(function (m) { return m.serving_since <= year; });

    if (els.chamber.value !== "all") {
      list = list.filter(function (m) { return m.chamber === els.chamber.value; });
    }
    if (els.state.value !== "all") {
      list = list.filter(function (m) { return m.state === els.state.value; });
    }

    var sortBy = els.sort.value;
    list.sort(function (a, b) {
      if (sortBy === "name") return a.last_name.localeCompare(b.last_name);
      if (sortBy === "state") {
        return a.state_name.localeCompare(b.state_name) ||
          a.serving_since - b.serving_since;
      }
      // tenure: longest serving first, then name
      return a.serving_since - b.serving_since || a.last_name.localeCompare(b.last_name);
    });

    renderSummary(list, year);
    renderRows(list);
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
      " &mdash; in office since " + dean.serving_since + " (" + dean.years + " years)</span></p>";

    els.summary.innerHTML = html;
  }

  function renderRows(list) {
    if (!list.length) {
      els.results.innerHTML = "";
      els.resultsWrap.hidden = true;
      return;
    }
    els.resultsWrap.hidden = false;

    var rows = list.map(function (m) {
      return "<tr>" +
        '<td class="member-name">' + nameCell(m) + "</td>" +
        "<td>" + partyCell(m.party) + "</td>" +
        "<td>" + esc(m.chamber) + "</td>" +
        "<td>" + seatCell(m) + "</td>" +
        '<td class="num since">' + m.serving_since + "</td>" +
        '<td class="num">' + m.years + "</td>" +
        '<td><a class="challenge" href="' + esc(m.ballotpedia_url) +
        '" target="_blank" rel="noopener" title="' + esc(m.ballotpedia_label) +
        '">Find a challenger &rarr;</a></td>' +
        "</tr>";
    });
    els.results.innerHTML = rows.join("");
  }

  // --- wire up events ---
  ["input", "change"].forEach(function (evt) {
    els.year.addEventListener(evt, render);
  });
  [els.chamber, els.state, els.sort].forEach(function (el) {
    el.addEventListener("change", render);
  });

  // --- prefill from URL hash (e.g. site.html#1995) for shareable links ---
  var fromHash = parseInt((location.hash || "").replace("#", ""), 10);
  if (!isNaN(fromHash)) els.year.value = fromHash;

  render();
})();

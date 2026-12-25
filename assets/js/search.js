/* Site search (masthead dialog) and the filter box on the Publications page.
   No dependencies. The index is /search.json, built by Jekyll and fetched on first use. */
(function () {
  "use strict";

  var indexUrl = document.currentScript.dataset.index;

  // "UV-C" matches "UVC", "alpha" matches "α", "AlxGa1-x" matches the LaTeX title.
  function normalize(s) {
    s = String(s || "")
      .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/α/g, "alpha").replace(/β/g, "beta")
      .replace(/[^a-z0-9.\s]/g, "");
    // (AlxGa1-x)2O3 is a gallium oxide alloy, so let "Ga2O3" find it too.
    return /ga1x2o3/.test(s) ? s + " ga2o3" : s;
  }

  function terms(q) {
    return normalize(q).split(/\s+/).filter(Boolean);
  }

  function hasAll(haystack, words) {
    return words.every(function (w) { return haystack.indexOf(w) !== -1; });
  }

  /* ---- Filter box on the Publications page ---- */

  var box = document.querySelector(".card-filter");
  if (box) {
    var field = box.querySelector("input");
    var status = box.querySelector(".card-filter__status");
    var cards = Array.prototype.map.call(document.querySelectorAll(".card[data-search]"), function (el) {
      return { el: el, text: normalize(el.dataset.search) };
    });
    var sections = document.querySelectorAll(".card-section");

    var applyFilter = function () {
      var words = terms(field.value);
      var shown = 0;
      cards.forEach(function (c) {
        c.el.hidden = !hasAll(c.text, words);
        if (!c.el.hidden) shown++;
      });
      sections.forEach(function (s) {
        s.hidden = words.length > 0 && !s.querySelector(".card:not([hidden])");
      });
      status.textContent = !words.length ? "" :
        shown ? shown + " of " + cards.length + " papers" :
        "No papers match. Try fewer words, or an author's surname.";
    };

    box.hidden = false;
    field.addEventListener("input", applyFilter);
    applyFilter(); // the browser may restore typed text on Back
  }

  /* ---- Site search dialog ---- */

  var dialog = document.getElementById("site-search");
  var toggle = document.querySelector("#search-toggle a");
  if (!dialog || !toggle || !dialog.showModal) return;

  var input = document.getElementById("site-search-input");
  var note = document.getElementById("site-search-status");
  var list = document.getElementById("site-search-results");
  var loading = null;

  function load() {
    if (!loading) {
      loading = fetch(indexUrl).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      }).then(function (items) {
        return items.filter(Boolean).map(function (it) {
          it.nTitle = normalize(it.title);
          it.nAll = normalize([it.title, it.meta, it.text, it.type].join(" "));
          return it;
        });
      });
      loading.catch(function () { loading = null; });
    }
    return loading;
  }

  function span(cls, text) {
    var el = document.createElement("span");
    el.className = cls;
    el.textContent = text;
    return el;
  }

  // Titles use LaTeX subscripts such as $_{1-x}$; show them as <sub>.
  function titleNode(title) {
    var el = span("site-search__title", "");
    title.split("$").forEach(function (part, i) {
      var sub = i % 2 && part.match(/^_\{?([^}]*)\}?$/);
      if (sub) {
        el.appendChild(document.createElement("sub")).textContent = sub[1];
      } else {
        el.appendChild(document.createTextNode(part));
      }
    });
    return el;
  }

  // About 150 characters around the first matching word, with that word marked.
  function snippetNode(text, query) {
    var el = span("site-search__text", "");
    var lower = text.toLowerCase();
    var at = -1, len = 0;
    query.toLowerCase().split(/\s+/).filter(Boolean).some(function (w) {
      at = lower.indexOf(w);
      len = w.length;
      return at !== -1;
    });
    var start = at > 60 ? text.lastIndexOf(" ", at - 50) + 1 : 0;
    var end = Math.min(text.length, Math.max(start + 150, at + len));
    if (at === -1) {
      el.textContent = text.slice(0, end);
    } else {
      el.appendChild(document.createTextNode((start ? "…" : "") + text.slice(start, at)));
      el.appendChild(document.createElement("mark")).textContent = text.slice(at, at + len);
      el.appendChild(document.createTextNode(text.slice(at + len, end)));
    }
    if (end < text.length) el.appendChild(document.createTextNode("…"));
    return el;
  }

  function render() {
    var query = input.value;
    var words = terms(query);
    if (!words.length) {
      list.textContent = "";
      note.textContent = "Type a topic, material, co-author or venue.";
      return;
    }
    load().then(function (items) {
      if (query !== input.value) return; // a newer keystroke is being handled
      var hits = items.filter(function (it) { return hasAll(it.nAll, words); });
      var inTitle = function (it) { return hasAll(it.nTitle, words) ? 0 : 1; };
      hits.sort(function (a, b) { return inTitle(a) - inTitle(b); });
      list.textContent = "";
      hits.forEach(function (it) {
        var a = document.createElement("a");
        a.href = it.url;
        a.appendChild(titleNode(it.title));
        a.appendChild(span("site-search__meta", it.type + (it.meta && it.meta !== it.title ? ", " + it.meta : "")));
        a.appendChild(snippetNode(it.text, query));
        list.appendChild(document.createElement("li")).appendChild(a);
      });
      note.textContent = hits.length ? hits.length + (hits.length === 1 ? " result" : " results") :
        "Nothing found. Try fewer or shorter words.";
    }).catch(function () {
      list.textContent = "";
      note.textContent = "The search index didn't load. Check your connection and type again.";
    });
  }

  function open() {
    if (dialog.open) return;
    dialog.showModal();
    input.select();
    render();
  }

  toggle.addEventListener("click", function (e) { e.preventDefault(); open(); });
  toggle.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
  });
  document.addEventListener("keydown", function (e) {
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
    if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); open(); }
  });
  input.addEventListener("input", render);
  document.getElementById("site-search-close").addEventListener("click", function () { dialog.close(); });
  dialog.addEventListener("click", function (e) {
    // A click on the backdrop targets the dialog itself; a result link closes it too.
    if (e.target === dialog || e.target.closest("li a")) dialog.close();
  });
  // Up/Down move through the results.
  dialog.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    var stops = [input].concat(Array.prototype.slice.call(list.querySelectorAll("a")));
    var next = stops.indexOf(document.activeElement) + (e.key === "ArrowDown" ? 1 : -1);
    if (stops[next]) { e.preventDefault(); stops[next].focus(); }
  });
})();

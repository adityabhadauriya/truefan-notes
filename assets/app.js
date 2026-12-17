/* The whole script for this site: scroll reveals, the progress bar, and
   diagram lighting. No library, no fetch, no dependency. Everything it hides,
   it hides itself - with scripts off the page is complete and static, which is
   the point. */
(function () {
  var root = document.documentElement;
  root.className += " js";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasIO = "IntersectionObserver" in window;

  /* Reading progress: a 3px bar, updated on scroll, nothing else. */
  var bar = document.getElementById("progress");
  if (bar) {
    var tick = function () {
      var h = root, max = h.scrollHeight - h.clientHeight;
      var y = window.pageYOffset || h.scrollTop || 0;
      bar.style.width = (max > 0 ? (y / max) * 100 : 0).toFixed(1) + "%";
    };
    window.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", tick);
    tick();
  }

  /* Reveal the top-level blocks as they come up. Only top-level children, so a
     card inside a grid is never hidden twice. */
  if (hasIO && !reduce) {
    var blocks = [].slice.call(document.querySelectorAll("main > *")).filter(function (el) {
      return !/^(H1|SCRIPT|FIGURE)$/.test(el.tagName) && !el.classList.contains("lede") && !el.classList.contains("toc");
    });
    var seen = false;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { seen = true; e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.04 });
    blocks.forEach(function (el) { el.classList.add("reveal"); io.observe(el); });
    /* Safety net. If the observer never fires - a headless render, an embedded
       webview, anything odd - the page must still read. If nothing has revealed
       after 2.5s, assume the observer is dead and show everything. */
    window.setTimeout(function () {
      if (seen) return;
      blocks.forEach(function (el) { el.classList.add("in"); });
    }, 2500);
  }

  /* Light diagram nodes in reading order when the diagram comes into view. */
  [].forEach.call(document.querySelectorAll("figure.diagram"), function (fig) {
    var nodes = [].slice.call(fig.querySelectorAll(".dg-node"));
    var lit = false;
    var light = function (stagger) {
      if (lit) return;
      lit = true;
      var svg = fig.querySelector("svg");
      if (svg) svg.classList.add("is-lit");          // starts the topic animations
      nodes.forEach(function (n, i) {
        window.setTimeout(function () { n.classList.add("is-lit"); }, stagger ? i * 120 : 0);
      });
    };
    if (!hasIO || reduce) { light(false); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { light(true); io.disconnect(); }
      });
    }, { threshold: 0.12 });
    io.observe(fig);
    window.setTimeout(function () { light(false); }, 2500);
  });


  /* The architecture figure: count the ledger up while the token walks. CSS
     does the movement; this only changes a number, and if it fails the figure
     still reads. */
  var ledger = document.getElementById("arch-ledger");
  if (ledger && !reduce) {
    var totalCost = 628.75;
    var started = Date.now();
    window.setInterval(function () {
      var phase = ((Date.now() - started) % 7200) / 7200;
      var shown = phase < 0.08 ? 0 : totalCost * Math.min(1, (phase - 0.08) / 0.7);
      ledger.textContent = "ledger so far: INR " + shown.toFixed(2);
    }, 160);
  }

  /* Decision rows arrive in order, once, as they are read. */
  var rows = [].slice.call(document.querySelectorAll(".decisions tr"));
  if (rows.length && hasIO && !reduce) {
    var seenRows = false;
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        seenRows = true;
        var row = e.target;
        var i = rows.indexOf(row);
        window.setTimeout(function () { row.classList.add("in"); }, Math.min(i, 12) * 70);
        rio.unobserve(row);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });
    rows.forEach(function (r) { rio.observe(r); });
    window.setTimeout(function () {
      if (!seenRows) rows.forEach(function (r) { r.classList.add("in"); });
    }, 2500);
  }

  /* No typing effect on the 60-second cards. It was tried, it did not read
     well, and a card you have to wait for is a card you skip. */

  /* The course shell: a drawer on a phone, and lessons marked done.
     Both are enhancements. With scripts off the sidebar is simply a list at
     the top of the page and nothing is hidden. */
  var toggle = document.querySelector(".navtoggle");
  if (toggle) {
    toggle.hidden = false;
    toggle.addEventListener("click", function () {
      var open = root.classList.toggle("navopen");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  var KEY = "coc-done";
  var store = null;
  try { store = window.localStorage; } catch (e) { store = null; }
  var read = function () {
    if (!store) return [];
    try { return JSON.parse(store.getItem(KEY) || "[]") || []; } catch (e) { return []; }
  };
  var write = function (ids) {
    if (!store) return;
    try { store.setItem(KEY, JSON.stringify(ids)); } catch (e) { /* full or blocked */ }
  };

  var total = document.querySelectorAll(".sidebar a[data-lesson]").length;
  var pct = document.getElementById("coursepct");
  var paint = function (ids) {
    document.querySelectorAll(".sidebar a[data-lesson]").forEach(function (a) {
      var done = ids.indexOf(a.getAttribute("data-lesson")) >= 0;
      a.classList.toggle("is-done", done);
    });
    var n = document.querySelectorAll(".sidebar a.is-done").length;
    var p = total ? Math.round((n / total) * 100) : 0;
    if (pct) {
      pct.innerHTML = p + "%";
      pct.title = n + " of " + total + " lessons marked done";
    }
  };
  var ids = read();
  paint(ids);

  var mark = document.querySelector(".markdone");
  if (mark) {
    mark.hidden = false;
    var id = mark.getAttribute("data-lesson");
    var sync = function () {
      var on = ids.indexOf(id) >= 0;
      mark.setAttribute("aria-pressed", on ? "true" : "false");
      mark.textContent = on ? "Done - click to undo" : "Mark this lesson done";
    };
    sync();
    mark.addEventListener("click", function () {
      var at = ids.indexOf(id);
      if (at >= 0) ids.splice(at, 1); else ids.push(id);
      write(ids); sync(); paint(ids);
    });
  }
})();

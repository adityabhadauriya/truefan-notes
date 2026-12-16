/* The whole script for this site: reveals, the progress bar, diagram lighting,
   and the typing effect on the 60-second answers. No library, no fetch, no
   dependency. Everything it hides, it hides itself - with scripts off the page
   is complete and static, which is the point. */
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

  /* Type out the 60-second answers once each, when they are read. Height is
     reserved first so the page does not jump while the words arrive, and a
     hard timer writes the whole sentence in if the loop ever stalls - a blank
     card would be a much worse failure than a missing effect. */
  [].forEach.call(document.querySelectorAll(".sixty p:not(.eyebrow), main .card > h3 + p"), function (el) {
    var full = el.textContent.trim();
    if (reduce || !hasIO || document.hidden || full.length < 40) return;
    var done = false;
    var finish = function () {
      if (done) return;
      done = true;
      el.textContent = full;
      el.classList.remove("typing");
      el.style.minHeight = "";
    };
    var run = function () {
      if (done) return;
      el.style.minHeight = Math.ceil(el.getBoundingClientRect().height) + "px";
      el.textContent = "";
      el.classList.add("typing");
      var t0 = null, dur = Math.min(3000, Math.max(900, full.length * 9));
      var step = function () {
        if (done) return;
        var now = (window.performance && performance.now) ? performance.now() : Date.now();
        if (t0 === null) t0 = now;
        var p = Math.min(1, (now - t0) / dur);
        if (p >= 1) { finish(); return; }
        var n = Math.floor(p * full.length);
        if (n > 0) {
          var space = full.lastIndexOf(" ", n);
          if (space > 0) n = space;
        }
        el.textContent = full.slice(0, n);
        window.setTimeout(step, 16);
      };
      window.setTimeout(step, 16);
      window.setTimeout(finish, dur + 400);
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { run(); io.disconnect(); } });
    }, { threshold: 0.25 });
    io.observe(el);
  });
})();

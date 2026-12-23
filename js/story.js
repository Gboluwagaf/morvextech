/* Morvex Tech: scroll story. Signal line, text/talk wave, cost panel, pinned how-it-works,
   dashboard landing, industries. Everything is readable without this file. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGsap = !!window.gsap;
  /* run fn once, when el is within `margin` of the viewport (or at once without IntersectionObserver) */
  function near(el, margin, fn) {
    if (!el) return; if (!("IntersectionObserver" in window)) { fn(); return; }
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: margin });
    io.observe(el);
  }

  /* ---------- 0. the amber signal line down the left edge ---------- */
  (function rail() {
    var r = document.createElement("div");
    r.className = "rail"; r.setAttribute("aria-hidden", "true"); r.innerHTML = "<i></i><b></b>";
    document.body.appendChild(r);
    var queued = false, lastP = "";
    function upd() {
      queued = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var pv = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)).toFixed(3) : "0"; if (pv !== lastP) { lastP = pv; r.style.setProperty("--p", pv); }
    }
    function q() { if (!queued) { queued = true; requestAnimationFrame(upd); } }
    window.addEventListener("scroll", q, { passive: true }); window.addEventListener("resize", q); upd();
  })();

  /* ---------- header and signal line: one change, at the sunrise band ---------- */
  (function theme() {
    var hdr = $("header"), rail = $(".rail"), edge = $("#themeEdge"), queued = false, light = null;
    function upd() {
      queued = false; if (!edge) return;
      var mid = (hdr ? hdr.offsetHeight : 64) / 2, e = edge.getBoundingClientRect().top;
      // a small dead zone either side of the line, so scrolling back and forth across it cannot flicker
      var want = light === null ? e <= mid : light ? e <= mid + 10 : e <= mid - 10;
      if (want === light) return; light = want;
      if (hdr) hdr.classList.toggle("on-light", light); if (rail) rail.classList.toggle("on-light", light);
      var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", light ? "#F4EFE4" : "#0a0a09");
    }
    function q() { if (!queued) { queued = true; requestAnimationFrame(upd); } }
    window.addEventListener("scroll", q, { passive: true }); window.addEventListener("resize", q); window.addEventListener("load", q);
    upd();
  })();

  /* ---------- 1. the wave between the two numbers: always moving, answers a hover or a tap ---------- */
  (function wave() {
    var cv = $("#duoWave"); if (!cv) return;
    near(cv, "400px 0px", start);
    function start() {
    var ctx = cv.getContext("2d"), W = 1, H = 1, dpr = 1, vis = false, raf = 0, last = 0, t = 2.3, boost = 0, want = 0, pulses = [], holdUntil = 0, emitAt = 0;
    var held = 0.5, hovering = false;
    var btns = $$(".live-call-btn");
    function fit() { var r = cv.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2); W = Math.max(1, r.width); H = Math.max(1, r.height); cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function field(x, tt) {
      return Math.sin(x * 23 + tt * 1.7) * 0.5 + Math.sin(x * 61 - tt * 2.6 + 1.3) * 0.32 + Math.sin(x * 149 + tt * 3.9) * 0.18;
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var mid = H / 2, base = H * (0.2 + 0.2 * boost), n = Math.ceil(W / 3), i, k, x, u, y, env, v, pu, dd, ys = new Array(n + 1);
      for (i = 0; i <= n; i++) {
        u = i / n; env = 0.55 + 0.45 * Math.sin(u * 7 + t * 0.6);
        v = field(u, t) * base * env * (0.55 + 0.45 * Math.sin(Math.PI * u));
        for (k = 0; k < pulses.length; k++) { pu = pulses[k]; dd = Math.abs(u - pu.x) * (W / 900) - pu.age * 0.62; v += Math.cos(dd * 38) * Math.exp(-dd * dd * 90) * H * 0.34 * pu.a; }
        ys[i] = v;
      }
      // spectrum bars: the same wave seen as sound
      ctx.lineWidth = 1; ctx.strokeStyle = "rgba(236,230,216,.30)"; ctx.beginPath();
      for (i = 0; i <= n; i += 2) { x = (i / n) * W; ctx.moveTo(x + 0.5, mid - Math.abs(ys[i]) - 1); ctx.lineTo(x + 0.5, mid + Math.abs(ys[i]) + 1); }
      ctx.stroke();
      // tick marks along the base line
      ctx.strokeStyle = "rgba(236,230,216,.22)"; ctx.beginPath();
      for (x = 0; x <= W; x += 12) { ctx.moveTo(x + 0.5, mid + (x % 60 ? 4 : 9)); ctx.lineTo(x + 0.5, mid - (x % 60 ? 4 : 9)); }
      ctx.stroke();
      // the signal: a fainter offset trace and the main amber trace
      ctx.lineJoin = "round";
      [[0.55, "rgba(255,176,46,.28)", 1, 1], [1, "#ffb02e", 1.6, -1]].forEach(function (L) {
        ctx.strokeStyle = L[1]; ctx.lineWidth = L[2]; ctx.beginPath();
        for (i = 0; i <= n; i++) { x = (i / n) * W; y = mid + ys[i] * L[0] * L[3] + (L[0] < 1 ? Math.sin(i * 0.31 + t * 2.2) * 2.5 : 0); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.stroke();
      });
      ctx.fillStyle = "#ffb02e";
      pulses.forEach(function (p) { var x2 = p.x * W, s = 5 + 3 * p.a; ctx.globalAlpha = Math.min(1, p.a * 1.4); ctx.beginPath(); ctx.moveTo(x2, mid - s); ctx.lineTo(x2 + s, mid); ctx.lineTo(x2, mid + s); ctx.lineTo(x2 - s, mid); ctx.closePath(); ctx.fill(); });
      ctx.globalAlpha = 1;
    }
    function emit(x) { pulses.push({ x: x, age: 0, a: 1 }); if (pulses.length > 7) pulses.shift(); }
    function step(dt, now) {
      t += dt; boost += (want - boost) * Math.min(1, dt * 5);
      if (want && now > emitAt) { emit(held); emitAt = now + 520; }
      if (want && now > holdUntil && !hovering) want = 0;
      for (var k = pulses.length - 1; k >= 0; k--) { pulses[k].age += dt; pulses[k].a = Math.max(0, 1 - pulses[k].age / 1.7); if (pulses[k].age > 1.7) pulses.splice(k, 1); }
    }
    function origin(el) { var a = el.getBoundingClientRect(), b = cv.getBoundingClientRect(); return Math.min(0.97, Math.max(0.03, (a.left + a.width / 2 - b.left) / b.width)); }
    function touch(el, hold) {
      held = origin(el); want = 1; holdUntil = performance.now() + hold; emit(held); emitAt = performance.now() + 520;
      if (reduce) { boost = 1; pulses[pulses.length - 1].age = 0.3; draw(); setTimeout(function () { want = 0; boost = 0; pulses = []; draw(); }, 1200); }
      else if (!vis) draw();
    }
    btns.forEach(function (b) {
      b.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { hovering = true; touch(b, 0); } });
      b.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { hovering = false; holdUntil = performance.now() + 500; } });
      b.addEventListener("focus", function () { hovering = true; touch(b, 0); });
      b.addEventListener("blur", function () { hovering = false; holdUntil = performance.now() + 500; });
      b.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") touch(b, 1600); });
    });
    function loop(now) { raf = 0; if (!vis) return; var dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt, now); draw(); raf = requestAnimationFrame(loop); }
    fit(); draw();
    window.addEventListener("resize", function () { fit(); draw(); });
    if (reduce) return;
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, { threshold: 0 }).observe(cv);
    }
  })();

  /* ---------- 2. cost panel: one red signal per missed call, drifting away ---------- */
  (function drift() {
    var cv = $("#drift"), inp = $("#missed"); if (!cv || !inp) return;
    near(cv, "400px 0px", start);
    function start() {
    var ctx = cv.getContext("2d"), W = 1, H = 1, dpr = 1, sig = [], vis = false, raf = 0, last = 0;
    function mk(i, fresh) {
      return { x: Math.random(), y: fresh ? Math.random() : 1.05, s: 0.012 + Math.random() * 0.03, v: 0.018 + Math.random() * 0.04, d: 0.0016 + Math.random() * 0.01, k: 2.5 + Math.random() * 4.5 };
    }
    function fit() {
      var r = cv.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, r.width); H = Math.max(1, r.height); cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function sync() { var n = Math.round(+inp.value * 0.9); while (sig.length < n) sig.push(mk(sig.length, true)); sig.length = n; }
    function draw(dt) {
      ctx.clearRect(0, 0, W, H);
      sig.forEach(function (p) {
        p.y -= p.v * dt; p.x += p.d * dt;
        if (p.y < -0.05 || p.x > 1.05) { p.y = 1.05; p.x = Math.random(); }
        var a = Math.min(1, p.y * 3, (1 - p.y) * 5) * 0.8, x = p.x * W, y = p.y * H, k = p.k;
        ctx.globalAlpha = Math.max(0, a); ctx.fillStyle = "#ff4d3a";
        ctx.beginPath(); ctx.moveTo(x, y - k); ctx.lineTo(x + k, y); ctx.lineTo(x, y + k); ctx.lineTo(x - k, y); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = Math.max(0, a * 0.35); ctx.fillRect(x - 0.5, y + k, 1, k * 3.2);   // short trail behind it
      });
      ctx.globalAlpha = 1;
    }
    function loop(t) { raf = 0; if (!vis) return; var dt = Math.min(0.1, (t - last) / 1000); last = t; draw(dt); raf = requestAnimationFrame(loop); }
    fit(); sync(); inp.addEventListener("input", sync);
    if (reduce) { draw(0); window.addEventListener("resize", function () { fit(); draw(0); }); return; }
    window.addEventListener("resize", fit);
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }, { threshold: 0 }).observe(cv);
    }
  })();

  /* ---------- 3. how it works: three steps in normal scrolling. Each plays one short entrance when it first appears;
     nothing depends on scroll position, and nothing here holds or moves the page. ---------- */
  (function how() {
    var steps = $$("#system .how-step"); if (!steps.length || reduce || !("IntersectionObserver" in window)) return;
    document.documentElement.classList.add("reveal-ready");
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
    steps.forEach(function (st) { io.observe(st); });
  })();

  /* ---------- 4. dashboard: the new lead lands, then travels New Lead → Contacted → Booked ---------- */
  (function board() {
    var card = $("#landCard"), wrap = $(".pipeline-wrap"), pipe = $(".pipeline"); if (!card || !wrap || !pipe) return;
    var cols = $$(".pipe-col", pipe);
    function money(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
    function num(el) { return parseInt(el.textContent.replace(/[^0-9]/g, ""), 10) || 0; }
    function refresh() {
      cols.forEach(function (col) {
        var cs = $$(".job-card", col), sum = 0; cs.forEach(function (c) { sum += num($(".val", c)); });
        $("h3 em", col).textContent = cs.length; $(".total", col).textContent = money(sum) + " in this stage";
      });
    }
    function setCard(sub, tag) { var sp = $$("span", card); sp[0].textContent = sub; $(".tag", card).textContent = tag; }
    if (reduce || !hasGsap) return;
    var g = window.gsap, started = false;
    /* The two places the card moves to, in order: [column, sub-line, tag]. */
    var HOPS = [[1, "Roofing · Customer replied, details collected", "In conversation"], [2, "Roofing · Inspection booked, reminders on", "Booked"]];
    var PLACES = [[0, $$("span", card)[0].textContent, $(".tag", card).textContent]].concat(HOPS);   // where it starts, then the hops
    /* Reserve the tallest the board will ever be at this width, so nothing below moves later: with two columns across, a
       taller card in either row makes the board taller. Measured on a hidden copy of the board, with the card put in each
       place, so it is safe to run again at any time (the real card may be half way through a move). */
    function reserve() {
      var copy = pipe.cloneNode(true), moved = $("#landCard", copy), tallest = 0;
      moved.removeAttribute("id"); copy.removeAttribute("tabindex"); copy.setAttribute("aria-hidden", "true");
      copy.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;width:" + pipe.getBoundingClientRect().width + "px";
      pipe.parentNode.insertBefore(copy, pipe.nextSibling);
      var cc = $$(".pipe-col", copy);
      PLACES.forEach(function (p) {
        cc[p[0]].insertBefore(moved, $(".total", cc[p[0]]).nextSibling);
        $$("span", moved)[0].textContent = p[1]; $(".tag", moved).textContent = p[2];
        tallest = Math.max(tallest, copy.offsetHeight);
      });
      copy.remove();
      pipe.style.minHeight = Math.ceil(tallest) + "px";
    }
    reserve();
    var rt; function reserveSoon() { clearTimeout(rt); rt = setTimeout(reserve, 200); }
    window.addEventListener("resize", reserveSoon);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserveSoon);
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", reserveSoon);   // the web fonts can arrive after "ready"
    if (card.getBoundingClientRect().top > window.innerHeight) card.style.opacity = 0;
    function flip(change, dur) {
      var all = $$(".job-card", pipe), before = all.map(function (c) { return c.getBoundingClientRect(); });
      change();
      all.forEach(function (c, i) {
        var a = before[i], b = c.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top; if (!dx && !dy) return;
        g.fromTo(c, { x: dx, y: dy }, { x: 0, y: 0, duration: dur, ease: "power3.inOut", clearProps: "transform" });
      });
    }
    function hop(to, sub, tag, done) {
      var dest = cols[to], sidewaysScroll = pipe.scrollWidth > pipe.clientWidth + 4;
      card.classList.add("moving");
      flip(function () { dest.insertBefore(card, $(".total", dest).nextSibling); setCard(sub, tag); card.classList.toggle("is-booked", to === 2); }, 0.95);
      if (sidewaysScroll) g.to(pipe, { scrollLeft: Math.max(0, dest.offsetLeft - 16), duration: 0.95, ease: "power3.inOut" });
      g.delayedCall(0.5, refresh);
      g.delayedCall(1.0, function () { card.classList.remove("moving"); dest.classList.add("flash"); g.delayedCall(0.9, function () { dest.classList.remove("flash"); }); if (done) done(); });
    }
    near(wrap, "0px 0px -38% 0px", function () {
      if (started) return; started = true;
      var wr = wrap.getBoundingClientRect(), cr = card.getBoundingClientRect(), hidden = card.style.opacity === "0";
      function run() { g.delayedCall(0.9, function () { hop(HOPS[0][0], HOPS[0][1], HOPS[0][2], function () { g.delayedCall(0.8, function () { hop(HOPS[1][0], HOPS[1][1], HOPS[1][2]); }); }); }); }
      if (!hidden) { run(); return; }
      var dot = document.createElement("i");
      dot.setAttribute("aria-hidden", "true");
      dot.style.cssText = "position:absolute;z-index:3;width:12px;height:12px;background:#ffb02e;transform:rotate(45deg);left:" + (cr.left - wr.left + 6) + "px;top:-60px;pointer-events:none";
      wrap.style.position = "relative"; wrap.appendChild(dot);
      g.to(dot, { top: cr.top - wr.top + 8, duration: 0.6, ease: "power3.in", onComplete: function () { dot.remove(); card.style.opacity = ""; card.classList.add("is-landing", "land-pulse"); run(); } });
    });
  })();

  /* ---------- 5. industries: huge type that swaps the picture and the sample text ---------- */
  (function industries() {
    var list = $("#indList"), art = $("#indArt"), msg = $("#indMsg"), SC = window.MORVEX_SCENES; if (!list || !art) return;
    var I = [
      ["Contractors", "contractors", "Sorry we missed your call. Is this a repair or an estimate, and what part of town are you in?", "A house frame under a work light, a claw hammer in the foreground"],
      ["Restaurants", "restaurants", "Sorry we missed your call! Are you looking to reserve a table or place a catering order?", "A restaurant at night, lit dining room behind glass, an OPEN sign"],
      ["Salons & Spas", "salons-spas", "Sorry we missed you. Want to book a cut, color or treatment? Here are our open times.", "A salon mirror ringed with bulbs and an empty chair"],
      ["Law Firms", "law-firms", "Thanks for calling, and sorry we missed you. What kind of matter is this, and when is a good time for a call back?", "A columned office building with lit windows"],
      ["Moving Companies", "movers", "Sorry we missed your call. Where are you moving from and to, and what date are you thinking?", "A moving truck with its back open, lit from inside, boxes on the curb"],
      ["Veterinary Clinics", "veterinary", "Sorry we missed your call. Is your pet having an emergency, or would you like to book a visit?", "A clinic window with a dog and a cat, a paw sign on the wall"],
      ["Real Estate Teams", "real-estate", "Sorry we missed your call. Are you looking to buy, sell, or tour a listing?", "A house at dusk with lit windows and a for-sale sign in the yard"],
      ["Event Venues", "event-venues", "Sorry we missed your call. What date and guest count are you planning for?", "A hall under strings of lights, round tables, an arch"],
      ["Tour & Activity Operators", "tours", "Sorry we missed your call. Which tour are you interested in, how many people, and on what date?", "Mountain ridgelines, a tent and a campfire on the trail"],
      ["Rental Companies", "rentals", "Sorry we missed your call. What would you like to rent, and for which dates?", "A rental lot under one light and a key on its ring"]
    ];
    var photos = window.MORVEX_PHOTOS || {}, lis = [], boxes = [], cur = -1, built = {};
    if (SC && !document.getElementById("sk")) document.body.insertAdjacentHTML("beforeend", SC.defs());
    I.forEach(function (it, i) {
      var li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.innerHTML = it[0].replace("&", "&amp;") + "<span>" + (i < 9 ? "0" : "") + (i + 1) + "</span>";
      b.addEventListener("click", function () { setOn(i); }); b.addEventListener("focus", function () { setOn(i); });
      li.appendChild(b); list.appendChild(li); lis.push(li);
      var bx = document.createElement("div"); bx.className = "ind-scene"; art.appendChild(bx); boxes.push(bx);
    });
    var armed = false;
    function build(i) {
      if (built[i]) return; built[i] = true; var base = photos[I[i][1]];
      if (base) {      // a real photo, when one exists: same box, same grain and amber cast from CSS
        boxes[i].innerHTML = '<picture><source type="image/avif" srcset="' + base + '-800.avif 800w, ' + base + '-1200.avif 1200w, ' + base + '-1600.avif 1600w" sizes="(max-width:900px) 100vw, 40vw"><source type="image/webp" srcset="' + base + '-800.webp 800w, ' + base + '-1200.webp 1200w, ' + base + '-1600.webp 1600w" sizes="(max-width:900px) 100vw, 40vw"><img src="' + base + '-1200.webp" alt="" width="1600" height="1000" loading="lazy" decoding="async"></picture>';
        return;
      }
      boxes[i].innerHTML = '<svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="640" height="400" fill="url(#sk)"/>' + SC.stars(i) + SC.draw(i) +
        '<g><path d="M586 38l8 8-8 8-8-8z" fill="#ff4d3a"/><path d="M586 58q-4 26-20 46" stroke="#ff4d3a" stroke-width="1.2" stroke-dasharray="2 5" fill="none"/></g></svg>';
    }
    function setOn(i) {
      if (i === cur) return; cur = i; if (armed) build(i);
      lis.forEach(function (l, k) { l.classList.toggle("on", k === i); $("button", l).setAttribute("aria-current", k === i ? "true" : "false"); });
      boxes.forEach(function (s, k) { s.classList.toggle("on", k === i); });
      art.setAttribute("role", "img"); art.setAttribute("aria-label", "Illustration for " + I[i][0] + ": " + I[i][3]);
      msg.textContent = I[i][2];
    }
    setOn(0);
    // keep the example-message box as tall as the longest sample, so swapping industries never changes the page height
    function reserveMsg() {
      msg.style.minHeight = ""; var keep = msg.textContent, tallest = 0;
      I.forEach(function (it) { msg.textContent = it[2]; tallest = Math.max(tallest, msg.getBoundingClientRect().height); });
      msg.textContent = keep; msg.style.minHeight = Math.ceil(tallest) + "px";
    }
    reserveMsg(); window.addEventListener("resize", reserveMsg);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserveMsg);
    var queued = false, vis = false;
    function pick() {
      queued = false; if (!vis) return;
      var mobile = window.matchMedia("(max-width:900px)").matches, target;
      if (mobile) target = $("#indPanel").getBoundingClientRect().bottom + 70; else target = window.innerHeight * 0.5;
      var best = 0, bd = 1e9; lis.forEach(function (l, k) { var r = l.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - target); if (d < bd) { bd = d; best = k; } });
      setOn(best);
    }
    function q() { if (!queued) { queued = true; requestAnimationFrame(pick); } }
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) q(); }, { threshold: 0 }).observe(list);
    window.addEventListener("scroll", q, { passive: true });
    // neighbours drawn while idle so a swap never waits on the drawing
    var idle = window.requestIdleCallback || function (f) { setTimeout(f, 600); };
    near(list, "600px 0px", function () { armed = true; build(cur); idle(function () { I.forEach(function (_, i) { build(i); }); }); });
  })();

  /* ---------- 6. phones: the demo steps start folded ---------- */
  (function fold() {
    var mq = window.matchMedia("(max-width:700px)"), ds = $$(".fold");
    function apply() { ds.forEach(function (d) { d.open = !mq.matches; }); }
    apply(); if (mq.addEventListener) mq.addEventListener("change", apply);
  })();
})();

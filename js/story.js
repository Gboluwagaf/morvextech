/* Morvex Tech: scroll story. Signal line, text/talk wave, cost panel, pinned how-it-works,
   dashboard landing, industries. Everything is readable without this file. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (hasGsap) window.gsap.registerPlugin(window.ScrollTrigger);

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

  /* ---------- header and signal line follow the background under them ---------- */
  (function theme() {
    var hdr = $("header"), rail = $(".rail"), queued = false, lastLight = null;
    function under() {
      var els = document.elementsFromPoint(Math.round(window.innerWidth / 2), Math.round((hdr ? hdr.offsetHeight : 64) / 2)), i, t, th;
      for (i = 0; i < els.length; i++) {
        if (hdr && hdr.contains(els[i])) continue;
        t = els[i].closest("[data-theme]"); if (!t) continue; th = t.getAttribute("data-theme");
        return th === "how" ? (t.classList.contains("day") ? "light" : "dark") : th;
      }
      return "dark";
    }
    function upd() {
      queued = false; var l = under() === "light"; if (l === lastLight) return; lastLight = l;
      if (hdr) hdr.classList.toggle("on-light", l); if (rail) rail.classList.toggle("on-light", l);
      var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", l ? "#F4EFE4" : "#0a0a09");
    }
    function q() { if (!queued) { queued = true; requestAnimationFrame(upd); } }
    window.addEventListener("scroll", q, { passive: true }); window.addEventListener("resize", q); window.addEventListener("load", q);
    window.__theme = upd; upd();
  })();

  /* ---------- 1. the wave between the two numbers: always moving, answers a hover or a tap ---------- */
  (function wave() {
    var cv = $("#duoWave"); if (!cv) return;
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
  })();

  /* ---------- 2. cost panel: one red signal per missed call, drifting away ---------- */
  (function drift() {
    var cv = $("#drift"), inp = $("#missed"); if (!cv || !inp) return;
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
  })();

  /* ---------- 3. how it works: one pinned scene. A single call travels through the ground station. ---------- */
  (function how() {
    var sec = $("#system"); if (!sec || !hasGsap || reduce) return;
    var steps = $$(".how-step", sec), pin = $(".how-pin", sec), cv = $("#howScene"), stage = $(".how-stage", sec), fillEl = $(".ht-fill", sec), headEl = $(".ht-head", sec), trackW = 0, lastHp = "";
    var scene = null, st = null, cur = -1, MIN_BAND = 200, wide = window.matchMedia("(min-width:901px)");

    function makeScene() {
      var lastBg = "", lastPlate = "", LAB = window.__howLabels = [], ctx = cv.getContext("2d"), W = 1, H = 1, y0 = 0, dpr = 1, P = 0, Pt = 0, t = 0, vis = false, raf = 0, last = 0, stars = [];
      var RED = "#ff4d3a", AM = "#ffb02e", GR = "#39d98a", BN = "#ece6d8", INK = "#14120d", PAPER = "#F4EFE4";
      var RED_D = "#a82417", GR_D = "#0b6b3d";
      function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
      function ease(u) { return u * u * (3 - 2 * u); }
      function seg(p, a, b) { return ease(clamp((p - a) / (b - a), 0, 1)); }
      function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
      function mix(a, b, u) { a = hex(a); b = hex(b); return "#" + [0, 1, 2].map(function (i) { return ("0" + Math.round(a[i] + (b[i] - a[i]) * u).toString(16)).slice(-2); }).join(""); }
      /* sky: night (0 to .30), first light (.30 to .50), amber sunrise at .50, off-white by .62 and from then on */
      function sky(p) {
        var u1 = seg(p, 0.30, 0.46), u2 = seg(p, 0.46, 0.60);
        var top = u2 > 0 ? mix("#3a240a", PAPER, u2) : mix("#0a0a09", "#3a240a", u1);
        var hor = u2 > 0 ? mix("#ffb02e", PAPER, u2) : mix("#16100a", "#ffb02e", u1);
        return [top, hor];
      }
      function fit() {
        dpr = Math.min(window.devicePixelRatio || 1, 1.25); W = pin.offsetWidth; H = pin.offsetHeight;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        y0 = Math.max(stage.offsetTop + stage.offsetHeight + 10, H * 0.55);
        var q = 7, i; stars = []; for (i = 0; i < 70; i++) { q = (q * 9301 + 49297) % 233280; var a = q / 233280; q = (q * 9301 + 49297) % 233280; var b = q / 233280; stars.push([a * W, b * H * 0.9, 0.12 + (i % 5) * 0.06]); }
      }
      function geo() {
        var sx = W * 0.5, R = W * 1.9, ly = H - 58;
        return { sx: sx, R: R, ly: ly, limb: function (x) { var d = x - sx; return ly + (R - Math.sqrt(Math.max(0, R * R - d * d))); } };
      }
      function bez(g, u) {
        var p0 = [W * 0.94, y0 - 14], p1 = [W * 0.8, y0 - 80], p2 = [g.sx + 70, y0 + 10], p3 = [g.sx, g.ly - 40], v = 1 - u;
        return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]];
      }
      function dia(x, y, s, col, a, edge) { ctx.globalAlpha = a == null ? 1 : a; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.closePath(); ctx.fill(); if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1; ctx.stroke(); } ctx.globalAlpha = 1; }
      /* a label always sits on its own solid plate, so it reads on every sky */
      function label(txt, x, y, fg, bg, align) {
        ctx.font = "500 11px 'Martian Mono',ui-monospace,monospace"; var w = ctx.measureText(txt).width + 14, lx = align === "right" ? x - w : align === "center" ? x - w / 2 : x;
        LAB.push({ k: "label", t: txt, x: lx, y: y - 12, w: w, h: 20, fg: fg, bg: bg });
        ctx.fillStyle = bg; ctx.fillRect(lx, y - 12, w, 20); ctx.fillStyle = fg; ctx.textBaseline = "alphabetic"; ctx.fillText(txt, lx + 7, y + 2);
      }
      function draw() {
        ctx.clearRect(0, 0, W, H); LAB.length = 0;
        var g = geo(), i, x, y, k, p = P, day = p >= 0.44;   // the drawing switches to its dark-ink palette once the sky is warm enough to need it
        var u1 = seg(p, 0.30, 0.46), u2 = seg(p, 0.46, 0.60), sc = sky(p);
        // plates follow the sky: a dark tint of it before the sunrise, a light tint after, so text always has a calm solid ground
        var qs = sky(Math.round(p / 0.025) * 0.025), pbase = mix(qs[0], qs[1], 0.25), domDay = p >= 0.5, pcol = domDay ? mix(pbase, PAPER, 0.86) : mix(pbase, "#0a0a09", 0.78);   // coarse steps: a changed colour repaints every plate
        if (pcol !== lastPlate) { lastPlate = pcol; sec.style.setProperty("--plate", pcol); }
        // sky
        var bgs = "linear-gradient(180deg," + sc[0] + " 0," + sc[1] + " " + Math.round((g.ly / H) * 100) + "%," + sc[1] + ")"; if (bgs !== lastBg) { lastBg = bgs; pin.style.background = bgs; }   // sky is a CSS gradient: cheap to repaint
        var sa = 1 - seg(p, 0.34, 0.5);
        if (sa > 0) for (i = 0; i < stars.length; i++) { ctx.fillStyle = "rgba(236,230,216," + (stars[i][2] * sa).toFixed(3) + ")"; ctx.fillRect(stars[i][0], stars[i][1], 1.4, 1.4); }
        // the sun comes up behind the limb, to the right of the station
        if (p > 0.3) {
          var sx = W * 0.72, sr = Math.min(70, W * 0.04), sy2 = g.limb(sx) + sr * 1.6 - u1 * sr * 3.2;
          ctx.globalAlpha = 1 - u2 * 0.55; ctx.fillStyle = u2 > 0 ? mix("#ffb02e", "#ffd27a", u2) : "#ffb02e"; ctx.beginPath(); ctx.arc(sx, sy2, sr, 0, 6.2832); ctx.fill();
          ctx.strokeStyle = "rgba(20,18,13,.35)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(sx, sy2, sr + 14, 0, 6.2832); ctx.stroke(); ctx.globalAlpha = 1;
        }
        // the planet: dark at night, warm sand by day, fading to the page colour at the bottom edge
        ctx.beginPath(); ctx.moveTo(0, H); for (x = 0; x <= W; x += 8) ctx.lineTo(x, g.limb(x)); ctx.lineTo(W, H); ctx.closePath();
        var gr = ctx.createLinearGradient(0, g.ly - 6, 0, H);
        var dU = seg(p, 0.36, 0.5);
        gr.addColorStop(0, mix(mix("#46290a", "#b8791c", u1), "#e3d3ad", dU)); gr.addColorStop(0.25, mix(mix("#140e06", "#6a4510", u1), "#e8dcbd", dU)); gr.addColorStop(1, mix(mix("#0a0a09", "#2a1c08", u1), PAPER, dU));
        ctx.fillStyle = gr; ctx.fill();
        var line = day ? INK : "rgba(255,176,46,.85)", tick = day ? "rgba(20,18,13,.45)" : "rgba(236,230,216,.28)";
        ctx.strokeStyle = line; ctx.lineWidth = 1.4; ctx.beginPath(); for (x = 0; x <= W; x += 8) { y = g.limb(x); if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke();
        ctx.strokeStyle = tick; ctx.lineWidth = 1; ctx.beginPath();
        for (x = 6, k = 0; x < W; x += 16, k++) { y = g.limb(x); ctx.moveTo(x + 0.5, y - 4); ctx.lineTo(x + 0.5, y - (k % 5 ? 8 : 15)); } ctx.stroke();

        var travel = seg(p, 0.03, 0.30), caught = p >= 0.30, booked = p >= 0.62;
        var tone = booked ? (day ? GR_D : GR) : (day ? INK : AM), redc = day ? RED_D : RED, grn = day ? GR_D : GR;
        var lb = mix(mix(sc[0], sc[1], 0.6), day ? PAPER : "#0a0a09", day ? 0.86 : 0.78), plate = lb, amberTxt = day ? INK : AM;
        var pulse = Math.exp(-Math.pow((p - 0.30) / 0.05, 2)) + 0.45 * (p > 0.34 && p < 0.62 ? 1 : 0) + 0.8 * Math.exp(-Math.pow((p - 0.70) / 0.05, 2)) + 0.25 * (p > 0.62 ? 1 : 0);

        // the sound wave along the horizon: quiet, then loud around the station
        for (k = 0; k < 2; k++) {
          ctx.lineWidth = k ? 1 : 1.3; ctx.strokeStyle = k ? (day ? "rgba(20,18,13,.35)" : "rgba(236,230,216,.22)") : (booked ? grn : (day ? INK : "rgba(255,176,46,.8)")); ctx.beginPath();
          for (x = 0; x <= W; x += 4) {
            var env = Math.exp(-Math.pow((x - g.sx) / (W * 0.2), 2)), amp = 2.5 + 22 * pulse * env;
            y = g.limb(x) - 34 + Math.sin(x * 0.045 + t * 3 + k * 1.7) * amp * 0.6 + Math.sin(x * 0.11 - t * 2.1 + k) * amp * 0.4;
            if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y);
          } ctx.stroke();
        }

        // the station
        var sy = g.ly - 40;
        ctx.strokeStyle = tone; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(g.sx, g.ly); ctx.lineTo(g.sx, sy + 6); ctx.stroke();
        dia(g.sx, sy, 6, booked ? grn : AM, 1, day ? INK : null);
        var hs = 14 + (caught ? 10 * Math.exp(-Math.pow((p - 0.3) / 0.03, 2)) : 0);
        ctx.strokeStyle = tone; ctx.lineWidth = 1; ctx.strokeRect(g.sx - hs, sy - hs, hs * 2, hs * 2);

        // 1. the red signal falls in and is caught
        if (p > 0.005 && !caught) {
          for (k = 12; k >= 1; k--) { var uu = Math.max(0, travel - k * 0.018), q = bez(g, uu); ctx.fillStyle = "rgba(255,77,58," + (0.5 - k * 0.04) + ")"; ctx.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3); }
          var sp = bez(g, travel); dia(sp[0], sp[1], 8, RED);
          label("MISSED CALL · 2:14 PM", sp[0] - 18, sp[1] - 4, RED, plate, "right");
        }
        if (caught) {
          var cu = seg(p, 0.30, 0.36); label("CAUGHT · TEXT-BACK SENT", g.sx + 24, sy - 26, amberTxt, plate, "left");
          if (cu < 1) { ctx.strokeStyle = "rgba(255,176,46," + (1 - cu) + ")"; ctx.beginPath(); ctx.arc(g.sx, sy, 10 + cu * 70, 0, 6.2832); ctx.stroke(); }
        }

        // 2. the text thread grows to the left of the station, one message at a time
        var rows = [["b", 0.33, 168], ["c", 0.42, 128], ["b", 0.50, 190], ["c", 0.57, 70]], top = y0 + 6, rh = Math.min(44, (g.ly - 58 - top) / 5);
        var bx = Math.max(24, g.sx - 360), spine = seg(p, 0.33, 0.62);
        ctx.strokeStyle = tone; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx - 12.5, top); ctx.lineTo(bx - 12.5, top + 4 * rh * spine); ctx.stroke();
        rows.forEach(function (rw, n) {
          var a = seg(p, rw[1], rw[1] + 0.05); if (a <= 0) return;
          var w = rw[2], h = Math.max(12, Math.min(26, rh - 8)), bxx = rw[0] === "b" ? bx : bx + 150, by = top + n * rh + (1 - a) * 10;
          ctx.globalAlpha = a;
          if (rw[0] === "b") { ctx.fillStyle = day ? "#FBF8F0" : "#11110f"; ctx.fillRect(bxx, by, w, h); if (day) { ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(bxx + 0.5, by + 0.5, w - 1, h - 1); } ctx.fillStyle = tone; ctx.fillRect(bxx, by, 3, h); ctx.fillStyle = day ? "rgba(20,18,13,.6)" : "rgba(236,230,216,.55)"; ctx.fillRect(bxx + 12, by + h / 2 - 1, w * 0.62, 2); }
          else { ctx.fillStyle = day ? INK : BN; ctx.fillRect(bxx, by, w, h); ctx.fillStyle = day ? "rgba(244,239,228,.7)" : "rgba(10,10,9,.55)"; ctx.fillRect(bxx + 12, by + h / 2 - 1, w * 0.6, 2); }
          ctx.globalAlpha = 1; LAB.push({ k: "bubble", x: bxx, y: by, w: w, h: h });
        });
        if (p > 0.33) { // the line from the station into the thread
          var tl = seg(p, 0.30, 0.36); ctx.strokeStyle = tone; ctx.globalAlpha = 0.8; ctx.setLineDash([2, 5]); ctx.beginPath(); ctx.moveTo(g.sx - 14, sy); ctx.lineTo(g.sx - 14 - (g.sx - 14 - (bx + 168)) * tl, sy + (top + rh * 0.5 - sy) * tl); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        }
        if (booked) { var ba = seg(p, 0.62, 0.67); ctx.globalAlpha = ba; dia(bx - 12.5, top + 4 * rh + 10, 4, grn, ba); label("BOOKED · EXAMPLE 9:00 AM", bx, top + 4 * rh + 14, grn, plate, "left"); ctx.globalAlpha = 1; }

        // 3. the review request goes out, in daylight
        if (p > 0.68) {
          var ru = seg(p, 0.68, 0.84), tx = W * 0.9, ty = y0 + (g.ly - y0) * 0.12;
          ctx.strokeStyle = day ? INK : "rgba(255,176,46,.85)"; ctx.lineWidth = 1.2; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(g.sx, sy); ctx.quadraticCurveTo(g.sx + (tx - g.sx) * 0.4, ty - 20, g.sx + (tx - g.sx) * ru, sy + (ty - sy) * ru); ctx.stroke(); ctx.setLineDash([]);
          var ra = seg(p, 0.68, 0.76); ctx.strokeStyle = (day ? "rgba(11,107,61," : "rgba(57,217,138,") + (1 - ra) + ")"; ctx.beginPath(); ctx.arc(g.sx, sy, 8 + ra * 110, 0, 6.2832); ctx.stroke();
          var rx = g.sx + (tx - g.sx) * ru, ry = sy + (ty - sy) * ru; dia(rx, ry, 6, AM, 1, INK);
          if (ru >= 1) label("REVIEW REQUEST SENT · GROWTH", rx + 10, ry - 16, amberTxt, plate, "right");
        }
        var cap = "EXAMPLE · NOT A REAL CUSTOMER", capW = (ctx.font = "500 11px 'Martian Mono',ui-monospace,monospace", ctx.measureText(cap).width + 14), side = bx - 30 - capW >= 12;   // left of the thread when there is room, else under it
        label(cap, side ? bx - 30 - capW : bx, top + 4 * rh + (side ? 14 : 35), day ? "#4a463b" : "#a8a293", plate, "left");
      }
      function loop(now) { raf = 0; if (!vis) return; if (window.__still) { P = Pt; draw(); return; } var dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; P += (Pt - P) * Math.min(1, dt * 7); draw(); raf = requestAnimationFrame(loop); }
      fit(); draw();
      return {
        fit: function () { fit(); draw(); },
        clear: function () { lastBg = ""; lastPlate = ""; pin.style.background = ""; sec.style.removeProperty("--plate"); },
        set: function (p) { Pt = p; if (!vis || window.__still) { P = p; draw(); } },
        on: function (v) { vis = v; if (v && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
      };
    }
    function set(p) {
      if (fillEl) { var q4 = p.toFixed(4); if (q4 !== lastHp) { lastHp = q4; fillEl.style.transform = "scaleX(" + q4 + ")"; headEl.style.transform = "translateX(" + (p * Math.max(0, trackW - 9)).toFixed(1) + "px) rotate(45deg)"; } }
      var i = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
      if (i !== cur) { cur = i; steps.forEach(function (s, k) { s.classList.toggle("on", k === i); }); }
      var day = p >= 0.5; if (day !== sec.classList.contains("day")) { sec.classList.toggle("day", day); if (window.__theme) window.__theme(); }
      if (scene) scene.set(p);
    }

    /* the pinned scene needs room: the tallest step plus a band for the scene. If it does not fit, stack. */
    function fits() {
      var had = sec.classList.contains("pinned"); sec.classList.add("pinned");
      var need = stage.offsetTop + stage.offsetHeight + MIN_BAND + 26, ok = need <= window.innerHeight;
      if (!had) sec.classList.remove("pinned"); return ok;
    }
    function enable() {
      if (st) return;
      sec.classList.add("pinned"); scene = scene || makeScene(); cur = -1; set(0);
      st = window.ScrollTrigger.create({ trigger: pin, start: "top top", end: function () { return "+=" + Math.round(window.innerHeight * 2.4); }, pin: true, scrub: true, invalidateOnRefresh: true,
        onUpdate: function (s) { set(s.progress); }, onRefresh: function (s) { trackW = fillEl ? fillEl.offsetWidth : 0; lastHp = ""; scene.fit(); set(s.progress); }, onToggle: function (s) { scene.on(s.isActive); } });
    }
    function disable() {
      if (!st) return;
      st.kill(true); st = null; if (scene) { scene.on(false); scene.clear(); }
      sec.classList.remove("pinned", "day"); if (fillEl) { fillEl.style.transform = ""; headEl.style.transform = ""; lastHp = ""; } if (window.__theme) window.__theme(); steps.forEach(function (s) { s.classList.remove("on"); });
    }
    /* decide which version to show; true when the mode changed */
    function evaluate() {
      var want = wide.matches && fits();
      if (want && !st) { enable(); return true; }
      if (!want && st) { disable(); return true; }
      return false;
    }
    evaluate();

    /* Positions go stale whenever something above the pin changes height: web fonts swapping in, the scene
       drawing, a details element opening. Recalculate on all of those, then settle on the #hash if there is one. */
    var timer = 0, lastH = 0, userMoved = false, hashDone = false;
    function settle() {
      if (hashDone) return; hashDone = true;
      var id = decodeURIComponent((location.hash || "").slice(1)), t = id && document.getElementById(id);
      if (t && !userMoved) window.scrollTo(0, Math.max(0, t.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0)));
    }
    function refreshNow() {
      timer = 0; evaluate(); window.ScrollTrigger.refresh(); window.ScrollTrigger.update(); lastH = document.documentElement.scrollHeight; settle();
    }
    function refreshSoon() { clearTimeout(timer); timer = setTimeout(refreshNow, 160); }
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (ev) { window.addEventListener(ev, function () { userMoved = true; }, { passive: true, once: true }); });
    if (document.fonts) { if (document.fonts.ready) document.fonts.ready.then(refreshSoon); if (document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", refreshSoon); }
    window.addEventListener("load", refreshSoon);
    window.addEventListener("resize", refreshSoon);
    window.addEventListener("pageshow", refreshSoon);
    if (window.ResizeObserver) new ResizeObserver(function () { if (Math.abs(document.documentElement.scrollHeight - lastH) > 2) refreshSoon(); }).observe(document.body);
    /* self-heal: when scrolling stops, check that the trigger still agrees with where the section really is.
       If anything moved it without us noticing, measure again instead of leaving the scene stuck on screen. */
    var idleT = 0;
    function heal() {
      if (!st || timer) return;
      var y = window.scrollY, top = pin.parentNode.getBoundingClientRect().top + y, inside = y > st.start + 1 && y < st.end - 1, outside = y < st.start - 1 || y > st.end + 1;
      if (Math.abs(top - st.start) > 3 || (inside && !st.isActive) || (outside && st.isActive)) refreshNow();
    }
    window.addEventListener("scroll", function () { clearTimeout(idleT); idleT = setTimeout(heal, 160); }, { passive: true });
    refreshSoon();
    window.__howState = function () { return { pinned: !!st, y: window.scrollY }; };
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
    /* The card changes column twice, so some column ends one card taller. Reserve that height now so nothing below moves later. */
    function reserve() {
      pipe.style.minHeight = "";
      var ch = card.offsetHeight + 48, tallest = 0;
      cols.forEach(function (c) { var h = c.offsetHeight - (c.contains(card) ? card.offsetHeight : 0); if (h > tallest) tallest = h; });
      pipe.style.minHeight = Math.ceil(tallest + ch) + "px";
    }
    reserve();
    var rt; function reserveSoon() { clearTimeout(rt); rt = setTimeout(function () { if (!started) reserve(); }, 200); }
    window.addEventListener("resize", reserveSoon);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(reserveSoon);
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
    window.ScrollTrigger.create({ trigger: wrap, start: "top 62%", once: true, onEnter: function () {
      if (started) return; started = true;
      var wr = wrap.getBoundingClientRect(), cr = card.getBoundingClientRect(), hidden = card.style.opacity === "0";
      function run() { g.delayedCall(0.9, function () { hop(1, "Roofing · Customer replied, details collected", "In conversation", function () { g.delayedCall(0.8, function () { hop(2, "Roofing · Inspection booked, reminders on", "Booked"); }); }); }); }
      if (!hidden) { run(); return; }
      var dot = document.createElement("i");
      dot.setAttribute("aria-hidden", "true");
      dot.style.cssText = "position:absolute;z-index:3;width:12px;height:12px;background:#ffb02e;transform:rotate(45deg);left:" + (cr.left - wr.left + 6) + "px;top:-60px;pointer-events:none";
      wrap.style.position = "relative"; wrap.appendChild(dot);
      g.to(dot, { top: cr.top - wr.top + 8, duration: 0.6, ease: "power3.in", onComplete: function () { dot.remove(); card.style.opacity = ""; card.classList.add("is-landing", "land-pulse"); run(); } });
    } });
  })();

  /* ---------- 5. industries: huge type that swaps the picture and the sample text ---------- */
  (function industries() {
    var list = $("#indList"), art = $("#indArt"), msg = $("#indMsg"), SC = window.MORVEX_SCENES; if (!list || !art) return;
    var I = [
      ["Contractors", "contractors", "Sorry we missed your call. Is this a repair or an estimate, and what part of town are you in?", "A house frame under a work light, a claw hammer in the foreground"],
      ["Restaurants", "restaurants", "Sorry we missed your call! Are you looking to reserve a table or place a catering order?", "A restaurant at night, lit dining room behind glass, an OPEN sign"],
      ["Salons & Spas", "salons-spas", "Sorry we missed you. Want to book a cut, color or treatment? Here are our open times.", "A salon mirror ringed with bulbs and an empty chair"],
      ["Dental Practices", "dental", "Sorry we missed your call. Would you like to book a visit, or is this about something urgent?", "A treatment chair under its lamp"],
      ["Law Firms", "law-firms", "Thanks for calling, and sorry we missed you. What kind of matter is this, and when is a good time for a call back?", "A columned office building with lit windows"],
      ["Moving Companies", "movers", "Sorry we missed your call. Where are you moving from and to, and what date are you thinking?", "A moving truck with its back open, lit from inside, boxes on the curb"],
      ["Veterinary Clinics", "veterinary", "Sorry we missed your call. Is your pet having an emergency, or would you like to book a visit?", "A clinic window with a dog and a cat, a paw sign on the wall"],
      ["Med Spas", "med-spa", "Sorry we missed your call. Which treatment are you curious about? We can find you a consult time.", "An arched treatment room lit by candles and orb lamps"],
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
      if (i === cur) return; cur = i; build(i);
      lis.forEach(function (l, k) { l.classList.toggle("on", k === i); $("button", l).setAttribute("aria-current", k === i ? "true" : "false"); });
      boxes.forEach(function (s, k) { s.classList.toggle("on", k === i); });
      art.setAttribute("role", "img"); art.setAttribute("aria-label", "Illustration for " + I[i][0] + ": " + I[i][3]);
      msg.textContent = I[i][2];
    }
    setOn(0);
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
    idle(function () { I.forEach(function (_, i) { build(i); }); });
  })();

  /* ---------- 6. phones: the demo steps start folded ---------- */
  (function fold() {
    var mq = window.matchMedia("(max-width:700px)"), ds = $$(".fold");
    function apply() { ds.forEach(function (d) { d.open = !mq.matches; }); }
    apply(); if (mq.addEventListener) mq.addEventListener("change", apply);
  })();
})();

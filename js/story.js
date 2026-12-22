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
    var queued = false;
    function upd() {
      queued = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      r.style.setProperty("--p", max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)).toFixed(4) : 0);
    }
    function q() { if (!queued) { queued = true; requestAnimationFrame(upd); } }
    window.addEventListener("scroll", q, { passive: true }); window.addEventListener("resize", q); upd();
  })();

  /* ---------- 1. sound wave between "text it" and "talk to it" ---------- */
  (function wave() {
    var path = $("#duoWavePath"), svg = $("#duoWave"); if (!path) return;
    var st = { a: reduce ? 0.7 : 0 };
    function draw() {
      var n = 160, d = "";
      for (var i = 0; i <= n; i++) {
        var x = i / n, env = Math.pow(Math.sin(Math.PI * x), 1.2), y = 60;
        y += st.a * env * (22 * Math.sin(x * 61) + 14 * Math.sin(x * 143 + 1.3) + 9 * Math.sin(x * 307 + 0.4));
        d += (i ? "L" : "M") + (x * 1200).toFixed(1) + " " + y.toFixed(1);
      }
      path.setAttribute("d", d);
    }
    draw();
    if (hasGsap && !reduce) {
      window.gsap.to(st, { a: 1, ease: "none", onUpdate: draw, scrollTrigger: { trigger: svg, start: "top 92%", end: "top 35%", scrub: 0.6 } });
    } else { st.a = 0.7; draw(); }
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

  /* ---------- 3. how it works: one pinned scene on desktop, stacked elsewhere ---------- */
  (function how() {
    var sec = $("#system"); if (!sec || !hasGsap || reduce) return;
    var steps = $$(".how-step", sec), pin = $(".how-pin", sec);
    window.gsap.matchMedia().add("(min-width:901px) and (min-height:660px)", function () {
      sec.classList.add("pinned");
      var cur = -1;
      function set(p) {
        sec.style.setProperty("--hp", p.toFixed(4));
        var i = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
        if (i !== cur) { cur = i; steps.forEach(function (s, k) { s.classList.toggle("on", k === i); }); }
      }
      set(0);
      var st = window.ScrollTrigger.create({ trigger: pin, start: "top top", end: "+=" + Math.round(window.innerHeight * 1.9), pin: true, scrub: true, anticipatePin: 1, onUpdate: function (s) { set(s.progress); }, onRefresh: function (s) { set(s.progress); } });
      return function () { st.kill(); sec.classList.remove("pinned"); sec.style.removeProperty("--hp"); steps.forEach(function (s) { s.classList.remove("on"); }); };
    });
  })();

  /* ---------- 4. dashboard: the signal lands as a lead card ---------- */
  (function land() {
    var card = $("#landCard"), wrap = $(".pipeline-wrap"); if (!card || !wrap || reduce || !hasGsap) return;
    if (card.getBoundingClientRect().top < window.innerHeight) return;           // already on screen: leave it be
    card.style.opacity = 0;
    var done = false;
    window.ScrollTrigger.create({ trigger: wrap, start: "top 65%", once: true, onEnter: function () {
      if (done) return; done = true;
      var wr = wrap.getBoundingClientRect(), cr = card.getBoundingClientRect();
      var dot = document.createElement("i");
      dot.setAttribute("aria-hidden", "true");
      dot.style.cssText = "position:absolute;z-index:3;width:12px;height:12px;background:#ffb02e;transform:rotate(45deg);left:" + (cr.left - wr.left + 6) + "px;top:-60px;pointer-events:none";
      wrap.style.position = "relative"; wrap.appendChild(dot);
      window.gsap.to(dot, { top: cr.top - wr.top + 8, duration: 0.6, ease: "power3.in", onComplete: function () {
        dot.remove(); card.style.opacity = ""; card.classList.add("is-landing", "land-pulse");
      } });
    } });
  })();

  /* ---------- 5. industries: huge type that swaps the picture and the sample text ---------- */
  (function industries() {
    var list = $("#indList"), art = $("#indArt"), msg = $("#indMsg"); if (!list) return;
    var G = {
      hammer: '<g transform="rotate(-38 100 100)"><path d="M56 40h88v32H56z"/><path d="M100 72v112"/><path d="M56 48l-24 8v-6M56 64l-24-8"/></g>',
      fork: '<path d="M62 30v50M80 30v50M98 30v50M62 80q18 22 36 0M80 82v100"/><path d="M142 30q28 24 0 84v68"/>',
      scissors: '<circle cx="68" cy="152" r="20"/><circle cx="132" cy="152" r="20"/><path d="M80 134L134 30M120 134L66 30"/>',
      tooth: '<path d="M56 56q44-28 88 0q18 34-6 68q-10 38-20 62q-10 0-14-42q-4-16-4 0q-4 42-14 42q-10-24-20-62q-24-34-10-68z"/>',
      scales: '<path d="M100 28v146M58 174h84M36 62h128M36 62l-22 58h44zM164 62l-22 58h44z"/><path d="M14 120q22 26 44 0M142 120q22 26 44 0"/>',
      truck: '<path d="M16 80h104v72H16zM120 102h38l24 28v22h-62z"/><circle cx="54" cy="158" r="15"/><circle cx="150" cy="158" r="15"/>',
      paw: '<path d="M100 108q-42 0-42 36q0 26 42 26t42-26q0-36-42-36z"/><circle cx="50" cy="86" r="14"/><circle cx="82" cy="58" r="14"/><circle cx="118" cy="58" r="14"/><circle cx="150" cy="86" r="14"/>',
      drop: '<path d="M100 26q54 62 54 106a54 54 0 0 1-108 0q0-44 54-106z"/><path d="M100 84v72M100 118l-22-20M100 134l22-20"/>',
      house: '<path d="M26 104L100 38l74 66"/><path d="M48 92v84h104V92"/><path d="M84 176v-52h32v52"/>',
      arch: '<path d="M28 176V84a72 72 0 0 1 144 0v92"/><path d="M60 176V92a40 40 0 0 1 80 0v84"/><path d="M16 176h168"/>',
      peak: '<path d="M14 176L78 70l32 46 22-30 54 90z"/><path d="M78 70V32l28 8-28 10"/>',
      key: '<circle cx="64" cy="100" r="32"/><path d="M96 100h86M152 100v28M176 100v22"/>'
    };
    var I = [
      ["Contractors", "hammer", "Sorry we missed your call. Is this a repair or an estimate, and what part of town are you in?"],
      ["Restaurants", "fork", "Sorry we missed your call! Are you looking to reserve a table or place a catering order?"],
      ["Salons & Spas", "scissors", "Sorry we missed you. Want to book a cut, color or treatment? Here are our open times."],
      ["Dental Practices", "tooth", "Sorry we missed your call. Would you like to book a visit, or is this about something urgent?"],
      ["Law Firms", "scales", "Thanks for calling, and sorry we missed you. What kind of matter is this, and when is a good time for a call back?"],
      ["Moving Companies", "truck", "Sorry we missed your call. Where are you moving from and to, and what date are you thinking?"],
      ["Veterinary Clinics", "paw", "Sorry we missed your call. Is your pet having an emergency, or would you like to book a visit?"],
      ["Med Spas", "drop", "Sorry we missed your call. Which treatment are you curious about? We can find you a consult time."],
      ["Real Estate Teams", "house", "Sorry we missed your call. Are you looking to buy, sell, or tour a listing?"],
      ["Event Venues", "arch", "Sorry we missed your call. What date and guest count are you planning for?"],
      ["Tour & Activity Operators", "peak", "Sorry we missed your call. Which tour are you interested in, how many people, and on what date?"],
      ["Rental Companies", "key", "Sorry we missed your call. What would you like to rent, and for which dates?"]
    ];
    function rnd(seed) { var s = seed * 9301 + 49297; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
    function scene(i, glyph, name) {
      var r = rnd(i + 3), stars = "", ticks = "", k, id = "g" + i;
      for (k = 0; k < 46; k++) stars += '<rect x="' + (r() * 640).toFixed(0) + '" y="' + (r() * 250).toFixed(0) + '" width="' + (r() > .9 ? 2 : 1) + '" height="' + (r() > .9 ? 2 : 1) + '" fill="#ece6d8" opacity="' + (0.25 + r() * 0.5).toFixed(2) + '"/>';
      for (k = -14; k <= 14; k++) { var a = k * 0.052 - Math.PI / 2, x1 = 320 + Math.cos(a) * 452, y1 = 640 + Math.sin(a) * 452, x2 = 320 + Math.cos(a) * (k % 5 ? 462 : 474), y2 = 640 + Math.sin(a) * (k % 5 ? 462 : 474); ticks += '<path d="M' + x1.toFixed(1) + " " + y1.toFixed(1) + "L" + x2.toFixed(1) + " " + y2.toFixed(1) + '"/>'; }
      return '<svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration: ' + name + ', a missed call signal above a planet horizon" data-i="' + i + '">' +
        '<defs><linearGradient id="' + id + 'p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2c06"/><stop offset=".12" stop-color="#1a1105"/><stop offset="1" stop-color="#0a0a09"/></linearGradient>' +
        '<filter id="' + id + 'n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="1" seed="' + (i + 2) + '"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .86  0 0 0 0 .6  0 0 0 .12 0"/></filter></defs>' +
        '<rect width="640" height="400" fill="#0a0a09"/>' + stars +
        '<circle cx="320" cy="640" r="440" fill="url(#' + id + 'p)"/><circle cx="320" cy="640" r="440" fill="none" stroke="#ffb02e" stroke-width="1.6"/>' +
        '<g stroke="#ece6d8" stroke-opacity=".35" stroke-width="1">' + ticks + '</g>' +
        '<g transform="translate(220 52) scale(1.0)" fill="none" stroke="#ece6d8" stroke-width="4" stroke-linecap="square" stroke-linejoin="miter">' + G[glyph] + '</g>' +
        '<g fill="#ff4d3a"><path d="M548 64l9 9-9 9-9-9z"/></g><path d="M548 82q-6 40-30 70" stroke="#ff4d3a" stroke-width="1.4" stroke-dasharray="2 6" fill="none"/>' +
        '<path d="M320 400V318" stroke="#ffb02e" stroke-width="1.4"/><path d="M312 300l8 8 8-8-8-8z" fill="#ffb02e"/>' +
        '<rect width="640" height="400" filter="url(#' + id + 'n)"/></svg>';
    }
    var lis = [], svgs = [], cur = -1;
    I.forEach(function (it, i) {
      var li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.innerHTML = it[0].replace("&", "&amp;") + "<span>" + (i < 9 ? "0" : "") + (i + 1) + "</span>";
      b.addEventListener("click", function () { setOn(i); }); b.addEventListener("focus", function () { setOn(i); });
      li.appendChild(b); list.appendChild(li); lis.push(li);
    });
    art.innerHTML = I.map(function (it, i) { return scene(i, it[1], it[0]); }).join("");
    svgs = $$("svg", art); svgs.forEach(function (s) { s.setAttribute("aria-hidden", "true"); s.removeAttribute("role"); });
    function setOn(i) {
      if (i === cur) return; cur = i;
      lis.forEach(function (l, k) { l.classList.toggle("on", k === i); $("button", l).setAttribute("aria-current", k === i ? "true" : "false"); });
      svgs.forEach(function (s, k) { s.classList.toggle("on", k === i); });
      art.setAttribute("role", "img"); art.setAttribute("aria-label", "Illustration for " + I[i][0] + ": a missed-call signal above a planet horizon");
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
  })();
})();

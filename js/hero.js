/* Morvex Tech hero: a missed call as a signal in space. GSAP timeline + Three.js particle scene.
   Plain HTML/CSS hero renders first; this file enhances it. See DESIGN.md. */
(function () {
  "use strict";
  var hero = document.getElementById("hero"), sceneEl = document.getElementById("heroScene"),
      canvas = document.getElementById("heroCanvas"), msg = document.getElementById("heroMsg"),
      missBtn = document.getElementById("missBtn"), stagesEl = document.getElementById("heroStages");
  if (!hero || !canvas) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var params = new URLSearchParams(location.search);
  var freeze = params.has("freeze") ? parseFloat(params.get("freeze")) : null;

  function webglOK() {
    try { var c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; }
  }
  function goStatic() {
    document.documentElement.classList.remove("hero-anim");
    hero.classList.add("is-static");
    setStage("booked", true);
  }
  var STAGES = ["ring", "missed", "caught", "booked"];
  var lastStage = "";
  function setStage(st, allDone) {
    if (st === lastStage) return; lastStage = st;
    var idx = STAGES.indexOf(st);
    Array.prototype.forEach.call(stagesEl.children, function (li, i) {
      li.classList.toggle("on", i === idx);
      li.classList.toggle("done", i < idx || (allDone && i < STAGES.length - 1));
    });
  }
  if (reduce || !webglOK() || !window.gsap) { goStatic(); return; }

  var small = window.matchMedia("(max-width:1000px)").matches;
  var finePointer = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  var gsap = window.gsap;

  /* ---------- animated state (everything the renderer reads) ---------- */
  var S = { a: 0, d: 0, c: 0, red: 0, amber: 0, green: 0, pulse: 0, catchLine: 0, ping: 0, amp: 0.55, tint: 0.3, mark: 0, trail: 1 };
  var TOTAL = 8.1;
  var tl = gsap.timeline({ paused: true });
  var q = function (sel) { return msg.querySelectorAll(sel); };
  var lines = q(".m"), booked = q(".booked")[0];
  tl.set(S, { a: 0, d: 0, c: 0, red: 0, amber: 0, green: 0, pulse: 0, catchLine: 0, ping: 0, amp: 0.75, tint: 0.35, mark: 0 }, 0);
  tl.to(S, { a: 1, duration: 1.1, ease: "power2.out" }, 0.1);                       // arrives
  tl.fromTo(S, { pulse: 0 }, { pulse: 1, duration: 0.45, ease: "power1.out", repeat: 2, repeatDelay: 0.1, immediateRender: false }, 0.9); // phone rings x3
  tl.to(S, { red: 1, duration: 0.3, ease: "none" }, 2.7);                           // nobody answers
  tl.to(S, { d: 1, duration: 1.1, ease: "power2.out" }, 2.7);                       // drifts away
  tl.to(S, { catchLine: 1, duration: 0.25, ease: "none" }, 3.8);                    // station reaches out
  tl.to(S, { amber: 1, duration: 0.12, ease: "none" }, 3.95);                       // snaps to amber
  tl.to(S, { ping: 1, duration: 0.9, ease: "power1.out" }, 3.8);
  tl.to(S, { amp: 1.5, tint: 0.95, duration: 0.25, ease: "power2.out" }, 3.9);
  tl.to(S, { amp: 1.0, tint: 0.6, duration: 1.1, ease: "power2.inOut" }, 4.15);
  tl.to(S, { c: 1, duration: 0.7, ease: "power3.inOut" }, 4.0);                     // pulled in
  tl.to(S, { catchLine: 0, duration: 0.2, ease: "none" }, 4.7);
  tl.fromTo(msg, { clipPath: "inset(0% 100% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.5, ease: "power3.out" }, 4.7);
  var times = [5.2, 5.8, 6.4, 6.9];
  Array.prototype.forEach.call(lines, function (el, i) {
    tl.fromTo(el, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.3, ease: "power2.out" }, times[i]);
  });
  tl.fromTo(booked, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.35, ease: "power2.out" }, 7.4);
  tl.to(S, { green: 1, mark: 1, duration: 0.15, ease: "none" }, 7.4);
  tl.to(S, { amp: 0.75, tint: 0.45, duration: 1.0, ease: "power2.inOut" }, 7.6);
  tl.to({}, { duration: 0.01 }, TOTAL);                                              // pad to TOTAL
  function stageAt(t) { return t < 2.7 ? "ring" : t < 3.8 ? "missed" : t < 7.4 ? "caught" : "booked"; }

  /* ---------- Three.js ---------- */
  var THREE, renderer, cam, scene3, W = 0, H = 0, aspect = 1, dpr = 1;
  var G = {}; // geometry holders
  var clock = { t: 0, play: false, wall: 0, last: 0 };
  var running = false, visible = true, raf = 0, frame = 0;
  var mouse = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 };
  var P = {};  // key points in world coords
  var BONE, RED, AMBER, GREEN;

  function frac(fx, fy) { return { x: (fx * 2 - 1) * aspect, y: 1 - fy * 2 }; }
  function cardCorner() {
    var r = msg.getBoundingClientRect(), s = sceneEl.getBoundingClientRect();
    return { fx: (r.left - s.left) / s.width, fy: (r.top - s.top) / s.height };
  }

  var VERT = [
    "attribute float aTheta; attribute float aRow; attribute float aSeed;",
    "uniform float uTime,uAmp,uTint,uMaxAmp,uR,uSize,uSigma,uMouseOn; uniform vec2 uCenter,uMouse;",
    "varying float vA; varying float vT;",
    "float amp(float th){",
    " float env=exp(-pow(th/uSigma,2.0));",
    " float w=(0.42+0.58*sin(th*70.0+uTime*1.7))*(0.62+0.38*sin(th*23.0-uTime*0.9+1.3))*(0.75+0.25*sin(th*151.0+uTime*2.3));w=clamp(w,0.06,1.0);",
    " return (0.16+0.84*env)*w;}",
    "void main(){",
    " float env=exp(-pow(aTheta/uSigma,2.0));",
    " float A=amp(aTheta)*uAmp*uMaxAmp;",
    " float h=aRow*uMaxAmp;",
    " float vis=smoothstep(0.0,0.012,A-abs(h));",
    " vec2 d=vec2(sin(aTheta),cos(aTheta));",
    " vec2 p=uCenter+d*(uR+h);",
    " vec2 dm=p-uMouse; float k=exp(-dot(dm,dm)/0.06)*uMouseOn;",
    " p+=normalize(dm+vec2(1e-4))*k*0.05;",
    " gl_Position=projectionMatrix*modelViewMatrix*vec4(p,aSeed,1.0);",
    " gl_PointSize=uSize*(1.0+k*0.8)*step(0.001,vis);",
    " vA=vis*(h<0.0?0.28:1.0)*(0.55+0.45*env+0.2*k);",
    " vT=env*uTint;}"
  ].join("\n");
  var FRAG = [
    "precision mediump float; uniform vec3 uBone,uAmber; varying float vA; varying float vT;",
    "void main(){ vec2 c=gl_PointCoord-0.5; if(dot(c,c)>0.25) discard;",
    " gl_FragColor=vec4(mix(uBone*0.78,uAmber,clamp(vT,0.0,1.0)),vA); }"
  ].join("\n");
  var LVERT = "attribute float aAlpha; varying float vA; void main(){ vA=aAlpha; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }";
  var LFRAG = "precision mediump float; uniform vec3 uColor; uniform float uOpacity; varying float vA; void main(){ gl_FragColor=vec4(uColor,vA*uOpacity); }";

  function lineMat(color, opacity) {
    return new THREE.ShaderMaterial({ vertexShader: LVERT, fragmentShader: LFRAG, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uColor: { value: color.clone() }, uOpacity: { value: opacity == null ? 1 : opacity } } });
  }
  function mkLine(pts, alphas, color, opacity, loop, segments) {
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts), 3));
    g.setAttribute("aAlpha", new THREE.BufferAttribute(new Float32Array(alphas), 1));
    var m = lineMat(color, opacity);
    return segments ? new THREE.LineSegments(g, m) : loop ? new THREE.LineLoop(g, m) : new THREE.Line(g, m);
  }
  function uniAlpha(n, a) { var r = new Array(n); for (var i = 0; i < n; i++) r[i] = a; return r; }
  function dispose(obj) {
    obj.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }

  function rand(seed) { var x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function build() {
    if (G.root) { scene3.remove(G.root); dispose(G.root); }
    var root = new THREE.Group(); G.root = root; scene3.add(root);
    var st = frac(small ? 0.5 : 0.66, small ? 0.80 : 0.68);   // station apex
    P.st = st;
    var Rp = aspect * 1.9;
    P.Rp = Rp; P.center = { x: st.x, y: st.y - Rp };
    // planet disc
    var disc = new THREE.Mesh(new THREE.CircleGeometry(Rp, 200), new THREE.MeshBasicMaterial({ color: 0x11110f, depthTest: false }));
    disc.position.set(P.center.x, P.center.y, -0.5); disc.renderOrder = 0; root.add(disc);
    // rim + latitude hairlines
    var N = 360, ring = function (r, a, op) {
      var p = [], al = []; for (var i = 0; i < N; i++) { var th = (i / N) * Math.PI * 2; p.push(P.center.x + Math.sin(th) * r, P.center.y + Math.cos(th) * r, -0.4); al.push(a); }
      var l = mkLine(p, al, BONE, op, true); l.renderOrder = 1; root.add(l);
    };
    ring(Rp, 1, 0.6);
    [0.975, 0.945, 0.91, 0.87].forEach(function (k, i) { ring(Rp * k, 1, 0.2 - i * 0.04); });
    // tick dial just outside the rim
    var tp = [], ta = [], thMax = Math.min(1.2, Math.asin(Math.min(1, (aspect + Math.abs(st.x) + 0.3) / Rp)));
    for (var d = -thMax; d <= thMax; d += 0.0125) {
      var idx = Math.round(d / 0.0125), long = idx % 10 === 0, mid = idx % 5 === 0, len = long ? 0.07 : mid ? 0.045 : 0.025;
      tp.push(P.center.x + Math.sin(d) * (Rp + 0.012), P.center.y + Math.cos(d) * (Rp + 0.012), -0.3,
              P.center.x + Math.sin(d) * (Rp + 0.012 + len), P.center.y + Math.cos(d) * (Rp + 0.012 + len), -0.3);
      ta.push(0.7, 0.7);
    }
    var ticks = mkLine(tp, ta, BONE, 0.38, false, true); ticks.renderOrder = 1; root.add(ticks);
    // stars
    var ns = small ? 160 : 420, sp = new Float32Array(ns * 3), si = 0;
    for (var i = 0; i < ns; i++) {
      var x = (rand(i * 3 + 1) * 2 - 1) * aspect * 1.15, y = rand(i * 3 + 2) * 2.2 - 1.1;
      var dx = x - P.center.x, dy = y - P.center.y; if (dx * dx + dy * dy < Rp * Rp * 1.01) continue;
      sp[si++] = x; sp[si++] = y; sp[si++] = -0.6 - rand(i) * 0.4;
    }
    var sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp.slice(0, si), 3));
    var stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xece6d8, size: 1.3 * dpr, sizeAttenuation: false, transparent: true, opacity: 0.38, depthTest: false }));
    stars.renderOrder = 2; root.add(stars); G.stars = stars;
    // wave columns
    var cols = small ? 170 : 520, rowsHalf = small ? 9 : 24, maxAmp = small ? 0.24 : 0.34, step = maxAmp / rowsHalf;
    var thSpan = thMax, n = 0, th = [], rw = [], sd = [];
    for (var c = 0; c < cols; c++) {
      var t = -thSpan + (c + 0.5) / cols * thSpan * 2;
      for (var r = -rowsHalf; r <= rowsHalf; r++) { th.push(t); rw.push(r / rowsHalf); sd.push(-0.2 + rand(c * 41 + r) * 0.1); n++; }
    }
    var wg = new THREE.BufferGeometry();
    wg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    wg.setAttribute("aTheta", new THREE.BufferAttribute(new Float32Array(th), 1));
    wg.setAttribute("aRow", new THREE.BufferAttribute(new Float32Array(rw), 1));
    wg.setAttribute("aSeed", new THREE.BufferAttribute(new Float32Array(sd), 1));
    var wm = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false,
      uniforms: { uTime: { value: 0 }, uAmp: { value: 0.55 }, uTint: { value: 0.3 }, uMaxAmp: { value: maxAmp }, uR: { value: Rp + 0.045 },
        uSize: { value: (small ? 2.0 : 2.3) * dpr }, uSigma: { value: small ? 0.3 : 0.17 }, uMouseOn: { value: 0 },
        uCenter: { value: new THREE.Vector2(P.center.x, P.center.y) }, uMouse: { value: new THREE.Vector2(9, 9) },
        uBone: { value: BONE.clone() }, uAmber: { value: AMBER.clone() } } });
    var wave = new THREE.Points(wg, wm); wave.frustumCulled = false; wave.renderOrder = 3; root.add(wave); G.wave = wave; G.wm = wm;
    // ground station: mast, dish, beacon
    var mx = st.x, my = st.y + 0.045, mh = small ? 0.11 : 0.15;
    var mast = mkLine([mx, my, 0, mx, my + mh, 0, mx - 0.045, my + mh * 0.62, 0, mx, my + mh * 0.82, 0, mx + 0.045, my + mh * 0.62, 0, mx, my + mh * 0.82, 0],
      uniAlpha(6, 1), BONE, 0.9, false, true); mast.renderOrder = 5; root.add(mast);
    P.tip = { x: mx, y: my + mh };
    var beacon = new THREE.Mesh(new THREE.PlaneGeometry(0.022, 0.022), new THREE.MeshBasicMaterial({ color: 0xffb02e, depthTest: false }));
    beacon.position.set(P.tip.x, P.tip.y + 0.014, 0); beacon.rotation.z = Math.PI / 4; beacon.renderOrder = 6; root.add(beacon); G.beacon = beacon;
    // ground ping ellipses
    G.pings = [0, 1, 2].map(function () {
      var p = [], al = []; for (var i = 0; i < 64; i++) { var a = i / 64 * Math.PI * 2; p.push(Math.cos(a), Math.sin(a) * 0.16, 0); al.push(1); }
      var l = mkLine(p, al, AMBER, 1, true); l.position.set(st.x, st.y, 0); l.renderOrder = 5; root.add(l); return l; });
    // signal: trail, head, pulse rings, catch line
    var TN = 56; G.TN = TN; G.hist = []; 
    var trail = mkLine(new Array(TN * 3).fill(0), new Array(TN).fill(0), BONE, 1, false); trail.frustumCulled = false; trail.renderOrder = 7; root.add(trail); G.trail = trail;
    var head = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xece6d8, depthTest: false })); head.rotation.z = Math.PI / 4; head.renderOrder = 9; root.add(head); G.head = head;
    G.rings = [0, 1].map(function () {
      var p = [], al = []; for (var i = 0; i < 64; i++) { var a = i / 64 * Math.PI * 2; p.push(Math.cos(a), Math.sin(a), 0); al.push(1); }
      var l = mkLine(p, al, BONE, 1, true); l.renderOrder = 8; root.add(l); return l; });
    var cl = mkLine([0, 0, 0, 0, 0, 0], [1, 1], AMBER, 1, false); cl.renderOrder = 6; cl.frustumCulled = false; root.add(cl); G.cl = cl;
    // path points
    P.p0 = frac(1.06, small ? 0.04 : 0.02);
    P.p1 = frac(small ? 0.74 : 0.80, small ? 0.26 : 0.31);
    P.p2 = frac(small ? 0.96 : 0.97, small ? 0.06 : 0.09);
    var cc = cardCorner(); P.p3 = frac(cc.fx, cc.fy);
    G.headSize = small ? 0.028 : 0.026;
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function headPos() {
    if (S.c > 0) return { x: lerp(P.p2.x, P.p3.x, S.c), y: lerp(P.p2.y, P.p3.y, S.c) };
    if (S.d > 0) return { x: lerp(P.p1.x, P.p2.x, S.d), y: lerp(P.p1.y, P.p2.y, S.d) };
    var wob = Math.sin(clock.wall * 3.1) * 0.004 * (S.a >= 1 ? 1 : 0);
    return { x: lerp(P.p0.x, P.p1.x, S.a), y: lerp(P.p0.y, P.p1.y, S.a) + wob };
  }
  var col = null;
  function signalColor() {
    var c = col; c.copy(BONE);
    c.lerp(RED, S.red); c.lerp(AMBER, S.amber); c.lerp(GREEN, S.green); return c;
  }
  function setColor(mat, c) { mat.uniforms.uColor.value.copy(c); }

  function draw(wall) {
    var p = headPos(), c = signalColor();
    var hist = G.hist; hist.push({ x: p.x, y: p.y }); if (hist.length > G.TN) hist.shift();
    // trail (fades from head back); shortens to nothing when parked
    var pos = G.trail.geometry.attributes.position.array, al = G.trail.geometry.attributes.aAlpha.array, n = hist.length;
    for (var i = 0; i < G.TN; i++) {
      var h = hist[Math.max(0, n - 1 - (G.TN - 1 - i))] || p; pos[i * 3] = h.x; pos[i * 3 + 1] = h.y; pos[i * 3 + 2] = 0;
      var k = i / (G.TN - 1); al[i] = k * k * (S.green > 0.5 ? 0 : 0.9) * (S.c >= 1 ? 0 : 1);
    }
    G.trail.geometry.attributes.position.needsUpdate = true; G.trail.geometry.attributes.aAlpha.needsUpdate = true;
    setColor(G.trail.material, c);
    // head
    var hs = G.headSize * (1 + 0.35 * Math.sin(S.pulse * Math.PI) * (S.d > 0 ? 0 : 1));
    G.head.position.set(p.x, p.y, 0); G.head.scale.set(hs, hs, 1); G.head.material.color.copy(c);
    G.head.visible = S.a > 0.001 || S.c > 0;
    // rings while ringing
    var ringing = S.d === 0 && S.a >= 1 && S.pulse > 0 && S.pulse < 1;
    G.rings.forEach(function (r, i) {
      var k = ringing ? Math.max(0, S.pulse - i * 0.28) : 0;
      r.visible = k > 0; if (!r.visible) return;
      var rad = 0.03 + k * (small ? 0.12 : 0.17); r.position.set(p.x, p.y, 0); r.scale.set(rad, rad, 1);
      r.material.uniforms.uOpacity.value = (1 - k) * 0.85;
    });
    // catch line (station tip -> head)
    var cp = G.cl.geometry.attributes.position.array, e = S.catchLine;
    cp[0] = P.tip.x; cp[1] = P.tip.y + 0.03; cp[2] = 0; cp[3] = lerp(P.tip.x, p.x, e); cp[4] = lerp(P.tip.y + 0.03, p.y, e); cp[5] = 0;
    G.cl.geometry.attributes.position.needsUpdate = true; G.cl.visible = e > 0.001;
    // ground pings
    G.pings.forEach(function (l, i) {
      var k = Math.min(1, Math.max(0, (S.ping - i * 0.18) / 0.82)); l.visible = S.ping > 0 && S.ping < 1 && k > 0 && k < 1;
      var r = 0.05 + k * (small ? 0.5 : 0.8); l.scale.set(r, r, 1); l.material.uniforms.uOpacity.value = (1 - k) * 0.9;
    });
    // beacon colour
    G.beacon.material.color.setHex(S.mark > 0.5 ? 0x39d98a : 0xffb02e);
    // wave
    var u = G.wm.uniforms; u.uTime.value = wall; u.uAmp.value = S.amp; u.uTint.value = S.tint;
    mouse.x += (mouse.tx - mouse.x) * 0.12; mouse.y += (mouse.ty - mouse.y) * 0.12; mouse.on += (mouse.ton - mouse.on) * 0.08;
    u.uMouse.value.set(mouse.x, mouse.y); u.uMouseOn.value = mouse.on;
    cam.position.x = mouse.x * 0.02 * mouse.on; cam.position.y = mouse.y * 0.012 * mouse.on; cam.lookAt(cam.position.x * 0.2, cam.position.y * 0.2, 0);
    renderer.render(scene3, cam);
  }

  function applyTime(t) {
    tl.time(Math.min(Math.max(t, 0), TOTAL));
    setStage(stageAt(t));
    hero.classList.toggle("is-playing", t >= 4.7);
  }
  function tick(now) {
    raf = 0; if (!running) return;
    var dt = Math.min(0.1, (now - clock.last) / 1000); clock.last = now; clock.wall += dt; frame++;
    if (clock.play) { clock.t += dt; if (clock.t >= TOTAL) { clock.t = TOTAL; clock.play = false; if (missBtn) missBtn.disabled = false; } applyTime(clock.t); }
    if (!(small && !clock.play && (frame & 1))) draw(clock.wall);
    raf = requestAnimationFrame(tick);
  }
  function start() { if (running || !visible || document.hidden) return; running = true; clock.last = performance.now(); raf = requestAnimationFrame(tick); }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  function replay() { clock.t = 0; clock.play = true; G.hist.length = 0; applyTime(0); hero.classList.remove("is-playing"); start(); }
  function seek(t) { // deterministic render at time t (used for ?freeze= and screenshots)
    clock.play = false; clock.t = t; G.hist.length = 0;
    for (var s = Math.max(0, t - 1.2); s <= t + 1e-6; s += 1 / 30) { applyTime(s); clock.wall = s; draw(s); }
    applyTime(t); clock.wall = t; draw(t);
  }

  function resize() {
    var r = sceneEl.getBoundingClientRect(); W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    small = window.matchMedia("(max-width:1000px)").matches;
    dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    aspect = W / H; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    cam.aspect = aspect; cam.updateProjectionMatrix(); build();
    if (!clock.play) { draw(clock.wall); }
  }

  function init() {
    BONE = new THREE.Color(0xece6d8); RED = new THREE.Color(0xff4d3a); AMBER = new THREE.Color(0xffb02e); GREEN = new THREE.Color(0x39d98a); col = new THREE.Color();
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "low-power", preserveDrawingBuffer: freeze !== null });
    renderer.setClearColor(0x0a0a09, 1);
    scene3 = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 0, 1 / Math.tan(15 * Math.PI / 180));
    resize();
    hero.classList.add("is-live");
    if (window.ResizeObserver) { var ro = new ResizeObserver(function () { resize(); }); ro.observe(sceneEl); } else window.addEventListener("resize", resize);
    if (finePointer) {
      window.addEventListener("pointermove", function (e) {
        var r = sceneEl.getBoundingClientRect(), inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        mouse.ton = inside ? 1 : 0; if (inside) { mouse.tx = ((e.clientX - r.left) / r.width * 2 - 1) * aspect; mouse.ty = 1 - (e.clientY - r.top) / r.height * 2; }
      }, { passive: true });
    }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; visible ? start() : stop(); }, { threshold: 0 }).observe(hero);
    }
    document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
    if (missBtn) missBtn.addEventListener("click", replay);
    window.heroSeek = seek;
    if (freeze !== null && !isNaN(freeze)) { seek(freeze); hero.classList.add("is-live"); window.__heroReady = true; return; }
    applyTime(0); draw(0); clock.play = true; start(); window.__heroReady = true;
  }

  function load() {
    import("/vendor/three.module.min.js").then(function (m) { THREE = m; init(); }).catch(function () { goStatic(); });
  }
  // load Three only after first paint
  var go = function () { load(); };
  if (freeze !== null) { go(); }
  else if ("requestIdleCallback" in window) { window.addEventListener("load", function () { requestIdleCallback(go, { timeout: 1500 }); }); }
  else { window.addEventListener("load", function () { setTimeout(go, 200); }); }
})();

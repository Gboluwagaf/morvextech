/* Morvex Tech hero: a missed call as a signal in space. GSAP timeline + Three.js scene.
   The plain HTML/CSS hero renders first; this file enhances it. See DESIGN.md. */
(function () {
  "use strict";
  var hero = document.getElementById("hero"), sceneEl = document.getElementById("heroScene"),
      canvas = document.getElementById("heroCanvas"), msg = document.getElementById("heroMsg"),
      stagesEl = document.getElementById("heroStages"), label = document.getElementById("sigLabel"),
      missBtns = document.querySelectorAll(".miss-btn");
  if (!hero || !canvas) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var params = new URLSearchParams(location.search);
  var freeze = params.has("freeze") ? parseFloat(params.get("freeze")) : null;

  /* ?fps=1 shows a small live frame-rate counter (off by default): frames per second over the last second,
     the slowest frame in that second, and the hero's quality step. */
  if (params.get("fps") === "1") {
    var box = document.createElement("div");
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = "position:fixed;right:10px;bottom:10px;z-index:99999;padding:4px 8px;background:rgba(0,0,0,.78);color:#7CFFB2;font:600 12px/1.3 ui-monospace,Consolas,monospace;pointer-events:none;white-space:pre";
    document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(box); });
    var fn = 0, fworst = 0, flast = 0, ft0 = 0;
    (function fl(t) {
      if (flast) fworst = Math.max(fworst, t - flast); flast = t; fn++;
      if (!ft0) ft0 = t;
      if (t - ft0 >= 1000) { box.textContent = Math.round(fn * 1000 / (t - ft0)) + " fps  worst " + Math.round(fworst) + " ms  hero step " + (window.__heroTier === undefined ? 0 : window.__heroTier); fn = 0; fworst = 0; ft0 = t; }
      requestAnimationFrame(fl);
    })(performance.now());
  }

  function webglOK() {
    try { var c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; }
  }
  var STAGES = ["ring", "missed", "caught", "booked"], lastStage = "";
  function setStage(st, allDone) {
    if (st === lastStage) return; lastStage = st;
    var idx = STAGES.indexOf(st);
    Array.prototype.forEach.call(stagesEl.children, function (li, i) {
      li.classList.toggle("on", i === idx);
      li.classList.toggle("done", i < idx || (allDone && i < STAGES.length - 1));
    });
  }
  function goStatic() {
    document.documentElement.classList.remove("hero-anim");
    hero.classList.add("is-static");
    if (label) label.hidden = true;
    setStage("booked", true);
  }
  if (reduce || !window.gsap) { goStatic(); return; }

  var small = window.matchMedia("(max-width:1000px)").matches;
  var finePointer = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  var gsap = window.gsap;

  /* ---------- animated state: everything the renderer reads ---------- */
  var S = { a: 0, d: 0, c: 0, red: 0, amber: 0, green: 0, pulse: 0, catchLine: 0, ping: 0, amp: 0.7, tint: 0.35,
            mark: 0, shock: 0, flash: 0, brk: 0, shake: 0 };
  var TOTAL = 8.4;
  var T = { miss: 2.7, beam: 3.85, hit: 4.05, land: 5.05, booked: 7.7 };
  var tl = gsap.timeline({ paused: true });
  var lines = msg.querySelectorAll(".m"), booked = msg.querySelector(".booked");
  tl.set(S, { a: 0, d: 0, c: 0, red: 0, amber: 0, green: 0, pulse: 0, catchLine: 0, ping: 0, amp: 0.7, tint: 0.35, mark: 0, shock: 0, flash: 0, brk: 0, shake: 0 }, 0);
  tl.to(S, { a: 1, duration: 1.2, ease: "power2.out" }, 0.1);                                   // the call arrives
  tl.fromTo(S, { pulse: 0 }, { pulse: 1, duration: 0.5, ease: "none", repeat: 2, repeatDelay: 0.1, immediateRender: false }, 1.0); // rings x3: the wave surges with each
  tl.to(S, { red: 1, duration: 0.25, ease: "none" }, T.miss);                                  // nobody answers
  tl.to(S, { amp: 0.08, duration: 0.35, ease: "power2.in" }, T.miss);                           // the wave collapses
  tl.to(S, { brk: 1, duration: 0.7, ease: "none" }, T.miss);                                    // the signal breaks up
  tl.to(S, { d: 1, duration: 1.25, ease: "power2.out" }, T.miss);                               // and falls through the sky
  tl.to(S, { catchLine: 1, duration: 0.2, ease: "power3.in" }, T.beam);                         // the station fires
  tl.to(S, { amber: 1, brk: 0, duration: 0.1, ease: "none" }, T.hit);                           // impact: snaps to amber
  tl.fromTo(S, { flash: 1 }, { flash: 0, duration: 0.45, ease: "power2.out", immediateRender: false }, T.hit);
  tl.fromTo(S, { shake: 1 }, { shake: 0, duration: 0.35, ease: "power2.out", immediateRender: false }, T.hit);
  tl.to(S, { shock: 1, duration: 1.5, ease: "power1.out" }, T.hit);                             // shockwave along the horizon
  tl.to(S, { ping: 1, duration: 1.0, ease: "power1.out" }, T.hit);
  tl.to(S, { amp: 2.0, tint: 1, duration: 0.22, ease: "power2.out" }, T.hit);                   // the wave surges again
  tl.to(S, { amp: 0.95, tint: 0.6, duration: 1.3, ease: "power2.inOut" }, T.hit + 0.25);
  tl.to(S, { c: 1, duration: 0.9, ease: "power2.inOut" }, T.hit + 0.1);                         // travels to the message card
  tl.to(S, { catchLine: 0, duration: 0.2, ease: "none" }, T.land);
  tl.fromTo(msg, { clipPath: "inset(0% 100% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.5, ease: "power3.out" }, T.land); // the card opens
  var times = [5.6, 6.15, 6.7, 7.15];
  Array.prototype.forEach.call(lines, function (el, i) {
    tl.fromTo(el, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.3, ease: "power2.out" }, times[i]);
  });
  tl.fromTo(booked, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.35, ease: "power2.out" }, T.booked);
  var cap = msg.querySelector(".cap");
  if (cap) tl.fromTo(cap, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 0.35, ease: "power2.out" }, T.booked + 0.1);
  tl.to(S, { green: 1, mark: 1, duration: 0.15, ease: "none" }, T.booked);
  tl.to(S, { amp: 0.7, tint: 0.45, duration: 1.0, ease: "power2.inOut" }, T.booked + 0.2);
  tl.to({}, { duration: 0.01 }, TOTAL);
  function stageAt(t) { return t < T.miss ? "ring" : t < T.hit ? "missed" : t < T.booked ? "caught" : "booked"; }
  var LABEL = { ring: '<span>Incoming call</span><i> · </i><time>2:14 PM</time>', miss: "<span>No answer</span>", caught: "<span>Caught</span>" };
  function labelKeyAt(t) { return t < T.miss ? "ring" : t < T.hit ? "miss" : t < T.land ? "caught" : ""; }

  /* ---------- shaders ---------- */
  var SAFE = "uniform vec4 uSafe0; uniform vec4 uSafe1;\n" +
    "float bf(vec2 p, vec4 b){ vec2 d=max(b.xy-p,p-b.zw); float o=max(d.x,d.y); return smoothstep(0.0,0.12,o); }\n" +
    "float safeM(vec2 p){ return min(bf(p,uSafe0),bf(p,uSafe1)); }\n";

  var WVERT = SAFE + [
    "attribute float aTheta; attribute float aLayer; attribute float aSeed;",
    "uniform float uTime,uAmp,uTint,uMaxAmp,uR,uSize,uSigma,uMouseOn,uShockR,uShockAmp; uniform vec2 uCenter,uMouse;",
    "varying float vA; varying float vT;",
    "float carrier(float th,float k,float t){",
    " return 0.62*sin(th*34.0-t*2.1+k*1.9)+0.28*sin(th*83.0+t*3.0-k*2.7)+0.10*sin(th*190.0-t*4.3);}",
    "void main(){",
    " float e=exp(-pow(aTheta/uSigma,2.0));",
    " float shock=uShockAmp*exp(-pow((abs(aTheta)-uShockR)/0.07,2.0));",
    " float env=0.10+0.90*e+shock;",
    " float k=aLayer; float w=0.25+0.75*k;",
    " float h=uMaxAmp*uAmp*env*w*carrier(aTheta,k,uTime);",
    " vec2 d=vec2(sin(aTheta),cos(aTheta));",
    " vec2 p=uCenter+d*(uR+h);",
    " vec2 dm=p-uMouse; float m=exp(-dot(dm,dm)/0.06)*uMouseOn;",
    " p+=normalize(dm+vec2(1e-4))*m*0.04;",
    " gl_Position=projectionMatrix*viewMatrix*vec4(p,aSeed,1.0);",
    " gl_PointSize=uSize*(1.0+m*0.6);",
    " vA=(0.30+0.55*k)*(0.45+0.55*clamp(e+shock,0.0,1.0))*safeM(p);",
    " vT=clamp(e*uTint+shock*0.8,0.0,1.0);}"
  ].join("\n");
  var WFRAG = "precision mediump float; uniform vec3 uBone,uAmber; varying float vA; varying float vT;\n" +
    "void main(){ vec2 c=gl_PointCoord-0.5; if(dot(c,c)>0.25) discard; gl_FragColor=vec4(mix(uBone*0.85,uAmber,vT),vA); }";

  var PVERT = "varying vec2 vL; varying vec2 vW; uniform float uRp;\n" +
    "void main(){ vL=position.xy/uRp; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xy; gl_Position=projectionMatrix*viewMatrix*w; }";
  /* The planet's terrain and city-light layout never change, so they are drawn once into a texture (see bake())
     and the per-frame shader only does lighting. The noise code lives in BFRAG and runs at load and on resize. */
  var NOISE = "float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }\n" +
    "float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);\n" +
    " return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y); }\n" +
    "float fbm(vec2 p){ float a=0.5,s=0.0; for(int i=0;i<4;i++){ if(float(i)>=uOct) break; s+=a*vn(p); p=p*2.03+vec2(1.7,9.2); a*=0.5; } return s; }\n";
  var BVERT = "varying vec2 vUv; void main(){ vUv=position.xy*0.5+0.5; gl_Position=vec4(position.xy,0.0,1.0); }";
  var BFRAG = "precision highp float; varying vec2 vUv; uniform vec4 uRect; uniform float uOct,uTexScale,uCells;\n" + NOISE + [
    "void main(){",
    " vec2 vL=uRect.xy+vUv*uRect.zw; vec2 uv=vL*uTexScale;",
    " float warp=fbm(uv*0.4+3.1); float f=fbm(uv+warp*1.8); float rid=pow(1.0-abs(2.0*f-1.0),5.0); float cont=smoothstep(0.42,0.62,fbm(uv*0.22+7.0));",
    " float t=0.18*cont+0.95*rid*(0.35+0.65*cont);",
    " vec2 cp=vL*uCells; vec2 ci=floor(cp); float hh=hash(ci); vec2 cf=fract(cp)-0.5;",
    " float cluster=smoothstep(0.52,0.72,fbm(vL*7.0+9.0));",
    " float cd=step(0.9,hh)*smoothstep(0.34,0.0,length(cf))*cluster;",
    " gl_FragColor=vec4(clamp(t/1.2,0.0,1.0),cd,0.0,1.0); }"
  ].join("\n");
  var PFRAG = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n" + SAFE + [
    "varying vec2 vL; varying vec2 vW; uniform vec3 uBone,uAmber; uniform float uFlash,uTex,uCity; uniform sampler2D uBake; uniform vec4 uRect;",
    "void main(){",
    " float r=length(vL); if(r>1.05) discard;",
    " float sm=safeM(vW);",
    " vec3 L=normalize(vec3(0.58,0.46,0.5));",
    " vec2 dv=r>0.0?vL/r:vec2(0.0,1.0); float side=dot(dv,L.xy);",
    " if(r>1.0){ float h=clamp((r-1.0)/0.011,0.0,1.0); if(h>=1.0) discard; float lit=smoothstep(-0.35,0.7,side);",
    "   float a=pow(1.0-h,3.0)*(0.12+0.88*lit); vec3 c=mix(uBone,uAmber,0.75);",
    "   gl_FragColor=vec4(c,a*0.8*mix(0.12,1.0,sm)*(1.0+uFlash*0.6)); return; }",
    " vec3 n=vec3(vL,sqrt(max(0.0,1.0-r*r)));",
    " float lit=max(dot(n,L),0.0);",
    " vec4 bk=texture2D(uBake,(vL-uRect.xy)/uRect.zw); float tex=bk.r*1.2;",
    " vec3 base=vec3(0.040,0.038,0.033);",
    " float shade=pow(lit,1.35);",
    " vec3 sun=mix(vec3(0.20,0.14,0.07),vec3(0.95,0.62,0.22),shade);",
    " vec3 col=base+sun*(0.06+tex)*shade*1.05*uTex;",
    " float rimL=smoothstep(-0.25,0.75,side);",
    " col+=uAmber*(smoothstep(0.93,1.0,r)*0.16+smoothstep(0.99,1.0,r)*1.5)*(0.15+0.95*rimL)*(1.0+uFlash*1.6);",
    " col+=uBone*smoothstep(0.9975,1.0,r)*(0.3+0.5*rimL);",
    " col+=uAmber*(bk.g*(1.0-smoothstep(0.05,0.3,lit)))*0.85*uCity;",
    " col=mix(base,col,mix(0.18,1.0,sm));",
    " gl_FragColor=vec4(col,1.0); }"
  ].join("\n");

  var TVERT = SAFE + "attribute float aTh; attribute float aA; varying float vA; varying float vT; varying float vS; uniform float uShockR,uShockAmp;\n" +
    "void main(){ vec4 w=modelMatrix*vec4(position,1.0); vA=aA; vT=uShockAmp*exp(-pow((abs(aTh)-uShockR)/0.07,2.0)); vS=safeM(w.xy); gl_Position=projectionMatrix*viewMatrix*w; }";
  var TFRAG = "precision mediump float; uniform vec3 uBone,uAmber; varying float vA; varying float vT; varying float vS;\n" +
    "void main(){ gl_FragColor=vec4(mix(uBone,uAmber,clamp(vT,0.0,1.0)),(vA*0.4+clamp(vT,0.0,1.0)*0.6)*vS); }";

  var SVERT = SAFE + "uniform float uSize; varying float vS; void main(){ vS=safeM(position.xy); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0); gl_PointSize=uSize; }";
  var SFRAG = "precision mediump float; uniform vec3 uBone; varying float vS; void main(){ vec2 c=gl_PointCoord-0.5; if(dot(c,c)>0.25) discard; gl_FragColor=vec4(uBone,0.4*vS); }";

  var LVERT = "attribute float aAlpha; varying float vA; void main(){ vA=aAlpha; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }";
  var LFRAG = "precision mediump float; uniform vec3 uColor; uniform float uOpacity; varying float vA; void main(){ gl_FragColor=vec4(uColor,vA*uOpacity); }";

  var PTVERT = "attribute vec3 aColor; attribute float aAlpha; attribute float aSize; uniform float uDpr; varying vec3 vC; varying float vA;\n" +
    "void main(){ vC=aColor; vA=aAlpha; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0); gl_PointSize=aSize*uDpr; }";
  var PTFRAG = "precision mediump float; varying vec3 vC; varying float vA; void main(){ vec2 c=gl_PointCoord-0.5; if(dot(c,c)>0.25) discard; gl_FragColor=vec4(vC,vA); }";

  /* ---------- Three.js scene ---------- */
  var THREE, renderer, cam, scene3, W = 1, H = 1, aspect = 1, dpr = 1;
  var G = {}, U = null, P = {}, BONE, RED, AMBER, GREEN, col;
  var clock = { t: 0, play: false, wall: 0, last: 0 };
  var running = false, visible = true, started = false, raf = 0, frame = 0;
  var mouse = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 };
  var prevHead = null, burstDone = false, lastLabel = null, lastSpot = null, labelSize = null;
  var CFG = Object.assign({ aa: false, dpr: 1.25, wave: 24000, power: "high-performance" }, window.__heroCfg || {});   // __heroCfg: test hook for measuring variants
  var QF = [1, 0.5, 0.25], DPRCAP = [CFG.dpr, 1, 0.85], perf = { tier: 0, t0: 0, frames: 0, low: 0, warm: 0, fps: 0 };

  function frac(fx, fy) { return { x: (fx * 2 - 1) * aspect, y: 1 - fy * 2 }; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(seed) { var x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function cardCorner() {
    var r = msg.getBoundingClientRect(), s = sceneEl.getBoundingClientRect();
    return { fx: (r.left - s.left) / s.width, fy: (r.top - s.top) / s.height };
  }
  function worldBox(el, pad) {
    if (!el) return [9, 9, 9, 9];
    var r = el.getBoundingClientRect(), s = sceneEl.getBoundingClientRect();
    var l = r.left - s.left - pad, rt = r.right - s.left + pad, t = r.top - s.top - pad, b = r.bottom - s.top + pad;
    return [(l / W * 2 - 1) * aspect, 1 - b / H * 2, (rt / W * 2 - 1) * aspect, 1 - t / H * 2];
  }
  function worldRect(b, pad) {
    return [((b.l - pad) / W * 2 - 1) * aspect, 1 - (b.b + pad) / H * 2, ((b.r + pad) / W * 2 - 1) * aspect, 1 - (b.t - pad) / H * 2];
  }
  function textRect(el) { var rg = document.createRange(); rg.selectNodeContents(el); return rg.getBoundingClientRect(); }
  function copyBox() {   // tight box around the intro text and buttons, in scene px (desktop layout only)
    if (small) return null;
    var s0 = sceneEl.getBoundingClientRect(), L = 1e9, T = 1e9, R = -1e9, B = -1e9;
    var rs = [].slice.call(hero.querySelectorAll("h1 span, .hero-sub, .hero-voice a, .hero-note")).map(textRect).concat([].slice.call(hero.querySelectorAll(".hero-ctas > *")).map(function (e) { return e.getBoundingClientRect(); }));
    rs.forEach(function (r) { if (!r.width) return; L = Math.min(L, r.left); T = Math.min(T, r.top); R = Math.max(R, r.right); B = Math.max(B, r.bottom); });
    return { l: L - s0.left, t: T - s0.top, r: R - s0.left, b: B - s0.top };
  }
  function relBox(el) { var r = el.getBoundingClientRect(), s0 = sceneEl.getBoundingClientRect(); return { l: r.left - s0.left, t: r.top - s0.top, r: r.right - s0.left, b: r.bottom - s0.top }; }
  function mat(vs, fs, uniforms, extra) {
    var m = new THREE.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: fs, uniforms: uniforms, transparent: true, depthTest: false, depthWrite: false }, extra || {}));
    return m;
  }
  function lineMat(color, opacity) { return mat(LVERT, LFRAG, { uColor: { value: color.clone() }, uOpacity: { value: opacity == null ? 1 : opacity } }); }
  function mkLine(pts, alphas, color, opacity, loop, segments) {
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pts), 3));
    g.setAttribute("aAlpha", new THREE.BufferAttribute(new Float32Array(alphas), 1));
    var m = lineMat(color, opacity);
    return segments ? new THREE.LineSegments(g, m) : loop ? new THREE.LineLoop(g, m) : new THREE.Line(g, m);
  }
  function uni(n, a) { var r = []; for (var i = 0; i < n; i++) r.push(a); return r; }
  function dispose(obj) { obj.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material && !o.material.userData.keep) o.material.dispose(); }); }

  /* signal particles (trail, breakup, impact burst) */
  var NP = 0, pPos, pCol, pAlpha, pSize, pVel, pAge, pLife, pGrav, pBase, pi = 0;
  function initParticles() {
    NP = small ? 260 : 900;
    pPos = new Float32Array(NP * 3); pCol = new Float32Array(NP * 3); pAlpha = new Float32Array(NP); pSize = new Float32Array(NP);
    pVel = new Float32Array(NP * 2); pAge = new Float32Array(NP); pLife = new Float32Array(NP); pGrav = new Float32Array(NP); pBase = new Float32Array(NP);
    var g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(pCol, 3));
    g.setAttribute("aAlpha", new THREE.BufferAttribute(pAlpha, 1));
    g.setAttribute("aSize", new THREE.BufferAttribute(pSize, 1));
    var pts = new THREE.Points(g, mat(PTVERT, PTFRAG, { uDpr: { value: dpr } }));
    pts.frustumCulled = false; pts.renderOrder = 7; G.root.add(pts); G.pts = pts;
    pi = 0;
  }
  function emit(x, y, vx, vy, life, size, c, grav) {
    var i = pi; pi = (pi + 1) % NP;
    pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = 0.01;
    pVel[i * 2] = vx; pVel[i * 2 + 1] = vy; pAge[i] = 0; pLife[i] = life; pBase[i] = size; pGrav[i] = grav || 0;
    pCol[i * 3] = c.r; pCol[i * 3 + 1] = c.g; pCol[i * 3 + 2] = c.b; pAlpha[i] = 1; pSize[i] = size;
  }
  function clearParticles() { if (!NP) return; pLife.fill(0); pAlpha.fill(0); pSize.fill(0); prevHead = null; burstDone = false; }

  /* Materials whose shaders are expensive to compile are kept between rebuilds (resize, quality step), so a resize
     does not stall the page recompiling them. Only their uniform values are replaced. */
  var KEEP = {};
  function matCached(key, vs, fs, uniforms, extra) {
    var m = KEEP[key];
    if (!m) { m = KEEP[key] = mat(vs, fs, uniforms, extra); m.userData.keep = true; return m; }
    Object.keys(uniforms).forEach(function (k) { m.uniforms[k] = uniforms[k]; });
    return m;
  }
  /* draw the planet's terrain and city-light layout once into a texture that covers the visible part of the disc */
  var bakeRT = null, bakeMat = null, bakeScene = null, bakeCam = null;
  function ensureBake(rect) {
    if (bakeMat) return;
    bakeMat = new THREE.ShaderMaterial({ vertexShader: BVERT, fragmentShader: BFRAG, depthTest: false, depthWrite: false, uniforms: { uRect: { value: rect || new THREE.Vector4(-1, -1, 2, 2) }, uOct: { value: 4 }, uTexScale: { value: 26 }, uCells: { value: 1 } } });
    bakeScene = new THREE.Scene(); bakeScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bakeMat)); bakeCam = new THREE.Camera();
  }
  function bake(Rp) {
    var cx = P.center.x, cy = P.center.y, m = 1.15;
    var x0 = Math.max(-1.05, (-m * aspect - cx) / Rp), x1 = Math.min(1.05, (m * aspect - cx) / Rp), y0 = Math.max(-1.05, (-m - cy) / Rp), y1 = Math.min(1.05, (m - cy) / Rp);
    var pxPer = Rp * (H / 2) * dpr, w = Math.min(2048, Math.max(16, Math.ceil((x1 - x0) * pxPer))), h = Math.min(2048, Math.max(16, Math.ceil((y1 - y0) * pxPer)));
    var rect = new THREE.Vector4(x0, y0, x1 - x0, y1 - y0);
    if (bakeRT) bakeRT.dispose();
    bakeRT = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    ensureBake(rect);
    var u = bakeMat.uniforms; u.uRect.value = rect; u.uOct.value = small ? 3 : 4; u.uTexScale.value = small ? 44 : 26; u.uCells.value = Rp * (H / 2) / 3.5;
    var prev = renderer.getRenderTarget(); renderer.setRenderTarget(bakeRT); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(bakeScene, bakeCam); renderer.setRenderTarget(prev); renderer.setClearColor(0x0a0a09, 1);
    return { tex: bakeRT.texture, rect: rect };
  }

  function build() {
    if (G.root) { scene3.remove(G.root); dispose(G.root); }
    var root = new THREE.Group(); G.root = root; scene3.add(root);
    U = { uSafe0: { value: new THREE.Vector4(9, 9, 9, 9) }, uSafe1: { value: new THREE.Vector4(9, 9, 9, 9) },
          uShockR: { value: 0 }, uShockAmp: { value: 0 } };
    P.copy = copyBox(); P.stages = relBox(stagesEl);
    if (!small && P.copy) {
      var b0 = worldRect(P.copy, 20), b1 = worldRect(relBox(document.querySelector(".hero-data")), 4);
      U.uSafe0.value.set(b0[0], b0[1], b0[2], b0[3]); U.uSafe1.value.set(b1[0], b1[1], b1[2], b1[3]);
    }
    var sfx = small ? 0.5 : Math.min(0.7, Math.max(0.62, (P.copy.r + 0.2 * W) / W));
    var st = frac(sfx, small ? 0.28 : 0.68); P.st = st; P.sfx = sfx;
    var Rp = aspect * 1.9; P.Rp = Rp; P.center = { x: st.x, y: st.y - Rp };
    var thMax = Math.min(1.25, Math.asin(Math.min(1, (aspect + Math.abs(st.x) + 0.3) / Rp))); P.thMax = thMax;

    // planet: lit amber rim, thin atmosphere, textured surface, dark side with city lights
    var bk = bake(Rp);
    var pm = matCached("planet", PVERT, PFRAG, Object.assign({ uRp: { value: Rp }, uBone: { value: BONE.clone() }, uAmber: { value: AMBER.clone() },
      uFlash: { value: 0 }, uTex: { value: small ? 0.45 : 1 }, uCity: { value: small ? 0 : 1 }, uBake: { value: bk.tex }, uRect: { value: bk.rect } }, U));
    var planet = new THREE.Mesh(new THREE.CircleGeometry(Rp * 1.05, 128), pm);
    planet.position.set(P.center.x, P.center.y, -0.5); planet.renderOrder = 0; root.add(planet); G.pm = pm;

    // tick dial just outside the atmosphere
    var tp = [], tth = [], ta = [], step = 0.0125;
    for (var d = -thMax; d <= thMax; d += step) {
      var idx = Math.round(d / step), long = idx % 10 === 0, mid = idx % 5 === 0, len = long ? 0.07 : mid ? 0.045 : 0.025, r0 = Rp * 1.06;
      tp.push(P.center.x + Math.sin(d) * r0, P.center.y + Math.cos(d) * r0, -0.3, P.center.x + Math.sin(d) * (r0 + len), P.center.y + Math.cos(d) * (r0 + len), -0.3);
      tth.push(d, d); ta.push(0.8, 0.8);
    }
    var tg = new THREE.BufferGeometry();
    tg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(tp), 3));
    tg.setAttribute("aTh", new THREE.BufferAttribute(new Float32Array(tth), 1));
    tg.setAttribute("aA", new THREE.BufferAttribute(new Float32Array(ta), 1));
    var ticks = new THREE.LineSegments(tg, mat(TVERT, TFRAG, Object.assign({ uBone: { value: BONE.clone() }, uAmber: { value: AMBER.clone() } }, U)));
    ticks.renderOrder = 1; root.add(ticks);

    // stars
    var ns = small ? 150 : 400, sp = new Float32Array(ns * 3), si = 0;
    for (var i = 0; i < ns; i++) {
      var x = (rand(i * 3 + 1) * 2 - 1) * aspect * 1.15, y = rand(i * 3 + 2) * 2.2 - 1.1;
      var dx = x - P.center.x, dy = y - P.center.y; if (dx * dx + dy * dy < Rp * Rp * 1.12) continue;
      sp[si++] = x; sp[si++] = y; sp[si++] = -0.6;
    }
    var sg = new THREE.BufferGeometry(); sg.setAttribute("position", new THREE.BufferAttribute(sp.slice(0, si), 3));
    var stars = new THREE.Points(sg, mat(SVERT, SFRAG, Object.assign({ uSize: { value: 1.4 * dpr }, uBone: { value: BONE.clone() } }, U)));
    stars.renderOrder = 2; root.add(stars);

    // one continuous waveform: stacked flowing curves of dense points across the horizon
    var qf = QF[perf.tier], layers = Math.max(5, Math.round((small ? 14 : 36) * qf)), samples = Math.round((small ? 520 : Math.round(CFG.wave / 36)) * (perf.tier ? Math.sqrt(qf) : 1)), n = layers * samples;
    var th = new Float32Array(n), lay = new Float32Array(n), sd = new Float32Array(n), q = 0;
    for (var l = 0; l < layers; l++) {
      var k = l / (layers - 1);
      for (var s = 0; s < samples; s++) { th[q] = -thMax + (s + rand(q) * 0.6) / samples * thMax * 2; lay[q] = k; sd[q] = -0.2 + rand(q + 7) * 0.05; q++; }
    }
    var wg = new THREE.BufferGeometry();
    wg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    wg.setAttribute("aTheta", new THREE.BufferAttribute(th, 1));
    wg.setAttribute("aLayer", new THREE.BufferAttribute(lay, 1));
    wg.setAttribute("aSeed", new THREE.BufferAttribute(sd, 1));
    var wm = matCached("wave", WVERT, WFRAG, Object.assign({ uTime: { value: 0 }, uAmp: { value: 0.7 }, uTint: { value: 0.35 }, uMaxAmp: { value: small ? 0.2 : 0.32 },
      uR: { value: Rp * 1.012 }, uSize: { value: (small ? 1.7 : 1.6 * Math.min(1.3, Math.sqrt(50400 / CFG.wave) * 0.85)) * dpr }, uSigma: { value: small ? 0.36 : 0.26 }, uMouseOn: { value: 0 },
      uCenter: { value: new THREE.Vector2(P.center.x, P.center.y) }, uMouse: { value: new THREE.Vector2(9, 9) },
      uBone: { value: BONE.clone() }, uAmber: { value: AMBER.clone() } }, U));
    var wave = new THREE.Points(wg, wm); wave.frustumCulled = false; wave.renderOrder = 3; root.add(wave); G.wm = wm;

    // ground station
    var mx = st.x, my = st.y + 0.02, mh = small ? 0.1 : 0.15;
    var mast = mkLine([mx, my, 0, mx, my + mh, 0, mx - 0.045, my + mh * 0.62, 0, mx, my + mh * 0.82, 0, mx + 0.045, my + mh * 0.62, 0, mx, my + mh * 0.82, 0], uni(6, 1), BONE, 0.95, false, true);
    mast.renderOrder = 5; root.add(mast);
    P.tip = { x: mx, y: my + mh };
    var beacon = new THREE.Mesh(new THREE.PlaneGeometry(0.022, 0.022), new THREE.MeshBasicMaterial({ color: 0xffb02e, depthTest: false }));
    beacon.position.set(P.tip.x, P.tip.y + 0.014, 0); beacon.rotation.z = Math.PI / 4; beacon.renderOrder = 6; root.add(beacon); G.beacon = beacon;
    G.pings = [0, 1, 2].map(function () {
      var p = [], al = []; for (var i = 0; i < 64; i++) { var a = i / 64 * Math.PI * 2; p.push(Math.cos(a), Math.sin(a) * 0.14, 0); al.push(1); }
      var l = mkLine(p, al, AMBER, 1, true); l.position.set(st.x, st.y + 0.01, 0); l.renderOrder = 5; root.add(l); return l; });

    // signal: head, reticle, rings, beam
    var hm = function (c) { return new THREE.MeshBasicMaterial({ color: c, transparent: true, depthTest: false }); };
    var head = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), hm(0xece6d8)); head.rotation.z = Math.PI / 4; head.renderOrder = 9; root.add(head); G.head = head;
    var core = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), hm(0xffffff)); core.rotation.z = Math.PI / 4; core.renderOrder = 10; root.add(core); G.core = core;
    var ret = mkLine([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], uni(4, 1), AMBER, 1, true); ret.renderOrder = 9; root.add(ret); G.ret = ret;
    G.rings = [0, 1].map(function () {
      var p = [], al = []; for (var i = 0; i < 64; i++) { var a = i / 64 * Math.PI * 2; p.push(Math.cos(a), Math.sin(a), 0); al.push(1); }
      var l = mkLine(p, al, BONE, 1, true); l.renderOrder = 8; root.add(l); return l; });
    var bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12), 3)); bg.setIndex([0, 1, 2, 2, 1, 3]);
    var beam = new THREE.Mesh(bg, new THREE.MeshBasicMaterial({ color: 0xffb02e, transparent: true, opacity: 0.9, depthTest: false, side: THREE.DoubleSide }));
    beam.renderOrder = 6; beam.frustumCulled = false; root.add(beam); G.beam = beam;
    var cl = mkLine([0, 0, 0, 0, 0, 0], [1, 1], new THREE.Color(0xffe2a8), 1, false); cl.renderOrder = 6; cl.frustumCulled = false; root.add(cl); G.cl = cl;
    initParticles();

    // signal path: arrives, falls through the open sky, is caught, travels to the card
    var cr = small ? 0 : P.copy.r / W;
    P.p0 = frac(1.08, small ? 0.12 : 0.36);
    P.p1 = frac(small ? 0.66 : Math.max(0.66, cr + 0.2), small ? 0.14 : 0.24);
    P.c01 = frac(0.9, small ? 0.04 : 0.22);
    P.p2 = frac(small ? 0.26 : Math.max(0.55, cr + 0.12), small ? 0.21 : 0.50);
    P.c12 = frac(small ? 0.5 : Math.max(0.78, cr + 0.3), small ? 0.02 : 0.40);
    var cc = cardCorner(); P.p3 = frac(cc.fx, cc.fy);
    P.c23 = { x: (P.p2.x + P.p3.x) / 2 + (small ? 0 : 0.1), y: Math.max(P.p2.y, P.p3.y) + (small ? 0.12 : 0.32) };
    G.headSize = small ? 0.05 : 0.055;
    clearParticles();
  }

  function bez(a, c, b, t) { var u = 1 - t; return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y }; }
  function headPos() {
    if (S.c > 0) return bez(P.p2, P.c23, P.p3, S.c);
    if (S.d > 0) return bez(P.p1, P.c12, P.p2, S.d);
    return bez(P.p0, P.c01, P.p1, S.a);
  }
  function signalColor() { col.copy(BONE); col.lerp(RED, S.red); col.lerp(AMBER, S.amber); col.lerp(GREEN, S.green); return col; }

  function sim(dt) {
    var p = headPos(), vx = 0, vy = 0;
    if (prevHead) { vx = (p.x - prevHead.x) / Math.max(dt, 1e-3); vy = (p.y - prevHead.y) / Math.max(dt, 1e-3); }
    prevHead = { x: p.x, y: p.y };
    for (var i = 0; i < NP; i++) {
      if (pLife[i] <= 0) continue;
      pAge[i] += dt; var k = pAge[i] / pLife[i];
      if (k >= 1) { pLife[i] = 0; pAlpha[i] = 0; pSize[i] = 0; continue; }
      pVel[i * 2 + 1] -= pGrav[i] * dt;
      pPos[i * 3] += pVel[i * 2] * dt; pPos[i * 3 + 1] += pVel[i * 2 + 1] * dt;
      pAlpha[i] = Math.pow(1 - k, 1.4); pSize[i] = pBase[i] * (1 - 0.55 * k);
    }
    var visibleHead = S.a > 0.02, speed = Math.sqrt(vx * vx + vy * vy), c = signalColor();
    if (visibleHead && !(S.c >= 1 && S.green > 0.5)) {
      var parked = S.c >= 1, n = parked ? (frame % 3 === 0 ? 1 : 0) : Math.min(small ? 4 : 8, 1 + Math.floor(speed * dt * 140));
      for (var j = 0; j < n; j++) {
        emit(p.x + (Math.random() - 0.5) * 0.012, p.y + (Math.random() - 0.5) * 0.012, -vx * 0.06 + (Math.random() - 0.5) * 0.04, -vy * 0.06 + (Math.random() - 0.5) * 0.04,
          0.9 + Math.random() * 1.1, (small ? 2.4 : 2.8) + Math.random() * 2.2, c, 0);
      }
    }
    if (S.brk > 0.01 && S.brk < 0.999) {     // breakup: red fragments scatter and fall
      for (var b = 0; b < (small ? 3 : 8); b++) {
        var an = Math.random() * 6.283, sp = 0.15 + Math.random() * 0.55;
        emit(p.x, p.y, Math.cos(an) * sp, Math.sin(an) * sp, 1.0 + Math.random() * 1.4, 2.2 + Math.random() * 3.2, RED, 0.35);
      }
    }
    if (S.flash > 0.97 && !burstDone) {      // impact burst
      burstDone = true;
      for (var q = 0; q < (small ? 40 : 120); q++) {
        var a2 = Math.random() * 6.283, s2 = 0.3 + Math.random() * 1.0;
        emit(p.x, p.y, Math.cos(a2) * s2, Math.sin(a2) * s2, 0.5 + Math.random() * 0.7, 2.2 + Math.random() * 3, AMBER, 0);
      }
    }
    if (S.flash < 0.2) burstDone = false;
  }

  var tmpV;
  var ready = false;   // false until the shaders have compiled, so the first frame never stalls the page
  function draw(wall) {
    if (!ready) return;
    var p = headPos(), c = signalColor();
    G.pts.geometry.attributes.position.needsUpdate = true; G.pts.geometry.attributes.aColor.needsUpdate = true;
    G.pts.geometry.attributes.aAlpha.needsUpdate = true; G.pts.geometry.attributes.aSize.needsUpdate = true;
    // head: bright diamond with a white core; flickers while breaking up, dims once fallen
    var throb = S.d > 0 ? 0 : 1, hs = G.headSize * (1 + 0.4 * Math.sin(S.pulse * Math.PI) * throb + S.flash * 0.9);
    var jx = (Math.random() - 0.5) * 0.012 * S.brk * (S.brk < 1 ? 1 : 0), jy = (Math.random() - 0.5) * 0.012 * S.brk * (S.brk < 1 ? 1 : 0);
    var fallen = S.red > 0.99 && S.amber < 0.5 ? 0.55 : 1, op = (1 - 0.5 * S.brk) * fallen * (S.brk > 0 && Math.random() < 0.18 * S.brk ? 0.25 : 1);
    var vis = S.a > 0.001;
    G.head.visible = G.core.visible = vis;
    G.head.position.set(p.x + jx, p.y + jy, 0); G.head.scale.set(hs, hs, 1); G.head.material.color.copy(c); G.head.material.opacity = op;
    G.core.position.set(p.x + jx, p.y + jy, 0); G.core.scale.set(hs * 0.42, hs * 0.42, 1); G.core.material.opacity = op;
    // reticle locks on at impact
    var showRet = S.amber > 0.5 && S.c < 1;
    G.ret.visible = showRet;
    if (showRet) { var rs = hs * (0.85 + 1.4 * S.flash); G.ret.position.set(p.x, p.y, 0); G.ret.scale.set(rs, rs, 1); G.ret.rotation.z = S.flash * 0.8; }
    // phone-ring pulses
    var ringing = S.d === 0 && S.a >= 1 && S.pulse > 0 && S.pulse < 1;
    G.rings.forEach(function (r, i) {
      var k = ringing ? Math.max(0, S.pulse - i * 0.28) : 0; r.visible = k > 0; if (!r.visible) return;
      var rad = 0.05 + k * (small ? 0.14 : 0.3); r.position.set(p.x, p.y, 0); r.scale.set(rad, rad, 1);
      r.material.uniforms.uOpacity.value = (1 - k) * 0.9;
    });
    // beam: a forceful ribbon from the station to the signal
    var e = S.catchLine, bp = G.beam.geometry.attributes.position.array, tx = P.tip.x, ty = P.tip.y + 0.03, ex = lerp(tx, p.x, e), ey = lerp(ty, p.y, e);
    var dx = ex - tx, dy = ey - ty, len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len, w = 0.006 + 0.018 * S.flash;
    bp[0] = tx + nx * w * 0.3; bp[1] = ty + ny * w * 0.3; bp[3] = tx - nx * w * 0.3; bp[4] = ty - ny * w * 0.3;
    bp[6] = ex + nx * w; bp[7] = ey + ny * w; bp[9] = ex - nx * w; bp[10] = ey - ny * w;
    G.beam.geometry.attributes.position.needsUpdate = true; G.beam.visible = e > 0.001;
    var cp = G.cl.geometry.attributes.position.array; cp[0] = tx; cp[1] = ty; cp[3] = ex; cp[4] = ey; G.cl.geometry.attributes.position.needsUpdate = true; G.cl.visible = e > 0.001;
    // ground pings (the shockwave also rides the wave and the tick dial)
    G.pings.forEach(function (l, i) {
      var k = Math.min(1, Math.max(0, (S.ping - i * 0.16) / 0.84)); l.visible = S.ping > 0 && S.ping < 1 && k > 0 && k < 1;
      var r = 0.06 + k * (small ? 0.8 : 1.6); l.scale.set(r, r, 1); l.material.uniforms.uOpacity.value = (1 - k) * 0.9;
    });
    G.beacon.material.color.setHex(S.mark > 0.5 ? 0x39d98a : 0xffb02e);
    // uniforms
    var u = G.wm.uniforms;
    u.uTime.value = wall; u.uAmp.value = Math.max(0.04, S.amp + 0.9 * Math.sin(Math.PI * S.pulse)); u.uTint.value = S.tint;
    var sh = S.shock > 0 && S.shock < 1;
    U.uShockR.value = S.shock * P.thMax * 1.1; U.uShockAmp.value = sh ? 1.3 * Math.pow(1 - S.shock, 0.7) : 0;
    G.pm.uniforms.uFlash.value = S.flash;
    mouse.x += (mouse.tx - mouse.x) * 0.12; mouse.y += (mouse.ty - mouse.y) * 0.12; mouse.on += (mouse.ton - mouse.on) * 0.08;
    u.uMouse.value.set(mouse.x, mouse.y); u.uMouseOn.value = mouse.on;
    cam.position.x = mouse.x * 0.02 * mouse.on + (Math.random() - 0.5) * 0.03 * S.shake; cam.position.y = mouse.y * 0.012 * mouse.on + (Math.random() - 0.5) * 0.03 * S.shake;
    cam.lookAt(cam.position.x * 0.2, cam.position.y * 0.2, 0);
    renderer.render(scene3, cam);
    placeLabel(p);
  }

  /* label attached to the signal: Incoming call, No answer, Caught */
  function placeLabel(p) {
    if (!label) return;
    var key = labelKeyAt(clock.t);
    var show = key !== "" && S.a > 0.2;
    if (label.hidden === show) label.hidden = !show;
    if (!show) { lastLabel = null; return; }
    if (key !== lastLabel) { lastLabel = key; label.className = "sig-label " + key; label.innerHTML = LABEL[key]; }
    var px = (p.x / aspect * 0.5 + 0.5) * W, py = (0.5 - p.y / 2) * H;
    var sx = (P.st.x / aspect * 0.5 + 0.5) * W, sy = (0.5 - P.st.y / 2) * H;
    var lw = label.offsetWidth || 150, lh = label.offsetHeight || 20, hs = (small ? 46 : 60) + (key === "caught" ? (small ? 64 : 70) * Math.min(1, S.flash + (clock.t < T.land ? 0.45 : 0)) : 0);
    // push the label out along the line station -> signal, so beam, reticle and rings stay clear of it
    var dx = px - sx, dy = py - sy, dl = Math.sqrt(dx * dx + dy * dy) || 1; dx /= dl; dy /= dl;
    if (dy > -0.25) { dy = -0.6; dx = dx >= 0 ? 0.8 : -0.8; }     // never below the signal
    var cx = px + dx * (hs + lw * 0.5 * Math.abs(dx)), cy = py + dy * (hs + lh * 0.5 + 6);
    var x = cx - lw / 2, y = cy - lh / 2;
    x = Math.min(Math.max(8, x), W - lw - 8);
    var sb = P.stages; y = Math.max(sb ? sb.b + 14 : 8, y);
    var c = P.copy;
    if (c && x < c.r + 12 && x + lw > c.l && y < c.b + 12 && y + lh > c.t) x = c.r + 12;
    label.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
  }

  function applyTime(t) {
    tl.time(Math.min(Math.max(t, 0), TOTAL));
    setStage(stageAt(t));
    hero.classList.toggle("is-playing", t >= T.land);
  }
  function tick(now) {
    raf = 0; if (!running) return;
    var dt = Math.min(0.1, (now - clock.last) / 1000); clock.last = now; clock.wall += dt; frame++;
    if (clock.play) {
      clock.t += dt; if (clock.t >= TOTAL) { clock.t = TOTAL; clock.play = false; }
      applyTime(clock.t);
    }
    sim(dt);
    var drew = !(small && !clock.play && (frame & 1));
    if (drew) draw(clock.wall);
    if (perfOn && drew) watchFps(now);
    raf = requestAnimationFrame(tick);
  }
  /* frame-rate guard: under 45fps -> fewer particles and lower pixel ratio, then the still */
  var perfOn = !/[?&]noperf/.test(location.search) && freeze === null;
  /* Steps: 1) pixel ratio 1 and half the wave, 2) pixel ratio 0.85 and a quarter, 3) the still version.
     Frames are not counted for the first 2 seconds after (re)starting, after the tab was hidden or lost focus,
     or after any frame gap over 250ms (a stall, not a rendering speed). */
  perf.hold = 0;
  function holdFps(ms) { perf.hold = performance.now() + (ms || 2000); perf.t0 = 0; perf.frames = 0; perf.low = 0; }
  function watchFps(now) {
    if (now < perf.hold || document.hidden || (document.hasFocus && !document.hasFocus())) { perf.t0 = 0; perf.frames = 0; perf.last = 0; if (!document.hidden && now >= perf.hold) perf.hold = now + 500; return; }
    if (perf.last && now - perf.last > 250) { perf.t0 = 0; perf.frames = 0; }
    perf.last = now;
    if (!perf.t0) { perf.t0 = now; perf.frames = 0; return; }
    perf.frames++;
    var el = now - perf.t0;
    if (el < 1500) return;
    perf.fps = perf.frames / el * 1000; perf.t0 = now; perf.frames = 0;
    window.__heroFps = Math.round(perf.fps);
    if (perf.fps >= 45) { perf.low = 0; return; }
    if (++perf.low < (perf.fps < 24 ? 1 : 2)) return;
    holdFps(2000);
    if (perf.tier < 2) { perf.tier++; window.__heroTier = perf.tier; resize(); }
    else {
      window.__heroTier = 3; stop(); tl.progress(1); S.a = 0; goStatic();
      try { renderer.dispose(); } catch (e) {}
    }
  }
  function start() { if (running || !visible || document.hidden || window.__heroTier === 3) return; running = true; holdFps(2000); clock.last = performance.now(); raf = requestAnimationFrame(tick); }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
  function replay() { clock.t = 0; clock.play = true; started = true; clearParticles(); lastLabel = null; applyTime(0); hero.classList.remove("is-playing"); start(); }
  function seek(t) {   // deterministic render at time t (?freeze= and screenshots)
    clock.play = false; clearParticles(); frame = 0;
    for (var s = Math.max(0, t - 2.2); s <= t + 1e-6; s += 1 / 30) { clock.t = s; clock.wall = s; applyTime(s); sim(1 / 30); frame++; }
    clock.t = t; clock.wall = t; applyTime(t); draw(t);
  }

  function stepTo(t) { // continuous stepping for frame-by-frame capture (debug)
    clock.play = false; var s0 = clock.t;
    while (s0 < t - 1e-6) { s0 = Math.min(t, s0 + 1 / 60); clock.t = s0; clock.wall = s0; applyTime(s0); sim(1 / 60); frame++; }
    draw(clock.wall);
  }

  function resize() {
    var r = sceneEl.getBoundingClientRect(); W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    small = window.matchMedia("(max-width:1000px)").matches;
    dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2, DPRCAP[perf.tier]);
    aspect = W / H; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    cam.aspect = aspect; cam.updateProjectionMatrix(); build();
    applyTime(clock.t);
    if (!clock.play) draw(clock.wall);
  }

  function init() {
    BONE = new THREE.Color(0xece6d8); RED = new THREE.Color(0xff4d3a); AMBER = new THREE.Color(0xffb02e); GREEN = new THREE.Color(0x39d98a); col = new THREE.Color();
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: CFG.aa, alpha: true, powerPreference: CFG.power, preserveDrawingBuffer: freeze !== null });
    renderer.setClearColor(0x0a0a09, 1);
    renderer.debug.checkShaderErrors = false;   // lets shaders compile without blocking the main thread
    scene3 = new THREE.Scene();
    cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(0, 0, 1 / Math.tan(15 * Math.PI / 180));
    var sync = (freeze !== null && !isNaN(freeze));
    if (sync) { resize(); ready = true; finishInit(); return; }
    // set up in separate tasks, one per step, so no single frame carries all of it (compile, bake, first draw)
    var later = function (fn) { requestAnimationFrame(function () { setTimeout(fn, 0); }); };
    var par = renderer.compileAsync && renderer.extensions.has("KHR_parallel_shader_compile");
    ensureBake();
    later(function () {
      (par ? renderer.compileAsync(bakeScene, bakeCam).catch(function () {}) : Promise.resolve()).then(function () {
        resize();                                   // builds the scene and bakes the planet texture
        later(function () {
          var kids = G.root.children.slice(), warm = function (i) {      // one program per task: no frame carries every compile
            if (i >= kids.length) { ready = true; draw(clock.wall); later(finishInit); return; }
            if (par) { warm(i + 1); return; }
            var hid = []; kids[i].traverse(function (o) { if (!o.visible) { hid.push(o); o.visible = true; } });   // hidden objects (head, beam, rings) compile now, not mid-animation
            try { renderer.compile(kids[i], cam, scene3); } catch (e) {}
            hid.forEach(function (o) { o.visible = false; });
            later(function () { warm(i + 1); });
          };
          if (par) { renderer.compileAsync(scene3, cam).catch(function () {}).then(function () { warm(kids.length); }); } else warm(0);
        });
      });
    });
  }

  function finishInit() {
    if (window.ResizeObserver) { new ResizeObserver(function () { var r = sceneEl.getBoundingClientRect(); if (Math.round(r.width) === W && Math.round(r.height) === H) return; resize(); }).observe(sceneEl); } else window.addEventListener("resize", resize);
    if (finePointer) {
      window.addEventListener("pointermove", function (e) {
        var r = sceneEl.getBoundingClientRect(), inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        mouse.ton = inside ? 1 : 0; if (inside) { mouse.tx = ((e.clientX - r.left) / r.width * 2 - 1) * aspect; mouse.ty = 1 - (e.clientY - r.top) / r.height * 2; }
      }, { passive: true });
    }
    Array.prototype.forEach.call(missBtns, function (b) { b.addEventListener("click", replay); });
    window.heroSeek = seek; window.heroStepTo = stepTo;
    window.__heroBench = function (n) {   // test hook: average milliseconds to draw one frame, waiting for the GPU to finish
      stop(); var gl = renderer.getContext(), px = new Uint8Array(4); draw(clock.wall); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      var t0 = performance.now(); for (var i = 0; i < n; i++) { draw(clock.wall + i / 60); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
      return (performance.now() - t0) / n;
    };
    if (freeze !== null && !isNaN(freeze)) { hero.classList.add("is-live"); seek(freeze); window.__heroReady = true; return; }
    applyTime(0); draw(0);
    // the still stays until a real frame is on the canvas, then the canvas fades in over it (no jump)
    requestAnimationFrame(function () { hero.classList.add("is-live"); });
    if ("IntersectionObserver" in window) {
      // render only while visible; begin the sequence once at least half of the scene is on screen
      new IntersectionObserver(function (es) {
        var e = es[0]; visible = e.isIntersecting; visible ? start() : stop();
        if (!started && e.intersectionRatio >= 0.5) { started = true; clock.t = 0; clock.play = true; start(); }
      }, { threshold: [0, 0.25, 0.5, 0.75, 1] }).observe(sceneEl);
    } else { started = true; clock.play = true; start(); }
    document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); holdFps(2000); });
    window.addEventListener("blur", function () { holdFps(2000); }); window.addEventListener("focus", function () { holdFps(2000); });
    window.__heroReady = true;
  }

  /* 3D could not start: jump the timeline to its end first, or the message card stays clipped and invisible */
  function fail() { tl.progress(1); goStatic(); }
  function load() { import("/vendor/three.module.min.js?v=3e690ac7").then(function (m) { THREE = m; try { init(); } catch (e) { fail(); } }).catch(fail); }
  function whenIdle() {
    if ("requestIdleCallback" in window) requestIdleCallback(load, { timeout: 1500 }); else setTimeout(load, 200);
  }
  if (freeze !== null) load();
  else if (small && "IntersectionObserver" in window) {
    // phones: the still is the first screen. Load three.js on the first scroll/touch, when half the scene is
    // visible. A visitor who never moves just sees the still.
    var gated = false;
    var go = function () {
      if (gated) return; gated = true; gate.disconnect();
      ["scroll", "touchstart", "pointerdown", "keydown"].forEach(function (e) { window.removeEventListener(e, go); });
      whenIdle();
    };
    var gate = new IntersectionObserver(function (es) { if (es[0].intersectionRatio >= 0.5) go(); }, { threshold: [0, 0.5] });
        window.addEventListener("load", function () {
      gate.observe(sceneEl);
      ["scroll", "touchstart", "pointerdown", "keydown"].forEach(function (e) { window.addEventListener(e, go, { passive: true }); });
    });
  } else window.addEventListener("load", whenIdle);
})();

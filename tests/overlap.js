/* Overlap check. Fails (exit 1) if, at any scroll position tested, two sections overlap on screen, or two text
   blocks inside "How it works" overlap (page text, the scene's own labels, message bubbles).

     npm i playwright            (once, anywhere; this file has no other dependency)
     BASE=http://127.0.0.1:8765 node tests/overlap.js            # the five desktop sizes
     BASE=... SIZES=1440x900 node tests/overlap.js               # just one

   "?noperf" turns off the frame-rate guard, which would otherwise switch software-rendered test browsers to the still. */
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://127.0.0.1:8765";
const SIZES = (process.env.SIZES || "1280x720,1366x768,1440x900,1840x910,1920x1080").split(",").map(s => s.split("x").map(Number));
const ARGS = ["--use-angle=swiftshader", "--use-gl=angle", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

/* runs in the page: returns a list of problems at the current scroll position */
function inPage() {
  const out = [], vis = r => ({ l: r.left, t: r.top, r: r.right, b: r.bottom });
  const hit = (a, b, m = 2) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > m && Math.min(a.b, b.b) - Math.max(a.t, b.t) > m;
  const sections = [...document.querySelectorAll("main>section")];
  const boxes = sections.map(s => {
    let el = s; if (s.id === "system" && s.classList.contains("pinned")) el = s.querySelector(".how-pin");
    const r = el.getBoundingClientRect(); return { n: s.id || s.className, ...vis(r) };
  });
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (hit(boxes[i], boxes[j])) out.push(`sections overlap: ${boxes[i].n} [${Math.round(boxes[i].t)},${Math.round(boxes[i].b)}] / ${boxes[j].n} [${Math.round(boxes[j].t)},${Math.round(boxes[j].b)}] y=${Math.round(scrollY)}`);
  const sys = document.getElementById("system"), pinned = sys.classList.contains("pinned");
  const q = (sel, root) => [...(root || sys).querySelectorAll(sel)];
  const act = q(".how-step").filter(s => !pinned || s.classList.contains("on"));
  const els = [...q(".how-top h2"), ...q(".how-top .lede"), ...q(".how-track span")];
  act.forEach(s => els.push(...q("h3", s), ...q(".how-text>p", s), ...q("li", s), ...q(".how-vis>*", s)));
  const items = els.map(e => ({ n: (e.tagName + "." + e.className + " " + e.textContent.trim().slice(0, 24)).trim(), ...vis(e.getBoundingClientRect()) })).filter(x => x.r - x.l > 1 && x.b - x.t > 1);
  const sceneOn = pinned && (window.__howLabels || []).length;
  if (sceneOn) {
    const c = sys.querySelector("#howScene").getBoundingClientRect();
    window.__howLabels.forEach(L => items.push({ n: "scene " + (L.t || L.k), l: c.left + L.x, t: c.top + L.y, r: c.left + L.x + L.w, b: c.top + L.y + L.h }));
  }
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) if (hit(items[i], items[j])) out.push(`text overlap: "${items[i].n}" / "${items[j].n}"`);
  /* the pinned scene must be inside the viewport */
  if (pinned) { const p = sys.querySelector(".how-pin").getBoundingClientRect(); if (p.top > 2 && p.top < innerHeight && sys.getBoundingClientRect().top < -2) out.push("pin detached"); }
  return out;
}

(async () => {
  const browser = await chromium.launch({ args: ARGS });
  let fails = 0, checks = 0;
  const report = (tag, probs) => { checks++; if (probs.length) { fails++; console.log("FAIL", tag, [...new Set(probs)].slice(0, 4).join(" | ")); } };
  for (const [W, H] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H } }), page = await ctx.newPage();
    const errs = []; page.on("pageerror", e => errs.push(e.message));
    const tag = s => `${W}x${H} ${s}`, wait = ms => page.waitForTimeout(ms);
    const chk = async s => { let pr = await page.evaluate(inPage); if (pr.length) { await wait(1600); pr = await page.evaluate(inPage); } report(tag(s), pr); };   // one retry: software rendering is slow to catch up
    const total = () => page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const to = y => page.evaluate(y => window.scrollTo({ top: y, behavior: "instant" }), y);
    const state = () => page.evaluate(() => (window.__howState ? window.__howState() : {}));
    const load = async url => { await page.goto(BASE + url); await wait(2200); };

    await load("/?noperf"); const mode = (await state()).pinned ? "pinned" : "stacked";
    // slow scroll down and back up, then fast scroll
    const T = await total();
    for (let y = 0; y <= T; y += 140) { await to(y); await wait(25); await chk("slow down y=" + y); }
    for (let y = T; y >= 0; y -= 140) { await to(y); await wait(25); await chk("slow up y=" + y); }
    for (const f of [0.31, 0.78, 0.12, 0.95, 0.4, 0.02, 0.66, 1]) { await to(Math.round(T * f)); await wait(10); await chk("fast " + f); await wait(250); await chk("fast settled " + f); }
    // every menu link, from the top and from the bottom
    const hrefs = await page.evaluate(() => [...document.querySelectorAll("#navLinks a")].map(a => a.getAttribute("href")));
    for (const from of ["top", "bottom"]) for (const h of hrefs) {
      await to(from === "top" ? 0 : await total()); await wait(150);
      await page.click(`#navLinks a[href="${h}"]`); await wait(500);
      await chk(`menu ${h} from ${from}`);
      const off = await page.evaluate(h => { const t = document.querySelector(h); return t ? Math.round(t.getBoundingClientRect().top) : null; }, h);
      if (off === null || off > 160 || off < -40) report(tag(`menu ${h} from ${from} lands`), [`target top at ${off}px`]);
    }
    // loading straight onto a section
    for (const h of ["#command", "#pricing", "#system", "#industries"]) {
      await load("/?noperf" + h); await chk("direct " + h);
      const off = await page.evaluate(h => Math.round(document.querySelector(h).getBoundingClientRect().top), h);
      if (off > 160 || off < -40) report(tag("direct " + h + " lands"), ["target top at " + off + "px"]);
    }
    // reload halfway through the pinned scene
    if (mode === "pinned") {
      await load("/?noperf"); const top = await page.evaluate(() => document.getElementById("system").getBoundingClientRect().top + scrollY);
      for (const f of [0.35, 0.8]) { await to(Math.round(top + f * H * 2.4)); await wait(400); await page.reload(); await wait(2400); await chk("reload mid-scene " + f); }
      // resize while inside the scene
      await to(Math.round(top + 0.5 * H * 2.4)); await wait(300);
      for (const [w2, h2] of [[W - 160, H - 60], [W + 100, H + 80], [W, H]]) { await page.setViewportSize({ width: w2, height: h2 }); await wait(700); await chk(`resize ${w2}x${h2}`); }
    }
    console.log(`${W}x${H}: ${mode}${errs.length ? "  page errors: " + errs.join("; ") : ""}`);
    if (errs.length) fails++;
    await ctx.close();
  }
  await browser.close();
  console.log(`${checks} checks, ${fails} failing`);
  process.exit(fails ? 1 : 0);
})();

/* WCAG AA contrast check, computed from the page itself: every visible piece of text against the colour it
   actually sits on (the nearest opaque backgrounds composited, the calculator overlay, and the how-it-works
   plates). "How it works" is sampled at 13 points of its scroll so the middle of the night-to-day change is
   covered, and so are the scene's own labels. Fails (exit 1) below 4.5:1, or 3:1 for large text.

     npm i playwright
     BASE=http://127.0.0.1:8765 node tests/contrast.js                  # 1440x900 and 390x844
     PAGES=/privacy.html,/terms.html node tests/contrast.js             # other pages
*/
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://127.0.0.1:8765";
const PAGES = (process.env.PAGES || "/").split(",");
const SIZES = (process.env.SIZES || "1440x900,390x844").split(",").map(s => s.split("x").map(Number));
const ARGS = ["--use-angle=swiftshader", "--use-gl=angle", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];

function inPage() {
  const cx = document.createElement("canvas").getContext("2d");
  const parse = c => { cx.fillStyle = "#000"; cx.fillStyle = c; const v = cx.fillStyle; if (v[0] === "#") return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), 1]; const m = v.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2], m[3] == null ? 1 : m[3]]; };
  const over = (f, b) => { const a = f[3]; return [f[0] * a + b[0] * (1 - a), f[1] * a + b[1] * (1 - a), f[2] * a + b[2] * (1 - a), 1]; };
  const lum = c => { const l = c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const bgOf = el => {
    const chain = []; for (let e = el; e; e = e.parentElement) chain.push(e);
    let base = [255, 255, 255, 1];
    const layers = [];
    for (const e of chain) {
      const cs = getComputedStyle(e), bg = parse(cs.backgroundColor);
      if (bg[3] > 0) layers.push(bg);
      if (e.classList && e.classList.contains("panel") && e.classList.contains("calc")) layers.push([10, 10, 9, 0.84]);   // the dark wash over the calculator grid
      if (bg[3] >= 1) break;
    }
    for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base);
    return base;
  };
  const out = [], seen = new Set();
  const vis = el => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) return false; for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity < 0.05) return false; } return true; };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) {
    const t = n.nodeValue.trim(); if (!t) continue; const el = n.parentElement;
    if (!el || ["SCRIPT", "STYLE", "NOSCRIPT", "OPTION"].includes(el.tagName) || el.closest(".sr-only,[aria-hidden=true],.hero-scene,canvas,svg")) continue;
    if (!vis(el) || seen.has(el)) continue; seen.add(el);
    const cs = getComputedStyle(el), fg = parse(cs.color), bg = bgOf(el), f = over(fg, bg), px = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700;
    const large = px >= 24 || (px >= 18.66 && bold), need = large ? 3 : 4.5, r = ratio(f, bg);
    if (r < need - 0.005) out.push({ what: (el.tagName.toLowerCase() + "." + (el.className && el.className.baseVal === undefined ? el.className : "") + " “" + t.slice(0, 28) + "”"), r: +r.toFixed(2), need, fg: cs.color, bg: "rgb(" + bg.slice(0, 3).map(Math.round) + ")" });
  }
  // placeholders
  document.querySelectorAll("input[placeholder],textarea[placeholder]").forEach(el => { if (!vis(el)) return; const c = parse(getComputedStyle(el, "::placeholder").color), bg = bgOf(el), r = ratio(over(c, bg), bg); if (r < 4.5) out.push({ what: "placeholder " + el.id, r: +r.toFixed(2), need: 4.5 }); });
  // the scene's drawn labels carry their own colours
  (window.__howLabels || []).filter(L => L.k === "label" && L.fg).forEach(L => { const r = ratio(parse(L.fg), parse(L.bg)); if (r < 4.5) out.push({ what: "scene label " + L.t, r: +r.toFixed(2), need: 4.5, fg: L.fg, bg: L.bg }); });
  return out;
}

(async () => {
  const browser = await chromium.launch({ args: ARGS });
  let fails = 0, checks = 0;
  for (const pg of PAGES) for (const [W, H] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H } }), page = await ctx.newPage();
    await page.goto(BASE + pg + (pg.includes("?") ? "" : "?noperf")); await page.waitForTimeout(2200);
    if (process.env.SELFTEST) await page.addStyleTag({ content: "#pricing h2{color:#ffb02e!important} #math .lede{color:#2a2a28!important}" });   // proves the checker can fail
    const run = async tag => { checks++; const bad = await page.evaluate(inPage); if (bad.length) { fails++; console.log(`FAIL ${pg} ${W}x${H} ${tag}`); bad.slice(0, 6).forEach(b => console.log("   ", JSON.stringify(b))); } };
    const T = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const step = Math.round(H * 0.7);
    for (let y = 0; y <= T + step; y += step) { await page.evaluate(y => window.scrollTo({ top: Math.min(y, document.documentElement.scrollHeight), behavior: "instant" }), y); await page.waitForTimeout(350); await run("y=" + y); }
    const info = await page.evaluate(() => { const s = document.getElementById("system"); return s && s.classList.contains("pinned") ? { top: s.getBoundingClientRect().top + scrollY } : null; });
    if (info && !process.env.QUICK) for (let i = 0; i <= 12; i++) { const p = i / 12; await page.evaluate(y => window.scrollTo({ top: y, behavior: "instant" }), Math.round(info.top + p * H * 2.4)); await page.waitForTimeout(900); await run("how p=" + p.toFixed(2)); }
    await ctx.close();
  }
  await browser.close();
  console.log(`${checks} checks, ${fails} failing`);
  if (process.env.SELFTEST) { console.log(fails ? "self-test ok: the checker caught the planted failures" : "SELF-TEST FAILED: planted failures were not caught"); process.exit(fails ? 0 : 1); }
  process.exit(fails ? 1 : 0);
})();

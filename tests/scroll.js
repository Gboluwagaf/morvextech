/* Scrolling checks. Fails (exit 1) if:
   1. the page does not follow the scroll position (something holds or takes over scrolling), or any section stays still
      while the page scrolls (the menu bar, signal line and the industry picture are allowed to);
   2. the page background changes between dark and light more than once before the footer;
   3. the menu bar does not change colour exactly at the sunrise band, or flickers when scrolling back and forth across it.
   Env: BASE (default http://127.0.0.1:8765), SIZES (default 390x844,1366x768,1440x900,1840x910). */
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://127.0.0.1:8765";
const SIZES = (process.env.SIZES || "390x844,1366x768,1440x900,1840x910").split(",").map(s => s.split("x").map(Number));
const ARGS = ["--use-angle=swiftshader", "--use-gl=angle", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
(async () => {
  const browser = await chromium.launch({ args: ARGS }); let fails = 0, checks = 0;
  const report = (tag, probs) => { checks++; if (probs.length) { fails++; console.log("FAIL", tag, [...new Set(probs)].slice(0, 5).join(" | ")); } };
  for (const [W, H] of SIZES) {
    const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
    await page.goto(BASE + "/?noperf"); await page.waitForTimeout(3500);
    const tag = s => `${W}x${H} ${s}`;
    // 1. small steps down the whole page
    const T = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const sample = () => page.evaluate(() => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => {
      const els = [...document.querySelectorAll("main>section, .sunrise, footer, main h2, main h3, .how-text, .how-vis, .voice-ex, .price-card, form")].filter(e => !e.closest(".ind-panel"));
      const held = [...document.querySelectorAll("body *")].filter(e => { const c = getComputedStyle(e); return (c.position === "fixed" || c.position === "sticky") && !e.closest("header, .rail, .ind-panel, #navLinks, [data-fps]") && e.getBoundingClientRect().height > 0 && e.getBoundingClientRect().bottom > 0 && e.getBoundingClientRect().top < innerHeight; }).map(e => (e.id || e.className || e.tagName) + "");
      res({ y: scrollY, h: document.documentElement.scrollHeight, held, t: els.map((e, i) => [(e.id || e.className.split(" ")[0] || e.tagName) + "#" + i + ":" + e.textContent.trim().slice(0, 18), e.getBoundingClientRect().top, e.getBoundingClientRect().bottom]) });
    }))));
    const probs = [], still = {}; let prev = await sample(), held = 0, n = 0;
    for (let y = 0; y <= T; y += 48) {
      await page.evaluate(y => window.scrollTo({ top: y, behavior: "instant" }), y);
      const cur = await sample(); n++;
      if (Math.abs(cur.y - y) > 2 && y <= T - 2) { held++; probs.push(`scroll position ${Math.round(cur.y)} after asking for ${y}`); }
      if (cur.h === prev.h && cur.y !== prev.y && cur.t.length === prev.t.length) cur.t.forEach((e, i) => {
        const dy = cur.y - prev.y, moved = e[1] - prev.t[i][1], visible = (e[1] < H && e[2] > 0) || (prev.t[i][1] < H && prev.t[i][2] > 0);
        if (visible && Math.abs(moved + dy) > 3) still[e[0]] = (still[e[0]] || 0) + 1;
      });
      cur.held.forEach(h => probs.push(`pinned/fixed element in view: ${h}`));
      prev = cur;
    }
    Object.keys(still).forEach(k => probs.push(`section "${k}" did not move with the page (${still[k]} steps)`));
    report(tag(`scroll follows the page, ${n} steps`), probs);
    // 2. dark/light sequence before the footer
    const seq = await page.evaluate(() => {
      const lum = c => { const m = c.match(/[\d.]+/g).map(Number); return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
      const bg = e => { for (; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c && !/rgba?\(.*,\s*0\)$/.test(c) && c !== "transparent") return c; } return "rgb(10,10,9)"; };
      return [...document.querySelectorAll("main>section, footer")].map(e => ({ n: e.id || e.className.split(" ")[0] || e.tagName, light: lum(bg(e)) > 0.5, foot: e.tagName === "FOOTER" }));
    });
    const before = seq.filter(x => !x.foot); let flips = 0; before.forEach((x, i) => { if (i && x.light !== before[i - 1].light) flips++; });
    report(tag("one dark-to-light change before the footer"), (flips === 1 && !before[0].light && before[before.length - 1].light && seq[seq.length - 1].foot && !seq[seq.length - 1].light) ? [] : [`${flips} changes: ` + seq.map(x => x.n + (x.light ? ":L" : ":D")).join(" ")]);
    // 3. the menu bar
    const place = d => page.evaluate(async d => { const e = document.getElementById("themeEdge"), mid = document.querySelector("header").offsetHeight / 2; window.scrollTo({ top: scrollY + e.getBoundingClientRect().top - mid - d, behavior: "instant" }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return document.querySelector("header").classList.contains("on-light"); }, d);
    const toggles = async seqs => { let last = await place(seqs[0]), n = 0; for (const d of seqs.slice(1)) { const v = await place(d); if (v !== last) n++; last = v; } return n; };
    const down = []; for (let d = 60; d >= -60; d -= 6) down.push(d);
    const wasLight = await place(60), onEdge = await place(-14), farAfter = await place(-60);
    report(tag("menu bar is dark above the band and light after it"), [wasLight ? "light before the band" : "", onEdge ? "" : "still dark just past the band", farAfter ? "" : "dark after the band"].filter(Boolean));
    const jitter = [14]; for (let i = 0; i < 24; i++) jitter.push(i % 2 ? 5 : -5);
    report(tag("menu bar does not flicker at the boundary"), (await toggles([-14, ...jitter.slice(1)])) <= 0 ? [] : ["toggled while jittering ±5px"]);
    report(tag("menu bar changes once going down and once coming back"), (await toggles([...down, ...down.slice().reverse()])) === 2 ? [] : ["unexpected number of changes"]);
    const fade = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("header")).transitionDuration) > 0);
    report(tag("menu bar colour change is a fade"), fade ? [] : ["no transition on the header"]);
    await page.close();
  }
  await browser.close(); console.log(`${checks} scrolling checks, ${fails} failing`); process.exit(fails ? 1 : 0);
})();

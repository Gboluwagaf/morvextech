/* The hero intro (headline, text, "Hear our AI answer" link, buttons, note) must not overlap the hero animation's own
   elements (the message card, the stage list, the Miss-a-call button on phones), and the menu must stay on one line from
   1024px up. Env: BASE, SIZES (default 390x844,1024x768,1280x720,1440x900). */
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://127.0.0.1:8765";
const SIZES = (process.env.SIZES || "360x740,390x844,768x1024,900x900,1024x768,1280x720,1440x900").split(",").map(s => s.split("x").map(Number));
const ARGS = ["--use-angle=swiftshader", "--use-gl=angle", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
(async () => {
  const browser = await chromium.launch({ args: ARGS }); let fails = 0, checks = 0;
  for (const [W, H] of SIZES) for (const t of [0.5, 8.4]) {
    const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
    await page.goto(BASE + `/?noperf&freeze=${t}`); await page.waitForFunction("window.__heroReady===true", null, { timeout: 60000 }).catch(() => {}); await page.waitForTimeout(1200);
    const probs = await page.evaluate(() => {
      const R = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
      const copy = [".hero h1 span", ".hero-sub", ".hero-voice a", ".hero-ctas > *", ".hero-note"].flatMap(s => [...document.querySelectorAll(s)]).filter(e => e.getClientRects().length).map(e => { const rg = document.createRange(); rg.selectNodeContents(e); const r = (e.matches("a,button,.btn") ? e.getBoundingClientRect() : rg.getBoundingClientRect()); return { n: (e.className || e.tagName) + " " + e.textContent.trim().slice(0, 18), l: r.left, t: r.top, r: r.right, b: r.bottom }; });
      const anim = [".hero-right", ".stages", ".miss-scene", ".sig-label"].flatMap(s => [...document.querySelectorAll(s)]).filter(e => { const c = getComputedStyle(e); return c.display !== "none" && c.visibility !== "hidden" && e.hidden !== true && e.getBoundingClientRect().width > 0; }).map(e => ({ n: e.className, ...R(e) }));
      const out = [], m = 2;
      copy.forEach(a => anim.forEach(b => { if (Math.min(a.r, b.r) - Math.max(a.l, b.l) > m && Math.min(a.b, b.b) - Math.max(a.t, b.t) > m) out.push(`"${a.n}" overlaps ${b.n}`); }));
      return out;
    });
    checks++; if (probs.length) { fails++; console.log("FAIL", `${W}x${H} t=${t}`, probs.slice(0, 4).join(" | ")); }
    if (t === 8.4 && W <= 900) {
      // on phones and tablets the "Hear our AI answer" link sits below the buttons, above the animation, in line with the headline
      const g = await page.evaluate(() => {
        const R = s => document.querySelector(s).getBoundingClientRect(), a = R(".hero-voice a"), ctas = R(".hero-ctas"), scene = R(".hero-scene"), h1 = R(".hero h1"), btn = R(".hero-ctas > *");
        return { below: a.top >= ctas.bottom - 1, above: a.bottom <= scene.top + 1, left: Math.abs(a.left - h1.left), btnLeft: Math.abs(btn.left - h1.left), inside: a.right <= innerWidth - 8 };
      });
      const bad = [!g.below && "link is not below the buttons", !g.above && "link is not above the animation", g.left > 1 && `link is ${Math.round(g.left)}px off the headline's left edge`, !g.inside && "link runs off the right edge"].filter(Boolean);
      checks++; if (bad.length) { fails++; console.log("FAIL", `${W}x${H} hero voice link position:`, bad.join(" | ")); }
    }
    if (t === 8.4) {
      const nav = await page.evaluate(() => { const links = [...document.querySelectorAll("#navLinks a")]; const tops = new Set(links.map(a => Math.round(a.getBoundingClientRect().top))); const cta = document.querySelector(".nav-cta").getBoundingClientRect(); return { visible: getComputedStyle(document.querySelector("#navLinks")).position !== "fixed", rows: tops.size, ctaRight: cta.right, ox: document.documentElement.scrollWidth - innerWidth }; });
      if (W >= 1024) { checks++; if (nav.rows !== 1 || nav.ox > 0 || nav.ctaRight > W) { fails++; console.log("FAIL", `${W}x${H} menu on one line`, JSON.stringify(nav)); } }
    }
    await page.close();
  }
  await browser.close(); console.log(`${checks} hero checks, ${fails} failing`); process.exit(fails ? 1 : 0);
})();

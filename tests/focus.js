/* Keyboard check. Tabs through the whole page (menu open on phones is not needed; the page's own links, buttons and
   fields) and fails (exit 1) if any element that takes focus has no visible focus outline, or if focus gets stuck.
   Env: BASE, SIZES (default 1440x900,390x844). */
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://127.0.0.1:8765";
const SIZES = (process.env.SIZES || "1440x900,390x844").split(",").map(s => s.split("x").map(Number));
const ARGS = ["--use-angle=swiftshader", "--use-gl=angle", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
(async () => {
  const browser = await chromium.launch({ args: ARGS }); let fails = 0, checks = 0;
  for (const [W, H] of SIZES) {
    const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
    await page.goto(BASE + "/?noperf"); await page.waitForTimeout(2500);
    const total = await page.evaluate(() => [...document.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]:not([tabindex="-1"])')].filter(e => !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility !== "hidden").length);
    const seen = new Set(), bad = [], none = [];
    for (let i = 0; i < total + 30; i++) {
      await page.keyboard.press("Tab");
      const r = await page.evaluate(() => {
        const e = document.activeElement; if (!e || e === document.body) return null;
        if (!e.dataset.fseen) e.dataset.fseen = String(++window.__fn || (window.__fn = 1));
        const c = getComputedStyle(e), rect = e.getBoundingClientRect();
        const outline = c.outlineStyle !== "none" && parseFloat(c.outlineWidth) > 0 && c.outlineColor !== "rgba(0, 0, 0, 0)";
        const ring = c.boxShadow && c.boxShadow !== "none";
        return { k: e.dataset.fseen + ":" + e.tagName + "#" + e.id + "." + String(e.className).slice(0, 24) + "|" + (e.textContent || e.name || "").trim().slice(0, 24), ok: outline || ring, hidden: rect.width === 0 || rect.height === 0 };
      });
      if (!r) continue; if (seen.has(r.k)) { if (seen.size > total - 4) break; continue; } seen.add(r.k);
      if (!r.ok) bad.push(r.k);
    }
    checks++; if (bad.length) { fails++; console.log("FAIL", `${W}x${H} no visible focus outline:`, bad.slice(0, 6).join(" | ")); }
    checks++; if (seen.size < total * 0.9) { fails++; console.log("FAIL", `${W}x${H} tab reached only ${seen.size} of ${total} focusable items`); }
    console.log(`${W}x${H}: tabbed through ${seen.size} of ${total} focusable items`);
    await page.close();
  }
  await browser.close(); console.log(`${checks} keyboard checks, ${fails} failing`); process.exit(fails ? 1 : 0);
})();

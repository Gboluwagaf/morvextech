/* Every menu link must still be in the right place 4 seconds after it is clicked (no late layout shift).
   Env: BASE (default http://127.0.0.1:8765), SIZES ("390x844,1280x720,..."). Exit code 1 on any failure. */
const { chromium } = require("playwright");
const BASE = process.env.BASE || "http://127.0.0.1:8765";
const SIZES = (process.env.SIZES || "390x844,1280x720,1366x768,1440x900,1840x910,1920x1080").split(",").map(s => s.split("x").map(Number));
const ARGS = ["--use-angle=swiftshader", "--use-gl=angle", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
(async () => {
  const browser = await chromium.launch({ args: ARGS }); let fails = 0, checks = 0;
  for (const [W, H] of SIZES) {
    const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
    await page.goto(BASE + "/?noperf"); await page.waitForTimeout(3000);
    const hrefs = await page.evaluate(() => [...document.querySelectorAll("#navLinks a")].map(a => a.getAttribute("href")).filter(h => h && h[0] === "#"));
    for (const from of ["top", "bottom"]) for (const h of hrefs) {
      await page.evaluate(f => window.scrollTo({ top: f === "top" ? 0 : document.documentElement.scrollHeight, behavior: "instant" }), from); await page.waitForTimeout(300);
      if (W < 900) await page.click("#navToggle");
      await page.click(`#navLinks a[href="${h}"]`);
      const top = () => page.evaluate(h => Math.round(document.querySelector(h).getBoundingClientRect().top), h);
      await page.waitForTimeout(600); const a = await top(); await page.waitForTimeout(4000); const b = await top();
      checks++; const moved = Math.abs(b - a), off = b > 160 || b < -40;
      if (moved > 3 || off) { fails++; console.log(`FAIL ${W}x${H} ${h} from ${from}: at 0.6s ${a}px, at 4.6s ${b}px (moved ${moved}px)`); }
    }
    await page.close();
  }
  console.log(`${checks} menu checks, ${fails} failing`); await browser.close(); process.exit(fails ? 1 : 0);
})();

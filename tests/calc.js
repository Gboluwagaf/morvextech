/* The calculator's starting numbers in index.html (what shows before any script runs) must equal what the script
   calculates from the default sliders. Fails and lists the differences otherwise. Env: BASE (default http://127.0.0.1:8765). */
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const BASE = process.env.BASE || "http://127.0.0.1:8765";
(async () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const grab = id => { const m = html.match(new RegExp('id="' + id + '"[^>]*>([^<]*)')); return m ? m[1].trim() : null; };
  const stat = { monthlyLoss: grab("monthlyLoss"), yearlyLoss: grab("yearlyLoss"), breakeven: grab("breakeven") };
  const browser = await chromium.launch(); const page = await browser.newPage();
  await page.goto(BASE + "/?noperf"); await page.waitForTimeout(1500);
  const live = await page.evaluate(() => ({ monthlyLoss: document.getElementById("monthlyLoss").firstChild.textContent.trim(), yearlyLoss: document.getElementById("yearlyLoss").textContent.trim(), breakeven: document.getElementById("breakeven").textContent.trim() }));
  await browser.close(); let fails = 0;
  for (const k of Object.keys(stat)) { const ok = stat[k] === live[k]; if (!ok) fails++; console.log((ok ? "PASS " : "FAIL ") + k + ": in the HTML " + JSON.stringify(stat[k]) + ", calculated " + JSON.stringify(live[k])); }
  process.exit(fails ? 1 : 0);
})();

/* Every menu link must still be in the right place 4 seconds after it is clicked (no late layout shift). Also: the
   dashboard's moving card must not change the page height, and on phones the keyboard must go from the menu button into
   the menu links in order.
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
  // the dashboard card hops between columns; the page must not grow when it does (two columns across at 768px)
  for (const [W, H] of [[320, 640], [768, 1024], [900, 900], [1440, 900]]) {
    const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
    await page.goto(BASE + "/?noperf"); await page.waitForTimeout(3000);
    const height = () => page.evaluate(() => document.documentElement.scrollHeight);
    const before = await height();
    await page.evaluate(() => document.querySelector(".pipeline-wrap").scrollIntoView({ block: "start", behavior: "instant" })); await page.waitForTimeout(8000);
    const after = await height(), tag = await page.evaluate(() => document.querySelector("#landCard .tag").textContent);
    checks++; if (Math.abs(after - before) > 3 || tag !== "Booked") { fails++; console.log(`FAIL ${W}x${H} dashboard: page height ${before} -> ${after}, card says ${tag}`); }
    await page.close();
  }
  // resizing before, during and after the card's moves: the board keeps no leftover blank space and the page never grows
  for (const [from, to] of [[[768, 1024], [1024, 768]], [[800, 1280], [1280, 800]], [[820, 1180], [1180, 820]], [[768, 1366], [1366, 768]], [[1024, 768], [768, 1024]]]) {
    for (const when of ["before", "during", "after"]) {
      const page = await (await browser.newContext({ viewport: { width: from[0], height: from[1] } })).newPage();
      await page.goto(BASE + "/?noperf"); await page.waitForTimeout(3000);
      const show = () => page.evaluate(() => document.querySelector(".pipeline-wrap").scrollIntoView({ block: "start", behavior: "instant" }));
      const height = () => page.evaluate(() => document.documentElement.scrollHeight);
      const resize = async () => { await page.setViewportSize({ width: to[0], height: to[1] }); await page.waitForTimeout(600); };
      if (when === "before") await resize();
      let mid = null;
      await show();
      if (when === "during") { await page.waitForTimeout(2200); await resize(); await show(); }
      if (when !== "after") mid = await height();
      await page.waitForTimeout(7000);
      if (when === "after") { await resize(); mid = await height(); await page.waitForTimeout(1000); }
      const end = await height();
      const r = await page.evaluate(() => { const p = document.querySelector(".pipeline"), h = p.offsetHeight, keep = p.style.minHeight; p.style.minHeight = ""; const natural = p.offsetHeight; p.style.minHeight = keep; return { blank: h - natural, tag: document.querySelector("#landCard .tag").textContent }; });
      checks++; if (r.blank > 40 || Math.abs(end - mid) > 3 || r.tag !== "Booked") { fails++; console.log(`FAIL ${from.join("x")} -> ${to.join("x")} ${when}: ${r.blank}px blank in the board, page ${mid} -> ${end}, card says ${r.tag}`); }
      await page.close();
    }
  }
  // a focused menu link keeps focus when the window crosses between phone and desktop widths
  {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    await page.goto(BASE + "/?noperf"); await page.waitForTimeout(2500);
    await page.focus("#navToggle"); await page.keyboard.press("Enter"); await page.keyboard.press("Tab"); await page.keyboard.press("Tab");
    const at = () => page.evaluate(() => document.activeElement.getAttribute("href") || document.activeElement.tagName);
    const want = await at();
    await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(600);
    const wide = await at();
    checks++; if (wide !== want) { fails++; console.log(`FAIL menu focus after widening: was ${want}, now ${wide}`); }
    await page.close();
  }
  // phones: Tab goes from the open menu's toggle through the menu links in order, and Escape returns to the toggle
  for (const [W, H] of [[390, 844], [768, 1024]]) {
    const page = await (await browser.newContext({ viewport: { width: W, height: H } })).newPage();
    await page.goto(BASE + "/?noperf"); await page.waitForTimeout(2500);
    await page.focus("#navToggle"); await page.keyboard.press("Enter");
    const want = await page.evaluate(() => [...document.querySelectorAll("#navLinks a")].map(a => a.getAttribute("href"))), got = [];
    for (let i = 0; i < want.length; i++) { await page.keyboard.press("Tab"); got.push(await page.evaluate(() => document.activeElement.closest("#navLinks") ? document.activeElement.getAttribute("href") : "outside the menu")); }
    await page.keyboard.press("Escape");
    const end = await page.evaluate(() => document.activeElement.id + " " + document.activeElement.getAttribute("aria-expanded"));
    checks++; if (got.join() !== want.join() || end !== "navToggle false") { fails++; console.log(`FAIL ${W}x${H} menu keyboard order: ${got.join(" ")}; after Escape: ${end}`); }
    await page.close();
  }
  console.log(`${checks} menu checks, ${fails} failing`);await browser.close(); process.exit(fails ? 1 : 0);
})();

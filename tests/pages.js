/* Every page at all six widths: no sideways scroll, no console errors or outside requests, scrolling never holds,
   keyboard reaches everything, readable contrast; plus /book/. BASE=http://127.0.0.1:8765 node tests/pages.js */
const { assert, WIDTHS, open, overflow, test, run } = require("./helpers");

/* wheel down and back up; every turn must move the page until it reaches the end */
async function scrolls(page, width) {
  await page.mouse.move(Math.round(width / 2), 300);
  for (const dir of [1, -1]) {
    for (let i = 0; i < 200; i++) {
      const [y, max] = await page.evaluate(() => [scrollY, document.documentElement.scrollHeight - innerHeight]);
      if (dir > 0 ? y >= max - 1 : y <= 0) break;
      await page.mouse.wheel(0, dir * 400);
      await page.waitForFunction(v => Math.abs(scrollY - v) > 1, y, { timeout: 2000 }).catch(() => { throw new Error("scrolling held at " + y); });
      await page.waitForTimeout(30);
      assert.ok(i < 199, "never reached the end");
    }
  }
}
const contrast = page => page.evaluate(() => {
  const rgb = s => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = c => c.slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const behind = el => { for (; el; el = el.parentElement) { const c = rgb(getComputedStyle(el).backgroundColor); if (c.length === 3 || c[3] > 0) return c; } return [255, 255, 255]; };
  const low = [];
  document.querySelectorAll("body *").forEach(el => {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    if (!r.width || s.visibility === "hidden" || el.closest(".hp,.slot img,noscript")) return;
    const a = lum(rgb(s.color)), b = lum(behind(el)), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
    if (ratio < (large ? 3 : 4.5)) low.push(el.textContent.trim().slice(0, 30) + " " + ratio.toFixed(2));
  });
  return low;
});
/* Tab through the page: every control on screen is reached, in page order, with a visible focus ring */
async function keyboard(page) {
  const want = await page.evaluate(() => [...document.querySelectorAll('a[href],button,input,summary,[tabindex="0"]')].filter(e => e.getClientRects().length && !(e.tagName !== "SUMMARY" && e.closest("details:not([open])")) && !e.disabled && e.tabIndex >= 0 && getComputedStyle(e).visibility !== "hidden").map((e, i) => (e.dataset.t = i, String(i))));
  const got = [];
  for (let i = 0; i < want.length; i++) {
    await page.keyboard.press("Tab");
    const [t, ring, html] = await page.evaluate(() => { const e = document.activeElement; return [e.dataset.t, getComputedStyle(e).outlineStyle, e.outerHTML.slice(0, 80)]; });
    assert.ok(ring !== "none", "no focus ring on control " + t + " " + html);
    got.push(t);
  }
  assert.deepStrictEqual(got, want);
}

const prices = async page => (await page.locator(".plan .price").allInnerTexts()).map(s => s.replace(/\s+/g, " "));

run(async browser => {
  for (const width of WIDTHS) for (const path of ["/", "/privacy.html", "/terms.html", "/404.html", "/demo/", "/confirmed/"]) {
    await test(`${path} at ${width}: fits, scrolls freely, no errors, keyboard, contrast`, async () => {
      const t = await open(browser, { width, path }), { page } = t;
      assert.deepStrictEqual(await overflow(page), []);
      await scrolls(page, width);
      await page.evaluate(() => document.querySelectorAll("img").forEach(i => { i.loading = "eager"; }));
      await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth > 0));
      assert.strictEqual(await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check("16px Figtree") && [...document.fonts].some(f => f.family.includes("Figtree") && f.status === "loaded"); }), true, "Figtree not loaded");
      assert.deepStrictEqual(await contrast(page), []);
      if (path === "/") {
        for (const tab of [1, 2, 0]) { await page.click(`[data-tab="${tab}"]`); assert.strictEqual(await page.locator(`#chat-${tab}`).isVisible(), true); assert.deepStrictEqual(await overflow(page), []); }
        await page.click('.billing [data-billing="year"]');
        assert.deepStrictEqual(await prices(page), ["$390 a year", "$790 a year"]);
        await page.click('.billing [data-billing="month"]');
        assert.deepStrictEqual(await prices(page), ["$29 a month", "$59 a month"]);
        for (const s of await page.locator("summary").all()) await s.click();
        assert.deepStrictEqual(await overflow(page), []);
        await page.locator("summary").first().press("Enter");
        const missing = await page.evaluate(() => [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute("href")).filter(h => !document.getElementById(h.slice(1))));
        assert.deepStrictEqual(missing, []);
        await page.reload();
      } else await page.evaluate(() => scrollTo(0, 0));
      await keyboard(page);
      assert.deepStrictEqual([t.errors, t.outside, t.bad], [[], [], []]);
      await t.context.close();
    });
  }
  await test("example tabs' focus ring is drawn inside the card; Back is 18px; the call link is 44px tall", async () => {
    const t = await open(browser, { width: 320 }), { page } = t;
    await page.focus('[data-tab="0"]'); await page.keyboard.press("Tab");
    assert.ok(await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle !== "none" && parseFloat(s.outlineOffset) <= -parseFloat(s.outlineWidth); }));
    await page.fill("#biz", "Peach Plumbing"); await page.fill("#line", "4705550142"); await page.click("#next");
    await page.click('[data-book="0"]'); await page.click("#next");
    assert.ok((await page.locator(".call-ai").boundingBox()).height >= 44);
    assert.strictEqual(await page.locator("#back").evaluate(e => getComputedStyle(e).fontSize), "18px");
    await t.context.close();
  });
  await test("big phone numbers stay inside their box at 320 with the text doubled", async () => {
    const t = await open(browser, { width: 320 });
    const out = await t.page.evaluate(() => {
      const els = [...document.querySelectorAll("body *")], sizes = els.map(e => parseFloat(getComputedStyle(e).fontSize));
      els.forEach((e, i) => { e.style.fontSize = sizes[i] * 2 + "px"; });
      return [...document.querySelectorAll(".num")].filter(n => { const r = n.getBoundingClientRect(), p = n.parentElement.getBoundingClientRect(); return r.right > p.right + 0.5 || n.scrollWidth > n.clientWidth + 1 && n.clientWidth > 0 || r.right > innerWidth; }).map(n => n.textContent);
    });
    assert.deepStrictEqual(out, []);
    await t.context.close();
  });
  for (const path of ["/", "/privacy.html", "/terms.html", "/404.html", "/demo/", "/confirmed/"]) {
    await test(`${path} header at 320: one row normally; with the text doubled nothing overlaps or runs off`, async () => {
      const t = await open(browser, { width: 320, path });
      const boxes = () => t.page.evaluate(() => [".brand", ".top-row > a:last-child"].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }).concat(innerWidth));
      let [a, b] = await boxes();
      assert.ok(a.r <= b.l && a.t < b.b && b.t < a.b, "not one row");
      await t.page.evaluate(() => { const els = [...document.querySelectorAll(".top, .top *")], sizes = els.map(e => parseFloat(getComputedStyle(e).fontSize)); els.forEach((e, i) => { e.style.fontSize = sizes[i] * 2 + "px"; }); });
      let w; [a, b, w] = await boxes();
      assert.ok(a.r <= b.l || a.b <= b.t, "overlap " + JSON.stringify([a, b]));
      assert.ok(a.r <= w && b.r <= w && a.l >= 0 && b.l >= 0, "off screen " + JSON.stringify([a, b]));
      assert.ok(await t.page.evaluate(() => { const e = document.querySelector(".brand"); return e.scrollWidth <= e.clientWidth + 1; }), "name spills out of its box");
      await t.context.close();
    });
  }
  await test("/#book opens at the signup, below the header", async () => {
    for (const width of WIDTHS) {
      const t = await open(browser, { width, path: "/#book" });
      await t.page.waitForTimeout(3500);   /* the page scrolls there smoothly */
      const top = await t.page.evaluate(() => document.getElementById("book").getBoundingClientRect().top);
      assert.ok(top >= 0 && top <= 100, width + ": " + top);
      await t.context.close();
    }
  });
  await test("reduced motion: no smooth scrolling, no transitions", async () => {
    const t = await open(browser, { reducedMotion: "reduce" });
    assert.deepStrictEqual(await t.page.evaluate(() => [getComputedStyle(document.documentElement).scrollBehavior, getComputedStyle(document.getElementById("bar")).transitionDuration]), ["auto", "0s"]);
    await t.context.close();
  });
  await test("/book/ sends old links to the homepage", async () => {
    const t = await open(browser, { path: "/book/" });
    await t.page.waitForURL(u => u.pathname === "/", { timeout: 5000 });
    assert.strictEqual(await t.page.locator("h1").textContent(), "We text back the calls you miss.");
    assert.deepStrictEqual(t.outside, []);
    await t.context.close();
  });
  await test("/demo/ explains the practice booking first and opens the demo calendar only when asked", async () => {
    const t = await open(browser, { width: 390, path: "/demo/" }), { page } = t;
    await page.waitForTimeout(2000);
    assert.ok(page.url().endsWith("/demo/"), "left the page by itself: " + page.url());
    assert.deepStrictEqual(t.outside, []);
    const text = await page.locator("main").innerText();
    for (const s of ["This is a demo", "No one will call or visit", "Right away", "The day before", "One hour before"]) assert.ok(text.includes(s), "missing: " + s);
    const button = page.locator("main .btn");
    assert.strictEqual(await button.getAttribute("href"), "https://api.leadconnectorhq.com/widget/booking/eaYaSXNZHw8bthQUXdAy");
    const box = await button.boundingBox(); assert.ok(box.y + box.height < 700, "button is below the first screen");
    await t.context.close();
  });
});

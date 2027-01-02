/* The setup page, with the HighLevel address faked. Nothing leaves this computer. SHOTS=dir also saves pictures. */
const fs = require("fs"), path = require("path"), assert = require("assert");
const { open, overflow, test, run, BASE } = require("./helpers");
const HOOK = "https://services.leadconnectorhq.com/hooks/test/webhook-trigger/setup";
const SHOTS = process.env.SHOTS, CODE = "0123456789abcdef0123456789abcdef";
const shot = (p, n, full = true) => SHOTS ? p.screenshot({ path: path.join(SHOTS, n + ".png"), fullPage: full }) : null;
async function start(b, o = {}) {
  const t = await open(b, { width: o.width, path: "/404.html" }); t.got = [];
  await t.context.route("**/js/setup.js*", r => r.fulfill({ contentType: "text/javascript", body: fs.readFileSync(path.join(__dirname, "../js/setup.js"), "utf8").replace(/var NEED_CODE = \w+/, m => o.need ? "var NEED_CODE = true" : m).replace(/var HOOK = "[^"]*"/, "var HOOK = " + JSON.stringify(o.live === false ? "" : HOOK)) }));
  await t.context.route(HOOK, r => { if (r.request().method() === "POST") t.got.push(JSON.parse(r.request().postData())); return r.fulfill({ status: o.status || 200, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" }, body: "{}" }); });
  const q = o.q === undefined ? "?plan=Growth" : o.q; await t.page.goto(BASE + "/setup/" + (o.noCode ? q : q + (q ? "&" : "?") + "code=" + CODE)); t.errors.length = 0; return t;
}
const next = p => p.click("#next");
const at = async (p, name) => assert.ok(await p.isVisible(`[data-pane="${name}"]`), "not on " + name + ": " + (await p.locator(".err:visible").allTextContents()).join(" / "));
async function business(p) { await p.fill("#email", "Owner@Example.com"); await p.fill("#biz", "Peachtree <b>Plumbing</b> & Sons"); await p.fill("#areas", "Atlanta and Decatur"); await p.fill("#legal", "Peachtree Holdings LLC"); await p.fill("#address", "123 Main St, Atlanta, GA 30308"); await p.click('#showAddress [data-v="No"]'); }
async function services(p) { const add = async (i, n, m, t) => { const r = p.locator(".su-svc").nth(i); await r.locator('[data-f="name"]').fill(n); await r.locator('[data-f="price"]').fill(m); await r.locator('[data-f="time"]').selectOption(t); }; await add(0, "Leak repair", "120", "1 hour"); await p.click("#addService"); await add(1, "Water heater swap", "from $900", "4 hours"); await p.click("#addService"); await add(2, "Drain cleaning", "$150", "1 hour"); }
async function calls(p) { await p.fill("#alertName", "Sam Lee"); await p.fill("#alertMobile", "(404) 555-0123"); await p.fill("#alertEmail", "sam@example.com"); await p.selectOption("#carrier", "Verizon"); await p.selectOption("#device", "iPhone"); }
async function ai(p) { await p.click('#aiWhen [data-v="Only when closed"]'); await p.click('#voice [data-v="Hope"]'); await p.click('#aiPrices [data-v="No"]'); await p.click('[data-ask="Address"]'); await p.fill("#urgent", "Burst pipe"); await p.fill("#urgentPhone", "404-555-0144"); }

run(async b => {
  await test("without the private code there is no form, only where to find the link", async () => {
    const js = fs.readFileSync(path.join(__dirname, "../js/setup.js"), "utf8");
    for (const q of ["?plan=Starter", "?plan=Starter&code=abc", "?code=" + CODE + "0"]) { const t = await start(b, { q, noCode: true, need: true, width: 390 }); assert.ok(await t.page.isVisible("#noCode")); assert.ok(!await t.page.isVisible("#setup")); assert.deepEqual(t.errors, []); assert.deepEqual(await overflow(t.page), []); await shot(t.page, "no-code"); }
    if (/var NEED_CODE = false/.test(js)) { const t = await start(b, { q: "?plan=Starter", noCode: true }); assert.ok(await t.page.isVisible("#setup"), "old links stopped working"); }
  });
  await test("a service left blank is never dropped quietly", async () => {
    const t = await start(b, { width: 390 }), p = t.page, err = () => p.locator(".su-svc .err:visible").allTextContents(); await business(p); await next(p); await next(p); await at(p, "services"); assert.match((await err())[0], /Type the name/);
    await p.click("#addService"); await p.locator('.su-svc [data-f="name"]').nth(1).fill("Beard trim"); await next(p); await at(p, "services"); const e = await err(); assert.equal(e.length, 1); assert.match(e[0], /or press Remove/); await shot(p, "blank-service"); assert.deepEqual(await overflow(p), []);
    await p.locator(".su-svc .su-drop").first().click(); await next(p); await at(p, "calls"); assert.deepEqual(t.errors, []);
  });
  await test("every Book now button can be seen", async () => {
    const t = await start(b, { width: 390 }), p = t.page; await business(p); await next(p); await services(p); await next(p); await calls(p); await next(p); await ai(p); await next(p); await p.click('#site [data-v="make"]');
    for (const look of ["trades", "salon", "general"]) { await p.click(`#look [data-v="${look}"]`); const c = await p.$$eval("#page .ws-book", x => x.map(y => { let n = y.parentElement, bg; while (n && /^(rgba\(0, 0, 0, 0\)|transparent)$/.test(bg = getComputedStyle(n).backgroundColor)) n = n.parentElement; return [getComputedStyle(y).backgroundColor, bg]; })); assert.ok(c.length, look); for (const [own, behind] of c) assert.notEqual(own, behind, look); }
  });
  for (const width of [390, 1366]) await test("Growth, start to finish at " + width, async () => {
    const t = await start(b, { width }), p = t.page, s = width + "-";
    await shot(p, s + "1"); await business(p); await next(p); await at(p, "services");
    await services(p); await p.click('#deposit [data-v="Percent"]'); await p.fill("#depAmount", "20"); await shot(p, s + "2"); await next(p); await at(p, "calls");
    assert.match(await p.inputValue("#missed"), /Peachtree <b>Plumbing<\/b> & Sons\. Sorry/);
    await calls(p); await shot(p, s + "3"); await next(p); await at(p, "ai"); await ai(p); await shot(p, s + "4"); await next(p); await at(p, "website");
    await p.click('#site [data-v="make"]');
    for (const look of ["trades", "salon", "general"]) {
      await p.click(`#look [data-v="${look}"]`); await p.click('#size [data-v="phone"]'); await p.waitForTimeout(150); await shot(p, s + "5-" + look);
      assert.equal(await p.locator("#page b").count(), 0, "an answer became markup"); assert.deepEqual(await overflow(p), []);
    }
    await p.click('#size [data-v="desk"]'); await shot(p, s + "5-desk"); await next(p); await at(p, "website"); assert.match(await p.textContent("#webAddr-err"), /free one/); await p.click('#webAddr [data-v="own"]'); await next(p); await at(p, "website"); await p.fill("#ownDomain", "peachtree.example"); await p.click("#webAddr [data-v=\"buy\"]"); await p.fill("#wantDomain", "leaksfixed.example"); await shot(p, s + "5-address"); assert.deepEqual(await overflow(p), []); await p.fill("#headline", "Leaks fixed today."); assert.equal(await p.textContent("#page h1"), "Leaks fixed today.");
    await next(p); await p.waitForSelector("#done:visible"); await shot(p, s + "6");
    assert.equal(t.got.length, 1); const g = t.got[0];
    assert.equal(g.email, "owner@example.com"); assert.equal(g.setup_code, CODE); assert.equal(g.hours, "Mon to Fri, 8 AM to 6 PM"); assert.equal(g.deposit, "20%"); assert.equal(g.ai_ask, "Name, Phone number, What they need, Address"); assert.equal(g.alert_mobile, "+14045550123");
    assert.equal(g.services, "Leak repair | $120 | 1 hour\nWater heater swap | from $900 | 4 hours\nDrain cleaning | $150 | 1 hour"); assert.equal(g.voice, "Hope"); assert.equal(g.website_choice, "Make one: Clean | Web address: Buy one for them: leaksfixed.example");
    assert.ok(Object.values(g).every(v => typeof v === "string")); assert.deepEqual(t.errors, []); assert.deepEqual(t.outside, []);
  });
  await test("legal name and address: checked, sent, and private unless they say yes", async () => {
    const t = await start(b, { q: "?plan=Starter", width: 390 }), p = t.page; await business(p); await p.fill("#address", "PO Box 12, Atlanta, GA 30308"); await next(p); await at(p, "business");
    await p.fill("#address", "123 Main St"); await next(p); await at(p, "business"); await p.fill("#address", "123 Main St, Atlanta, GA 30308");
    await next(p); await services(p); await next(p); await calls(p); await next(p); await at(p, "website"); await next(p); await at(p, "website");
    await p.click('#site [data-v="make"]'); assert.ok(!(await p.textContent("#page")).includes("123 Main St")); assert.ok((await p.textContent("#page")).includes("Peachtree Holdings LLC"));
    await p.click('#site [data-v="have"]'); await next(p); await at(p, "website"); await p.fill("#ownSite", "peachtree.example"); await next(p); await p.waitForSelector("#done:visible");
    const g = t.got[0]; assert.equal(g.legal_name, "Peachtree Holdings LLC"); assert.equal(g.address, "123 Main St, Atlanta, GA 30308"); assert.equal(g.show_address, "No"); assert.equal(g.website_words, "peachtree.example");
  });
  await test("a phone company that is not listed can be typed in", async () => {
    const t = await start(b, { q: "?plan=Starter", width: 390 }), p = t.page; await business(p); await next(p); await services(p); await next(p); await calls(p); assert.ok(!await p.isVisible("#carrierName"));
    await p.selectOption("#carrier", "Other or not sure"); await p.fill("#carrierName", "Mint Mobile"); await next(p); await p.click('#site [data-v="make"]'); await p.click('#webAddr [data-v="own"]'); await p.fill("#ownDomain", "mint.example"); await next(p); await p.waitForSelector("#done:visible"); assert.match(t.got[0].website_choice, /\| Web address: Has mint\.example$/);
    assert.equal(t.got[0].phone_company, "Other: Mint Mobile");
  });
  await test("every voice has a sample that exists", async () => {
    const t = await start(b), files = await t.page.locator("[data-sample]").evaluateAll(l => l.map(x => x.getAttribute("data-sample")));
    assert.equal(files.length, 4); files.forEach(f => assert.ok(fs.statSync(path.join(__dirname, "..", f)).size > 10000, f));
  });
  await test("Starter has no AI step or AI answers", async () => {
    const t = await start(b, { q: "?plan=Starter" }), p = t.page; await business(p); await next(p); await services(p); await next(p); await calls(p); await next(p); await at(p, "website");
    assert.equal(await p.textContent("#stepCount"), "Step 4 of 4"); await p.click('#site [data-v="have"]'); await p.fill("#ownSite", "peachtree.example"); await next(p); await p.waitForSelector("#done:visible");
    const g = t.got[0]; assert.equal(g.plan, "Starter"); assert.equal(g.voice + g.ai_when + g.emergency_number, "");
  });
  await test("hours: quick picks, and different hours on some days", async () => {
    const t = await start(b, { q: "?plan=Starter", width: 390 }), p = t.page; await business(p);
    await p.click('[data-q="6"]'); assert.equal(await p.locator('#days [aria-pressed="true"]').count(), 6);
    await p.click('#hoursMode [data-v="diff"]'); assert.equal(await p.locator(".su-day:visible").count(), 6);
    await p.selectOption('[data-per="Sat"][data-k="open"]', "9:00 AM"); await p.selectOption('[data-per="Sat"][data-k="close"]', "8:00 AM"); await next(p); await at(p, "business");
    assert.match(await p.textContent("#perDay-err"), /^Sat closes/); await p.selectOption('[data-per="Sat"][data-k="close"]', "1:00 PM");
    await p.selectOption('[data-per="Wed"][data-k="open"]', "Open 24 hours"); assert.deepEqual(await overflow(p), []); await shot(p, "hours"); await p.reload();
    await next(p); await services(p); await next(p); assert.equal(await p.inputValue("#alertEmail"), "Owner@Example.com"); await calls(p); await next(p); await p.click('#site [data-v="have"]'); await p.fill("#ownSite", "peachtree.example"); await next(p); await p.waitForSelector("#done:visible");
    assert.equal(t.got[0].hours, "Mon to Tue, Thu to Fri, 8 AM to 6 PM. Wed, 24 hours. Sat, 9 AM to 1 PM");
  });
  await test("empty steps stop, show why, and send nothing", async () => {
    const t = await start(b, { q: "" }), p = t.page; await next(p); await at(p, "business"); assert.equal(await p.locator(".err:visible").count(), 7);
    await business(p); await p.click('#plan [data-v="Growth"]'); await next(p); await next(p); await at(p, "services"); await services(p); await next(p); await next(p); await at(p, "calls"); await calls(p);
    await p.fill("#missed", "Hello"); await next(p); await at(p, "calls"); await p.fill("#missed", "Hello. Reply STOP to opt out."); await next(p); await next(p); await at(p, "ai"); assert.equal(t.got.length, 0);
  });
  await test("a refresh keeps the answers", async () => {
    const t = await start(b), p = t.page; await business(p); await next(p); await services(p); await p.reload(); assert.equal(await p.inputValue("#areas"), "Atlanta and Decatur"); assert.equal(await p.locator(".su-svc").count(), 3);
  });
  await test("a failed send keeps the answers and never says thanks", async () => {
    const t = await start(b, { q: "?plan=Starter", status: 500 }), p = t.page; await business(p); await next(p); await services(p); await next(p); await calls(p); await next(p); await p.click('#site [data-v="have"]'); await p.fill("#ownSite", "peachtree.example"); await next(p);
    await p.waitForSelector("#fail:visible"); assert.ok(!await p.isVisible("#done")); assert.equal(await p.inputValue("#alertName"), "Sam Lee");
  });
  await test("with no address set it is a preview and sends nothing", async () => {
    const t = await start(b, { live: false }), p = t.page; assert.ok(await p.isVisible("#previewFlag"));
  });
  for (const width of [320, 768]) await test("fits at " + width, async () => { const t = await start(b, { width }); assert.deepEqual(await overflow(t.page), []); });
});

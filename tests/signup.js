/* The five-step signup. All 16 paths at all six widths, by mouse and by keyboard, the failure cases and the mode rules.
   The webhook is faked (see helpers.js). Takes a few minutes: the slow case waits out the real 15-second limit.
   BASE=http://127.0.0.1:8765 node tests/signup.js */
const { assert, BASE, WIDTHS, reply, open, overflow, test, run } = require("./helpers");
const BOOKINGS = ["Customers book online", "I have a booking link", "I book jobs myself", "I don’t take bookings"];
const SMS = "Optional: I agree to receive text messages from Morvex Tech at the phone number above about my request, such as scheduling and follow-ups. Message frequency varies. Msg & data rates may apply. Reply STOP to opt out or HELP for help. Consent is not a condition of any purchase.";
const PRICE = [["$29 a month for the first 3 months, then $39 a month", "$390 a year"], ["$59 a month for the first 3 months, then $79 a month", "$790 a year"]];
const TERMS = [["$29", "$39", "$390"], ["$59", "$79", "$790"]];
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* resolves once the scroll position has not changed for a dozen frames (the page scrolls smoothly) */
const still = page => page.evaluate(() => new Promise(done => { let last = -1, n = 0; const f = () => { n = scrollY === last ? n + 1 : 0; last = scrollY; n > 12 ? done() : requestAnimationFrame(f); }; f(); }));
const shown = (page, sel) => page.locator(sel).isVisible();
const at = (page, n) => page.locator("#stepCount", { hasText: `Step ${n} of 5` }).waitFor({ timeout: 6000 });
const step = page => page.locator("#stepCount").textContent();

/* keyboard only: Tab forward until the element has focus, then use it */
async function tabTo(page, sel) {
  for (let i = 0; i < 40; i++) {
    if (await page.evaluate(s => document.activeElement && document.activeElement.matches(s), sel)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("keyboard never reached " + sel);
}
function driver(page, keys) {
  return {
    type: async (sel, v) => { if (!keys) return page.fill(sel, v); await tabTo(page, sel); await page.keyboard.press("Control+A"); await page.keyboard.type(v); },
    press: async (sel, key) => { if (!keys) return page.click(sel); await tabTo(page, sel); await page.keyboard.press(key || "Enter"); }
  };
}
/* fills steps 1 to 5 and stops before "Sign up" */
async function fill(t, o) {
  const { page } = t, d = driver(page, o.keys);
  if (o.keys) { await page.focus(".top .btn"); await page.keyboard.press("Enter"); }
  await d.type("#biz", "Peach Plumbing");
  await d.type("#line", "(470) 555-0142");
  if (o.site) await d.type("#web", "peach.example.com");
  await d.press("#next");
  await d.press(`[data-book="${o.book}"]`, "Space");
  if (o.book === 1 && o.link) await d.type("#link", "https://book.example.com/peach");
  await d.press("#next");
  await d.type("#email", "owner@example.com");
  await d.press("#next"); await at(page, 4);
  if (o.year) await d.press('.chips [data-billing="year"]', "Space");
  await d.press(`[data-plan="${o.plan}"]`, "Space");
  await d.press("#next");
  await d.type("#name", "Sam Peach");
  await d.type("#mobile", "470-555-0188");
  if (o.sms) await d.press("#sms", "Space");
}
const submit = async (t, keys) => driver(t.page, keys).press("#next");
const done = page => page.locator("#done").waitFor({ state: "visible", timeout: 4000 });
function expected(o) {
  const lines = ["Plan: " + ["Starter", "Growth"][o.plan], "Billing: " + (o.year ? "Yearly" : "Monthly"), "Price shown: " + PRICE[o.plan][o.year ? 1 : 0],
    "Business phone: +14705550142", "Website: " + (o.site ? "peach.example.com" : "needs a page"), "Bookings: " + BOOKINGS[o.book]];
  if (o.book === 1) lines.push("Booking link: " + (o.link ? "https://book.example.com/peach" : "will add later"));
  return { name: "Sam Peach", business: "Peach Plumbing", email: "owner@example.com", phone: "+14705550188", type: "Self-service signup", message: lines.join("\n"),
    signup_plan: ["Starter", "Growth"][o.plan], billing_interval: o.year ? "Yearly" : "Monthly", price_shown: PRICE[o.plan][o.year ? 1 : 0], business_phone: "+14705550142",
    website: o.site ? "peach.example.com" : "", booking_method: BOOKINGS[o.book], booking_link: o.book === 1 && o.link ? "https://book.example.com/peach" : "",
    sms_consent: !!o.sms, sms_consent_text: o.sms ? SMS : "" };
}
function checkPayload(sent, o, url) {
  const { consent_timestamp, page_url, ...rest } = sent.body;
  assert.deepStrictEqual(rest, expected(o));
  if (o.sms) assert.ok(Math.abs(Date.now() - Date.parse(consent_timestamp)) < 60000, "timestamp " + consent_timestamp);
  else assert.strictEqual(consent_timestamp, "");
  assert.ok(page_url.startsWith(url), "page_url " + page_url);
  assert.strictEqual(sent.headers["content-type"], "application/json");
}

run(async browser => {
  const paths = [];
  for (let book = 0; book < 4; book++) for (let plan = 0; plan < 2; plan++) for (const site of [true, false]) paths.push({ book, plan, site });

  for (const [w, width] of WIDTHS.entries()) for (const keys of [false, true]) {
    await test(`16 paths, ${width} wide, by ${keys ? "keyboard" : "mouse"}: one request each, right data, nothing sent early`, async () => {
      for (const [i, p] of paths.entries()) {
        const o = { ...p, keys, year: (i + w) % 2 === 1, sms: (i % 4) > 1, link: (i % 4) < 2 };
        const t = await open(browser, { width });
        try {
          await fill(t, o);
          assert.strictEqual(t.sent.length, 0, "sent before Sign up");
          assert.deepStrictEqual(await overflow(t.page), []);
          const terms = await t.page.locator("#terms").textContent(), [first, then, year] = TERMS[o.plan];
          assert.ok(o.year ? terms.includes(year) && terms.includes("renews each year") : terms.includes("is " + first + ",") && terms.includes(then + " a month"), terms);
          assert.ok(terms.endsWith(" To cancel, email hello@morvextech.com. Your plan runs to the end of the period you paid for."), terms);
          await submit(t, keys);
          await done(t.page);
          assert.strictEqual(t.sent.length, 1, "requests: " + t.sent.length);
          checkPayload(t.sent[0], o, BASE);
          assert.deepStrictEqual([t.errors, t.outside], [[], []]);
        } catch (e) { e.message = `path ${JSON.stringify(o)}: ${e.message}`; throw e; } finally { await t.context.close(); }
      }
    });
  }

  const o = { book: 1, plan: 0, site: true, link: true, sms: true };
  const answers = page => page.evaluate(() => ["biz", "line", "web", "link", "email", "name", "mobile"].map(i => document.getElementById(i).value).concat(document.getElementById("sms").checked));
  const failedWell = async (t, before) => {
    await t.page.locator("#fail").waitFor({ state: "visible", timeout: 20000 });
    assert.ok((await t.page.locator("#fail").textContent()).includes("may not have gone through"));
    assert.ok((await t.page.locator("#fail").textContent()).includes("hello@morvextech.com"));
    assert.strictEqual(await shown(t.page, "#done"), false, "showed success");
    assert.strictEqual(await t.page.locator("#next").isEnabled(), true);
    assert.strictEqual(await t.page.locator("#next").textContent(), "Sign up");
    assert.strictEqual(await t.page.evaluate(() => document.activeElement.id), "fail", "focus lost after the failed send");
    await still(t.page);
    const box = await t.page.locator("#fail").boundingBox();
    assert.ok(box.y >= 69 && box.y + box.height <= t.page.viewportSize().height + 1, "failure message off screen");
    assert.deepStrictEqual(await answers(t.page), before, "answers lost");
  };
  for (const [name, respond] of [["HTTP 500", reply(500)], ["HTTP 404", reply(404)], ["network error", r => r.abort("failed")], ["connection refused", r => r.abort("connectionrefused")]]) {
    await test(name + ": no false success, answers kept, a second try works", async () => {
      const t = await open(browser, { respond, width: 390 });
      await fill(t, o); const before = await answers(t.page);
      await submit(t); await failedWell(t, before);
      assert.strictEqual(t.sent.length, 1);
      t.respond = reply(200); await submit(t); await done(t.page);
      assert.strictEqual(t.sent.length, 2); checkPayload(t.sent[1], o, BASE);
      await t.context.close();
    });
  }
  await test("offline: no false success, answers kept, works once back online", async () => {
    const t = await open(browser, { respond: r => r.abort("internetdisconnected") });
    await fill(t, o); const before = await answers(t.page);
    await t.context.setOffline(true); await submit(t); await failedWell(t, before);
    await t.context.setOffline(false); t.respond = reply(200); await submit(t); await done(t.page);
    await t.context.close();
  });
  await test("slow: button off while sending, failure at 15 seconds, a late answer changes nothing", async () => {
    let held;
    const t = await open(browser, { respond: r => { held = r; } });
    await fill(t, o); const before = await answers(t.page);
    const start = Date.now(); await submit(t);
    await sleep(13000);
    assert.strictEqual(await t.page.locator("#next").isDisabled(), true);
    assert.strictEqual(await t.page.locator("#back").isDisabled(), true);
    assert.strictEqual(await shown(t.page, "#fail"), false);
    await t.page.locator("#name").press("Enter");
    await failedWell(t, before);
    const took = Date.now() - start; assert.ok(took >= 14900 && took < 19000, "took " + took);
    await reply(200)(held).catch(() => {}); await sleep(300);
    assert.strictEqual(await shown(t.page, "#done"), false);
    assert.strictEqual(t.sent.length, 1);
    await t.context.close();
  });
  await test("double click and repeated Enter send once; nothing is sent again after success", async () => {
    const t = await open(browser, { respond: async r => { await sleep(1200); await reply(200)(r); } });
    await fill(t, o);
    await t.page.dblclick("#next");
    await t.page.locator("#name").press("Enter"); await t.page.locator("#mobile").press("Enter");
    await t.page.click('[data-choose="1"]');
    await done(t.page);
    await t.page.evaluate(() => document.getElementById("signup").requestSubmit());
    await t.page.click('[data-choose="0"]'); await sleep(300);
    assert.strictEqual(t.sent.length, 1);
    checkPayload(t.sent[0], o, BASE);
    await t.context.close();
  });
  await test("double click on Continue cannot send a finished form", async () => {
    const t = await open(browser);
    await fill(t, o); await t.page.click("#back");
    await t.page.dblclick("#next"); await sleep(300);
    assert.strictEqual(t.sent.length, 0); assert.strictEqual(await step(t.page), "Step 5 of 5");
    await t.context.close();
  });
  await test("hidden honeypot: a filled one sends nothing and never says it worked", async () => {
    const t = await open(browser);
    await fill(t, o);
    assert.strictEqual(await t.page.locator("#hp").getAttribute("tabindex"), "-1");
    await t.page.evaluate(() => { document.getElementById("hp").value = "x"; });
    await submit(t); await t.page.locator("#fail").waitFor({ state: "visible" });
    assert.strictEqual(await shown(t.page, "#done"), false); assert.strictEqual(t.sent.length, 0);
    await t.context.close();
  });
  const toEmail = async (page, email) => {
    await page.fill("#biz", "Peach Plumbing"); await page.fill("#line", "4705550142"); await page.click("#next");
    await page.click('[data-book="0"]'); await page.click("#next"); await page.fill("#email", email); await page.click("#next");
  };
  const emailErr = page => page.locator("#email-err").textContent();
  await test("email slips: a fix is offered, one tap uses it, or Continue again keeps it", async () => {
    for (const [typed, fixed] of [["bolu@gmial.com", "bolu@gmail.com"], ["bolu@gmail.con", "bolu@gmail.com"], ["bolu@gmai.com", "bolu@gmail.com"], ["bolu@gmaill.com", "bolu@gmail.com"], ["bolu@yaho.com", "bolu@yahoo.com"], ["bolu@hotmial.com", "bolu@hotmail.com"], ["Bolu@Outlok.com", "Bolu@outlook.com"], ["me@peachplumbing.con", "me@peachplumbing.com"]]) {
      const t = await open(browser, { width: 320 }), { page } = t; await toEmail(page, typed);
      assert.strictEqual(await page.locator("#emailFix").textContent(), "Use " + fixed); assert.ok((await emailErr(page)).includes(fixed));
      assert.strictEqual(await step(page), "Step 3 of 5"); assert.deepStrictEqual(await overflow(page), []);
      await page.click("#emailFix"); await at(page, 4); assert.strictEqual(await page.locator("#email").inputValue(), fixed);
      await t.context.close();
    }
    const t = await open(browser); await toEmail(t.page, "bolu@gmial.com"); await t.page.click("#next"); await at(t.page, 4);
    assert.strictEqual(await t.page.locator("#email").inputValue(), "bolu@gmial.com"); await t.context.close();
  });
  await test("email: real providers pass at once, with no question and nothing asked", async () => {
    for (const d of ["gmail.com", "ymail.com", "mail.com", "email.com", "me.com", "aol.com", "GMAIL.com"]) {
      const t = await open(browser); await toEmail(t.page, "bolu@" + d); assert.strictEqual(await step(t.page), "Step 4 of 5", d);
      assert.deepStrictEqual(t.asked, []); await t.context.close();
    }
  });
  await test("email: a domain that takes no email is stopped; it can then be corrected", async () => {
    const no = [() => ({ Status: 3 }), () => ({ Status: 0, Answer: [{ type: 15, data: "0 ." }] }), () => ({ Status: 0 })];
    for (const dns of no) {
      const t = await open(browser, { width: 390, dns }), { page } = t; await toEmail(page, "owner@nosuchplumber.com");
      await page.locator("#email-err").waitFor({ state: "visible" }); assert.ok((await emailErr(page)).includes("nosuchplumber.com"));
      assert.strictEqual(await page.locator("#next").textContent(), "Continue"); assert.strictEqual(await step(page), "Step 3 of 5");
      assert.strictEqual(await page.evaluate(() => document.activeElement.id), "email");
      t.dns = () => ({ Status: 0, Answer: [{ type: 15, data: "10 mx." }] });
      await page.fill("#email", "owner@realplumber.com"); assert.strictEqual(await page.locator("#email-err").isVisible(), false);
      await page.click("#next"); await at(page, 4); assert.strictEqual(t.sent.length, 0); await t.context.close();
    }
  });
  await test("email: any doubt lets the customer through (lookup fails, errors, hangs, or only a web address exists)", async () => {
    for (const dns of [() => "fail", () => ({ Status: 2 }), () => "hang", (n, type) => type === "MX" ? { Status: 0 } : { Status: 0, Answer: [{ type: 1, data: "192.0.2.1" }] }]) {
      const t = await open(browser, { dns }); await toEmail(t.page, "owner@slowplumber.com"); await at(t.page, 4); await t.context.close();
    }
  });
  await test("email: Back during a slow check is not undone by its late answer", async () => {
    const t = await open(browser, { dns: () => "hang" }), { page } = t; await toEmail(page, "owner@slowplumber.com");
    assert.strictEqual(await page.locator("#next").textContent(), "Checking..."); await page.click("#back"); await sleep(3400);
    assert.strictEqual(await step(page), "Step 2 of 5"); assert.strictEqual(await page.locator("#next").textContent(), "Continue");
    await page.click("#next"); assert.strictEqual(await step(page), "Step 3 of 5"); await t.context.close();
  });
  await test("errors appear beside the field; Back keeps every answer; consent starts unticked", async () => {
    const t = await open(browser, { width: 320 }), { page } = t;
    const err = async id => (await page.locator(`#${id}-err`).isVisible()) ? page.locator(`#${id}-err`).textContent() : "";
    await page.click("#next");
    assert.ok(await err("biz") && await err("line")); assert.strictEqual(await page.locator("#biz").getAttribute("aria-invalid"), "true");
    assert.ok((await page.locator("#biz").getAttribute("aria-describedby")).includes("biz-err"));
    await page.fill("#biz", "Peach Plumbing");
    for (const bad of ["555", "047-055-0142", "abc"]) { await page.fill("#line", bad); await page.click("#next"); assert.ok(await err("line"), "accepted " + bad); }
    await page.fill("#line", "1 470 555 0142"); await page.click("#next");
    await page.click("#next"); assert.ok(await err("books")); await page.click('[data-book="0"]'); assert.strictEqual(await err("books"), ""); await page.click("#next");
    assert.strictEqual(await page.locator("#msgPreview").textContent(), "Hi, it’s Peach Plumbing. Sorry we missed you! Book here: [your booking page]");
    await page.fill("#email", "owner@example"); await page.click("#next"); assert.ok(await err("email"));
    await page.fill("#email", "owner@example.com"); await page.click("#next"); await at(page, 4); await page.click("#next");
    assert.strictEqual(await page.locator("#sms").isChecked(), false);
    await page.click("#next"); assert.ok(await err("name") && await err("mobile")); assert.strictEqual(t.sent.length, 0);
    assert.deepStrictEqual(await overflow(page), []);
    await page.fill("#name", "Sam Peach"); await page.fill("#mobile", "4705550188"); await page.check("#sms");
    for (let i = 0; i < 4; i++) await page.click("#back");
    assert.strictEqual(await step(page), "Step 1 of 5");
    for (let i = 0; i < 4; i++) await page.click("#next");
    assert.deepStrictEqual(await answers(page), ["Peach Plumbing", "1 470 555 0142", "", "", "owner@example.com", "Sam Peach", "4705550188", true]);
    /* an earlier answer broken after the fact is caught before anything is sent */
    await page.evaluate(() => { document.getElementById("email").value = ""; });
    await page.click("#next"); assert.strictEqual(await step(page), "Step 3 of 5"); assert.strictEqual(t.sent.length, 0);
    await t.context.close();
  });
  /* after a failed check the message and its field (with its label) are on screen, below the sticky header */
  for (const [width, height] of [[320, 568], [390, 664], [390, 740], [390, 844], [844, 390], [1366, 650]]) {
    await test(`errors are on screen below the header at ${width}x${height}, on every step`, async () => {
      const t = await open(browser, { width, height }), { page } = t;
      const problems = [];
      const check = async (n, errId, fieldSel) => {
        for (const from of ["button at the bottom of the screen", "label under the header"]) {
          await page.evaluate(([from, fieldSel]) => {
            document.querySelectorAll(".err").forEach(e => { e.hidden = true; });
            if (document.activeElement) document.activeElement.blur();
            if (from.startsWith("button")) document.getElementById("next").scrollIntoView({ block: "end", behavior: "instant" });
            else scrollBy({ top: document.querySelector(fieldSel).getBoundingClientRect().top - document.querySelector(".top").offsetHeight - 2, behavior: "instant" });
          }, [from, fieldSel]);
          if (from.startsWith("button")) await page.click("#next"); else await page.evaluate(() => document.getElementById("signup").requestSubmit());
          await still(page);
          const r = await page.evaluate(([errId, fieldSel]) => {
            const box = e => e.getBoundingClientRect(), err = box(document.getElementById(errId)), input = document.querySelector(fieldSel);
            const label = input.id ? box(document.querySelector(`label[for="${input.id}"]`)) : err;
            return { header: box(document.querySelector(".top")).bottom, screen: innerHeight, top: Math.min(label.top, err.top, box(input).top), bottom: Math.max(err.bottom, box(input).bottom) };
          }, [errId, fieldSel]);
          if (!(r.top >= r.header && r.bottom <= r.screen)) problems.push(`step ${n}, ${from}: ${Math.round(r.top)} to ${Math.round(r.bottom)}, visible ${Math.round(r.header)} to ${r.screen}`);
        }
      };
      await check(1, "biz-err", "#biz");
      await page.fill("#biz", "Peach Plumbing"); await check(1, "line-err", "#line");
      await page.fill("#line", "4705550142"); await page.click("#next");
      await check(2, "books-err", '[data-book="0"]');
      await page.click('[data-book="0"]'); await page.click("#next");
      await check(3, "email-err", "#email");
      await page.fill("#email", "owner@example.com"); await page.click("#next"); await at(page, 4); await page.click("#next");
      await check(5, "name-err", "#name");
      await page.fill("#name", "Sam Peach"); await check(5, "mobile-err", "#mobile");
      assert.deepStrictEqual(problems, []);
      assert.strictEqual(t.sent.length, 0);
      await t.context.close();
    });
  }
  await test("keyboard at 320x568: every control tabbed to is fully on screen, both ways", async () => {
    const t = await open(browser, { width: 320, height: 568 }), { page } = t;
    const problems = [], seen = [];
    const walk = async (key, until) => {
      for (let i = 0; i < 30; i++) {
        await page.keyboard.press(key); await still(page);
        const r = await page.evaluate(() => { const e = document.activeElement, b = e.getBoundingClientRect(); return { id: e.id || e.textContent.trim().slice(0, 20), top: b.top, bottom: b.bottom, header: document.querySelector(".top").getBoundingClientRect().bottom, screen: innerHeight }; });
        seen.push(r.id);
        if (!(r.top >= r.header && r.bottom <= r.screen)) problems.push(`${key} to ${r.id}: ${Math.round(r.top)} to ${Math.round(r.bottom)}, visible ${Math.round(r.header)} to ${r.screen}`);
        if (r.id === until) return;
      }
      problems.push("never reached " + until);
    };
    const enter = async () => { await page.keyboard.press("Enter"); await still(page); };
    await page.focus(".top .btn"); await page.keyboard.press("Enter"); await still(page);
    await page.focus("#biz"); await page.keyboard.type("Peach Plumbing");
    await walk("Tab", "line"); await page.keyboard.type("4705550142"); await walk("Tab", "next"); await enter();
    await walk("Tab", "I have a booking lin"); await page.keyboard.press("Space"); await walk("Tab", "link"); await walk("Tab", "next"); await walk("Shift+Tab", "link"); await walk("Tab", "next"); await enter();
    await walk("Tab", "email"); await page.keyboard.type("owner@example.com"); await walk("Tab", "next"); await enter();
    await walk("Tab", "next"); await enter();
    await walk("Tab", "name"); await walk("Tab", "mobile"); await walk("Tab", "next"); await walk("Shift+Tab", "name");
    assert.deepStrictEqual(problems, []);
    await t.context.close();
  });
  await test("phone numbers pasted with other dashes, slashes, spaces or invisible marks are accepted; others are not", async () => {
    const good = ["404\u2013555\u20130112", "404\u2014555\u20140112", "404\u2012555\u22120112", "404/555/0112", "\u202d+1 (404) 555\u20110112\u202c", "\u200e(404)\u00a0555\u20100112\u200f",
      "\u2066+1\u202f404\u2009555\uff0d0112\u2069", "\u200b \u200b+1 \u200b(404)\u200b 555 \u200b- \u200b0112 \u200b \u200b"];
    const bad = ["404-555-011", "404-555-01123", "2 404 555 0112", "404-555-0112 ext 4", "404-CALL-NOW", "404\u2013555\u2013011a", "555-0112/555-0113", "404,555,0112", "\u202d\u202c"];
    const t = await open(browser), { page } = t;
    const invalid = async id => (await page.locator("#" + id).getAttribute("aria-invalid")) === "true";
    const problems = [];
    const tryAll = async (id, step) => {
      for (const v of bad) { await page.fill("#" + id, v); await page.click("#next"); if (!(await invalid(id))) problems.push(id + " accepted " + JSON.stringify(v)); }
      for (const v of good) {
        await page.fill("#" + id, v); assert.strictEqual(await page.locator("#" + id).inputValue(), v, "value was cut");
        if (id === "line") { await page.click("#next"); if ((await step_(page)) !== "Step 2 of 5") problems.push(id + " rejected " + JSON.stringify(v)); else await page.click("#back"); }
      }
    };
    const step_ = step;
    await page.fill("#biz", "Peach Plumbing");
    await tryAll("line"); await page.click("#next"); await page.click('[data-book="0"]'); await page.click("#next");
    await page.fill("#email", "owner@example.com"); await page.click("#next"); await at(page, 4); await page.click("#next");
    await page.fill("#name", "Sam Peach");
    await tryAll("mobile");
    assert.deepStrictEqual(problems, []);
    assert.strictEqual(t.sent.length, 0);
    await t.context.close();
    for (const v of good) {
      const u = await open(browser), p = u.page;
      await p.fill("#biz", "Peach Plumbing"); await p.fill("#line", v); await p.click("#next"); await p.click('[data-book="0"]'); await p.click("#next");
      await p.fill("#email", "owner@example.com"); await p.click("#next"); await p.click("#next");
      await p.fill("#name", "Sam Peach"); await p.fill("#mobile", v); await p.click("#next"); await done(p);
      assert.strictEqual(u.sent.length, 1, JSON.stringify(v));
      assert.strictEqual(u.sent[0].body.phone, "+14045550112", JSON.stringify(v));
      assert.ok(u.sent[0].body.message.split("\n").includes("Business phone: +14045550112"), u.sent[0].body.message);
      await u.context.close();
    }
  });
  await test("a plan and billing chosen on the homepage are pre-selected", async () => {
    const t = await open(browser), { page } = t;
    await page.click('.billing [data-billing="year"]');
    await page.click('[data-choose="0"]');
    assert.strictEqual(await page.locator('[data-plan="0"]').getAttribute("aria-pressed"), "true");
    assert.strictEqual(await page.locator('.chips [data-billing="year"]').getAttribute("aria-pressed"), "true");
    assert.ok((await page.locator("#terms").textContent()).includes("$390"));
    await page.click('[data-choose="1"]');
    assert.strictEqual(await page.locator('[data-plan="1"]').getAttribute("aria-pressed"), "true");
    await t.context.close();
  });

  for (const host of ["http://127.0.0.1", "http://localhost"]) {
    await test("preview on " + host + ": nothing sent, no outside requests, noindex, says Preview", async () => {
      const t = await open(browser, { mode: "preview", origin: BASE.replace("http://127.0.0.1", host) });
      assert.strictEqual(await t.page.locator('meta[name="robots"][content="noindex"]').count(), 1);
      assert.strictEqual(await t.page.locator("#previewFlag").textContent(), "Preview. Nothing is sent or saved.");
      assert.strictEqual(await shown(t.page, "#previewFlag"), true);
      await fill(t, o); await submit(t); await done(t.page);
      assert.deepStrictEqual([t.sent.length, t.outside], [0, []]);
      await t.context.close();
    });
  }
  for (const [name, opts, url] of [["preview set on the live host behaves as launch", { mode: "preview", origin: "http://morvextech.com" }, "http://morvextech.com/"],
    ['"full" behaves as launch', { mode: "full" }, BASE], ["the live host in launch mode", { origin: "http://morvextech.com" }, "http://morvextech.com/"]]) {
    await test(name, async () => {
      const t = await open(browser, opts);
      assert.strictEqual(await t.page.locator('meta[name="robots"]').count(), 0);
      assert.strictEqual(await shown(t.page, "#previewFlag"), false);
      await fill(t, o); await submit(t); await done(t.page);
      assert.strictEqual(t.sent.length, 1); checkPayload(t.sent[0], o, url);
      await t.context.close();
    });
  }
  await test("success screen wording, with no setup list", async () => {
    const t = await open(browser, { width: 320 });
    await fill(t, o); await submit(t); await done(t.page);
    assert.strictEqual((await t.page.locator("#done").innerText()).replace(/\n+/g, "|"),
      "You’re signed up. Now confirm your email.|We sent an email to|owner@example.com|Tap “Confirm my email” in it, and we start on your account. Can’t find it? Check your spam folder.|Wrong email? Write to hello@morvextech.com and we’ll fix it.|Within one business day of confirming: your login and a secure card link arrive by email.|Next: phone companies approve your texting. It could be the same day, or it could take a few business days.|Then you go live: forward your calls, make one test call, and billing starts.");
    assert.strictEqual(await shown(t.page, "#actions"), false);
    assert.deepStrictEqual(await overflow(t.page), []);
    await t.context.close();
  });
  await test("without JavaScript the form is hidden and the email address is offered", async () => {
    const t = await open(browser, { js: false });
    assert.strictEqual(await shown(t.page, "#signup"), false);
    assert.ok(await t.page.locator(".nojs").isVisible(), "email fallback not shown");
    await t.context.close();
  });
});

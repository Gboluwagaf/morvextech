/* Shared by the browser tests. SAFETY: every request that is not to this computer is stopped here. The webhook is
   always answered by a fake; nothing ever reaches the real one. */
const fs = require("fs"), path = require("path"), assert = require("assert");
const { chromium } = require("playwright");
const ROOT = path.join(__dirname, "..");
const BASE = process.env.BASE || "http://127.0.0.1:8765";
const WEBHOOK = "https://services.leadconnectorhq.com/hooks/9ophtLFZ7Cc5yKrLBrbP/webhook-trigger/crsHNcQrclvsgPUOvQWR";
const WIDTHS = [320, 390, 768, 1024, 1366, 1840];
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" };
const reply = (status) => route => route.fulfill({ status, headers: CORS, contentType: "application/json", body: "{}" });

async function open(browser, opts = {}) {
  const width = opts.width || 1366;
  const context = await browser.newContext({ viewport: { width, height: opts.height || (width < 700 ? 700 : 800) }, javaScriptEnabled: opts.js !== false, reducedMotion: opts.reducedMotion || "no-preference" });
  const t = { context, sent: [], outside: [], errors: [], bad: [], respond: opts.respond || reply(200), asked: [], dns: opts.dns || (() => ({ Status: 0, Answer: [{ type: 15, data: "10 mail.example." }] })) };
  await context.route("**/*", route => {
    const req = route.request(), url = new URL(req.url());
    if (req.url() === WEBHOOK) {
      if (req.method() === "POST") t.sent.push({ headers: req.headers(), body: JSON.parse(req.postData()) });
      return t.respond(route);
    }
    /* the email domain check: always a fake answer, and never more than the domain */
    if (url.hostname === "dns.google") {
      const name = url.searchParams.get("name"), type = url.searchParams.get("type"); t.asked.push(type + " " + name);
      assert.ok(!req.url().includes("@") && !req.url().includes("%40"), "an address was sent: " + req.url());
      const a = t.dns(name, type);
      return a === "fail" ? route.abort() : a === "hang" ? undefined : route.fulfill({ status: 200, headers: CORS, contentType: "application/json", body: JSON.stringify(a) });
    }
    const live = url.hostname === "morvextech.com", local = url.hostname === "127.0.0.1" || url.hostname === "localhost";
    if (!live && !local) { t.outside.push(req.url()); return route.abort(); }
    if (url.pathname === "/js/config.js" && opts.mode) return route.fulfill({ contentType: "text/javascript", body: `window.MORVEX_CONFIG={mode:${JSON.stringify(opts.mode)}};` });
    if (local) return route.continue();
    /* stands in for the live host, from the files on disk */
    let file = path.join(ROOT, url.pathname); if (url.pathname.endsWith("/")) file = path.join(file, "index.html");
    return fs.existsSync(file) ? route.fulfill({ contentType: TYPES[path.extname(file)] || "application/octet-stream", body: fs.readFileSync(file) }) : route.fulfill({ status: 404, body: "" });
  });
  const page = await context.newPage();
  page.on("console", m => { if (m.type() === "error") t.errors.push(m.text()); });
  page.on("pageerror", e => t.errors.push(e.message));
  page.on("response", r => { if (r.status() >= 400 && r.url() !== WEBHOOK) t.bad.push(r.status() + " " + r.url()); });
  t.page = page;
  await page.goto((opts.origin || BASE) + (opts.path || "/"), { waitUntil: "load" });
  return t;
}
/* anything sticking out past either edge of the window */
/* cards inside .who sit in a swipe row on phones, so they may start off screen; the page itself may not slide */
const overflow = page => page.evaluate(() => {
  const w = document.documentElement.clientWidth, out = [];
  if (document.documentElement.scrollWidth > w) out.push("page is " + document.documentElement.scrollWidth + " wide");
  document.querySelectorAll("body *").forEach(e => { const r = e.getBoundingClientRect(); if (r.width > 1 && (r.right > w + 0.5 || r.left < -0.5) && !e.closest(".hp") && !(e.closest(".who") && !e.matches(".who"))) out.push(e.tagName + "." + e.className); });
  return out.slice(0, 5);
});
let fails = 0, passes = 0;
async function test(name, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return;   /* ONLY="words in the name" runs a few tests */
  try { await fn(); passes++; console.log("PASS " + name); } catch (e) { fails++; console.log("FAIL " + name + "\n     " + String(e.message).split("\n").join("\n     ")); }
}
async function run(main) {
  const browser = await chromium.launch();
  try { await main(browser); } finally { await browser.close(); }
  console.log(`\n${passes} passed, ${fails} failed`);
  process.exit(fails ? 1 : 0);
}
module.exports = { assert, BASE, WEBHOOK, WIDTHS, reply, open, overflow, test, run };

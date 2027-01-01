/* Launch rules that can be read straight from the files (no browser needed): the mode, preview safety, notices,
   prices, nothing pretend, no outside files. Run: node tests/mode.js */
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let fails = 0;
const ok = (name, cond, extra) => { console.log((cond ? "PASS " : "FAIL ") + name + (cond ? "" : "  " + (extra || ""))); if (!cond) fails++; };

const win = {}; vm.runInNewContext(read("js/config.js"), { window: win });
const mode = win.MORVEX_CONFIG && win.MORVEX_CONFIG.mode;
ok('mode is "launch"', mode === "launch", "found " + JSON.stringify(mode));
ok("config has only the mode setting", Object.keys(win.MORVEX_CONFIG).join() === "mode");

/* "Ready for production" means index.html carries no noindex. Preview mode must never be on then. */
const safe = (m, html) => !(m === "preview" && !/noindex/i.test(html));
const index = read("index.html");
ok("preview is not on while the page is ready for production", safe(mode, index));
ok("that rule catches preview without noindex", safe("preview", "<head></head>") === false);
ok("live homepage has no noindex", !/noindex/i.test(index));

const plain = s => s.replace(/<a [^>]*>|<\/a>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ");
const text = plain(index);
const count = s => text.split(s).length - 1;
const AI = "By calling, you will speak with an automated AI receptionist. Calls may be recorded and transcribed to run the demo. If you book, you may receive confirmation and reminder messages about that booking. If you ask for a booking link, we may text it to the number you called from. Msg & data rates may apply. Reply STOP to opt out. See our Privacy Policy.";
const DEMO = "By calling, you agree to receive automated demo texts, including a confirmation and reminders if you book. Msg & data rates may apply. Reply STOP to opt out. See our Privacy Policy.";
const SMS = "Optional: I agree to receive text messages from Morvex Tech at the phone number above about my request, such as scheduling and follow-ups. Message frequency varies. Msg & data rates may apply. Reply STOP to opt out or HELP for help. Consent is not a condition of any purchase.";
const FOOT = "(470) 229-0449 is also our live demo line. If we miss your call, you may get automated texts. Msg & data rates may apply. Reply STOP to opt out. See our Privacy Policy.";
const calls = n => (index.match(new RegExp('href="tel:\\+1' + n + '"', "g")) || []).length;
ok("AI-line notice beside every call button for (470) 470-4659", calls("4704704659") === 2 && count(AI) === 2, calls("4704704659") + " buttons, " + count(AI) + " notices");
ok("demo-texting notice under (470) 229-0449", calls("4702290449") === 1 && count(DEMO) === 1);
ok("texting notice under the text button", (index.match(/href="sms:\+14702290449"/g) || []).length === 1 && index.includes("By texting, you agree to receive automated replies from our AI, including a confirmation and reminders if you book. Msg &amp; data rates may apply. Reply STOP to opt out."));
ok("form consent wording, word for word", count(SMS) === 1);
ok("footer notice on all three pages", ["index.html", "privacy.html", "terms.html"].every(f => plain(read(f)).includes(FOOT)));
const box = (index.match(/<input id="sms"[^>]*>/) || [""])[0];
ok("consent box is unchecked and not required", box && !/\bchecked\b|\brequired\b/.test(box));

["$29", "$39", "$59", "$79", "$390", "$790", "March 31, 2027", "200 minutes a month", "300 replies a month", "300 texts a month", "1,000 texts a month", "No setup fee",
  "We’ll send your login here.", "We’ll email you a secure Stripe link to save your card.", "You won’t be charged until your texting is live.", "You’re signed up. Now confirm your email.",
  "Within one business day of confirming: your login and a secure card link arrive by email.", "Next: phone companies approve your texting. It could be the same day, or it could take a few business days.",
  "Then you go live: forward your calls, make one test call, and billing starts.", "How do I cancel?", "Example business and conversation. AI answers, AI replies and review requests are on the Growth plan.",
  "Texts come from your dedicated number, and replies go there too.", "By signing up you agree to our Terms and acknowledge our Privacy Policy."]
  .forEach(s => ok("homepage says: " + s, text.includes(s)));
const prices = [...new Set(index.match(/\$[\d,]+/g))].filter(p => !["$0", "$1,850", "$1,200", "$450", "$2,150"].includes(p)).sort();
ok("no other price on the homepage", prices.join() === ["$29", "$39", "$390", "$59", "$79", "$790"].sort().join(), prices.join(" "));

const PAGES = ["index.html", "privacy.html", "terms.html", "book/index.html"];
const site = PAGES.concat("js/site.js", "js/config.js", "css/site.css").map(read).join("\n");
ok("no $99, $199 or free trial offer", !/\$\s?99(?!\d)|\$\s?199|\d+-day|free for \d/i.test(site) && (site.match(/free trial/gi) || []).length === 1 && /There is no free trial/.test(read("terms.html")));
ok("nothing pretend: no design-demo wording", !/design demo|start the demo again|go to stripe|you’re in\. finish|we’ll save this/i.test(index));
ok("no unlimited AI, HIPAA or healthcare claim", !/unlimited|hipaa|healthcare|dental|medical/i.test(index));
ok("no welcome or cancel page", !fs.existsSync(path.join(ROOT, "welcome")) && !fs.existsSync(path.join(ROOT, "cancel")) && !/\/(welcome|cancel)\b/.test(site));
ok("no draft comments in privacy or terms", !/<!--[^>]*draft/i.test(read("privacy.html") + read("terms.html")));
const loaded = [...PAGES.slice(0, 3).map(read).join("\n").matchAll(/<(?:script|img|source|iframe)\b[^>]*\bsrc="([^"]+)"|<link\b(?=[^>]*rel="(?:stylesheet|preload|preconnect|icon|apple-touch-icon)")[^>]*\bhref="([^"]+)"/g)].map(m => m[1] || m[2]);
ok("no file is loaded from another site", loaded.length > 5 && loaded.every(u => u.startsWith("/") && !u.startsWith("//")) && !/url\(\s*["']?https?:/i.test(read("css/site.css")) && !/fonts\.g/.test(site), loaded.join(" "));
ok("every local file referred to exists", loaded.every(u => fs.existsSync(path.join(ROOT, u.split("?")[0]))));
ok("Figtree licence ships with the font", fs.existsSync(path.join(ROOT, "assets/fonts/figtree-LICENSE.txt")) && fs.existsSync(path.join(ROOT, "assets/fonts/figtree.woff2")));
ok("CNAME is morvextech.com", read("CNAME").trim() === "morvextech.com");
ok('the signup is at id="book"', /id="book"/.test(index));
process.exit(fails ? 1 : 0);

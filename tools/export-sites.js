#!/usr/bin/env node
/* Writes the three website templates, and the privacy, terms and texts pages every customer site needs, as code for HighLevel:
   node tools/export-sites.js <folder>
   Each look gives two blocks. "1-top" goes above the Services booking element, "2-bottom" below it. */
const fs = require("fs"), path = require("path"), S = require("../js/sites.js");
const out = process.argv[2]; if (!out) { console.error("Give a folder to write to."); process.exit(1); }
const LOOKS = Object.keys(S.LOOKS), css = fs.readFileSync(path.join(__dirname, "../css/sites.css"), "utf8").replace(/url\(\//g, "url(https://morvextech.com/");
const d = { name: "{{location.name}}", phone: "{{custom_values.site_phone}}", dial: "{{custom_values.site_phone}}", address: "{{custom_values.site_address}}", legal: "{{custom_values.legal_name}}", headline: "{{custom_values.site_headline}}",
  areas: "{{custom_values.site_areas}}", hours: "{{custom_values.site_hours}}", photo: "{{custom_values.site_photo}}", services: [], links: { privacy: "/privacy", terms: "/terms", texts: "/texts" } };
LOOKS.forEach(look => {
  const mine = css.split("\n").filter(l => !LOOKS.some(o => o !== look && l.trim().startsWith(".ws-" + o))).join("\n");
  const p = S.parts(look, d), dir = path.join(out, look); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "1-top.html"), `<style>\n${mine}</style>\n<div class="ws ws-${look}">${p.top}</div>\n`);
  fs.writeFileSync(path.join(dir, "2-bottom.html"), `<div class="ws ws-${look}">${p.bottom}</div>\n`);
});
/* The same two pages for every look. Phone companies read them before they approve texting. */
const B = "{{custom_values.legal_name}}", N = "{{location.name}}", M = "{{custom_values.site_email}}", T = "{{custom_values.site_phone}}";
const legal = (title, body) => `<style>
.wl{max-width:720px;margin:0 auto;padding:40px 20px 72px;font-family:Arial,sans-serif;font-size:17px;line-height:1.6;color:#17150f;overflow-wrap:break-word}
.wl h1{font-size:34px;line-height:1.15;margin:20px 0 8px}
.wl h2{font-size:21px;line-height:1.3;margin:32px 0 6px}
.wl p{margin:0 0 12px}
.wl a{color:inherit}
</style>
<div class="wl"><p><a href="/">Back to ${N}</a></p><h1>${title}</h1><p>${N} is run by ${B}. Last updated {{custom_values.site_policy_date}}.</p>
${body.map(([h, ...ps]) => `<h2>${h}</h2>` + ps.map(p => `<p>${p}</p>`).join("")).join("\n")}
</div>
`;
const contact = `Call ${T} or email ${M}.`;
fs.writeFileSync(path.join(out, "privacy.html"), legal("Privacy policy", [
  ["What we collect", "Your name, phone number, email, the service you want, your appointment details and any messages you send us. If you call and an automated assistant answers, the call may be recorded and transcribed."],
  ["How we use it", "To answer you, book your visit, remind you about it and ask how it went. We don’t sell your information."],
  ["Text messages", "We text you only if you contact us or agree to texts. Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help.",
    "We do not share or sell your mobile number, or your consent to get texts, to third parties or affiliates for marketing or promotional purposes."],
  ["Who helps us", "Companies that run our phone, texting, booking and payment systems handle your details so they can do that work for us. They may not use them for their own marketing."],
  ["Your choices", "You can ask to see, correct or delete your details. " + contact]
]));
fs.writeFileSync(path.join(out, "terms.html"), legal("Terms", [
  ["Booking with us", "When you book, we’ll confirm the day and time. If you need to change or cancel, tell us as soon as you can. If a deposit applies, you’ll see the amount before you pay."],
  ["Text messages from " + N, "If you agree to texts, " + N + " may send you booking confirmations, reminders, replies to your questions and review requests. Message frequency varies. Message and data rates may apply.",
    "Reply STOP to opt out at any time. Reply HELP for help, or contact us. You don’t have to agree to texts to use our services.", "Phone companies are not liable for delayed or undelivered messages."],
  ["Your privacy", 'Read our <a href="/privacy">privacy policy</a> to see how we handle your details.'],
  ["Contact us", contact]
]));
/* The page a phone company reviewer opens to see how people agree to texts. The HighLevel form goes straight under it. */
fs.writeFileSync(path.join(out, "texts.html"), legal("Get texts from " + N, [
  ["What you’ll get", "Replies when we miss your call, answers to your questions, booking confirmations, appointment reminders, and a review request after a finished job."],
  ["What to know", "Message frequency varies. Message and data rates may apply. Reply STOP to opt out or HELP for help. You don’t have to agree to texts to book with us.",
    'Read our <a href="/privacy">privacy policy</a> and <a href="/terms">terms</a>.'],
  ["By phone", "You can also call " + T + ". Our greeting says that if we miss your call, we may text you back at the number you called from. Reply STOP to opt out."],
  ["By form", "Add your details and tick the box below."]
]));
console.log("wrote " + LOOKS.length + " templates, privacy, terms and texts to " + out);

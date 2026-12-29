#!/usr/bin/env node
/* Writes the three website templates as code for HighLevel: node tools/export-sites.js <folder>
   Each look gives two blocks. "1-top" goes above the Services booking element, "2-bottom" below it. */
const fs = require("fs"), path = require("path"), S = require("../js/sites.js");
const out = process.argv[2]; if (!out) { console.error("Give a folder to write to."); process.exit(1); }
const LOOKS = Object.keys(S.LOOKS), css = fs.readFileSync(path.join(__dirname, "../css/sites.css"), "utf8").replace(/url\(\//g, "url(https://morvextech.com/");
const d = { name: "{{location.name}}", phone: "{{custom_values.site_phone}}", dial: "{{location.phone}}", address: "{{location.full_address}}", legal: "{{custom_values.legal_name}}", headline: "{{custom_values.site_headline}}",
  areas: "{{custom_values.site_areas}}", hours: "{{custom_values.site_hours}}", photo: "{{custom_values.site_photo}}", services: [] };
LOOKS.forEach(look => {
  const mine = css.split("\n").filter(l => !LOOKS.some(o => o !== look && l.trim().startsWith(".ws-" + o))).join("\n");
  const p = S.parts(look, d), dir = path.join(out, look); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "1-top.html"), `<style>\n${mine}</style>\n<div class="ws ws-${look}">${p.top}</div>\n`);
  fs.writeFileSync(path.join(dir, "2-bottom.html"), `<div class="ws ws-${look}">${p.bottom}</div>\n`);
});
console.log("wrote " + LOOKS.length + " templates to " + out);

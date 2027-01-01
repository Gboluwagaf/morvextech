#!/usr/bin/env node
/* Adds a content-based version to every local CSS and JS link, so a returning visitor never gets new HTML with
   old CSS or JS (GitHub Pages caches files for 10 minutes and the file names do not change).

     node tools/version-assets.js           update the versions in place
     node tools/version-assets.js --check   change nothing; exit 1 and list what is out of date
     ROOT=/some/dir ...                     work on another copy of the site (used by the test)

   The version is the first 8 hex characters of a SHA-256 of the file. */
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(process.env.ROOT || path.join(__dirname, ".."));
const PAGES = ["index.html", "privacy.html", "terms.html", "404.html", "demo/index.html", "setup/index.html", "confirmed/index.html"];
const CHECK = process.argv.includes("--check");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const sha = s => crypto.createHash("sha256").update(s).digest("hex").slice(0, 8);
const cache = {};
function version(rel) {
  if (cache[rel]) return cache[rel];
  const body = Buffer.from(fs.readFileSync(path.join(ROOT, rel))).toString("latin1");
  return (cache[rel] = sha(body));
}
const problems = [];
function fix(file, text, re, rel) {                              // rel(match) -> file path relative to ROOT
  return text.replace(re, (m, pre, url, old, post) => {
    const f = url.replace(/^\//, ""); if (!fs.existsSync(path.join(ROOT, f))) { problems.push(`${file}: ${url} does not exist`); return m; }
    const v = version(f), want = `${url}?v=${v}`;
    if (old !== `?v=${v}`) problems.push(`${file}: ${url} has ${old ? old.slice(1) : "no version"}, should be v=${v}`);
    return pre + want + post;
  });
}
const LINK = /(<(?:link|script)\b[^>]*?\b(?:href|src)=")(\/(?:css|js|vendor)\/[^"?#]+)(\?v=[0-9a-f]*)?(")/g;
PAGES.forEach(p => {
  const before = read(p), after = fix(p, before, LINK);
  if (!CHECK && after !== before) fs.writeFileSync(path.join(ROOT, p), after);
});
if (CHECK) {
  if (problems.length) { console.error("Asset versions are out of date. Run: node tools/version-assets.js\n  " + problems.join("\n  ")); process.exit(1); }
  console.log("asset versions are current"); process.exit(0);
}
console.log(problems.length ? "updated:\n  " + problems.join("\n  ") : "already current");

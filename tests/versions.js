/* Fails if any CSS/JS version in index.html, privacy.html, terms.html, 404.html or demo/index.html is out of date.
   Also proves the check can fail: it copies the site, edits a stylesheet and a script, and expects the copy to be rejected.
   Fix a failure with: node tools/version-assets.js */
const { spawnSync } = require("child_process"), fs = require("fs"), os = require("os"), path = require("path");
const repo = path.join(__dirname, ".."), tool = path.join(repo, "tools", "version-assets.js");
const run = root => spawnSync(process.execPath, [tool, "--check"], { env: { ...process.env, ROOT: root }, encoding: "utf8" });
let fails = 0; const ok = (n, c, extra) => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : "\n" + (extra || ""))); if (!c) fails++; };
const real = run(repo); ok("versions are current", real.status === 0, real.stderr);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ver-"));
fs.mkdirSync(path.join(tmp, "demo"), { recursive: true });
fs.mkdirSync(path.join(tmp, "setup"), { recursive: true });
fs.mkdirSync(path.join(tmp, "confirmed"), { recursive: true });
["index.html", "privacy.html", "terms.html", "404.html", "demo/index.html", "setup/index.html", "confirmed/index.html"].forEach(f => fs.copyFileSync(path.join(repo, f), path.join(tmp, f)));
["css", "js"].forEach(d => fs.cpSync(path.join(repo, d), path.join(tmp, d), { recursive: true }));
ok("copy is current", run(tmp).status === 0);
fs.appendFileSync(path.join(tmp, "css/site.css"), "\n/* changed */\n");
let r = run(tmp); ok("changed stylesheet is caught", r.status === 1 && /site\.css/.test(r.stderr), r.stderr);
fs.copyFileSync(path.join(repo, "css/site.css"), path.join(tmp, "css/site.css"));
fs.appendFileSync(path.join(tmp, "js/site.js"), "\n// changed\n");
r = run(tmp); ok("changed script is caught", r.status === 1 && /site\.js/.test(r.stderr), r.stderr);
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(fails ? 1 : 0);

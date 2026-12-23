/* Fails if any CSS/JS version in index.html, privacy.html, terms.html or the Three.js import in js/hero.js is out of date.
   Also proves the check can fail: it copies the site, edits a stylesheet, and expects the copy to be rejected.
   Fix a failure with: node tools/version-assets.js */
const { spawnSync } = require("child_process"), fs = require("fs"), os = require("os"), path = require("path");
const repo = path.join(__dirname, ".."), tool = path.join(repo, "tools", "version-assets.js");
const run = root => spawnSync(process.execPath, [tool, "--check"], { env: { ...process.env, ROOT: root }, encoding: "utf8" });
let fails = 0; const ok = (n, c, extra) => { console.log((c ? "PASS " : "FAIL ") + n + (c ? "" : "\n" + (extra || ""))); if (!c) fails++; };
const real = run(repo); ok("versions are current", real.status === 0, real.stderr);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ver-"));
["index.html", "privacy.html", "terms.html"].forEach(f => fs.copyFileSync(path.join(repo, f), path.join(tmp, f)));
["css", "js", "vendor"].forEach(d => fs.cpSync(path.join(repo, d), path.join(tmp, d), { recursive: true }));
ok("copy is current", run(tmp).status === 0);
fs.appendFileSync(path.join(tmp, "css/signal.css"), "\n/* changed */\n");
let r = run(tmp); ok("changed stylesheet is caught", r.status === 1 && /signal\.css/.test(r.stderr), r.stderr);
fs.copyFileSync(path.join(repo, "css/signal.css"), path.join(tmp, "css/signal.css"));
fs.appendFileSync(path.join(tmp, "vendor/three.module.min.js"), "\n// changed\n");
r = run(tmp); ok("changed Three.js is caught (hero.js and its page link)", r.status === 1 && /three\.module/.test(r.stderr) && /hero\.js/.test(r.stderr), r.stderr);
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(fails ? 1 : 0);

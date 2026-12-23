// Run from the repository root with Node 18+. No third-party packages.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const read = path => fs.readFileSync(path, "utf8");
const manifest = JSON.parse(read("manifest.json"));
assert.deepEqual(manifest.permissions, ["storage"]);
assert.deepEqual(manifest.content_scripts[0].matches, ["https://*/*", "http://*/*"]);
for (const file of ["popup.js", ...manifest.content_scripts[0].js]) {
  const source = read(file);
  new vm.Script(source);
  assert.doesNotMatch(source, /sync\.set\(|\bfetch\s*\(|XMLHttpRequest|innerHTML|\beval\s*\(/);
}
const local = { enabled: false };
let reads = 0;
const storage = {
  local: { get: async keys => Object.fromEntries(keys.filter(k => k in local).map(k => [k, local[k]])),
    set: async data => Object.assign(local, data) },
  sync: { get: async () => { reads++; return { customWords: "測試詞", enabled: true, dim: false }; } }
};
const context = vm.createContext({ chrome: { storage } });
const settings = vm.runInContext(read("settings.js") + "\ncbmSettings", context);
async function test() {
  let cfg = await settings.read("a.test");
  assert.equal(cfg.enabled, false);
  assert.equal(cfg.dim, false);
  assert.equal(cfg.customWords, "測試詞");
  assert.equal(cfg.allowed, true);
  local[cfg.siteKey] = false;
  assert.equal((await settings.read("a.test")).allowed, false);
  assert.equal((await settings.read("b.test")).allowed, true);
  local.onlyListed = true;
  local[cfg.siteKey] = true;
  assert.equal((await settings.read("a.test")).allowed, true);
  assert.equal((await settings.read("b.test")).allowed, false);
  assert.equal(reads, 1);
  const classes = new Set(["original"]);
  const el = { title: "原有標題", classList: { add: k => classes.add(k),
    remove: k => classes.delete(k), contains: k => classes.has(k) },
    before(badge) { this.badge = badge; } };
  context.document = { createElement: () => ({ setAttribute() {}, remove() { this.removed = true; } }) };
  context.location = { hostname: "a.test" };
  const api = vm.runInContext(read("content.js").split("const observer =")[0] +
    'customWords = ["測試詞", ".*"]; return { bestLine, mark, clearMark }; })()', context);
  assert.equal(api.bestLine("今天下午開例會").score, 0);
  assert.ok(api.bestLine("這些人的AI恐不能用了").score >= 3);
  const best = api.bestLine("這是我的測試詞");
  assert.equal(best.score, 3);
  api.mark(el, best);
  assert.ok(!el.badge.title.includes("測試詞"));
  assert.equal(el.title, "原有標題");
  api.clearMark(el);
  assert.ok(el.badge.removed);
  assert.deepEqual([...classes], ["original"]);
  console.log("PASS: manifest, syntax, storage migration, site modes, scoring, badge privacy and cleanup");
}
test().catch(error => { console.error(error); process.exitCode = 1; });

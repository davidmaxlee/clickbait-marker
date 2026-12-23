// Minimal DOM and Chrome mocks for the complete content script.
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
let observe, onSettings, message, scheduled;
const cfg = { migrated: true, enabled: true, dim: true };
const text = { nodeType: 3, data: "今天下午開例會" };
const classes = new Set();
const el = { nodeType: 1, isConnected: true, childElementCount: 0,
  matches: s => s.startsWith("a,"), closest: () => null, querySelector: () => null,
  contains: () => false, before(b) { this.badge = b; b.nextSibling = this; },
  classList: { add: k => classes.add(k), remove: k => classes.delete(k),
    contains: k => classes.has(k) } };
text.parentElement = el;
const context = vm.createContext({
  location: { hostname: "news.test" }, performance,
  setTimeout(fn) { scheduled = fn; return 1; }, clearTimeout() { scheduled = null; },
  NodeFilter: { SHOW_ELEMENT: 1, SHOW_TEXT: 4 },
  MutationObserver: class { constructor(fn) { observe = fn; } observe() {} disconnect() {} },
  chrome: { runtime: { onMessage: { addListener(fn) { message = fn; } } },
    storage: { local: { get: async () => ({ ...cfg }) },
      onChanged: { addListener(fn) { onSettings = fn; } } } },
  document: { documentElement: el,
    createElement: () => ({ isConnected: true, setAttribute() {}, remove() { this.isConnected = false; } }),
    createTreeWalker(root, what) {
      let child = what === 5 ? text : null;
      return { nextNode() { const value = child; child = null; return value; } };
    } }
});
function flush(expected) {
  for (let i = 0; scheduled && i < 10; i++) {
    const fn = scheduled;
    scheduled = null;
    fn();
  }
  assert.ok(!scheduled);
  let count;
  message({ type: "cbm-ask" }, {}, response => count = response.count);
  assert.equal(count, expected);
}
async function test() {
  for (const path of ["settings.js", "content.js"]) vm.runInContext(fs.readFileSync(path, "utf8"), context);
  await new Promise(setImmediate);
  flush(0);
  text.data = "這些人的AI恐不能用了";
  observe([{ type: "characterData", target: text }]);
  flush(1);
  const badge = el.badge;
  observe([{ type: "childList", addedNodes: [badge], removedNodes: [] }]);
  flush(1);
  assert.equal(el.badge, badge);
  text.data = "今天下午開例會";
  observe([{ type: "characterData", target: text }]);
  flush(0);
  assert.ok(!badge.isConnected);
  text.data = "這些人的AI恐不能用了";
  observe([{ type: "childList", target: el, addedNodes: [el], removedNodes: [] }]);
  flush(1);
  cfg.enabled = false;
  onSettings({ enabled: {} }, "local");
  await new Promise(setImmediate);
  flush(0);
  assert.equal(classes.size, 0);
  console.log("PASS: initial, text edits, own mutations, insertion, count, disable");
}
test().catch(error => { console.error(error); process.exitCode = 1; });

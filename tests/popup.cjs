// Run with node tests/popup.cjs from the repository root.
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const controls = {};
const cfg = { enabled: true, allowed: true, siteKey: "site:news.test", customWords: "" };
let page = { host: "news.test", count: 0 };
let tick;
const context = {
  document: { getElementById: id => controls[id] ??= {}, querySelectorAll: () => [] },
  cbmSettings: { read: async () => cfg },
  chrome: {
    storage: { local: { set: async data => Object.assign(cfg, data) } },
    tabs: {
      query: async () => [{ id: 42 }],
      async sendMessage(id, msg, options) {
        assert.equal(id, 42);
        assert.equal(options.frameId, 0);
        assert.equal(msg.type, "cbm-ask");
        if (!page) throw Error("no listener");
        return page;
      }
    }
  },
  setTimeout(fn, delay) { assert.equal(delay, 500); tick = fn; }
};
async function run() {
  await vm.runInNewContext(fs.readFileSync("popup.js", "utf8"), context);
  const expect = n => assert.equal(controls.count.textContent, "這一頁標記了 " + n + " 個");
  expect(0);
  page.count = 12;
  await tick();
  expect(12);
  await controls.customWords.oninput({ target: { value: "新詞" } });
  expect(12);
  await controls.enabled.onchange({ target: { checked: false } });
  expect(12);
  page.count = 0;
  await tick();
  expect(0);
  page = null;
  await tick();
  assert.equal(controls.count.textContent, "此頁暫時無法計數");
  page = { host: "news.test", count: 3 };
  await tick();
  expect(3);
  console.log("PASS: popup zero, updates, settings, disconnect and recovery");
}
run().catch(error => { console.error(error); process.exitCode = 1; });

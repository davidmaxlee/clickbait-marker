const byId = id => document.getElementById(id);
const local = chrome.storage.local;
const statusLine = byId("status");
const controls = [...document.querySelectorAll("input,textarea,button")];
controls.forEach(control => control.disabled = true);

function showCount(page) {
  const label = page && Number.isInteger(page.count) && page.count >= 0
    ? "這一頁標記了 " + page.count + " 個"
    : "此頁暫時無法計數";
  if (byId("count").textContent !== label) byId("count").textContent = label;
}

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  // Only ask the original tab's top frame while this popup exists.
  async function snapshot() {
    if (tab?.id == null) return null;
    return chrome.tabs.sendMessage(tab.id, { type: "cbm-ask" }, { frameId: 0 })
      .catch(() => null);
  }
  const page = await snapshot();
  const host = page?.host || "";
  showCount(page);
  if (host) {
    async function refresh() {
      const next = await snapshot();
      showCount(next?.host === host ? next : null);
      setTimeout(refresh, 500);
    }
    setTimeout(refresh, 500);
  }
  let cfg = await cbmSettings.read(host);
  function render() {
    for (const key of ["enabled", "dim", "onlyListed"]) byId(key).checked = cfg[key];
    byId("host").textContent = host || "此頁無法掃描，更新後請重新整理網頁。";
    byId("site").disabled = !host;
    byId("site").checked = !!host && cfg.allowed;
    byId("reset").disabled = !host || !(cfg.siteKey in cfg);
  }
  controls.forEach(control => control.disabled = false);
  render();
  byId("customWords").value = cfg.customWords;
  async function save(key, value) {
    try {
      if (value === undefined) await local.remove(key);
      else await local.set({ [key]: value });
      statusLine.textContent = "已儲存到本機";
      if (key !== "customWords") {
        cfg = await cbmSettings.read(host);
        render();
      }
    } catch {
      render();
      statusLine.textContent = "儲存失敗，請重新開啟面板確認設定。";
    }
  }
  for (const key of ["enabled", "dim", "onlyListed"]) {
    byId(key).onchange = event => save(key, event.target.checked);
  }
  byId("site").onchange = event => save(cfg.siteKey, event.target.checked);
  byId("reset").onclick = () => save(cfg.siteKey, undefined);
  byId("customWords").oninput = event => save("customWords", event.target.value);
  byId("cleanup").onclick = async () => {
    if (!confirm("確定刪除同步區的舊設定和自訂詞庫？其他裝置也可能受到影響。")) return;
    try {
      await chrome.storage.sync.remove(cbmSettings.legacyKeys);
      statusLine.textContent = "已清除舊同步資料，本機設定保留。";
    } catch {
      statusLine.textContent = "清除失敗，請稍後再試。";
    }
  };
}
init().catch(() => { showCount(null); statusLine.textContent = "無法讀取設定，請重新開啟面板。"; });

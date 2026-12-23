const byId = id => document.getElementById(id);
const local = chrome.storage.local;
const statusLine = byId("status");
const controls = [...document.querySelectorAll("input,textarea,button")];
controls.forEach(control => control.disabled = true);

async function currentPage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id == null) return;
  return chrome.tabs.sendMessage(tab.id, { type: "cbm-ask" }, { frameId: 0 });
}

async function init() {
  const page = await currentPage().catch(() => null);
  const host = page?.host || "";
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
  byId("count").textContent = host ? "開啟面板時，這一頁標記了 " + page.count + " 個" : "";
  byId("customWords").value = cfg.customWords;
  async function save(key, value) {
    try {
      if (value === undefined) await local.remove(key);
      else await local.set({ [key]: value });
      statusLine.textContent = "已儲存到本機";
      byId("count").textContent = "";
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
init().catch(() => { statusLine.textContent = "無法讀取設定，請重新開啟面板。"; });

const enabledBox = document.getElementById("enabled");
const dimBox = document.getElementById("dim");
const countEl = document.getElementById("count");
const customBox = document.getElementById("customWords");

chrome.storage.sync.get({ enabled: true, dim: true, customWords: "" }, (cfg) => {
  enabledBox.checked = cfg.enabled;
  dimBox.checked = cfg.dim;
  customBox.value = cfg.customWords || "";
});

let customTimer = null;
customBox.addEventListener("input", () => {
  clearTimeout(customTimer);
  customTimer = setTimeout(() =>
    chrome.storage.sync.set({ customWords: customBox.value }), 400);
});

enabledBox.addEventListener("change", () =>
  chrome.storage.sync.set({ enabled: enabledBox.checked }));
dimBox.addEventListener("change", () =>
  chrome.storage.sync.set({ dim: dimBox.checked }));

// 問目前分頁標記了幾個
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  if (!tabs[0]) return;
  chrome.tabs.sendMessage(tabs[0].id, { type: "cbm-ask" }, () => {
    void chrome.runtime.lastError; // 沒裝 content script 的頁面就忽略
  });
});
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "cbm-count") {
    countEl.textContent = "這一頁標記了 " + msg.count + " 個";
  }
});

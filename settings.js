const cbmSettings = (() => {
  const defaults = { enabled: true, dim: true, customWords: "", onlyListed: false };
  const legacyKeys = ["enabled", "dim", "customWords"];
  async function read(host = "") {
    const { local, sync } = chrome.storage;
    const siteKey = "site:" + host;
    const data = await local.get([...Object.keys(defaults), siteKey, "migrated"]);
    if (!data.migrated) {
      const legacy = await sync.get(legacyKeys);
      const patch = { migrated: true };
      for (const key of legacyKeys) {
        if (!(key in data) && typeof legacy[key] === typeof defaults[key]) {
          patch[key] = legacy[key];
        }
      }
      await local.set(patch);
      Object.assign(data, patch);
    }
    const cfg = { ...defaults, ...data };
    return { ...cfg, siteKey, allowed: cfg[siteKey] ?? !cfg.onlyListed };
  }
  return { read, legacyKeys };
})();

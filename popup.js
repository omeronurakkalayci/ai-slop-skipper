(() => {
  "use strict";

  const DEFAULTS = window.AI_SLOP_SKIPPER_DEFAULTS || {
    enabled: true,
    deepCheck: true,
    keywords: ["ai", "ai slop", "ai generated", "sora", "yapay zeka"],
  };

  const $ = (id) => document.getElementById(id);
  const enabledEl = $("enabled");
  const deepCheckEl = $("deepCheck");
  const keywordsEl = $("keywords");
  const saveBtn = $("save");
  const resetBtn = $("reset");
  const statusEl = $("status");
  const countEl = $("count");
  const diagBody = $("diag-body");
  const rescanBtn = $("rescan");

  let statusTimer = null;
  let diagTimer = null;
  let activeTabId = null;

  function flashStatus(text) {
    statusEl.textContent = text;
    statusEl.classList.add("show");
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      statusEl.classList.remove("show");
      statusEl.textContent = "";
    }, 1600);
  }

  function parseKeywords(value) {
    const list = String(value || "")
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
    return Array.from(new Set(list));
  }

  function setCount(value) {
    countEl.textContent = String(Number(value) || 0);
  }

  function sendToTab(tabId, message) {
    return new Promise((resolve) => {
      if (tabId == null) {
        resolve(null);
        return;
      }
      try {
        chrome.tabs.sendMessage(tabId, message, (response) => {
          if (chrome.runtime.lastError) {
            resolve(null);
            return;
          }
          resolve(response || null);
        });
      } catch (_) {
        resolve(null);
      }
    });
  }

  function renderDiag(status) {
    diagBody.textContent = "";

    const add = (label, value, cls) => {
      const row = document.createElement("div");
      row.className = "diag-row" + (cls ? " " + cls : "");
      const key = document.createElement("span");
      key.className = "diag-key";
      key.textContent = label;
      const val = document.createElement("span");
      val.className = "diag-val";
      val.textContent = value;
      row.appendChild(key);
      row.appendChild(val);
      diagBody.appendChild(row);
    };

    if (!status) {
      add(
        "Durum",
        "Bu sekmede içerik betiği yok. YouTube sekmesini yenileyin (F5); eklentiyi yeni yüklediyseniz extensions sayfasından yeniden yükleyin.",
        "warn"
      );
      return;
    }

    add("Sürüm", status.version || "?");
    add("Sayfa", status.onShorts ? "Shorts" : "Shorts sayfası değil", status.onShorts ? "ok" : "warn");

    if (!status.onShorts) {
      add("İpucu", "Bir Shorts açın (youtube.com/shorts/...).", "warn");
      return;
    }
    if (!status.enabled) add("Eklenti", "Kapalı", "warn");

    const active = status.active || {};
    add(
      "Aktif Short",
      active.reelFound ? active.id || "?" : "Bulunamadı",
      active.reelFound ? "ok" : "warn"
    );
    add("Resmi AI etiketi", active.label ? active.label : "yok", active.label ? "ok" : "");
    add("Kelime eşleşmesi", active.keyword ? active.keyword : "yok", active.keyword ? "ok" : "");
    if (active.matchContext) add("Eşleşme bağlamı", active.matchContext);

    const deepLabels = {
      off: "kapalı",
      pending: "bekliyor",
      clean: "temiz",
      ai: "AI bulundu",
      error: "hata (sayfa okunamadı)",
    };
    add("Sayfa verisi", deepLabels[active.deep] || String(active.deep || "-"), active.deep === "ai" ? "ok" : "");
    add("Sonraki butonu", active.nextButton ? "bulundu" : "bulunamadı", active.nextButton ? "ok" : "warn");

    if (status.lastSkip) {
      add("Son atlama", (status.lastSkip.match || "") + " · " + (status.lastSkip.id || ""));
    }
    add("Oturumda atlanan", String(status.skippedSession || 0));
    if (active.textSample) add("Okunan metin", active.textSample);
  }

  async function refreshDiag() {
    const status = await sendToTab(activeTabId, { type: "aislop:getStatus" });
    renderDiag(status);
    return status;
  }

  function startDiag() {
    refreshDiag();
    clearInterval(diagTimer);
    diagTimer = setInterval(refreshDiag, 900);
  }

  async function init() {
    const sync = await chrome.storage.sync.get({
      enabled: DEFAULTS.enabled,
      deepCheck: DEFAULTS.deepCheck !== false,
      keywords: DEFAULTS.keywords,
    });

    enabledEl.checked = !!sync.enabled;
    deepCheckEl.checked = sync.deepCheck !== false;
    keywordsEl.value = (Array.isArray(sync.keywords) ? sync.keywords : DEFAULTS.keywords).join("\n");

    const local = await chrome.storage.local.get({ skippedCount: 0 });
    setCount(local.skippedCount);

    enabledEl.addEventListener("change", async () => {
      await chrome.storage.sync.set({ enabled: enabledEl.checked });
      flashStatus(enabledEl.checked ? "Etkinleştirildi" : "Devre dışı bırakıldı");
    });

    deepCheckEl.addEventListener("change", async () => {
      await chrome.storage.sync.set({ deepCheck: deepCheckEl.checked });
      flashStatus(deepCheckEl.checked ? "Sayfa verisi kontrolü açık" : "Sayfa verisi kontrolü kapalı");
    });

    saveBtn.addEventListener("click", async () => {
      const keywords = parseKeywords(keywordsEl.value);
      keywordsEl.value = keywords.join("\n");
      await chrome.storage.sync.set({ keywords });
      flashStatus("Kaydedildi (" + keywords.length + " kelime)");
    });

    keywordsEl.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") saveBtn.click();
    });

    resetBtn.addEventListener("click", async () => {
      await chrome.storage.local.set({ skippedCount: 0 });
      setCount(0);
      flashStatus("Sayaç sıfırlandı");
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.skippedCount) setCount(changes.skippedCount.newValue);
    });

    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      activeTabId = tabs && tabs[0] ? tabs[0].id : null;
    } catch (_) {
      activeTabId = null;
    }

    rescanBtn.addEventListener("click", async () => {
      const status = await sendToTab(activeTabId, { type: "aislop:rescan" });
      renderDiag(status);
      flashStatus(status ? "Yeniden tarandı" : "Bu sekmede içerik betiği yok");
    });

    startDiag();
  }

  init();
})();

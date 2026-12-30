(() => {
  "use strict";

  const DEFAULTS = window.AI_SLOP_SKIPPER_DEFAULTS || {
    enabled: true,
    deepCheck: true,
    showWarning: true,
    autoAdvance: false,
    keywords: ["ai", "ai slop", "ai generated", "sora", "yapay zeka"],
    excludeKeywords: [],
    whitelist: [],
    blacklist: [],
  };

  const $ = (id) => document.getElementById(id);
  const enabledEl = $("enabled");
  const deepCheckEl = $("deepCheck");
  const showWarningEl = $("showWarning");
  const autoAdvanceEl = $("autoAdvance");
  const keywordsEl = $("keywords");
  const excludeKeywordsEl = $("excludeKeywords");
  const whitelistAddEl = $("whitelistAdd");
  const blacklistAddEl = $("blacklistAdd");
  const activeChannelEl = $("activeChannel");
  const whitelistChipsEl = $("whitelistChips");
  const blacklistChipsEl = $("blacklistChips");
  const recentListEl = $("recentList");
  const saveBtn = $("save");
  const resetBtn = $("reset");
  const statusEl = $("status");
  const countEl = $("count");
  const diagBody = $("diag-body");
  const rescanBtn = $("rescan");

  let statusTimer = null;
  let diagTimer = null;
  let activeTabId = null;
  let channelLists = { whitelist: [], blacklist: [] };
  let currentChannel = null;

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

  function normalizeChannelKey(value) {
    const raw = String(value == null ? "" : value).trim();
    if (!raw) return null;
    if (raw.charAt(0) === "@" || raw.toLowerCase().indexOf("name:") === 0) {
      return raw.toLowerCase();
    }
    return "@" + raw.toLowerCase();
  }

  function toChannelList(value) {
    if (!Array.isArray(value)) return [];
    const out = [];
    const seen = new Set();
    for (const item of value) {
      if (!item) continue;
      const key = normalizeChannelKey(typeof item === "string" ? item : item.key);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push({
        key,
        label:
          typeof item === "string"
            ? item
            : String(item.label || item.key || key),
      });
    }
    return out;
  }

  function setCount(value) {
    countEl.textContent = String(Number(value) || 0);
  }

  // ---- Kanal listeleri ----

  function renderChips() {
    renderChipList(whitelistChipsEl, channelLists.whitelist, "whitelist");
    renderChipList(blacklistChipsEl, channelLists.blacklist, "blacklist");
  }

  function renderChipList(container, list, listName) {
    container.textContent = "";
    if (!list.length) {
      const empty = document.createElement("span");
      empty.className = "chip-empty";
      empty.textContent = "Boş";
      container.appendChild(empty);
      return;
    }

    for (const item of list) {
      const chip = document.createElement("span");
      chip.className = "chip " + (listName === "whitelist" ? "white" : "black");

      const text = document.createElement("span");
      text.className = "chip-text";
      text.textContent = item.label || item.key;
      text.title = item.key;

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "chip-x";
      remove.textContent = "×";
      remove.title = "Listeden çıkar";
      remove.addEventListener("click", () => removeFromList(listName, item.key));

      chip.appendChild(text);
      chip.appendChild(remove);
      container.appendChild(chip);
    }
  }

  async function writeList(listName, list) {
    await chrome.storage.sync.set({ [listName]: list });
    channelLists[listName] = list;
    renderChips();
    renderChannel();
  }

  async function removeFromList(listName, key) {
    const next = channelLists[listName].filter((item) => item.key !== key);
    await writeList(listName, next);
    flashStatus(listName === "whitelist" ? "Beyaz listeden çıkarıldı" : "Kara listeden çıkarıldı");
  }

  async function addToList(listName, channel) {
    if (!channel || !channel.key) return;
    const other = listName === "whitelist" ? "blacklist" : "whitelist";
    const label = channel.name || channel.key;

    const current = channelLists[listName];
    if (current.some((item) => item.key === channel.key)) {
      flashStatus("Kanal zaten listede");
      return;
    }

    const next = current.concat([{ key: channel.key, label }]);
    const otherNext = channelLists[other].filter((item) => item.key !== channel.key);

    await chrome.storage.sync.set({ [listName]: next, [other]: otherNext });
    channelLists[listName] = next;
    channelLists[other] = otherNext;
    renderChips();
    renderChannel();
    flashStatus(
      listName === "whitelist" ? "Kanal beyaz listeye eklendi" : "Kanal kara listeye eklendi"
    );
  }

  function renderChannel() {
    const channel = currentChannel;
    if (!channel || !channel.key) {
      activeChannelEl.textContent = "Kanal okunuyor…";
      whitelistAddEl.disabled = true;
      blacklistAddEl.disabled = true;
      return;
    }

    activeChannelEl.textContent = channel.name || channel.key;
    activeChannelEl.title = channel.key;

    const inWhite = channelLists.whitelist.some((item) => item.key === channel.key);
    const inBlack = channelLists.blacklist.some((item) => item.key === channel.key);

    whitelistAddEl.disabled = inWhite;
    whitelistAddEl.textContent = inWhite
      ? "Beyaz listede ✓"
      : "Kanalı Hariç Tut (Beyaz Liste)";
    blacklistAddEl.disabled = inBlack;
    blacklistAddEl.textContent = inBlack
      ? "Kara listede ✓"
      : "Kanalı Her Zaman Atla (Kara Liste)";
  }

  // ---- Son atlananlar ----

  function renderRecent(list) {
    recentListEl.textContent = "";
    const items = Array.isArray(list) ? list.slice(0, 5) : [];

    if (!items.length) {
      const empty = document.createElement("li");
      empty.className = "recent-empty";
      empty.textContent = "Henüz kayıt yok";
      recentListEl.appendChild(empty);
      return;
    }

    for (const item of items) {
      const row = document.createElement("li");
      row.className = "recent-item";

      const open = document.createElement("button");
      open.type = "button";
      open.className = "recent-open";

      const title = document.createElement("span");
      title.className = "recent-title";
      title.textContent = (item && item.title) || (item && item.id) || "?";

      const reason = document.createElement("span");
      reason.className = "recent-reason";
      reason.textContent = (item && item.reason) || "";

      open.appendChild(title);
      open.appendChild(reason);

      if (item && item.url) {
        open.title = item.url;
        open.addEventListener("click", () => {
          try {
            chrome.tabs.create({ url: item.url });
          } catch (_) {}
        });
      } else {
        open.disabled = true;
        open.title = "Bağlantı bulunamadı";
      }

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "chip-x";
      remove.textContent = "×";
      remove.title = "Kaydı sil";
      remove.addEventListener("click", () => removeRecent(item && item.id));

      row.appendChild(open);
      row.appendChild(remove);
      recentListEl.appendChild(row);
    }
  }

  async function removeRecent(id) {
    if (!id) return;
    try {
      const data = await chrome.storage.local.get({ recentSkips: [] });
      const list = Array.isArray(data.recentSkips) ? data.recentSkips : [];
      const next = list.filter((item) => !item || item.id !== id);
      await chrome.storage.local.set({ recentSkips: next });
      renderRecent(next);
      flashStatus("Kayıt silindi");
    } catch (_) {}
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
    if (status.showWarning !== undefined) {
      add(
        "Kırmızı uyarı",
        status.showWarning ? "açık" : "kapalı (sessiz atlama)",
        status.showWarning ? "ok" : "warn"
      );
    }

    const active = status.active || {};
    add(
      "Aktif Short",
      active.reelFound ? active.id || "?" : "Bulunamadı",
      active.reelFound ? "ok" : "warn"
    );
    add("Resmi AI etiketi", active.label ? active.label : "yok", active.label ? "ok" : "");
    add("Kelime eşleşmesi", active.keyword ? active.keyword : "yok", active.keyword ? "ok" : "");
    if (active.matchContext) add("Eşleşme bağlamı", active.matchContext);
    if (active.channel) {
      add(
        "Kanal",
        (active.channel.name || active.channel.key || "?") +
          (active.whitelisted ? " · beyaz listede" : active.blacklisted ? " · kara listede" : ""),
        active.whitelisted ? "ok" : active.blacklisted ? "warn" : ""
      );
    }
    if (active.excluded) add("Dışlama eşleşmesi", active.excluded, "ok");

    const deepLabels = {
      off: "kapalı",
      pending: "bekliyor",
      clean: "temiz",
      ai: "AI bulundu",
      error: "hata (sayfa okunamadı)",
      whitelisted: "beyaz liste — atlama yok",
    };
    add("Sayfa verisi", deepLabels[active.deep] || String(active.deep || "-"), active.deep === "ai" ? "ok" : "");
    add("Sonraki butonu", active.nextButton ? "bulundu" : "bulunamadı", active.nextButton ? "ok" : "warn");
    if (active.protectedVisit) {
      add("Geri dönüş koruması", "Atlanmış videoya döndünüz — atlama askıda", "");
    }

    if (status.lastSkip) {
      add("Son atlama", (status.lastSkip.match || "") + " · " + (status.lastSkip.id || ""));
    }
    add("Oturumda atlanan", String(status.skippedSession || 0));
    if (active.textSample) add("Okunan metin", active.textSample);
  }

  async function refreshDiag() {
    const status = await sendToTab(activeTabId, { type: "aislop:getStatus" });
    renderDiag(status);

    const channel = status && status.active ? status.active.channel : null;
    const key = channel && channel.key ? channel.key : null;
    const changed = (currentChannel && currentChannel.key) !== key;
    currentChannel = key ? { key, name: channel.name || key } : null;
    if (changed) renderChannel();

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
      showWarning: DEFAULTS.showWarning !== false,
      autoAdvance: !!DEFAULTS.autoAdvance,
      keywords: DEFAULTS.keywords,
      excludeKeywords: DEFAULTS.excludeKeywords || [],
      whitelist: DEFAULTS.whitelist || [],
      blacklist: DEFAULTS.blacklist || [],
    });

    enabledEl.checked = !!sync.enabled;
    deepCheckEl.checked = sync.deepCheck !== false;
    showWarningEl.checked = sync.showWarning !== false;
    autoAdvanceEl.checked = !!sync.autoAdvance;
    keywordsEl.value = (Array.isArray(sync.keywords) ? sync.keywords : DEFAULTS.keywords).join("\n");
    excludeKeywordsEl.value = (Array.isArray(sync.excludeKeywords)
      ? sync.excludeKeywords
      : []
    ).join("\n");

    channelLists.whitelist = toChannelList(sync.whitelist);
    channelLists.blacklist = toChannelList(sync.blacklist);
    renderChips();
    renderChannel();

    const local = await chrome.storage.local.get({ skippedCount: 0, recentSkips: [] });
    setCount(local.skippedCount);
    renderRecent(local.recentSkips);

    enabledEl.addEventListener("change", async () => {
      await chrome.storage.sync.set({ enabled: enabledEl.checked });
      flashStatus(enabledEl.checked ? "Etkinleştirildi" : "Devre dışı bırakıldı");
    });

    deepCheckEl.addEventListener("change", async () => {
      await chrome.storage.sync.set({ deepCheck: deepCheckEl.checked });
      flashStatus(deepCheckEl.checked ? "Sayfa verisi kontrolü açık" : "Sayfa verisi kontrolü kapalı");
    });

    showWarningEl.addEventListener("change", async () => {
      await chrome.storage.sync.set({ showWarning: showWarningEl.checked });
      flashStatus(
        showWarningEl.checked ? "Kırmızı uyarı açık" : "Kırmızı uyarı kapalı (sessiz atlama)"
      );
    });

    autoAdvanceEl.addEventListener("change", async () => {
      await chrome.storage.sync.set({ autoAdvance: autoAdvanceEl.checked });
      flashStatus(
        autoAdvanceEl.checked
          ? "Video bitince otomatik geçiş açık"
          : "Otomatik geçiş kapalı"
      );
    });

    whitelistAddEl.addEventListener("click", () => addToList("whitelist", currentChannel));
    blacklistAddEl.addEventListener("click", () => addToList("blacklist", currentChannel));

    saveBtn.addEventListener("click", async () => {
      const keywords = parseKeywords(keywordsEl.value);
      const excludeKeywords = parseKeywords(excludeKeywordsEl.value);
      keywordsEl.value = keywords.join("\n");
      excludeKeywordsEl.value = excludeKeywords.join("\n");
      await chrome.storage.sync.set({ keywords, excludeKeywords });
      flashStatus(
        "Kaydedildi (" + keywords.length + " kelime, " + excludeKeywords.length + " dışlama)"
      );
    });

    keywordsEl.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") saveBtn.click();
    });

    excludeKeywordsEl.addEventListener("keydown", (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") saveBtn.click();
    });

    resetBtn.addEventListener("click", async () => {
      await chrome.storage.local.set({ skippedCount: 0 });
      setCount(0);
      flashStatus("Sayaç sıfırlandı");
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local") {
        if (changes.skippedCount) setCount(changes.skippedCount.newValue);
        if (changes.recentSkips) renderRecent(changes.recentSkips.newValue);
        return;
      }
      if (area !== "sync") return;
      if (changes.whitelist) {
        channelLists.whitelist = toChannelList(changes.whitelist.newValue);
        renderChips();
        renderChannel();
      }
      if (changes.blacklist) {
        channelLists.blacklist = toChannelList(changes.blacklist.newValue);
        renderChips();
        renderChannel();
      }
      if (changes.autoAdvance) autoAdvanceEl.checked = !!changes.autoAdvance.newValue;
      if (changes.showWarning) showWarningEl.checked = changes.showWarning.newValue !== false;
      if (changes.deepCheck) deepCheckEl.checked = changes.deepCheck.newValue !== false;
      if (changes.enabled) enabledEl.checked = !!changes.enabled.newValue;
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

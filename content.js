(() => {
  "use strict";

  const SCRIPT_VERSION = "1.2.0";

  const DEFAULTS =
    typeof AI_SLOP_SKIPPER_DEFAULTS !== "undefined"
      ? AI_SLOP_SKIPPER_DEFAULTS
      : {
          enabled: true,
          deepCheck: true,
          showWarning: true,
          autoAdvance: false,
          keywords: ["ai", "ai slop", "ai generated", "sora", "yapay zeka"],
          excludeKeywords: [],
          whitelist: [],
          blacklist: [],
        };

  const CHECK_COOLDOWN_MS = 80;
  const SETTLE_MS = 120;
  const SKIP_GRACE_MS = 400;
  const RETRY_DELAY_MS = 700;
  const ADVANCE_LOCK_MS = 400;
  const MAX_SKIP_RETRIES = 2;
  const OVERLAY_VISIBLE_MS = 1700;
  const DEEP_CACHE_LIMIT = 80;
  const OBSERVER_POLL_MS = 400;

  // Yukarı kaydırarak geri dönülen atlanmış videoların geçici bellek geçmişi.
  const SKIPPED_HISTORY_TTL_MS = 10 * 60 * 1000;
  const SKIPPED_HISTORY_LIMIT = 60;

  const RECENT_SKIP_LIMIT = 5;
  const PAUSE_ARM_MS = 500;
  // Video bağlanıp yeni Short'a geçildiğinde eski konum sıçramalarını
  // "bitiş" ya da "geri sarma" olarak yanlış yorumlamamak için kısa bir koruma.
  const TRACK_PRIMING_MS = 1500;

  const CHANNEL_LINK_SELECTOR = 'a[href^="/@"], a[href*="youtube.com/@"]';

  const CHANNEL_CONTAINER_SELECTOR = [
    "ytd-channel-name",
    "#channel-name",
    "yt-reel-channel-bar-view-model",
    "ytd-reel-player-header-renderer",
    "yt-reel-player-header-renderer",
  ].join(", ");

  const TITLE_SELECTOR = [
    "yt-shorts-video-title-view-model",
    "#video-title",
    "h2.title",
    "video-title-view-model",
  ].join(", ");

  const COMMENT_EXCLUDE =
    "ytd-comments, #comments, #comment-teaser, ytd-comment-view-model, ytd-comment-thread-renderer, ytd-engagement-panel-section-list-renderer[target-id*='comments']";

  const TITLE_EXCLUDE =
    "yt-shorts-video-title-view-model, #video-title, h2.title, .title, ytd-channel-name, #channel-name, yt-reel-channel-bar-view-model";

  const METADATA_SELECTOR = [
    "yt-shorts-video-title-view-model",
    "yt-reel-metapanel-view-model",
    "yt-reel-channel-bar-view-model",
    "yt-reel-player-header-renderer",
    "ytd-reel-player-header-renderer",
    "#title",
    "#video-title",
    "h2.title",
    "#description",
    "ytd-channel-name",
    "#channel-name",
    ".title",
  ].join(", ");

  const AI_LABEL_SELECTOR = [
    "how-this-was-made-section-view-model",
    "[class*='HowThisWasMade' i]",
    "badge-shape",
    "ytd-badge-supported-renderer",
    "yt-badge-view-model",
    "[class*='BadgeShape' i]",
    ".ytBadgeShapeText",
    ".yt-badge-shape__text",
    ".ytReelMetapanelViewModelMetapanelItem",
    "yt-reel-metapanel-view-model [role='text']",
    "ytd-reel-player-header-renderer badge-shape",
    "ytd-reel-player-header-renderer [role='text']",
    "yt-reel-player-header-renderer [role='text']",
    "ytd-reel-player-overlay-renderer badge-shape",
    "ytd-reel-player-overlay-renderer [role='text']",
  ].join(", ");

  const AI_LABEL_ARIA_SELECTOR = [
    "[aria-label*='Made with AI' i]",
    "[aria-label*='Altered or synthetic content' i]",
    "[aria-label*='synthetic content' i]",
    "[aria-label*='How this content was made' i]",
    "[aria-label*='yapay zek' i]",
    "[aria-label*='sentetik içerik' i]",
  ].join(", ");

  const AI_LABEL_PATTERNS = [
    /altered or synthetic content/,
    /made with ai/,
    /synthetic content/,
    /değiştirilmiş veya sentetik/,
    /sentetik içerik/,
    /yapay zek/,
    /ai ile oluşturuldu/,
    /ai ile üretildi/,
    /ai ile değiştirildi/,
    /ai ile yapıldı/,
    /ai tarafından oluşturuldu/,
    /ai tarafından üretildi/,
  ];

  const AI_HELP_LINK_SELECTOR = 'a[href*="answer/14328491"], a[href*="answer/15447836"]';

  const NEXT_BUTTON_SELECTORS = [
    "#navigation-button-down button",
    "ytd-shorts #navigation-button-down button",
    ".navigation-container #navigation-button-down button",
    "#navigation-button-down [role='button']",
    "#navigation-button-down",
    "ytd-shorts button[aria-label='Next video']",
    "ytd-shorts button[aria-label='Sonraki video']",
    "ytd-shorts button[aria-label*='Next' i]",
    "button[aria-label='Next video']",
    "button[aria-label='Sonraki video']",
  ];

  const OVERLAY_CSS = `
    .frame {
      position: fixed;
      inset: 0;
      border: 6px solid #e11d2e;
      box-sizing: border-box;
      pointer-events: none;
      animation: aisFrame 1.6s ease-out forwards;
    }
    .badge {
      position: fixed;
      left: 50%;
      top: 46%;
      transform: translate(-50%, -50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.35em;
      padding: 0.32em 0.72em 0.42em;
      background: #e11d2e;
      color: #fff;
      font-family: "Arial Black", Impact, "Segoe UI", system-ui, sans-serif;
      text-align: center;
      border-radius: 0.16em;
      box-shadow: 0 20px 90px rgba(225, 29, 46, 0.55), inset 0 0 0 0.06em rgba(255, 255, 255, 0.9);
      pointer-events: none;
      user-select: none;
      animation: aisBadge 1.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    .badge .title {
      font-size: clamp(44px, 10vw, 132px);
      font-weight: 900;
      line-height: 0.95;
      letter-spacing: 0.04em;
      text-shadow: 0 0.04em 0 rgba(0, 0, 0, 0.25);
    }
    .badge .sub {
      font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
      font-weight: 700;
      font-size: clamp(13px, 2vw, 20px);
      letter-spacing: 0.06em;
      text-transform: uppercase;
      opacity: 0.95;
      max-width: 86vw;
    }
    .badge .match {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-weight: 600;
      font-size: clamp(11px, 1.5vw, 15px);
      background: rgba(0, 0, 0, 0.25);
      padding: 0.25em 0.7em;
      border-radius: 999px;
      max-width: 86vw;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    @keyframes aisFrame {
      0% { opacity: 0; }
      10% { opacity: 1; }
      80% { opacity: 1; }
      100% { opacity: 0; }
    }
    @keyframes aisBadge {
      0% { opacity: 0; transform: translate(-50%, -50%) scale(0.6) rotate(-3deg); }
      12% { opacity: 1; transform: translate(-50%, -50%) scale(1.06) rotate(0deg); }
      20% { transform: translate(-50%, -50%) scale(1); }
      80% { opacity: 1; }
      100% { opacity: 0; transform: translate(-50%, -50%) scale(0.96); }
    }
  `;

  const config = {
    enabled: !!DEFAULTS.enabled,
    deepCheck: DEFAULTS.deepCheck !== false,
    showWarning: DEFAULTS.showWarning !== false,
    autoAdvance: !!DEFAULTS.autoAdvance,
    keywords: Array.isArray(DEFAULTS.keywords) ? DEFAULTS.keywords.slice() : [],
    excludeKeywords: Array.isArray(DEFAULTS.excludeKeywords)
      ? DEFAULTS.excludeKeywords.slice()
      : [],
  };

  // Kanal listeleri: anahtar -> etiket.
  const channelLists = {
    white: new Map(),
    black: new Map(),
  };

  const diag = {
    onShorts: false,
    reelFound: false,
    id: null,
    label: null,
    keyword: null,
    matchContext: "",
    channel: null,
    excluded: null,
    deep: config.deepCheck ? "pending" : "off",
    textSample: "",
    nextButton: false,
    lastSkip: null,
    skippedSession: 0,
    updatedAt: 0,
  };

  const deepCache = new Map();

  // Atlanmış video ID'leri -> atlanma zamanı.
  // Kullanıcı yukarı kaydırarak bu videolara dönerse tekrar otomatik atlanmaz.
  const skippedHistory = new Map();

  let keywordMatchers = [];
  let excludeMatchers = [];
  let overlayHost = null;
  let overlayRemoveTimer = null;
  let lastCheck = 0;
  let checkTimer = null;
  let graceUntil = 0;
  let observerStarted = false;
  let lastAdvanceAt = 0;
  let deepController = null;

  // Otomatik geçiş (video bitince sonraki Short) için izlenen <video> elemanı.
  let trackedVideo = null;
  let videoTrack = null;
  let pauseArmTimer = null;

  let state = createState();

  function createState(id, now) {
    return {
      id: id || null,
      title: "",
      firstSeenAt: now || 0,
      skipped: false,
      skipAt: 0,
      retries: 0,
      deepId: null,
      protectedVisit: false,
      channelKey: null,
      whitelisted: false,
      blacklisted: false,
      excluded: null,
    };
  }

  function pruneSkippedHistory(now) {
    for (const [id, at] of skippedHistory) {
      if (now - at > SKIPPED_HISTORY_TTL_MS) skippedHistory.delete(id);
    }
    while (skippedHistory.size > SKIPPED_HISTORY_LIMIT) {
      const oldest = skippedHistory.keys().next().value;
      if (oldest === undefined) break;
      skippedHistory.delete(oldest);
    }
  }

  function noteSkipped(id) {
    if (!id) return;
    const now = Date.now();
    pruneSkippedHistory(now);
    skippedHistory.delete(id);
    skippedHistory.set(id, now);
  }

  function wasSkippedRecently(id) {
    if (!id) return false;
    const at = skippedHistory.get(id);
    if (at === undefined) return false;
    if (Date.now() - at > SKIPPED_HISTORY_TTL_MS) {
      skippedHistory.delete(id);
      return false;
    }
    return true;
  }

  function norm(value) {
    return String(value == null ? "" : value)
      .normalize("NFKC")
      .replace(/[\u200B-\u200D\uFEFF]/g, "")
      .replace(/İ/g, "i")
      .toLowerCase();
  }

  function compact(value) {
    return String(value || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 220);
  }

  function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function buildMatchers(keywords) {
    const list = [];
    const seen = new Set();
    for (const raw of keywords || []) {
      const keyword = norm(raw).trim();
      if (!keyword || seen.has(keyword)) continue;
      seen.add(keyword);

      let pattern = escapeRegex(keyword);
      if (/^[\p{L}\p{N}]/u.test(keyword)) pattern = "(?<![\\p{L}\\p{N}])" + pattern;
      if (/[\p{L}\p{N}]$/u.test(keyword)) pattern = pattern + "(?![\\p{L}\\p{N}])";

      try {
        list.push({ keyword, regex: new RegExp(pattern, "iu") });
      } catch (_) {}
    }
    return list;
  }

  function matchKeyword(text) {
    for (const matcher of keywordMatchers) {
      if (matcher.regex.test(text)) return matcher.keyword;
    }
    return null;
  }

  // Dışlama kelimeleri: videoda geçiyorsa atlama yapılmaz.
  function matchExclude(text) {
    for (const matcher of excludeMatchers) {
      if (matcher.regex.test(text)) return matcher.keyword;
    }
    return null;
  }

  function normalizeChannelKey(value) {
    const raw = String(value == null ? "" : value).trim();
    if (!raw) return null;
    if (raw.charAt(0) === "@" || raw.toLowerCase().indexOf("name:") === 0) {
      return raw.toLowerCase();
    }
    return "@" + raw.toLowerCase();
  }

  function channelKeyOf(channel) {
    if (!channel) return null;
    if (channel.handle) return "@" + String(channel.handle).toLowerCase();
    const name = norm(channel.name).trim();
    return name ? "name:" + name : null;
  }

  function toChannelMap(list) {
    const map = new Map();
    if (Array.isArray(list)) {
      for (const item of list) {
        if (!item) continue;
        if (typeof item === "string") {
          const key = normalizeChannelKey(item);
          if (key) map.set(key, item);
          continue;
        }
        const key = normalizeChannelKey(item.key);
        if (key) map.set(key, String(item.label || item.key));
      }
    }
    return map;
  }

  function channelLabel(key) {
    if (!key) return "";
    return channelLists.black.get(key) || channelLists.white.get(key) || key;
  }

  function findChannelIn(root) {
    if (!root || !root.querySelectorAll) return null;
    const passes = [
      root.querySelectorAll(CHANNEL_CONTAINER_SELECTOR + " a"),
      root.querySelectorAll(CHANNEL_LINK_SELECTOR),
    ];
    for (const links of passes) {
      for (const link of links) {
        if (!link || !link.closest) continue;
        if (link.closest(COMMENT_EXCLUDE)) continue;
        const href = link.getAttribute("href") || "";
        const match = href.match(/\/@([A-Za-z0-9._-]+)/);
        if (!match) continue;
        const name = compact(link.innerText || link.textContent);
        return { handle: match[1], name: name || "@" + match[1] };
      }
    }
    return null;
  }

  function getChannelInfo(reel) {
    const roots = [];
    if (reel) roots.push(reel);
    for (const node of getVisibleOverlayNodes(reel)) roots.push(node);
    const header =
      document.querySelector("ytd-reel-player-header-renderer, yt-reel-player-header-renderer") ||
      null;
    if (header) roots.push(header);

    for (const root of roots) {
      const found = findChannelIn(root);
      if (found) return found;
    }
    return null;
  }

  function getShortTitle(reel, rawText) {
    const roots = [];
    if (reel) roots.push(reel);
    for (const node of getVisibleOverlayNodes(reel)) roots.push(node);

    for (const root of roots) {
      if (!root || !root.querySelector) continue;
      const el = root.querySelector(TITLE_SELECTOR);
      if (el) {
        const text = compact(el.innerText || el.textContent);
        if (text) return text;
      }
    }

    const first = String(rawText || "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)[0];
    return first ? compact(first) : "";
  }

  function isShortsPage() {
    return location.pathname.startsWith("/shorts");
  }

  function isElementVisible(el) {
    if (!el || !el.isConnected) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return false;
    if (rect.bottom <= 0 || rect.top >= (window.innerHeight || 0)) return false;
    const style = getComputedStyle(el);
    return (
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      parseFloat(style.opacity || "1") > 0.05
    );
  }

  function getActiveReel() {
    const marked = Array.from(
      document.querySelectorAll("ytd-reel-video-renderer[is-active], ytd-shorts-player[is-active]")
    ).find((el) => el.getAttribute("is-active") !== "false" && isElementVisible(el));
    if (marked) return marked;

    const reels = Array.from(
      document.querySelectorAll("ytd-reel-video-renderer, ytd-shorts-player")
    );
    const viewport = window.innerHeight || 1;
    let best = null;
    let bestVisible = 0;
    for (const reel of reels) {
      const rect = reel.getBoundingClientRect();
      if (rect.width < 2) continue;
      const visible = Math.max(0, Math.min(rect.bottom, viewport) - Math.max(rect.top, 0));
      if (visible > bestVisible) {
        bestVisible = visible;
        best = reel;
      }
    }
    if (best && bestVisible >= viewport * 0.4) return best;
    return null;
  }

  function isReelElement(el) {
    return (
      !!el &&
      typeof el.matches === "function" &&
      (el.matches("ytd-reel-video-renderer") || el.matches("ytd-shorts-player"))
    );
  }

  function getVisibleOverlayNodes(activeReel) {
    const roots = [];
    const scoped = isReelElement(activeReel) ? activeReel : null;
    document
      .querySelectorAll(
        "ytd-reel-player-overlay-renderer, yt-reel-player-overlay-view-model, yt-reel-metapanel-view-model"
      )
      .forEach((node) => {
        if (node.closest(COMMENT_EXCLUDE)) return;
        if (scoped) {
          const owner = node.closest("ytd-reel-video-renderer, ytd-shorts-player");
          if (owner && owner !== scoped) return;
          if (scoped.contains(node)) return;
        }
        if (isElementVisible(node)) roots.push(node);
      });
    return roots;
  }

  function collectMetadataText(reel) {
    const parts = [];
    const seen = new Set();
    const push = (value) => {
      const text = String(value == null ? "" : value)
        .replace(/\s+/g, " ")
        .trim();
      if (text && !seen.has(text)) {
        seen.add(text);
        parts.push(text);
      }
    };

    const scopes = [];
    if (reel) scopes.push(reel);
    for (const node of getVisibleOverlayNodes(reel)) scopes.push(node);

    for (const scope of scopes) {
      if (!scope || !scope.querySelectorAll) continue;
      scope.querySelectorAll(METADATA_SELECTOR).forEach((node) => {
        if (node.closest(COMMENT_EXCLUDE)) return;
        push(node.innerText || node.textContent);
      });
    }

    if (!parts.length) {
      const overlay = getVisibleOverlayNodes(reel)[0];
      if (overlay) push(overlay.innerText);
      if (!parts.length && reel) push(reel.innerText);
    }

    return parts.join("\n");
  }

  function contextAround(text, keyword) {
    const idx = text.indexOf(keyword);
    if (idx < 0) return keyword;
    const start = Math.max(0, idx - 70);
    const end = Math.min(text.length, idx + keyword.length + 70);
    return (
      (start > 0 ? "…" : "") +
      text.slice(start, end).replace(/\s+/g, " ") +
      (end < text.length ? "…" : "")
    );
  }

  function getShortId(reel, text) {
    const match = location.pathname.match(/^\/shorts\/([A-Za-z0-9_-]+)/);
    if (match) return match[1];

    if (reel) {
      const link = reel.querySelector('a[href*="/shorts/"]');
      if (link) {
        const fromLink = (link.getAttribute("href") || "").match(/\/shorts\/([A-Za-z0-9_-]+)/);
        if (fromLink) return fromLink[1];
      }
    }

    if (!text) return null;
    let hash = 5381;
    for (let i = 0; i < text.length; i++) hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
    return "h" + hash.toString(36);
  }

  function matchesAiLabelText(text) {
    const value = norm(text);
    if (!value) return false;
    const trimmed = value.replace(/[\s.!]+$/g, "");
    if (trimmed === "ai") return true;
    return AI_LABEL_PATTERNS.some((re) => re.test(value));
  }

  function detectOfficialAiLabel(reel) {
    const roots = new Set();
    if (reel) roots.add(reel);
    for (const node of getVisibleOverlayNodes(reel)) roots.add(node);

    const scoped = isReelElement(reel) ? reel : null;
    document
      .querySelectorAll("how-this-was-made-section-view-model, [class*='HowThisWasMade' i]")
      .forEach((node) => {
        if (node.closest(COMMENT_EXCLUDE)) return;
        if (scoped) {
          const owner = node.closest("ytd-reel-video-renderer, ytd-shorts-player");
          if (owner && owner !== scoped) return;
          if (scoped.contains(node)) return;
        }
        if (isElementVisible(node)) roots.add(node);
      });

    for (const root of roots) {
      if (!root.querySelectorAll) continue;

      if (root.querySelector(AI_HELP_LINK_SELECTOR)) return "YouTube AI etiketi";

      for (const el of root.querySelectorAll(AI_LABEL_SELECTOR)) {
        if (el.closest(COMMENT_EXCLUDE) || el.closest(TITLE_EXCLUDE)) continue;
        if (!isElementVisible(el)) continue;
        const text = norm(el.innerText || el.textContent || "");
        if (!text || text.length > 140) continue;
        if (matchesAiLabelText(text)) return "YouTube AI etiketi";
      }

      for (const el of root.querySelectorAll(AI_LABEL_ARIA_SELECTOR)) {
        if (el.closest(COMMENT_EXCLUDE) || el.closest(TITLE_EXCLUDE)) continue;
        if (!isElementVisible(el)) continue;
        const label = el.getAttribute("aria-label") || "";
        if (matchesAiLabelText(label)) return "YouTube AI etiketi";
      }
    }
    return null;
  }

  function analyzeShortsHtml(html) {
    if (typeof html !== "string" || html.length < 5000) return { ai: null, reliable: false };
    const lower = html.replace(/İ/g, "i").toLowerCase();
    if (lower.indexOf("ytinitialdata") === -1 && lower.indexOf("ytinitialplayerresponse") === -1) {
      return { ai: null, reliable: false };
    }

    const marker = "howthiswasmadesectionviewmodel";
    let from = 0;

    for (let guard = 0; guard < 12; guard++) {
      const idx = lower.indexOf(marker, from);
      if (idx < 0) break;
      from = idx + marker.length;

      const section = lower.slice(idx, Math.min(lower.length, idx + 2200));
      const bodyMatch = section.match(
        /"(?:bodyheader|bodytext)"\s*:\s*\{\s*"content"\s*:\s*"((?:[^"\\]|\\.){0,400})"/
      );
      const body = bodyMatch ? bodyMatch[1] : "";
      if (!body && section.indexOf('"bodytext"') === -1 && section.indexOf('"bodyheader"') === -1) {
        continue;
      }

      if (body && AI_LABEL_PATTERNS.some((re) => re.test(body))) {
        return { ai: "AI etiketi (sayfa verisi)", reliable: true };
      }
      if (/answer\/14328491|answer\/15447836/.test(section)) {
        return { ai: "AI etiketi (sayfa verisi)", reliable: true };
      }
    }

    return { ai: null, reliable: true };
  }

  function ensureOverlayHost() {
    const existing = document.getElementById("ai-slop-skipper-overlay-host");
    if (existing && existing.shadowRoot) {
      overlayHost = existing;
      return existing;
    }

    overlayHost = document.createElement("div");
    overlayHost.id = "ai-slop-skipper-overlay-host";
    overlayHost.style.cssText =
      "all: initial; position: fixed; inset: 0; z-index: 2147483647; pointer-events: none;";

    const shadow = overlayHost.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = OVERLAY_CSS;
    shadow.appendChild(style);

    const stage = document.createElement("div");
    stage.className = "stage";
    shadow.appendChild(stage);

    (document.documentElement || document.body).appendChild(overlayHost);
    return overlayHost;
  }

  function showOverlay(subText, matchText) {
    const host = ensureOverlayHost();
    const stage = host.shadowRoot.querySelector(".stage");
    stage.textContent = "";

    const frame = document.createElement("div");
    frame.className = "frame";

    const badge = document.createElement("div");
    badge.className = "badge";
    badge.setAttribute("role", "status");

    const title = document.createElement("div");
    title.className = "title";
    title.textContent = "AI SLOP";

    const sub = document.createElement("div");
    sub.className = "sub";
    sub.textContent = subText || "AI içerik algılandı · sonraki videoya geçiliyor";

    const match = document.createElement("div");
    match.className = "match";
    match.textContent = matchText || "";

    badge.appendChild(title);
    badge.appendChild(sub);
    if (matchText) badge.appendChild(match);
    stage.appendChild(frame);
    stage.appendChild(badge);

    clearTimeout(overlayRemoveTimer);
    overlayRemoveTimer = setTimeout(() => {
      const currentHost = document.getElementById("ai-slop-skipper-overlay-host");
      const currentStage =
        currentHost && currentHost.shadowRoot && currentHost.shadowRoot.querySelector(".stage");
      if (currentStage) currentStage.textContent = "";
    }, OVERLAY_VISIBLE_MS);
  }

  function hideOverlay() {
    clearTimeout(overlayRemoveTimer);
    const currentHost = document.getElementById("ai-slop-skipper-overlay-host");
    const currentStage =
      currentHost && currentHost.shadowRoot && currentHost.shadowRoot.querySelector(".stage");
    if (currentStage) currentStage.textContent = "";
  }

  function isClickable(el) {
    if (!el) return false;
    if (el.disabled || el.getAttribute("aria-disabled") === "true") return false;
    const rect = el.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return false;
    const style = getComputedStyle(el);
    return style.display !== "none" && style.visibility !== "hidden";
  }

  function findNextButton() {
    for (const selector of NEXT_BUTTON_SELECTORS) {
      const node = document.querySelector(selector);
      if (isClickable(node)) return node;
    }
    return null;
  }

  function skipToNext() {
    const button = findNextButton();
    if (button) {
      button.click();
      return "button";
    }

    try {
      const keyEvent = new KeyboardEvent("keydown", {
        key: "ArrowDown",
        code: "ArrowDown",
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(keyEvent, "keyCode", { get: () => 40 });
      Object.defineProperty(keyEvent, "which", { get: () => 40 });
      const target =
        document.activeElement && document.activeElement !== document.body
          ? document.activeElement
          : document;
      target.dispatchEvent(keyEvent);
    } catch (_) {}

    try {
      const reel = getActiveReel();
      if (reel) {
        const reels = Array.from(document.querySelectorAll("ytd-reel-video-renderer"));
        const index = reels.indexOf(reel);
        const next = index >= 0 ? reels[index + 1] : null;
        if (next) {
          next.scrollIntoView({ behavior: "auto", block: "start" });
          return "scroll";
        }
      }
    } catch (_) {}

    return "keyboard";
  }

  function advance() {
    const now = Date.now();
    if (now - lastAdvanceAt < ADVANCE_LOCK_MS) return false;
    lastAdvanceAt = now;
    const how = skipToNext();
    if (how === "none") console.warn("[AI Slop Skipper] sonraki videoya geçilemedi");
    return how !== "none";
  }

  // ---------------------------------------------------------------------------
  // Otomatik geçiş: aktif <video> doğal olarak bitince sonraki Short'a geç.
  // Kullanıcı duraklattıysa veya ortasından geri sardıysa tetiklenmez.
  // ---------------------------------------------------------------------------

  function getActiveVideo(reel) {
    const scopes = [];
    if (reel) scopes.push(reel);
    scopes.push(document);

    for (const scope of scopes) {
      if (!scope || !scope.querySelectorAll) continue;
      let videos;
      try {
        videos = scope.querySelectorAll("video");
      } catch (_) {
        continue;
      }
      let best = null;
      let bestArea = 0;
      for (const video of videos) {
        const rect = video.getBoundingClientRect();
        if (rect.width < 2 || rect.height < 2) continue;
        if (rect.bottom <= 0 || rect.top >= (window.innerHeight || 0)) continue;
        const area = rect.width * rect.height;
        if (area > bestArea) {
          bestArea = area;
          best = video;
        }
      }
      if (best) return best;
    }
    return null;
  }

  function resetVideoTrack(video, id) {
    videoTrack = {
      id: id || null,
      lastTime: (video && video.currentTime) || 0,
      userPaused: false,
      userSeeked: false,
      fired: false,
      primingUntil: Date.now() + TRACK_PRIMING_MS,
    };
  }

  function detachTrackedVideo() {
    clearTimeout(pauseArmTimer);
    pauseArmTimer = null;
    if (trackedVideo) {
      trackedVideo.removeEventListener("ended", onVideoEnded);
      trackedVideo.removeEventListener("pause", onVideoPause);
      trackedVideo.removeEventListener("play", onVideoPlay);
      trackedVideo.removeEventListener("seeking", onVideoSeeking);
      trackedVideo.removeEventListener("timeupdate", onVideoTimeUpdate);
    }
    trackedVideo = null;
    videoTrack = null;
  }

  function attachTrackedVideo(video, id) {
    detachTrackedVideo();
    trackedVideo = video;
    resetVideoTrack(video, id);
    video.addEventListener("ended", onVideoEnded);
    video.addEventListener("pause", onVideoPause);
    video.addEventListener("play", onVideoPlay);
    video.addEventListener("seeking", onVideoSeeking);
    video.addEventListener("timeupdate", onVideoTimeUpdate);
  }

  function syncAutoAdvance(reel, id) {
    if (!config.autoAdvance || !isShortsPage()) {
      if (trackedVideo) detachTrackedVideo();
      return;
    }
    const video = getActiveVideo(reel);
    if (!video) {
      if (trackedVideo) detachTrackedVideo();
      return;
    }
    if (video !== trackedVideo) {
      attachTrackedVideo(video, id);
      return;
    }
    // Aynı eleman yeni bir Short için yeniden kullanıldıysa bayrakları tazele.
    if (videoTrack && videoTrack.id !== id) resetVideoTrack(video, id);
  }

  function onVideoPlay() {
    clearTimeout(pauseArmTimer);
    pauseArmTimer = null;
  }

  function onVideoPause() {
    const video = trackedVideo;
    if (!video || !videoTrack || videoTrack.fired) return;
    if (Date.now() < videoTrack.primingUntil) return;
    if (video.ended || document.hidden) return;
    const duration = video.duration || 0;
    if (duration > 0 && video.currentTime >= duration - 0.3) return;
    if (video.currentTime <= 0.3) return;

    // Kısa arabellekleme duraklamalarını kullanıcı saymamak için geciktiriyoruz.
    clearTimeout(pauseArmTimer);
    pauseArmTimer = setTimeout(() => {
      pauseArmTimer = null;
      if (!videoTrack || videoTrack.fired) return;
      if (video.paused && !video.ended) videoTrack.userPaused = true;
    }, PAUSE_ARM_MS);
  }

  function sampleVideoTime(video, time) {
    const track = videoTrack;
    if (!track) return;
    const duration = video.duration || 0;
    const prev = track.lastTime;

    // Bağlantı/Geçiş anındaki konum sıçramalarını yok say.
    if (Date.now() < track.primingUntil) {
      track.lastTime = time;
      return;
    }

    const wasNearEnd = duration > 0 && prev >= duration - 1.5;
    const wrappedToStart = wasNearEnd && time < Math.min(1, duration * 0.25);

    // Döngü başa sarması değilse ve süre sıçradıysa kullanıcı geri sarmıştır.
    if (!wrappedToStart && prev > 1 && Math.abs(time - prev) > 1) {
      track.userSeeked = true;
    }

    if (wrappedToStart) handleNaturalEnd();

    track.lastTime = time;
  }

  function onVideoSeeking() {
    const video = trackedVideo;
    if (!video || !videoTrack || videoTrack.fired) return;
    sampleVideoTime(video, video.currentTime || 0);
  }

  function onVideoTimeUpdate() {
    const video = trackedVideo;
    if (!video || !videoTrack || videoTrack.fired) return;
    sampleVideoTime(video, video.currentTime || 0);
  }

  function onVideoEnded() {
    handleNaturalEnd();
  }

  function handleNaturalEnd() {
    const track = videoTrack;
    if (!track || track.fired) return;
    if (!config.enabled || !config.autoAdvance) return;
    // Geri dönüş koruması: kullanıcı incelemek için döndüyse video döngüde kalsın.
    if (state.protectedVisit) return;
    if (track.userPaused || track.userSeeked) return;

    track.fired = true;
    clearTimeout(pauseArmTimer);
    pauseArmTimer = null;

    console.info("[AI Slop Skipper] video bitti → sonraki Short'a geçiliyor");
    if (!advance()) {
      setTimeout(() => {
        if (config.enabled && config.autoAdvance) advance();
      }, ADVANCE_LOCK_MS + 100);
    }
  }

  function storageAvailable() {
    try {
      return typeof chrome !== "undefined" && !!chrome.storage;
    } catch (_) {
      return false;
    }
  }

  function countSkip(id, matched) {
    if (!storageAvailable()) return;
    try {
      chrome.storage.local.get({ skippedCount: 0 }, (data) => {
        if (chrome.runtime && chrome.runtime.lastError) return;
        const next = (Number(data && data.skippedCount) || 0) + 1;
        chrome.storage.local.set({
          skippedCount: next,
          lastSkipped: { id, keyword: matched, at: Date.now() },
        });
      });
    } catch (_) {}
  }

  function recordRecentSkip(entry) {
    if (!storageAvailable() || !entry || !entry.id) return;
    try {
      chrome.storage.local.get({ recentSkips: [] }, (data) => {
        if (chrome.runtime && chrome.runtime.lastError) return;
        const list = Array.isArray(data.recentSkips) ? data.recentSkips : [];
        const next = [entry]
          .concat(list.filter((item) => item && item.id !== entry.id))
          .slice(0, RECENT_SKIP_LIMIT);
        chrome.storage.local.set({ recentSkips: next });
      });
    } catch (_) {}
  }

  function abortDeep() {
    if (deepController) {
      try {
        deepController.abort();
      } catch (_) {}
      deepController = null;
    }
  }

  function skipCurrent(id, subText, matchText, reason, opts) {
    if (state.skipped) return;
    // Yukarı kaydırarak geri dönülen video: kullanıcı incelemek istiyor, atlama.
    if (state.protectedVisit) return;
    // Beyaz listedeki kanal asla atlanmaz.
    if (state.whitelisted) return;
    // Dışlama kelimesi varsa atlama yapılmaz (resmi etiket bu kontrolü aşar).
    if (state.excluded && !(opts && opts.bypassExclusion)) return;

    const now = Date.now();
    state.skipped = true;
    state.skipAt = now;
    graceUntil = now + SKIP_GRACE_MS;

    const finalReason = reason || matchText || "AI";

    diag.lastSkip = { id, sub: subText, match: matchText, reason: finalReason, at: now };
    diag.skippedSession += 1;

    if (config.showWarning) showOverlay(subText, matchText);
    noteSkipped(id);
    advance();
    countSkip(id, matchText);
    recordRecentSkip({
      id,
      title: state.title || id,
      reason: finalReason,
      url: /^[A-Za-z0-9_-]{11}$/.test(id) ? "https://www.youtube.com/shorts/" + id : "",
      at: now,
    });

    console.info("[AI Slop Skipper] atlandı: " + id + " — " + finalReason);
  }

  function evaluateDeepResult(id, result) {
    if (!result) {
      diag.deep = "clean";
      return;
    }
    diag.deep = "ai";
    diag.label = result;
    if (config.enabled && state.id === id && !state.skipped && Date.now() >= graceUntil) {
      skipCurrent(
        id,
        "AI etiketi algılandı (sayfa verisi)",
        "kaynak: YouTube açıklama verisi",
        "Sayfa verisi: AI"
      );
    }
  }

  function startDeepCheck(id) {
    if (deepCache.has(id)) {
      state.deepId = id;
      evaluateDeepResult(id, deepCache.get(id));
      return;
    }
    if (state.deepId === id) return;
    state.deepId = id;

    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) {
      diag.deep = "off";
      return;
    }

    diag.deep = "pending";

    abortDeep();
    const controller = new AbortController();
    deepController = controller;

    fetch("/shorts/" + encodeURIComponent(id), {
      credentials: "include",
      signal: controller.signal,
      headers: { Accept: "text/html" },
    })
      .then((response) => {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.text();
      })
      .then((html) => {
        if (controller.signal.aborted) return;
        const analysis = analyzeShortsHtml(html);
        if (!analysis.reliable) {
          if (state.id === id) diag.deep = "error";
          return;
        }
        const found = analysis.ai || null;
        deepCache.set(id, found);
        if (deepCache.size > DEEP_CACHE_LIMIT) {
          deepCache.delete(deepCache.keys().next().value);
        }
        if (state.id !== id) return;
        evaluateDeepResult(id, found);
      })
      .catch((error) => {
        if (error && error.name === "AbortError") return;
        if (state.id === id) diag.deep = "error";
      });
  }

  function runCheck() {
    diag.onShorts = isShortsPage();
    diag.updatedAt = Date.now();
    if (!diag.onShorts) {
      diag.reelFound = false;
      if (trackedVideo) detachTrackedVideo();
      return;
    }

    const reel = getActiveReel();
    const root = reel || getVisibleOverlayNodes(null)[0] || null;
    diag.reelFound = !!root;
    if (!root) return;

    diag.nextButton = !!findNextButton();

    const rawText = collectMetadataText(root);
    const id = getShortId(root, rawText);
    if (!id) return;

    syncAutoAdvance(reel, id);

    const channel = getChannelInfo(reel);
    diag.channel = channel ? { key: channelKeyOf(channel), name: channel.name } : null;
    const channelKey = diag.channel ? diag.channel.key : null;

    const now = Date.now();

    if (id !== state.id) {
      // Atlanmış bir videoya manuel olarak (yukarı kaydırma / yukarı ok) dönüldüyse
      // bu ziyaret boyunca otomatik atlama kapalı tutulur.
      state = createState(id, now);
      state.protectedVisit = wasSkippedRecently(id);
      state.channelKey = channelKey;
      state.title = getShortTitle(root, rawText);
      abortDeep();
      diag.id = id;
      diag.label = null;
      diag.keyword = null;
      diag.matchContext = "";
      diag.excluded = null;
      diag.textSample = compact(rawText);
      diag.deep = config.deepCheck ? "pending" : "off";
      setTimeout(() => scheduleCheck(0), SETTLE_MS + 40);
      return;
    }

    state.channelKey = channelKey;
    state.whitelisted = !!channelKey && channelLists.white.has(channelKey);
    state.blacklisted = !!channelKey && channelLists.black.has(channelKey);
    if (!state.title) state.title = getShortTitle(root, rawText);

    diag.id = id;
    diag.textSample = compact(rawText);

    if (!config.enabled) return;

    // Kullanıcı incelemek için geri döndü: sessizce bırak, tekrar atlama.
    if (state.protectedVisit) return;

    if (now < graceUntil) return;

    if (state.skipped) {
      if (state.retries < MAX_SKIP_RETRIES && now - state.skipAt >= RETRY_DELAY_MS) {
        state.retries += 1;
        state.skipAt = now;
        advance();
      }
      return;
    }

    // Beyaz liste: kelime, etiket ya da sayfa verisi fark etmez, asla atlama.
    if (state.whitelisted) {
      if (diag.deep === "pending") diag.deep = "whitelisted";
      return;
    }

    // Kara liste: kelime/etiket beklemeden doğrudan atlama.
    if (state.blacklisted) {
      const label = channelLabel(state.channelKey);
      skipCurrent(id, "Kara liste kanalı", "kanal: " + label, "Kara Liste: " + label, {
        bypassExclusion: true,
      });
      return;
    }

    if (now - state.firstSeenAt < SETTLE_MS) return;

    const labelReason = detectOfficialAiLabel(reel);
    if (labelReason) {
      diag.label = labelReason;
      skipCurrent(
        id,
        "YouTube AI etiketi algılandı",
        "kaynak: resmi YouTube etiketi",
        "Etiket: AI",
        { bypassExclusion: true }
      );
      return;
    }

    const normalizedText = norm(rawText);

    // Dışlama kelimeleri: biri tam kelime olarak geçiyorsa atlama yok.
    const excluded = matchExclude(normalizedText);
    if (excluded) {
      state.excluded = excluded;
      diag.excluded = excluded;
      return;
    }
    state.excluded = null;
    diag.excluded = null;

    const keyword = matchKeyword(normalizedText);
    if (keyword) {
      diag.keyword = keyword;
      diag.matchContext = contextAround(normalizedText, keyword);
      skipCurrent(id, "AI içerik algılandı", "eşleşme: " + keyword, "Kelime: " + keyword);
      return;
    }

    if (config.deepCheck) startDeepCheck(id);
  }

  function scheduleCheck(delay) {
    if (checkTimer) return;
    const now = Date.now();
    const wait = Math.max(delay || 0, CHECK_COOLDOWN_MS - (now - lastCheck));
    checkTimer = setTimeout(() => {
      checkTimer = null;
      lastCheck = Date.now();
      try {
        runCheck();
      } catch (error) {
        console.warn("[AI Slop Skipper]", error);
      }
    }, Math.max(0, wait));
  }

  function loadFromStorage() {
    if (!storageAvailable()) return;
    try {
      chrome.storage.sync.get(
        {
          enabled: !!DEFAULTS.enabled,
          deepCheck: DEFAULTS.deepCheck !== false,
          showWarning: DEFAULTS.showWarning !== false,
          autoAdvance: !!DEFAULTS.autoAdvance,
          keywords: DEFAULTS.keywords,
          excludeKeywords: DEFAULTS.excludeKeywords,
          whitelist: DEFAULTS.whitelist,
          blacklist: DEFAULTS.blacklist,
        },
        (data) => {
          if (chrome.runtime && chrome.runtime.lastError) return;
          config.enabled = !!data.enabled;
          config.deepCheck = data.deepCheck !== false;
          config.showWarning = data.showWarning !== false;
          config.autoAdvance = !!data.autoAdvance;
          config.keywords = Array.isArray(data.keywords) ? data.keywords : [];
          config.excludeKeywords = Array.isArray(data.excludeKeywords) ? data.excludeKeywords : [];
          channelLists.white = toChannelMap(data.whitelist);
          channelLists.black = toChannelMap(data.blacklist);
          keywordMatchers = buildMatchers(config.keywords);
          excludeMatchers = buildMatchers(config.excludeKeywords);
          if (!config.autoAdvance && trackedVideo) detachTrackedVideo();
          if (!config.deepCheck && diag.deep === "pending") diag.deep = "off";
          if (config.deepCheck && diag.deep === "off") diag.deep = "pending";
          scheduleCheck(0);
        }
      );
    } catch (_) {}

    try {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== "sync") return;
        let changed = false;
        if (Object.prototype.hasOwnProperty.call(changes, "enabled")) {
          config.enabled = !!changes.enabled.newValue;
          changed = true;
        }
        if (Object.prototype.hasOwnProperty.call(changes, "deepCheck")) {
          config.deepCheck = changes.deepCheck.newValue !== false;
          if (!config.deepCheck) {
            diag.deep = "off";
            abortDeep();
          } else if (diag.deep === "off") {
            diag.deep = "pending";
          }
          changed = true;
        }
        if (Object.prototype.hasOwnProperty.call(changes, "keywords")) {
          config.keywords = Array.isArray(changes.keywords.newValue)
            ? changes.keywords.newValue
            : [];
          keywordMatchers = buildMatchers(config.keywords);
          changed = true;
        }
        if (Object.prototype.hasOwnProperty.call(changes, "showWarning")) {
          config.showWarning = changes.showWarning.newValue !== false;
          if (!config.showWarning) hideOverlay();
        }
        if (Object.prototype.hasOwnProperty.call(changes, "autoAdvance")) {
          config.autoAdvance = !!changes.autoAdvance.newValue;
          if (!config.autoAdvance && trackedVideo) detachTrackedVideo();
          scheduleCheck(0);
        }
        if (Object.prototype.hasOwnProperty.call(changes, "excludeKeywords")) {
          config.excludeKeywords = Array.isArray(changes.excludeKeywords.newValue)
            ? changes.excludeKeywords.newValue
            : [];
          excludeMatchers = buildMatchers(config.excludeKeywords);
          state.excluded = null;
          diag.excluded = null;
          changed = true;
        }
        if (Object.prototype.hasOwnProperty.call(changes, "whitelist")) {
          channelLists.white = toChannelMap(changes.whitelist.newValue);
          scheduleCheck(0);
        }
        if (Object.prototype.hasOwnProperty.call(changes, "blacklist")) {
          channelLists.black = toChannelMap(changes.blacklist.newValue);
          scheduleCheck(0);
        }
        if (changed) {
          state = createState();
          graceUntil = 0;
          diag.label = null;
          diag.keyword = null;
          diag.matchContext = "";
          scheduleCheck(0);
        }
      });
    } catch (_) {}
  }

  function getStatus() {
    return {
      version: SCRIPT_VERSION,
      href: location.href,
      onYouTube: true,
      onShorts: isShortsPage(),
      enabled: config.enabled,
      deepCheck: config.deepCheck,
      showWarning: config.showWarning,
      autoAdvance: config.autoAdvance,
      keywordsCount: config.keywords.length,
      excludeKeywordsCount: config.excludeKeywords.length,
      active: {
        reelFound: diag.reelFound,
        id: diag.id,
        title: state.title || "",
        label: diag.label,
        keyword: diag.keyword,
        matchContext: diag.matchContext,
        channel: diag.channel,
        excluded: diag.excluded,
        deep: diag.deep,
        nextButton: diag.nextButton,
        textSample: diag.textSample,
        protectedVisit: !!state.protectedVisit,
        whitelisted: !!state.whitelisted,
        blacklisted: !!state.blacklisted,
      },
      lastSkip: diag.lastSkip,
      skippedSession: diag.skippedSession,
    };
  }

  function registerMessageListener() {
    try {
      if (typeof chrome === "undefined" || !chrome.runtime || !chrome.runtime.onMessage) return;
      chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (!message) return undefined;

        if (message.type === "aislop:getStatus") {
          try {
            if (isShortsPage()) diag.nextButton = diag.nextButton || !!findNextButton();
          } catch (_) {}
          sendResponse(getStatus());
          return undefined;
        }

        if (message.type === "aislop:rescan") {
          state = createState();
          graceUntil = 0;
          abortDeep();
          lastAdvanceAt = 0;
          diag.label = null;
          diag.keyword = null;
          diag.matchContext = "";
          diag.deep = config.deepCheck ? "pending" : "off";
          try {
            runCheck();
          } catch (_) {}
          sendResponse(getStatus());
          return undefined;
        }

        return undefined;
      });
    } catch (_) {}
  }

  function startObserving() {
    if (observerStarted) return;
    observerStarted = true;

    const target = document.documentElement || document.body;
    if (!target) return;

    const observer = new MutationObserver(() => {
      if (document.hidden) return;
      scheduleCheck(0);
    });
    observer.observe(target, { childList: true, subtree: true, characterData: true });

    setInterval(() => {
      if (!document.hidden) scheduleCheck(0);
    }, OBSERVER_POLL_MS);

    document.addEventListener("yt-navigate-finish", () => scheduleCheck(0));
    window.addEventListener("yt-navigate-finish", () => scheduleCheck(0));
    window.addEventListener("yt-page-data-updated", () => scheduleCheck(0));
    window.addEventListener("popstate", () => scheduleCheck(0));
    scheduleCheck(0);
  }

  function boot() {
    keywordMatchers = buildMatchers(config.keywords);
    excludeMatchers = buildMatchers(config.excludeKeywords);
    registerMessageListener();
    loadFromStorage();
    startObserving();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();

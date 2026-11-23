((petCssText, elysiaMaterials) => {
  const STATE_KEY = "__CODEX_DREAM_PET_OVERLAY_BRIDGE__";
  const CHANNEL_NAME = "codex-dream-pet-v1";
  const PROTOCOL_VERSION = 2;
  const DOCK_ID = "codex-dream-pet-overlay-dock";
  const STYLE_ID = "codex-dream-pet-overlay-style";
  const MASCOT_SELECTOR = '[data-avatar-overlay-hit-region="mascot"], [data-avatar-mascot="true"]';
  const POINTER_DRAG_THRESHOLD = 6;
  const POINTER_UP_RECOVERY_DELAY = 140;
  const CONTROL_CLICK_RECOVERY_DELAY = 220;
  const RETRY_RELOCATION_INTENT_MAX_AGE = 1200;
  const LOST_DRAG_END_RECOVERY_DELAY = 1200;
  const DOUBLE_CLICK_DELAY = 260;
  const RELOCATION_POINTER_MAX_AGE = 3000;
  const RELOCATION_CLEARANCE = 10;
  const RELOCATION_VIEWPORT_INSET = 12;
  const HOVER_CLOSE_DELAY = 420;
  const QUICK_INPUT_MAX_CHARS = 280;
  const ACTION_CAPABILITY = {
    current: "current",
    "new-task": "newTask",
    "go-chat": "goChat",
    "focus-input": "focusInput",
    shell: "shell",
    "right-panel": "rightPanel",
    "scroll-bottom": "scrollBottom",
    "mode-chat": "modeChat",
    "mode-work": "modeWork",
    "mode-codex": "modeCodex",
    "quick-input": "quickInput",
  };

  window[STATE_KEY]?.destroy?.();

  const removeStaleUI = () => {
    document.querySelectorAll(`#${DOCK_ID}, [data-dream-pet-overlay-dock="true"]`).forEach((node) => node.remove());
    document.querySelectorAll(`#${STYLE_ID}, style[data-dream-pet-overlay-style="true"]`).forEach((node) => node.remove());
    document.documentElement?.removeAttribute("data-dream-pet-overlay");
    document.documentElement?.removeAttribute("data-elysia-pet-material");
    document.documentElement?.removeAttribute("data-dream-pet-power");
    document.documentElement?.removeAttribute("data-dream-pet-performance");
  };

  const initialRoute = new URLSearchParams(location.search).get("initialRoute");
  const officialMascot = document.querySelector(MASCOT_SELECTOR);
  if (initialRoute !== "/avatar-overlay" || !officialMascot ||
      typeof BroadcastChannel !== "function" || !String(petCssText || "").trim()) {
    removeStaleUI();
    return;
  }

  let destroyed = false;
  let mascot = officialMascot;
  let uiRoot = null;
  let styleElement = null;
  let frame = 0;
  let open = false;
  let pinnedOpen = false;
  let layer = "primary";
  let hovered = false;
  let dragging = false;
  let uiHovered = false;
  let press = null;
  let pointerUpRecoveryTimer = 0;
  let controlPress = null;
  let controlClickRecoveryTimer = 0;
  let recoveredControlClick = null;
  let explicitRetryRelocationIntent = null;
  let lostDragEndRecoveryTimer = 0;
  let singleClickTimer = 0;
  let pendingAction = "";
  let pendingRequestId = "";
  let feedback = "";
  let feedbackKind = "";
  let feedbackTimer = 0;
  let actionTimeoutTimer = 0;
  let hoverCloseTimer = 0;
  let settleTimers = [];
  let resizeObserver = null;
  let mutationObserver = null;
  let observerConnected = false;
  let lastPublishedSignature = "";
  let layoutBlocked = false;
  let fallbackVisible = false;
  let relocating = false;
  let trustedPointer = null;
  let trustedPointerSequence = 0;
  let lastRelocationPointerSequence = -1;
  let relocationCooldownUntil = 0;
  let lastNoPointerCollisionSignature = "";
  const hostStates = new Map();
  const metrics = {
    mascotPointerDowns: 0,
    mascotPointerUps: 0,
    mascotPointerCancels: 0,
    mascotClickFinalizers: 0,
    clicks: 0,
    recoveredClicks: 0,
    recoveredControlClicks: 0,
    suppressedLateControlClicks: 0,
    retryRelocationIntents: 0,
    retryRelocationIntentConsumes: 0,
    rejectedSyntheticRetryIntents: 0,
    recoveredDragRollbacks: 0,
    lostDragEndsRecovered: 0,
    officialDragReleases: 0,
    doubleClicks: 0,
    drags: 0,
    actions: 0,
    receipts: 0,
    hoverOpens: 0,
    quickInputSubmissions: 0,
    layouts: 0,
    relocationAttempts: 0,
    relocationSuccesses: 0,
    relocationFailures: 0,
    relocationSkippedNoPointer: 0,
    passthroughGaps: 0,
    buttonPointerDowns: {},
    buttonClicks: {},
    observerConnected: false,
  };
  const channel = new BroadcastChannel(CHANNEL_NAME);

  const setAttribute = (node, name, value) => {
    const next = String(value);
    if (node && node.getAttribute(name) !== next) node.setAttribute(name, next);
  };
  const removeAttribute = (node, name) => {
    if (node?.hasAttribute?.(name)) node.removeAttribute(name);
  };
  const setClass = (node, name, active) => {
    if (node && node.classList.contains(name) !== Boolean(active)) node.classList.toggle(name, Boolean(active));
  };
  const setStyle = (node, name, value) => {
    const next = String(value);
    if (node && node.style.getPropertyValue(name) !== next) node.style.setProperty(name, next);
  };
  const setText = (node, value) => {
    const next = String(value || "");
    if (node && node.textContent !== next) node.textContent = next;
  };
  const mascotFor = (node) => node?.closest?.(MASCOT_SELECTOR) || null;
  const findMascot = () => document.querySelector(MASCOT_SELECTOR);
  const pointerPoint = (event, preferredSpace = "") => {
    const hasScreenPoint = Number.isFinite(event.screenX) && Number.isFinite(event.screenY) &&
      (event.screenX !== 0 || event.screenY !== 0);
    if (hasScreenPoint && preferredSpace !== "client") {
      return { x: event.screenX, y: event.screenY, space: "screen" };
    }
    return { x: event.clientX, y: event.clientY, space: "client" };
  };
  const visible = (node) => {
    if (!node) return false;
    const box = node.getBoundingClientRect();
    const style = getComputedStyle(node);
    return box.width > 8 && box.height > 8 && style.display !== "none" && style.visibility !== "hidden";
  };

  const ensureStyle = () => {
    const duplicates = [...document.querySelectorAll(`#${STYLE_ID}, style[data-dream-pet-overlay-style="true"]`)];
    styleElement = duplicates.shift() || document.createElement("style");
    duplicates.forEach((node) => node.remove());
    styleElement.id = STYLE_ID;
    styleElement.setAttribute("data-dream-pet-overlay-style", "true");
    if (styleElement.textContent !== petCssText) styleElement.textContent = petCssText;
    if (!styleElement.isConnected) (document.head || document.documentElement).appendChild(styleElement);
  };

  const selectHostState = () => {
    const now = Date.now();
    for (const [hostId, state] of hostStates) {
      if (now - Number(state.updatedAt || 0) > 30000) hostStates.delete(hostId);
    }
    return [...hostStates.values()].filter(host => !host.quickWindow || host.focused || host.lastFocusedAt).sort((left, right) => {
      return Number(right.focused) - Number(left.focused) ||
        (right.lastFocusedAt || 0) - (left.lastFocusedAt || 0) ||
        Number(right.visible) - Number(left.visible) ||
        Number(right.updatedAt || 0) - Number(left.updatedAt || 0);
    })[0] || null;
  };

  const clearFeedbackLater = (delay = 1500) => {
    clearTimeout(feedbackTimer);
    feedbackTimer = setTimeout(() => {
      feedback = "";
      feedbackKind = "";
      updateUI();
    }, delay);
  };

  const setFeedback = (text, kind = "info", delay = 1500) => {
    feedback = text;
    feedbackKind = kind;
    updateUI();
    clearFeedbackLater(delay);
  };

  const closeDock = () => {
    const activeControl = document.activeElement?.closest?.(`#${DOCK_ID}`)
      ? document.activeElement
      : null;
    activeControl?.blur?.();
    open = false;
    pinnedOpen = false;
    layer = "primary";
    pendingAction = "";
    pendingRequestId = "";
    clearTimeout(actionTimeoutTimer);
    actionTimeoutTimer = 0;
    updateUI(true);
  };

  const clearHoverClose = () => {
    clearTimeout(hoverCloseTimer);
    hoverCloseTimer = 0;
  };

  const scheduleHoverClose = () => {
    clearHoverClose();
    if (pinnedOpen) return;
    hoverCloseTimer = setTimeout(() => {
      hoverCloseTimer = 0;
      const focusedInside = Boolean(document.activeElement?.closest?.(`#${DOCK_ID}`));
      if (destroyed || pinnedOpen || hovered || uiHovered || focusedInside) return;
      closeDock();
    }, HOVER_CLOSE_DELAY);
  };

  const actionAvailable = (action, host = selectHostState()) => {
    const capability = ACTION_CAPABILITY[action];
    return Boolean(capability && host?.capabilities?.[capability]);
  };

  const updateStatus = () => {
    if (!uiRoot) return;
    const host = selectHostState();
    const statusText = host?.statusText || "\u5f53\u524d\u4e0d\u53ef\u7528";
    uiRoot.querySelectorAll(".dream-pet-context-status span").forEach((node) => setText(node, statusText));
    setAttribute(uiRoot, "data-status-kind", host?.statusKind || "offline");
    const current = uiRoot.querySelector('[data-pet-overlay-action="current"]');
    if (current) {
      setText(current.querySelector("span"), host?.currentLabel || "\u65b0\u5efa\u4efb\u52a1");
      current.title = host?.currentTaskTitle || host?.currentLabel || "\u65b0\u5efa\u4efb\u52a1";
      current.disabled = Boolean(pendingAction) || !actionAvailable("current", host);
    }
    for (const button of uiRoot.querySelectorAll("[data-pet-overlay-action]")) {
      const action = button.dataset.petOverlayAction;
      if (action === "current") continue;
      const available = actionAvailable(action, host);
      button.hidden = !available;
      button.disabled = Boolean(pendingAction) || !available;
      setAttribute(button, "aria-hidden", available ? "false" : "true");
    }
    const quickInput = uiRoot.querySelector(".dream-pet-quick-input-field");
    const quickSubmit = uiRoot.querySelector('[data-pet-local-action="quick-submit"]');
    const quickAvailable = actionAvailable("quick-input", host);
    if (quickInput) quickInput.disabled = Boolean(pendingAction) || !quickAvailable;
    if (quickSubmit) quickSubmit.disabled = Boolean(pendingAction) || !quickAvailable;
    const more = uiRoot.querySelector('[data-pet-local-action="more"]');
    const secondaryCount = [...uiRoot.querySelectorAll(".dream-pet-context-secondary [data-pet-overlay-action]")]
      .filter((button) => !button.hidden).length;
    if (more) {
      more.hidden = secondaryCount === 0;
      setAttribute(more, "aria-expanded", open && layer === "secondary" ? "true" : "false");
    }
    const pressedState = {
      shell: host?.toggleState?.shell === "true",
      "right-panel": host?.toggleState?.rightPanel === "true",
      "mode-chat": host?.productMode === "chatgpt" && host?.composerMode === "chat",
      "mode-work": host?.productMode === "chatgpt" && host?.composerMode === "work",
      "mode-codex": host?.productMode === "codex",
    };
    for (const [action, pressed] of Object.entries(pressedState)) {
      setAttribute(uiRoot.querySelector(`[data-pet-overlay-action="${action}"]`), "aria-pressed", pressed ? "true" : "false");
    }
    const feedbackNode = uiRoot.querySelector(".dream-pet-context-feedback");
    setText(feedbackNode, pendingAction ? "\u6b63\u5728\u5904\u7406\u2026" : feedback);
    setAttribute(feedbackNode, "data-feedback-kind", pendingAction ? "pending" : feedbackKind || "none");
    setClass(feedbackNode, "is-visible", Boolean(pendingAction || feedback));
    const powerMode = host?.powerMode || "background";
    const performanceMode = host?.performanceMode || "active";
    setAttribute(document.documentElement, "data-dream-pet-power", powerMode);
    setAttribute(document.documentElement, "data-dream-pet-performance", performanceMode);
    if (!document.hidden && powerMode === "active" && performanceMode !== "active") observeHost();
    else disconnectObserver();
  };

  const petalButton = (action, label, title = label) => `
    <button type="button" class="dream-pet-petal no-drag" data-pet-overlay-action="${action}"
      data-avatar-overlay-hit-region="elysia-context-${action}" aria-label="${title}">
      <span>${label}</span>
    </button>`;

  const ensureUI = () => {
    ensureStyle();
    const interactionRoot = mascot?.closest?.('[data-avatar-overlay-content-frame="true"]') ||
      document.querySelector('[data-avatar-overlay-content-frame="true"]');
    if (!interactionRoot) {
      document.querySelectorAll(`#${DOCK_ID}, [data-dream-pet-overlay-dock="true"]`)
        .forEach((node) => node.remove());
      uiRoot = null;
      return null;
    }
    const duplicates = [...document.querySelectorAll(`#${DOCK_ID}, [data-dream-pet-overlay-dock="true"]`)];
    uiRoot = duplicates.shift() || null;
    duplicates.forEach((node) => node.remove());
    if (uiRoot?.isConnected) {
      if (uiRoot.parentElement !== interactionRoot) interactionRoot.appendChild(uiRoot);
      return uiRoot;
    }
    uiRoot = document.createElement("section");
    uiRoot.id = DOCK_ID;
    uiRoot.setAttribute("data-dream-pet-overlay-dock", "true");
    uiRoot.setAttribute("role", "toolbar");
    uiRoot.setAttribute("aria-orientation", "horizontal");
    uiRoot.setAttribute("aria-label", "\u59cb\u6e90\u82b1\u7075\u60c5\u5883\u5feb\u6377\u5de5\u5177\u680f");
    uiRoot.setAttribute("aria-hidden", "true");
    uiRoot.innerHTML = `
      <button type="button" class="dream-pet-context-hint no-drag" data-pet-local-action="open"
        data-avatar-overlay-hit-region="elysia-context-hint" aria-label="\u6253\u5f00\u59cb\u6e90\u82b1\u7075\u5feb\u6377\u5165\u53e3"><span>\u8f7b\u70b9</span></button>
      <button type="button" class="dream-pet-context-close no-drag" data-pet-local-action="close"
        data-avatar-overlay-hit-region="elysia-context-close" aria-label="\u6536\u8d77\u59cb\u6e90\u82b1\u7075\u60c5\u5883\u5feb\u6377\u5de5\u5177\u680f"><span>\u6536</span></button>
      <div id="dream-pet-context-primary" class="dream-pet-context-primary">
        <div class="dream-pet-context-status" aria-live="polite"><i aria-hidden="true"></i><span>\u7a7a\u95f2</span></div>
        <form class="dream-pet-quick-input" autocomplete="off">
          <input type="text" class="dream-pet-quick-input-field no-drag" maxlength="${QUICK_INPUT_MAX_CHARS}"
            data-avatar-overlay-hit-region="elysia-context-quick-input"
            aria-label="\u59cb\u6e90\u82b1\u7075\u5feb\u901f\u8f93\u5165" placeholder="\u548c\u7231\u8389\u8bf4\u70b9\u4ec0\u4e48\u2026">
          <button type="submit" class="dream-pet-quick-input-submit no-drag" data-pet-local-action="quick-submit"
            data-avatar-overlay-hit-region="elysia-context-quick-submit" aria-label="\u586b\u5165\u5f53\u524d\u8f93\u5165\u6846"><span>\u586b\u5165</span></button>
        </form>
        <div class="dream-pet-context-primary-actions">
          ${petalButton("current", "\u5f53\u524d\u4efb\u52a1", "\u805a\u7126\u5f53\u524d\u4efb\u52a1")}
          ${petalButton("go-chat", "\u53bb\u5bf9\u8bdd", "\u8fdb\u5165 Chat \u5e76\u805a\u7126\u8f93\u5165\u6846")}
          <button type="button" class="dream-pet-petal no-drag" data-pet-local-action="more"
            data-avatar-overlay-hit-region="elysia-context-more" aria-label="\u5c55\u5f00\u66f4\u591a\u5b98\u65b9\u5feb\u6377\u529f\u80fd"
            aria-controls="dream-pet-context-secondary" aria-expanded="false"><span>\u66f4\u591a</span></button>
        </div>
      </div>
      <div id="dream-pet-context-secondary" class="dream-pet-context-secondary">
        <div class="dream-pet-context-secondary-head">
          <button type="button" class="dream-pet-context-back no-drag" data-pet-local-action="back"
            data-avatar-overlay-hit-region="elysia-context-back" aria-label="\u8fd4\u56de\u4e00\u7ea7\u5de5\u5177\u680f">\u2039</button>
          <div class="dream-pet-context-status" aria-live="polite"><i aria-hidden="true"></i><span>\u7a7a\u95f2</span></div>
        </div>
        <div class="dream-pet-context-secondary-actions">
          ${petalButton("new-task", "\u65b0\u5efa", "\u65b0\u5efa\u4efb\u52a1")}
          ${petalButton("focus-input", "\u8f93\u5165", "\u5b9a\u4f4d\u5f53\u524d\u8f93\u5165\u6846")}
          ${petalButton("shell", "Shell", "\u5207\u6362 Shell \u5e95\u90e8\u9762\u677f")}
          ${petalButton("right-panel", "\u8f93\u51fa", "\u5207\u6362\u8f93\u51fa\u4e0e\u53f3\u680f")}
          ${petalButton("scroll-bottom", "\u5e95\u90e8", "\u56de\u5230\u5bf9\u8bdd\u5e95\u90e8")}
          ${petalButton("mode-chat", "Chat", "\u5207\u6362\u5230 Chat \u6a21\u5f0f")}
          ${petalButton("mode-work", "Work", "\u5207\u6362\u5230 Work \u6a21\u5f0f")}
          ${petalButton("mode-codex", "Codex", "\u5207\u6362\u5230 Codex \u6a21\u5f0f")}
        </div>
      </div>
      <button type="button" class="dream-pet-context-fallback no-drag" data-pet-local-action="retry"
        data-avatar-overlay-hit-region="elysia-context-fallback" aria-label="\u5f53\u524d\u4f4d\u7f6e\u7a7a\u95f4\u8f83\u5c0f\uff0c\u70b9\u51fb\u91cd\u8bd5\u5c55\u5f00"><span>\u4f4d\u7f6e\u5c0f</span></button>
      <div class="dream-pet-context-feedback" role="status" aria-live="polite"></div>`;
    uiRoot.addEventListener("pointerenter", onUIPointerEnter);
    uiRoot.addEventListener("pointerleave", onUIPointerLeave);
    uiRoot.addEventListener("pointerdown", onUIPointerDown, true);
    uiRoot.addEventListener("click", onUIClick);
    uiRoot.addEventListener("submit", onUISubmit);
    interactionRoot.appendChild(uiRoot);
    updateStatus();
    return uiRoot;
  };

  const overlapArea = (left, right) => {
    const width = Math.max(0, Math.min(left.right, right.right) - Math.max(left.left, right.left));
    const height = Math.max(0, Math.min(left.bottom, right.bottom) - Math.max(left.top, right.top));
    return width * height;
  };

  const globalRectFor = (box) => ({
    left: window.screenX + box.left,
    top: window.screenY + box.top,
    right: window.screenX + box.right,
    bottom: window.screenY + box.bottom,
    width: box.width,
    height: box.height,
  });

  const rectInside = (rect, bounds, inset = 2) => rect.left >= bounds.left + inset &&
    rect.right <= bounds.right - inset && rect.top >= bounds.top + inset && rect.bottom <= bounds.bottom - inset;
  const clearOf = (rect, avoidRects) => avoidRects.every((avoid) => overlapArea(rect, avoid) === 0);
  const availableScreenRect = () => {
    const left = Number.isFinite(screen.availLeft) ? screen.availLeft : 0;
    const top = Number.isFinite(screen.availTop) ? screen.availTop : 0;
    return {
      left,
      top,
      right: left + (screen.availWidth || screen.width || innerWidth),
      bottom: top + (screen.availHeight || screen.height || innerHeight),
    };
  };

  const relocationBoundsFor = (host) => {
    const screenBounds = availableScreenRect();
    const viewport = host?.viewportRect;
    if (![viewport?.left, viewport?.top, viewport?.right, viewport?.bottom].every(Number.isFinite)) {
      return null;
    }
    const bounds = {
      left: Math.max(screenBounds.left, viewport.left),
      top: Math.max(screenBounds.top, viewport.top),
      right: Math.min(screenBounds.right, viewport.right),
      bottom: Math.min(screenBounds.bottom, viewport.bottom),
    };
    return bounds.right > bounds.left && bounds.bottom > bounds.top ? bounds : null;
  };

  const findRelocationCandidate = (host, box, avoidRects) => {
    const current = globalRectFor(box);
    const bounds = relocationBoundsFor(host);
    if (!bounds) return null;
    const dockWidth = 132;
    const dockHeight = 109;
    const dockGap = 1;
    const clearance = RELOCATION_CLEARANCE;
    const xValues = new Set([
      current.left,
      bounds.left + RELOCATION_VIEWPORT_INSET,
      bounds.right - current.width - RELOCATION_VIEWPORT_INSET,
    ]);
    const yValues = new Set([
      current.top,
      bounds.top + RELOCATION_VIEWPORT_INSET,
      bounds.bottom - current.height - RELOCATION_VIEWPORT_INSET,
    ]);
    for (const rect of avoidRects) {
      xValues.add(rect.left - clearance - current.width);
      xValues.add(rect.right + clearance);
      xValues.add(rect.left - clearance - current.width - dockGap - dockWidth);
      xValues.add(rect.right + clearance + dockGap + dockWidth);
      yValues.add(rect.top - clearance - current.height);
      yValues.add(rect.bottom + clearance);
      yValues.add(rect.top - clearance - current.height - dockGap - dockHeight);
      yValues.add(rect.bottom + clearance + dockGap + dockHeight);
    }
    const candidates = [];
    for (const left of xValues) {
      for (const top of yValues) {
        if (!Number.isFinite(left) || !Number.isFinite(top)) continue;
        const mascotRect = {
          left,
          top,
          right: left + current.width,
          bottom: top + current.height,
        };
        if (!rectInside(mascotRect, bounds, RELOCATION_VIEWPORT_INSET) || !clearOf(mascotRect, avoidRects)) continue;
        const dockTop = top + (current.height - dockHeight) / 2;
        const dockCandidates = [
          {
            side: "left",
            left: left - dockGap - dockWidth,
            top: dockTop,
            right: left - dockGap,
            bottom: dockTop + dockHeight,
          },
          {
            side: "right",
            left: left + current.width + dockGap,
            top: dockTop,
            right: left + current.width + dockGap + dockWidth,
            bottom: dockTop + dockHeight,
          },
        ].filter((rect) => rectInside(rect, bounds, RELOCATION_VIEWPORT_INSET) && clearOf(rect, avoidRects));
        if (!dockCandidates.length) continue;
        const distance = Math.hypot(left - current.left, top - current.top);
        if (distance < 2) continue;
        candidates.push({ left, top, side: dockCandidates[0].side, distance });
      }
    }
    return candidates.sort((left, right) => left.distance - right.distance)[0] || null;
  };

  const rememberTrustedPointer = (event) => {
    if (!event || (event.type !== "pointerup" && event.type !== "click")) return;
    if (event.isTrusted !== true) return;
    if (!Number.isFinite(event.screenX) || !Number.isFinite(event.screenY) ||
        (event.screenX === 0 && event.screenY === 0) || Number(event.buttons || 0) !== 0) return;
    trustedPointerSequence += 1;
    trustedPointer = {
      x: event.screenX,
      y: event.screenY,
      at: Date.now(),
      sequence: trustedPointerSequence,
      source: "mascot",
      usesOrbPhysics: false,
    };
    return trustedPointer;
  };

  const consumeExplicitRetryRelocationIntent = (control) => {
    const intent = explicitRetryRelocationIntent;
    explicitRetryRelocationIntent = null;
    trustedPointer = null;
    if (!intent || intent.control !== control || Date.now() - intent.at > RETRY_RELOCATION_INTENT_MAX_AGE) {
      return null;
    }
    trustedPointerSequence += 1;
    trustedPointer = {
      x: intent.x,
      y: intent.y,
      at: Date.now(),
      sequence: trustedPointerSequence,
      source: "retry",
      usesOrbPhysics: true,
    };
    metrics.retryRelocationIntentConsumes += 1;
    return trustedPointer;
  };

  const verifyRelocation = async (target, avoidRects, tolerance = 4) => {
    await new Promise((resolve) => setTimeout(resolve, 240));
    if (destroyed) return false;
    const nextMascot = findMascot();
    if (!visible(nextMascot)) return false;
    const next = globalRectFor(nextMascot.getBoundingClientRect());
    return Math.abs(next.left - target.left) <= tolerance && Math.abs(next.top - target.top) <= tolerance &&
      clearOf(next, avoidRects);
  };

  const maybeRelocateMascot = (host, box, avoidRects) => {
    if (destroyed || relocating || dragging || press || document.hidden || !host?.visible ||
        host.powerMode === "background" || Date.now() < relocationCooldownUntil) return false;
    const current = globalRectFor(box);
    if (clearOf(current, avoidRects)) {
      lastNoPointerCollisionSignature = "";
      return false;
    }
    const bridge = window.electronBridge?.sendMessageFromView;
    const pointer = trustedPointer;
    const authorizedPointer = pointer?.source === "mascot" || pointer?.source === "retry";
    if (typeof bridge !== "function" || !pointer || !authorizedPointer ||
        Date.now() - pointer.at > RELOCATION_POINTER_MAX_AGE ||
        pointer.sequence === lastRelocationPointerSequence) {
      const signature = `${Math.round(current.left)}:${Math.round(current.top)}:${avoidRects
        .map((rect) => `${rect.kind || "rect"}:${Math.round(rect.left)}:${Math.round(rect.top)}:${Math.round(rect.right)}:${Math.round(rect.bottom)}`)
        .join("|")}`;
      if (signature !== lastNoPointerCollisionSignature) {
        lastNoPointerCollisionSignature = signature;
        metrics.relocationSkippedNoPointer += 1;
      }
      return false;
    }
    const target = findRelocationCandidate(host, box, avoidRects);
    if (!target) return false;
    lastRelocationPointerSequence = pointer.sequence;
    if (trustedPointer?.sequence === pointer.sequence) trustedPointer = null;
    relocationCooldownUntil = Date.now() + 900;
    relocating = true;
    metrics.relocationAttempts += 1;
    setClass(uiRoot, "is-relocating", true);
    const usesOrbPhysics = pointer.source === "retry" && pointer.usesOrbPhysics === true;
    const bounds = relocationBoundsFor(host);
    const movementDistance = Math.max(1, Math.hypot(target.left - current.left, target.top - current.top));
    const physicsOvershoot = usesOrbPhysics ? 12 : 0;
    const unclampedDriveLeft = target.left + ((target.left - current.left) / movementDistance) * physicsOvershoot;
    const unclampedDriveTop = target.top + ((target.top - current.top) / movementDistance) * physicsOvershoot;
    const driveLeft = bounds ? Math.min(bounds.right - current.width - RELOCATION_VIEWPORT_INSET,
      Math.max(bounds.left + RELOCATION_VIEWPORT_INSET, unclampedDriveLeft)) : target.left;
    const driveTop = bounds ? Math.min(bounds.bottom - current.height - RELOCATION_VIEWPORT_INSET,
      Math.max(bounds.top + RELOCATION_VIEWPORT_INSET, unclampedDriveTop)) : target.top;
    const pointerWindowX = box.left + pointer.x - driveLeft;
    const pointerWindowY = box.top + pointer.y - driveTop;
    (async () => {
      let success = false;
      try {
        await bridge({
          type: "avatar-overlay-drag-start",
          pointerScreenX: pointer.x,
          pointerScreenY: pointer.y,
          pointerWindowX,
          pointerWindowY,
          usesOrbPhysics,
        });
        if (destroyed) return;
        await bridge({ type: "avatar-overlay-drag-move", pointerScreenX: pointer.x, pointerScreenY: pointer.y });
        if (destroyed) return;
        if (usesOrbPhysics) {
          for (let attempt = 0; attempt < 42; attempt += 1) {
            await new Promise((resolve) => setTimeout(resolve, 24));
            if (destroyed) return;
            const currentMascot = findMascot();
            if (!currentMascot) continue;
            const currentRect = globalRectFor(currentMascot.getBoundingClientRect());
            if (Math.abs(currentRect.left - target.left) <= 3 && Math.abs(currentRect.top - target.top) <= 3) break;
          }
        }
        await bridge({ type: "avatar-overlay-drag-end", pointerScreenX: pointer.x, pointerScreenY: pointer.y });
        if (destroyed) return;
        success = await verifyRelocation(target, avoidRects, usesOrbPhysics ? 16 : 4);
        if (destroyed) return;
      } catch {}
      if (destroyed) return;
      relocating = false;
      setClass(uiRoot, "is-relocating", false);
      if (success) {
        metrics.relocationSuccesses += 1;
        lastNoPointerCollisionSignature = "";
        setFeedback("\u5df2\u79fb\u5230\u5b89\u5168\u4f4d\u7f6e", "success", 1000);
      } else {
        metrics.relocationFailures += 1;
      }
      requestHostState();
      scheduleSettleLayouts();
    })();
    return true;
  };

  const candidatePositions = (box, width, height, avoidRects, preferredSide) => {
    const gap = 1;
    const inset = 2;
    const availLeft = Number.isFinite(screen.availLeft) ? screen.availLeft : 0;
    const availTop = Number.isFinite(screen.availTop) ? screen.availTop : 0;
    const availRight = availLeft + (screen.availWidth || screen.width || innerWidth);
    const availBottom = availTop + (screen.availHeight || screen.height || innerHeight);
    const minLeft = Math.max(inset, availLeft - window.screenX + inset);
    const maxLeft = Math.min(innerWidth - width - inset, availRight - window.screenX - width - inset);
    const minTop = Math.max(inset, availTop - window.screenY + inset);
    const maxTop = Math.min(innerHeight - height - inset, availBottom - window.screenY - height - inset);
    if (minLeft > maxLeft || minTop > maxTop) return [];

    const centerTop = Math.max(minTop, Math.min(maxTop, box.top + (box.height - height) / 2));
    const centerLeft = Math.max(minLeft, Math.min(maxLeft, box.left + (box.width - width) / 2));
    const sides = [preferredSide, preferredSide === "left" ? "right" : "left"];
    const beside = (side, top) => ({
      side, top, left: side === "left" ? box.left - width - gap : box.right + gap,
    });
    // Oversized transparent overlay windows extend past the physical display.
    // Try positions touching the mascot before moving a menu to a distant edge.
    const candidates = [
      ...sides.map(side => beside(side, centerTop)),
      { side: "above", left: centerLeft, top: box.top - height - gap },
      { side: "below", left: centerLeft, top: box.bottom + gap },
      ...sides.flatMap(side => [beside(side, minTop), beside(side, maxTop)]),
    ];
    const result = [];
    for (const candidate of candidates) {
      const { left, top } = candidate;
      if (left < minLeft || left > maxLeft || top < minTop || top > maxTop) continue;
      const global = {
        left: window.screenX + left, top: window.screenY + top,
        right: window.screenX + left + width, bottom: window.screenY + top + height,
      };
      const collision = avoidRects.reduce((total, rect) => total + overlapArea(global, rect), 0);
      result.push({ ...candidate, collision });
    }
    return result;
  };

  const fallbackPositions = (box, width, height, avoidRects, preferredSide) => {
    const inset = 2;
    if (width <= 0 || height <= 0 || width + inset * 2 > innerWidth || height + inset * 2 > innerHeight) {
      return [];
    }
    const availLeft = Number.isFinite(screen.availLeft) ? screen.availLeft : 0;
    const availTop = Number.isFinite(screen.availTop) ? screen.availTop : 0;
    const availRight = availLeft + (screen.availWidth || screen.width || innerWidth);
    const availBottom = availTop + (screen.availHeight || screen.height || innerHeight);
    const mascotGlobal = {
      left: window.screenX + box.left,
      top: window.screenY + box.top,
      right: window.screenX + box.right,
      bottom: window.screenY + box.bottom,
    };
    const protectedRects = [...avoidRects, mascotGlobal];
    const horizontal = preferredSide === "left"
      ? [{ side: "left", left: inset }, { side: "right", left: innerWidth - width - inset }]
      : [{ side: "right", left: innerWidth - width - inset }, { side: "left", left: inset }];
    const vertical = [
      inset,
      (innerHeight - height) / 2,
      innerHeight - height - inset,
    ];
    const mascotCenterX = mascotGlobal.left + box.width / 2;
    const mascotCenterY = mascotGlobal.top + box.height / 2;
    const seen = new Set();
    const result = [];
    for (const [sideRank, entry] of horizontal.entries()) {
      for (const top of vertical) {
        const left = entry.left;
        const signature = `${Math.round(left * 10)}:${Math.round(top * 10)}`;
        if (seen.has(signature)) continue;
        seen.add(signature);
        const global = {
          left: window.screenX + left,
          top: window.screenY + top,
          right: window.screenX + left + width,
          bottom: window.screenY + top + height,
        };
        const screenValid = global.left >= availLeft + inset && global.right <= availRight - inset &&
          global.top >= availTop + inset && global.bottom <= availBottom - inset;
        if (!screenValid) continue;
        const collision = protectedRects.reduce((total, rect) => total + overlapArea(global, rect), 0);
        const distance = Math.hypot(
          global.left + width / 2 - mascotCenterX,
          global.top + height / 2 - mascotCenterY
        );
        result.push({ side: entry.side, sideRank, left, top, collision, distance });
      }
    }
    return result.sort((left, right) => left.sideRank - right.sideRank || left.distance - right.distance);
  };

  const layoutUI = () => {
    frame = 0;
    if (destroyed) return;
    const nextMascot = findMascot();
    if (nextMascot !== mascot) {
      resizeObserver?.disconnect();
      mascot = nextMascot;
      if (mascot) resizeObserver?.observe(mascot);
    }
    const root = ensureUI();
    updateStatus();
    if (!root || !mascot) {
      layoutBlocked = true;
      fallbackVisible = false;
      return;
    }
    const box = mascot?.getBoundingClientRect?.();
    const showHint = !open && !press && (hovered || uiHovered) && !dragging;
    setClass(root, "is-open", open && !dragging);
    setClass(root, "is-secondary", open && layer === "secondary" && !dragging);
    setClass(root, "is-hint", showHint);
    setClass(root, "is-dragging", dragging);
    setClass(root, "is-fallback", false);
    fallbackVisible = false;
    setAttribute(root, "aria-hidden", open || showHint ? "false" : "true");
    root.querySelectorAll("button").forEach((button) => {
      const shown = button.offsetWidth > 0 && button.offsetHeight > 0 && !button.hidden;
      button.tabIndex = (open || showHint) && shown ? 0 : -1;
    });
    if (!visible(mascot) || document.hidden) {
      layoutBlocked = false;
      removeAttribute(root, "data-layout-blocked");
      return;
    }

    const host = selectHostState();
    const avoidRects = Array.isArray(host?.avoidRects) ? host.avoidRects : [];
    maybeRelocateMascot(host, box, avoidRects);
    if (!open && !showHint) {
      layoutBlocked = false;
      removeAttribute(root, "data-layout-blocked");
      return;
    }
    const availLeft = Number.isFinite(screen.availLeft) ? screen.availLeft : 0;
    const availRight = availLeft + (screen.availWidth || screen.width || innerWidth);
    const globalMascotCenter = window.screenX + box.left + box.width / 2;
    const preferredSide = globalMascotCenter > (availLeft + availRight) / 2 ? "left" : "right";
    const width = root.offsetWidth;
    const height = root.offsetHeight;
    const clear = host ? candidatePositions(box, width, height, avoidRects, preferredSide)
      .filter((candidate) => candidate.collision === 0) : [];
    let chosen = clear[0] || null;

    layoutBlocked = !chosen;
    if (!chosen) {
      setClass(root, "is-fallback", true);
      fallbackVisible = true;
      const fallbackControl = root.querySelector('[data-pet-local-action="retry"]');
      setText(fallbackControl?.querySelector("span"), relocating ? "\u6b63\u5728\u79fb\u4f4d" : "\u79fb\u5f00\u82b1\u7075");
      setAttribute(fallbackControl, "aria-label", relocating ? "\u6b63\u5728\u5c06\u59cb\u6e90\u82b1\u7075\u79fb\u5230\u5b89\u5168\u4f4d\u7f6e" :
        "\u5f53\u524d\u4f4d\u7f6e\u4e0e\u4e3b\u754c\u9762\u91cd\u53e0\uff0c\u70b9\u51fb\u81ea\u52a8\u79fb\u5230\u5b89\u5168\u4f4d\u7f6e");
      const fallbackCandidates = fallbackPositions(box, root.offsetWidth, root.offsetHeight, avoidRects, preferredSide)
        .filter((candidate) => candidate.collision === 0);
      chosen = fallbackCandidates[0] || null;
      if (!chosen) {
        setClass(root, "is-fallback", false);
        setClass(root, "is-open", false);
        setClass(root, "is-secondary", false);
        setClass(root, "is-hint", false);
        fallbackVisible = false;
        setAttribute(root, "aria-hidden", "true");
        root.querySelectorAll("button").forEach((button) => { button.tabIndex = -1; });
      }
    }
    setAttribute(root, "data-layout-blocked", layoutBlocked ? "true" : "false");
    if (!chosen) return;
    setStyle(root, "left", `${Math.round(chosen.left)}px`);
    setStyle(root, "top", `${Math.round(chosen.top)}px`);
    setClass(root, "is-left", chosen.side === "left");
    setClass(root, "is-right", chosen.side === "right");
    root.querySelectorAll("button").forEach((button) => {
      const shown = button.offsetWidth > 0 && button.offsetHeight > 0 && !button.hidden;
      button.tabIndex = (open || showHint) && shown ? 0 : -1;
    });
    metrics.layouts += 1;
  };

  const scheduleLayout = () => {
    if (destroyed || frame) return;
    frame = requestAnimationFrame(layoutUI);
  };
  const requestHostState = () => {
    channel.postMessage({ type: "pet-overlay-host-query", protocol: PROTOCOL_VERSION, sentAt: Date.now() });
  };
  const publishOverlayState = () => {
    const box = mascot?.getBoundingClientRect?.();
    const payload = {
      type: "pet-overlay-state",
      protocol: PROTOCOL_VERSION,
      open,
      layer,
      hovered,
      dragging,
      layoutBlocked,
      fallbackVisible,
      sentAt: Date.now(),
      rect: box ? {
        left: window.screenX + box.left,
        top: window.screenY + box.top,
        right: window.screenX + box.right,
        bottom: window.screenY + box.bottom,
        width: box.width,
        height: box.height,
      } : null,
    };
    const signature = JSON.stringify(payload, (key, value) => key === "sentAt" ? 0 : value);
    if (signature === lastPublishedSignature) return;
    lastPublishedSignature = signature;
    channel.postMessage(payload);
  };
  const updateUI = (immediate = false) => {
    if (immediate) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      layoutUI();
    } else {
      scheduleLayout();
    }
    publishOverlayState();
  };

  const toggleDock = (nextOpen = !open) => {
    if (!nextOpen && document.activeElement?.closest?.(`#${DOCK_ID}`)) {
      document.activeElement.blur?.();
    }
    open = Boolean(nextOpen);
    pinnedOpen = open;
    layer = "primary";
    feedback = "";
    feedbackKind = "";
    clearTimeout(feedbackTimer);
    feedbackTimer = 0;
    if (open) requestHostState();
    updateUI(true);
  };

  const requestAction = (action, details = {}) => {
    const host = selectHostState();
    if (!host?.hostId || !actionAvailable(action, host)) {
      setFeedback("\u5f53\u524d\u4e0d\u53ef\u7528", "unavailable", 1600);
      return false;
    }
    pendingAction = action;
    pendingRequestId = `${Date.now()}-${metrics.actions + 1}`;
    feedback = "";
    feedbackKind = "";
    metrics.actions += 1;
    updateStatus();
    channel.postMessage({
      type: "pet-overlay-action",
      protocol: PROTOCOL_VERSION,
      requestId: pendingRequestId,
      hostId: host.hostId,
      action,
      ...details,
      sentAt: Date.now(),
    });
    clearTimeout(actionTimeoutTimer);
    actionTimeoutTimer = setTimeout(() => {
      if (!pendingAction) return;
      pendingAction = "";
      pendingRequestId = "";
      setFeedback("\u5f53\u524d\u4e0d\u53ef\u7528", "unavailable", 1600);
    }, 3200);
    return true;
  };

  function onUIPointerEnter() {
    clearHoverClose();
    uiHovered = true;
    updateUI();
  }
  function onUIPointerLeave() {
    uiHovered = false;
    updateUI();
    scheduleHoverClose();
  }
  function submitQuickInput() {
    const input = uiRoot?.querySelector(".dream-pet-quick-input-field");
    const prompt = String(input?.value || "").trim().slice(0, QUICK_INPUT_MAX_CHARS);
    if (!prompt) {
      input?.focus?.({ preventScroll: true });
      setFeedback("\u5148\u8f93\u5165\u4e00\u53e5\u8bdd\u5427", "unavailable", 1200);
      return false;
    }
    metrics.quickInputSubmissions += 1;
    return requestAction("quick-input", { prompt });
  }
  function onUISubmit(event) {
    event.preventDefault();
    event.stopPropagation();
    submitQuickInput();
  }
  function onUIPointerDown(event) {
    const control = event.target.closest?.("[data-pet-overlay-action], [data-pet-local-action]");
    if (!control || control.disabled) return;
    const action = control.dataset.petOverlayAction || `local:${control.dataset.petLocalAction}`;
    metrics.buttonPointerDowns[action] = (metrics.buttonPointerDowns[action] || 0) + 1;
    if (event.button !== 0 || event.isTrusted !== true || !Number.isFinite(event.screenX) ||
        !Number.isFinite(event.screenY) || (event.screenX === 0 && event.screenY === 0)) {
      if (action === "local:retry" && event.isTrusted !== true) metrics.rejectedSyntheticRetryIntents += 1;
      return;
    }
    if (press) {
      releaseOfficialDragGesture(press);
      press = null;
      dragging = false;
      clearLostDragEndRecovery();
      clearTimeout(pointerUpRecoveryTimer);
      pointerUpRecoveryTimer = 0;
    }
    trustedPointer = null;
    clearTimeout(controlClickRecoveryTimer);
    recoveredControlClick = null;
    controlPress = {
      control,
      action,
      pointerId: event.pointerId,
      x: event.screenX,
      y: event.screenY,
    };
    explicitRetryRelocationIntent = action === "local:retry" ? {
      control,
      pointerId: event.pointerId,
      x: event.screenX,
      y: event.screenY,
      at: Date.now(),
    } : null;
    if (explicitRetryRelocationIntent) metrics.retryRelocationIntents += 1;
    const pendingControlPress = controlPress;
    controlClickRecoveryTimer = setTimeout(() => {
      controlClickRecoveryTimer = 0;
      if (destroyed || controlPress !== pendingControlPress || !pendingControlPress.control.isConnected ||
          pendingControlPress.control.disabled) {
        if (controlPress === pendingControlPress) controlPress = null;
        if (explicitRetryRelocationIntent?.control === pendingControlPress.control) {
          explicitRetryRelocationIntent = null;
        }
        return;
      }
      controlPress = null;
      recoveredControlClick = {
        control: pendingControlPress.control,
        action: pendingControlPress.action,
        until: Date.now() + 1200,
      };
      metrics.recoveredControlClicks += 1;
      pendingControlPress.control.click();
    }, CONTROL_CLICK_RECOVERY_DELAY);
  }
  function onUIClick(event) {
    const control = event.target.closest?.("[data-pet-overlay-action], [data-pet-local-action]");
    if (!control || control.disabled) return;
    event.preventDefault();
    event.stopPropagation();
    const action = control.dataset.petOverlayAction || `local:${control.dataset.petLocalAction}`;
    if (event.isTrusted === true && recoveredControlClick && Date.now() <= recoveredControlClick.until &&
        recoveredControlClick.control === control) {
      recoveredControlClick = null;
      metrics.suppressedLateControlClicks += 1;
      return;
    }
    clearTimeout(controlClickRecoveryTimer);
    controlClickRecoveryTimer = 0;
    controlPress = null;
    if (action !== "local:retry") {
      explicitRetryRelocationIntent = null;
      trustedPointer = null;
    }
    metrics.buttonClicks[action] = (metrics.buttonClicks[action] || 0) + 1;
    if (control.dataset.petOverlayAction) {
      requestAction(control.dataset.petOverlayAction);
      return;
    }
    if (control.dataset.petLocalAction === "open") {
      toggleDock(true);
      requestAnimationFrame(() => uiRoot?.querySelector('[data-pet-overlay-action="current"]')?.focus?.());
    }
    else if (control.dataset.petLocalAction === "more") {
      layer = "secondary";
      updateUI(true);
      requestAnimationFrame(() => uiRoot?.querySelector('[data-pet-local-action="back"]')?.focus?.());
    } else if (control.dataset.petLocalAction === "back") {
      layer = "primary";
      updateUI(true);
      requestAnimationFrame(() => uiRoot?.querySelector('[data-pet-overlay-action="current"]')?.focus?.());
    } else if (control.dataset.petLocalAction === "close") {
      closeDock();
    } else if (control.dataset.petLocalAction === "quick-submit") {
      submitQuickInput();
    } else if (control.dataset.petLocalAction === "retry") {
      const retryPointer = consumeExplicitRetryRelocationIntent(control);
      if (press) {
        releaseOfficialDragGesture(press);
        press = null;
        dragging = false;
        clearLostDragEndRecovery();
        clearTimeout(pointerUpRecoveryTimer);
        pointerUpRecoveryTimer = 0;
      }
      requestHostState();
      setFeedback("\u6b63\u5728\u91cd\u8bd5\u5b89\u5168\u4f4d\u7f6e", "info", 1000);
      const retryHost = selectHostState();
      const retryBox = mascot?.getBoundingClientRect?.();
      const retryAvoidRects = Array.isArray(retryHost?.avoidRects) ? retryHost.avoidRects : [];
      const relocationStarted = Boolean(retryPointer && retryBox &&
        maybeRelocateMascot(retryHost, retryBox, retryAvoidRects));
      if (!relocationStarted && trustedPointer?.sequence === retryPointer?.sequence) trustedPointer = null;
      if (!relocationStarted) scheduleLayout();
    }
  }

  const clearLostDragEndRecovery = () => {
    clearTimeout(lostDragEndRecoveryTimer);
    lostDragEndRecoveryTimer = 0;
  };
  const armLostDragEndRecovery = (gesture) => {
    clearLostDragEndRecovery();
    lostDragEndRecoveryTimer = setTimeout(() => {
      lostDragEndRecoveryTimer = 0;
      if (press !== gesture || !gesture.moved) return;
      releaseOfficialDragGesture(gesture);
      press = null;
      dragging = false;
      metrics.lostDragEndsRecovered += 1;
      updateUI();
      scheduleSettleLayouts();
    }, LOST_DRAG_END_RECOVERY_DELAY);
  };
  const onPointerOver = (event) => {
    if (!mascotFor(event.target)) return;
    clearHoverClose();
    hovered = true;
    if (!open && !dragging && !press) {
      open = true;
      pinnedOpen = false;
      layer = "primary";
      metrics.hoverOpens += 1;
      requestHostState();
    }
    updateUI(true);
  };
  const onPointerOut = (event) => {
    const targetMascot = mascotFor(event.target);
    if (!targetMascot || targetMascot.contains(event.relatedTarget)) return;
    hovered = false;
    updateUI();
    scheduleHoverClose();
  };
  const onPointerDown = (event) => {
    if (event.button !== 0 || !mascotFor(event.target)) return;
    clearLostDragEndRecovery();
    metrics.mascotPointerDowns += 1;
    if (press) {
      const previous = press;
      clearTimeout(pointerUpRecoveryTimer);
      pointerUpRecoveryTimer = 0;
      if (!previous.moved && !previous.recovered) {
        previous.recovered = true;
        metrics.recoveredClicks += 1;
        handleMascotClick(previous);
      }
      if (!previous.moved && previous.recovered) releaseOfficialDragGesture(previous);
      if (press === previous) press = null;
      dragging = false;
    }
    const point = pointerPoint(event);
    press = {
      pointerId: event.pointerId,
      pointerType: event.pointerType || "mouse",
      x: point.x,
      y: point.y,
      space: point.space,
      moved: false,
      recovered: false,
      openBefore: open,
      layerBefore: layer,
    };
    const gesture = press;
    pointerUpRecoveryTimer = setTimeout(() => {
      pointerUpRecoveryTimer = 0;
      if (press !== gesture || gesture.moved || gesture.recovered) return;
      gesture.recovered = true;
      dragging = false;
      metrics.recoveredClicks += 1;
      releaseOfficialDragGesture(gesture);
      handleMascotClick(gesture);
    }, POINTER_UP_RECOVERY_DELAY);
    dragging = false;
    updateUI();
  };
  const releaseOfficialDragGesture = (gesture) => {
    if (!gesture || gesture.officialReleased) return;
    gesture.officialReleased = true;
    const screenX = gesture.space === "screen" ? gesture.x : window.screenX + gesture.x;
    const screenY = gesture.space === "screen" ? gesture.y : window.screenY + gesture.y;
    const clientX = gesture.space === "client" ? gesture.x : gesture.x - window.screenX;
    const clientY = gesture.space === "client" ? gesture.y : gesture.y - window.screenY;
    try {
      window.dispatchEvent(new PointerEvent("pointerup", {
        pointerType: gesture.pointerType || "mouse",
        pointerId: gesture.pointerId,
        button: 0,
        buttons: 0,
        screenX,
        screenY,
        clientX,
        clientY,
      }));
      metrics.officialDragReleases += 1;
    } catch {}
  };
  const onPointerMove = (event) => {
    if (!press || press.pointerId !== event.pointerId) return;
    if ((event.buttons & 1) === 0) {
      clearLostDragEndRecovery();
      const gesture = press;
      clearTimeout(pointerUpRecoveryTimer);
      pointerUpRecoveryTimer = 0;
      if (!gesture.moved && !gesture.recovered) {
        gesture.recovered = true;
        metrics.recoveredClicks += 1;
        handleMascotClick(gesture);
      }
      if (!gesture.moved) {
        dragging = false;
        updateUI();
        return;
      }
      press = null;
      dragging = false;
      updateUI();
      return;
    }
    const point = pointerPoint(event, press.space);
    const distance = point.space === press.space ? Math.hypot(point.x - press.x, point.y - press.y) : 0;
    if (!press.moved && distance >= POINTER_DRAG_THRESHOLD) {
      const recoveredGesture = press.recovered ? press : null;
      press.moved = true;
      dragging = true;
      metrics.drags += 1;
      clearTimeout(pointerUpRecoveryTimer);
      pointerUpRecoveryTimer = 0;
      clearTimeout(singleClickTimer);
      singleClickTimer = 0;
      if (recoveredGesture) {
        open = recoveredGesture.openBefore;
        layer = recoveredGesture.layerBefore;
        metrics.recoveredDragRollbacks += 1;
        releaseOfficialDragGesture(recoveredGesture);
        press = null;
        dragging = false;
        updateUI();
        scheduleSettleLayouts();
        return;
      }
    }
    if (dragging) {
      armLostDragEndRecovery(press);
      updateUI();
    }
  };
  const handleMascotClick = (gesture = null) => {
    const finishRecoveredGesture = () => {
      if (!gesture?.recovered || gesture.moved || press !== gesture) return;
      releaseOfficialDragGesture(gesture);
      press = null;
      dragging = false;
    };
    metrics.clicks += 1;
    if (singleClickTimer) {
      clearTimeout(singleClickTimer);
      singleClickTimer = 0;
      finishRecoveredGesture();
      metrics.doubleClicks += 1;
      if (!open) toggleDock(true);
      if (requestAction("focus-input")) setFeedback("\u6b63\u5728\u5b9a\u4f4d\u8f93\u5165\u6846", "pending", 900);
      return;
    }
    singleClickTimer = setTimeout(() => {
      singleClickTimer = 0;
      finishRecoveredGesture();
      if (open && !pinnedOpen) {
        pinnedOpen = true;
        requestHostState();
        updateUI();
      } else {
        toggleDock();
      }
    }, DOUBLE_CLICK_DELAY);
  };
  const scheduleSettleLayouts = () => {
    settleTimers.forEach(clearTimeout);
    settleTimers = [80, 240].map((delay) => setTimeout(scheduleLayout, delay));
  };
  const finishPointer = (event, cancelled = false) => {
    if (!press || (event.pointerId != null && press.pointerId !== event.pointerId)) return;
    clearLostDragEndRecovery();
    clearTimeout(pointerUpRecoveryTimer);
    pointerUpRecoveryTimer = 0;
    const gesture = press;
    // A valid press was already proven to begin on the mascot. The official
    // overlay may retarget pointerup while it changes window hit-test ownership.
    const clicked = !cancelled && !gesture.moved;
    press = null;
    dragging = false;
    if (cancelled && gesture.recovered) {
      clearTimeout(singleClickTimer);
      singleClickTimer = 0;
      open = gesture.openBefore;
      layer = gesture.layerBefore;
      metrics.recoveredDragRollbacks += 1;
      updateUI();
    } else if (clicked && !gesture.recovered) handleMascotClick(gesture);
    else updateUI();
    scheduleSettleLayouts();
  };
  const onPointerUp = (event) => {
    const mascotGesture = Boolean(press && (event.pointerId == null || press.pointerId === event.pointerId));
    if (mascotGesture) {
      rememberTrustedPointer(event);
      metrics.mascotPointerUps += 1;
    }
    finishPointer(event, false);
  };
  const onPointerCancel = (event) => {
    if (controlPress && (event.pointerId == null || controlPress.pointerId === event.pointerId)) {
      clearTimeout(controlClickRecoveryTimer);
      controlClickRecoveryTimer = 0;
      if (explicitRetryRelocationIntent?.pointerId === controlPress.pointerId) {
        explicitRetryRelocationIntent = null;
      }
      controlPress = null;
    }
    if (press && (event.pointerId == null || press.pointerId === event.pointerId)) metrics.mascotPointerCancels += 1;
    finishPointer(event, true);
  };
  const onDocumentClick = (event) => {
    const mascotGesture = Boolean(event.button === 0 && press &&
      (event.pointerId == null || press.pointerId === event.pointerId));
    if (!mascotGesture) return;
    rememberTrustedPointer(event);
    clearLostDragEndRecovery();
    clearTimeout(pointerUpRecoveryTimer);
    pointerUpRecoveryTimer = 0;
    const gesture = press;
    press = null;
    dragging = false;
    metrics.mascotClickFinalizers += 1;
    if (!gesture.moved && !gesture.recovered) handleMascotClick(gesture);
    else updateUI();
    scheduleSettleLayouts();
  };
  const onKeyDown = (event) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      closeDock();
    }
  };
  const onVisibilityChange = () => {
    if (document.hidden) {
      disconnectObserver();
      open = false;
      pinnedOpen = false;
      layer = "primary";
      hovered = false;
      dragging = false;
      press = null;
      trustedPointer = null;
      controlPress = null;
      recoveredControlClick = null;
      explicitRetryRelocationIntent = null;
      clearTimeout(controlClickRecoveryTimer);
      controlClickRecoveryTimer = 0;
      clearLostDragEndRecovery();
      clearTimeout(pointerUpRecoveryTimer);
      pointerUpRecoveryTimer = 0;
      clearTimeout(singleClickTimer);
      singleClickTimer = 0;
      clearHoverClose();
    } else {
      requestHostState();
    }
    updateUI();
  };
  const onChannelMessage = (event) => {
    const data = event.data;
    if (!data || Number(data.protocol || 0) !== PROTOCOL_VERSION) return;
    if (data.type === "pet-overlay-host-state" && data.hostId) {
      hostStates.set(data.hostId, data);
      updateStatus();
      scheduleLayout();
      return;
    }
    if (data.type === "pet-overlay-action-result" && data.hostId && data.hostId === selectHostState()?.hostId) {
      if (data.action !== pendingAction || data.requestId !== pendingRequestId) return;
      clearTimeout(actionTimeoutTimer);
      actionTimeoutTimer = 0;
      const completedAction = pendingAction;
      pendingAction = "";
      pendingRequestId = "";
      metrics.receipts += 1;
      const successText = completedAction === "focus-input" || completedAction === "go-chat" ? "\u5df2\u5b9a\u4f4d\u8f93\u5165" :
        completedAction === "quick-input" ? "\u5df2\u586b\u5165\uff0c\u8bf7\u786e\u8ba4\u540e\u53d1\u9001" :
        completedAction === "current" ? "\u5df2\u5b9a\u4f4d\u4efb\u52a1" : completedAction === "new-task" ? "\u5df2\u6253\u5f00\u65b0\u4efb\u52a1" :
          completedAction === "scroll-bottom" ? "\u5df2\u56de\u5230\u5e95\u90e8" : "\u5df2\u66f4\u65b0";
      if (completedAction === "quick-input" && data.success) {
        const input = uiRoot?.querySelector(".dream-pet-quick-input-field");
        if (input) input.value = "";
      }
      setFeedback(data.success ? successText : "\u5f53\u524d\u4e0d\u53ef\u7528", data.success ? "success" : "unavailable",
        data.success ? 900 : 1600);
      requestHostState();
    }
  };
  const onHostMutation = (mutations) => {
    if (mutations.every((mutation) => {
      const target = mutation.target?.nodeType === Node.ELEMENT_NODE ? mutation.target : mutation.target?.parentElement;
      return target?.closest?.(`#${DOCK_ID}`) || target?.id === STYLE_ID;
    })) return;
    scheduleLayout();
  };
  const observeHost = () => {
    if (observerConnected || document.hidden || !document.body) return;
    mutationObserver.observe(document.body, { childList: true, subtree: true });
    observerConnected = true;
    metrics.observerConnected = true;
  };
  const disconnectObserver = () => {
    if (!observerConnected) return;
    mutationObserver.disconnect();
    observerConnected = false;
    metrics.observerConnected = false;
  };

  document.addEventListener("pointerover", onPointerOver, { capture: true, passive: true });
  document.addEventListener("pointerout", onPointerOut, { capture: true, passive: true });
  document.addEventListener("pointerdown", onPointerDown, { capture: true, passive: true });
  document.addEventListener("pointermove", onPointerMove, { capture: true, passive: true });
  document.addEventListener("pointerup", onPointerUp, { capture: true, passive: true });
  document.addEventListener("pointercancel", onPointerCancel, { capture: true, passive: true });
  document.addEventListener("click", onDocumentClick, { capture: true, passive: true });
  document.addEventListener("keydown", onKeyDown, { capture: true });
  document.addEventListener("visibilitychange", onVisibilityChange, { passive: true });
  window.addEventListener("resize", scheduleLayout, { passive: true });
  window.addEventListener("pagehide", destroy, { once: true });
  channel.addEventListener("message", onChannelMessage);

  resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(scheduleLayout) : null;
  resizeObserver?.observe(mascot);
  mutationObserver = new MutationObserver(onHostMutation);
  const healthTimer = setInterval(() => {
    requestHostState();
    updateStatus();
    scheduleLayout();
  }, 10000);
  setAttribute(document.documentElement, "data-dream-pet-overlay", "v2");
  if (elysiaMaterials) document.documentElement.toggleAttribute("data-elysia-pet-material", true);
  ensureUI();
  requestHostState();
  updateUI();

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    trustedPointer = null;
    explicitRetryRelocationIntent = null;
    relocating = false;
    relocationCooldownUntil = 0;
    lastRelocationPointerSequence = -1;
    setClass(uiRoot, "is-relocating", false);
    disconnectObserver();
    resizeObserver?.disconnect();
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    clearTimeout(singleClickTimer);
    clearTimeout(pointerUpRecoveryTimer);
    clearTimeout(controlClickRecoveryTimer);
    controlPress = null;
    recoveredControlClick = null;
    clearLostDragEndRecovery();
    clearTimeout(feedbackTimer);
    clearTimeout(actionTimeoutTimer);
    clearHoverClose();
    clearInterval(healthTimer);
    settleTimers.forEach(clearTimeout);
    settleTimers = [];
    document.removeEventListener("pointerover", onPointerOver, { capture: true });
    document.removeEventListener("pointerout", onPointerOut, { capture: true });
    document.removeEventListener("pointerdown", onPointerDown, { capture: true });
    document.removeEventListener("pointermove", onPointerMove, { capture: true });
    document.removeEventListener("pointerup", onPointerUp, { capture: true });
    document.removeEventListener("pointercancel", onPointerCancel, { capture: true });
    document.removeEventListener("click", onDocumentClick, { capture: true });
    document.removeEventListener("keydown", onKeyDown, { capture: true });
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("resize", scheduleLayout);
    window.removeEventListener("pagehide", destroy);
    channel.removeEventListener("message", onChannelMessage);
    channel.close();
    uiRoot?.removeEventListener("pointerenter", onUIPointerEnter);
    uiRoot?.removeEventListener("pointerleave", onUIPointerLeave);
    uiRoot?.removeEventListener("pointerdown", onUIPointerDown, true);
    uiRoot?.removeEventListener("click", onUIClick);
    uiRoot?.removeEventListener("submit", onUISubmit);
    removeStaleUI();
    if (window[STATE_KEY]?.destroy === destroy) delete window[STATE_KEY];
  }

  window[STATE_KEY] = {
    version: PROTOCOL_VERSION,
    metrics,
    get open() { return open; },
    get pinnedOpen() { return pinnedOpen; },
    get layer() { return layer; },
    get dragging() { return dragging; },
    get relocating() { return relocating; },
    get fallbackVisible() { return fallbackVisible; },
    get pendingAction() { return pendingAction; },
    get feedbackKind() { return feedbackKind; },
    get relocationDebug() {
      const host = selectHostState();
      const box = mascot?.getBoundingClientRect?.();
      const avoidRects = Array.isArray(host?.avoidRects) ? host.avoidRects : [];
      return {
        documentHidden: document.hidden,
        hostVisible: Boolean(host?.visible),
        hostPowerMode: host?.powerMode || "",
        hostViewportRect: host?.viewportRect || null,
        avoidRects,
        hasPress: Boolean(press),
        relocating,
        relocationCooldownMs: Math.max(0, relocationCooldownUntil - Date.now()),
        trustedPointer: trustedPointer ? {
          ageMs: Date.now() - trustedPointer.at,
          sequence: trustedPointer.sequence,
          source: trustedPointer.source,
          lastRelocationPointerSequence,
        } : null,
        explicitRetryRelocationIntent: explicitRetryRelocationIntent ? {
          ageMs: Date.now() - explicitRetryRelocationIntent.at,
          pointerId: explicitRetryRelocationIntent.pointerId,
        } : null,
        candidate: box ? findRelocationCandidate(host, box, avoidRects) : null,
      };
    },
    close: closeDock,
    toggle: toggleDock,
    update: scheduleLayout,
    destroy,
  };
})(__DREAM_PET_OVERLAY_CSS_JSON__, __DREAM_PET_ELYSIA_V3__)

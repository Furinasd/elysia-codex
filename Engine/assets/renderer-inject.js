((cssText, artDataUrl, videoDataUrl, elysiaChibiDataUrl, elysiaCursorDataUrl, elysiaShellPixelDataUrl,
  elysiaWorkRootDataUrl, elysiaWorkCreateDataUrl, elysiaWorkResearchDataUrl,
  elysiaWorkAutomationDataUrl, elysiaCodexCapabilitiesDataUrl, themeConfig) => {
  /* ELYSIA_MODULES */
  const pack = __ELY_PACK_JSON__;
  const STATE_KEY = "__CODEX_DREAM_SKIN_STATE__";
  const DISABLED_KEY = "__CODEX_DREAM_SKIN_DISABLED__";
  const STYLE_ID = "codex-dream-skin-style";
  const CHROME_ID = "codex-dream-skin-chrome";
  const VIDEO_ID = "codex-dream-skin-video";
  const CURSOR_ID = "codex-dream-skin-cursor";
  const DIFF_CONTRAST_STYLE_ATTR = "data-dream-diff-contrast";
  const FULL_ACCESS_BANNER_ATTR = "data-dream-full-access-banner";
  const MAIN_SURFACE_SELECTOR = "main.main-surface, main[data-app-shell-main-surface]";
  const MAIN_SURFACE_COMPAT_ATTR = "data-dream-main-surface-compat";
  const COMPOSER_SURFACE_SELECTOR =
    '.composer-surface-chrome, ' +
    '[data-composer-surface-variant][data-composer-layout]:has(' +
      '[contenteditable="true"][role="textbox"], textarea)';
  const COMPOSER_EDITOR_SELECTOR =
    '.composer-surface-chrome [contenteditable="true"], ' +
    '.composer-surface-chrome textarea, ' +
    '[data-codex-composer="true"][contenteditable="true"], ' +
    '[data-composer-surface-variant][data-composer-layout] [contenteditable="true"][role="textbox"], ' +
    '[data-codex-composer-root] textarea';
  const SHELL_ATTR = "data-dream-shell";
  const APPEARANCE_KEY = "__CODEX_DREAM_SKIN_ORIGINAL_APPEARANCE__";
  const VERSION = __DREAM_SKIN_VERSION_JSON__;
  const THEME = themeConfig && typeof themeConfig === "object" ? themeConfig : {};
  const quickWindow = new URLSearchParams(location.search).get("initialRoute") === "/hotkey-window";
  const CURATED_LIGHT_THEME_IDS = new Set(["elysia-origin", "firefly-maid-garden"]);
  const IS_CURATED_LIGHT_THEME = CURATED_LIGHT_THEME_IDS.has(THEME.id);
  const THEME_VARIABLES = [
    "--ds-bg", "--ds-panel", "--ds-panel-2", "--ds-green", "--ds-lime",
    "--ds-cyan", "--ds-purple", "--ds-text", "--ds-muted", "--ds-line",
    "--elysia-ink", "--elysia-muted", "--elysia-pink", "--elysia-cyan",
    "--elysia-violet", "--elysia-line",
    "--dream-skin-name", "--dream-skin-tagline", "--dream-skin-project-prefix",
    "--dream-skin-project-label",
  ];
  if (!window[APPEARANCE_KEY]) {
    window[APPEARANCE_KEY] = {
      rootDark: document.documentElement?.classList.contains("electron-dark") || false,
      bodyDark: document.body?.classList.contains("electron-dark") || false,
    };
  }
  window[DISABLED_KEY] = false;

  const previous = window[STATE_KEY];
  let lastKnownProductMode = previous?.lastKnownProductMode === "codex" ||
    previous?.lastKnownProductMode === "chatgpt"
    ? previous.lastKnownProductMode
    : "";
  const preparedObjectUrls = [];
  const dataUrlToObjectUrl = (dataUrl, fallbackMime) => {
    if (!dataUrl) return null;
    const comma = dataUrl.indexOf(",");
    const mime = /^data:([^;,]+)/.exec(dataUrl)?.[1] || fallbackMime;
    const binary = atob(dataUrl.slice(comma + 1));
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const objectUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
    preparedObjectUrls.push(objectUrl);
    return objectUrl;
  };
  const extras = {};
  let artUrl = null;
  let videoUrl = null;
  let elysiaChibiUrl = null;
  let elysiaCursorUrl = null;
  let elysiaShellPixelUrl = null;
  let elysiaWorkRootUrl = null;
  let elysiaWorkCreateUrl = null;
  let elysiaWorkResearchUrl = null;
  let elysiaWorkAutomationUrl = null;
  let elysiaCodexCapabilitiesUrl = null;
  try {
    /*
     * Prepare the complete replacement asset set before touching the active
     * theme. If a malformed/oversized payload fails to decode, the prior visual
     * state stays intact instead of losing its video and blob-backed artwork.
     */
    artUrl = dataUrlToObjectUrl(artDataUrl, "image/png");
    for (const [key, source] of Object.entries(pack?.assets || {})) extras[key] = dataUrlToObjectUrl(source);
    videoUrl = dataUrlToObjectUrl(videoDataUrl, "video/mp4");
    elysiaWorkRootUrl = dataUrlToObjectUrl(elysiaWorkRootDataUrl, "image/png");
    elysiaChibiUrl = dataUrlToObjectUrl(elysiaChibiDataUrl, "image/png") || elysiaWorkRootUrl;
    elysiaCursorUrl = dataUrlToObjectUrl(elysiaCursorDataUrl, "image/png");
    elysiaShellPixelUrl = dataUrlToObjectUrl(elysiaShellPixelDataUrl, "image/png");
    elysiaWorkCreateUrl = dataUrlToObjectUrl(elysiaWorkCreateDataUrl, "image/png");
    elysiaWorkResearchUrl = dataUrlToObjectUrl(elysiaWorkResearchDataUrl, "image/png");
    elysiaWorkAutomationUrl = dataUrlToObjectUrl(elysiaWorkAutomationDataUrl, "image/png");
    elysiaCodexCapabilitiesUrl = dataUrlToObjectUrl(elysiaCodexCapabilitiesDataUrl, "image/png");
  } catch (error) {
    for (const objectUrl of preparedObjectUrls) URL.revokeObjectURL(objectUrl);
    throw error;
  }
  if (previous?.observer) previous.observer.disconnect();
  if (previous?.timer) clearInterval(previous.timer);
  if (previous?.scheduler?.timeout) clearTimeout(previous.scheduler.timeout);
  if (previous?.resizeHandler) window.removeEventListener("resize", previous.resizeHandler);
  if (previous?.visibilityHandler) document.removeEventListener("visibilitychange", previous.visibilityHandler);
  if (previous?.mediaHandler && previous?.mediaQuery) {
    try { previous.mediaQuery.removeEventListener("change", previous.mediaHandler); } catch {}
  }
  previous?.desk?.destroy();
  for (const url of Object.values(previous?.extras || {})) URL.revokeObjectURL(url);
  previous?.elysiaDetails?.destroy();
  previous?.powerController?.destroy?.();
  previous?.cursorController?.destroy?.();
  previous?.petCompanionController?.destroy?.();
  previous?.petOverlayActionBridge?.destroy?.();
  document.getElementById("codex-dream-skin-pet-companion")?.remove();
  document.querySelectorAll("[data-elysia-capabilities][data-dream-owned]").forEach(node => node.remove());
  document.querySelectorAll("main[data-elysia-surface]").forEach(node => node.removeAttribute("data-elysia-surface"));
  document.querySelectorAll("main[data-elysia-page]").forEach(node => node.removeAttribute("data-elysia-page"));
  previous?.removeDiffShadowStyles?.();
  if (previous?.artUrl) URL.revokeObjectURL(previous.artUrl);
  if (previous?.elysiaChibiUrl) URL.revokeObjectURL(previous.elysiaChibiUrl);
  if (previous?.elysiaCursorUrl) URL.revokeObjectURL(previous.elysiaCursorUrl);
  if (previous?.elysiaShellPixelUrl) URL.revokeObjectURL(previous.elysiaShellPixelUrl);
  if (previous?.elysiaWorkRootUrl) URL.revokeObjectURL(previous.elysiaWorkRootUrl);
  if (previous?.elysiaWorkCreateUrl) URL.revokeObjectURL(previous.elysiaWorkCreateUrl);
  if (previous?.elysiaWorkResearchUrl) URL.revokeObjectURL(previous.elysiaWorkResearchUrl);
  if (previous?.elysiaWorkAutomationUrl) URL.revokeObjectURL(previous.elysiaWorkAutomationUrl);
  if (previous?.elysiaCodexCapabilitiesUrl) URL.revokeObjectURL(previous.elysiaCodexCapabilitiesUrl);
  if (previous?.videoElement) {
    try { previous.videoElement.pause(); } catch {}
    previous.videoElement.remove();
  }
  if (previous?.videoUrl) URL.revokeObjectURL(previous.videoUrl);

  let videoElement = null;
  const reducedMotion = videoUrl ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  let performanceModeActive = false;
  let performanceMetrics = null;
  let performanceThread = null;
  let performanceCheckedAt = 0;
  let cursorController = null;
  let petOverlayActionBridge = null;
  let backgroundModeActive = document.hidden || !document.hasFocus();
  let idleModeActive = false;
  let chatProjectConflictDismissals = 0;
  let lastChatProjectConflictDismissedAt = 0;

  const readComposerDraft = (editor) => {
    if (!editor) return "";
    if (editor instanceof HTMLTextAreaElement || editor instanceof HTMLInputElement) {
      return editor.value || "";
    }
    return editor.innerText || editor.textContent || "";
  };
  const insertComposerDraft = (editor, text) => {
    editor.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    editor.focus?.({ preventScroll: true });
    if (editor instanceof HTMLTextAreaElement || editor instanceof HTMLInputElement) {
      const prototype = editor instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;
      if (setter) setter.call(editor, text);
      else editor.value = text;
      editor.dispatchEvent(new InputEvent("input", {
        bubbles: true,
        composed: true,
        inputType: "insertText",
        data: text,
      }));
    } else {
      const selection = window.getSelection?.();
      const range = document.createRange?.();
      if (selection && range) {
        range.selectNodeContents(editor);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      const inserted = typeof document.execCommand === "function" &&
        document.execCommand("insertText", false, text);
      if (!inserted) {
        editor.textContent = text;
        editor.dispatchEvent(new InputEvent("input", {
          bubbles: true,
          composed: true,
          inputType: "insertText",
          data: text,
        }));
      }
    }
  };

  const createPetOverlayActionBridge = () => {
    const PROTOCOL_VERSION = 2;
    const ACTIONS = new Set([
      "current", "new-task", "go-chat", "focus-input", "shell", "right-panel",
      "scroll-bottom", "mode-chat", "mode-work", "mode-codex", "quick-input",
    ]);
    const hostId = typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const metrics = {
      handled: 0,
      lastAction: "",
      composerFocused: false,
      taskActivated: false,
      statesPublished: 0,
      receipts: 0,
      officialClicks: 0,
      quickInputWrites: 0,
      actionResults: {},
    };
    if (typeof BroadcastChannel !== "function") {
      return { hostId, metrics, update() {}, destroy() {} };
    }
    const channel = new BroadcastChannel("codex-dream-pet-v1");
    let lastFocusedAt = document.hasFocus() ? Date.now() : 0;
    let frame = 0;
    let destroyed = false;
    let lastSignature = "";
    const visible = (node) => {
      if (!node) return false;
      const box = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      return box.width > 0 && box.height > 0 && style.display !== "none" &&
        style.visibility !== "hidden" && Number(style.opacity || 1) > 0;
    };
    const interactive = (node) => visible(node) && getComputedStyle(node).pointerEvents !== "none" &&
      !node.disabled && node.getAttribute("aria-disabled") !== "true";
    const normalizedText = (node) => (node?.innerText || node?.textContent || "")
      .replace(/\s+/g, " ").trim();
    const buttons = () => [...document.querySelectorAll("button")];
    const waitFor = async (read, timeout = 1400) => {
      const deadline = performance.now() + timeout;
      while (performance.now() < deadline) {
        const value = read();
        if (value) return value;
        await new Promise((resolve) => setTimeout(resolve, 40));
      }
      return read() || null;
    };
    const findComposerEditor = () => {
      const candidates = document.querySelectorAll(COMPOSER_EDITOR_SELECTOR);
      return [...candidates].find(visible) || null;
    };
    const fillComposerDraft = async (prompt) => {
      const text = String(prompt || "").replace(/\r\n?/g, "\n").trim().slice(0, 600);
      if (!text) return { success: false, target: "quick-input-empty" };
      const editor = await waitFor(findComposerEditor, 900);
      if (!editor) return { success: false, target: "composer" };
      if (readComposerDraft(editor).trim()) {
        return { success: false, target: "composer-has-draft" };
      }
      insertComposerDraft(editor, text);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const success = readComposerDraft(editor).trim() === text;
      metrics.composerFocused = document.activeElement === editor || editor.contains(document.activeElement);
      if (success) metrics.quickInputWrites += 1;
      return { success, target: "composer-draft", draftLength: text.length };
    };
    const findActiveTask = () => document.querySelector(
      '[data-app-action-sidebar-thread-active="true"][data-app-action-sidebar-thread-row]'
    );
    const findNewTaskTarget = () => {
      const candidates = buttons().filter(interactive);
      return candidates.find((node) => normalizedText(node) === "\u65b0\u5efa\u4efb\u52a1" || normalizedText(node) === "New task") ||
        candidates.find((node) => /^\u5728.+\u4e2d\u65b0\u5efa\u4efb\u52a1$/.test(node.getAttribute("aria-label") || "")) ||
        null;
    };
    const findChatHomeTarget = () => {
      const candidates = buttons().filter(interactive);
      const exactValue = (node) => [node.getAttribute("aria-label") || "", normalizedText(node)]
        .map((value) => value.trim());
      return candidates.find((node) => exactValue(node).some((value) =>
        value === "\u65b0\u804a\u5929" || value.toLowerCase() === "new chat")) ||
        candidates.find((node) => exactValue(node).some((value) =>
          value === "\u65b0\u5efa\u4efb\u52a1" || value.toLowerCase() === "new task")) ||
        null;
    };
    const findProductSwitcher = () => buttons().find((node) =>
      /^\u5207\u6362\u6a21\u5f0f|^Switch mode/i.test(node.getAttribute("aria-label") || "") && interactive(node));
    const findComposerModeButton = (mode) => {
      const group = document.querySelector(
        '[role="group"][aria-label="Composer mode"], [role="group"][aria-label="撰写器模式"]'
      );
      const expected = mode.toLowerCase();
      return [...group?.querySelectorAll("button") || []].find((node) => {
        const value = normalizedText(node).toLowerCase();
        return interactive(node) && (
          value === expected ||
          (expected === "chat" && value === "聊天") ||
          (expected === "work" && value === "工作")
        );
      }) || null;
    };
    const findHeaderToggle = (pattern) => buttons().filter((node) =>
      pattern.test(node.getAttribute("aria-label") || "") && interactive(node)).sort((left, right) =>
        right.getBoundingClientRect().x - left.getBoundingClientRect().x)[0] || null;
    const findShellToggle = () => findHeaderToggle(/\u5207\u6362\u5e95\u90e8\u9762\u677f\u663e\u793a|Toggle bottom panel/i);
    const findRightPanelToggle = () => findHeaderToggle(/\u663e\u793a\/?\u9690\u85cf\u4fa7\u8fb9\u680f|Show\/?hide sidebar/i);
    const findScrollBottom = () => buttons().find((node) =>
      /\u6eda\u52a8\u5230\u5e95\u90e8|Scroll to bottom/i.test(node.getAttribute("aria-label") || "") && interactive(node)) || null;
    const currentProduct = (switcher = findProductSwitcher()) => {
      const label = switcher?.getAttribute("aria-label") || "";
      if (/Codex/i.test(label)) return "codex";
      if (/ChatGPT/i.test(label)) return "chatgpt";
      return "unknown";
    };
    const currentComposerMode = () => {
      const selected = document.querySelector(
        ':is([role="group"][aria-label="Composer mode"], [role="group"][aria-label="撰写器模式"]) button[aria-pressed="true"]'
      );
      const value = normalizedText(selected).toLowerCase();
      if (value === "chat" || value === "聊天") return "chat";
      if (value === "work" || value === "工作") return "work";
      return "";
    };
    const hasWaitingControl = () => buttons().some((node) => interactive(node) &&
      /^(\u5141\u8bb8|\u6279\u51c6|\u786e\u8ba4|\u7ee7\u7eed|Allow|Approve|Confirm|Continue)/i.test(
        `${node.getAttribute("aria-label") || ""} ${normalizedText(node)}`.trim()
      ));
    const isBusy = () => buttons().some((node) => interactive(node) &&
      /^(\u505c\u6b62|Stop)$/i.test((node.getAttribute("aria-label") || normalizedText(node)).trim()));
    const rectToScreen = (node, kind) => {
      if (!visible(node)) return null;
      const box = node.getBoundingClientRect();
      return {
        kind,
        left: window.screenX + box.left,
        top: window.screenY + box.top,
        right: window.screenX + box.right,
        bottom: window.screenY + box.bottom,
      };
    };
    const collectAvoidRects = () => {
      const entries = [
        [document.querySelector(COMPOSER_SURFACE_SELECTOR), "composer"],
        [document.querySelector(
          '[role="group"][aria-label="Composer mode"], [role="group"][aria-label="撰写器模式"]'
        ), "mode"],
        [[...document.querySelectorAll("button")].find((node) =>
          /\u4e34\u65f6\u804a\u5929|temporary chat/i.test(node.getAttribute("aria-label") || "")), "temporary-chat"],
        [[...document.querySelectorAll("header")].find(visible), "header"],
        [document.querySelector(".app-shell-left-panel"), "sidebar"],
        [document.querySelector('[data-app-shell-focus-area="bottom-panel"]'), "shell"],
        [document.querySelector('[data-app-shell-focus-area="right-panel"]'), "right-panel"],
        [document.querySelector('[data-pip-obstacle="thread-summary-panel"]'), "right-panel"],
        [[...document.querySelectorAll("diffs-container")].find(visible), "file-preview"],
      ];
      const seen = new Set();
      return entries.map(([node, kind]) => rectToScreen(node, kind)).filter((rect) => {
        if (!rect) return false;
        const signature = `${rect.kind}:${rect.left}:${rect.top}:${rect.right}:${rect.bottom}`;
        if (seen.has(signature)) return false;
        seen.add(signature);
        return true;
      });
    };
    const publish = (force = false) => {
      frame = 0;
      if (destroyed) return;
      const activeTask = findActiveTask();
      const editor = findComposerEditor();
      const newTaskTarget = findNewTaskTarget();
      const productSwitcher = findProductSwitcher() || null;
      const productMode = currentProduct(productSwitcher);
      const shellToggle = findShellToggle();
      const rightPanelToggle = findRightPanelToggle();
      const scrollBottom = findScrollBottom();
      const busy = isBusy();
      const waiting = !busy && hasWaitingControl();
      const powerMode = backgroundModeActive ? "background" : idleModeActive ? "idle" : "active";
      const statusKind = powerMode === "background" ? "background" :
        powerMode === "idle" ? "idle" : performanceModeActive ? "performance" :
          busy ? "working" : waiting ? "waiting" : "ready";
      const payload = {
        type: "pet-overlay-host-state",
        protocol: PROTOCOL_VERSION,
        hostId,
        focused: document.hasFocus(),
        quickWindow,
        lastFocusedAt,
        visible: !document.hidden,
        powerMode,
        performanceMode: performanceModeActive ? "active" : "full",
        statusKind,
        statusText: statusKind === "background" ? "\u540e\u53f0" : statusKind === "idle" ? "\u7a7a\u95f2\u7701\u7535" :
          statusKind === "performance" ? "\u957f\u5bf9\u8bdd\u7701\u7535" : statusKind === "working" ? "\u5de5\u4f5c\u4e2d" :
            statusKind === "waiting" ? "\u7b49\u5f85\u8f93\u5165" : "\u7a7a\u95f2",
        busy,
        waiting,
        currentAction: activeTask ? "current" : "new-task",
        currentLabel: activeTask ? "\u5f53\u524d\u4efb\u52a1" : "\u65b0\u5efa\u4efb\u52a1",
        currentTaskTitle: activeTask?.getAttribute("data-app-action-sidebar-thread-title") || "",
        productMode,
        composerMode: currentComposerMode(),
        viewportRect: {
          left: window.screenX,
          top: window.screenY,
          right: window.screenX + innerWidth,
          bottom: window.screenY + innerHeight,
        },
        capabilities: {
          current: Boolean(activeTask) || Boolean(newTaskTarget),
          newTask: Boolean(newTaskTarget),
          goChat: Boolean(productSwitcher) || (productMode === "chatgpt" && Boolean(editor)),
          focusInput: Boolean(editor),
          quickInput: Boolean(editor),
          shell: Boolean(shellToggle),
          rightPanel: Boolean(rightPanelToggle),
          scrollBottom: Boolean(scrollBottom),
          modeChat: Boolean(productSwitcher),
          modeWork: Boolean(productSwitcher),
          modeCodex: Boolean(productSwitcher),
        },
        toggleState: {
          shell: shellToggle?.getAttribute("aria-pressed") || "false",
          rightPanel: rightPanelToggle?.getAttribute("aria-pressed") || "false",
        },
        avoidRects: collectAvoidRects(),
        updatedAt: Date.now(),
      };
      const signature = JSON.stringify(payload, (key, value) => key === "updatedAt" ? 0 : value);
      if (!force && signature === lastSignature) return;
      lastSignature = signature;
      metrics.statesPublished += 1;
      channel.postMessage(payload);
    };
    const schedule = (force = false) => {
      if (destroyed || frame) return;
      frame = requestAnimationFrame(() => publish(force));
    };
    const focusComposer = async () => {
      const editor = await waitFor(findComposerEditor, 900);
      if (!editor) return { success: false, target: "composer" };
      editor.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      editor.focus?.({ preventScroll: true });
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const success = document.activeElement === editor || editor.contains(document.activeElement);
      metrics.composerFocused = success;
      return { success, target: "composer" };
    };
    const clickOfficial = async (node, target, verify) => {
      if (!interactive(node)) return { success: false, target };
      metrics.officialClicks += 1;
      node.click?.();
      const success = verify ? Boolean(await waitFor(verify, 1500)) : true;
      return { success, target };
    };
    const openNewTaskSurface = async () => {
      return clickOfficial(findNewTaskTarget(), "new-task", () => findComposerEditor() && !findActiveTask());
    };
    const activateTask = async () => {
      let task = findActiveTask();
      if (!visible(task)) {
        const showSidebar = [...document.querySelectorAll("button")].find((node) =>
          /\u663e\u793a.*\u8fb9\u680f|show sidebar/i.test(node.getAttribute("aria-label") || ""));
        showSidebar?.click?.();
        if (showSidebar) {
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          task = findActiveTask();
        }
      }
      if (!task || !visible(task)) return { success: false, target: "active-task" };
      task.click?.();
      task.focus?.({ preventScroll: true });
      metrics.officialClicks += 1;
      const success = document.activeElement === task || task.contains(document.activeElement) ||
        task.getAttribute("aria-current") === "page" || Boolean(findActiveTask());
      metrics.taskActivated = success;
      return { success, target: "active-task" };
    };
    const waitForStableNewTaskSwitcher = async (staleSwitcher) => {
      let stableCandidate = null;
      let stablePolls = 0;
      return waitFor(() => {
        if (findActiveTask() || !findComposerEditor()) {
          stableCandidate = null;
          stablePolls = 0;
          return null;
        }
        const candidate = findProductSwitcher();
        if (!candidate?.isConnected || candidate === staleSwitcher || !interactive(candidate)) {
          stableCandidate = null;
          stablePolls = 0;
          return null;
        }
        if (candidate === stableCandidate) {
          stablePolls += 1;
        } else {
          stableCandidate = candidate;
          stablePolls = 1;
        }
        return stablePolls >= 6 ? candidate : null;
      }, 2200);
    };
    const switchProduct = async (wanted) => {
      if (currentProduct() === wanted.toLowerCase()) return { success: true, target: `product-${wanted.toLowerCase()}` };
      const findItem = () => [...document.querySelectorAll('[role="menuitem"]')].find((node) =>
        interactive(node) && normalizedText(node).startsWith(wanted));
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const switcher = await waitFor(() => {
          const candidate = findProductSwitcher();
          return candidate?.isConnected && interactive(candidate) ? candidate : null;
        }, 800);
        if (!switcher) break;
        let item = findItem();
        if (!item) {
          const box = switcher.getBoundingClientRect();
          const clientX = box.left + box.width / 2;
          const clientY = box.top + box.height / 2;
          switcher.dispatchEvent(new PointerEvent("pointerdown", {
            bubbles: true,
            cancelable: true,
            composed: true,
            pointerType: "mouse",
            pointerId: attempt + 1,
            isPrimary: true,
            button: 0,
            buttons: 1,
            clientX,
            clientY,
            screenX: window.screenX + clientX,
            screenY: window.screenY + clientY,
            view: window,
          }));
          metrics.officialClicks += 1;
          item = await waitFor(findItem, 1000);
        }
        if (!item) {
          if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 120));
          continue;
        }
        item.click?.();
        metrics.officialClicks += 1;
        const success = Boolean(await waitFor(() => currentProduct() === wanted.toLowerCase(), 1600));
        if (success) return { success: true, target: `product-${wanted.toLowerCase()}` };
        if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 120));
      }
      return { success: false, target: `product-${wanted.toLowerCase()}` };
    };
    const openStableChatHomeSurface = async (mode) => {
      if (findComposerEditor() && findComposerModeButton(mode)) {
        return { success: true, target: "chat-home" };
      }
      let stableTarget = null;
      let stablePolls = 0;
      const target = await waitFor(() => {
        if (currentProduct() !== "chatgpt") {
          stableTarget = null;
          stablePolls = 0;
          return null;
        }
        const candidate = findChatHomeTarget();
        if (!candidate?.isConnected || !interactive(candidate)) {
          stableTarget = null;
          stablePolls = 0;
          return null;
        }
        if (candidate === stableTarget) {
          stablePolls += 1;
        } else {
          stableTarget = candidate;
          stablePolls = 1;
        }
        return stablePolls >= 3 ? candidate : null;
      }, 1400);
      if (!target) return { success: false, target: "chat-home-target" };
      target.click?.();
      metrics.officialClicks += 1;
      const ready = Boolean(await waitFor(() => currentProduct() === "chatgpt" && !findActiveTask() &&
        findComposerEditor() && findComposerModeButton(mode), 2600));
      return { success: ready, target: "chat-home" };
    };
    const switchChatMode = async (mode) => {
      const product = await switchProduct("ChatGPT");
      if (!product.success) return product;
      if (!findComposerEditor() || !findComposerModeButton(mode)) {
        const home = await openStableChatHomeSurface(mode);
        if (!home.success) return home;
      }
      const target = await waitFor(() => findComposerModeButton(mode), 1600);
      if (!target) return { success: false, target: `composer-mode-${mode.toLowerCase()}` };
      if (target.getAttribute("aria-pressed") !== "true") {
        target.click?.();
        metrics.officialClicks += 1;
      }
      const success = Boolean(await waitFor(() => currentComposerMode() === mode.toLowerCase(), 1200));
      return { success, target: `composer-mode-${mode.toLowerCase()}` };
    };
    const runAction = async (action, data = {}) => {
      if (action === "current") {
        return findActiveTask() ? activateTask() : openNewTaskSurface();
      }
      if (action === "new-task") {
        return openNewTaskSurface();
      }
      if (action === "focus-input") return focusComposer();
      if (action === "quick-input") return fillComposerDraft(data.prompt);
      if (action === "go-chat") {
        // Task routes expose the product switcher but not the composer mode group.
        // Use Codex's own New task control first so the subsequent Chat switch and
        // focus happen on the real composer surface instead of failing in-place.
        if (findActiveTask() || !findComposerEditor()) {
          const staleSwitcher = findProductSwitcher();
          const opened = await openNewTaskSurface();
          if (!opened.success) return { success: false, target: "new-task-for-chat" };
          if (!(await waitForStableNewTaskSwitcher(staleSwitcher)) && !findProductSwitcher()) {
            return { success: false, target: "new-task-product-switcher" };
          }
        }
        const switched = await switchChatMode("Chat");
        if (!switched.success) return switched;
        return focusComposer();
      }
      if (action === "mode-chat") return switchChatMode("Chat");
      if (action === "mode-work") return switchChatMode("Work");
      if (action === "mode-codex") return switchProduct("Codex");
      if (action === "shell") {
        const target = findShellToggle();
        const before = target?.getAttribute("aria-pressed");
        return clickOfficial(target, "shell-toggle", () => {
          const next = findShellToggle();
          return next && next.getAttribute("aria-pressed") !== before;
        });
      }
      if (action === "right-panel") {
        const target = findRightPanelToggle();
        const before = target?.getAttribute("aria-pressed");
        return clickOfficial(target, "right-panel-toggle", () => {
          const next = findRightPanelToggle();
          return next && next.getAttribute("aria-pressed") !== before;
        });
      }
      if (action === "scroll-bottom") {
        const target = findScrollBottom();
        return clickOfficial(target, "scroll-bottom", () => !findScrollBottom());
      }
      return { success: false, target: "unknown" };
    };
    const onMessage = async (event) => {
      const data = event.data;
      if (!data || Number(data.protocol || 0) !== PROTOCOL_VERSION ||
          Math.abs(Date.now() - Number(data.sentAt || 0)) > 5000) return;
      if (data.type === "pet-overlay-host-query") {
        if (frame) cancelAnimationFrame(frame);
        publish(true);
        return;
      }
      if (data.type !== "pet-overlay-action" || !ACTIONS.has(data.action) || data.hostId !== hostId) return;
      metrics.handled += 1;
      metrics.lastAction = data.action;
      window.focus?.();
      let result = { success: false, target: "unavailable" };
      try {
        result = await runAction(data.action, data);
      } catch {
        result = { success: false, target: "exception" };
      }
      metrics.actionResults[data.action] = { ...result, at: Date.now() };
      metrics.receipts += 1;
      channel.postMessage({
        type: "pet-overlay-action-result",
        protocol: PROTOCOL_VERSION,
        requestId: data.requestId || "",
        hostId,
        action: data.action,
        success: Boolean(result.success),
        target: result.target,
        productMode: currentProduct(),
        composerMode: currentComposerMode(),
        sentAt: Date.now(),
      });
      schedule(true);
    };
    const onLayoutChange = () => schedule();
    const onFocus = () => {
      lastFocusedAt = Date.now();
      schedule(true);
    };
    channel.addEventListener("message", onMessage);
    window.addEventListener("resize", onLayoutChange, { passive: true });
    window.addEventListener("focus", onFocus, { passive: true });
    window.addEventListener("blur", onLayoutChange, { passive: true });
    document.addEventListener("visibilitychange", onLayoutChange, { passive: true });
    // Capture nested scrollers once inertia settles. Publishing reads layout.
    document.addEventListener("scrollend", onLayoutChange, { capture: true, passive: true });
    // The main theme observer intentionally disconnects in background mode.
    // Keep only this low-frequency invisible-bridge heartbeat so the overlay
    // retains authoritative power/performance and safe-rectangle state.
    const heartbeat = setInterval(() => schedule(true), 10000);
    schedule(true);
    return {
      hostId,
      metrics,
      update: schedule,
      destroy() {
        destroyed = true;
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        channel.removeEventListener("message", onMessage);
        window.removeEventListener("resize", onLayoutChange);
        window.removeEventListener("focus", onFocus);
        window.removeEventListener("blur", onLayoutChange);
        document.removeEventListener("visibilitychange", onLayoutChange);
        document.removeEventListener("scrollend", onLayoutChange, { capture: true });
        clearInterval(heartbeat);
        channel.close();
      },
    };
  };

  const cssString = (value) => JSON.stringify(String(value ?? ""));
  const setClass = (node, name, active) => {
    if (!node || node.classList.contains(name) === Boolean(active)) return;
    node.classList.toggle(name, Boolean(active));
  };
  const setAttribute = (node, name, value) => {
    if (!node || node.getAttribute(name) === String(value)) return;
    node.setAttribute(name, String(value));
  };
  const removeAttribute = (node, name) => {
    if (node?.hasAttribute?.(name)) node.removeAttribute(name);
  };
  const setStyle = (node, name, value) => {
    const next = String(value);
    if (!node || node.style.getPropertyValue(name) === next) return;
    node.style.setProperty(name, next);
  };
  const setText = (node, value) => {
    const next = String(value ?? "");
    if (node && node.textContent !== next) node.textContent = next;
  };
  const restoreTextOverride = (node) => {
    if (!node?.hasAttribute?.("data-dream-original-text")) return;
    setText(node, node.getAttribute("data-dream-original-text") || "");
    removeAttribute(node, "data-dream-original-text");
    removeAttribute(node, "data-dream-copy-role");
  };

  const diffInk = THEME.id === "firefly-maid-garden" ? "#31545a" : "var(--elysia-note, #5a3b65)";
  const diffAccent = THEME.id === "firefly-maid-garden" ? "#3f938e" : "var(--elysia-rose, #b13f7b)";
  const DIFF_CONTRAST_CSS = `
    :host {
      color: ${diffInk} !important;
      --diffs-dark: ${diffInk} !important;
      --diffs-light: ${diffInk} !important;
      --diffs-fg: ${diffInk} !important;
      --color-token-editor-foreground: ${diffInk} !important;
      --vscode-editor-foreground: ${diffInk} !important;
    }
    :where(pre, code) {
      color: ${diffInk} !important;
      text-shadow: none !important;
    }
    :is(
      [style*="color:#FCFCFC" i],
      [style*="color: #FCFCFC" i]
    ) {
      color: ${diffAccent} !important;
      text-shadow: none !important;
    }
  `;

  const removeDiffShadowStyles = () => {
    for (const host of document.querySelectorAll("diffs-container")) {
      host.shadowRoot?.querySelectorAll(`style[${DIFF_CONTRAST_STYLE_ATTR}]`)
        .forEach((node) => node.remove());
    }
  };

  const ensureDiffShadowStyles = () => {
    if (!IS_CURATED_LIGHT_THEME) {
      removeDiffShadowStyles();
      return;
    }
    for (const host of document.querySelectorAll(
      '[data-app-shell-focus-area="right-panel"] diffs-container'
    )) {
      const shadow = host.shadowRoot;
      if (!shadow) continue;
      let style = shadow.querySelector(`style[${DIFF_CONTRAST_STYLE_ATTR}]`);
      if (!style) {
        style = document.createElement("style");
        style.setAttribute(DIFF_CONTRAST_STYLE_ATTR, "true");
        style.setAttribute("data-dream-owned", "true");
        shadow.appendChild(style);
      }
      if (style.textContent !== DIFF_CONTRAST_CSS) style.textContent = DIFF_CONTRAST_CSS;
    }
  };

  const ensureFullAccessBanner = () => {
    const normalizedText = (node) => (node?.innerText || node?.textContent || "")
      .replace(/\s+/g, " ").trim();
    const hideButton = [...document.querySelectorAll("button")].find((button) =>
      /^(Hide from this session|Hide for this session|本次会话隐藏|在此会话中隐藏|对此会话隐藏)$/.test(
        normalizedText(button)
      ));
    let banner = null;
    if (hideButton) {
      for (let node = hideButton.parentElement, depth = 0; node && depth < 8; node = node.parentElement, depth += 1) {
        const text = normalizedText(node);
        const box = node.getBoundingClientRect();
        const hasTitle = /Full access is on|完全访问(?:已|为)?开启|已开启完全访问/i.test(text);
        const hasRiskCopy = /prompt injection|data loss|without your permission|提示词注入|数据丢失|无需你的许可/i.test(text);
        if (hasTitle && hasRiskCopy && box.width >= 280 && box.height >= 56 && box.height <= 240) {
          banner = node;
          break;
        }
      }
    }
    for (const node of document.querySelectorAll(`[${FULL_ACCESS_BANNER_ATTR}]`)) {
      if (node !== banner) node.removeAttribute(FULL_ACCESS_BANNER_ATTR);
    }
    if (banner) banner.setAttribute(FULL_ACCESS_BANNER_ATTR, "true");
    return banner;
  };

  const detectProductMode = () => {
    const switchers = [...document.querySelectorAll(
      'button[aria-label^="切换模式"], button[aria-label^="Switch mode"]'
    )];
    for (const switcher of switchers) {
      if (!switcher.checkVisibility() || !switcher.offsetWidth) continue;
      const label = switcher.getAttribute("aria-label") || "";
      if (/(?:当前模式[:：]\s*|current mode:\s*)Codex\b/i.test(label)) {
        lastKnownProductMode = "codex";
        return lastKnownProductMode;
      }
      if (/(?:当前模式[:：]\s*|current mode:\s*)ChatGPT\b/i.test(label)) {
        lastKnownProductMode = "chatgpt";
        return lastKnownProductMode;
      }
    }
    // Collapsing the official left sidebar can temporarily unmount the product
    // switcher. Preserve the last mode that was explicitly read from that
    // switcher; product switching itself is unavailable while it is unmounted.
    if (lastKnownProductMode) return lastKnownProductMode;
    return "unknown";
  };

  const detectWorkView = (suggestions) => {
    if (!suggestions) return "";
    const labels = [...suggestions.querySelectorAll("button")]
      .filter((button) => !button.hasAttribute("data-dream-work-back-card"))
      .map((button) => button.textContent?.trim() || "");
    if (labels.some((label) => label === "创建文件或搭建网站")) return "root";
    if (labels.some((label) => label === "创建新文档" || label === "创建新网站")) return "create";
    if (labels.some((label) => label.includes("正在探索的主题") || label.includes("比较选项"))) return "research";
    if (labels.some((label) => label.includes("自动生成定期报告") || label.includes("自动监控重要变更"))) return "automation";
    return "custom";
  };

  const clearWorkComposer = (home) => {
    const editor = home?.querySelector('[data-codex-composer="true"][contenteditable="true"], .ProseMirror[contenteditable="true"]');
    if (!editor) return false;
    editor.focus({ preventScroll: true });
    const selection = document.getSelection();
    const range = document.createRange();
    range.selectNodeContents(editor);
    selection?.removeAllRanges();
    selection?.addRange(range);
    return document.execCommand("delete", false, null);
  };

  const ensureWorkBackCard = (home, suggestions, workView) => {
    const childViews = new Set(["create", "research", "automation"]);
    const shouldShow = Boolean(home && suggestions && childViews.has(workView) && IS_CURATED_LIGHT_THEME);
    const list = suggestions?.querySelector(":scope > div > div") || null;
    for (const wrapper of document.querySelectorAll('[data-dream-work-back-wrapper="true"]')) {
      if (!shouldShow || wrapper.parentElement !== list) wrapper.remove();
    }
    if (!shouldShow || !list || list.querySelector('[data-dream-work-back-card="true"]')) return;

    const wrapper = document.createElement("div");
    wrapper.setAttribute("data-dream-work-back-wrapper", "true");
    wrapper.setAttribute("data-dream-owned", "true");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "group/home-suggestion-list-item dream-work-back-card cursor-interaction";
    button.setAttribute("data-dream-work-back-card", "true");
    button.setAttribute("aria-label", "返回上一级");
    button.innerHTML = '<span aria-hidden="true">↶</span><span>返回上一级</span>';
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      clearWorkComposer(home);
    });
    wrapper.appendChild(button);
    list.appendChild(wrapper);
  };

  const dismissChatProjectConflict = (home, homeMode) => {
    if (!home || homeMode !== "chat" || !IS_CURATED_LIGHT_THEME) return false;
    const isConflictCopy = (value) => [
      "Local projects don't support Chat",
      "本地项目不支持聊天",
    ].includes(String(value || "").trim());
    const menu = [...home.querySelectorAll(
      '[data-composer-overlay-floating-ui="true"] .composer-home-top-menu'
    )].find((candidate) => [...candidate.querySelectorAll("div")].some((node) =>
      node.childElementCount === 0 && isConflictCopy(node.textContent)));
    if (!menu) return false;

    const now = performance.now();
    if (now - lastChatProjectConflictDismissedAt < 500) return false;
    lastChatProjectConflictDismissedAt = now;
    chatProjectConflictDismissals += 1;

    // Switching from Work to Chat already clears the incompatible local project.
    // The official overlay can remain open even though Chat is ready, so close only
    // that exact prompt with the same Escape path a user would take. Do not click a
    // project option or mutate official project data.
    const target = document.activeElement && home.contains(document.activeElement)
      ? document.activeElement
      : menu;
    const init = {
      key: "Escape",
      code: "Escape",
      keyCode: 27,
      which: 27,
      bubbles: true,
      cancelable: true,
      composed: true,
    };
    target.dispatchEvent(new KeyboardEvent("keydown", init));
    target.dispatchEvent(new KeyboardEvent("keyup", init));
    return true;
  };

  const parseRgb = (value) => {
    if (!value || value === "transparent") return null;
    const m = String(value).match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i);
    if (!m) return null;
    return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]) };
  };

  const luminance = ({ r, g, b }) => {
    const lin = [r, g, b].map((c) => {
      const x = c / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  };

  /** Detect Codex app light/dark shell for CSS branching. */
  const detectShellMode = () => {
    const root = document.documentElement;
    const body = document.body;
    const cls = `${root.className || ""} ${body?.className || ""}`.toLowerCase();

    if (/\b(dark|theme-dark|appearance-dark)\b/.test(cls)) return "dark";
    if (/\b(light|theme-light|appearance-light)\b/.test(cls)) return "light";

    const dataTheme = (
      root.getAttribute("data-theme") ||
      root.getAttribute("data-appearance") ||
      root.getAttribute("data-color-mode") ||
      body?.getAttribute("data-theme") ||
      body?.getAttribute("data-appearance") ||
      ""
    ).toLowerCase();
    if (dataTheme.includes("dark")) return "dark";
    if (dataTheme.includes("light")) return "light";

    // Radios in profile menu (if present in DOM)
    const checked = document.querySelector('input[name="appearance-theme"]:checked');
    if (checked) {
      const label = (checked.getAttribute("aria-label") || checked.value || "").toLowerCase();
      if (label.includes("暗") || label.includes("dark")) return "dark";
      if (label.includes("浅") || label.includes("light")) return "light";
      if (label.includes("系统") || label.includes("system")) {
        return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      }
    }

    try {
      const cs = getComputedStyle(root).colorScheme || "";
      if (cs.includes("dark") && !cs.includes("light")) return "dark";
      if (cs.includes("light") && !cs.includes("dark")) return "light";
    } catch {}

    // Background luminance of main surfaces
    const samples = [
      body,
      document.querySelector(MAIN_SURFACE_SELECTOR),
      document.querySelector("aside.app-shell-left-panel"),
    ].filter(Boolean);
    let votesLight = 0;
    let votesDark = 0;
    for (const el of samples) {
      try {
        const rgb = parseRgb(getComputedStyle(el).backgroundColor);
        if (!rgb) continue;
        const L = luminance(rgb);
        if (L >= 0.55) votesLight += 1;
        else if (L <= 0.25) votesDark += 1;
      } catch {}
    }
    if (votesLight > votesDark) return "light";
    if (votesDark > votesLight) return "dark";

    try {
      if (window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
    } catch {}
    return "light";
  };

  const applyTheme = (root, shell) => {
    const colors = THEME.colors || {};
    const accent = colors.accent || (shell === "light" ? "#e25563" : "#7cff46");
    const accentAlt = colors.accentAlt || accent;
    const secondary = colors.secondary || (shell === "light" ? "#f3a8af" : "#36d7e8");
    const highlight = colors.highlight || (shell === "light" ? "#c93d4c" : "#642a8c");

    let variables;
    if (shell === "light") {
      // Each curated theme owns the full light palette. Keeping these generic
      // tokens theme-specific prevents old pink/purple or teal/gold surfaces
      // from leaking across a hot switch.
      variables = {
        "--ds-bg": colors.background || "#f6f7ff",
        "--ds-panel": colors.panel || "#fffaff",
        "--ds-panel-2": colors.panelAlt || "#eefbff",
        "--ds-green": accent,
        "--ds-lime": accentAlt,
        "--ds-cyan": secondary,
        "--ds-purple": highlight,
        "--ds-text": colors.text || "#24334a",
        "--ds-muted": colors.muted || "#76839a",
        "--ds-line": colors.line || "rgba(196, 120, 128, .22)",
      };
    } else {
      variables = {
        "--ds-bg": colors.background || "#071116",
        "--ds-panel": colors.panel || "#0b1a20",
        "--ds-panel-2": colors.panelAlt || "#10272c",
        "--ds-green": accent,
        "--ds-lime": accentAlt,
        "--ds-cyan": secondary,
        "--ds-purple": highlight,
        "--ds-text": colors.text || "#e9fff1",
        "--ds-muted": colors.muted || "#9ebdb3",
        "--ds-line": colors.line || "rgba(124, 255, 70, .28)",
      };
    }
    Object.assign(variables, {
      // Legacy variable names remain for compatibility with the established
      // component rules, but their values now come from the selected theme.
      "--elysia-ink": colors.text || variables["--ds-text"],
      "--elysia-muted": colors.muted || variables["--ds-muted"],
      "--elysia-pink": accent,
      "--elysia-cyan": secondary,
      "--elysia-violet": highlight,
      "--elysia-line": colors.line || variables["--ds-line"],
    });

    for (const [name, value] of Object.entries(variables)) {
      if (typeof value === "string" && value) setStyle(root, name, value);
    }
    setStyle(root, "--dream-skin-name", cssString(THEME.name || "Codex Dream Skin"));
    setStyle(root, "--dream-skin-tagline", cssString(THEME.tagline || "Make something wonderful."));
    setStyle(root, "--dream-skin-project-prefix", cssString(THEME.projectPrefix || "选择项目 · "));
    setStyle(root, "--dream-skin-project-label", cssString(THEME.projectLabel || "◉  选择项目"));
  };

  const updatePerformanceMode = (root, shellMain, thread) => {
    if (!thread) {
      performanceModeActive = false;
      performanceMetrics = null;
      performanceThread = null;
      performanceCheckedAt = 0;
      setClass(root, "dream-skin-performance-mode", false);
      removeAttribute(root, "data-dream-performance");
      return;
    }

    const now = performance.now();
    if (thread === performanceThread && now - performanceCheckedAt < 1250) return;
    performanceThread = thread;
    performanceCheckedAt = now;

    const scrollHeight = Math.round(thread.scrollHeight || 0);
    const nodeCount = thread.querySelectorAll("*").length;
    const imageCount = shellMain.querySelectorAll("img").length;
    const dataImageCount = [...shellMain.querySelectorAll("img")]
      .filter((image) => image.currentSrc?.startsWith("data:") || image.src?.startsWith("data:")).length;

    const enter = scrollHeight >= 16000 || imageCount >= 14 ||
      (scrollHeight >= 10000 && (nodeCount >= 1900 || imageCount >= 8));
    const remain = enter || scrollHeight >= 12000 || imageCount >= 10 ||
      (scrollHeight >= 8500 && nodeCount >= 1600);
    performanceModeActive = performanceModeActive ? remain : enter;
    performanceMetrics = { scrollHeight, nodeCount, imageCount, dataImageCount };
    setClass(root, "dream-skin-performance-mode", performanceModeActive);
    setAttribute(root, "data-dream-performance", performanceModeActive ? "active" : "full");
  };

  const findShellMain = () =>
    [...document.querySelectorAll(MAIN_SURFACE_SELECTOR)]
      .find(node => node.checkVisibility() && node.getBoundingClientRect().width > 0)
      || document.querySelector("main");

  const createCursorController = () => {
    if (!elysiaCursorUrl || THEME.id !== "elysia-origin") return null;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let layer = null;
    let frame = null;
    let stateTimer = null;
    let typingTimer = null;
    let idleTimer = null;
    let dragTimer = null;
    let typingDeadline = 0;
    let idleDeadline = 0;
    let latestX = 0;
    let latestY = 0;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastTarget = null;
    let hoverState = "idle";
    let forcedState = null;
    let typingActive = false;
    let selectionActive = false;
    let pointerDown = false;
    let dragging = false;
    let sleeping = false;
    let cursorVisible = false;
    let appliedState = "";
    const metrics = { pointerEvents: 0, coalescedEvents: 0, frames: 0, stateChanges: 0 };

    const ensureCursor = () => {
      const root = document.documentElement;
      if (!finePointer.matches || !document.body || !root) {
        root?.removeAttribute("data-dream-cursor");
        layer?.classList.remove("is-visible");
        return null;
      }
      if (!layer?.isConnected) {
        layer = document.getElementById(CURSOR_ID);
        if (!layer) {
          layer = document.createElement("div");
          layer.id = CURSOR_ID;
          layer.setAttribute("aria-hidden", "true");
          layer.innerHTML = '<span class="elysia-cursor-mascot"></span>';
          document.body.appendChild(layer);
        }
      }
      if (root.dataset.dreamCursor !== "active") root.dataset.dreamCursor = "active";
      const artValue = `url("${elysiaCursorUrl}")`;
      if (root.style.getPropertyValue("--elysia-cursor-art") !== artValue) {
        root.style.setProperty("--elysia-cursor-art", artValue);
      }
      return layer;
    };

    const applyState = () => {
      if (!layer) return;
      const nextState = forcedState || (dragging ? "drag"
        : (selectionActive || typingActive || hoverState === "text") ? "think"
        : hoverState === "action" ? "hover"
        : sleeping ? "sleep" : "idle");
      if (nextState === appliedState) return;
      appliedState = nextState;
      layer.dataset.cursorState = nextState;
      metrics.stateChanges += 1;
    };

    const stopIdleCheck = () => {
      clearTimeout(idleTimer);
      idleTimer = null;
    };

    const checkIdle = () => {
      idleTimer = null;
      const remaining = idleDeadline - performance.now();
      if (remaining > 0) {
        idleTimer = setTimeout(checkIdle, Math.max(250, remaining));
        return;
      }
      if (!pointerDown && !forcedState && !selectionActive && hoverState === "idle") {
        sleeping = true;
        applyState();
      }
    };

    const markActivity = () => {
      idleDeadline = performance.now() + 3600;
      if (sleeping) {
        sleeping = false;
        applyState();
      }
      if (!idleTimer) idleTimer = setTimeout(checkIdle, 3600);
    };

    const showTemporaryState = (state, duration) => {
      forcedState = state;
      applyState();
      clearTimeout(stateTimer);
      stateTimer = setTimeout(() => {
        stateTimer = null;
        forcedState = null;
        applyState();
        markActivity();
      }, duration);
    };

    const clearTemporaryState = () => {
      if (!forcedState && !stateTimer) return;
      forcedState = null;
      clearTimeout(stateTimer);
      stateTimer = null;
    };

    const setPointerState = (target) => {
      if (!layer || target === lastTarget) return;
      lastTarget = target;
      const textTarget = target?.closest?.(
        'textarea, input:not([type]), input[type="text"], input[type="search"], input[type="email"], [contenteditable="true"], .ProseMirror'
      );
      const actionTarget = target?.closest?.(
        'button, a, summary, label, select, [role="button"], [role="link"], [role="menuitem"], [role="option"], [role="tab"], input[type="checkbox"], input[type="radio"]'
      );
      hoverState = textTarget ? "text" : actionTarget ? "action" : "idle";
      applyState();
    };

    const draw = () => {
      frame = null;
      if (!layer) return;
      // The small crystal petal in each sprite cell is the pointer hotspot.
      layer.style.transform = `translate3d(${latestX - 5}px, ${latestY - 5}px, 0)`;
      // The compact title bar has densely packed native controls. Keep the same
      // hotspot there, but shrink only the mascot so it cannot cover labels or icons.
      layer.classList.toggle("is-chrome-compact", latestY <= 88);
      metrics.frames += 1;
    };

    const onPointerMove = (event) => {
      if (event.pointerType && event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      const cursor = ensureCursor();
      if (!cursor) return;
      const coalesced = event.getCoalescedEvents?.() || [];
      const sample = coalesced[coalesced.length - 1] || event;
      latestX = sample.clientX;
      latestY = sample.clientY;
      metrics.pointerEvents += 1;
      metrics.coalescedEvents += Math.max(1, coalesced.length);
      if (pointerDown && Math.hypot(latestX - pointerDownX, latestY - pointerDownY) >= 6) {
        if (!dragging) {
          dragging = true;
          applyState();
        }
        clearTimeout(dragTimer);
      }
      setPointerState(event.target);
      markActivity();
      if (!cursorVisible) {
        cursorVisible = true;
        cursor.classList.add("is-visible");
      }
      if (!frame) frame = requestAnimationFrame(draw);
    };

    const onPointerDown = (event) => {
      const cursor = ensureCursor();
      if (!cursor) return;
      clearTemporaryState();
      pointerDown = true;
      dragging = false;
      pointerDownX = event.clientX;
      pointerDownY = event.clientY;
      cursor.classList.add("is-pressed");
      markActivity();
      clearTimeout(dragTimer);
      dragTimer = setTimeout(() => {
        if (pointerDown) {
          dragging = true;
          applyState();
        }
      }, 220);
    };

    const onPointerUp = () => {
      const wasDragging = dragging;
      pointerDown = false;
      dragging = false;
      clearTimeout(dragTimer);
      layer?.classList.remove("is-pressed");
      if (!wasDragging && layer) showTemporaryState("wink", 560);
      else {
        applyState();
        markActivity();
      }
    };
    const onPointerCancel = () => {
      clearTemporaryState();
      pointerDown = false;
      dragging = false;
      clearTimeout(dragTimer);
      layer?.classList.remove("is-pressed");
      applyState();
      markActivity();
    };
    const hideCursor = () => {
      pointerDown = false;
      dragging = false;
      cursorVisible = false;
      stopIdleCheck();
      clearTimeout(dragTimer);
      if (frame) cancelAnimationFrame(frame);
      frame = null;
      layer?.classList.remove("is-visible", "is-pressed", "is-chrome-compact");
    };
    const onPointerOut = (event) => {
      if (!event.relatedTarget) hideCursor();
    };
    const onBlur = hideCursor;
    const checkTyping = () => {
      typingTimer = null;
      const remaining = typingDeadline - performance.now();
      if (remaining > 0) {
        typingTimer = setTimeout(checkTyping, Math.max(100, remaining));
        return;
      }
      typingActive = false;
      applyState();
    };
    const onKeyDown = (event) => {
      if (!layer || event.metaKey || event.ctrlKey || event.altKey) return;
      const active = document.activeElement;
      if (!active?.matches?.('textarea, input, [contenteditable="true"], .ProseMirror')) return;
      typingDeadline = performance.now() + 520;
      if (!typingActive) {
        typingActive = true;
        applyState();
      }
      if (!typingTimer) typingTimer = setTimeout(checkTyping, 520);
    };
    const onSelectionChange = () => {
      const selection = document.getSelection();
      const nextSelectionActive = Boolean(selection && !selection.isCollapsed && String(selection).trim());
      if (nextSelectionActive === selectionActive) return;
      selectionActive = nextSelectionActive;
      applyState();
    };
    const onVisibilityChange = () => {
      if (document.hidden) hideCursor();
    };
    const onPointerCapabilityChange = () => {
      if (finePointer.matches) ensureCursor();
      else {
        hideCursor();
        document.documentElement?.removeAttribute("data-dream-cursor");
      }
    };

    document.addEventListener("pointermove", onPointerMove, { capture: true, passive: true });
    document.addEventListener("pointerdown", onPointerDown, { capture: true, passive: true });
    document.addEventListener("pointerup", onPointerUp, { capture: true, passive: true });
    document.addEventListener("pointercancel", onPointerCancel, { capture: true, passive: true });
    document.addEventListener("pointerout", onPointerOut, { capture: true, passive: true });
    document.addEventListener("keydown", onKeyDown, { capture: true });
    document.addEventListener("selectionchange", onSelectionChange, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange, { passive: true });
    window.addEventListener("blur", onBlur, { passive: true });
    finePointer.addEventListener("change", onPointerCapabilityChange);

    return {
      ensure: ensureCursor,
      get metrics() { return { ...metrics, visible: cursorVisible, state: appliedState }; },
      destroy() {
        document.removeEventListener("pointermove", onPointerMove, { capture: true });
        document.removeEventListener("pointerdown", onPointerDown, { capture: true });
        document.removeEventListener("pointerup", onPointerUp, { capture: true });
        document.removeEventListener("pointercancel", onPointerCancel, { capture: true });
        document.removeEventListener("pointerout", onPointerOut, { capture: true });
        document.removeEventListener("keydown", onKeyDown, { capture: true });
        document.removeEventListener("selectionchange", onSelectionChange);
        document.removeEventListener("visibilitychange", onVisibilityChange);
        window.removeEventListener("blur", onBlur);
        finePointer.removeEventListener("change", onPointerCapabilityChange);
        if (frame) cancelAnimationFrame(frame);
        clearTimeout(stateTimer);
        clearTimeout(typingTimer);
        stopIdleCheck();
        clearTimeout(dragTimer);
        document.getElementById(CURSOR_ID)?.remove();
        document.documentElement?.removeAttribute("data-dream-cursor");
        document.documentElement?.style.removeProperty("--elysia-cursor-art");
      },
    };
  };

  cursorController = createCursorController();
  petOverlayActionBridge = createPetOverlayActionBridge();

  const split = cssText.indexOf("/* Elysia compact surface */");
  const compactCss = split < 0 ? null : cssText.slice(split);
  const legacyCss = split < 0 ? cssText : cssText.slice(0, split);
  let styledSurface = null;
  let auxiliarySurface = null;
  let activeSheet = null;
  // A stylesheet belongs to this injection, not just to its version number.
  let appliedCss = null;

  const capabilityCards = [
    ["探索并理解代码", "帮我梳理这个项目的入口、主要模块和一次典型调用的路径。"],
    ["构建新功能、应用或工具", "我想给这个项目加一个功能，先和我一起明确需求与验收标准。"],
    ["审查代码并提出修改建议", "请审查当前改动，按影响列出可能的问题和对应的代码位置。"],
    ["修复问题和失败", "帮我定位一个问题。先和我确认复现步骤、实际结果和预期行为。"],
  ];
  const workGroups = {
    create: { label: "创建文件或搭建网站", prompts: ["创建新文档", "制作演示文稿", "制作电子表格", "创建新网站"] },
    research: { label: "调研并规划后续步骤", prompts: ["调研我正在探索的主题", "比较选项", "梳理相关资料", "规划下一步行动"] },
    automation: { label: "自动处理日常重复性工作", prompts: ["自动生成定期报告", "自动监控重要变更", "整理重复任务", "设计定时提醒"] },
  };
  let cardTray = null;
  const updateCapabilityCards = (homeMode, nativeSuggestions, main) => {
    const coding = homeMode === "codex";
    const shortcuts = desk && coding && nativeSuggestions &&
      main?.querySelector('[class^="ComposerPosition-"]');
    const slot = coding ? (shortcuts || nativeSuggestions) : homeMode === "work" ? main?.querySelector("[data-home-feed-composer]") : null;
    const nativeCards = nativeSuggestions?.querySelector("button:not([data-dream-work-back-card])");
    if (cardTray && (nativeCards || !slot || cardTray.previousElementSibling !== slot ||
        cardTray.dataset.mode !== homeMode)) {
      cardTray.remove();
      cardTray = null;
    }
    if (!slot || nativeCards || cardTray) return;
    const tray = document.createElement("div");
    tray.setAttribute("data-dream-owned", "true");
    tray.setAttribute("data-elysia-capabilities", "");
    tray.dataset.mode = homeMode;
    tray.setAttribute("role", "group");
    tray.setAttribute("aria-label", coding ? "Codex 任务建议" : "工作建议");
    const render = (deck) => {
      tray.dataset.deck = deck;
      tray.replaceChildren();
      const add = (label, action, title = label) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.title = title;
        button.addEventListener("click", action);
        tray.append(button);
        return button;
      };
      if (deck === "root") {
        for (const [key, group] of Object.entries(workGroups)) add(group.label, () => render(key));
      } else {
        const cards = coding ? capabilityCards : workGroups[deck].prompts.map(label => [label, label]);
        for (const [i, [label, prompt]] of cards.entries()) {
          const shortcut = shortcuts ? ["读代码","做功能","审改动","修问题"][i] : label;
          add(shortcut, () => {
            const editor = [...main.querySelectorAll(COMPOSER_EDITOR_SELECTOR)].find(e => e.offsetWidth);
            if (!editor) return;
            if (!readComposerDraft(editor).trim()) insertComposerDraft(editor, prompt);
            else editor.focus({ preventScroll: true });
          }, prompt);
        }
        if (!coding) add("返回上一级", () => render("root")).dataset.elysiaBack = "";
      }
    };
    render(coding ? "codex" : "root");
    slot.after(tray);
    cardTray = tray;
  };

  // Bind decorations to host outcomes; the host keeps all original actions.
  const createElysiaDetails = () => {
    const rowSelector = "[data-app-action-sidebar-thread-row][data-app-action-sidebar-thread-id]";
    const effects = THEME.effects || {};
    const enabled = effects.easterEggs !== false;
    const events = new AbortController();
    const pulses = new Map();
    let stopCopy, stopPin, stopSeek;
    let menuRow = null;
    let greeting = null;
    let greetingTitle = null;
    let greetingIndex = 0;
    let bookmarkGroup = null;
    let bookmarkMenu, bookmarkStatus, returnButton, clearButton;
    let activeScroller = null;
    let activeStorageKey = null;
    const clearPreferences = () => {
      for (const key of ["data-elysia-eggs", "data-elysia-solid", "data-elysia-still"]) {
        removeAttribute(document.documentElement, key);
      }
      document.documentElement.style.removeProperty("--elysia-reading-paper");
    };
    const setPreferences = (compact) => {
      if (!compact) { clearPreferences(); return; }
      const root = document.documentElement;
      root.toggleAttribute("data-elysia-eggs", enabled);
      root.toggleAttribute("data-elysia-solid", effects.reduceTransparency === true);
      root.toggleAttribute("data-elysia-still", (desk ? root.dataset.elyStill === "1" : effects.reduceMotion === true));
      setStyle(root, "--elysia-reading-paper", Math.min(1, Math.max(0, effects.readingPaper ?? .5)));
    };
    const active = () => document.documentElement.hasAttribute("data-elysia-eggs") &&
      !document.hidden && document.hasFocus() && !backgroundModeActive && !idleModeActive;
    const pulse = (node, attribute, duration) => {
      if (!active() || !node?.isConnected || performanceModeActive) return;
      const blockingSurface = '[data-codex-approval-surface], [data-request-input-activity-root], [role="alertdialog"], [data-testid="stop-button"]';
      if ([...document.querySelectorAll(blockingSurface)].some(el => el.checkVisibility())) return;
      const previous = pulses.get(attribute);
      if (previous) { clearTimeout(previous.timer); previous.node.removeAttribute(attribute); }
      node.setAttribute(attribute, "");
      const timer = setTimeout(() => {
        node.removeAttribute(attribute);
        pulses.delete(attribute);
      }, duration);
      pulses.set(attribute, { node, timer });
    };
    const observeOutcome = (target, options, check, timeoutMs = 2500, expired) => {
      const stop = () => { observer.disconnect(); clearTimeout(timer); };
      const observer = new MutationObserver(() => { if (check()) stop(); });
      const timer = setTimeout(() => { stop(); expired?.(); }, timeoutMs);
      observer.observe(target, options);
      return stop;
    };
    const owned = (tag) => {
      const node = document.createElement(tag);
      node.dataset.dreamOwned = "true";
      return node;
    };
    const threadIdentity = (row) => row ? JSON.stringify([
      row.dataset.appActionSidebarThreadHostId || "", row.dataset.appActionSidebarThreadId
    ]) : null;
    // Capture the origin of a portal menu. There is no row ancestor once the
    // host has moved its menu into the document overlay.
    document.addEventListener("contextmenu", event => {
      menuRow = event.target.closest?.(rowSelector) || null;
    }, { signal: events.signal, capture: true });
    document.addEventListener("click", event => {
      if (!active() || performanceModeActive) return;
      const control = event.target.closest?.("button,[role=menuitem],[role=button]");
      if (!control) return;
      const code = control.closest('[data-code-block-controls]');
      if (code && control.closest('main[data-elysia-surface="task"]') &&
          control.hasAttribute("aria-label") && !control.hasAttribute("aria-pressed")) {
        const original = control.getAttribute("aria-label");
        stopCopy?.();
        stopCopy = observeOutcome(control, { attributes: true, attributeFilter: ["class", "aria-label"] }, () => {
          // The code toolbar's CopyButton sets both *after* onCopy resolves.
          if (!control.classList.contains("text-default") || control.getAttribute("aria-label") === original) return false;
          pulse(control, "data-elysia-copy-arrow", 220);
          return true;
        });
        return;
      }
      const row = control.closest(rowSelector);
      if (row) menuRow = row;
      if (row === control) return;
      const origin = row || (control.matches('[role="menuitem"]') ? menuRow : null);
      if (!origin || origin.dataset.appActionSidebarThreadPinned !== "false") return;
      const label = (control.getAttribute("aria-label") || control.textContent).trim();
      if (!/^(pin( chat| thread| conversation)?|置顶(聊天|对话)?|固定(聊天|对话)?)$/i.test(label)) return;
      const sidebar = origin.closest(".app-shell-left-panel");
      if (!sidebar) return;
      stopPin?.();
      const identity = threadIdentity(origin);
      const selector = '[data-app-action-sidebar-thread-pinned="true"][data-app-action-sidebar-thread-id="' +
        CSS.escape(origin.dataset.appActionSidebarThreadId) + '"]';
      stopPin = observeOutcome(sidebar, { childList: true, subtree: true, attributes: true,
        attributeFilter: ["data-app-action-sidebar-thread-pinned"] }, () => {
        const pinned = [...sidebar.querySelectorAll(selector)].find(node => threadIdentity(node) === identity);
        if (!pinned) return false;
        pulse(pinned, "data-elysia-pin-petal", 340);
        menuRow = null;
        return true;
      });
    }, { signal: events.signal, capture: true });

    const greetingLines = ["今天，想让什么绽放呢？", "这一笔，想留下怎样的你？", "愿你的好奇心，一直有回声。"];
    const decorateGreeting = (title, initial) => {
      if (greetingTitle !== title) {
        greeting?.remove();
        greeting = null;
        greetingTitle = title;
        greetingIndex = 0;
      }
      if (!title) return;
      if (!greeting) {
        greeting = owned("button");
        greeting.type = "button";
        greeting.dataset.elysiaGreeting = "";
        greeting.setAttribute("aria-label", "翻看下一句问候");
        greeting.textContent = "✦　◇　✦";
        greeting.onclick = () => {
          greetingIndex = (greetingIndex + 1) % greetingLines.length;
          setText(title, greetingIndex ? greetingLines[greetingIndex] : initial);
        };
      }
      if (greeting.previousElementSibling !== title) title.after(greeting);
      setText(title, greetingIndex ? greetingLines[greetingIndex] : initial);
    };

    // A bookmark contains only the host's opaque turn key and scroll offsets.
    // Read or write storage only on a deliberate menu action.
    const storageKey = () => {
      const main = activeScroller?.closest('main[data-elysia-surface="task"]');
      if (!main || !main.isConnected) return null;
      // The composer belongs to this surface even when the sidebar is closed.
      const conversation = main.querySelector('[data-above-composer-portal][data-above-composer-conversation-id]')
        ?.getAttribute("data-above-composer-conversation-id");
      if (conversation) return "elysia.v3.reading.conversation." + conversation;
      const row = document.querySelector('.app-shell-left-panel ' + rowSelector + '[data-app-action-sidebar-thread-active="true"]');
      return row ? "elysia.v3.reading." + threadIdentity(row) : null;
    };
    const setStatus = (message) => setText(bookmarkStatus, message);
    const readMark = (key) => {
      try {
        const mark = JSON.parse(localStorage.getItem(key));
        return typeof mark?.turn === "string" && Number.isFinite(mark.top) && Number.isFinite(mark.offset) ? mark : null;
      } catch { return null; }
    };
    const changeBookmark = action => {
      const scroller = activeScroller;
      const key = storageKey();
      if (!key || !scroller?.isConnected || key !== activeStorageKey) {
        setStatus("当前对话未就绪，请重新打开书签。"); return;
      }
      stopSeek?.();
      const rect = scroller.getBoundingClientRect();
      const top = rect.top;
      const scale = rect.height / (scroller.offsetHeight || rect.height);
      if (action === "save") {
        const turn = Array.from(scroller.querySelectorAll("[data-turn-key]")).find(el => {
          const bounds = el.getBoundingClientRect();
          return bounds.bottom > top + 1 && bounds.top < rect.bottom && bounds.height > 0;
        });
        if (!turn) { setStatus("当前可见位置没有可保存的消息。"); return; }
        const mark = { turn: turn.dataset.turnKey, top: scroller.scrollTop,
          offset: (turn.getBoundingClientRect().top - top) / scale };
        try { localStorage.setItem(key, JSON.stringify(mark)); }
        catch { setStatus("此窗口无法保存本地书签。"); return; }
        returnButton.disabled = clearButton.disabled = false;
        setStatus("已记住阅读位置。");
        desk?.mark();
      } else if (action === "clear") {
        try { localStorage.removeItem(key); }
        catch { setStatus("此窗口无法清除本地书签。"); return; }
        returnButton.disabled = clearButton.disabled = true;
        setStatus("已清除书签。");
      } else {
        const mark = readMark(key);
        if (!mark) { setStatus("还没有这次对话的书签。"); return; }
        const originalTop = scroller.scrollTop;
        const reveal = () => {
          const turn = scroller.querySelector('[data-turn-key="' + CSS.escape(mark.turn) + '"]');
          if (!turn) return false;
          scroller.scrollBy({ top: (turn.getBoundingClientRect().top - top) / scale - mark.offset, behavior: "instant" });
          pulse(turn, "data-elysia-ribbon", 1200);
          setStatus("上次读到这里。");
          return true;
        };
        if (reveal()) return;
        // Virtualized turns outside the viewport mount after the first seek.
        stopSeek = observeOutcome(scroller, { subtree: true, childList: true }, () =>
          !scroller.isConnected || key !== storageKey() || reveal(), 1200, () => {
            if (scroller.isConnected && key === storageKey()) {
              scroller.scrollTo({ top: originalTop, behavior: "instant" });
              setStatus("已无法定位这条消息，可以重新保存。");
            }
          });
        scroller.scrollTo({ top: mark.top, behavior: "instant" });
      }
    };
    const removeBookmark = () => {
      stopSeek?.(); activeScroller = null; activeStorageKey = null;
      bookmarkGroup?.remove(); bookmarkGroup = null;
    };
    const decorateBookmark = (scroller) => {
      if (!scroller) { if (bookmarkGroup) removeBookmark(); return; }
      const visibleSlot = node => !node.closest('[inert],[aria-hidden="true"]') &&
        node.checkVisibility({ visibilityProperty: true }) && node.getBoundingClientRect().width > 0;
      const titlebar = [...document.querySelectorAll("[data-app-shell-main-titlebar]")].find(visibleSlot);
      const header = titlebar || [...document.querySelectorAll("header[data-app-shell-titlebar]")].find(visibleSlot);
      const toolbar = header && ([...header.querySelectorAll("[data-app-shell-header-toolbar]")].find(visibleSlot) || header);
      if (!toolbar) { removeBookmark(); return; }
      if (scroller !== activeScroller) { removeBookmark(); activeScroller = scroller; }
      if (bookmarkGroup?.parentElement === toolbar) return;
      if (!bookmarkGroup) {
        bookmarkGroup = owned("div");
        bookmarkGroup.dataset.elysiaBookmarks = "";
        const trigger = document.createElement("button");
        trigger.type = "button";
        const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.setAttribute("viewBox", "0 0 20 20");
        icon.setAttribute("aria-hidden", "true");
        const ribbon = document.createElementNS(icon.namespaceURI, "path");
        ribbon.setAttribute("d", "M5 4.5A1.5 1.5 0 0 1 6.5 3h7A1.5 1.5 0 0 1 15 4.5V17l-5-3.5L5 17Z");
        icon.append(ribbon);
        trigger.append(icon);
        trigger.setAttribute("aria-label", "阅读书签");
        trigger.title = "阅读书签";
        bookmarkMenu = document.createElement("div");
        bookmarkMenu.popover = "auto";
        bookmarkMenu.id = "elysia-reading-bookmark-menu";
        bookmarkMenu.dataset.elysiaBookmarkMenu = "";
        bookmarkMenu.setAttribute("role", "group");
        bookmarkMenu.setAttribute("aria-label", "阅读书签");
        trigger.setAttribute("popovertarget", bookmarkMenu.id);
        const button = (label, action) => {
          const node = document.createElement("button");
          node.type = "button"; node.textContent = label;
          node.onclick = () => changeBookmark(action);
          bookmarkMenu.append(node); return node;
        };
        const heading = document.createElement("strong");
        heading.textContent = "阅读书签";
        bookmarkMenu.append(heading);
        const saveButton = button("记住当前位置", "save");
        returnButton = button("回到书签", "return");
        clearButton = button("清除", "clear");
        bookmarkStatus = document.createElement("span");
        bookmarkStatus.setAttribute("role", "status");
        bookmarkMenu.append(bookmarkStatus);
        bookmarkMenu.addEventListener("beforetoggle", event => {
          if (event.newState !== "open") return;
          activeStorageKey = storageKey();
          const saved = activeStorageKey && readMark(activeStorageKey);
          saveButton.disabled = !activeStorageKey;
          returnButton.disabled = clearButton.disabled = !saved;
          setStatus(activeStorageKey ? (saved ? "已保存一个位置" : "当前对话没有书签") : "请展开当前对话所在的侧栏");
        });
        bookmarkGroup.append(trigger, bookmarkMenu);
      }
      toolbar.append(bookmarkGroup);
    };
    return {
      setPreferences, decorateGreeting, decorateBookmark,
      destroy() {
        events.abort(); stopPin?.(); stopCopy?.(); removeBookmark(); greeting?.remove();
        for (const [attribute, { node, timer }] of pulses) { clearTimeout(timer); node.removeAttribute(attribute); }
        pulses.clear(); clearPreferences();
      }
    };
  };
  const elysiaDetails = THEME.id === "elysia-origin" ? createElysiaDetails() : null;

  let desk = null;
  const ensure = () => {
    if (window[DISABLED_KEY]) return;
    const root = document.documentElement;
    if (!root) return;
    const shellMain = findShellMain();
    const productMode = detectProductMode();
    const homeLayout = shellMain?.querySelector('[class~="group/home-composer-layout"]');
    // Codex keeps previous conversations mounted but hidden when switching tabs.
    const thread = shellMain && [...shellMain.querySelectorAll(".thread-scroll-container")]
      .find(node => node.checkVisibility() && node.clientHeight > 0);
    const recognizedProduct = productMode === "codex" || productMode === "chatgpt";
    const settingsOpen = [...document.querySelectorAll('nav[aria-label="设置"],nav[aria-label="Settings"]')]
      .some(nav => nav.checkVisibility());
    const pluginCards = settingsOpen && shellMain?.querySelector('a[data-discover][aria-labelledby]');
    const customizeOpen = !settingsOpen && [...document.querySelectorAll(
      '[data-sidebar-destination="builtin:customize"][aria-current="page"]'
    )].some(button => button.checkVisibility());
    const auxiliaryPage = pluginCards || customizeOpen ? "plugins" : settingsOpen ? "settings" : "";
    // Dot also mounts a Codex composer, but its chat has its own surface.
    const artworkPage = Boolean(recognizedProduct && !auxiliaryPage && (homeLayout || thread));
    const composer = shellMain?.querySelector('[data-composer-surface-variant]');
    const appearance = root.getAttribute("data-theme");
    const dark = appearance === "dark" || (appearance !== "light" && (composer ?
      composer.hasAttribute("data-composer-dark") : matchMedia("(prefers-color-scheme: dark)").matches));
    const compact = Boolean(compactCss && THEME.id === "elysia-origin" && (recognizedProduct || auxiliaryPage || quickWindow));
    // React owns the host class list and rewrites it during sidebar animation.
    // Only the legacy sheet needs this alias. The compact sheet uses surface attributes.
    if (compact && shellMain?.hasAttribute(MAIN_SURFACE_COMPAT_ATTR)) {
      setClass(shellMain, "main-surface", false);
      removeAttribute(shellMain, MAIN_SURFACE_COMPAT_ATTR);
    } else if (!compact && shellMain?.matches('main[data-app-shell-main-surface]') &&
        !shellMain.classList.contains("main-surface")) {
      setClass(shellMain, "main-surface", true);
      setAttribute(shellMain, MAIN_SURFACE_COMPAT_ATTR, "true");
    }
    const paper = desk?.palette(compact, dark);
    const shell = compact ? ((paper ? paper === "ink" : dark) ? "dark" : "light") : IS_CURATED_LIGHT_THEME ? "light" : detectShellMode();
    if (styledSurface && (styledSurface !== shellMain || !compact || !artworkPage)) styledSurface.removeAttribute("data-elysia-surface");
    styledSurface = compact && artworkPage ? shellMain : null;
    if (styledSurface) setAttribute(styledSurface, "data-elysia-surface", homeLayout ? "home" : "task");
    if (auxiliarySurface && (auxiliarySurface !== shellMain || !auxiliaryPage || !compact)) {
      auxiliarySurface.removeAttribute("data-elysia-page");
    }
    auxiliarySurface = compact && auxiliaryPage ? shellMain : null;
    if (auxiliarySurface) setAttribute(auxiliarySurface, "data-elysia-page", auxiliaryPage);
    elysiaDetails?.setPreferences(compact);
    if (compact) setAttribute(root,"data-elysia-palette",shell);
    else removeAttribute(root,"data-elysia-palette");
    if (quickWindow && compact) setAttribute(root, "data-elysia-quick-window", "");
    else removeAttribute(root, "data-elysia-quick-window");
    if (IS_CURATED_LIGHT_THEME && !compact) {
      setClass(root, "electron-dark", false);
      setClass(root, "electron-light", true);
      setClass(document.body, "electron-dark", false);
      setClass(document.body, "electron-light", true);
    }
    setClass(root, "codex-dream-skin", true);
    const videoEnabled = Boolean(videoUrl) && !reducedMotion.matches &&
      root.dataset.reducedMotion !== "true" && THEME.effects?.reduceMotion !== true;
    setClass(root, "dream-skin-video-active", videoEnabled);
    setClass(root, "dream-skin-task-background", THEME.effects?.taskBackground === true);
    setClass(root, "dream-skin-particles-enabled", THEME.effects?.particles === true);
    setAttribute(root, SHELL_ATTR, shell);
    setAttribute(root, "data-dream-theme", THEME.id || "custom");
    setStyle(root, "--dream-skin-art", `url("${artUrl}")`);
    setStyle(root, "--elysia-chibi-art", `url("${elysiaChibiUrl}")`);
    setStyle(root, "--elysia-shell-pixel-art", `url("${elysiaShellPixelUrl}")`);
    setStyle(root, "--elysia-work-root-art", `url("${elysiaWorkRootUrl}")`);
    setStyle(root, "--elysia-work-create-art", `url("${elysiaWorkCreateUrl}")`);
    setStyle(root, "--elysia-work-research-art", `url("${elysiaWorkResearchUrl}")`);
    setStyle(root, "--elysia-work-automation-art", `url("${elysiaWorkAutomationUrl}")`);
    setStyle(root, "--elysia-codex-capabilities-art", `url("${elysiaCodexCapabilitiesUrl}")`);
    setStyle(root, "--personal-video-opacity", THEME.effects?.opacity ?? 0.82);
    setStyle(root, "--personal-video-brightness", THEME.effects?.brightness ?? 0.78);
    setStyle(root, "--personal-video-blur", `${THEME.effects?.blur ?? 0}px`);
    setStyle(root, "--personal-video-saturation", THEME.effects?.saturation ?? 1);
    applyTheme(root, shell);

    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      (document.head || root).appendChild(style);
    }
    const selectedCss = compact ? compactCss : legacyCss;
    if (activeSheet !== style || appliedCss !== selectedCss) {
      style.textContent = selectedCss;
      activeSheet = style;
      appliedCss = selectedCss;
      style.dataset.dreamSkinVersion = VERSION;
    }

    updatePerformanceMode(root, shellMain, thread);
    const homeIndicator = shellMain?.querySelector('[data-testid="home-icon"]');
    const homeSignal = shellMain?.querySelector('[data-feature="game-source"]') ||
      shellMain?.querySelector('.group\\/home-suggestions');
    const home = homeIndicator?.closest('[role="main"]') ||
      homeSignal?.closest('[role="main"]') ||
      shellMain?.querySelector('[role="main"][class*="home-main-content"]') || homeLayout || null;
    const nativeSuggestions = home?.querySelector('.group\\/home-suggestions') || null;
    const activeComposerModeText = [...document.querySelectorAll(
      ':is([role="group"][aria-label="Composer mode"], [role="group"][aria-label="撰写器模式"]) button[aria-pressed="true"]'
    )].find(node => node.checkVisibility() && node.offsetWidth)?.textContent?.trim().toLowerCase();
    const activeComposerMode = activeComposerModeText === "聊天" ? "chat" :
      activeComposerModeText === "工作" ? "work" : activeComposerModeText;
    const homeMode = !home || productMode === "unknown" ? "" :
      productMode === "codex" ? "codex" :
        (activeComposerMode === "chat" || activeComposerMode === "work" ? activeComposerMode : nativeSuggestions?.querySelector("button") ? "work" : "chat");
    const workView = homeMode === "work" ? detectWorkView(nativeSuggestions) : "";
    setAttribute(root, "data-dream-product-mode", productMode);
    for (const candidate of document.querySelectorAll('[role="main"].dream-skin-home')) {
      if (candidate !== home) {
        setClass(candidate, "dream-skin-home", false);
        removeAttribute(candidate, "data-dream-home-mode");
        removeAttribute(candidate, "data-dream-product-mode");
        removeAttribute(candidate, "data-dream-work-view");
      }
    }
    setClass(home, "dream-skin-home", Boolean(homeMode));
    if (home) {
      setAttribute(home, "data-dream-home-mode", homeMode);
      setAttribute(home, "data-dream-product-mode", productMode);
      setAttribute(root, "data-dream-home-mode", homeMode);
      if (workView) {
        setAttribute(home, "data-dream-work-view", workView);
        setAttribute(root, "data-dream-work-view", workView);
      } else {
        removeAttribute(home, "data-dream-work-view");
        removeAttribute(root, "data-dream-work-view");
      }
    } else {
      removeAttribute(root, "data-dream-home-mode");
      removeAttribute(root, "data-dream-work-view");
    }

    const titleHost = home?.querySelector('[data-feature="game-source"]') ||
      [...(home?.querySelectorAll('h1.heading-xl, h1[class*="heading-xl"]') || [])]
        .find((node) => {
          const box = node.getBoundingClientRect();
          const style = getComputedStyle(node);
          return box.width > 0 && box.height > 0 &&
            style.display !== "none" && style.visibility !== "hidden";
        }) ||
      null;
    const title = titleHost?.matches?.('h1')
      ? titleHost
      : titleHost?.querySelector('.group\\/title') || titleHost?.firstElementChild || titleHost;
    const titleRole = homeMode === "chat" && THEME.chatHeading
      ? "chat-heading"
      : homeMode === "work"
        ? "work-heading"
        : homeMode === "codex"
          ? "codex-heading"
          : "";
    const titleCopy = homeMode === "chat"
      ? (THEME.chatHeading || "")
      : homeMode === "work"
      ? (THEME.workHeading || "今天想一起完成什么呢？")
      : homeMode === "codex"
        ? (THEME.codexHeading || "今天想让代码实现怎样的想法？")
        : "";
    for (const overridden of document.querySelectorAll(
      '[data-dream-copy-role="chat-heading"], [data-dream-copy-role="work-heading"], [data-dream-copy-role="codex-heading"]'
    )) {
      if (overridden !== title || overridden.getAttribute("data-dream-copy-role") !== titleRole) {
        restoreTextOverride(overridden);
      }
    }
    if (title && titleRole && IS_CURATED_LIGHT_THEME && !(desk && homeMode === "codex")) {
      if (!title.hasAttribute("data-dream-original-text")) {
        setAttribute(title, "data-dream-original-text", title.textContent || "What should we work on?");
      }
      setAttribute(title, "data-dream-copy-role", titleRole);
      if (!compact || THEME.effects?.easterEggs === false || homeMode !== "codex") setText(title, titleCopy);
    }
    const eggsEnabled = compact && THEME.effects?.easterEggs !== false;
    elysiaDetails?.decorateGreeting(!desk && eggsEnabled && homeMode === "codex" ? title : null, "今天，想让什么绽放呢？");
    elysiaDetails?.decorateBookmark(eggsEnabled && artworkPage && !homeLayout ? thread : null);
    updateCapabilityCards(compact ? homeMode : "", nativeSuggestions, shellMain);
    ensureWorkBackCard(home, nativeSuggestions, workView);
    dismissChatProjectConflict(home, homeMode);
    ensureDiffShadowStyles();
    ensureFullAccessBanner();
    desk?.refresh({compact, main:shellMain, home:artworkPage ? homeLayout : null, homeMode, titleHost, thread, auxiliaryPage});
    petOverlayActionBridge?.update?.();

    if (!shellMain || !document.body) return;
    cursorController?.ensure();
    setClass(shellMain, "dream-skin-home-shell", Boolean(home));
    const hero = home || null;
    if (videoUrl) {
      if (!videoElement || !videoElement.isConnected) {
        videoElement = document.createElement("video");
        videoElement.id = VIDEO_ID;
        videoElement.className = "dream-skin-video-wallpaper";
        videoElement.src = videoUrl;
        videoElement.muted = true;
        videoElement.loop = true;
        videoElement.playsInline = true;
        videoElement.preload = "metadata";
        videoElement.setAttribute("aria-hidden", "true");
        videoElement.setAttribute("tabindex", "-1");
      }
      /*
       * Keep the video inside the themed main stacking context. A fixed video
       * attached to body may be promoted above native Electron controls even
       * when its CSS z-index is lower, which visually washes out the homepage.
       */
      if (videoElement.parentElement !== shellMain) shellMain.prepend(videoElement);
      setStyle(videoElement, "left", "0px");
      setStyle(videoElement, "top", "0px");
      setStyle(videoElement, "width", "100%");
      setStyle(videoElement, "height", "100%");
      setClass(videoElement, "dream-skin-video-home", Boolean(hero && videoEnabled));
      const videoMayPlay = hero && videoEnabled && !backgroundModeActive && !idleModeActive;
      if (videoMayPlay && videoElement.paused) videoElement.play().catch(() => {});
      else if (!videoMayPlay && !videoElement.paused) videoElement.pause();
    } else {
      document.getElementById(VIDEO_ID)?.remove();
    }
    let chrome = document.getElementById(CHROME_ID);
    if (!chrome || chrome.parentElement !== document.body || !chrome.querySelector(".elysia-card-layer")) {
      chrome?.remove();
      chrome = document.createElement("div");
      chrome.id = CHROME_ID;
      chrome.setAttribute("aria-hidden", "true");
      chrome.innerHTML = `
        <div class="dream-skin-brand">
          <span><b></b><small></small></span>
        </div>
        <div class="dream-skin-status"><i></i><span></span></div>
        <div class="dream-skin-quote"></div>
        <div class="elysia-sidebar-brand"><b></b><small></small></div>
        <div class="elysia-ribbon"><span></span> <i>✦</i></div>
        <div class="elysia-card-layer"></div>
        <div class="elysia-polaroid"><span></span><small></small></div>
        <div class="dream-skin-particles"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <div class="dream-skin-orbit"></div>`;
      document.body.appendChild(chrome);
    }
    const ribbon = chrome.querySelector(".elysia-ribbon");
    let ribbonLabel = ribbon?.querySelector("span") || null;
    if (ribbon && !ribbonLabel) {
      const ribbonIcon = ribbon.querySelector("i");
      ribbon.replaceChildren();
      ribbonLabel = document.createElement("span");
      ribbon.appendChild(ribbonLabel);
      ribbon.append(" ");
      if (ribbonIcon) ribbon.appendChild(ribbonIcon);
    }
    setText(chrome.querySelector(".dream-skin-brand b"), THEME.name || "Codex Dream Skin");
    setText(chrome.querySelector(".dream-skin-brand small"), THEME.brandSubtitle || "CODEX DREAM SKIN");
    setText(chrome.querySelector(".elysia-sidebar-brand b"), THEME.sidebarTitle || THEME.name || "Codex Dream Skin");
    setText(chrome.querySelector(".elysia-sidebar-brand small"), THEME.sidebarSubtitle || THEME.brandSubtitle || "Personal Theme");
    setText(ribbonLabel, THEME.ribbonText || THEME.name || "THEME");
    setText(chrome.querySelector(".elysia-polaroid small"), THEME.polaroidCaption || THEME.quote || "MAKE SOMETHING WONDERFUL");
    setText(chrome.querySelector(".dream-skin-status span"), backgroundModeActive
      ? "后台休眠"
      : idleModeActive
        ? "空闲省电"
        : performanceModeActive
          ? "长对话性能模式"
          : (THEME.statusText || "DREAM SKIN ONLINE"));
    setText(chrome.querySelector(".dream-skin-quote"), THEME.quote || "MAKE SOMETHING WONDERFUL");
    const shellBox = shellMain.getBoundingClientRect();
    setStyle(chrome, "left", `${Math.round(shellBox.left)}px`);
    setStyle(chrome, "top", `${Math.round(shellBox.top)}px`);
    setStyle(chrome, "width", `${Math.round(shellBox.width)}px`);
    setStyle(chrome, "height", `${Math.round(shellBox.height)}px`);
    setClass(chrome, "dream-skin-home-shell", Boolean(home));
    setClass(chrome, "elysia-origin-theme", IS_CURATED_LIGHT_THEME);
    setClass(chrome, "elysia-origin-home", Boolean(home) && IS_CURATED_LIGHT_THEME);
    setClass(chrome, "firefly-maid-theme", THEME.id === "firefly-maid-garden");
    setClass(chrome, "firefly-maid-home", Boolean(home) && THEME.id === "firefly-maid-garden");
    setAttribute(chrome, "data-dream-theme", THEME.id || "custom");
    setClass(chrome, "dream-skin-performance-active", performanceModeActive);
    setAttribute(chrome, "data-dream-shell", shell);

    // The official 2026-07 Work cards are the only interactive card layer. Keep the
    // legacy decorative card container empty so Chat and nested Work views cannot
    // inherit labels or ornaments that do not match their current state.
    const cardLayer = chrome.querySelector(".elysia-card-layer");
    if (cardLayer?.childElementCount) cardLayer.replaceChildren();
  };

  const cleanup = () => {
    desk?.destroy();
    for (const url of Object.values(extras)) URL.revokeObjectURL(url);
    elysiaDetails?.destroy();
    cardTray?.remove();
    auxiliarySurface?.removeAttribute("data-elysia-page");
    styledSurface?.removeAttribute("data-elysia-surface");
    document.documentElement?.removeAttribute("data-elysia-palette");
    document.documentElement?.style.removeProperty("--elysia-task-pan");
    document.documentElement?.removeAttribute("data-elysia-quick-window");
    window[DISABLED_KEY] = true;
    document.documentElement?.classList.remove("codex-dream-skin");
    document.documentElement?.classList.remove("dream-skin-video-active");
    document.documentElement?.classList.remove("dream-skin-task-background");
    document.documentElement?.classList.remove("dream-skin-particles-enabled");
    document.documentElement?.classList.remove("dream-skin-performance-mode");
    document.documentElement?.classList.remove("dream-skin-background-mode");
    document.documentElement?.classList.remove("dream-skin-idle-mode");
    document.documentElement?.removeAttribute(SHELL_ATTR);
    document.documentElement?.removeAttribute("data-dream-theme");
    document.documentElement?.removeAttribute("data-dream-power");
    document.documentElement?.removeAttribute("data-dream-home-mode");
    document.documentElement?.removeAttribute("data-dream-product-mode");
    document.documentElement?.removeAttribute("data-dream-work-view");
    if (document.documentElement) delete document.documentElement.dataset.dreamPerformance;
    document.documentElement?.classList.remove("electron-light");
    document.body?.classList.remove("electron-light");
    const originalAppearance = window[APPEARANCE_KEY];
    if (originalAppearance?.rootDark) document.documentElement?.classList.add("electron-dark");
    if (originalAppearance?.bodyDark) document.body?.classList.add("electron-dark");
    delete window[APPEARANCE_KEY];
    document.documentElement?.style.removeProperty("--dream-skin-art");
    document.documentElement?.style.removeProperty("--elysia-chibi-art");
    document.documentElement?.style.removeProperty("--elysia-shell-pixel-art");
    document.documentElement?.style.removeProperty("--elysia-work-root-art");
    document.documentElement?.style.removeProperty("--elysia-work-create-art");
    document.documentElement?.style.removeProperty("--elysia-work-research-art");
    document.documentElement?.style.removeProperty("--elysia-work-automation-art");
    document.documentElement?.style.removeProperty("--elysia-codex-capabilities-art");
    removeDiffShadowStyles();
    document.querySelectorAll(`[${FULL_ACCESS_BANNER_ATTR}]`)
      .forEach((node) => node.removeAttribute(FULL_ACCESS_BANNER_ATTR));
    cursorController?.destroy?.();
    petOverlayActionBridge?.destroy?.();
    for (const name of THEME_VARIABLES) document.documentElement?.style.removeProperty(name);
    document.querySelectorAll(
      '[data-dream-copy-role="chat-heading"], [data-dream-copy-role="work-heading"], [data-dream-copy-role="codex-heading"]'
    ).forEach(restoreTextOverride);
    document.querySelectorAll(".dream-skin-home").forEach((node) => {
      node.classList.remove("dream-skin-home");
      node.removeAttribute("data-dream-home-mode");
      node.removeAttribute("data-dream-product-mode");
      node.removeAttribute("data-dream-work-view");
    });
    document.querySelectorAll('[data-dream-work-back-wrapper="true"]').forEach((node) => node.remove());
    document.querySelectorAll(".dream-skin-home-shell").forEach((node) => node.classList.remove("dream-skin-home-shell"));
    document.querySelectorAll(`main[${MAIN_SURFACE_COMPAT_ATTR}="true"]`).forEach((node) => {
      node.classList.remove("main-surface");
      node.removeAttribute(MAIN_SURFACE_COMPAT_ATTR);
    });
    document.getElementById(STYLE_ID)?.remove();
    document.getElementById(CHROME_ID)?.remove();
    document.getElementById("codex-dream-skin-pet-companion")?.remove();
    const state = window[STATE_KEY];
    state?.observer?.disconnect();
    if (state?.timer) clearInterval(state.timer);
    if (state?.scheduler?.timeout) clearTimeout(state.scheduler.timeout);
    if (state?.resizeHandler) window.removeEventListener("resize", state.resizeHandler);
    if (state?.visibilityHandler) document.removeEventListener("visibilitychange", state.visibilityHandler);
    state?.powerController?.destroy?.();
    if (state?.mediaHandler && state?.mediaQuery) {
      try { state.mediaQuery.removeEventListener("change", state.mediaHandler); } catch {}
    }
    if (state?.artUrl) URL.revokeObjectURL(state.artUrl);
    if (state?.elysiaChibiUrl) URL.revokeObjectURL(state.elysiaChibiUrl);
    if (state?.elysiaCursorUrl) URL.revokeObjectURL(state.elysiaCursorUrl);
    if (state?.elysiaShellPixelUrl) URL.revokeObjectURL(state.elysiaShellPixelUrl);
    if (state?.elysiaWorkRootUrl) URL.revokeObjectURL(state.elysiaWorkRootUrl);
    if (state?.elysiaWorkCreateUrl) URL.revokeObjectURL(state.elysiaWorkCreateUrl);
    if (state?.elysiaWorkResearchUrl) URL.revokeObjectURL(state.elysiaWorkResearchUrl);
    if (state?.elysiaWorkAutomationUrl) URL.revokeObjectURL(state.elysiaWorkAutomationUrl);
    if (state?.elysiaCodexCapabilitiesUrl) URL.revokeObjectURL(state.elysiaCodexCapabilitiesUrl);
    if (state?.videoElement) {
      try { state.videoElement.pause(); } catch {}
      state.videoElement.remove();
    }
    if (state?.videoUrl) URL.revokeObjectURL(state.videoUrl);
    delete window[STATE_KEY];
    return true;
  };

  const scheduler = { timeout: null };
  const scheduleEnsure = () => {
    if (backgroundModeActive || scheduler.timeout) return;
    scheduler.timeout = setTimeout(() => {
      scheduler.timeout = null;
      ensure();
    }, idleModeActive ? 900 : 180);
  };
  const isThemeOwnedTarget = (target) => {
    const element = target?.nodeType === Node.ELEMENT_NODE ? target : target?.parentElement;
    if (!element) return false;
    if (element.closest?.('[data-dream-owned]')) return true;
    return [CURSOR_ID, CHROME_ID, VIDEO_ID, STYLE_ID].some((id) =>
      element.id === id || Boolean(element.closest?.(`#${id}`)));
  };
  const observer = new MutationObserver((mutations) => {
    if (mutations.every((mutation) => isThemeOwnedTarget(mutation.target))) return;
    scheduleEnsure();
  });
  const observerOptions = {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "data-theme", "data-appearance", "data-color-mode", "data-reduced-motion"],
  };
  let observerConnected = false;
  const observePage = () => {
    if (observerConnected) return;
    observer.observe(document.documentElement, observerOptions);
    observerConnected = true;
  };
  const disconnectPageObserver = () => {
    if (!observerConnected) return;
    observer.disconnect();
    observerConnected = false;
  };

  const powerController = (() => {
    const IDLE_AFTER_MS = 45000;
    // AppKit can switch appearance while a covered window is sleeping. Watch
    // just the host theme attribute there, leaving the content observer asleep.
    const quickAppearance = (quickWindow || pack) && compactCss && THEME.id === "elysia-origin"
      ? new MutationObserver(() => { if (quickWindow || backgroundModeActive) ensure(); }) : null;
    quickAppearance?.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const activityEvents = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"];
    let idleDeadline = performance.now() + IDLE_AFTER_MS;
    let idleTimer = null;

    const pauseVideo = () => {
      if (videoElement && !videoElement.paused) videoElement.pause();
    };
    const updateMarker = () => {
      const root = document.documentElement;
      setClass(root, "dream-skin-background-mode", backgroundModeActive);
      setClass(root, "dream-skin-idle-mode", !backgroundModeActive && idleModeActive);
      setAttribute(root, "data-dream-power", backgroundModeActive ? "background" : idleModeActive ? "idle" : "active");
      setText(document.querySelector(`#${CHROME_ID} .dream-skin-status span`), backgroundModeActive
        ? "后台休眠"
        : idleModeActive ? "空闲省电" : performanceModeActive ? "长对话性能模式" : (THEME.statusText || "DREAM SKIN ONLINE"));
      petOverlayActionBridge?.update?.();
    };
    const stopIdleTimer = () => {
      clearTimeout(idleTimer);
      idleTimer = null;
    };
    const checkIdle = () => {
      idleTimer = null;
      if (backgroundModeActive) return;
      const remaining = idleDeadline - performance.now();
      if (remaining > 0) {
        idleTimer = setTimeout(checkIdle, Math.max(1000, remaining));
        return;
      }
      idleModeActive = true;
      pauseVideo();
      updateMarker();
    };
    const noteActivity = () => {
      if (backgroundModeActive) return;
      idleDeadline = performance.now() + IDLE_AFTER_MS;
      if (idleModeActive) {
        idleModeActive = false;
        updateMarker();
        scheduleEnsure();
      }
      if (!idleTimer) idleTimer = setTimeout(checkIdle, IDLE_AFTER_MS);
    };
    const setBackgroundMode = (active) => {
      const next = Boolean(active);
      if (backgroundModeActive === next) {
        updateMarker();
        return;
      }
      backgroundModeActive = next;
      idleModeActive = false;
      stopIdleTimer();
      if (backgroundModeActive) {
        if (scheduler.timeout) clearTimeout(scheduler.timeout);
        scheduler.timeout = null;
        disconnectPageObserver();
        pauseVideo();
        updateMarker();
        return;
      }
      observePage();
      updateMarker();
      noteActivity();
      scheduleEnsure();
    };
    const onVisibilityChange = () => setBackgroundMode(document.hidden || !document.hasFocus());
    const onFocus = () => setBackgroundMode(document.hidden);
    const onBlur = () => setBackgroundMode(true);

    for (const eventName of activityEvents) {
      document.addEventListener(eventName, noteActivity, { capture: true, passive: true });
    }
    document.addEventListener("visibilitychange", onVisibilityChange, { passive: true });
    window.addEventListener("focus", onFocus, { passive: true });
    window.addEventListener("blur", onBlur, { passive: true });
    reducedMotion?.addEventListener("change", scheduleEnsure);

    if (backgroundModeActive) {
      disconnectPageObserver();
      pauseVideo();
      updateMarker();
    } else {
      observePage();
      updateMarker();
      noteActivity();
    }

    return {
      noteActivity,
      setBackgroundMode,
      get metrics() {
        return {
          state: backgroundModeActive ? "background" : idleModeActive ? "idle" : "active",
          idleAfterMs: IDLE_AFTER_MS,
          observerConnected,
          videoPaused: videoElement?.paused ?? true,
        };
      },
      destroy() {
        reducedMotion?.removeEventListener("change", scheduleEnsure);
        quickAppearance?.disconnect();
        stopIdleTimer();
        for (const eventName of activityEvents) {
          document.removeEventListener(eventName, noteActivity, { capture: true });
        }
        document.removeEventListener("visibilitychange", onVisibilityChange);
        window.removeEventListener("focus", onFocus);
        window.removeEventListener("blur", onBlur);
      },
    };
  })();

  let idleEnsureTick = 0;
  const timer = setInterval(() => {
    if (backgroundModeActive) return;
    if (idleModeActive) {
      idleEnsureTick = (idleEnsureTick + 1) % 3;
      if (idleEnsureTick !== 0) return;
    }
    ensure();
  }, 8000);
  const resizeHandler = scheduleEnsure;
  window.addEventListener("resize", resizeHandler, { passive: true });

  let mediaQuery = null;
  let mediaHandler = null;
  try {
    mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    mediaHandler = () => scheduleEnsure();
    mediaQuery.addEventListener("change", mediaHandler);
  } catch {}

  if (pack && !quickWindow) desk = createElyDesk({
    prefs:pack.prefs, urls:{...extras,back:artUrl}, ensure, cleanup, key:STATE_KEY
  });
  window[STATE_KEY] = {
    desk, extras,
    ensure,
    cleanup,
    elysiaDetails,
    observer,
    timer,
    scheduler,
    resizeHandler,
    powerController,
    mediaQuery,
    mediaHandler,
    artUrl,
    elysiaChibiUrl,
    elysiaCursorUrl,
    elysiaShellPixelUrl,
    elysiaWorkRootUrl,
    elysiaWorkCreateUrl,
    elysiaWorkResearchUrl,
    elysiaWorkAutomationUrl,
    elysiaCodexCapabilitiesUrl,
    removeDiffShadowStyles,
    cursorController,
    petOverlayActionBridge,
    videoUrl,
    get videoElement() { return videoElement; },
    get performanceModeActive() { return performanceModeActive; },
    get performanceMetrics() { return performanceMetrics; },
    get powerMetrics() { return powerController.metrics; },
    get chatProjectConflictDismissals() { return chatProjectConflictDismissals; },
    get lastKnownProductMode() { return lastKnownProductMode; },
    version: VERSION,
    themeId: THEME.id || "custom",
    chatHeading: THEME.chatHeading || "",
    workHeading: THEME.workHeading || "嗨♪ 今天想和我一起完成什么呢？",
    codexHeading: THEME.codexHeading || "今天想让代码实现怎样的想法？",
    detectShellMode,
  };
  ensure();
  return { installed: true, version: VERSION, themeId: THEME.id || "custom", shell: detectShellMode() };
})(__DREAM_SKIN_CSS_JSON__, __DREAM_SKIN_ART_JSON__, __DREAM_SKIN_VIDEO_JSON__, __ELYSIA_CHIBI_JSON__, __ELYSIA_CURSOR_JSON__, __ELYSIA_SHELL_PIXEL_JSON__, __ELYSIA_WORK_ROOT_JSON__, __ELYSIA_WORK_CREATE_JSON__, __ELYSIA_WORK_RESEARCH_JSON__, __ELYSIA_WORK_AUTOMATION_JSON__, __ELYSIA_CODEX_CAPABILITIES_JSON__, __DREAM_SKIN_THEME_JSON__)

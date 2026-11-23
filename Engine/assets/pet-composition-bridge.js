((compositionCssText, elysiaMaterials) => {
  const STATE_KEY = "__CODEX_DREAM_PET_COMPOSITION_BRIDGE__";
  const STYLE_ID = "codex-dream-pet-composition-style";
  const ROOT_ATTR = "data-dream-pet-composition";

  window[STATE_KEY]?.destroy?.();

  const params = new URLSearchParams(location.search);
  const surfaceId = params.get("surfaceId") || "";
  const exactCompositionPage = location.pathname === "/avatar-overlay-composition-surface.html";
  const kind = surfaceId === "mascot-badge"
    ? "badge"
    : /^activity-slot-\d+$/.test(surfaceId) ? "activity" : "";

  const cleanup = () => {
    document.getElementById(STYLE_ID)?.remove();
    document.documentElement?.removeAttribute(ROOT_ATTR);
    document.documentElement?.removeAttribute("data-elysia-pet-material");
    document.documentElement?.removeAttribute("data-dream-pet-composition-surface-id");
    delete window[STATE_KEY];
    return true;
  };

  if (!exactCompositionPage || !kind || !String(compositionCssText || "").trim()) {
    cleanup();
    return;
  }

  let destroyed = false;
  let observer = null;

  const ensure = () => {
    if (destroyed) return;
    document.documentElement?.setAttribute(ROOT_ATTR, kind);
    if (elysiaMaterials) document.documentElement.toggleAttribute("data-elysia-pet-material", true);
    document.documentElement?.setAttribute("data-dream-pet-composition-surface-id", surfaceId);
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = STYLE_ID;
      style.setAttribute("data-dream-owned", "true");
      (document.head || document.documentElement).appendChild(style);
    }
    if (style.textContent !== compositionCssText) style.textContent = compositionCssText;
  };

  const destroy = () => {
    destroyed = true;
    observer?.disconnect?.();
    observer = null;
    return cleanup();
  };

  ensure();
  observer = new MutationObserver((mutations) => {
    if (mutations.every((mutation) => mutation.target?.closest?.(`#${STYLE_ID}`))) return;
    ensure();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  window[STATE_KEY] = {
    version: 1,
    kind,
    surfaceId,
    ensure,
    destroy,
  };

  return { installed: true, kind, surfaceId };
})(__DREAM_PET_COMPOSITION_CSS_JSON__, __DREAM_PET_ELYSIA_V3__)

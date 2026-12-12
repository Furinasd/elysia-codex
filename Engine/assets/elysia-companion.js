function createElyCompanion({ url, prefs, listen, root }) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const foreground = () => !document.hidden && document.hasFocus() &&
    !["background", "idle"].includes(root.dataset.dreamPower);
  const enabled = () => !destroyed && root.hasAttribute("data-ely-paper");
  const focused = () => root.dataset.elyFocus === "1" || prefs.motion === 3;
  const motion = () => enabled() && !focused() && foreground() && prefs.motion > 0 &&
    !reduced.matches && root.dataset.elyStill !== "1" && root.dataset.reducedMotion !== "true" &&
    root.dataset.dreamPerformance !== "active";
  const night = () => root.dataset.elyPaper === "ink";
  const artKey = picture => night() ? (picture === "letter" ? "billet" : "nocturne") : picture;
  const visible = el => el.checkVisibility() && el.clientWidth > 0 && el.clientHeight > 0;
  const mainArea = () => [...document.querySelectorAll("main[data-app-shell-main-surface],main.main-surface")].find(visible);

  let destroyed = false;
  let sound, frame, sheet, letterArt, artButton;
  let viewer, print, save, notice, message, replay, petals;
  let folding, removeNotice, clearLeaves, stamp;
  let returnTo, activeMain, nativeBar;
  let artPicture = "back";
  const animations = new Set();
  const sizeObserver = new ResizeObserver(sizeFrame);

  function make(tag, className, text) {
    const node = document.createElement(tag);
    node.dataset.dreamOwned = "ely-companion";
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function button(label, className, action) {
    const control = make("button", className);
    control.type = "button";
    control.setAttribute("aria-label", label);
    control.title = label;
    listen(control, "click", event => {
      event.stopPropagation();
      action();
    });
    return control;
  }

  function icon(path) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const line = document.createElementNS(svg.namespaceURI, "path");
    line.setAttribute("d", path);
    svg.append(line);
    return svg;
  }

  function image(name, alt = "") {
    const img = make("img", name);
    img.alt = alt;
    img.draggable = false;
    return img;
  }

  function paint(img, key) {
    const src = url(key);
    if (src && img.getAttribute("src") !== src) img.src = src;
  }

  function animate(node, frames, duration, delay = 0) {
    if (!motion()) return;
    const effect = node.animate(frames, {
      duration, delay, easing: "cubic-bezier(.2,.7,.2,1)", fill: "backwards"
    });
    animations.add(effect);
    effect.oncancel = effect.onfinish = () => animations.delete(effect);
  }

  // A viewport-aligned layer keeps the native header, sidebars and draft intact.
  function sizeFrame() {
    if (!activeMain || !frame?.isConnected) return;
    const rect = activeMain.getBoundingClientRect();
    const headerBottom = nativeBar?.getBoundingClientRect().bottom || 0;
    const top = Math.max(0, rect.top, headerBottom);
    const left = Math.max(0, rect.left);
    const width = Math.max(0, Math.min(innerWidth, rect.right) - left);
    const height = Math.max(0, Math.min(innerHeight, rect.bottom) - top);
    for (const [prop, value] of Object.entries({ left, top, width, height })) {
      if (frame.style[prop] !== value + "px") frame.style[prop] = value + "px";
    }
  }

  function attach(main) {
    if (!frame) frame = make("div", "ely-companion");
    if (!frame.isConnected) document.body.append(frame);
    const header = [...document.querySelectorAll("header[data-app-shell-titlebar]")].find(visible);
    if (activeMain !== main || nativeBar !== header) {
      sizeObserver.disconnect();
      activeMain = main;
      nativeBar = header;
      sizeObserver.observe(main);
      if (header) sizeObserver.observe(header);
    }
    sizeFrame();
  }

  function detachIdle() {
    if (frame?.childElementCount) return;
    frame?.remove();
    sizeObserver.disconnect();
    activeMain = nativeBar = null;
  }

  function stopAudio() {
    if (!sound) return;
    const { audio } = sound;
    sound = null;
    audio.onended = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    delete root.dataset.elyPlaying;
  }

  function play(key, manual, index) {
    if (!enabled() || document.hidden || !document.hasFocus()) return;
    if (!manual && (!foreground() || focused() || sound?.manual)) return;
    if (sound?.key === key) {
      if (manual) stopAudio();
      return;
    }
    const source = url(key);
    if (!source) return;
    stopAudio();
    const audio = new Audio(source);
    audio.volume = prefs.volume;
    sound = { audio, manual, key, index };
    if (index !== undefined) root.dataset.elyPlaying = String(index);
    audio.onended = stopAudio;
    audio.play().catch(error => {
      if (sound?.audio !== audio) return;
      stopAudio();
      if (manual) showNotice("音频无法播放，请再试一次。", false);
      if (error.name !== "NotAllowedError") console.warn("Elysia audio", error);
    });
  }

  function playVoice(index, manual = true) {
    if (index !== 0 && index !== 1) return;
    if (!manual && (!prefs.voice || !(index ? prefs.finish : prefs.greet))) return;
    const custom = "custom" + index;
    const original = prefs.style ? ["short", "ok"] : ["welcome", "finish"];
    const key = url(custom) ? custom : original[index];
    if (!url(key)) {
      if (manual) showNotice("请在桌面工坊「声音与问候」获取中文原声，或导入本地音频。", false);
      return;
    }
    play(key, manual, index);
  }

  function playChime(name, manual = true) {
    if (!["hello", "mark", "done"].includes(name) || (!manual && !prefs.effects)) return;
    play(name, manual);
  }

  function clearPetals() {
    clearTimeout(clearLeaves);
    petals?.remove();
    petals = null;
    detachIdle();
  }

  function scatter(kind, main) {
    clearPetals();
    if (!motion()) return;
    attach(main);
    const bloom = prefs.motion === 2;
    const bookmark = kind === "mark";
    const count = bookmark ? 6 : bloom ? 20 : 7;
    const duration = bookmark ? 1000 : bloom ? 3700 : 2400;
    const width = frame.clientWidth;
    const height = frame.clientHeight;
    const center = bookmark ? .84 : kind === "done" ? .87 : .26;
    const radius = bookmark ? 65 : kind === "done" ? 128 : Math.min(width * .3, 330);
    petals = make("div", "ely-fall");
    petals.setAttribute("aria-hidden", "true");
    for (let i = 0; i < count; i++) {
      const petal = make("i", "");
      const dx = (Math.random() * 2 - 1) * radius;
      const lift = bookmark ? 12 : 60;
      const fall = (bookmark ? 82 : Math.min(height * .34, 280)) * (.55 + Math.random());
      petal.style.left = Math.round(width * center) + "px";
      petal.style.top = kind === "hello" ? "24%" : "5%";
      petal.style.width = Math.round((bookmark ? 5 : 8) + Math.random() * 8) + "px";
      petals.append(petal);
      animate(petal, [
        { opacity: 0, transform: "rotate(8deg)" },
        { offset: .3, opacity: bloom ? .68 : .46, transform: `translate(${dx * .62}px, ${-lift * Math.random()}px) rotate(104deg) scaleY(.55)` },
        { offset: .67, opacity: .42, transform: `translate(${dx}px, ${fall * .39}px) rotate(195deg)` },
        { opacity: 0, transform: `translate(${dx - 32}px, ${fall}px) rotate(285deg) scaleY(.42)` }
      ], duration * .77, i / count * duration * .23);
    }
    frame.append(petals);
    clearLeaves = setTimeout(clearPetals, duration + 80);
  }

  function dismiss() {
    clearTimeout(removeNotice);
    notice?.remove();
    detachIdle();
  }

  function showNotice(text, reward) {
    const main = mainArea();
    if (!main || !enabled() || !foreground()) return;
    attach(main);
    if (!notice) {
      notice = make("div", "ely-receipt");
      stamp = image("ely-letter-seal");
      message = make("span", "ely-receipt-line");
      message.setAttribute("role", "status");
      replay = button("试听完成语音", "ely-replay", () => playVoice(1));
      replay.dataset.elyListen = "1";
      replay.append(icon("M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4"));
      const close = button("收起提示", "ely-dismiss", dismiss);
      close.append(icon("M6 6l12 12M6 18L18 6"));
      notice.append(stamp, message, replay, close);
    }
    paint(stamp, "seal");
    replay.hidden = !reward;
    stamp.hidden = !reward;
    message.textContent = text;
    frame.append(notice);
    animate(notice, [{ opacity: 0, translate: "0 -7px" }, { opacity: 1, translate: "0 0" }], 280);
    if (reward) animate(stamp, [{ transform: "scale(1.45) rotate(10deg)" }, { transform: "none" }], 320);
    clearTimeout(removeNotice);
    removeNotice = setTimeout(dismiss, reward ? 5500 : 3000);
  }

  function signal(index) {
    if (!enabled() || !foreground() || focused() || viewer?.open || sheet?.isConnected) return;
    const main = mainArea();
    if (!main) return;
    const kind = index === 1 ? "done" : index === 0 ? "hello" : "mark";
    if (index === 1 && prefs.reward) showNotice("真棒，夸夸你哦。", true);
    if (index !== undefined && prefs.voice && (index ? prefs.finish : prefs.greet)) playVoice(index, false);
    else playChime(kind, false);
    if (kind === "done" ? prefs.reward : kind === "hello" ? prefs.petals : prefs.stamp) scatter(kind, main);
  }

  function createSheet() {
    sheet = make("div", "ely-letter");
    sheet.setAttribute("role", "dialog");
    sheet.setAttribute("aria-label", "爱莉写给 Ely 的信");
    letterArt = image("ely-letter-art", "爱莉的来信");
    const paper = make("section", "ely-billet");
    paper.tabIndex = -1;
    const last = make("p", "", "要是还没想好，也没关系。");
    last.append(document.createElement("br"), "陪我看一会儿花，好不好？");
    const actions = make("div", "ely-letter-actions");
    const fold = button("收好这封信", "ely-fold", () => foldLetter(true));
    const seal = image("ely-letter-seal");
    paint(seal, "seal");
    fold.append(seal, "收好这封信");
    artButton = button("一起看花", "ely-blossom", () => viewArt("letter"));
    artButton.append(icon("M12 11v10m0-3Q5 19 4 15q6-1 8 3m0 0q7 1 8-3-6-1-8 3M9 5a3 3 0 1 1 6 0 3 3 0 1 1 0 6 3 3 0 1 1-6 0 3 3 0 1 1 0-6M12 7a1 1 0 1 0 .01 0"), "一起看花");
    actions.append(fold, artButton);
    paper.append(
      make("div", "ely-letter-salute", "Dear Ely,"),
      make("p", "", "今天有件事，我想先告诉你。"),
      make("p", "", "刚才你还没打出第一个字的时候，我就已经很期待，今天的你会写下什么了。"),
      last, make("div", "ely-letter-signature", "Yours, Elysia"), actions
    );
    sheet.append(letterArt, paper);
  }

  function showLetter() {
    const main = mainArea();
    if (!enabled() || focused() || main?.dataset.elysiaSurface !== "home") return;
    if (sheet?.isConnected && !folding) return;
    hush();
    dismiss();
    attach(main);
    if (!sheet) createSheet();
    paint(letterArt, artKey("letter"));
    returnTo = document.activeElement;
    sheet.inert = false;
    frame.append(sheet);
    const paper = sheet.querySelector(".ely-billet");
    paper.scrollTop = sheet.scrollTop = 0;
    paper.focus({ preventScroll: true });
    animate(sheet, [{ opacity: 0 }, { opacity: 1 }], 210);
    animate(paper, [{ opacity: 0, translate: "0 16px" }, { opacity: 1, translate: "0 0" }], 450, 105);
    playChime("mark", false);
  }

  function finishFold() {
    clearTimeout(folding);
    folding = null;
    sheet?.remove();
    detachIdle();
  }

  function foldLetter(restore) {
    if (!sheet?.isConnected) return;
    if (viewer?.open) viewer.close();
    if (restore && returnTo?.isConnected) returnTo.focus({ preventScroll: true });
    sheet.inert = true;
    returnTo = null;
    if (!restore || !motion()) return finishFold();
    animate(sheet, [{ opacity: 1 }, { opacity: 0 }], 190);
    folding = setTimeout(finishFold, 185);
  }

  function paintPrint() {
    const key = artKey(artPicture);
    paint(print, key);
    const label = artPicture === "letter" ? "来信" : "回眸";
    print.alt = "爱莉希雅 · " + label;
    save.download = "爱莉希雅-" + label + (night() ? "-月下" : "") + ".png";
    save.href = url(key);
  }

  function viewArt(picture) {
    if (!enabled()) return;
    artPicture = ["back", "letter"].includes(picture) ? picture : prefs.pic;
    hush();
    if (!viewer) {
      viewer = make("dialog", "ely-art-view");
      viewer.setAttribute("aria-label", "单独看画");
      print = image("ely-print");
      const actions = make("div", "ely-print-actions");
      save = make("a", "ely-save-print");
      save.append(icon("M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"), "保存原图");
      const close = button("收起画稿", "ely-dismiss", () => viewer.close());
      close.append(icon("M6 6l12 12M6 18L18 6"));
      actions.append(save, close);
      viewer.append(print, actions);
      listen(viewer, "close", () => { if (!viewer.open) viewer.remove(); });
    }
    paintPrint();
    if (!viewer.open) {
      document.body.append(viewer);
      viewer.showModal();
    }
  }

  function endMotion() {
    clearPetals();
    for (const effect of animations) effect.cancel();
    animations.clear();
    if (folding) finishFold();
  }

  function hush() {
    stopAudio();
    endMotion();
  }

  function update() {
    if (destroyed) return;
    if (!enabled() || focused() || !foreground()) hush();
    else if (sound) {
      const { index, manual, audio } = sound;
      const allowed = index === undefined ? prefs.effects : prefs.voice && (index ? prefs.finish : prefs.greet);
      if (!manual && !allowed) stopAudio();
      else if (audio.volume !== prefs.volume) audio.volume = prefs.volume;
    }
    if (!motion() && (petals || animations.size)) endMotion();
    if (viewer?.open) {
      if (!enabled()) viewer.close();
      else if (print.getAttribute("src") !== url(artKey(artPicture))) paintPrint();
    }
    if (!frame?.isConnected) return;
    const main = mainArea();
    if (!enabled() || focused() || !main || (!prefs.reward && !replay?.hidden) || !foreground()) dismiss();
    if (sheet?.isConnected) {
      if (!enabled() || focused() || main?.dataset.elysiaSurface !== "home") foldLetter(false);
      else paint(letterArt, artKey("letter"));
    }
    if (main && frame.isConnected) attach(main);
  }

  function keyDown(event) {
    if (!enabled() || event.isComposing || viewer?.open || !sheet?.isConnected || folding) return;
    if (event.key === "Escape" && (sheet.contains(event.target) || event.target === document.body)) {
      event.preventDefault();
      event.stopPropagation();
      foldLetter(true);
    }
    if (event.key === "Tab" && sheet.contains(event.target)) {
      const fold = sheet.querySelector(".ely-fold");
      if ((event.shiftKey && event.target !== artButton) || (!event.shiftKey && event.target === artButton)) {
        event.preventDefault();
        (event.shiftKey ? artButton : fold).focus();
      }
    }
  }

  function destroy() {
    destroyed = true;
    hush();
    dismiss();
    finishFold();
    if (viewer?.open) viewer.close();
    viewer?.remove();
    sizeObserver.disconnect();
    frame?.remove();
    returnTo = null;
  }

  listen(window, "keydown", keyDown, { capture: true });
  listen(window, "blur", hush);
  listen(window, "resize", sizeFrame);
  listen(document, "visibilitychange", update);
  listen(document, "beforeinput", () => { if (enabled() && (petals || sound)) hush(); }, { capture: true });
  listen(reduced, "change", update);
  return {
    showLetter, viewArt, playVoice, playChime, greet: () => signal(0), done: () => signal(1),
    mark: () => signal(), hush, update, destroy
  };
}

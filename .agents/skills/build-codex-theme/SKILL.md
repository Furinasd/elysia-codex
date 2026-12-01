---
name: build-codex-theme
description: Safely design, implement, debug, performance-tune, validate, and package curated themes for the 小小GPT美化工坊 macOS Codex theme engine. Use in this repository for theme CSS, runtime injection, page selectors, dynamic and static backgrounds, interactive cursors, long-conversation performance mode, background or idle power behavior, theme presets and assets, official client update compatibility, or build, signing, and real-page regression checks. Do not use for unrelated macOS applications or general frontend work.
---

# Build Codex Theme

## Start With Project Context

1. Locate the repository root containing `AGENTS.md` and `PROJECT_STATUS.md`.
2. Read `AGENTS.md` and `PROJECT_STATUS.md` completely before changing files.
3. Read `docs/主题开发避雷手册.md` completely for theme, injection, performance, compatibility, or validation work.
4. Inspect the current worktree and preserve user assets, uncommitted changes, installed settings, and existing release packages.
5. Treat the latest recorded version and completed work as the starting point. Do not recreate finished features.

## Classify The Request

Choose the narrowest applicable path:

- **Explain or review:** inspect and report without writing files.
- **Diagnose:** identify the failing layer and evidence; do not implement unless requested.
- **Visual change:** update the authoritative CSS and validate every affected surface.
- **Runtime behavior:** update injection logic with idempotent writes, complete cleanup, and power/performance fallbacks.
- **Theme or asset addition:** preserve stable IDs, separate product identity from theme identity, and keep the curated-theme model.
- **Compatibility repair:** verify the official app signature, runtime layout, inherited debugging pipe, page semantics, and installed package before changing selectors.
- **Release:** run the full static, build, signing, installed-package, and real-page matrix.

Ask for direction only when a missing product choice would materially change the result. Otherwise make a conservative, reversible assumption and state it.

## Preserve Architecture Boundaries

- Never modify `/Applications/ChatGPT.app`, its resources, executable, or signature.
- The workshop launches the verified official client with `--remote-debugging-pipe` and communicates over inherited anonymous pipes. Keep the debugging transport private to those processes.
- Fail safely when the official signature, bundled Node runtime, or expected runtime layout is unavailable.
- Keep `Engine/assets/theme.css` as the sole style authority and synchronize it byte-for-byte to `Engine/assets/dream-skin.css` before delivery.
- Keep video dynamic on the home page and use static art on task pages.
- Keep the product in curated-theme mode unless the user explicitly starts the separate DIY phase.
- Preserve the automatic long-conversation, background, idle, and reduced-motion degradation paths for every costly effect.

## Implement Safely

### Change CSS

1. Scope selectors to the smallest stable page or component container.
2. Prefer semantic attributes, roles, test IDs, feature markers, and project-owned runtime markers over generated classes.
3. Preserve native layout contracts such as the task composer `sticky bottom: 0` behavior.
4. Apply the visual priority: readable text, clear interaction, visible background, decorative effects.
5. Avoid broad `body *`, layout-wide `!important`, persistent backdrop filters, SVG filters, and infinite animation.
6. Add matching performance, background, idle, and reduced-motion behavior for any new blur, filter, video, particle, shadow, or animation.
7. Copy the finished `theme.css` to `dream-skin.css`; do not edit the runtime copy independently.

### Change Runtime JavaScript

1. Make DOM, class, attribute, text, and style writes idempotent.
2. Ignore theme-owned mutations and throttle expensive scans.
3. Coalesce pointer and layout work through `requestAnimationFrame` where appropriate.
4. Clean up observers, intervals, timeouts, animation frames, event listeners, video nodes, every asset object URL, and its root CSS variable before reinjection or removal.
5. Disconnect page observation and pause video in background mode.
6. Keep idle observation low-frequency and wake immediately on real interaction.
7. Use hysteresis for load-triggered modes so state does not oscillate at one threshold.

### Integrate Official Pets Without Leaking Into Theme Pages

1. Treat official Pets, the interactive cursor, and Work/Codex semantic card art as separate products even when they depict the same character. Give each independent assets, stable IDs, selectors, and cleanup.
2. Inject a visible pet extension only when the target query has `initialRoute=/avatar-overlay` exactly and a native mascot hit region is present. Do not infer a pet window from dimensions, composition-surface names, or generic avatar nodes.
3. Keep the main Codex renderer limited to an invisible, idempotent action bridge. Never render a fallback page companion when the official overlay cannot be verified.
4. Keep the extension inside the official overlay hit-region contract and preserve native drag, context-menu, notification-tray, and task behavior.
5. On reinjection and removal, clean the verified overlay and stale bridges left by older builds in non-pet composition surfaces. Close channels, observers, timers, frames, listeners, styles, and DOM.
6. Fail closed when the route or mascot signal is uncertain. A missing optional pet extension is safer than an extra mascot covering the sidebar, temporary-chat control, composer, or home cards.
7. Treat `/avatar-overlay-composition-surface.html` as a separate native product surface. Only exact `activity-slot-*` and `mascot-badge` IDs may receive an isolated, cleanup-safe color bridge; they must never receive the pet dock, mascot sprite, or main-renderer action bridge.
8. If an activity slot exposes only a detached native overflow/close control, do not delete it or hide the whole surface. Recover the official notification composition with a rate-limited reload of the exact avatar overlay, then style the official card. Allow empty activity slots to mount content later.
9. Preserve official security warnings. A Full Access banner may be themed only after title, risk copy, and hide-button semantics all match; keep the warning visible, readable, clickable, and removable on pause.
10. Treat every `Page.reload` as a new document lifecycle even when the CDP target and session IDs stay unchanged. After a deliberate overlay reload, wait for the exact route and native mascot again, reapply the pet bridge idempotently, and verify the dock, style, state, quick input, and hit regions before declaring recovery complete.
11. If the pet dock offers quick input, make it fill and focus the native Composer only. Never auto-send, never overwrite a non-empty draft, limit and validate text on both sides of the channel, and fail closed when the native Composer cannot be identified reliably. Ordinary dock controls must not reuse a stale trusted mascot drag point.

### Adapt Header And Mode Controls

1. Treat `#codex-dream-skin-chrome` as an overlay that does not participate in the official header layout. Measure real rectangles for the theme label, performance badge, Composer mode control, and every visible official header action before choosing offsets. On the ChatGPT Chat home, include the route-specific temporary-chat control (`aria-label` containing `临时聊天` or `temporary chat`); it is an additional third right-side action that is absent from Work.
2. On task pages, reserve space for the whole right action cluster, including route-dependent open-location, secondary-action, summary, Shell, and right-sidebar buttons. Do not position a theme badge by avoiding only the last two buttons.
3. Style the official Chat/Work switch through `[role="group"][aria-label="Composer mode"]`, its two track spans, and child `aria-pressed` states. Explicitly neutralize dark-token backgrounds so the unselected side remains readable in both `electron-light` and `electron-dark` shells.
4. Style the ChatGPT/Codex selector through `button[aria-label^="切换模式"]`, preserve its native label and click target, and avoid pseudo-content that changes meaning.
5. Use page-scoped offsets and responsive degradation for theme-owned chrome: reserve the extra temporary-chat slot only on Chat, shorten secondary brand copy first, then hide decorative ribbons or status badges when the safe area is insufficient. Never shrink or move official controls to make decoration fit.
6. Keep theme chrome non-interactive and low-cost. Move the custom cursor away before screenshots so it is not mistaken for an overlapping app icon; verify overlap from DOM rectangles as well as pixels.

### Adapt Shell And File Preview Surfaces

1. Inspect the real renderer before styling. The current bottom Shell is xterm's DOM renderer, so cover the bottom focus area, the parent toolbar around the tab strip, tabs, tab panels, terminal host, `.xterm-screen`, `.xterm-viewport`, `.xterm-rows`, cursor, selection, scrollbar, and ANSI foreground/background classes.
2. Put a continuous background on the direct parent containing `[data-app-shell-tab-strip-controller="bottom"]`; coloring only the strip leaves the right-side controls disconnected.
3. Treat `.xterm-rows > div:has(.xterm-cursor)` as only the current input line. Preserve explicit `.xterm-fg-*` and `.xterm-bg-*` spans. Do not claim CSS can permanently distinguish executed commands from output.
4. Treat `<diffs-container>` as an open Shadow DOM host. Override inherited editor foreground, line-number, and main-surface variables on the host instead of targeting internal CodeMirror classes from outside.
5. Keep the file-preview main surface translucent. For isolated white inline-code text in the right CodeMirror view, prefer the scoped `--color-token-text-preformat-foreground` variable over global `pre, code` rules.
6. If the diff highlighter still emits literal white inline tokens such as `style="color:#FCFCFC"`, add one project-marked style inside the open shadow root and remap only those white tokens to the theme accent. Keep default text on the inherited theme foreground, preserve every other syntax and diff color, insert idempotently for new hosts, and remove the shadow style on reinjection and cleanup.
7. Validate computed variables, visible leaf-token colors, cleanup state, and real screenshots; any one alone can miss a Shadow DOM reset, an inline syntax color, or an opaque inner reading surface.

### Adapt Product, Chat And Work Home States

1. Detect the current product from the official ChatGPT/Codex switcher's `aria-label` before inspecting home suggestions. Store it separately from the home state; Codex, Chat, and Work are mutually exclusive modes even though Codex and Work both expose `[data-feature="game-source"]` and `.group/home-suggestions`.
2. The official product switcher may unmount while the left sidebar is collapsed. Cache only the last product identity explicitly read from that switcher and preserve it until the switcher returns. If no explicit identity has ever been observed, leave the native home layout intact instead of inferring a product from generic card counts.
3. Only for the ChatGPT product, detect Chat/Work from the selected Composer mode plus real Work suggestions, then detect `root`, `create`, `research`, and `automation` from official semantic labels. Store the result in project-owned runtime attributes and treat unknown Work states as `custom`.
4. Keep semantic art per Work view. A website card must depict website work, a presentation card presentation work, and so on. Do not rotate one generic sprite by `nth-child` across unrelated child views.
5. Preserve all official buttons. Root Work contains three official cards; each known child view contains four official cards plus one theme-owned "return to parent" card. Codex keeps its native explore/build/review/fix buttons and never receives Work art or a return card. If Codex cards use chibi art, load a separate semantic sprite whose quadrants visibly match exploration, feature building, code review, and bug fixing.
6. Implement return by clearing the official Work composer state and letting the official UI restore the root suggestions. Mark injected wrappers `data-dream-owned`, make insertion idempotent, and never create the return card on root, Chat, Codex, or unknown views.
7. Preserve Codex's native title → capability cards → composer flow. Its suggestion wrapper is anchored to the title region; do not reuse Work grid positioning or lift the composer into that region. Theme the real cards and keep official responsive card pruning rather than manufacturing replacements. Route any Codex sprite through the standard data URL/blob URL lifecycle and require four unique crop positions in live verification.
8. On product switch, Chat switch, route change, reinjection, and theme removal, clear the Work view attribute, return card, mode-specific copy, and legacy decorative cards in both directions.
9. Save each replaced official heading text on the node with a mode-specific copy role and restore it exactly during cleanup. Keep Codex, Chat, and Work copy slots independent.
10. When Work-to-Chat leaves the exact official `Local projects don't support Chat` composer menu open, dismiss only that menu through the official Escape path. Do not hide generic overlays, click project options, or mutate project data. The behavior must be theme-scoped and the native prompt must still appear when the theme is paused.
11. After using negative margins, absolute positioning, transforms, or overlapping home regions, verify the Chat editor and every visible composer button with `document.elementFromPoint()` at the control center. A visible rectangle and `pointer-events: auto` do not prove usability when a transparent sibling with a higher stacking context sits above it. Scope any stacking fix to the affected home mode, then verify real typing and menu open/close behavior.
12. The official Codex home may prepend an otherwise empty direct child that contains `.home-banners`. If legacy CSS assigns `min-height: 100%` to the first direct child, the real title, capability cards, and Composer can start below the viewport. Collapse only a direct wrapper positively identified by `:has(> .home-banners)`, let the following official flex body fill the remaining height, and apply the compatibility fix consistently to every curated theme that shares the layout.

### Add A Theme Or Asset

1. Create a stable machine ID independent of the display name.
2. Keep the app name, theme name, bundle identifier, settings directory, and executable identity separate.
3. Reuse the preset schema and existing asset loading path instead of adding a second theme engine.
4. Provide a static task-page image even when the theme includes a home-page video.
5. Verify icon and sprite readability at their actual small display sizes.
6. Do not rename or migrate existing IDs without an explicit compatibility plan.
7. For assets injected into `app://`, load the versioned file as a data URL in the injector, convert it to a blob URL in the renderer, store it in runtime state, revoke the previous/current URL, and remove its CSS variable during cleanup.
8. When sanitizing a public distribution, verify that every built-in preset still resolves to its intended bundled background. Migrate only a byte-identical legacy fallback; never replace a user-imported asset merely because it uses the old filename.
9. When a dynamic home video already contains the full character, do not composite the same full static character underneath it. Keep the video inside the home main surface; reserve the static artwork for task pages, reduced motion, performance fallback, or a missing video.
10. Validate character videos across the complete loop and every keyframe boundary. Inspect face, hands, hair, costume edges, and the loop seam; two ordinary-frame screenshots or a high global SSIM score are not sufficient proof of visual stability.

## Validate In Proportion To Risk

Run the bundled static validator after any engine, theme, script, configuration, or asset change:

```bash
.agents/skills/build-codex-theme/scripts/validate-theme.sh
```

Run its build path for app or release-affecting work:

```bash
.agents/skills/build-codex-theme/scripts/validate-theme.sh --build
```

The build path compiles, signs, and installs the local app through the repository's existing `build-app.sh`. Do not use it for a read-only review or when the user has not authorized implementation.

Perform real-page validation whenever behavior or appearance changes:

1. Verify the home page, one short task, and one real long conversation.
2. Verify plugins/extensions, settings, menus or popovers, and the account menu for broad UI changes.
3. Confirm home video playback and task-page static art.
4. On the current product/home shell, verify Codex first: the product marker must be Codex, the large layout must show four official capability cards, four unique semantic chibi crops must match their labels, no Work view or return card may exist, and title/cards/project toolbar/composer must not overlap. At narrow widths accept only the cards still rendered by the official client; do not add replacements. Then switch to ChatGPT Work and verify exactly three root Work cards; open create, research, and automation and verify four official cards plus one visible return card in each; click return and verify the root recovers. Confirm every card's artwork matches its label and Chat contains no Work view marker or return card. Select a real local Work project, switch to Chat, and confirm the incompatible-project menu closes while the composer stays editable. On Chat, require center-point hit tests for the editor and every visible composer button, type and clear temporary text, and open/close the add-content and model menus with real input events. Switch back to Codex and confirm all Chat/Work copy and state are gone.
5. Confirm the task composer remains visible and sticky away from the bottom of the conversation.
6. When Shell or file preview is affected, verify xterm ordinary/ANSI/selected/current-line output and tabs, plus right-panel empty/loading/error/real file/Markdown/code/inline-code states with Shell and sidebar open together.
7. Confirm the six cursor states, `pointer-events: none`, system-cursor fallback, title-bar compact mascot scale, and full-size recovery below the compact chrome area. Keep the pointer hotspot fixed while compacting the artwork.
8. Confirm `data-dream-power` enters background and idle states and returns to active.
9. Confirm long-conversation performance mode enters automatically and recovers on a short page.
10. Pause the theme and confirm custom styles, root attributes, title overrides, return cards, blob variables, Shell art, and right-preview variables restore the official state. Repeat the local-project Work-to-Chat switch and confirm the official incompatible-project menu now remains visible, then resume once.
11. Confirm the installed app and official ChatGPT signatures remain valid.
12. Capture screenshots or metrics from the real client when visual or performance claims matter.
13. When header chrome or mode controls change, verify Chat and Work selected states plus the ChatGPT/Codex selector. On Chat, locate the visible temporary-chat button, require zero overlap with theme-owned labels, require its center-point hit target to remain native, and open its official explanation dialog once before restoring state. Measure zero overlap between theme-owned labels and every official action at 1450, 1200, 1000, 900, 820, and 760 px; confirm the narrow-width hide/compact rules and no horizontal overflow.
14. When Pets support changes, require zero visible page-companion nodes and zero legacy curated-card nodes in the main renderer. Separately require one exact official overlay with a native mascot, one extension dock, all declared clickable actions, and valid overlay hit regions. Trigger a mascot hover and require the full primary dock, quick input, and submit control to become visible and clickable without a preparatory click. Fill one unique marker through the shared channel and require the native Composer to receive focus and contain the exact text without auto-sending or overwriting an existing draft; clear the marker afterward. Trigger the real activity-slot recovery reload, then require the bridge and hover dock to return in the same client session. Verify exact `activity-slot-*` and `mascot-badge` surfaces receive only the isolated composition color bridge, while every other composition surface stays untouched. Confirm ordinary dock controls do not relocate the mascot and that the mascot itself has zero border, transparent background, no outline, and no box shadow; then pause and resume once to prove all contexts clean up independently.

Do not call a task complete from source inspection or a mockup alone.

## Coordinate Parallel Work

- Keep one thread responsible for final integration and status updates.
- Delegate only independent, bounded work when the user or project instructions allow it.
- Prefer parallel agents for read-only exploration, compatibility checks, performance review, and validation.
- Avoid concurrent edits to `theme.css`, `renderer-inject.js`, `PROJECT_STATUS.md`, or release metadata.
- Use a worktree for an independently written artifact after a baseline commit exists.
- Return concise findings and exact file paths to the integrating thread.

## Finish The Change

1. Review the diff for scope creep and accidental official-app paths.
2. Run the required static, build, signing, and live checks.
3. Update `PROJECT_STATUS.md` with what changed, what was verified, release details when applicable, and remaining non-blocking debt.
4. Report limitations honestly, especially when official UI changes require future selector adaptation.
5. Preserve a clean handoff so the next thread continues from the current result.

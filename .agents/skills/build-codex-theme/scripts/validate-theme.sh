#!/bin/bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd -P)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../../.." && pwd -P)"
RUN_BUILD="false"

while [ "$#" -gt 0 ]; do
  case "$1" in
    --build)
      RUN_BUILD="true"
      shift
      ;;
    --root)
      [ "$#" -ge 2 ] || { echo "Missing value for --root" >&2; exit 2; }
      REPO_ROOT="$(cd "$2" && pwd -P)"
      shift 2
      ;;
    -h|--help)
      echo "Usage: validate-theme.sh [--build] [--root PATH]"
      exit 0
      ;;
    *)
      echo "Unknown argument: $1" >&2
      exit 2
      ;;
  esac
done

required_files=(
  "AGENTS.md"
  "PROJECT_STATUS.md"
  "Info.plist"
  "build-app.sh"
  "Engine/assets/theme.css"
  "Engine/assets/dream-skin.css"
  "Engine/assets/pet-overlay-bridge.js"
  "Engine/assets/renderer-inject.js"
  "Engine/scripts/injector.mjs"
)

for relative_path in "${required_files[@]}"; do
  [ -f "$REPO_ROOT/$relative_path" ] || {
    echo "Missing required project file: $relative_path" >&2
    exit 1
  }
done

NODE_BIN="$(command -v node || true)"
if [ -z "$NODE_BIN" ] && [ -x "/Applications/ChatGPT.app/Contents/Resources/cua_node/bin/node" ]; then
  NODE_BIN="/Applications/ChatGPT.app/Contents/Resources/cua_node/bin/node"
fi
[ -n "$NODE_BIN" ] || { echo "Node.js runtime not found" >&2; exit 1; }

cmp "$REPO_ROOT/Engine/assets/theme.css" "$REPO_ROOT/Engine/assets/dream-skin.css"
"$NODE_BIN" --check "$REPO_ROOT/Engine/assets/renderer-inject.js"
"$NODE_BIN" --check "$REPO_ROOT/Engine/assets/pet-overlay-bridge.js"
"$NODE_BIN" --check "$REPO_ROOT/Engine/scripts/injector.mjs"
"$NODE_BIN" --check "$REPO_ROOT/Engine/scripts/elysia-settings.mjs"
"$NODE_BIN" --check "$REPO_ROOT/Engine/assets/elysia-companion.js"
"$NODE_BIN" --check "$REPO_ROOT/Engine/assets/elysia-desk.js"
(cd "$REPO_ROOT" && /usr/bin/shasum -a 256 -c elysia-v5.sha256 >/dev/null)
if /usr/bin/grep -F '.group\\\\/' "$REPO_ROOT/Engine/assets/renderer-inject.js" >/dev/null; then
  echo "Renderer contains a double-escaped slash class selector that will fail in querySelector." >&2
  exit 1
fi
if /usr/bin/grep -F 'const createPetCompanion' "$REPO_ROOT/Engine/assets/renderer-inject.js" >/dev/null; then
  echo "Renderer must not create a visible page pet; use the official avatar overlay only." >&2
  exit 1
fi
/usr/bin/grep -F 'initialRoute !== "/avatar-overlay" || !officialMascot' \
  "$REPO_ROOT/Engine/assets/pet-overlay-bridge.js" >/dev/null || {
  echo "Pet overlay bridge is missing the exact route and native mascot guard." >&2
  exit 1
}
/usr/bin/grep -F 'pagePetCompanionPresent' "$REPO_ROOT/Engine/scripts/injector.mjs" >/dev/null || {
  echo "Runtime verifier must reject visible page companions." >&2
  exit 1
}
/usr/bin/grep -F 'result.curatedCardCount === 0' "$REPO_ROOT/Engine/scripts/injector.mjs" >/dev/null || {
  echo "Runtime verifier must reject legacy curated-card overlays." >&2
  exit 1
}
/usr/bin/grep -F 'result.exactOfficialOverlay && result.nativeMascotPresent' \
  "$REPO_ROOT/Engine/scripts/injector.mjs" >/dev/null || {
  echo "Runtime verifier must require the exact official pet overlay and native mascot." >&2
  exit 1
}
/usr/bin/grep -F 'result.dockVisibleAfterMascotHover && result.dockPointerEvents' \
  "$REPO_ROOT/Engine/scripts/injector.mjs" >/dev/null || {
  echo "Runtime verifier must exercise the official pet hover action dock." >&2
  exit 1
}
/usr/bin/grep -F 'result.petOverlayActionBridgePresent && result.petOverlayTalkTest?.pass' \
  "$REPO_ROOT/Engine/scripts/injector.mjs" >/dev/null || {
  echo "Runtime verifier must exercise the pet-to-composer talk bridge." >&2
  exit 1
}
# The broker now owns inherited anonymous descriptors for the official child.
"$NODE_BIN" --check "$REPO_ROOT/Engine/scripts/cdp-pipe.mjs"
"$NODE_BIN" --check "$REPO_ROOT/Engine/scripts/session-control.mjs"
/usr/bin/grep -F -- 'spawn(helper, ["--launch", executable]' "$REPO_ROOT/Engine/scripts/cdp-pipe.mjs" >/dev/null
/usr/bin/grep -F -- '--remote-debugging-pipe' "$REPO_ROOT/Sources/CodexProcess.m" >/dev/null
/usr/bin/grep -F 'responsibility_spawnattrs_setdisclaim(&attributes, 1)' "$REPO_ROOT/Sources/CodexProcess.m" >/dev/null
/usr/bin/grep -F -- '"$NODE" --disable-sigusr1 "$INJECTOR" --pipe-owner' "$REPO_ROOT/Engine/scripts/start-private-theme.sh" >/dev/null
if /usr/bin/grep -E -- '^[[:space:]]*--remote-debugging-port|--remote-debugging-address=|ws://127\.0\.0\.1|http://127\.0\.0\.1' "$REPO_ROOT"/Engine/scripts/* "$REPO_ROOT/Sources/CodexProcess.m"; then
  echo "The release engine must use a private pipe for debugging." >&2
  exit 1
fi
/usr/bin/grep -F 'Prepare the complete replacement asset set before touching the active' \
  "$REPO_ROOT/Engine/assets/renderer-inject.js" >/dev/null || {
  echo "Renderer must prepare replacement assets before releasing the active theme." >&2
  exit 1
}
/usr/bin/grep -F 'main[data-app-shell-main-surface]' \
  "$REPO_ROOT/Engine/assets/renderer-inject.js" >/dev/null || {
  echo "Renderer must support the Codex 26.727 semantic main-surface contract." >&2
  exit 1
}
/usr/bin/grep -F 'aria-label="撰写器模式"' \
  "$REPO_ROOT/Engine/assets/renderer-inject.js" >/dev/null || {
  echo "Renderer must support the localized Codex 26.727 composer-mode group." >&2
  exit 1
}
/usr/bin/grep -F '本地项目不支持聊天' \
  "$REPO_ROOT/Engine/assets/renderer-inject.js" >/dev/null || {
  echo "Renderer must safely dismiss the localized local-project chat conflict." >&2
  exit 1
}
/usr/bin/grep -F '[data-composer-surface-variant][data-composer-layout]:has(' \
  "$REPO_ROOT/Engine/assets/renderer-inject.js" >/dev/null || {
  echo "Renderer must support the Codex 26.803 semantic Composer surface contract." >&2
  exit 1
}
/usr/bin/grep -F '[data-codex-composer="true"][contenteditable="true"]' \
  "$REPO_ROOT/Engine/assets/renderer-inject.js" >/dev/null || {
  echo "Renderer must support the Codex 26.803 semantic Composer editor contract." >&2
  exit 1
}
/usr/bin/grep -F "composerNode?.closest('[data-thread-scroll-footer=\"true\"], .sticky.bottom-0')" \
  "$REPO_ROOT/Engine/scripts/injector.mjs" >/dev/null || {
  echo "Runtime verifier must support the Codex 26.803 sticky thread footer contract." >&2
  exit 1
}
/usr/bin/grep -F 'if (lastKnownProductMode) return lastKnownProductMode;' \
  "$REPO_ROOT/Engine/assets/renderer-inject.js" >/dev/null || {
  echo "Renderer must preserve the last product identity while the sidebar is collapsed." >&2
  exit 1
}
/usr/bin/grep -F "const taskComposerExpected = result.threadRoute" \
  "$REPO_ROOT/Engine/scripts/injector.mjs" >/dev/null || {
  echo "Runtime verifier must distinguish thread pages from other shell routes." >&2
  exit 1
}
/usr/bin/grep -F "result.productMode !== 'codex' || !result.homeRoute" \
  "$REPO_ROOT/Engine/scripts/injector.mjs" >/dev/null || {
  echo "Runtime verifier must apply Codex capability-card checks only on the home route." >&2
  exit 1
}
/usr/bin/grep -F 'updateUI(true);' \
  "$REPO_ROOT/Engine/assets/pet-overlay-bridge.js" >/dev/null || {
  echo "Pet overlay user interactions must flush layout without a throttled animation frame." >&2
  exit 1
}
/usr/bin/grep -F '["once", "apply", "verify"].includes(options.mode)' \
  "$REPO_ROOT/Engine/scripts/injector.mjs" >/dev/null || {
  echo "Repeated verification must start from a freshly idempotent pet bridge." >&2
  exit 1
}
bash -n \
  "$REPO_ROOT/build-app.sh" \
  "$REPO_ROOT/Engine/scripts/common-macos.sh" \
  "$REPO_ROOT/Engine/scripts/start-private-theme.sh" \
  "$REPO_ROOT/Engine/scripts/refresh-private-theme.sh" \
  "$REPO_ROOT/Engine/scripts/pause-private-theme.sh"
plutil -lint "$REPO_ROOT/Info.plist" >/dev/null
/usr/bin/grep -F 'private static let curatedStarterArtwork = "elysia-v5-back.png"' \
  "$REPO_ROOT/Sources/CodexPersonalThemesApp.swift" >/dev/null || {
  echo "Public build must prepare the curated Elysia starter background." >&2
  exit 1
}
/usr/bin/grep -F 'filesHaveSameContents(defaultImage, $0)' \
  "$REPO_ROOT/Sources/CodexPersonalThemesApp.swift" >/dev/null || {
  echo "Starter background migration must be limited to the byte-identical legacy fallback." >&2
  exit 1
}
VALIDATION_DIR="$(mktemp -d "${TMPDIR:-/tmp}/qingyu-theme-validate.XXXXXX")"
cleanup_validation_dir() {
  rm -rf "$VALIDATION_DIR"
}
trap cleanup_validation_dir EXIT
cp "$REPO_ROOT/Engine/assets/elysia-origin-theme.json" "$VALIDATION_DIR/theme.json"
cp "$REPO_ROOT/Engine/assets/theme-art/elysia-v5-back.png" "$VALIDATION_DIR/elysia-v5-back.png"
"$NODE_BIN" "$REPO_ROOT/Engine/scripts/injector.mjs" \
  --check-payload \
  --theme-dir "$VALIDATION_DIR" >/dev/null

if [ "$RUN_BUILD" = "true" ]; then
  "$REPO_ROOT/build-app.sh"
  codesign --verify --deep --strict "$REPO_ROOT/Build/小小GPT美化工坊.app"
  codesign --verify --deep --strict "/Users/$(id -un)/Applications/小小GPT美化工坊.app"
  codesign --verify --deep --strict "$HOME/Applications/美化版 Codex.app"
  codesign --verify --deep --strict "/Applications/ChatGPT.app"
fi

echo "小小GPT美化工坊静态验收通过。"
if [ "$RUN_BUILD" = "true" ]; then
  echo "构建、安装与签名验收通过。"
fi

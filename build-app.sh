#!/bin/bash
set -euo pipefail

case "${1:-}" in
  "") BUILD_ONLY=false ;;
  --build-only) BUILD_ONLY=true; shift ;;
  *) echo "Usage: $0 [--build-only]" >&2; exit 2 ;;
esac
[ "$#" -eq 0 ] || { echo "Usage: $0 [--build-only]" >&2; exit 2; }

ROOT="$(cd "$(dirname "$0")" && pwd -P)"
BUILD="$ROOT/Build"
APP="$BUILD/小小GPT美化工坊.app"
DEST="$HOME/Applications/小小GPT美化工坊.app"
LAUNCHER="$BUILD/美化版 Codex.app"
LAUNCHER_DEST="$HOME/Applications/美化版 Codex.app"
ICON_SOURCE="$ROOT/Engine/assets/theme-art/qingyu-theme-studio-app-icon-v1.png"
ICONSET="$BUILD/AppIcon.iconset"

APP_VERSION="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$ROOT/Info.plist")"
APP_BUILD="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleVersion' "$ROOT/Info.plist")"
MIN_MACOS="$(/usr/bin/plutil -extract LSMinimumSystemVersion raw "$ROOT/Info.plist")"
SWIFT_TARGET="$(uname -m)-apple-macosx$MIN_MACOS"
COMMON_VERSION="$(/usr/bin/sed -n 's/^SKIN_VERSION="\([^"]*\)"$/\1/p' "$ROOT/Engine/scripts/common-macos.sh")"
INJECTOR_VERSION="$(/usr/bin/sed -n 's/^const SKIN_VERSION = "\([^"]*\)";$/\1/p' "$ROOT/Engine/scripts/injector.mjs")"

case "$APP_BUILD" in ''|*[!0-9]*) echo "Invalid CFBundleVersion: $APP_BUILD" >&2; exit 1 ;; esac
[ -n "$APP_VERSION" ] || { echo "Missing CFBundleShortVersionString" >&2; exit 1; }
[ "$COMMON_VERSION" = "$APP_VERSION" ] || {
  echo "Version mismatch: Info.plist=$APP_VERSION common-macos.sh=${COMMON_VERSION:-missing}" >&2
  exit 1
}
[ "$INJECTOR_VERSION" = "$APP_VERSION" ] || {
  echo "Version mismatch: Info.plist=$APP_VERSION injector.mjs=${INJECTOR_VERSION:-missing}" >&2
  exit 1
}
# Use the same certificate across builds. Self-signed local identities can sign
# code without being trust anchors, so include matching (not only trusted) keys.
LOCAL_NAME='Elysia Theme Studio Local Signing'
SIGNER="${ELYSIA_SIGNING_IDENTITY:-}"
if [ -z "$SIGNER" ]; then
  SIGNER="$(/usr/bin/security find-identity -p codesigning "$HOME/Library/Keychains/login.keychain-db" |
    awk -v label="\"$LOCAL_NAME\"" 'index($0, label) {print $2}' | sort -u)"
fi
if ! [[ "$SIGNER" =~ ^[[:xdigit:]]{40}$ ]]; then
  echo "需要唯一的签名证书。首次本机构建请运行 ./setup-signing.sh；已有代码签名证书可通过 ELYSIA_SIGNING_IDENTITY 指定完整 SHA-1 指纹。" >&2
  exit 1
fi

# The one-time migration from the original ad-hoc releases changes identity.
# On subsequent installs require the new bundle to satisfy the installed DR.
check_upgrade_identity() {
  local installed="$1" incoming="$2" requirement
  [ -e "$installed" ] || return 0
  /usr/bin/codesign --verify --strict "$installed"
  requirement="$(/usr/bin/codesign -d -r- "$installed" 2>&1 | sed -nE 's/^#? *designated => //p')"
  if [[ "$requirement" =~ ^cdhash[[:space:]]H\"[[:xdigit:]]{40}\"$ ]]; then
    echo "首次迁移旧版临时签名，macOS 可能再询问一次已有权限。"
    return 0
  fi
  [ -n "$requirement" ] && /usr/bin/codesign --verify --strict -R="$requirement" "$incoming" || {
    echo "签名身份与已安装版本不匹配，已停止安装：$installed" >&2
    return 1
  }
}
printf '正在构建 小小GPT美化工坊 v%s (build %s)\n' "$APP_VERSION" "$APP_BUILD"

"$ROOT/prepare-art.sh"
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources" "$APP/Contents/Helpers"
HELPER="$APP/Contents/Helpers/CodexProcess"
xcrun clang -target "$SWIFT_TARGET" -fobjc-arc -Wall -O2 "$ROOT/Sources/CodexProcess.m" \
  -framework AppKit -framework Security -o "$HELPER"
codesign --force --sign "$SIGNER" --identifier com.rubiadragon.qingyu-theme-studio.process "$HELPER"
codesign --verify --strict "$HELPER"
xcrun swiftc -target "$SWIFT_TARGET" -parse-as-library "$ROOT/Sources/CodexPersonalThemesApp.swift" "$ROOT/Sources/VoicePack.swift" \
  -o "$APP/Contents/MacOS/QingyuThemeStudio" \
  -framework SwiftUI -framework AppKit -framework AVFoundation -O
cp "$ROOT/Info.plist" "$APP/Contents/Info.plist"
# The v1 movie is a source regression fixture. The shipped preset uses v2.
/usr/bin/rsync -a --exclude=/assets/theme-art/firefly-maid-garden-home-v1.mp4 \
  --exclude=/assets/elysia-v5/welcome.mp3 --exclude=/assets/elysia-v5/finish.wav \
  --exclude=/assets/elysia-v5/short.wav --exclude=/assets/elysia-v5/ok.wav \
  "$ROOT/Engine/" "$APP/Contents/Resources/Engine/"
cp "$ROOT/LICENSE" "$ROOT/THIRD_PARTY_NOTICES.md" "$ROOT/ASSET_MANIFEST.md" "$APP/Contents/Resources/"
if [ -f "$ICON_SOURCE" ]; then
  rm -rf "$ICONSET"
  mkdir -p "$ICONSET"
  make_icon() {
    /usr/bin/sips -s format png -z "$1" "$1" "$ICON_SOURCE" --out "$ICONSET/$2" >/dev/null
  }
  make_icon 16 icon_16x16.png
  make_icon 32 icon_16x16@2x.png
  make_icon 32 icon_32x32.png
  make_icon 64 icon_32x32@2x.png
  make_icon 128 icon_128x128.png
  make_icon 256 icon_128x128@2x.png
  make_icon 256 icon_256x256.png
  make_icon 512 icon_256x256@2x.png
  make_icon 512 icon_512x512.png
  make_icon 1024 icon_512x512@2x.png
  /usr/bin/iconutil -c icns "$ICONSET" -o "$APP/Contents/Resources/AppIcon.icns"
fi
chmod +x "$APP/Contents/Resources/Engine/scripts/"*.sh
codesign --force --sign "$SIGNER" "$APP"
codesign --verify --deep --strict "$APP"

rm -rf "$LAUNCHER"
mkdir -p "$LAUNCHER/Contents/MacOS" "$LAUNCHER/Contents/Resources"
xcrun swiftc -target "$SWIFT_TARGET" -parse-as-library "$ROOT/Sources/LaunchThemedCodex.swift" \
  -o "$LAUNCHER/Contents/MacOS/LaunchThemedCodex" -framework AppKit -O
cp "$ROOT/LauncherInfo.plist" "$LAUNCHER/Contents/Info.plist"
if [ -f "$APP/Contents/Resources/AppIcon.icns" ]; then
  cp "$APP/Contents/Resources/AppIcon.icns" "$LAUNCHER/Contents/Resources/"
fi
codesign --force --sign "$SIGNER" "$LAUNCHER"
codesign --verify --strict "$LAUNCHER"

if [ "$BUILD_ONLY" = true ]; then
  printf '独立构建完成：\n%s\n%s\n' "$APP" "$LAUNCHER"
  exit 0
fi
check_upgrade_identity "$DEST" "$APP"
check_upgrade_identity "$LAUNCHER_DEST" "$LAUNCHER"
first_install=false
[ -e "$DEST" ] || first_install=true
mkdir -p "$HOME/Applications"
rm -rf "$DEST"
cp -R "$APP" "$DEST"
codesign --verify --deep --strict "$DEST"
if ! diff -qr "$LAUNCHER" "$LAUNCHER_DEST" >/dev/null 2>&1; then
  rm -rf "$LAUNCHER_DEST"
  cp -R "$LAUNCHER" "$LAUNCHER_DEST"
fi
codesign --verify --strict "$LAUNCHER_DEST"
if "$first_install"; then
  shortcut="$HOME/Desktop/小小GPT美化工坊.app"
  if [ ! -e "$shortcut" ] && [ ! -L "$shortcut" ]; then
    ln -s "$DEST" "$shortcut"
  fi
fi
printf '已安装 小小GPT美化工坊 v%s (build %s)\n%s\n%s\n' "$APP_VERSION" "$APP_BUILD" "$DEST" "$LAUNCHER_DEST"

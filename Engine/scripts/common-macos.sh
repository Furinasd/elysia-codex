#!/bin/bash
set -euo pipefail
umask 077
export PATH=/usr/bin:/bin:/usr/sbin:/sbin
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
INJECTOR="$SCRIPT_DIR/injector.mjs"
STATE_ROOT="$HOME/Library/Application Support/QingyuThemeStudio"
SKIN_VERSION="3.0.2"
fail() { printf '%s\n' "$*" >&2; exit 1; }

prepare_runtime() {
  local candidate team='anchor apple generic and certificate leaf[subject.OU] = "2DC432GLL2"'
  for candidate in /Applications/ChatGPT.app /Applications/Codex.app "$HOME/Applications/ChatGPT.app" "$HOME/Applications/Codex.app"; do
    [ -f "$candidate/Contents/Info.plist" ] || continue
    [ "$(/usr/bin/plutil -extract CFBundleIdentifier raw -o - "$candidate/Contents/Info.plist")" = com.openai.codex ] || continue
    CODEX_BUNDLE="$candidate"
    break
  done
  [ -n "${CODEX_BUNDLE:-}" ] || fail "没有找到官方 Codex 客户端"
  /usr/bin/codesign --verify --deep --strict -R="$team and identifier \"com.openai.codex\"" "$CODEX_BUNDLE" || fail "官方客户端签名验证失败"
  local executable
  executable="$(/usr/bin/plutil -extract CFBundleExecutable raw -o - "$CODEX_BUNDLE/Contents/Info.plist")"
  CODEX_EXE="$CODEX_BUNDLE/Contents/MacOS/$executable"
  NODE="$CODEX_BUNDLE/Contents/Resources/cua_node/bin/node"
  /usr/bin/codesign --verify --strict -R="$team" "$NODE" || fail "官方 Node 运行时签名验证失败"
  [ ! -L "$STATE_ROOT" ] || fail "主题设置目录不可为符号链接"
  mkdir -p "$STATE_ROOT"
  chmod 700 "$STATE_ROOT"
}

node_env() {
  /usr/bin/env -i HOME="$HOME" PATH="$PATH" LANG="${LANG:-en_US.UTF-8}" "$@"
}

owner_running() {
  # lockf holds this lock for the lifetime of the pipe owner. No saved PID
  # is ever signalled. A stale state file cannot make an unrelated PID a target.
  ! /usr/bin/lockf -s -k -t 0 "$STATE_ROOT/pipe-owner.lock" /usr/bin/true
}
control() {
  /usr/bin/lockf -k -t 90 "$STATE_ROOT/pipe-control.lock" /usr/bin/env -i \
    HOME="$HOME" PATH="$PATH" LANG="${LANG:-en_US.UTF-8}" "$NODE" "$INJECTOR" --request "$1"
}

codex_commands() {
  /bin/ps -axww -o command= | /usr/bin/awk -v exe="$CODEX_EXE" '
    {sub(/^[[:space:]]+/, "")}
    $0 == exe || index($0, exe " ") == 1 {print}
  '
}
codex_running() { [ -n "$(codex_commands)" ]; }

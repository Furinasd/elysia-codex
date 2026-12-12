#!/bin/bash
set -euo pipefail
. "$(cd "$(dirname "$0")" && pwd -P)/common-macos.sh"
prompt=false
restart=false
case "${1:-}" in
  "") ;;
  --prompt-restart) prompt=true; shift ;;
  --restart-existing) restart=true; shift ;;
  *) fail "未知启动参数：$1" ;;
esac
[ "$#" -eq 0 ] || fail "启动参数过多"
prepare_runtime
helper="$SCRIPT_DIR/../../../Helpers/CodexProcess"
[ -x "$helper" ] || fail "请使用完整构建的美化工坊启动"
# A running owner pins its renderer and style sources at startup.
if ! "$restart" && owner_running && [ "$(/usr/bin/plutil -extract skinVersion raw -o - "$STATE_ROOT/state.json" 2>/dev/null)" = "$SKIN_VERSION" ]; then
  control apply
  printf '已在隔离会话应用主题。\n'
  exit 0
fi

if codex_running; then
  old_ports="$(codex_commands | /usr/bin/sed -nE 's/.* --remote-debugging-port=([0-9]+)( .*|$)/\1/p')"
  if "$prompt"; then
    # The studio owns the confirmation sheet. Only its affirmative response
    # re-enters with --restart-existing, repeating the signature checks.
    "$helper" --check "$CODEX_EXE"
    exit 75
  elif "$restart"; then
    "$helper" --restart-existing "$CODEX_EXE"
  else
    fail "请先正常退出当前 Codex，再应用主题"
  fi
  for ((i=0; i<80; i++)); do codex_running || break; /bin/sleep 0.25; done
  if codex_running; then fail "Codex 仍有未关闭的窗口，请正常退出后重试"; fi
  for port in $old_ports; do
    if /usr/sbin/lsof -nP -iTCP:"$port" -sTCP:LISTEN -t >/dev/null 2>&1; then
      fail "旧版调试端口仍在监听，迁移已停止"
    fi
  done
else
  "$helper" --check "$CODEX_EXE"
fi
# The client can exit just before the old owner releases its descriptors and lock.
for ((i=0; i<40; i++)); do owner_running || break; /bin/sleep 0.1; done
if owner_running; then fail "前一版工坊尚未结束，请稍后重试"; fi
# Retire our former launchd registration only after the old client has exited.
# This prevents an old loopback watcher from continuing in the background.
/bin/launchctl remove com.rubiadragon.qingyu-theme-studio.injector >/dev/null 2>&1 || true
launch_id="$(/usr/bin/uuidgen)"
/usr/bin/nohup /usr/bin/lockf -s -k -t 0 "$STATE_ROOT/pipe-owner.lock" \
  /usr/bin/env -i HOME="$HOME" PATH="$PATH" LANG="${LANG:-en_US.UTF-8}" ELYSIA_LAUNCH_ID="$launch_id" \
  "$NODE" --disable-sigusr1 "$INJECTOR" --pipe-owner "$CODEX_EXE" \
  </dev/null >>"$STATE_ROOT/pipe-engine.log" 2>&1 &
node_env "$NODE" "$INJECTOR" --wait-start "$launch_id"
printf '主题已经通过隔离管道应用。\n'

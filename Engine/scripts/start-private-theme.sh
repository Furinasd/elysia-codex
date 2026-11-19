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
if owner_running; then
  control apply
  printf '已在隔离会话应用主题。\n'
  exit 0
fi

if codex_running; then
  old_ports="$(codex_commands | /usr/bin/sed -nE 's/.* --remote-debugging-port=([0-9]+)( .*|$)/\1/p')"
  if "$prompt"; then
    /usr/bin/osascript -e 'display dialog "需要正常退出并重开 Codex，才能建立仅由工坊持有的主题管道。请先保存当前工作。" buttons {"取消", "重启并应用"} default button "取消" cancel button "取消" with title "小小GPT美化工坊"' >/dev/null || fail "已取消启动"
    restart=true
  fi
  "$restart" || fail "请先正常退出当前 Codex，再应用主题"
  /usr/bin/osascript -e 'tell application id "com.openai.codex" to quit' || fail "无法正常退出 Codex"
  for ((i=0; i<80; i++)); do codex_running || break; /bin/sleep 0.25; done
  if codex_running; then fail "Codex 仍有未关闭的窗口，请正常退出后重试"; fi
  for port in $old_ports; do
    if /usr/sbin/lsof -nP -iTCP:"$port" -sTCP:LISTEN -t >/dev/null 2>&1; then
      fail "旧版调试端口仍在监听，迁移已停止"
    fi
  done
fi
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

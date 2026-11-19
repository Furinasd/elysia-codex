#!/bin/bash
set -euo pipefail
. "$(cd "$(dirname "$0")" && pwd -P)/common-macos.sh"
[ "$#" -eq 0 ] || fail "暂停操作不接受连接参数"
prepare_runtime
if owner_running; then
  control pause
  printf '主题已暂停，Codex 保持运行。\n'
elif codex_running; then
  fail "当前 Codex 由其他方式启动，请从工坊重新应用后再暂停"
else
  printf 'Codex 当前未运行。\n'
fi

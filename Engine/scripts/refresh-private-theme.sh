#!/bin/bash
set -euo pipefail
. "$(cd "$(dirname "$0")" && pwd -P)/common-macos.sh"
[ "$#" -eq 0 ] || fail "刷新操作不接受连接参数"
prepare_runtime
owner_running || fail "请从工坊重新应用主题以建立隔离会话"
control apply
printf '主题已刷新。\n'

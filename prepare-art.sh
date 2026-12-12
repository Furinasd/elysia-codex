#!/bin/bash
# Materialize only the documented artwork from the exact upstream revision.
set -euo pipefail
cd "$(dirname "$0")"
revision=a4ace7836ae9a5d3ad23a73724f509ad5eb68695
missing=()
members=()
while read -r digest asset; do
  if [ ! -f "$asset" ]; then
    missing+=("$asset")
    members+=("xiaoxiao-gpt-theme-studio-$revision/$asset")
  fi
done < upstream-art.sha256
if (( ${#missing[@]} )); then
  staging="$(mktemp -d "${TMPDIR:-/tmp}/elysia-codex-art.XXXXXX")"
  trap 'rm -rf "$staging"' EXIT
  /usr/bin/curl --fail --show-error --silent --location --proto '=https' \
    "https://codeload.github.com/Rubiadragon/xiaoxiao-gpt-theme-studio/tar.gz/$revision" -o "$staging/source.tgz"
  /usr/bin/tar -xzf "$staging/source.tgz" -C "$staging" "${members[@]}"
  base="$staging/xiaoxiao-gpt-theme-studio-$revision"
  for asset in "${missing[@]}"; do
    expected="$(awk -v target="$asset" '$2 == target {print $1}' upstream-art.sha256)"
    actual="$(shasum -a 256 "$base/$asset" | cut -d ' ' -f 1)"
    [ "$expected" = "$actual" ] || { echo "素材校验失败 $asset" >&2; exit 1; }
  done
  for asset in "${missing[@]}"; do
    mkdir -p "$(dirname "$asset")"
    cp "$base/$asset" "$asset"
  done
fi
/usr/bin/shasum -a 256 -c upstream-art.sha256 >/dev/null

# Verify tracked 5.x artwork, chimes and font independently of upstream.
/usr/bin/shasum -a 256 -c elysia-v5.sha256 >/dev/null

#!/bin/bash
# One-time local identity for people who build the studio on their own Mac.
set -euo pipefail
umask 077
name='Elysia Theme Studio Local Signing'
keychain="$HOME/Library/Keychains/login.keychain-db"
if /usr/bin/security find-certificate -c "$name" "$keychain" >/dev/null 2>&1; then
  echo "登录钥匙串已有 ${name}；请复用原证书和私钥。"
  exit 0
fi

work="$(mktemp -d "${TMPDIR:-/tmp}/elysia-signing.XXXXXX")"
trap 'rm -rf "$work"' EXIT
# Keep the temporary key encrypted until it is imported into the login keychain.
export ELYSIA_IMPORT_PASS
ELYSIA_IMPORT_PASS="$(/usr/bin/openssl rand -hex 32)"
cat > "$work/cert.cnf" <<CONF
[req]
prompt = no
distinguished_name = subject
x509_extensions = usage
[subject]
CN = $name
[usage]
basicConstraints = critical,CA:FALSE
keyUsage = critical,digitalSignature
extendedKeyUsage = critical,codeSigning
CONF
/usr/bin/openssl req -new -x509 -newkey rsa:3072 -sha256 -days 3650 \
  -config "$work/cert.cnf" -passout env:ELYSIA_IMPORT_PASS \
  -keyout "$work/key.pem" -out "$work/cert.pem"
/usr/bin/openssl pkcs12 -export -name "$name" -in "$work/cert.pem" \
  -inkey "$work/key.pem" -passin env:ELYSIA_IMPORT_PASS \
  -passout env:ELYSIA_IMPORT_PASS -out "$work/identity.p12"
/usr/bin/security import "$work/identity.p12" -k "$keychain" -P "$ELYSIA_IMPORT_PASS" \
  -x -T /usr/bin/codesign

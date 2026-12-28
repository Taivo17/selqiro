#!/bin/bash
# Test-only origin. Create a fresh key in the owner's private tmpfs directory.
set -euo pipefail
umask 077
test "$#" = 0
test "$(id -u):$(id -g)" = 12010:12010
test "$(ls /sys/class/net)" = lo
mkdir -m 0700 /tmp/key-owner
cd /tmp/key-owner
openssl req -new -x509 -newkey rsa:2048 -sha256 -nodes -days 1 \
  -subj '/CN=shop.example.com' -addext 'subjectAltName=DNS:shop.example.com' \
  -addext 'extendedKeyUsage=serverAuth' -keyout test.pem -out public.pem 2>/dev/null
test "$(stat -c '%u:%a' test.pem)" = 12010:600
test "$(stat -c '%u:%a' public.pem)" = 12010:600
# Publish only the re-encoded certificate. Never replace an existing path.
openssl x509 -in public.pem -outform PEM -out ca.pem
chmod 0444 ca.pem
ln -T ca.pem /tmp/fixture-ca.pem
echo OK

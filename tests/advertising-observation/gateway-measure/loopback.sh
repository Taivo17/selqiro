#!/bin/bash
# Test-only setup in the newly created, verified network=none namespace.
# No role has started and neither credentials nor a database exist yet.
set -euo pipefail
export LC_ALL=C
trap 'echo "LOOPBACK_STOP line=$LINENO" >&2' ERR
test "$#" = 0
test "$(ls /sys/class/net)" = lo
test "$(cat /proc/sys/net/ipv4/ip_unprivileged_port_start)" -le 443
grep -Eq '^NoNewPrivs:[[:space:]]+1$' /proc/self/status
for field in CapEff CapPrm CapBnd; do
    grep -Eq "^$field:[[:space:]]+0*1000$" /proc/self/status
done
# Only move the local lookup in a fresh namespace with the stock rule order.
test "$(ip -4 rule show | awk -F: '{print $1}' | xargs)" = '0 32766 32767'
ip -4 route get 127.0.0.2 uid 12002 | grep -qw lo
ip -4 rule add pref 100 lookup local
ip -4 rule add pref 10 to 127.0.0.1/32 uidrange 12002-12002 lookup local
ip -4 rule add pref 20 uidrange 12001-12004 prohibit
ip -4 rule del pref 0 lookup local
test "$(ip -4 rule show | awk -F: '{print $1}' | xargs)" = '10 20 100 32766 32767'

# No packets. Validate the decision for the opener and the control UID.
ip -4 route get 127.0.0.1 uid 12002 | grep -qw lo
ip -4 route get 127.0.0.2 uid 12011 | grep -qw lo
if error=$(ip -4 route get 127.0.0.2 uid 12002 2>&1); then exit 71; fi
grep -Fq 'Permission denied' <<< "$error"
echo 'LOOPBACK_READY'

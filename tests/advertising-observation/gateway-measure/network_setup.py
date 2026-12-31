"""Fixed setup for one new network=none namespace. No role is running."""
# This uses only the existing setup container's NET_ADMIN capability.
# Do not install a tool, change any filter, or export kernel table names.
# The separate IPv6 denials take precedence over ::1 even if socket
# filtering were to fail. The four IPv4 roles retain their original rules.
SETUP = r"""
set -euo pipefail
export LC_ALL=C
trap 'exit $((80+LINENO))' ERR
/bin/bash /opt/fixture/loopback.sh
test "$(ip -6 rule show | awk -F: '{print $1}' | xargs)" = '0 32766'
ip -6 rule add pref 100 lookup local
ip -6 rule add pref 20 uidrange 12001-12004 prohibit
ip -6 rule add pref 40 uidrange 12012-12012 prohibit
ip -6 rule del pref 0 lookup local
test "$(ip -6 rule show | awk -F: '{print $1}' | xargs)" = '20 40 100 32766'
# Route lookup only. No IPv6 packet is sent.
ip -6 route get ::1 uid 12011 | grep -qw lo
for uid in 12001 12002 12003 12004 12012; do
    if err=$(ip -6 route get ::1 uid "$uid" 2>&1); then exit 71; fi
    grep -Fq 'Permission denied' <<< "$err"
done
exec /usr/bin/python3 -IB - <<'PY'
import os
import socket
import struct
from pathlib import Path


def check(ok,code):
    if not ok:
        raise SystemExit(code)


# Verify the legacy table registry for each family. A missing proc file
# must be corroborated by the absence of the module in two kernel lists.
names = set(os.listdir('/proc/self/net'))
modules = set(os.listdir('/sys/module'))
loaded = {line.split()[0] for line in Path('/proc/modules').read_text().splitlines()}
for mod in ('ip_tables','ip6_tables'):
    name = mod+'_names'
    if name in names:
        check((Path('/proc/self/net')/name).read_bytes() == b'',70)
    else:
        check(mod not in modules and mod not in loaded,71)

# Linux UAPI. Ask for the complete nftables table dump (all families).
# Only a single, complete, uninterrupted empty dump is admissible.
NETLINK_NETFILTER = 12
GET_TABLE = (10 << 8) | 1
REQUEST_DUMP = 0x301
seq = 1
with socket.socket(socket.AF_NETLINK,socket.SOCK_RAW,NETLINK_NETFILTER) as channel:
    channel.settimeout(2)
    channel.bind((0,0))
    port = channel.getsockname()[0]
    request = struct.pack('=IHHIII',20,GET_TABLE,REQUEST_DUMP,seq,port,0)
    check(channel.sendto(request,(0,0)) == len(request),72)
    data,ancillary,flags,sender = channel.recvmsg(65536)
    check(sender == (0,0) and not flags and not ancillary and len(data)==20,73)
    check(struct.unpack('=IHHIIi',data)==(20,3,2,seq,port,0),74)
print('FILTER_EMPTY '+os.readlink('/proc/self/ns/net'))
PY
"""

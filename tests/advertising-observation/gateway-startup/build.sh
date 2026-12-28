#!/bin/bash
# Called offline in the image build and in the local compilation check.
set -euo pipefail
test "$#" = 1
out=$1
cd "$(dirname "$0")"
ccopts=(-std=c11 -O2 -Wall -Wextra -Werror -Wl,-z,now,-z,relro,-z,noexecstack)
addon() { cc "${ccopts[@]}" -fPIC -shared "$@"; }
for uid in 12001 12002 12003 12004; do
  dir="$out/$uid"
  mkdir -p "$dir"
  cp worker.cjs "$dir/"
  cc "${ccopts[@]}" -DROLE="$uid" -fPIE -pie probe.c -o "$dir/start"
  if [[ $uid != 12002 ]]; then
    addon -DPOST_LOCK probe.c -o "$dir/post.node"
  fi
done
addon -DSELQIRO_SPLIT_BROKER ../gateway/firewall.c -o "$out/12001/guard.node"
cc "${ccopts[@]}" -fPIE -pie '-DNODE_BINARY="/usr/local/bin/node"' \
  '-DOPENER_FILE="/roles/12002/worker.cjs"' ../gateway-split/opener-guard.c -o "$out/12002/guard"
addon ../gateway/firewall.c -o "$out/12003/guard.node"
addon ../isolation/lockdown.c -o "$out/12004/guard.node"

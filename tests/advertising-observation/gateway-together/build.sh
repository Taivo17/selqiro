#!/bin/bash
# Add test-only launchers and checks to the previous, precompiled role image.
set -euo pipefail
out=$1
cd "$(dirname "$0")"
flags=(-std=c11 -O2 -Wall -Wextra -Werror -Wl,-z,now,-z,relro,-z,noexecstack)
for uid in 12001 12002 12003 12004; do
  dir="$out/$uid"
  test -x "$dir/start"
  cc "${flags[@]}" -DROLE="$uid" -fPIE -pie start.c -o "$dir/join"
  install -m 0444 worker.cjs "$dir/worker.cjs"
  if [[ "$uid" != 12002 ]]; then
    cc "${flags[@]}" -DROLE="$uid" -fPIC -shared link.c -o "$dir/link.node"
  fi
done
install -m 0444 transport.cjs "$out/12003/transport.cjs"
# Stage only the pure inspection function. Strip types and the Next.js import
# marker without changing inspection rules or adding loader dependencies.
node - "$out/12004/landing.cjs" <<'JS'
const fs=require('node:fs');
const {stripTypeScriptTypes}=require('node:module');
const src=fs.readFileSync('../landing.ts','utf8');
if (!src.startsWith('import "server-only";\n')) process.exit(1);
const js=stripTypeScriptTypes(src.slice(src.indexOf('\n')+1))
  .replace(/^export /gm,'');
fs.writeFileSync(process.argv[2],js+'\nmodule.exports={assessLandingPage};\n',{flag:'wx',mode:0o444});
const {assessLandingPage}=require(process.argv[2]);
if(assessLandingPage(Buffer.from('<html><script>1</script></html>'))!=='active_content') process.exit(1);
JS

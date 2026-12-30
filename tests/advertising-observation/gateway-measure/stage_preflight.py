"""Build three startup rejections and a fixed direct control for the final host."""
import hashlib
from pathlib import Path
import sys


def pinned(path, digest):
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != digest:
        raise SystemExit('unexpected preflight input')
    return data.decode('utf-8')


def replace(source, old, new):
    if source.count(old) != 1:
        raise SystemExit('ambiguous preflight anchor')
    return source.replace(old, new)


def write(path, source):
    with path.open('x', encoding='utf-8') as out:
        out.write(source)


def worker(source, case):
    # Preserve the ordinary readiness path. An unexpected ALL_LOCKED or a
    # missing rejection fails the test. The controller never sends G here.
    # Wait for the analyzer's startup byte before closing its channel.
    source += """
function recordRejection() {
  if(role!==12003) fail();
  expect(4,'R');
  send(1,'PRECHECK_REJECT cause=%s\\n');
}
""" % case
    if case == 'missing_guard':
        return replace(source, """  const install=require('./guard.node');
  if(install(0)!==true) fail();""", """  let install;
  try { install=require('./guard.node'); }
  catch(error) {
    if(error.code==='MODULE_NOT_FOUND' &&
       error.message.split('\\n')[0]==="Cannot find module './guard.node'") recordRejection();
    throw error;
  }
  if(install(0)!==true) fail();""")
    if case == 'bad_env':
        return replace(source, "process.env.TZ!=='UTC') fail();", """process.env.TZ!=='UTC') {
  if(process.getgid()===role && process.cwd()==='/roles/'+role &&
     Object.keys(process.env).sort().join(',')==='LANG,TZ' &&
     process.env.LANG==='C' && process.env.TZ==='GMT') recordRejection();
  fail();
}""")
    # The original filter and native denial probes must both succeed.
    # Only the returned self-check status is changed in this copy.
    source = replace(source, "  if(install(0)!==true) fail();", """  const native=link;
  link={verify(){ if(native.verify()!==1) fail(); return 0; }};
  if(install(0)!==true) fail();""")
    return replace(source, "if(link.verify()!==1) fail();",
                   "if(link.verify()!==1) { recordRejection(); fail(); }")


def stage(folder):
    launcher = pinned(folder/'start.c', 'acf74fa41ab21d0ef53d8d56039a7ff5484319027a58cd9206be1767689b0ebd')
    instrumented = pinned(folder/'worker.cjs', '2a9b2f7d79aa416ced866cecd5863504aa95024af5426f1ccabe9fddc13aa2dc')
    transport = pinned(folder/'transport.cjs', '9454e0f575efe58e0c0fe2f18cadcdc4141bb6b762140d0428f0e9ec37ba3b23')
    # C4 uses the normal TLS verifier, worker, guard and one-socket transport.
    # Only the constant used for SNI, identity checks and HTTP Host differs.
    write(folder/'final_transport.cjs', replace(transport, "const host='shop.example.com';",
                                                "const host='other.example.com';"))
    for case in ('missing_guard', 'bad_env', 'failed_check', 'final_direct'):
        start = replace(launcher, '"--max-semi-space-size=16",ROLE_DIR "/worker.cjs"',
                        f'"--max-semi-space-size=16",ROLE_DIR "/{case}/worker.cjs"')
        if case == 'bad_env':
            start = replace(start, '"TZ=UTC"', '"TZ=GMT"')
        write(folder/(case+'.c'), start)
        write(folder/(case+'.cjs'), instrumented if case == 'final_direct' else worker(instrumented, case))
    write(folder/'preflight_build.sh', BUILD)


BUILD = r'''#!/bin/bash
set -euo pipefail
dir="$1/12003"
cd "$(dirname "$0")"
for case in missing_guard bad_env failed_check final_direct; do
  cc -std=c11 -O2 -Wall -Wextra -Werror -Wl,-z,now,-z,relro,-z,noexecstack \
    -DROLE=12003 -fPIE -pie "$case.c" -o "$dir/join_$case"
  chmod 0555 "$dir/join_$case"
  sub="$dir/$case"
  mkdir -m 0755 "$sub"
  node --check "$case.cjs"
  install -m 0444 "$case.cjs" "$sub/worker.cjs"
  ln -s ../link.node "$sub/link.node"
  if [[ "$case" == final_direct ]]; then
    cmp "$dir/worker.cjs" "$sub/worker.cjs"
    node --check final_transport.cjs
    install -m 0444 final_transport.cjs "$sub/transport.cjs"
    ln -s ../redirect-policy.cjs "$sub/redirect-policy.cjs"
    ln -s ../redirect_evidence.cjs "$sub/redirect_evidence.cjs"
  else
    ln -s ../transport.cjs "$sub/transport.cjs"
  fi
  if [[ "$case" == missing_guard ]]; then
    test ! -e "$sub/guard.node" && test ! -L "$sub/guard.node" || exit 1
  else
    ln -s ../guard.node "$sub/guard.node"
  fi
  chmod 0555 "$sub"
done
'''


if __name__ == '__main__':
    stage(Path(sys.argv[1]))

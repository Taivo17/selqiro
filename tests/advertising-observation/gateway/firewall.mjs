// Compile separate gateway and split-broker filters for disposable test processes.
// No host-wide policy changes. Neither artifact is loaded by the application.
import {spawnSync} from 'node:child_process';
import {openSync,closeSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';

export function compileFirewall(directory,{broker=false}={}) {
  if (process.platform !== 'linux' || process.arch !== 'x64' || !process.versions.node.startsWith('24.'))
    throw Error('unsupported_gateway_runtime');
  const result = spawnSync('/usr/bin/cc', [
    '-std=c11','-O2','-Wall','-Wextra','-Werror','-fPIC','-shared',
    '-Wl,-z,now,-z,relro,-z,noexecstack',
    ...(broker ? ['-DSELQIRO_SPLIT_BROKER'] : []),
    join(import.meta.dirname,'firewall.c'),'-o',broker ? 'broker-firewall.node' : 'gateway-firewall.node',
  ], {
    cwd:directory,env:{PATH:'/usr/bin:/bin',LANG:'C',TMPDIR:directory},
    stdio:'ignore',timeout:15000,killSignal:'SIGKILL',
  });
  if (result.error || result.status !== 0) throw Error('gateway_firewall_build_failed');
}

export function installFirewall(directory, analyzerPid = 0) {
  if (!process.connected || process.cwd() !== directory || !Number.isInteger(analyzerPid) ||
    analyzerPid < 0 || analyzerPid === 1 || analyzerPid > 2147483647) throw Error('invalid_gateway_context');
  const path = join(directory,'gateway-firewall.node');
  const install = createRequire(import.meta.url)(path);
  if (typeof install !== 'function' || install(analyzerPid) !== true) throw Error('gateway_firewall_failed');
  // Also verify from JS that a previously accessible file is now blocked.
  try {closeSync(openSync(path,'r'));} catch (error) {
    if (error.code === 'EPERM') return true;
  }
  throw Error('gateway_firewall_missing');
}

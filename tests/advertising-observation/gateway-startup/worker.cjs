// Static startup test only. No job, site, grant, credentials or IPC.
'use strict';
const fs = require('node:fs');
const role = process.getuid();
if (role !== process.getgid() || process.cwd() !== '/roles/'+role ||
    Object.keys(process.env).sort().join(',') !== 'LANG,TZ' ||
    process.env.LANG !== 'C' || process.env.TZ !== 'UTC') process.exit(52);

if (role === 12002) {
  // The unmodified opener guard has installed Landlock and seccomp before Node.
  if (!process.permission || process.permission.has('child') || process.permission.has('fs.write') ||
      process.permission.has('fs.read','/') || process.argv[2] !== '18443') process.exit(53);
  for (const name of ['/tmp/key-owner/test.pem','/tmp/db-owner/data','/tmp/db-owner/data/PG_VERSION']) {
    try { fs.openSync(name,'r'); process.exit(54); }
    catch (e) { if (e.code !== 'ERR_ACCESS_DENIED') process.exit(54); }
  }
  const {createConnection} = require('node:net');
  const {once} = require('node:events');
  async function denied(options,code) {
    let sock;
    try {
      sock = createConnection(options);
      await once(sock,'connect',{signal:AbortSignal.timeout(1500)});
      process.exit(55);
    } catch (e) { if (e.code !== code) process.exit(55); }
    finally { sock?.destroy(); }
  }
  (async () => {
    await denied({path:'/tmp/db-owner/.s.PGSQL.5432'},'EPERM');
    await denied({host:'127.0.0.1',family:4,port:5432},'EACCES');
    fs.writeSync(1,'POST files=ERR_ACCESS_DENIED unix=EPERM tcp=EACCES\n');
  })().catch(()=>process.exit(56));
} else {
  const after = require('./post.node');
  // No children to signal or transfer handles to. The fixture reserves no IPC.
  const install = require('./guard.node');
  if (role === 12001) {
    if (install(process.pid,4,5) !== true) process.exit(57);
  } else if (role === 12003) {
    if (install(0) !== true) process.exit(57);
  } else if (role !== 12004) process.exit(57);
  // Analyzer lockdown runs inside its Node-API initializer on require().
  after();
  process.exit(58);
}

// Fresh disposable native PostgreSQL only. No hosted database or provider calls.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const runtime=process.env.SELQIRO_TEST_RUNTIME;
assert(runtime&&path.isAbsolute(runtime),'explicit local test runtime required');
assert(process.env.SELQIRO_HORSE_READONLY_CONTRACT&&path.isAbsolute(process.env.SELQIRO_HORSE_READONLY_CONTRACT),
 'explicit expanded read-only contract directory required');
assert(process.env.SELQIRO_HORSE_NATIVE_REPORT&&path.isAbsolute(process.env.SELQIRO_HORSE_NATIVE_REPORT),
 'explicit native proof output path required');
const bin=process.env.SELQIRO_PG_BIN||path.join(runtime,'node_modules/@embedded-postgres/linux-x64/native/bin');
const work=fs.mkdtempSync(path.join(os.tmpdir(),'selqiro-horse-optimization-'));
const data=path.join(work,'data'),port=57641;
const run=(name,args)=>{const r=spawnSync(path.join(bin,name),args,{encoding:'utf8',timeout:30000});
 assert.equal(r.status,0,r.stderr+r.stdout);return r.stdout.trim();};
let started=false;
try{
 assert.equal(run('postgres',['--version']),'postgres (PostgreSQL) 17.6');
 run('initdb',['-D',data,'-A','trust','-U','postgres','--no-locale','--encoding=UTF8']);
 run('pg_ctl',['-D',data,'-l',path.join(work,'postgres.log'),'-o',`-p ${port} -c listen_addresses=127.0.0.1 -c unix_socket_directories=''`,'-w','start']);
 started=true;
 process.env.SELQIRO_ATOMIC_SOURCE_CLAIM_TEST_DATA=data;
 process.env.SELQIRO_ATOMIC_SOURCE_CLAIM_TEST_PORT=String(port);
 process.env.SELQIRO_PGLITE_MODULE=new URL('../../supabase/repairs/20261208_atomic_source_claim/tests/native-backend.mjs',import.meta.url).href;
 const child=spawnSync(process.execPath,[path.join(here,process.env.SELQIRO_HORSE_CATALOG_ONLY==='1'?'collect-catalog.mjs':'native.mjs')],
  {encoding:'utf8',env:process.env,timeout:120000,maxBuffer:2**20});
 fs.writeFileSync(path.join(work,'suite.stdout'),child.stdout||'');
 fs.writeFileSync(path.join(work,'suite.stderr'),child.stderr||'');
 process.stdout.write(child.stdout||'');process.stderr.write(child.stderr||'');
 assert.equal(child.status,0,'native suite failed; evidence retained in '+work);
}finally{
 if(started)run('pg_ctl',['-D',data,'-m','fast','-w','stop']);
 console.log('# '+JSON.stringify({work,cluster_stopped:started}));
}

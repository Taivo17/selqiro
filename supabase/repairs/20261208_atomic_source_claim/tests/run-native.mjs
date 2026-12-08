// Starts only a fresh local PostgreSQL 17.6 fixture, then always stops it.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const runtime=process.env.SELQIRO_TEST_RUNTIME;
assert(runtime&&path.isAbsolute(runtime),'explicit local test runtime required');
const bin=process.env.SELQIRO_PG_BIN||path.join(runtime,'node_modules/@embedded-postgres/linux-x64/native/bin');
const work=fs.mkdtempSync(path.join(process.env.SELQIRO_ATOMIC_SOURCE_CLAIM_TEST_WORK||os.tmpdir(),'selqiro-atomic-source-claim-'));
const data=path.join(work,'data'),port=57618;
const run=(name,args)=>{const r=spawnSync(path.join(bin,name),args,{encoding:'utf8',timeout:30000});
 assert.equal(r.status,0,r.stderr+r.stdout);return r.stdout.trim();};
let started=false;
try{
 assert.equal(run('postgres',['--version']),'postgres (PostgreSQL) 17.6');
 run('initdb',['-D',data,'-A','trust','-U','postgres','--no-locale','--encoding=UTF8']);
 run('pg_ctl',['-D',data,'-l',path.join(work,'postgres.log'),'-o',`-p ${port} -c listen_addresses=127.0.0.1 -c unix_socket_directories=''`,'-w','start']);
 started=true;
 process.env.SELQIRO_ATOMIC_SOURCE_CLAIM_TEST_DATA=data;process.env.SELQIRO_ATOMIC_SOURCE_CLAIM_TEST_PORT=String(port);
 process.env.SELQIRO_PGLITE_MODULE=new URL('./native-backend.mjs',import.meta.url).href;
 const child=spawnSync(process.execPath,[path.join(here,process.argv.includes('--catalog-only')?'catalog.mjs':'native.mjs'),...process.argv.slice(2)],
  {encoding:'utf8',env:process.env,timeout:120000,maxBuffer:2**20});
 fs.writeFileSync(path.join(work,'suite.stdout'),child.stdout||'');
 fs.writeFileSync(path.join(work,'suite.stderr'),child.stderr||'');
 process.stdout.write(child.stdout||'');process.stderr.write(child.stderr||'');
 assert.equal(child.status,0,'native suite failed; evidence retained in '+work);
}finally{
 if(started)run('pg_ctl',['-D',data,'-m','fast','-w','stop']);
 console.log(JSON.stringify({work,cluster_stopped:started}));
}

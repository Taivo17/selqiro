// Isolated PostgreSQL 17.6 only; no installation and no hosted connections.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {runtimeChecks} from './sql-runtime.mjs';
import {guardedInstall} from './sql-guards.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const require=createRequire(import.meta.url);
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const release=path.join(root,'supabase/releases/profile-following-v1');
const runtime=process.env.PROFILE_FOLLOWING_PG_RUNTIME || '/workspace/scratch/de90fa9e1734/work/test-runtime/node_modules';
const native=path.join(runtime,'@embedded-postgres/linux-x64/native/bin');
const {Client}=require(path.join(runtime,'pg'));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'profile-following-fixture-')); fs.chmodSync(dir,0o700);
const port=26447;const clients=[];let started=false;
const command=(bin,args)=>{const p=spawnSync(path.join(native,bin),args,{encoding:'utf8',timeout:30000,maxBuffer:2e6});assert.ifError(p.error);assert.equal(p.status,0,p.stderr+'\n'+p.stdout);return p;};
const connect=async(user='postgres')=>{const c=new Client({host:'127.0.0.1',port,user,database:'postgres',connectionTimeoutMillis:3000,query_timeout:15000}); await c.connect();clients.push(c);return c;};
const read=name=>fs.readFileSync(path.join(release,name),'utf8');
const jsonQuery=async(db,sql,params)=>{const r=await db.query(sql,params);const arr=Array.isArray(r)?r:[r]; const found=arr.flatMap(x=>x.rows||[]).filter(x=>Object.hasOwn(x,'result'));assert.equal(found.length,1);return found[0].result;};
try {
 command('initdb',['-D',dir+'/data','-U','fixture_bootstrap','-A','trust','--no-locale','--encoding=UTF8']);
 command('pg_ctl',['-D',dir+'/data','-l',dir+'/server.log','-o',"-k '' -h 127.0.0.1 -p "+port,'-w','start']);started=true;
 const bootstrap=await connect('fixture_bootstrap');
 await bootstrap.query('CREATE ROLE postgres LOGIN SUPERUSER BYPASSRLS CREATEDB CREATEROLE;ALTER DATABASE postgres OWNER TO postgres;');
 const db=await connect();
 await db.query(fs.readFileSync(path.join(root,'tests/profile-following-v1/sql-fixture.sql'),'utf8'));
 await db.query('GRANT anon,authenticated,service_role TO postgres;ALTER ROLE postgres NOSUPERUSER BYPASSRLS CREATEROLE;');
 assert.equal((await db.query("SELECT rolsuper FROM pg_roles WHERE rolname='postgres'")).rows[0].rolsuper,false);
 console.log('Synthetic accepted catalog fixture loaded; postgres is non-superuser.');
 const query=read('accepted-catalog-query.sql').trim().replace(/;$/,'');
 const projection=read('baseline-projection.sql').trim().replace(/;$/,'');
 const actual=await jsonQuery(db,'SET search_path=pg_catalog; WITH observed AS ('+query+'), projected AS (SELECT o.result AS observed FROM observed o) '+projection+' FROM projected;');
 const capture=process.argv[2]==='--capture';
 let expected;
 if(capture){
  const raw=fs.readFileSync(process.argv[3]);
  assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),'2a2da7dc59dfb6c58a1ca326b7d8bde663e8d045a054194f6247d65b9ab2592d');
  const accepted=JSON.parse(raw).catalog;
  expected=await jsonQuery(db,`WITH projected AS (SELECT $1::jsonb AS observed) ${projection} FROM projected;`,[accepted]);
  fs.writeFileSync(path.join(release,'baseline-before.json'),JSON.stringify(expected,null,2)+'\n');
 }else expected=JSON.parse(read('baseline-before.json'));
 assert.deepEqual(actual,expected,'synthetic schema must match accepted metadata projection');
 const checks=[];
 const changes=['01-state.sql','02-context.sql','03-rpc.sql','04-retire.sql'].map(read).join('\n');
 if(capture)await db.query('BEGIN;'+changes+'COMMIT;');
 else await guardedInstall({db,read,jsonQuery,checks});
 const after=await jsonQuery(db,'SET search_path=pg_catalog; WITH observed AS ('+query+'), projected AS (SELECT o.result AS observed FROM observed o) '+projection+' FROM projected;');
 const installed=await jsonQuery(db,read('new-catalog-query.sql'));
 if(capture){
  fs.writeFileSync(path.join(release,'baseline-after.json'),JSON.stringify(after,null,2)+'\n');
  fs.writeFileSync(path.join(release,'installed-catalog.json'),JSON.stringify(installed,null,2)+'\n');
  const hash=async j=>await jsonQuery(db,"SELECT to_jsonb(encode(sha256(convert_to($1::jsonb::text,'UTF8')),'hex')) AS result",[j]);
  fs.writeFileSync(path.join(release,'catalog-pins.json'),JSON.stringify({baseline_sha256:await hash(expected),retired_sha256:await hash(after),installed_sha256:await hash(installed)},null,2)+'\n');
 }else{
  assert.deepEqual(after,JSON.parse(read('baseline-after.json')));
  assert.deepEqual(installed,JSON.parse(read('installed-catalog.json')));
 }
 console.log('Exact baseline projection and new/retired catalog captured.');
 await runtimeChecks({db,connect,checks});const proof={format:'selqiro-profile-following-sql-tests-v1',postgres:(await db.query('SHOW server_version')).rows[0].server_version,fixture_only:true,live_requests:0,concurrent_sessions:true,postgres_superuser:false,passed:true,check_count:checks.length,checks};
 console.log(JSON.stringify(proof,null,2));
 if(!capture)fs.writeFileSync(path.join(root,'tests/profile-following-v1/sql-proof.json'),JSON.stringify(proof,null,2)+'\n');
} finally {
 await Promise.allSettled(clients.map(c=>c.end()));
 if(started)command('pg_ctl',['-D',dir+'/data','-m','immediate','-w','stop']);
 assert(!fs.existsSync(dir+'/data/postmaster.pid'));
 console.log('Fixture stopped: '+dir);
}

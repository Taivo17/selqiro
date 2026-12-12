// Native PostgreSQL 17.6 fixture only. No hosted database or Storage requests.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {runtimeChecks} from './runtime.mjs';
const require=createRequire(import.meta.url), root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const release=path.join(root,'supabase/releases/profile-announcements-v1');
const runtime=process.env.PROFILE_ANNOUNCEMENTS_PG_RUNTIME || '/workspace/scratch/de90fa9e1734/work/test-runtime/node_modules';
const native=path.join(runtime,'@embedded-postgres/linux-x64/native/bin'), {Client}=require(path.join(runtime,'pg'));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'profile-announcements-fixture-'));fs.chmodSync(dir,0o700);
const port=26449,clients=[];let started=false;
const command=(bin,args)=>{const p=spawnSync(path.join(native,bin),args,{encoding:'utf8',timeout:30000,maxBuffer:2e6});assert.ifError(p.error);assert.equal(p.status,0,p.stderr+'\n'+p.stdout);return p;};
const connect=async(user='postgres')=>{const c=new Client({host:'127.0.0.1',port,user,database:'postgres',connectionTimeoutMillis:3000,query_timeout:25000});await c.connect();clients.push(c);return c;};
const read=name=>fs.readFileSync(path.join(release,name),'utf8');
const jsonQuery=async(db,sql,params)=>{const r=await db.query(sql,params),arr=Array.isArray(r)?r:[r],found=arr.flatMap(x=>x.rows||[]).filter(x=>Object.hasOwn(x,'result'));assert.equal(found.length,1);return found[0].result;};
try {
 command('initdb',['-D',dir+'/data','-U','fixture_bootstrap','-A','trust','--no-locale','--encoding=UTF8']);
 command('pg_ctl',['-D',dir+'/data','-l',dir+'/server.log','-o',"-k '' -h 127.0.0.1 -p "+port,'-w','start']);started=true;
 const bootstrap=await connect('fixture_bootstrap');
 await bootstrap.query('CREATE ROLE postgres LOGIN SUPERUSER BYPASSRLS CREATEDB CREATEROLE;ALTER DATABASE postgres OWNER TO postgres;');
 const db=await connect();
 await db.query(fs.readFileSync(path.join(root,'tests/profile-following-v1/sql-fixture.sql'),'utf8'));
 await db.query(fs.readFileSync(path.join(root,'supabase/releases/profile-following-v1/changes.sql'),'utf8'));
 await db.query(fs.readFileSync(path.join(root,'tests/profile-announcements-v1/sql/storage-fixture.sql'),'utf8'));
 await db.query('GRANT anon,authenticated,service_role TO postgres;ALTER ROLE postgres NOSUPERUSER BYPASSRLS CREATEROLE;');
 assert.equal((await db.query("SELECT rolsuper FROM pg_roles WHERE rolname='postgres'")).rows[0].rolsuper,false);
 const following=await jsonQuery(db,fs.readFileSync(path.join(root,'supabase/releases/profile-following-v1/state-query.sql'),'utf8'));
 const followPins=JSON.parse(fs.readFileSync(path.join(root,'supabase/releases/profile-following-v1/catalog-pins.json')));
 assert.equal(following.baseline,followPins.retired_sha256);assert.equal(following.installed,followPins.installed_sha256);
 const checks=['accepted following catalog remains byte-for-byte unchanged'];
 const capture=process.argv.includes('--capture');
 const changes=['01-state.sql','02-context.sql','03-post-rpc.sql','04-photo-rpc.sql','05-cleanup-rpc.sql'].map(read).join('\n');
 const hash=async j=>await jsonQuery(db,"SELECT to_jsonb(encode(sha256(convert_to($1::jsonb::text,'UTF8')),'hex')) AS result",[j]);
 if(capture){
  const baseline=await jsonQuery(db,read('baseline-query.sql'));
  fs.writeFileSync(path.join(release,'baseline-catalog.json'),JSON.stringify(baseline,null,2)+'\n');
  await db.query('BEGIN;'+changes+'COMMIT;');
  const installed=await jsonQuery(db,read('new-catalog-query.sql'));
  fs.writeFileSync(path.join(release,'installed-catalog.json'),JSON.stringify(installed,null,2)+'\n');
  fs.writeFileSync(path.join(release,'catalog-pins.json'),JSON.stringify({baseline_sha256:await hash(baseline),installed_sha256:await hash(installed)},null,2)+'\n');
 }else if(process.argv.includes('--unguarded'))await db.query('BEGIN;'+changes+'COMMIT;');
 else {const {guardedInstall}=await import('./guards.mjs');const receipts=await guardedInstall({db,read,jsonQuery,checks});fs.writeFileSync(path.join(root,'tests/profile-announcements-v1/sql/receipts.json'),JSON.stringify(receipts,null,2)+'\n');}
 console.log('Announcement state/RPCs installed in isolated PG17.6 fixture.');
 await runtimeChecks({db,connect,checks});
 if(!capture&&!process.argv.includes('--unguarded')){const verified=await jsonQuery(db,read('verify.sql').replaceAll('__RUN_NONCE__','b'.repeat(32)));assert.equal(verified.state,'after');checks.push('installed guard remains valid after real fixture content and private objects exist');}
 const proof={format:'selqiro-profile-announcements-sql-tests-v1',postgres:(await db.query('SHOW server_version')).rows[0].server_version,fixture_only:true,live_requests:0,concurrent_sessions:true,postgres_superuser:false,passed:true,check_count:checks.length,checks};
 console.log(JSON.stringify(proof,null,2));
 if(!capture&&!process.argv.includes('--unguarded'))fs.writeFileSync(path.join(root,'tests/profile-announcements-v1/sql/proof.json'),JSON.stringify(proof,null,2)+'\n');
} finally {await Promise.allSettled(clients.map(c=>c.end()));if(started)command('pg_ctl',['-D',dir+'/data','-m','immediate','-w','stop']);assert(!fs.existsSync(dir+'/data/postmaster.pid'));console.log('Fixture stopped: '+dir);}

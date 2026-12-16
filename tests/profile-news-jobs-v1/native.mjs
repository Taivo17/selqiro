// Isolated native PG17.6; synthetic accounts only; no hosted requests.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import crypto from 'node:crypto';
import {root,fixture,install,provenance,modules,read} from './fixture.mjs';
import {seedBackfill,verifyBackfill} from './backfill.mjs';
import {checks as runtimeChecks} from './runtime.mjs';
const require=createRequire(import.meta.url);
const runtime=process.env.PROFILE_NEWS_PG_RUNTIME||path.join(root,'node_modules');
const bin=path.join(runtime,'@embedded-postgres/linux-x64/native/bin'),{Client}=require(path.join(runtime,'pg'));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'selqiro-news-jobs-'));fs.chmodSync(dir,0o700);
const port=26527,clients=[];let started=false;
const moduleHashes=()=>Object.fromEntries(modules.map(file=>[file,crypto.createHash('sha256').update(read('supabase/releases/profile-news-jobs-v1/'+file)).digest('hex')]));
const testedModuleHashes=moduleHashes();
const command=(name,args)=>{const r=spawnSync(path.join(bin,name),args,{encoding:'utf8',timeout:30000,maxBuffer:2e6});assert.ifError(r.error);assert.equal(r.status,0,r.stderr+'\n'+r.stdout);};
const connect=async(user='postgres')=>{const c=new Client({host:'127.0.0.1',port,user,database:'postgres',connectionTimeoutMillis:3000,query_timeout:25000});await c.connect();clients.push(c);return c;};
try{
 command('initdb',['-D',dir+'/data','-U','fixture_bootstrap','-A','trust','--no-locale','--encoding=UTF8']);
 command('pg_ctl',['-D',dir+'/data','-l',dir+'/server.log','-o',"-k '' -h 127.0.0.1 -p "+port,'-w','start']);started=true;
 const bootstrap=await connect('fixture_bootstrap');await bootstrap.query('CREATE ROLE postgres LOGIN SUPERUSER BYPASSRLS CREATEDB CREATEROLE;ALTER DATABASE postgres OWNER TO postgres;');
 const db=await connect();await fixture(db);await db.query('GRANT anon,authenticated,service_role TO postgres;ALTER ROLE postgres NOSUPERUSER BYPASSRLS CREATEROLE;');
 await seedBackfill(db);await install(db);const backfillCheck=await verifyBackfill(db);console.log('Native News SQL installed; running behavioral and concurrency checks.');
 const result=await runtimeChecks({db,connect});
 assert.deepEqual(moduleHashes(),testedModuleHashes,'SQL changed while native test was running');
 const proof={format:'selqiro-profile-news-jobs-native-proof-v1',passed:true,postgres:(await db.query('SHOW server_version')).rows[0].server_version,
  hosted_requests:0,fixture_only:true,non_superuser_install:true,checks:[backfillCheck,...result.checks],performance:result.performance,
  modules_sha256:testedModuleHashes,
  source_provenance:provenance,retained_subsystem_witnesses:['listing_price_tuple_valid_v1','horse_publication_private.has_current_publication','public_listing_search_document_v1','service publication writer transaction and Storage (actual finality/card predicates executed)','job publication actor/policy/write transaction (accepted mutate definition pinned; actual receipt/source predicates executed)'  ]};
 fs.writeFileSync(path.join(root,'tests/profile-news-jobs-v1/native-proof.json'),JSON.stringify(proof,null,2)+'\n');
 console.log(JSON.stringify(proof,null,2));
}finally{await Promise.allSettled(clients.map(c=>c.end()));if(started)command('pg_ctl',['-D',dir+'/data','-m','immediate','-w','stop']);assert(!fs.existsSync(dir+'/data/postmaster.pid'));}

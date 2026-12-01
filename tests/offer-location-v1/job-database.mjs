// Isolated native PostgreSQL only; accepted real job/profile SQL bodies, synthetic rows.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
if(!process.env.SELQIRO_PGLITE_MODULE?.startsWith('file:'))throw Error('local_native_postgres_adapter_required');
const {PGlite}=await import(process.env.SELQIRO_PGLITE_MODULE);
const report={format:'selqiro-offer-location-job-native-v1',production_accessed:false,synthetic_rows_only:true,tests:[],inputs:{}};
const inputs=['tests/offer-location-v1/job-fixture.py','tests/offer-location-v1/job-cases.sql',
 'supabase/releases/account-job-write-fence-v1/tests/fixture.sql','supabase/releases/account-job-write-fence-v1/account-availability.sql',
 'supabase/releases/account-job-write-fence-v1/mutate.sql','supabase/releases/profile-location-v1/changes.sql',
 'supabase/releases/offer-location-v1/01_common.sql','supabase/releases/offer-location-v1/04_job.sql'];
for(const name of inputs)report.inputs[name]=createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex');
const fixture=spawnSync('python3',['-I','-B',path.join(root,'tests/offer-location-v1/job-fixture.py')],{encoding:'utf8',timeout:10000});
if(fixture.status!==0)throw Error(fixture.stderr||'job_fixture_composition_failed');
const db=await PGlite.create();let failure;
try {
 const version=(await db.query('SHOW server_version')).rows[0].server_version;
 assert.match(version,/^17\.6(?:\s|$)/);report.postgres=version;report.fixture=db.nativeFixture;
 await db.exec(fixture.stdout);
 const cases=fs.readFileSync(path.join(root,'tests/offer-location-v1/job-cases.sql'),'utf8');
 await db.exec(cases);
 for(const [,name] of cases.matchAll(/RAISE NOTICE 'PASS ([^']+)'/g)) {
  report.tests.push({name,passed:true});console.log('PASS '+name);
 }
 await db.exec('BEGIN');
 try {
  await db.exec('SET LOCAL ROLE authenticated');
  const rows=(await db.query("SELECT public.get_my_job_with_location_v2('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000002',NULL) value")).rows;
  throw Error('missing_job_was_not_refused:'+rows.length);
 } catch(error) {assert.equal(error.code,'42501');}
 finally {await db.exec('ROLLBACK');}
 report.tests.push({name:'authenticated role enforces owner read and refuses missing job',passed:true});
 console.log('PASS authenticated role enforces owner read and refuses missing job');
 report.status='PASS';
} catch(error) {failure=error;report.status='FAIL';report.failure={message:error.message,code:error.code,detail:error.detail,where:error.where};}
finally {
 try {await db.close();report.stopped=true;} catch(error) {report.stopped=false;failure=failure??error;report.status='FAIL';}
 for(const name of inputs)assert.equal(createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex'),report.inputs[name],`input changed: ${name}`);
 if(process.env.SELQIRO_JOB_LOCATION_PROOF)fs.writeFileSync(process.env.SELQIRO_JOB_LOCATION_PROOF,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({status:report.status,groups:report.tests.length,postgres:report.postgres,stopped:report.stopped}));
}
if(failure)throw failure;

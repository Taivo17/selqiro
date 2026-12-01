// Compile the exact accepted listing/service declarations in a disposable native
// fixture. The result supplies source-derived expected metadata, never a claim
// of newly observed hosted state. The installer verifies the real state itself.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const base=await import('../../supabase/repairs/20261108_service_publication/tests/fixture.mjs');
const {db,root}=base;
const output=process.argv[2];assert(output,'new output JSON path required');
const inputs={};
const read=name=>{const bytes=fs.readFileSync(path.join(root,name));inputs[name]=createHash('sha256').update(bytes).digest('hex');return bytes.toString('utf8');};
try{
 await db.exec('ALTER TABLE auth.users ADD COLUMN created_at timestamptz DEFAULT clock_timestamp(),ADD COLUMN deleted_at timestamptz,ADD COLUMN banned_until timestamptz');
 await db.exec(read('supabase/releases/account-state-foundation-v1/foundation.sql').replace('-- @FUNCTIONS@',read('supabase/releases/account-state-foundation-v1/functions.sql')));
 await db.exec(read('supabase/repairs/20261111_service_activity/01_state.sql'));
 await db.exec(read('supabase/releases/account-public-profile-fence-v1/account-availability.sql'));
 await db.exec(read('supabase/releases/account-service-read-fence-v1/visible-to-viewer.sql'));
 await db.exec('SET search_path=pg_catalog;SET timezone=\'UTC\'');
 const expected=JSON.parse(read('supabase/releases/offer-location-v1/dependency-sources.json'));
 const observed=(await db.query(read('supabase/releases/offer-location-v1/dependency-query.sql'))).rows[0].result;
 assert.equal(observed.coverage,'complete');
 const discrepancies=[];
 for(const wanted of expected.functions){
  assert.equal(createHash('sha256').update(fs.readFileSync(path.join(root,wanted.source))).digest('hex'),wanted.source_sha256,wanted.source);
  const row=observed.catalog.functions.find(x=>x.signature===wanted.signature);
  if(!row?.present||row.body_sha256!==wanted.body_sha256)discrepancies.push({signature:wanted.signature,expected:wanted.body_sha256,actual:row?.body_sha256});
 }
 if(discrepancies.length)console.error(JSON.stringify({source_discrepancies:discrepancies}));
 assert.deepEqual(discrepancies,[],'retained source declaration mismatch');
 fs.writeFileSync(output,JSON.stringify({...observed,evidence_boundary:'Compiled accepted retained declarations and authority in an isolated fixture; not fresh hosted catalog evidence.',retained_sources:base.provenance,inputs},null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({output,sha256:observed.sha256,functions:observed.catalog.functions.length,columns:observed.catalog.columns.length,triggers:observed.catalog.triggers.length}));
}finally{await db.close();}

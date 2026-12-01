// Isolated NEW catalog capture. This never treats the minimal fixture as the
// accepted production baseline and performs no application/provider operation.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const {PGlite}=await import(process.env.SELQIRO_PGLITE_MODULE||'@electric-sql/pglite');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const output=process.argv[2];assert(output,'new output JSON path required');
const inputs={};
const read=name=>{const value=fs.readFileSync(path.join(root,name),'utf8');inputs[name]=createHash('sha256').update(value).digest('hex');return value;};
const db=await PGlite.create();
try{
 await db.exec(read('tests/offer-location-v1/catalog-fixture.sql'));
 const profile=read('supabase/releases/profile-location-v1/changes.sql');
 const end=profile.indexOf('CREATE FUNCTION profile_location_private.require_account');
 assert(end>0);
 await db.exec(profile.slice(0,end));
 for(const name of ['01_common.sql','02_listing.sql','03_service.sql','04_job.sql'])
  await db.exec(read('supabase/releases/offer-location-v1/'+name));
 await db.exec('SET search_path=pg_catalog;SET timezone=\'UTC\'');
 const result=(await db.query(read('supabase/releases/offer-location-v1/new-catalog-query.sql'))).rows[0].result;
 fs.writeFileSync(output,JSON.stringify({...result,evidence_boundary:'New-object metadata capture on minimal local reference tables only; independent domain SQL suites validate behavior.',inputs},null,2)+'\n',{flag:'wx'});
 console.log(JSON.stringify({output,sha256:result.sha256,counts:result.catalog.counts,triggers:result.catalog.triggers.length}));
}finally{await db.close();}

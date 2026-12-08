// Observe declarations in a disposable native fixture; never hosted evidence.
// This only writes a local metadata catalog. It does not update accepted pins.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {fnFacts,array} from '../../20261122_job_owner_read_lock/generator/core.mjs';
import {sourceGroups,corroborate} from '../generator/dependencies.mjs';
const repair=path.dirname(path.dirname(fileURLToPath(import.meta.url))),repo=path.resolve(repair,'../../..');
const base=await import('../../20261108_service_publication/tests/fixture.mjs');
const {db}=base;
try{
 const file='supabase/repairs/20261207_atomic_web_finalization/01_atomic_web.sql',raw=fs.readFileSync(path.join(repo,file));
 await db.exec(raw.toString('utf8'));await db.exec('SET search_path=pg_catalog,pg_temp');
 const names=Object.values(sourceGroups).flat();
 const observed=await db.query(`SELECT ${fnFacts} facts FROM pg_proc p
 JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
 WHERE n.nspname||'.'||p.proname=ANY(${array(names)}) ORDER BY p.oid::regprocedure::text COLLATE "C"`);
 const functions=observed.rows.map(r=>r.facts);const provenance=corroborate(repo,functions);
 const result={format:'selqiro-atomic-source-claim-native-fixture-catalog-v1',production_executed:false,
  fixture_provenance:[...base.provenance,{path:file,sha256:crypto.createHash('sha256').update(raw).digest('hex')}],
  source_declarations:provenance,functions};
 fs.mkdirSync(path.join(repair,'proof'),{recursive:true});
 fs.writeFileSync(path.join(repair,'proof/fixture-function-catalog.json'),JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({functions:functions.length,production_executed:false}));
}finally{await db.close();}

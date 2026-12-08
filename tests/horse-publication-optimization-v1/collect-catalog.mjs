// Disposable source corroboration only; never used by the user-facing runner.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {horseCatalogSql,corroborateHorse} from './contract.mjs';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const {db}=await import('../../supabase/repairs/20261108_service_publication/tests/fixture.mjs');
try{
 await db.exec('SET search_path=pg_catalog,pg_temp');
 const observed=(await db.query(horseCatalogSql())).rows[0];
 const facts=corroborateHorse(repo,observed);
 const dir=process.env.SELQIRO_HORSE_READONLY_CONTRACT;
 fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'horse-facts.json'),JSON.stringify(facts,null,2)+'\n');
 fs.writeFileSync(path.join(dir,'horse-observation.sql'),horseCatalogSql()+'\n');
 console.log('Horse catalog facts corroborated with retained declarations.');
}finally{await db.close();}

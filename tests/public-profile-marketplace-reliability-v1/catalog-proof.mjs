import { createHash } from 'node:crypto';
import { setupFixture, signature, read, priorPath, candidatePath, mediaBasePath, mediaLoadRepairPath } from './fixture.mjs';
const { PGlite } = await import(process.env.SELQIRO_PGLITE_MODULE || '@electric-sql/pglite');
const db=new PGlite();
const sha256=value=>createHash('sha256').update(value).digest('hex');
try {
 await setupFixture(db,{candidate:false});
 async function fingerprint(target) {
  const row=(await db.query(`SELECT pg_get_functiondef(p.oid) definition,p.prosrc,
   pg_get_function_identity_arguments(p.oid) identity_arguments,pg_get_function_result(p.oid) result_type,
   p.prosecdef security_definer,p.provolatile volatility,p.proleakproof leakproof,p.proisstrict strict,
   p.proparallel parallel,p.proconfig settings,l.lanname language,pg_get_userbyid(p.proowner) owner,p.proacl::text acl
   FROM pg_proc p JOIN pg_language l ON l.oid=p.prolang WHERE p.oid=$1::regprocedure`,[target])).rows[0];
  const {definition,prosrc,...attributes}=row;
  return {signature:target,definition_sha256:sha256(definition),prosrc_sha256:sha256(prosrc),
   definition_bytes:Buffer.byteLength(definition),prosrc_bytes:Buffer.byteLength(prosrc),attributes};
 }
 const before=await fingerprint(signature);
 await db.exec(read(candidatePath));
 const after=await fingerprint(signature);
 const helpers=[];
 for(const name of ['profile_media_private.public_url(text)','profile_media_private.slot_asset(uuid,text)','profile_media_private.slot_url(uuid,text)'])helpers.push(await fingerprint(name));
 const sourcePaths=[priorPath,candidatePath,mediaBasePath,mediaLoadRepairPath,'tests/public-profile-marketplace-reliability-v1/fixture.mjs','tests/public-profile-marketplace-reliability-v1/native.mjs'];
 console.log(JSON.stringify({format:'selqiro-profile-marketplace-native-query-proof-v1',
  postgres_version:(await db.query('SELECT version() version')).rows[0].version,
  scope:'Local PGlite exact old and new profile query plus exact existing profile-media helpers; no live writes.',
  limitations:['Account availability, horse finality and price adapters use explicit synthetic fixtures; the complete production eligibility graph is not reproduced.',
   'ACL and role attributes shown here are the isolated fixture, not a live production authority snapshot.',
   'Size regression is a deterministic synthetic 3 MB legacy avatar. No elapsed-time result is a production performance benchmark.'],
  sources:sourcePaths.map(file=>({path:file,sha256:sha256(read(file))})),before,after,helpers},null,2));
} finally { await db.close(); }

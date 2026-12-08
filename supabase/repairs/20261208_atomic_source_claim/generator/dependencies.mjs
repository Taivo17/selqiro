// Current source provenance for the SOURCE-claim call chain and the retained
// atomic WEB capability required by this service rollout. Hosted metadata is
// checked separately by preflight; a historical pin alone never authorizes DDL.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
export const sourceGroups={
 'supabase/releases/listing-publication-hosted-preview-v1/30_multipart_and_journey.sql':[
  'public.record_listing_multipart_verified_v2','public.record_listing_web_ready_v1','public.claim_listing_web_image_v1',
  'listing_publication_private.lock_multipart_context','listing_publication_private.lock_multipart_object',
  'listing_publication_private.multipart_binding','listing_publication_private.protect_multipart_session'],
 'supabase/releases/listing-publication-hosted-preview-v1/20_publication_core.sql':[
  'listing_publication_private.require_upload_service','listing_publication_private.lock_upload_service_actor',
  'listing_publication_private.require_actor','listing_publication_private.require_policies',
  'listing_publication_private.web_receipt','listing_publication_private.protect_web_image','listing_publication_private.web_binding'],
 'supabase/repairs/20261207_atomic_web_finalization/01_atomic_web.sql':['public.record_listing_multipart_web_ready_v1'],
 'supabase/repairs/20261108_horse_publication/04_media_bridge.sql':[
  'listing_publication_private.lock_web_context','horse_publication_private.guard_image_request_key'],
 'supabase/repairs/20261108_service_publication/05_media_bridge.sql':[
  'listing_publication_private.require_attempt_policies_v1','listing_publication_private.assert_non_horse_attempt_v1',
  'service_publication_private.guard_image_request_key'],
 'supabase/repairs/20261108_service_publication/01_state.sql':[
  'service_publication_private.require_policies','service_publication_private.current_policies'],
 'supabase/repairs/20261108_horse_publication/01_policy_schema.sql':[
  'horse_publication_private.require_policies','horse_publication_private.current_policies'],
 'supabase/releases/listing-publication-hosted-preview-v1/00_preconditions.sql':[
  'public.listing_actor_uid_hosted_v1','listing_publication_private.assert_hosted_preview_actor',
  'listing_publication_private.hosted_storage_contract_ready'],
 'supabase/releases/listing-publication-hosted-preview-v1/10_price_core.sql':['public.lock_listing_creation_actor_v1'],
 'supabase/migrations/20260722173530_baseline_20260722.sql':['public.current_user_has_identity_access'],
 'supabase/migrations/20260822130000_add_publication_policy_acceptance_foundation.sql':[
  'public.require_my_current_publication_policy_acceptance_v1','public.get_required_publication_policies_v1'],
};
export const sha=value=>crypto.createHash('sha256').update(value).digest('hex');
export function declaration(sql,name){
 const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const pattern=name.split('.').map(p=>'(?:'+escape(p)+'|"'+escape(p)+'")').join('\\s*\\.\\s*');
 const all=[...sql.matchAll(new RegExp('create\\s+(?:or\\s+replace\\s+)?function\\s+'+pattern+'\\s*\\(','gi'))];
 assert(all.length,'source declaration '+name);const tail=sql.slice(all.at(-1).index);
 const d=/\bas\s+(\$[a-z_0-9]*\$)/i.exec(tail);assert(d,name);
 const begin=d.index+d[0].length,end=tail.indexOf(d[1],begin);assert(end>=begin,name);
 return {sql:tail.slice(0,tail.indexOf(';',end+d[1].length)+1),body:tail.slice(begin,end)};
}
export function corroborate(repo,facts){
 const sources=[];
 for(const [source,names] of Object.entries(sourceGroups)){
  const raw=fs.readFileSync(path.join(repo,source));
  for(const name of names){
   const matches=facts.filter(f=>f.signature.split('(')[0]===name);assert.equal(matches.length,1,name);
   const body=declaration(raw.toString('utf8'),name).body;
   assert.equal(matches[0].body,sha(body),'exact retained body '+name);
   sources.push({signature:matches[0].signature,source,source_sha256:sha(raw),body_sha256:sha(body)});
  }
 }
 const accepted=JSON.parse(fs.readFileSync(path.join(repo,'supabase/repairs/20261207_job_policy_read_lock/expected-contract.json')));
 for(const f of facts){const prior=accepted.base.functions.find(p=>p.signature===f.signature);
  if(prior)assert.deepEqual(f,prior,'current accepted actor dependency '+f.signature);}
 const web=JSON.parse(fs.readFileSync(path.join(repo,'supabase/repairs/20261207_atomic_web_finalization/expected-contract.json')));
 for(const prior of [...web.base.functions,...web.after.functions]){
  const found=facts.find(f=>f.signature===prior.signature);
  assert(found,'retained accepted WEB dependency '+prior.signature);
  assert.deepEqual(found,prior,'retained accepted WEB facts '+prior.signature);
 }
 return sources;
}

// Bounded catalog-only horse binding/finality dependencies. No application rows.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fnFacts,relationFacts,array,acl,context} from '../../supabase/repairs/20261122_job_owner_read_lock/generator/core.mjs';
import {declaration,sha} from '../../supabase/repairs/20261208_atomic_source_claim/generator/dependencies.mjs';
import {pgJson} from '../../supabase/repairs/20261208_atomic_source_claim/generator/build.mjs';

export const sources={
 'public.get_my_horse_publication_image_binding_v1':'supabase/repairs/20261108_horse_publication/04_media_bridge.sql',
 'horse_publication_private.require_ready_image':'supabase/repairs/20261108_horse_publication/03_finality.sql',
 'horse_publication_private.assert_actor':'supabase/repairs/20261108_horse_publication/03_finality.sql',
 'horse_publication_private.normalize_gallery':'supabase/repairs/20261108_horse_publication/02_commands_prepare.sql',
 'horse_publication_private.snapshot':'supabase/repairs/20261108_horse_publication/02_commands_prepare.sql',
 'horse_publication_private.protect_command':'supabase/repairs/20261108_horse_publication/01_policy_schema.sql',
 'public.publish_my_horse_offer_v1':'supabase/repairs/20261108_horse_confirmation_reuse/02_commands.sql',
 'public.get_my_horse_offer_publication_snapshot_v1':'supabase/repairs/20261108_horse_confirmation_reuse/01_saved_confirmations.sql',
};
export function horseCatalogSql(){return `WITH functions AS MATERIALIZED (
 SELECT n.nspname||'.'||p.proname name,p.oid::regprocedure::text signature,${fnFacts} facts
 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
 WHERE n.nspname||'.'||p.proname=ANY(${array(Object.keys(sources))})
),relations AS MATERIALIZED (
 SELECT n.nspname||'.'||c.relname name,${relationFacts} facts
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='horse_publication_private' AND c.relname IN('commands','gallery')
),observed AS MATERIALIZED (
 SELECT (SELECT coalesce(jsonb_agg(facts ORDER BY signature COLLATE "C"),'[]'::jsonb) FROM functions) functions,
 jsonb_build_object(
  'relations',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM relations),
  'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(n.nspowner),
   'acl',${acl("coalesce(n.nspacl,acldefault('n',n.nspowner))")}) FROM pg_namespace n WHERE n.nspname='horse_publication_private'),
  'api_has_private_access',EXISTS(SELECT 1 FROM unnest(ARRAY['anon','authenticated','service_role']) r(name)
    WHERE has_schema_privilege(r.name,'horse_publication_private','USAGE')
    OR has_schema_privilege(r.name,'horse_publication_private','CREATE')),
  'command_guard_present',EXISTS(SELECT 1 FROM pg_trigger t WHERE t.tgrelid=to_regclass('horse_publication_private.commands')
    AND t.tgname='protect_horse_command' AND t.tgfoid=to_regprocedure('horse_publication_private.protect_command()')
    AND t.tgtype=27 AND t.tgenabled='O' AND NOT t.tgisinternal),
  'writer_can_create',has_schema_privilege('selqiro_listing_final_writer_v1','horse_publication_private','CREATE')
 ) authority,
 current_user='postgres' AND (SELECT count(*)=1 AND bool_and(
  s.project_ref='${context.project_ref}' AND s.instance_id='${context.instance_id}'::uuid
  AND s.release_id='${context.release_id}' AND s.release_ready
  AND s.storage_authority_version='source-part-rfc3986-v1')
 FROM listing_publication_private.hosted_preview_settings s) context_ready
)
SELECT functions,authority,context_ready FROM observed`;}

export function corroborateHorse(repo,observed){
 assert.equal(observed.functions.length,Object.keys(sources).length);
 const provenance=[];
 for(const [name,relative] of Object.entries(sources)){
  const raw=fs.readFileSync(path.join(repo,relative));
  const found=observed.functions.filter(f=>f.signature.split('(')[0]===name);
  assert.equal(found.length,1,name);const f=found[0],source=declaration(raw.toString('utf8'),name);
  assert.equal(f.body,sha(source.body),name+' exact retained body');
  assert.equal(f.owner,'postgres',name+' retained owner');
  assert.equal(f.language,/\bLANGUAGE\s+(\w+)/i.exec(source.sql)[1].toLowerCase(),name+' retained language');
  assert.equal(f.definer,/\bSECURITY\s+DEFINER\b/i.test(source.sql),name+' retained definer mode');
  assert.ok(f.config.includes('search_path=pg_catalog, pg_temp'));
  const grants=f.acl.filter(g=>g.grantee!=='postgres');
  assert.deepEqual(grants.map(g=>[g.grantee,g.privilege,g.grantable]),name.startsWith('public.')
   ? [['authenticated','EXECUTE',false]] : [['selqiro_listing_final_writer_v1','EXECUTE',false]],name+' retained execution ACL');
  provenance.push({name,source:relative,source_sha256:sha(raw),body_sha256:sha(source.body)});
 }
 assert.equal(observed.authority.schema.owner,'postgres');
 assert.equal(observed.authority.api_has_private_access,false);
 assert.equal(observed.authority.command_guard_present,true);
 assert.equal(observed.authority.writer_can_create,false);
 assert.equal(observed.authority.relations.length,2);
 for(const r of observed.authority.relations){assert.equal(r.owner,'postgres');assert.equal(r.rls,true);
  assert.equal(r.acl.some(g=>['PUBLIC','anon','authenticated','service_role'].includes(g.grantee)),false);}
 assert.equal(observed.context_ready,true);
 return {functions:observed.functions,authority:observed.authority,context,
  functions_sha256:sha(pgJson(observed.functions)),authority_sha256:sha(pgJson(observed.authority)),
  provenance,source_authority_declarations:[
   'supabase/repairs/20261108_horse_publication/01_policy_schema.sql',
   'supabase/repairs/20261108_horse_publication/04_media_bridge.sql',
   'supabase/repairs/20261108_horse_publication/05_authority.sql',
   'supabase/repairs/20261108_horse_confirmation_reuse/03_authority.sql',
  ].map(p=>({path:p,sha256:sha(fs.readFileSync(path.join(repo,p)))}))};
}

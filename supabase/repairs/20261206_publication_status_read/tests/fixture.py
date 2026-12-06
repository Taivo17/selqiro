"""Build a synthetic fixture from the retained, exact repository functions.

No live database or credentials. The existing terminal-proof fixture supplies
minimal tables; this adds only status schema/data and exact retained functions.
"""
import importlib.util
from pathlib import Path
import sys

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
EXTRAS = [
 ('supabase/repairs/20261106_published_photo_addition/modules/01_binding.sql', 'listing_publication_private.managed_image_family_v1'),
 ('supabase/repairs/20261106_published_photo_addition/modules/07_deletion_receipts.sql', 'listing_publication_private.final_receipt'),
 ('supabase/releases/listing-publication-hosted-preview-v1/20_publication_core.sql', 'listing_publication_private.snapshot'),
 ('supabase/repairs/20261108_service_publication/05_media_bridge.sql', 'listing_publication_private.assert_non_horse_attempt_v1'),
 ('supabase/repairs/20261108_horse_publication/04_media_bridge.sql', 'public.get_my_listing_publication_journey_v2'),
 ('supabase/releases/listing-offer-terms-v1/03_publication.sql', 'listing_terms_private.enrich_snapshot'),
 ('supabase/releases/listing-offer-terms-v1/03_publication.sql', 'public.get_my_listing_publication_journey_with_terms_v1'),
 ('supabase/releases/listing-offer-terms-v1/01_terms.sql', 'listing_terms_private.project_terms'),
]

def build_fixture(source_root, include_seed=True):
    root = Path(source_root)
    spec = importlib.util.spec_from_file_location('retained_status_cleanup_fixture',
        root/'supabase/repairs/20261206_cleanup_claim_planning/tests/native.py')
    retained = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(retained)
    sql, provenance = retained.build_fixture(root, include_seed=False)
    sql += '''
CREATE SCHEMA listing_terms_private;
CREATE TABLE listing_terms_private.attempt_terms(attempt_id uuid PRIMARY KEY,transaction_kind text,rental_period text);
CREATE TABLE listing_publication_private.closed_journey_requests(actor_user_id uuid,identity_id uuid,request_key uuid,PRIMARY KEY(actor_user_id,request_key));
'''
    definitions = {}
    for path, name in EXTRAS:
        item, file_hash = retained.declaration(root, path, name)
        sql += '\n'+item['definition']+'\n'
        definitions[name] = item
        provenance.append({'source':path, 'source_sha256':file_hash, 'name':name,
            'prosrc_sha256':item['prosrc_sha256'], 'configuration':item['configuration']})
    # Mirror retained private/API authority for the status chain only. The new
    # status helper receives no grant; SECURITY DEFINER journey is owner-called.
    sql += '''
CREATE ROLE selqiro_listing_contact_writer_v1 NOLOGIN;
CREATE ROLE selqiro_listing_price_writer_v1 NOLOGIN;
REVOKE ALL ON FUNCTION public.current_user_has_identity_access(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.current_user_has_identity_access(uuid)
 TO authenticated,service_role,selqiro_listing_contact_writer_v1,
 selqiro_listing_final_writer_v1,selqiro_listing_price_writer_v1;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA listing_terms_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION listing_publication_private.final_receipt(uuid),
 listing_publication_private.snapshot(uuid),listing_publication_private.managed_image_family_v1(uuid),
 listing_publication_private.assert_non_horse_attempt_v1(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION listing_publication_private.final_receipt(uuid),
 listing_publication_private.snapshot(uuid),listing_publication_private.managed_image_family_v1(uuid),
 listing_publication_private.assert_non_horse_attempt_v1(uuid) TO selqiro_listing_final_writer_v1;
REVOKE ALL ON FUNCTION public.get_my_listing_publication_journey_v2(uuid,uuid,uuid),
 public.get_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_listing_publication_journey_v2(uuid,uuid,uuid),
 public.get_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid) TO authenticated;
CREATE UNIQUE INDEX attempts_actor_request ON listing_publication_private.attempts(actor_user_id,request_key);
CREATE UNIQUE INDEX slots_attempt_ordinal ON listing_publication_private.slots(attempt_id,ordinal);
CREATE INDEX objects_attempt ON listing_publication_private.objects(attempt_id);
CREATE INDEX additions_parent ON listing_publication_private.managed_image_additions_v1(parent_attempt_id);
'''
    sql += '\n'+(HERE/'authority.sql').read_text()+'\n'
    if include_seed:
        sql += '\n'+(HERE/'seed.sql').read_text()+'\nANALYZE;\n'
    return sql, provenance, definitions


def catalog_sql():
    return '''
SELECT coalesce(jsonb_agg(jsonb_build_object(
 'signature',n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')',
 'exists',true,'owner',pg_get_userbyid(p.proowner),'language',l.lanname,
 'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
 'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
 'security_definer',p.prosecdef,'volatility',p.provolatile,'configuration',p.proconfig,
 'kind',p.prokind,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
 'arguments',p.proargnames,'argument_types',ARRAY(SELECT x::regtype::text FROM unnest(p.proargtypes::oid[]) x),
 'return_type',p.prorettype::regtype::text,'returns_set',p.proretset,
 'cost',p.procost,'rows',p.prorows,'default_count',p.pronargdefaults,'argument_modes',p.proargmodes,
 'support_function',p.prosupport::oid::bigint,'binary',p.probin,
 'acl',(SELECT jsonb_agg(jsonb_build_object(
   'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    a.privilege_type,pg_get_userbyid(a.grantor),a.is_grantable)
   FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a))
 ORDER BY n.nspname,p.proname,oidvectortypes(p.proargtypes)),'[]'::jsonb) AS catalog
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
WHERE n.nspname IN('listing_publication_private','horse_publication_private',
 'service_publication_private','listing_terms_private','jobs_private','public');
'''

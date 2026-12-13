BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
DO $owner_removal_authority$
BEGIN
 IF current_user<>'postgres' OR NOT has_database_privilege(current_user,current_database(),'CREATE')
  OR NOT has_schema_privilege(current_user,'public','CREATE') THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_INSTALLER_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$owner_removal_authority$;
WITH observed AS (
WITH catalog AS (
-- Catalog only; no application content rows, URLs, credentials or provider objects.
WITH wanted(name) AS (VALUES
 ('horse_publication_private.cleanup_object_eligible'),
 ('horse_publication_private.is_public'),
 ('horse_publication_private.lock_cleanup_context'),
 ('jobs_private.require_actor'),
 ('jobs_private.require_available_accounts_v1'),
 ('listing_contact_private.guard_conversation'),
 ('listing_contact_private.guard_message'),
 ('listing_publication_private.close_locked_attempt'),
 ('listing_publication_private.guard_managed_image'),
 ('listing_publication_private.guard_managed_listing'),
 ('listing_publication_private.multipart_object_fully_deleted'),
 ('listing_publication_private.object_cleanup_state'),
 ('listing_publication_private.protect_attempt'),
 ('listing_publication_private.protect_cleanup'),
 ('listing_publication_private.require_actor'),
 ('messaging_private_v2.protect_attached_photo'),
 ('owner_content_removal_private.apply_legacy_delete'),
 ('owner_content_removal_private.files_remaining'),
 ('owner_content_removal_private.guard_job'),
 ('owner_content_removal_private.guard_legacy_image'),
 ('owner_content_removal_private.guard_legacy_listing'),
 ('owner_content_removal_private.guard_service'),
 ('owner_content_removal_private.is_removed'),
 ('owner_content_removal_private.legacy_command'),
 ('owner_content_removal_private.legacy_delete_authorized'),
 ('owner_content_removal_private.legacy_listing_id'),
 ('owner_content_removal_private.legacy_receipt_json'),
 ('owner_content_removal_private.legacy_snapshot'),
 ('owner_content_removal_private.match_legacy_receipt'),
 ('owner_content_removal_private.match_receipt'),
 ('owner_content_removal_private.protect_receipt'),
 ('owner_content_removal_private.receipt_json'),
 ('owner_content_removal_private.reject_removed_write'),
 ('owner_content_removal_private.remove_horse'),
 ('owner_content_removal_private.remove_job'),
 ('owner_content_removal_private.remove_service'),
 ('owner_content_removal_private.require_actor'),
 ('owner_content_removal_private.valid_command'),
 ('profile_location_private.lock_owner'),
 ('profile_location_private.require_account'),
 ('public.current_user_has_identity_access'),
 ('public.get_my_horse_offer_lifecycle_v1'),
 ('public.get_my_horse_offer_v1'),
 ('public.get_my_job_v1'),
 ('public.get_my_job_with_location_v2'),
 ('public.get_my_jobs_v1'),
 ('public.get_my_legacy_listing_removal_v1'),
 ('public.get_my_managed_listing_v2'),
 ('public.get_my_marketplace_items_v1'),
 ('public.get_my_owner_content_removal_v1'),
 ('public.get_my_removed_content_cleanup_v1'),
 ('public.get_my_service_activity_v1'),
 ('public.get_my_service_publication_snapshot_v1'),
 ('public.get_my_service_publications_v1'),
 ('public.get_my_service_publications_v2'),
 ('public.guard_listing_price_v2'),
 ('public.listing_actor_uid_hosted_v1'),
 ('public.listing_contact_is_managed_v1'),
 ('public.listing_final_guard_state_v1'),
 ('public.prepare_my_legacy_listing_removal_v1'),
 ('public.remove_my_legacy_listing_v1'),
 ('public.remove_my_owner_content_v1'),
 ('public.renew_my_service_activity_v1'),
 ('public.set_my_service_activity_v1'),
 ('service_publication_private.cleanup_object_eligible'),
 ('service_publication_private.lock_cleanup_context')
), functions AS (
 SELECT p.*,n.nspname,pg_catalog.pg_get_functiondef(p.oid) definition
 FROM pg_catalog.pg_proc p JOIN pg_catalog.pg_namespace n ON n.oid=p.pronamespace
 LEFT JOIN wanted w ON w.name=n.nspname||'.'||p.proname
 WHERE p.prokind='f' AND (w.name IS NOT NULL OR n.nspname='owner_content_removal_private')
), tables(name) AS (VALUES ('public.services'),('public.service_images'),('public.service_store_categories'),
 ('service_publication_private.commands'),('service_publication_private.activity'),('public.horse_offers'),
 ('public.horse_offer_images'),('horse_publication_private.commands'),('public.horse_offer_publication_events'),
 ('public.jobs'),('jobs_private.requests'),('owner_content_removal_private.receipts'),
 ('owner_content_removal_private.legacy_receipts'),('public.listings'),('public.listing_images'),
 ('public.listing_store_categories'),('public.messages'),('public.conversations')),
 rows AS (
 SELECT t.name,c.oid,c.relowner,c.relrowsecurity,c.relforcerowsecurity,c.relkind,c.relacl
 FROM tables t LEFT JOIN pg_catalog.pg_class c ON c.oid=pg_catalog.to_regclass(t.name)
)
SELECT jsonb_build_object(
 'functions',coalesce((SELECT jsonb_agg(jsonb_build_object(
  'signature',f.nspname||'.'||f.proname||'('||pg_catalog.pg_get_function_identity_arguments(f.oid)||')',
  'definition_sha256',encode(sha256(convert_to(f.definition,'UTF8')),'hex'),
  'owner',pg_catalog.pg_get_userbyid(f.proowner),'security_definer',f.prosecdef,
  'acl',coalesce((SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
   'grantor',pg_catalog.pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type COLLATE "C")
   FROM pg_catalog.aclexplode(coalesce(f.proacl,pg_catalog.acldefault('f',f.proowner))) a),'[]'::jsonb))
  ORDER BY f.nspname COLLATE "C",f.proname COLLATE "C",pg_catalog.pg_get_function_identity_arguments(f.oid) COLLATE "C") FROM functions f),'[]'::jsonb),
 'tables',(SELECT jsonb_agg(jsonb_build_object('name',r.name,'exists',r.oid IS NOT NULL,
  'kind',r.relkind::text,
  'owner',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN pg_catalog.pg_get_userbyid(r.relowner) ELSE NULL END,
  'rls',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN r.relrowsecurity ELSE NULL END,
  'force_rls',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN r.relforcerowsecurity ELSE NULL END,
  'acl',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN coalesce((SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN ac.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(ac.grantee) END,
   'privilege',ac.privilege_type,'grantable',ac.is_grantable) ORDER BY CASE WHEN ac.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(ac.grantee) END COLLATE "C",ac.privilege_type COLLATE "C")
   FROM pg_catalog.aclexplode(coalesce(r.relacl,pg_catalog.acldefault('r',r.relowner))) ac),'[]'::jsonb) ELSE NULL END,
  'removal_constraints',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN
   coalesce((SELECT jsonb_agg(jsonb_build_object('name',co.conname,'definition',pg_catalog.pg_get_constraintdef(co.oid)) ORDER BY co.conname COLLATE "C")
    FROM pg_catalog.pg_constraint co WHERE co.conrelid=r.oid),'[]'::jsonb) ELSE NULL END,
  'removal_policy_count',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN
   (SELECT count(*) FROM pg_catalog.pg_policy p WHERE p.polrelid=r.oid) ELSE NULL END,
  'columns',coalesce((SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',pg_catalog.format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'default',CASE WHEN r.name LIKE 'owner_content_removal_private.%' THEN
      (SELECT pg_catalog.pg_get_expr(d.adbin,d.adrelid) FROM pg_catalog.pg_attrdef d WHERE d.adrelid=r.oid AND d.adnum=a.attnum) ELSE NULL END)
    ORDER BY a.attname COLLATE "C") FROM pg_catalog.pg_attribute a WHERE a.attrelid=r.oid AND a.attnum>0 AND NOT a.attisdropped
    AND (r.name LIKE 'owner_content_removal_private.%' OR a.attname IN('id','identity_id','created_by_user_id','status','edit_revision',
     'service_id','horse_offer_id','job_id','attempt_id','request_key','image_id','object_id','slot_id','actor_user_id','state','result')
     OR (r.name='public.listings' AND a.attname IN('user_id','title','image','price_kind','price_revision'))
     OR (r.name='public.listing_images' AND a.attname IN('listing_id','original_url','medium_url','thumb_url'))
     OR (r.name='public.listing_store_categories' AND a.attname IN('listing_id','store_category_id'))
     OR (r.name='public.messages' AND a.attname IN('listing_id','listing_title','listing_image','listing_price'))
     OR (r.name='public.conversations' AND a.attname IN('listing_id','listing_title_snapshot','listing_image_snapshot','listing_price_snapshot')))),'[]'::jsonb),
  'triggers',coalesce((SELECT jsonb_agg(jsonb_build_object('name',t.tgname,'enabled',t.tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_catalog.pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY t.tgname COLLATE "C")
   FROM pg_catalog.pg_trigger t WHERE t.tgrelid=r.oid AND NOT t.tgisinternal
    AND (r.name LIKE 'owner_content_removal_private.%' OR t.tgname IN(
     'owner_service_removed','owner_service_image_removed','owner_service_attempt_removed',
     'owner_service_activity_removed','owner_service_category_removed','owner_job_removed','owner_job_request_removed',
     'owner_removal_horse_canonical','owner_removal_horse_images','owner_removal_horse_commands','owner_removal_horse_events',
     'owner_legacy_listing_removed','owner_legacy_listing_image_removed','trg_listing_price_guard_v2',
     'trg_listing_price_truncate_guard_v2','guard_managed_listing','guard_managed_image','guard_managed_image_truncate',
     'guard_listing_contact','protect_attached_message_photo_v2'))
   ),'[]'::jsonb)) ORDER BY r.name COLLATE "C") FROM rows r),
 'legacy_listing_references',coalesce((SELECT jsonb_agg(jsonb_build_object(
   'relation',n.nspname||'.'||c.relname,'name',fk.conname,
   'definition',pg_catalog.pg_get_constraintdef(fk.oid),'validated',fk.convalidated,
   'deferrable',fk.condeferrable,'initially_deferred',fk.condeferred,'delete_action',fk.confdeltype::text)
   ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C",fk.conname COLLATE "C")
   FROM pg_catalog.pg_constraint fk JOIN pg_catalog.pg_class c ON c.oid=fk.conrelid
   JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace
   WHERE fk.contype='f' AND fk.confrelid=pg_catalog.to_regclass('public.listings')),'[]'::jsonb),
 'new_schema',(SELECT jsonb_build_object('owner',pg_catalog.pg_get_userbyid(n.nspowner),
   'acl',coalesce((SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
     'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type COLLATE "C")
     FROM pg_catalog.aclexplode(coalesce(n.nspacl,pg_catalog.acldefault('n',n.nspowner))) a),'[]'::jsonb),
   'relations',(SELECT count(*) FROM pg_catalog.pg_class c WHERE c.relnamespace=n.oid),
   'functions',(SELECT count(*) FROM pg_catalog.pg_proc p WHERE p.pronamespace=n.oid))
   FROM pg_catalog.pg_namespace n WHERE n.nspname='owner_content_removal_private')
) AS result
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
), state AS (SELECT digest,CASE WHEN digest='24e92a0c543bd5ee7f7e4e6784375358c54b859a887cbfddda369afedb6d00ce' THEN 'before' WHEN digest='b912f29733823148fedb684c39fa66a1d7640552d513fd7242d3275a44e1cc3d' THEN 'after' ELSE 'unknown' END AS state FROM observed)
SELECT jsonb_build_object('format','selqiro-owner-content-removal-release-v1',
 'run_nonce','__RUN_NONCE__','stage','preflight','state',state,
 'recognized',state IN('before','after'),'removal_verified',state='after','authority_verified',state='after',
 'read_only',true,'baseline_sha256','24e92a0c543bd5ee7f7e4e6784375358c54b859a887cbfddda369afedb6d00ce',
 'installed_sha256',CASE WHEN state='before' THEN NULL ELSE digest END) AS result FROM state;
ROLLBACK;

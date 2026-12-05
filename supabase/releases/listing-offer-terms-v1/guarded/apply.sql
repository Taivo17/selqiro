-- One atomic, guarded catalog release; the response never confirms COMMIT.
-- The updater must verify the committed after catalog in an independent read.
BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL search_path=pg_catalog;
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='20s';
SET LOCAL transaction_timeout='30s';
SET LOCAL timezone='UTC';
DO $terms_lock$
DECLARE locked_count integer;
BEGIN
 IF current_user<>'postgres' OR session_user<>'postgres' OR current_database()<>'postgres' THEN
  RAISE EXCEPTION 'listing_terms_context_mismatch' USING ERRCODE='55000'; END IF;
 PERFORM pg_advisory_xact_lock(7266389342175923);
 IF has_table_privilege(current_user,'pg_catalog.pg_proc','UPDATE') THEN
  PERFORM p.oid FROM pg_catalog.pg_proc p WHERE p.oid IN (to_regprocedure('account_lifecycle_private.account_is_available(uuid)'),to_regprocedure('auth.uid()'),to_regprocedure('listing_publication_private.allocate_managed_publication_attempt_v1(uuid,uuid,uuid,bytea,jsonb,jsonb)'),to_regprocedure('listing_publication_private.apply_final(uuid,jsonb,text)'),to_regprocedure('listing_publication_private.assert_hosted_preview_actor(uuid)'),to_regprocedure('listing_publication_private.assert_ordinary_publication_v1(uuid)'),to_regprocedure('listing_publication_private.final_material(uuid)'),to_regprocedure('listing_publication_private.final_receipt(uuid)'),to_regprocedure('listing_publication_private.guard_managed_listing()'),to_regprocedure('listing_publication_private.protect_attempt()'),to_regprocedure('listing_publication_private.protect_publication()'),to_regprocedure('listing_publication_private.require_actor(uuid,uuid)'),to_regprocedure('listing_publication_private.snapshot(uuid)'),to_regprocedure('messaging_private_v2.offer_snapshot_v1(bigint,text,text)'),to_regprocedure('offer_location_private.attach_listing_location()'),to_regprocedure('offer_location_private.bind_location(uuid,uuid,text,uuid,jsonb)'),to_regprocedure('offer_location_private.consume_selection(uuid,uuid,jsonb)'),to_regprocedure('offer_location_private.listing_details_snapshot_v1(public.listings)'),to_regprocedure('offer_location_private.lock_listing_details_v1(text,uuid,uuid,boolean)'),to_regprocedure('offer_location_private.resolve_location(uuid,uuid,text,uuid,jsonb,jsonb)'),to_regprocedure('profile_location_private.lock_owner(uuid,uuid)'),to_regprocedure('profile_location_private.require_account(uuid)'),to_regprocedure('public.current_user_has_identity_access(uuid)'),to_regprocedure('public.get_my_listing_details_v1(text,uuid,uuid)'),to_regprocedure('public.get_my_listing_edit_v1(text,uuid,uuid)'),to_regprocedure('public.get_my_listing_publication_confirmation_v1(uuid,uuid,uuid)'),to_regprocedure('public.get_my_listing_publication_v1(uuid,uuid,uuid)'),to_regprocedure('public.get_my_marketplace_items_v1(integer,integer,text,text,uuid)'),to_regprocedure('public.get_my_marketplace_items_v3(uuid,integer,integer,text,text,uuid)'),to_regprocedure('public.get_my_marketplace_message_thread_v2(uuid,uuid,text,text,text)'),to_regprocedure('public.get_my_offer_message_thread_v1(uuid,uuid,text,text,text,text)'),to_regprocedure('public.get_public_listing_detail_v1(text)'),to_regprocedure('public.get_public_profile_listings_v1(text,uuid,integer,integer)'),to_regprocedure('public.get_public_profile_marketplace_v1(text,uuid,integer,integer)'),to_regprocedure('public.get_public_profile_marketplace_v2(text,uuid,integer,integer)'),to_regprocedure('public.guard_listing_price_v2()'),to_regprocedure('public.listing_actor_uid_hosted_v1()'),to_regprocedure('public.listing_basics_search_text_v1(public.listings)'),to_regprocedure('public.listing_basics_snapshot_v1(public.listings)'),to_regprocedure('public.listing_basics_values_v1(public.listings)'),to_regprocedure('public.listing_create_category_path_valid_v1(jsonb)'),to_regprocedure('public.listing_price_currency_scale_v1(text)'),to_regprocedure('public.listing_price_legacy_label_v1(jsonb)'),to_regprocedure('public.listing_price_read_model_v1(text,numeric,text,bigint,text)'),to_regprocedure('public.listing_price_snapshot_v1(text,numeric,text,bigint,text)'),to_regprocedure('public.listing_price_tuple_valid_v1(text,numeric,text,bigint,text)'),to_regprocedure('public.lock_my_listing_basics_v1(text,uuid,boolean)'),to_regprocedure('public.normalize_listing_basics_v1(jsonb)'),to_regprocedure('public.normalize_listing_create_location_v1(jsonb)'),to_regprocedure('public.normalize_listing_creation_v1(jsonb)'),to_regprocedure('public.normalize_listing_price_v1(jsonb)'),to_regprocedure('public.prepare_my_listing_publication_v1(uuid,uuid,uuid,jsonb,jsonb)'),to_regprocedure('public.prepare_my_listing_publication_with_location_v1(uuid,uuid,uuid,jsonb,jsonb,jsonb)'),to_regprocedure('public.publish_my_listing_v1(uuid,uuid,uuid,text)'),to_regprocedure('public.require_listing_create_keys_v1(jsonb,text[])'),to_regprocedure('public.require_my_active_identity_v2()'),to_regprocedure('public.save_my_listing_basics_v1(text,uuid,jsonb,jsonb,jsonb,text)'),to_regprocedure('public.save_my_listing_details_v1(text,uuid,uuid,uuid,text,jsonb,jsonb)'),to_regprocedure('public.save_my_listing_edit_v1(text,uuid,uuid,jsonb,jsonb,jsonb,text)'),to_regprocedure('public.search_public_listings_v1(text,text,text,text,text,text,integer,integer)'),to_regprocedure('public.search_public_listings_v2(text,text,text,text,text,text,integer,integer)'),to_regprocedure('public.search_public_marketplace_v1(text,text,text,text,text,text,integer,integer,uuid)'),to_regprocedure('public.send_my_message_v2(uuid,uuid,uuid,text,text,text,uuid)'),to_regprocedure('public.send_my_offer_message_v1(uuid,uuid,uuid,text,text,text,text,uuid)'),to_regprocedure('public.set_my_listing_price_core_v1(text,uuid,text,jsonb)')) ORDER BY p.oid FOR UPDATE;
  GET DIAGNOSTICS locked_count=ROW_COUNT;
  IF locked_count<>65 THEN RAISE EXCEPTION 'listing_terms_function_count_mismatch' USING ERRCODE='55000'; END IF;
 END IF;
END;
$terms_lock$;
-- Bounded relation locks needed for the new references and attached triggers.
LOCK TABLE public.listings,listing_publication_private.attempts,listing_publication_private.publications IN SHARE ROW EXCLUSIVE MODE;
DO $terms_before$
DECLARE snapshot jsonb;
BEGIN
 SELECT result INTO snapshot FROM (
WITH requested_functions(signature,schema_name,function_name,argument_types) AS (VALUES
('account_lifecycle_private.account_is_available(uuid)','account_lifecycle_private','account_is_available',ARRAY['uuid']::text[]),
('auth.uid()','auth','uid',ARRAY[]::text[]),
('listing_publication_private.allocate_managed_publication_attempt_v1(uuid,uuid,uuid,bytea,jsonb,jsonb)','listing_publication_private','allocate_managed_publication_attempt_v1',ARRAY['uuid','uuid','uuid','bytea','jsonb','jsonb']::text[]),
('listing_publication_private.apply_final(uuid,jsonb,text)','listing_publication_private','apply_final',ARRAY['uuid','jsonb','text']::text[]),
('listing_publication_private.assert_hosted_preview_actor(uuid)','listing_publication_private','assert_hosted_preview_actor',ARRAY['uuid']::text[]),
('listing_publication_private.assert_ordinary_publication_v1(uuid)','listing_publication_private','assert_ordinary_publication_v1',ARRAY['uuid']::text[]),
('listing_publication_private.final_material(uuid)','listing_publication_private','final_material',ARRAY['uuid']::text[]),
('listing_publication_private.final_receipt(uuid)','listing_publication_private','final_receipt',ARRAY['uuid']::text[]),
('listing_publication_private.guard_managed_listing()','listing_publication_private','guard_managed_listing',ARRAY[]::text[]),
('listing_publication_private.protect_attempt()','listing_publication_private','protect_attempt',ARRAY[]::text[]),
('listing_publication_private.protect_publication()','listing_publication_private','protect_publication',ARRAY[]::text[]),
('listing_publication_private.require_actor(uuid,uuid)','listing_publication_private','require_actor',ARRAY['uuid','uuid']::text[]),
('listing_publication_private.snapshot(uuid)','listing_publication_private','snapshot',ARRAY['uuid']::text[]),
('messaging_private_v2.offer_snapshot_v1(bigint,text,text)','messaging_private_v2','offer_snapshot_v1',ARRAY['bigint','text','text']::text[]),
('offer_location_private.attach_listing_location()','offer_location_private','attach_listing_location',ARRAY[]::text[]),
('offer_location_private.bind_location(uuid,uuid,text,uuid,jsonb)','offer_location_private','bind_location',ARRAY['uuid','uuid','text','uuid','jsonb']::text[]),
('offer_location_private.consume_selection(uuid,uuid,jsonb)','offer_location_private','consume_selection',ARRAY['uuid','uuid','jsonb']::text[]),
('offer_location_private.listing_details_snapshot_v1(public.listings)','offer_location_private','listing_details_snapshot_v1',ARRAY['public.listings']::text[]),
('offer_location_private.lock_listing_details_v1(text,uuid,uuid,boolean)','offer_location_private','lock_listing_details_v1',ARRAY['text','uuid','uuid','boolean']::text[]),
('offer_location_private.resolve_location(uuid,uuid,text,uuid,jsonb,jsonb)','offer_location_private','resolve_location',ARRAY['uuid','uuid','text','uuid','jsonb','jsonb']::text[]),
('profile_location_private.lock_owner(uuid,uuid)','profile_location_private','lock_owner',ARRAY['uuid','uuid']::text[]),
('profile_location_private.require_account(uuid)','profile_location_private','require_account',ARRAY['uuid']::text[]),
('public.current_user_has_identity_access(uuid)','public','current_user_has_identity_access',ARRAY['uuid']::text[]),
('public.get_my_listing_details_v1(text,uuid,uuid)','public','get_my_listing_details_v1',ARRAY['text','uuid','uuid']::text[]),
('public.get_my_listing_edit_v1(text,uuid,uuid)','public','get_my_listing_edit_v1',ARRAY['text','uuid','uuid']::text[]),
('public.get_my_listing_publication_confirmation_v1(uuid,uuid,uuid)','public','get_my_listing_publication_confirmation_v1',ARRAY['uuid','uuid','uuid']::text[]),
('public.get_my_listing_publication_v1(uuid,uuid,uuid)','public','get_my_listing_publication_v1',ARRAY['uuid','uuid','uuid']::text[]),
('public.get_my_marketplace_items_v1(integer,integer,text,text,uuid)','public','get_my_marketplace_items_v1',ARRAY['integer','integer','text','text','uuid']::text[]),
('public.get_my_marketplace_items_v3(uuid,integer,integer,text,text,uuid)','public','get_my_marketplace_items_v3',ARRAY['uuid','integer','integer','text','text','uuid']::text[]),
('public.get_my_marketplace_message_thread_v2(uuid,uuid,text,text,text)','public','get_my_marketplace_message_thread_v2',ARRAY['uuid','uuid','text','text','text']::text[]),
('public.get_my_offer_message_thread_v1(uuid,uuid,text,text,text,text)','public','get_my_offer_message_thread_v1',ARRAY['uuid','uuid','text','text','text','text']::text[]),
('public.get_public_listing_detail_v1(text)','public','get_public_listing_detail_v1',ARRAY['text']::text[]),
('public.get_public_profile_listings_v1(text,uuid,integer,integer)','public','get_public_profile_listings_v1',ARRAY['text','uuid','integer','integer']::text[]),
('public.get_public_profile_marketplace_v1(text,uuid,integer,integer)','public','get_public_profile_marketplace_v1',ARRAY['text','uuid','integer','integer']::text[]),
('public.get_public_profile_marketplace_v2(text,uuid,integer,integer)','public','get_public_profile_marketplace_v2',ARRAY['text','uuid','integer','integer']::text[]),
('public.guard_listing_price_v2()','public','guard_listing_price_v2',ARRAY[]::text[]),
('public.listing_actor_uid_hosted_v1()','public','listing_actor_uid_hosted_v1',ARRAY[]::text[]),
('public.listing_basics_search_text_v1(public.listings)','public','listing_basics_search_text_v1',ARRAY['public.listings']::text[]),
('public.listing_basics_snapshot_v1(public.listings)','public','listing_basics_snapshot_v1',ARRAY['public.listings']::text[]),
('public.listing_basics_values_v1(public.listings)','public','listing_basics_values_v1',ARRAY['public.listings']::text[]),
('public.listing_create_category_path_valid_v1(jsonb)','public','listing_create_category_path_valid_v1',ARRAY['jsonb']::text[]),
('public.listing_price_currency_scale_v1(text)','public','listing_price_currency_scale_v1',ARRAY['text']::text[]),
('public.listing_price_legacy_label_v1(jsonb)','public','listing_price_legacy_label_v1',ARRAY['jsonb']::text[]),
('public.listing_price_read_model_v1(text,numeric,text,bigint,text)','public','listing_price_read_model_v1',ARRAY['text','numeric','text','bigint','text']::text[]),
('public.listing_price_snapshot_v1(text,numeric,text,bigint,text)','public','listing_price_snapshot_v1',ARRAY['text','numeric','text','bigint','text']::text[]),
('public.listing_price_tuple_valid_v1(text,numeric,text,bigint,text)','public','listing_price_tuple_valid_v1',ARRAY['text','numeric','text','bigint','text']::text[]),
('public.lock_my_listing_basics_v1(text,uuid,boolean)','public','lock_my_listing_basics_v1',ARRAY['text','uuid','boolean']::text[]),
('public.normalize_listing_basics_v1(jsonb)','public','normalize_listing_basics_v1',ARRAY['jsonb']::text[]),
('public.normalize_listing_create_location_v1(jsonb)','public','normalize_listing_create_location_v1',ARRAY['jsonb']::text[]),
('public.normalize_listing_creation_v1(jsonb)','public','normalize_listing_creation_v1',ARRAY['jsonb']::text[]),
('public.normalize_listing_price_v1(jsonb)','public','normalize_listing_price_v1',ARRAY['jsonb']::text[]),
('public.prepare_my_listing_publication_v1(uuid,uuid,uuid,jsonb,jsonb)','public','prepare_my_listing_publication_v1',ARRAY['uuid','uuid','uuid','jsonb','jsonb']::text[]),
('public.prepare_my_listing_publication_with_location_v1(uuid,uuid,uuid,jsonb,jsonb,jsonb)','public','prepare_my_listing_publication_with_location_v1',ARRAY['uuid','uuid','uuid','jsonb','jsonb','jsonb']::text[]),
('public.publish_my_listing_v1(uuid,uuid,uuid,text)','public','publish_my_listing_v1',ARRAY['uuid','uuid','uuid','text']::text[]),
('public.require_listing_create_keys_v1(jsonb,text[])','public','require_listing_create_keys_v1',ARRAY['jsonb','text[]']::text[]),
('public.require_my_active_identity_v2()','public','require_my_active_identity_v2',ARRAY[]::text[]),
('public.save_my_listing_basics_v1(text,uuid,jsonb,jsonb,jsonb,text)','public','save_my_listing_basics_v1',ARRAY['text','uuid','jsonb','jsonb','jsonb','text']::text[]),
('public.save_my_listing_details_v1(text,uuid,uuid,uuid,text,jsonb,jsonb)','public','save_my_listing_details_v1',ARRAY['text','uuid','uuid','uuid','text','jsonb','jsonb']::text[]),
('public.save_my_listing_edit_v1(text,uuid,uuid,jsonb,jsonb,jsonb,text)','public','save_my_listing_edit_v1',ARRAY['text','uuid','uuid','jsonb','jsonb','jsonb','text']::text[]),
('public.search_public_listings_v1(text,text,text,text,text,text,integer,integer)','public','search_public_listings_v1',ARRAY['text','text','text','text','text','text','integer','integer']::text[]),
('public.search_public_listings_v2(text,text,text,text,text,text,integer,integer)','public','search_public_listings_v2',ARRAY['text','text','text','text','text','text','integer','integer']::text[]),
('public.search_public_marketplace_v1(text,text,text,text,text,text,integer,integer,uuid)','public','search_public_marketplace_v1',ARRAY['text','text','text','text','text','text','integer','integer','uuid']::text[]),
('public.send_my_message_v2(uuid,uuid,uuid,text,text,text,uuid)','public','send_my_message_v2',ARRAY['uuid','uuid','uuid','text','text','text','uuid']::text[]),
('public.send_my_offer_message_v1(uuid,uuid,uuid,text,text,text,text,uuid)','public','send_my_offer_message_v1',ARRAY['uuid','uuid','uuid','text','text','text','text','uuid']::text[]),
('public.set_my_listing_price_core_v1(text,uuid,text,jsonb)','public','set_my_listing_price_core_v1',ARRAY['text','uuid','text','jsonb']::text[]),
('listing_terms_private.assert_compatible(jsonb,jsonb,jsonb)','listing_terms_private','assert_compatible',ARRAY['jsonb','jsonb','jsonb']::text[]),
('listing_terms_private.attach_published_terms()','listing_terms_private','attach_published_terms',ARRAY[]::text[]),
('listing_terms_private.category_path(public.listings)','listing_terms_private','category_path',ARRAY['public.listings']::text[]),
('listing_terms_private.check_current_tuple()','listing_terms_private','check_current_tuple',ARRAY[]::text[]),
('listing_terms_private.edit_snapshot(public.listings)','listing_terms_private','edit_snapshot',ARRAY['public.listings']::text[]),
('listing_terms_private.enrich_snapshot(jsonb)','listing_terms_private','enrich_snapshot',ARRAY['jsonb']::text[]),
('listing_terms_private.message_price(public.listings)','listing_terms_private','message_price',ARRAY['public.listings']::text[]),
('listing_terms_private.normalize_terms(jsonb)','listing_terms_private','normalize_terms',ARRAY['jsonb']::text[]),
('listing_terms_private.project_terms(text,text)','listing_terms_private','project_terms',ARRAY['text','text']::text[]),
('listing_terms_private.protect_attempt_terms()','listing_terms_private','protect_attempt_terms',ARRAY[]::text[]),
('listing_terms_private.protect_current_revision()','listing_terms_private','protect_current_revision',ARRAY[]::text[]),
('listing_terms_private.rental_allowed(jsonb)','listing_terms_private','rental_allowed',ARRAY['jsonb']::text[]),
('public.cancel_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid)','public','cancel_my_listing_publication_journey_with_terms_v1',ARRAY['uuid','uuid','uuid']::text[]),
('public.get_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid)','public','get_my_listing_publication_journey_with_terms_v1',ARRAY['uuid','uuid','uuid']::text[]),
('public.prepare_my_listing_publication_with_terms_v1(uuid,uuid,uuid,jsonb,jsonb,jsonb,jsonb)','public','prepare_my_listing_publication_with_terms_v1',ARRAY['uuid','uuid','uuid','jsonb','jsonb','jsonb','jsonb']::text[]),
('public.save_my_listing_edit_with_terms_v1(text,uuid,uuid,jsonb,jsonb,jsonb,text,jsonb,text)','public','save_my_listing_edit_with_terms_v1',ARRAY['text','uuid','uuid','jsonb','jsonb','jsonb','text','jsonb','text']::text[]),
('public.search_public_marketplace_v2(text,text,text,text,text,text,integer,integer,uuid,text)','public','search_public_marketplace_v2',ARRAY['text','text','text','text','text','text','integer','integer','uuid','text']::text[])
), requested_relations(name) AS (VALUES ('account_lifecycle_private.account_states'),('listing_publication_private.attempts'),('listing_publication_private.hosted_preview_settings'),('listing_publication_private.publications'),('offer_location_private.command_locations'),('offer_location_private.listing_attempt_locations'),('offer_location_private.listing_locations'),('public.business_accounts'),('public.business_members'),('public.conversations'),('public.horse_offers'),('public.identities'),('public.identity_profiles'),('public.listing_images'),('public.listing_store_categories'),('public.listings'),('public.messages'),('public.profiles'),('public.store_categories'),('listing_terms_private.attempt_terms'),('listing_terms_private.listing_terms')),
requested_schemas(name,required) AS (VALUES ('account_lifecycle_private',true),('auth',true),('listing_publication_private',true),('messaging_private_v2',true),('offer_location_private',true),('profile_location_private',true),('public',true),('listing_terms_private',false)),
requested_roles(name) AS (VALUES ('anon'),('authenticated'),('postgres'),('selqiro_listing_contact_writer_v1'),('selqiro_listing_final_writer_v1'),('selqiro_listing_price_writer_v1'),('service_role')),
section_limits(name,maximum_rows,maximum_row_bytes) AS (VALUES ('functions',82,49152),('relations',21,16384),('columns',512,16384),('constraints',256,16384),('indexes',256,16384),('triggers',128,16384),('policies',128,16384),('schemas',8,16384),('roles',7,16384),('memberships',64,16384),('defaults',64,16384)),
scoped_functions AS MATERIALIZED (
 SELECT w.*,p.*,l.lanname,
  CASE WHEN p.prokind IN ('f','p') THEN pg_get_functiondef(p.oid) ELSE NULL END definition,
  (SELECT count(*) FROM pg_proc p2 JOIN pg_namespace n2 ON n2.oid=p2.pronamespace
   WHERE n2.nspname=w.schema_name AND p2.proname=w.function_name) overload_count
 FROM requested_functions w LEFT JOIN pg_namespace n ON n.nspname=w.schema_name
 LEFT JOIN pg_proc p ON p.pronamespace=n.oid AND p.proname=w.function_name AND
  ARRAY(SELECT format_type(x.type_oid,NULL) FROM unnest(p.proargtypes::oid[]) WITH ORDINALITY x(type_oid,k) ORDER BY k)=w.argument_types
 LEFT JOIN pg_language l ON l.oid=p.prolang
), scoped_relations AS MATERIALIZED (
 SELECT w.name,c.* FROM requested_relations w LEFT JOIN pg_namespace n ON n.nspname=split_part(w.name,'.',1)
 LEFT JOIN pg_class c ON c.relnamespace=n.oid AND c.relname=split_part(w.name,'.',2)
), selected_columns AS MATERIALIZED (
 SELECT r.name relation,a.*,d.adbin,d.adrelid FROM scoped_relations r JOIN pg_attribute a ON a.attrelid=r.oid
 LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
 WHERE a.attnum>0 AND NOT a.attisdropped
 UNION ALL
 SELECT 'auth.users',a.*,d.adbin,d.adrelid FROM pg_namespace n JOIN pg_class c ON c.relnamespace=n.oid AND c.relname='users'
 JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname IN ('id','created_at','deleted_at','banned_until') AND a.attnum>0 AND NOT a.attisdropped
 LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE n.nspname='auth'
), selected_roles AS MATERIALIZED (
 SELECT w.name,r.* FROM requested_roles w LEFT JOIN pg_roles r ON r.rolname=w.name
), marker AS MATERIALIZED (
 SELECT singleton,project_ref,release_id,instance_id,enabled,release_ready,storage_authority_version
 FROM listing_publication_private.hosted_preview_settings WHERE singleton IS TRUE LIMIT 2
), functions_raw AS (
 SELECT 'functions'::text section,signature key,jsonb_build_object(
 'signature',signature,'found',oid IS NOT NULL,'overload_count',overload_count,
 'metadata',CASE WHEN oid IS NULL THEN NULL ELSE jsonb_build_object(
  'owner',pg_get_userbyid(proowner),'kind',prokind,'language',lanname,'identity_arguments',pg_get_function_identity_arguments(oid),
  'arguments',pg_get_function_arguments(oid),'result',pg_get_function_result(oid),'definer',prosecdef,
  'volatility',provolatile,'strict',proisstrict,'leakproof',proleakproof,'parallel',proparallel,
  'config',to_jsonb(proconfig),'acl',(SELECT jsonb_agg(x::text ORDER BY x::text COLLATE "C") FROM unnest(proacl) x),
  'resolved_acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
    'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",pg_get_userbyid(a.grantor) COLLATE "C",a.privilege_type COLLATE "C"),'[]'::jsonb) FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a),
  'effective_execute',(SELECT jsonb_agg(jsonb_build_object('role',r.name,'allowed',CASE WHEN r.oid IS NULL THEN NULL ELSE has_function_privilege(r.oid,p.oid,'EXECUTE') END) ORDER BY r.name COLLATE "C") FROM selected_roles r),
  'cost',procost,'rows',prorows,'variadic_type',CASE WHEN provariadic=0 THEN NULL ELSE format_type(provariadic,NULL) END,
  'body_bytes',octet_length(prosrc),'body_sha256',encode(sha256(convert_to(prosrc,'UTF8')),'hex'),
  'definition_bytes',octet_length(definition),'definition_sha256',encode(sha256(convert_to(definition,'UTF8')),'hex')) END,
 'definition_status',CASE WHEN oid IS NULL THEN 'missing' WHEN prokind<>'f' THEN 'wrong_kind' WHEN octet_length(definition)>32768 THEN 'oversize' ELSE 'captured' END,
 'definition',CASE WHEN prokind='f' AND octet_length(definition)<=32768 THEN definition ELSE NULL END) fact
 FROM scoped_functions p
), relations_raw AS (
 SELECT 'relations'::text section,name key,jsonb_build_object('name',name,'found',oid IS NOT NULL,
 'kind',relkind,'owner',CASE WHEN oid IS NULL THEN NULL ELSE pg_get_userbyid(relowner) END,
 'rls',relrowsecurity,'force_rls',relforcerowsecurity,'persistence',relpersistence,'acl',(SELECT jsonb_agg(x::text ORDER BY x::text COLLATE "C") FROM unnest(relacl) x),
 'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.name,
  'select',CASE WHEN r.oid IS NULL OR t.oid IS NULL THEN NULL ELSE has_table_privilege(r.oid,t.oid,'SELECT') END,
  'insert',CASE WHEN r.oid IS NULL OR t.oid IS NULL THEN NULL ELSE has_table_privilege(r.oid,t.oid,'INSERT') END,
  'update',CASE WHEN r.oid IS NULL OR t.oid IS NULL THEN NULL ELSE has_table_privilege(r.oid,t.oid,'UPDATE') END,
  'delete',CASE WHEN r.oid IS NULL OR t.oid IS NULL THEN NULL ELSE has_table_privilege(r.oid,t.oid,'DELETE') END,
  'truncate',CASE WHEN r.oid IS NULL OR t.oid IS NULL THEN NULL ELSE has_table_privilege(r.oid,t.oid,'TRUNCATE') END,
  'references',CASE WHEN r.oid IS NULL OR t.oid IS NULL THEN NULL ELSE has_table_privilege(r.oid,t.oid,'REFERENCES') END,
  'trigger',CASE WHEN r.oid IS NULL OR t.oid IS NULL THEN NULL ELSE has_table_privilege(r.oid,t.oid,'TRIGGER') END)
  ORDER BY r.name COLLATE "C") FROM selected_roles r)) fact FROM scoped_relations t
), columns_raw AS (
 SELECT 'columns'::text section,relation||':'||attname key,jsonb_build_object('relation',relation,'name',attname,
 'position',attnum,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,'identity',attidentity,'generated',attgenerated,
 'default',pg_get_expr(adbin,adrelid),'acl',(SELECT jsonb_agg(x::text ORDER BY x::text COLLATE "C") FROM unnest(attacl) x),'collation',CASE WHEN attcollation=0 THEN NULL ELSE attcollation::regcollation::text END) fact FROM selected_columns
), constraints_raw AS (
 SELECT 'constraints'::text section,r.name||':'||c.conname key,jsonb_build_object('relation',r.name,'name',c.conname,
 'kind',c.contype,'validated',c.convalidated,'deferrable',c.condeferrable,'initially_deferred',c.condeferred,
 'definition',pg_get_constraintdef(c.oid,true),'columns',(SELECT coalesce(jsonb_agg(a.attname ORDER BY x.k),'[]'::jsonb)
  FROM unnest(c.conkey) WITH ORDINALITY x(n,k) JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=x.n),
 'referenced_relation',CASE WHEN c.confrelid=0 THEN NULL ELSE c.confrelid::regclass::text END,
 'referenced_columns',(SELECT coalesce(jsonb_agg(a.attname ORDER BY x.k),'[]'::jsonb)
  FROM unnest(c.confkey) WITH ORDINALITY x(n,k) JOIN pg_attribute a ON a.attrelid=c.confrelid AND a.attnum=x.n)) fact
 FROM scoped_relations r JOIN pg_constraint c ON c.conrelid=r.oid
), indexes_raw AS (
 SELECT 'indexes'::text section,r.name||':'||c.relname key,jsonb_build_object('relation',r.name,'name',c.relname,
 'definition',pg_get_indexdef(i.indexrelid),'unique',i.indisunique,'primary',i.indisprimary,'valid',i.indisvalid,
 'ready',i.indisready,'immediate',i.indimmediate,'replident',i.indisreplident) fact
 FROM scoped_relations r JOIN pg_index i ON i.indrelid=r.oid JOIN pg_class c ON c.oid=i.indexrelid
), triggers_raw AS (
 SELECT 'triggers'::text section,r.name||':'||t.tgname key,jsonb_build_object('relation',r.name,'name',t.tgname,
 'definition',pg_get_triggerdef(t.oid,true),'enabled',t.tgenabled,'deferrable',t.tgdeferrable,'initially_deferred',t.tginitdeferred,
 'function',pn.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
 'function_body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')) fact
 FROM scoped_relations r JOIN pg_trigger t ON t.tgrelid=r.oid AND NOT t.tgisinternal
 JOIN pg_proc p ON p.oid=t.tgfoid JOIN pg_namespace pn ON pn.oid=p.pronamespace
), policies_raw AS (
 SELECT 'policies'::text section,r.name||':'||p.polname key,jsonb_build_object('relation',r.name,'name',p.polname,
 'command',p.polcmd,'permissive',p.polpermissive,
 'roles',(SELECT jsonb_agg(CASE WHEN x.oid=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.oid) END ORDER BY (CASE WHEN x.oid=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.oid) END) COLLATE "C") FROM unnest(p.polroles) x(oid)),
 'using',pg_get_expr(p.polqual,p.polrelid),'with_check',pg_get_expr(p.polwithcheck,p.polrelid)) fact
 FROM scoped_relations r JOIN pg_policy p ON p.polrelid=r.oid
), schemas_raw AS (
 SELECT 'schemas'::text section,w.name key,jsonb_build_object('name',w.name,'required',w.required,'found',n.oid IS NOT NULL,
 'owner',CASE WHEN n.oid IS NULL THEN NULL ELSE pg_get_userbyid(n.nspowner) END,'acl',(SELECT jsonb_agg(x::text ORDER BY x::text COLLATE "C") FROM unnest(n.nspacl) x),
 'observer_usage',CASE WHEN n.oid IS NULL THEN NULL ELSE has_schema_privilege(current_user,n.oid,'USAGE') END,
 'observer_create',CASE WHEN n.oid IS NULL THEN NULL ELSE has_schema_privilege(current_user,n.oid,'CREATE') END) fact
 FROM requested_schemas w LEFT JOIN pg_namespace n ON n.nspname=w.name
), roles_raw AS (
 SELECT 'roles'::text section,name key,jsonb_build_object('name',name,'found',oid IS NOT NULL,'superuser',rolsuper,
 'inherit',rolinherit,'create_role',rolcreaterole,'create_db',rolcreatedb,'login',rolcanlogin,'replication',rolreplication,'bypass_rls',rolbypassrls) fact FROM selected_roles
), memberships_raw AS (
 SELECT 'memberships'::text section,pg_get_userbyid(m.roleid)||':'||pg_get_userbyid(m.member)||':'||pg_get_userbyid(m.grantor) key,
 jsonb_build_object('role',pg_get_userbyid(m.roleid),'member',pg_get_userbyid(m.member),'grantor',pg_get_userbyid(m.grantor),
 'admin',m.admin_option,'inherit',m.inherit_option,'set',m.set_option) fact FROM pg_auth_members m
 WHERE m.roleid IN (SELECT oid FROM selected_roles) OR m.member IN (SELECT oid FROM selected_roles)
), defaults_raw AS (
 SELECT 'defaults'::text section,pg_get_userbyid(d.defaclrole)||':'||coalesce(n.nspname,'*')||':'||d.defaclobjtype::text key,
 jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),'schema',coalesce(n.nspname,'*'),'kind',d.defaclobjtype,'acl',(SELECT jsonb_agg(x::text ORDER BY x::text COLLATE "C") FROM unnest(d.defaclacl) x)) fact
 FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace
 WHERE d.defaclrole IN (SELECT oid FROM selected_roles WHERE name IN ('postgres','selqiro_listing_final_writer_v1','selqiro_listing_price_writer_v1','selqiro_listing_contact_writer_v1'))
 AND (d.defaclnamespace=0 OR n.nspname IN (SELECT name FROM requested_schemas))
), all_raw AS MATERIALIZED (
 SELECT * FROM functions_raw UNION ALL SELECT * FROM relations_raw UNION ALL SELECT * FROM columns_raw
 UNION ALL SELECT * FROM constraints_raw UNION ALL SELECT * FROM indexes_raw UNION ALL SELECT * FROM triggers_raw
 UNION ALL SELECT * FROM policies_raw UNION ALL SELECT * FROM schemas_raw UNION ALL SELECT * FROM roles_raw
 UNION ALL SELECT * FROM memberships_raw UNION ALL SELECT * FROM defaults_raw
), row_hashes AS MATERIALIZED (
 SELECT section,key,octet_length(fact::text) bytes,encode(sha256(convert_to(fact::text,'UTF8')),'hex') sha256 FROM all_raw
), section_counts AS MATERIALIZED (
 SELECT l.name,l.maximum_rows,l.maximum_row_bytes,count(r.key) count,
 coalesce(bool_and(r.bytes<=l.maximum_row_bytes),true) within_bytes FROM section_limits l LEFT JOIN row_hashes r ON r.section=l.name
 GROUP BY l.name,l.maximum_rows,l.maximum_row_bytes
), receipt AS MATERIALIZED (
 SELECT jsonb_build_object('current_role',current_user,'session_role',session_user,'database_name',current_database(),
 'server_version',current_setting('server_version'),'server_version_num',current_setting('server_version_num'),
 'read_only',current_setting('transaction_read_only'),'isolation',current_setting('transaction_isolation'),
 'search_path',current_setting('search_path'),'statement_timeout',current_setting('statement_timeout'),
 'lock_timeout',current_setting('lock_timeout'),'timezone',current_setting('TimeZone'),
 'idle_in_transaction_session_timeout',current_setting('idle_in_transaction_session_timeout'),
 'transaction_timeout',current_setting('transaction_timeout')) context,
 jsonb_build_object('count',(SELECT count(*) FROM marker),'rows',coalesce((SELECT jsonb_agg(to_jsonb(m) ORDER BY instance_id) FROM marker m),'[]'::jsonb)) marker,
 encode(sha256(convert_to(coalesce((SELECT string_agg(section||E'\t'||key||E'\t'||sha256||E'\n','' ORDER BY section COLLATE "C",key COLLATE "C") FROM row_hashes),''),'UTF8')),'hex') fingerprint,
 (SELECT jsonb_agg(jsonb_build_object('section',section,'key',key,'sha256',sha256) ORDER BY section COLLATE "C",key COLLATE "C") FROM row_hashes) rows,
 (SELECT jsonb_object_agg(name,count ORDER BY name COLLATE "C") FROM section_counts) counts,
 (SELECT bool_and(count<=maximum_rows AND within_bytes) FROM section_counts)
 AND (SELECT count(*)=count(DISTINCT (section,key)) FROM row_hashes)
 AND (SELECT bool_and(key !~ E'[\t\n\r]') FROM row_hashes) bounded
), classification AS MATERIALIZED (
 SELECT r.*,r.bounded AND r.context=$ctx${"timezone": "UTC", "isolation": "read committed", "read_only": "off", "search_path": "pg_catalog", "current_role": "postgres", "lock_timeout": "2s", "session_role": "postgres", "database_name": "postgres", "server_version": "17.6", "statement_timeout": "15s", "server_version_num": "170006", "transaction_timeout": "30s", "idle_in_transaction_session_timeout": "20s"}$ctx$::jsonb
 AND r.marker=$marker${"rows": [{"enabled": true, "singleton": true, "release_id": "listing-publication-hosted-preview-v1", "instance_id": "2d088814-0900-448a-a9d1-7b05470cb1d2", "project_ref": "vyjletlmwoiwxsnsunlm", "release_ready": true, "storage_authority_version": "source-part-rfc3986-v1"}], "count": 1}$marker$::jsonb scope_valid FROM receipt r
)
SELECT jsonb_build_object(
 'format','selqiro-listing-offer-terms-release-20261205-v1','schema_version',1,'run_nonce','before-no-request','mode','guard',
 'state',CASE WHEN scope_valid AND fingerprint='0a83ff112f0e24a32d2261fcbab1a2408ac4fae0a7e8bffde36a244a1d6a5250' THEN 'before'
 WHEN scope_valid AND fingerprint='5ef72ca4fadf232cb915e355e6fc0725285958fd738434ae8a02534bacaa59de' THEN 'after' ELSE 'mismatch' END,
 'scope_valid',scope_valid,'catalog_bounds_valid',bounded,'context',context,'marker',marker,
 'catalog_row_lock_allowed',has_table_privilege(current_user,'pg_catalog.pg_proc','UPDATE'),
 'expected_project_ref','vyjletlmwoiwxsnsunlm','expected_instance_id','2d088814-0900-448a-a9d1-7b05470cb1d2',
 'source_report_sha256','ee3c366f07b3dd3cd6f7e03c7e1414896342af98778840b193d2a85a2f50fad7','source_catalog_sha256','afcbc43dc31be0c337fd2b9ee1725eeb7f816c99706defa7909bb511a266541f',
 'catalog_fingerprint_sha256',fingerprint,
 'before_fingerprint_sha256','0a83ff112f0e24a32d2261fcbab1a2408ac4fae0a7e8bffde36a244a1d6a5250','after_fingerprint_sha256','5ef72ca4fadf232cb915e355e6fc0725285958fd738434ae8a02534bacaa59de',
 'catalog_rows',rows,'section_counts',counts,'commit_confirmed',false,'independent_readback_required',true,
 'application_data_writes',0,'storage_operations',0,'account_content_rows_read',0,
 'ddl_applied_in_transaction',false) result FROM classification) observed;
 IF snapshot->>'state'<>'before' THEN
  RAISE EXCEPTION 'listing_terms_exact_before_required' USING ERRCODE='55000'; END IF;
END;
$terms_before$;

-- RELEASE 01_terms.sql
-- Ordinary listing terms are private metadata. Existing payloads and rows are not backfilled.
CREATE SCHEMA listing_terms_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA listing_terms_private FROM PUBLIC,anon,authenticated,service_role;

CREATE TABLE listing_terms_private.attempt_terms (
 attempt_id uuid PRIMARY KEY REFERENCES listing_publication_private.attempts(id) ON DELETE RESTRICT,
 transaction_kind text NOT NULL CHECK(transaction_kind IN ('sale','wanted','free_transfer','rent')),
 rental_period text CHECK(rental_period IN ('hour','day','week','month','year')),
 CHECK(transaction_kind='rent' OR rental_period IS NULL)
);
CREATE TABLE listing_terms_private.listing_terms (
 listing_id bigint PRIMARY KEY REFERENCES public.listings(id) ON DELETE CASCADE,
 transaction_kind text NOT NULL CHECK(transaction_kind IN ('sale','wanted','free_transfer','rent')),
 rental_period text CHECK(rental_period IN ('hour','day','week','month','year')),
 revision bigint NOT NULL CHECK(revision>0),
 CHECK(transaction_kind='rent' OR rental_period IS NULL)
);
ALTER TABLE listing_terms_private.attempt_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_terms_private.listing_terms ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA listing_terms_private FROM PUBLIC,anon,authenticated,service_role;
CREATE INDEX listing_terms_kind_listing_idx ON listing_terms_private.listing_terms(transaction_kind,listing_id);

CREATE FUNCTION listing_terms_private.project_terms(p_kind text,p_period text)
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN p_kind IS NULL THEN NULL ELSE
 jsonb_build_object('version',1,'transaction_kind',p_kind,'rental_period',p_period) END;
$fn$;

CREATE FUNCTION listing_terms_private.normalize_terms(p_terms jsonb)
RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $fn$
DECLARE v_kind text; v_period text;
BEGIN
 IF p_terms IS NULL OR jsonb_typeof(p_terms) IS DISTINCT FROM 'object'
  OR (SELECT count(*) FROM jsonb_object_keys(p_terms))<>3
  OR NOT(p_terms ?& ARRAY['version','transaction_kind','rental_period'])
  OR p_terms->'version' IS DISTINCT FROM '1'::jsonb
  OR jsonb_typeof(p_terms->'transaction_kind') IS DISTINCT FROM 'string'
  OR jsonb_typeof(p_terms->'rental_period') NOT IN ('string','null') THEN
  RAISE EXCEPTION 'listing_terms_invalid' USING ERRCODE='22023'; END IF;
 v_kind:=p_terms->>'transaction_kind';v_period:=p_terms->>'rental_period';
 IF v_kind NOT IN ('sale','wanted','free_transfer','rent')
  OR (v_period IS NOT NULL AND v_period NOT IN ('hour','day','week','month','year'))
  OR (v_kind<>'rent' AND v_period IS NOT NULL) THEN
  RAISE EXCEPTION 'listing_terms_invalid' USING ERRCODE='22023'; END IF;
 RETURN listing_terms_private.project_terms(v_kind,v_period);
END;
$fn$;

CREATE FUNCTION listing_terms_private.category_path(p_row public.listings)
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT to_jsonb(array_remove(ARRAY[p_row.category,nullif(p_row.subcategory,''),
  CASE WHEN jsonb_typeof(p_row.details->'detailCategory')='string'
   THEN nullif(p_row.details->>'detailCategory','') END],NULL));
$fn$;

-- rental_allowed() is generated from the single versioned JSON policy in 02_policy.sql.
CREATE FUNCTION listing_terms_private.assert_compatible(p_terms jsonb,p_price jsonb,p_path jsonb)
RETURNS void LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $fn$
DECLARE v_terms jsonb;v_price jsonb;
BEGIN
 v_terms:=listing_terms_private.normalize_terms(p_terms);
 v_price:=public.normalize_listing_price_v1(p_price);
 IF public.listing_create_category_path_valid_v1(p_path) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'listing_terms_category_invalid' USING ERRCODE='22023'; END IF;
 IF v_terms->>'transaction_kind'='free_transfer' THEN
  IF v_price->>'kind'<>'free' THEN
   RAISE EXCEPTION 'listing_terms_price_invalid' USING ERRCODE='22023'; END IF;
 ELSIF v_price->>'kind' NOT IN ('fixed','negotiable','unspecified') THEN
  RAISE EXCEPTION 'listing_terms_price_invalid' USING ERRCODE='22023';
 END IF;
 IF v_terms->>'transaction_kind'='rent' THEN
  IF listing_terms_private.rental_allowed(p_path) IS DISTINCT FROM true THEN
   RAISE EXCEPTION 'listing_terms_category_invalid' USING ERRCODE='22023'; END IF;
  IF v_price->>'kind'='fixed' AND v_terms->>'rental_period' IS NULL THEN
   RAISE EXCEPTION 'listing_terms_price_invalid' USING ERRCODE='22023'; END IF;
 END IF;
END;
$fn$;

CREATE FUNCTION listing_terms_private.protect_attempt_terms()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN
 RAISE EXCEPTION 'listing_terms_immutable_attempt' USING ERRCODE='55000';
END;
$fn$;
CREATE TRIGGER immutable_attempt_terms BEFORE UPDATE OR DELETE OR TRUNCATE
 ON listing_terms_private.attempt_terms FOR EACH STATEMENT
 EXECUTE FUNCTION listing_terms_private.protect_attempt_terms();

CREATE FUNCTION listing_terms_private.protect_current_revision()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN
 IF TG_OP='INSERT' THEN
  IF NEW.revision<>1 THEN RAISE EXCEPTION 'listing_terms_revision_invalid' USING ERRCODE='22023'; END IF;
 ELSE
  IF NEW.listing_id<>OLD.listing_id OR NEW.revision<>OLD.revision+1
   OR ROW(NEW.transaction_kind,NEW.rental_period) IS NOT DISTINCT FROM ROW(OLD.transaction_kind,OLD.rental_period) THEN
   RAISE EXCEPTION 'listing_terms_revision_invalid' USING ERRCODE='22023'; END IF;
 END IF;
 RETURN NEW;
END;
$fn$;
CREATE TRIGGER protect_terms_revision BEFORE INSERT OR UPDATE
 ON listing_terms_private.listing_terms FOR EACH ROW
 EXECUTE FUNCTION listing_terms_private.protect_current_revision();

CREATE FUNCTION listing_terms_private.check_current_tuple()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_id bigint;v_row public.listings;v_terms jsonb;
BEGIN
 IF TG_TABLE_SCHEMA='listing_terms_private' THEN v_id:=NEW.listing_id; ELSE v_id:=NEW.id; END IF;
 SELECT * INTO v_row FROM public.listings WHERE id=v_id;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT listing_terms_private.project_terms(t.transaction_kind,t.rental_period) INTO v_terms
 FROM listing_terms_private.listing_terms t WHERE t.listing_id=v_id;
 IF v_terms IS NOT NULL THEN
  PERFORM listing_terms_private.assert_compatible(v_terms,
   jsonb_build_object('kind',v_row.price_kind,'amount',CASE WHEN v_row.price_amount IS NULL THEN NULL
    ELSE public.listing_price_snapshot_v1(v_row.price_kind,v_row.price_amount,v_row.currency,
     v_row.price_revision,v_row.price)->>'amount' END,'currency',v_row.currency),
   listing_terms_private.category_path(v_row));
 END IF;
 RETURN NULL;
END;
$fn$;
CREATE CONSTRAINT TRIGGER listing_terms_tuple_consistent AFTER INSERT OR UPDATE
 ON listing_terms_private.listing_terms DEFERRABLE INITIALLY DEFERRED
 FOR EACH ROW EXECUTE FUNCTION listing_terms_private.check_current_tuple();
CREATE CONSTRAINT TRIGGER listing_terms_money_consistent AFTER UPDATE OF price_kind,price_amount,currency,category,subcategory,details
 ON public.listings DEFERRABLE INITIALLY DEFERRED
 FOR EACH ROW EXECUTE FUNCTION listing_terms_private.check_current_tuple();

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA listing_terms_private FROM PUBLIC,anon,authenticated,service_role;

-- RELEASE 02_policy.sql
-- Generated from src/entities/listing/model/listingRentalPolicy.json; do not hand-edit.
-- Source SHA256: fbb224e4c14b55263bca7518582b72c7019524f8403a83f6cdd68905d5b58e79
CREATE FUNCTION listing_terms_private.rental_allowed(p_path jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT public.listing_create_category_path_valid_v1(p_path) IS TRUE
  AND EXISTS(SELECT 1 FROM jsonb_array_elements('[["vehicles"],["electronics"],["real_estate"],["clothing_fashion"],["tools_industrial"],["sports_outdoor"],["antiques_collectibles"],["building_materials"],["children_baby"],["pet_supplies"],["books_music_media"],["hobbies_toys_crafts"],["office_business"],["general"],["home_garden","furniture"],["home_garden","appliances"],["home_garden","garden_tools"],["home_garden","plants_seedlings"],["home_garden","farm_supplies"],["home_garden","greenhouses"],["home_garden","decor"],["home_garden","lighting"],["home_garden","kitchenware"],["home_garden","home_textiles"],["home_garden","household_supplies"],["home_garden","bathroom"],["home_garden","heating_equipment"],["home_garden","outdoor_furniture"],["home_garden","other_home_garden"]]'::jsonb) prefix(value)
   WHERE jsonb_array_length(p_path)>=jsonb_array_length(prefix.value)
    AND NOT EXISTS(SELECT 1 FROM jsonb_array_elements(prefix.value) WITH ORDINALITY entry(value,n)
     WHERE p_path->(entry.n::integer-1) IS DISTINCT FROM entry.value));
$fn$;
REVOKE ALL ON FUNCTION listing_terms_private.rental_allowed(jsonb) FROM PUBLIC,anon,authenticated,service_role;

-- RELEASE 03_publication.sql
CREATE FUNCTION listing_terms_private.enrich_snapshot(p_snapshot jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_terms jsonb;
BEGIN
 IF p_snapshot IS NULL OR p_snapshot='null'::jsonb THEN RETURN NULL; END IF;
 SELECT listing_terms_private.project_terms(t.transaction_kind,t.rental_period) INTO v_terms
 FROM listing_terms_private.attempt_terms t WHERE t.attempt_id=(p_snapshot->>'attempt_id')::uuid;
 RETURN p_snapshot||jsonb_build_object('schema_version',2,'terms',v_terms);
END;
$fn$;

CREATE FUNCTION public.prepare_my_listing_publication_with_terms_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_request_key uuid,
 p_input jsonb,p_images jsonb,p_location_command jsonb,p_terms jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_terms jsonb;v_existing jsonb;v_attempt uuid;v_result jsonb;v_input jsonb;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'listing_edit_actor_changed' USING ERRCODE='42501'; END IF;
 -- Same account/profile/identity lock order as the existing location prepare.
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 v_terms:=listing_terms_private.normalize_terms(p_terms);
 v_input:=public.normalize_listing_creation_v1(p_input);
 PERFORM listing_terms_private.assert_compatible(v_terms,v_input->'price',v_input->'category_path');
 SELECT a.id,listing_terms_private.project_terms(t.transaction_kind,t.rental_period)
 INTO v_attempt,v_existing FROM listing_publication_private.attempts a
 LEFT JOIN listing_terms_private.attempt_terms t ON t.attempt_id=a.id
 WHERE a.actor_user_id=p_expected_user_id AND a.request_key=p_request_key FOR UPDATE OF a;
 IF v_attempt IS NOT NULL THEN
  IF v_existing IS NULL THEN RAISE EXCEPTION 'listing_terms_attachment_required' USING ERRCODE='22023'; END IF;
  IF v_existing IS DISTINCT FROM v_terms THEN
   RAISE EXCEPTION 'listing_terms_replay_conflict' USING ERRCODE='22023'; END IF;
 END IF;
 -- The existing prepare still verifies the original content/image fingerprint.
 v_result:=public.prepare_my_listing_publication_with_location_v1(
  p_expected_user_id,p_expected_identity_id,p_request_key,p_input,p_images,p_location_command);
 IF v_attempt IS NULL AND v_result->>'replayed'='true' THEN
  RAISE EXCEPTION 'listing_terms_attachment_required' USING ERRCODE='22023'; END IF;
 v_attempt:=(v_result->>'attempt_id')::uuid;
 IF v_attempt IS NULL OR NOT EXISTS(SELECT 1 FROM listing_publication_private.attempts a
  WHERE a.id=v_attempt AND a.actor_user_id=p_expected_user_id AND a.identity_id=p_expected_identity_id
   AND a.request_key=p_request_key) THEN
  RAISE EXCEPTION 'listing_terms_attempt_mismatch' USING ERRCODE='55000'; END IF;
 INSERT INTO listing_terms_private.attempt_terms(attempt_id,transaction_kind,rental_period)
 VALUES(v_attempt,v_terms->>'transaction_kind',v_terms->>'rental_period') ON CONFLICT(attempt_id) DO NOTHING;
 IF NOT EXISTS(SELECT 1 FROM listing_terms_private.attempt_terms t WHERE t.attempt_id=v_attempt
  AND listing_terms_private.project_terms(t.transaction_kind,t.rental_period)=v_terms) THEN
  RAISE EXCEPTION 'listing_terms_replay_conflict' USING ERRCODE='22023'; END IF;
 RETURN listing_terms_private.enrich_snapshot(v_result);
END;
$fn$;

CREATE FUNCTION public.get_my_listing_publication_journey_with_terms_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_request_key uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_result jsonb;
BEGIN
 v_result:=public.get_my_listing_publication_journey_v2(p_expected_user_id,p_expected_identity_id,p_request_key);
 RETURN jsonb_build_object('schema_version',3,'snapshot',listing_terms_private.enrich_snapshot(v_result->'snapshot'),
  'receipt',v_result->'receipt','intent_closed',v_result->'intent_closed');
END;
$fn$;

CREATE FUNCTION public.cancel_my_listing_publication_journey_with_terms_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_request_key uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_result jsonb;
BEGIN
 v_result:=public.cancel_my_listing_publication_journey_v2(p_expected_user_id,p_expected_identity_id,p_request_key);
 RETURN jsonb_build_object('schema_version',3,'snapshot',listing_terms_private.enrich_snapshot(v_result->'snapshot'),
  'receipt',v_result->'receipt','intent_closed',v_result->'intent_closed');
END;
$fn$;

CREATE FUNCTION listing_terms_private.attach_published_terms()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_terms jsonb;v_row public.listings;v_user uuid;v_identity uuid;
BEGIN
 SELECT listing_terms_private.project_terms(t.transaction_kind,t.rental_period),a.actor_user_id,a.identity_id
 INTO v_terms,v_user,v_identity FROM listing_terms_private.attempt_terms t
 JOIN listing_publication_private.attempts a ON a.id=t.attempt_id WHERE t.attempt_id=NEW.attempt_id;
 IF NOT FOUND THEN RETURN NEW; END IF; -- Immutable historical intent remains valid without new terms.
 SELECT * INTO v_row FROM public.listings WHERE id=NEW.listing_id;
 IF NOT FOUND OR NEW.state IS DISTINCT FROM 'published' OR v_row.identity_id IS DISTINCT FROM v_identity
  OR v_row.created_by_user_id IS DISTINCT FROM v_user THEN
  RAISE EXCEPTION 'listing_terms_attempt_mismatch' USING ERRCODE='55000'; END IF;
 PERFORM listing_terms_private.assert_compatible(v_terms,
  jsonb_build_object('kind',v_row.price_kind,'amount',public.listing_price_snapshot_v1(
   v_row.price_kind,v_row.price_amount,v_row.currency,v_row.price_revision,v_row.price)->>'amount','currency',v_row.currency),
  listing_terms_private.category_path(v_row));
 INSERT INTO listing_terms_private.listing_terms(listing_id,transaction_kind,rental_period,revision)
 VALUES(NEW.listing_id,v_terms->>'transaction_kind',v_terms->>'rental_period',1);
 RETURN NEW;
END;
$fn$;
CREATE TRIGGER attach_listing_offer_terms AFTER INSERT ON listing_publication_private.publications
 FOR EACH ROW EXECUTE FUNCTION listing_terms_private.attach_published_terms();

-- RELEASE 04_owner.sql
CREATE FUNCTION listing_terms_private.edit_snapshot(p_row public.listings)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_terms jsonb;v_revision bigint;
BEGIN
 SELECT listing_terms_private.project_terms(t.transaction_kind,t.rental_period),t.revision
 INTO v_terms,v_revision FROM listing_terms_private.listing_terms t WHERE t.listing_id=p_row.id;
 RETURN public.listing_basics_snapshot_v1(p_row)||jsonb_build_object(
  'schema_version',2,'terms',v_terms,'terms_revision',coalesce(v_revision,0)::text,
  'category_path',listing_terms_private.category_path(p_row));
END;
$fn$;

CREATE OR REPLACE FUNCTION public.get_my_listing_edit_v1(
 p_listing_id text,p_expected_identity_id uuid,p_expected_actor_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog,public,auth,pg_temp SET lock_timeout='2s' AS $fn$
DECLARE v_actor uuid:=public.listing_actor_uid_hosted_v1();v_row public.listings;
BEGIN
 IF v_actor IS NULL OR p_expected_actor_id IS DISTINCT FROM v_actor THEN
  RAISE EXCEPTION 'listing_edit_actor_changed' USING ERRCODE='42501'; END IF;
 v_row:=offer_location_private.lock_listing_details_v1(p_listing_id,p_expected_identity_id,v_actor,false);
 RETURN jsonb_build_object('schema_version',2,'actor_id',v_actor::text,
  'snapshot',listing_terms_private.edit_snapshot(v_row));
END;
$fn$;

CREATE FUNCTION public.save_my_listing_edit_with_terms_v1(
 p_listing_id text,p_expected_identity_id uuid,p_expected_actor_id uuid,
 p_expected_basics jsonb,p_basics jsonb,p_terms_change jsonb DEFAULT NULL,
 p_expected_terms_revision text DEFAULT NULL,p_price_change jsonb DEFAULT NULL,p_expected_price_revision text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_actor uuid:=public.listing_actor_uid_hosted_v1();v_row public.listings;
 v_old_terms jsonb;v_new_terms jsonb;v_revision bigint;v_result jsonb;v_pair boolean;
 v_changed boolean:=false;v_price jsonb;
BEGIN
 IF v_actor IS NULL OR p_expected_actor_id IS DISTINCT FROM v_actor THEN
  RAISE EXCEPTION 'listing_edit_actor_changed' USING ERRCODE='42501'; END IF;
 v_pair:=p_terms_change IS NOT NULL OR p_expected_terms_revision IS NOT NULL
  OR p_price_change IS NOT NULL OR p_expected_price_revision IS NOT NULL;
 IF v_pair AND (p_expected_terms_revision IS NULL OR p_price_change IS NULL OR p_expected_price_revision IS NULL) THEN
  RAISE EXCEPTION 'listing_terms_change_pair_required' USING ERRCODE='22023'; END IF;
 -- This closed helper locks account, profile, identity, immutable attempt,
 -- publication and listing in the same order as the details editor.
 v_row:=offer_location_private.lock_listing_details_v1(p_listing_id,p_expected_identity_id,v_actor,true);
 SELECT listing_terms_private.project_terms(t.transaction_kind,t.rental_period),t.revision
 INTO v_old_terms,v_revision FROM listing_terms_private.listing_terms t WHERE t.listing_id=v_row.id FOR UPDATE;
 v_revision:=coalesce(v_revision,0);
 IF v_pair THEN
  IF length(p_expected_terms_revision)>19 OR p_expected_terms_revision !~ '^(0|[1-9][0-9]*)$'
   OR p_expected_terms_revision::numeric>9223372036854775807 THEN
   RAISE EXCEPTION 'listing_terms_revision_invalid' USING ERRCODE='22023'; END IF;
  IF p_expected_terms_revision::bigint IS DISTINCT FROM v_revision THEN
   RAISE EXCEPTION 'listing_terms_conflict' USING ERRCODE='40001'; END IF;
  v_price:=public.normalize_listing_price_v1(p_price_change);
  IF p_terms_change IS NULL THEN
   IF v_old_terms IS NOT NULL THEN RAISE EXCEPTION 'listing_terms_invalid' USING ERRCODE='22023'; END IF;
   v_new_terms:=NULL;
  ELSE
   v_new_terms:=listing_terms_private.normalize_terms(p_terms_change);
   PERFORM listing_terms_private.assert_compatible(v_new_terms,v_price,listing_terms_private.category_path(v_row));
  END IF;
  v_changed:=v_new_terms IS DISTINCT FROM v_old_terms;
 END IF;
 -- This retained helper checks the basic-field baseline and the money revision
 -- before accepting no-ops, and delegates money writes to the dedicated writer.
 v_result:=public.save_my_listing_basics_v1(p_listing_id,p_expected_identity_id,
  p_expected_basics,p_basics,p_price_change,p_expected_price_revision);
 IF v_changed THEN
  IF v_revision=0 THEN
   INSERT INTO listing_terms_private.listing_terms(listing_id,transaction_kind,rental_period,revision)
   VALUES(v_row.id,v_new_terms->>'transaction_kind',v_new_terms->>'rental_period',1);
  ELSE
   UPDATE listing_terms_private.listing_terms SET transaction_kind=v_new_terms->>'transaction_kind',
    rental_period=v_new_terms->>'rental_period',revision=revision+1 WHERE listing_id=v_row.id;
  END IF;
 END IF;
 SELECT * INTO v_row FROM public.listings WHERE id=v_row.id;
 RETURN jsonb_build_object('schema_version',2,'actor_id',v_actor::text,
  'snapshot',listing_terms_private.edit_snapshot(v_row),
  'basics_changed',v_result->'basics_changed','price_changed',v_result->'price_changed','terms_changed',v_changed);
END;
$fn$;

-- RELEASE 05_search.sql
-- Full retained definition with the reviewed terms projection/filter changes.
CREATE FUNCTION public.search_public_marketplace_v2(p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0, p_identity_id uuid DEFAULT NULL::uuid, p_transaction_kind text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
 SET plan_cache_mode TO 'force_custom_plan'
AS $function$
DECLARE q text:=btrim(coalesce(p_search_query,''));loc text:=btrim(coalesce(p_location_query,''));
 cat text:=nullif(btrim(p_category),'');sub text:=nullif(btrim(p_subcategory),'');
 detail text:=nullif(btrim(p_detail_category),'');cond text:=nullif(btrim(p_condition),'');
 actor uuid:=public.listing_actor_uid_hosted_v1();query tsquery;result jsonb;
BEGIN
 IF p_transaction_kind IS NOT NULL AND p_transaction_kind NOT IN ('sale','wanted','free_transfer','rent') THEN
  RAISE EXCEPTION 'marketplace_search_filters' USING ERRCODE='22023'; END IF;
 IF char_length(q)>160 OR char_length(loc)>160 OR p_result_limit IS NULL OR p_result_limit NOT BETWEEN 1 AND 60
  OR p_result_offset IS NULL OR p_result_offset NOT BETWEEN 0 AND 100000 THEN
  RAISE EXCEPTION 'marketplace_search_input' USING ERRCODE='22023'; END IF;
 IF (cat IS NOT NULL AND (length(cat)>120 OR cat!~'^[a-z][a-z0-9_]*$'))
  OR (sub IS NOT NULL AND (length(sub)>160 OR sub!~'^[a-z][a-z0-9_]*$' OR cat IS NULL))
  OR (detail IS NOT NULL AND (length(detail)>160 OR detail!~'^[a-z][a-z0-9_]*$' OR sub IS NULL))
  OR (cond IS NOT NULL AND cond NOT IN('new','used','damaged'))
  OR (cat='horses' AND (detail IS NOT NULL OR (sub IS NOT NULL AND sub NOT IN('sale','free_transfer','lease','co_rider','wanted')))) THEN
  RAISE EXCEPTION 'marketplace_search_filters' USING ERRCODE='22023'; END IF;
 query:=plainto_tsquery('pg_catalog.simple'::regconfig,q);
 WITH viewer_hidden AS MATERIALIZED (SELECT provider_identity_id FROM provider_controls_private.hidden_providers
 WHERE viewer_user_id=actor AND hidden_until>statement_timestamp()), ordinary AS MATERIALIZED(
  SELECT 'listing'::text content_type,l.id::text content_id,l.id numeric_id,NULL::uuid horse_id,l.created_at,
   jsonb_build_object('content_type','listing','content_id',l.id::text,'offer_type',NULL,
    'terms',listing_terms_private.project_terms(terms.transaction_kind,terms.rental_period),
    'title',l.title,'description_preview',left(l.description,280),
    'price',public.listing_price_read_model_v1(l.price_kind,l.price_amount,l.currency,l.price_revision,l.price),
    'category',l.category,'subcategory',l.subcategory,
    'detail_category',CASE WHEN jsonb_typeof(l.details->'detailCategory')='string' THEN l.details->>'detailCategory' END,
    'condition',l.condition,'country',l.country,'city',l.city,
    'image_url',coalesce(img.thumb_url,img.medium_url,img.original_url,l.image),
    'seller_name',ip.display_name,'seller_slug',ip.slug,'seller_avatar_url',CASE WHEN ip.avatar_url ~* '^[[:space:]]*data:' THEN NULL ELSE ip.avatar_url END,'seller_type',i.type,'created_at',l.created_at) card
  FROM public.listings l
  LEFT JOIN listing_terms_private.listing_terms terms ON terms.listing_id=l.id
  JOIN LATERAL (
   SELECT account_identity.* FROM public.identities account_identity
   LEFT JOIN public.business_accounts account_business ON account_business.id=account_identity.business_account_id
   WHERE account_identity.id=l.identity_id AND account_identity.status='active'
    AND account_identity.type IN ('private','business')
    AND account_lifecycle_private.account_is_available(
     CASE WHEN account_identity.type='private' THEN account_identity.user_id ELSE account_business.owner_user_id END)
   OFFSET 0
  ) i ON true
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
  LEFT JOIN LATERAL(SELECT li.thumb_url,li.medium_url,li.original_url FROM public.listing_images li WHERE li.listing_id=l.id
   ORDER BY li.is_primary DESC NULLS LAST,li.sort_order ASC NULLS LAST,li.created_at ASC NULLS LAST,li.id LIMIT 1) img ON true
  WHERE NOT EXISTS(SELECT 1 FROM viewer_hidden vh WHERE vh.provider_identity_id=l.identity_id) AND l.status='active' AND (l.active_until IS NULL OR l.active_until>now())
   AND (p_identity_id IS NULL OR l.identity_id=p_identity_id)
   AND (p_transaction_kind IS NULL OR terms.transaction_kind=p_transaction_kind)
   AND (q='' OR public.public_listing_search_document_v1(l.title,l.description,l.category,l.subcategory,l.details)@@query)
   AND (cat IS NULL OR l.category=cat) AND (sub IS NULL OR l.subcategory=sub)
   AND (detail IS NULL OR (jsonb_typeof(l.details->'detailCategory')='string' AND l.details->>'detailCategory'=detail))
   AND (cond IS NULL OR l.condition=cond)
   AND (loc='' OR strpos(lower(coalesce(l.city,'')||' '||coalesce(l.country,'')),lower(loc))>0)
   AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE actor IS NOT NULL AND
    ((b.blocker_id=actor AND b.blocked_id=l.user_id) OR (b.blocked_id=actor AND b.blocker_id=l.user_id)))
 ), horses AS MATERIALIZED(
  SELECT 'horse_offer'::text content_type,h.id::text content_id,NULL::bigint numeric_id,h.id horse_id,h.created_at,
   jsonb_build_object('content_type','horse_offer','content_id',h.id,'offer_type',h.offer_type,'terms',NULL,
    'title',h.title,'description_preview',left(h.description,280),'price',horse_publication_private.public_price(h),
    'category','horses','subcategory',h.offer_type,'detail_category',NULL,'condition',NULL,'country','EE',
    'city',CASE WHEN h.offer_type='wanted' THEN h.details#>>'{wanted,search_area,city_or_municipality}' ELSE h.city END,
    'image_url',img.original_url,'seller_name',ip.display_name,'seller_slug',ip.slug,
    'seller_avatar_url',CASE WHEN ip.avatar_url ~* '^[[:space:]]*data:' THEN NULL ELSE ip.avatar_url END,'seller_type',i.type,'created_at',h.created_at) card
  FROM public.horse_offers h JOIN LATERAL (
   SELECT account_identity.* FROM public.identities account_identity
   LEFT JOIN public.business_accounts account_business ON account_business.id=account_identity.business_account_id
   WHERE account_identity.id=h.identity_id AND account_identity.status='active'
    AND account_identity.type IN ('private','business')
    AND account_lifecycle_private.account_is_available(
     CASE WHEN account_identity.type='private' THEN account_identity.user_id ELSE account_business.owner_user_id END)
   OFFSET 0
  ) i ON true
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
  LEFT JOIN LATERAL(SELECT im.original_url FROM public.horse_offer_images im WHERE im.horse_offer_id=h.id
   ORDER BY im.is_primary DESC,im.sort_order,im.created_at,im.id LIMIT 1) img ON true
  WHERE NOT EXISTS(SELECT 1 FROM viewer_hidden vh WHERE vh.provider_identity_id=h.identity_id) AND horse_publication_private.is_public(h.id) AND (p_identity_id IS NULL OR h.identity_id=p_identity_id)
   AND (p_transaction_kind IS NULL OR
    CASE h.offer_type WHEN 'lease' THEN 'rent' WHEN 'sale' THEN 'sale' WHEN 'wanted' THEN 'wanted'
     WHEN 'free_transfer' THEN 'free_transfer' END=p_transaction_kind)
   AND (cat IS NULL OR cat='horses') AND (sub IS NULL OR h.offer_type=sub) AND detail IS NULL AND cond IS NULL
   AND (q='' OR to_tsvector('pg_catalog.simple'::regconfig,coalesce(h.title,'')||' '||coalesce(h.description,'')||' '||
    coalesce(h.breed,'')||' '||coalesce(h.discipline,'')||' '||coalesce(h.details#>>'{wanted,preferred_breed}',''))@@query)
   AND (loc='' OR strpos(lower(CASE WHEN h.offer_type='wanted' THEN coalesce(h.details#>>'{wanted,search_area,city_or_municipality}','')
     ELSE coalesce(h.city,'') END||' EE'),lower(loc))>0)
   AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE actor IS NOT NULL AND
    ((b.blocker_id=actor AND b.blocked_id=h.created_by_user_id) OR (b.blocked_id=actor AND b.blocker_id=h.created_by_user_id)))
 ), matched AS MATERIALIZED(SELECT * FROM ordinary UNION ALL SELECT * FROM horses),
 page AS(SELECT * FROM matched ORDER BY created_at DESC,content_type,numeric_id DESC,horse_id DESC LIMIT p_result_limit OFFSET p_result_offset),
 totals AS(SELECT count(*) n FROM matched)
 SELECT jsonb_build_object('schema_version',2,'content_scope','marketplace','sort','newest',
  'items',coalesce((SELECT jsonb_agg(card ORDER BY created_at DESC,content_type,numeric_id DESC,horse_id DESC) FROM page),'[]'::jsonb),
  'total_count',n::text,'result_limit',p_result_limit,'result_offset',p_result_offset,
  'has_more',n>p_result_offset::bigint+p_result_limit,
  'next_offset',CASE WHEN n>p_result_offset::bigint+p_result_limit AND p_result_offset+p_result_limit<=100000 THEN p_result_offset+p_result_limit END,
  'window_limit_reached',n>p_result_offset::bigint+p_result_limit AND p_result_offset+p_result_limit>100000)
 INTO result FROM totals;
 RETURN result;
END $function$;

-- RELEASE 06_detail.sql
-- Full retained definition with the reviewed terms projection/filter changes.
CREATE OR REPLACE FUNCTION public.get_public_listing_detail_v1(p_listing_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
 SET "TimeZone" TO 'UTC'
AS $function$
DECLARE actor uuid:=public.listing_actor_uid_hosted_v1(); r public.listings%ROWTYPE; seller record; gallery jsonb; image_url text;
  detail_values jsonb; item jsonb:=NULL; has_more boolean:=false; id_value bigint;
BEGIN
  IF p_listing_id IS NULL OR char_length(p_listing_id)>20
     OR p_listing_id !~ '^(0|[1-9][0-9]*|-[1-9][0-9]*)$' THEN
    RAISE EXCEPTION 'public_listing_id_invalid' USING ERRCODE='22023';
  END IF;
  IF p_listing_id::numeric < -9223372036854775808
     OR p_listing_id::numeric > 9223372036854775807 THEN
    RAISE EXCEPTION 'public_listing_id_invalid' USING ERRCODE='22023';
  END IF;
  id_value:=p_listing_id::bigint;
  SELECT l.* INTO r FROM public.listings l
    JOIN public.identities i ON i.id=l.identity_id AND i.status='active'
    JOIN public.identity_profiles ip ON ip.identity_id=i.id
    LEFT JOIN public.business_accounts account_business ON account_business.id=i.business_account_id
    WHERE l.id=id_value AND l.status='active'
      -- Deliberately preserves public detail/search NULL-expiry semantics.
      AND (l.active_until IS NULL OR l.active_until>now())
      AND i.type IN ('private','business')
      AND account_lifecycle_private.account_is_available(
        CASE WHEN i.type='private' THEN i.user_id ELSE account_business.owner_user_id END)
      AND NOT EXISTS (SELECT 1 FROM public.user_blocks b WHERE actor IS NOT NULL
        AND ((b.blocker_id=actor AND b.blocked_id=l.user_id)
          OR (b.blocked_id=actor AND b.blocker_id=l.user_id)));
  IF FOUND THEN
    SELECT ip.display_name,ip.slug,ip.avatar_url,i.type INTO seller
      FROM public.identities i JOIN public.identity_profiles ip ON ip.identity_id=i.id
      WHERE i.id=r.identity_id AND i.status='active';
    -- Small bounded gallery, stable tiebreaks, identical first-image rule to search v2.
    WITH ordered AS (
      SELECT li.id,li.thumb_url,li.medium_url,li.original_url,li.is_primary,li.sort_order,
        row_number() OVER (ORDER BY li.is_primary DESC NULLS LAST,li.sort_order ASC NULLS LAST,
          li.created_at ASC NULLS LAST,li.id ASC) AS position
      FROM public.listing_images li WHERE li.listing_id=r.id
      ORDER BY li.is_primary DESC NULLS LAST,li.sort_order ASC NULLS LAST,
        li.created_at ASC NULLS LAST,li.id ASC LIMIT 11
    ) SELECT coalesce(jsonb_agg(jsonb_build_object('id',o.id::text,'thumb_url',o.thumb_url,
        'medium_url',o.medium_url,'original_url',o.original_url,'is_primary',o.is_primary,
        'sort_order',o.sort_order) ORDER BY o.position) FILTER (WHERE o.position<=10),'[]'::jsonb),
        coalesce(bool_or(o.position>10),false)
      INTO gallery,has_more FROM ordered o;
    image_url:=coalesce(gallery->0->>'thumb_url',gallery->0->>'medium_url',
      gallery->0->>'original_url',r.image);
    detail_values:=public.public_listing_detail_values_v1(r);
    item:=jsonb_build_object('content_type','listing','content_id',r.id::text,
      'title',left(r.title,4096),'description',left(r.description,32768),
      'title_truncated',coalesce(char_length(r.title)>4096,false),
      'description_truncated',coalesce(char_length(r.description)>32768,false),
      'price',public.listing_price_read_model_v1(r.price_kind,r.price_amount,r.currency,r.price_revision,r.price),
      'terms',(SELECT listing_terms_private.project_terms(t.transaction_kind,t.rental_period)
        FROM listing_terms_private.listing_terms t WHERE t.listing_id=r.id),
      'category',r.category,'subcategory',r.subcategory,
      'detail_category',CASE WHEN jsonb_typeof(r.details->'detailCategory')='string'
        THEN r.details->>'detailCategory' ELSE NULL END,
      'condition',r.condition,'country',r.country,'city',r.city,
      'image_url',image_url,'images',gallery,'images_has_more',has_more,
      'details',detail_values->'fields','details_truncated',detail_values->'truncated',
      'seller_name',seller.display_name,'seller_slug',seller.slug,'seller_avatar_url',CASE WHEN seller.avatar_url ~* '^[[:space:]]*data:' THEN NULL ELSE seller.avatar_url END,
      'seller_type',seller.type,'created_at',r.created_at,'active_until',r.active_until);
  END IF;
  -- Hidden, missing and blocked IDs are indistinguishable. No owner bypass here.
  RETURN jsonb_build_object('schema_version',2,'content_scope','public_ordinary_listing_detail',
    'requested_id',p_listing_id,'item',item);
END $function$;

-- RELEASE 07_profile.sql
-- Full retained definition with the reviewed terms projection/filter changes.
CREATE OR REPLACE FUNCTION public.get_public_profile_marketplace_v2(p_seller_slug text, p_store_category_id uuid DEFAULT NULL::uuid, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
 SET plan_cache_mode TO 'force_custom_plan'
 SET "TimeZone" TO 'UTC'
AS $function$
DECLARE actor uuid:=public.listing_actor_uid_hosted_v1();
 identity_value uuid;profile_identities uuid[];result jsonb;
 account_owner uuid;
BEGIN
 IF p_seller_slug IS NULL OR char_length(p_seller_slug)<1 OR char_length(p_seller_slug)>160
  OR p_seller_slug<>btrim(p_seller_slug) THEN
  RAISE EXCEPTION 'public_profile_slug_invalid' USING ERRCODE='22023';END IF;
 IF p_result_limit IS NULL OR p_result_limit<1 OR p_result_limit>60
  OR p_result_offset IS NULL OR p_result_offset<0 OR p_result_offset>100000 THEN
  RAISE EXCEPTION 'public_profile_pagination_invalid' USING ERRCODE='22023';END IF;
 -- Reject ambiguous legacy slugs without merging identities or depending on
 -- the viewer's selected identity. Two matching rows are enough to reject.
 SELECT array_agg(candidate.identity_id) INTO profile_identities FROM (
  SELECT ip.identity_id FROM public.identity_profiles ip
  JOIN public.identities i ON i.id=ip.identity_id AND i.status='active'
  WHERE ip.slug=p_seller_slug LIMIT 2
 ) candidate;
 IF cardinality(profile_identities)=1 THEN identity_value:=profile_identities[1];END IF;
 -- Resolve the sole viewed profile's account once, before any content/category read.
 -- A creator or member never substitutes for the canonical business owner.
 IF identity_value IS NOT NULL THEN
  SELECT CASE WHEN account_identity.type='private' THEN account_identity.user_id
   WHEN account_identity.type='business' THEN account_business.owner_user_id END
  INTO account_owner
  FROM public.identities account_identity
  LEFT JOIN public.business_accounts account_business ON account_business.id=account_identity.business_account_id
  WHERE account_identity.id=identity_value;
  IF NOT account_lifecycle_private.account_is_available(account_owner) THEN identity_value:=NULL;END IF;
 END IF;
 WITH RECURSIVE category_scope(id) AS (
  SELECT c.id FROM public.store_categories c
   WHERE c.id=p_store_category_id AND c.identity_id=identity_value
  UNION
  SELECT c.id FROM public.store_categories c JOIN category_scope s ON c.parent_id=s.id
   WHERE c.identity_id=identity_value
 ), ordinary AS MATERIALIZED (
  SELECT 'listing'::text content_type,l.id numeric_id,NULL::uuid horse_id,l.created_at,
   jsonb_build_object('content_type','listing','content_id',l.id::text,'offer_type',NULL,
    'terms',listing_terms_private.project_terms(terms.transaction_kind,terms.rental_period),
    'title',l.title,'description_preview',left(l.description,280),
    'price',public.listing_price_read_model_v1(l.price_kind,l.price_amount,l.currency,l.price_revision,l.price),
    'category',l.category,'subcategory',l.subcategory,
    'detail_category',CASE WHEN jsonb_typeof(l.details->'detailCategory')='string' THEN l.details->>'detailCategory' END,
    'condition',l.condition,'country',l.country,'city',l.city,
    'image_url',coalesce(img.thumb_url,img.medium_url,img.original_url,l.image),
    'seller_name',ip.display_name,'seller_slug',ip.slug,'seller_avatar_url',ip.avatar_url,
    'seller_type',i.type,'created_at',l.created_at) card
  FROM public.listings l
  LEFT JOIN listing_terms_private.listing_terms terms ON terms.listing_id=l.id
  JOIN public.identities i ON i.id=l.identity_id AND i.status='active'
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
  LEFT JOIN LATERAL (
   SELECT li.thumb_url,li.medium_url,li.original_url FROM public.listing_images li WHERE li.listing_id=l.id
   ORDER BY li.is_primary DESC NULLS LAST,li.sort_order ASC NULLS LAST,li.created_at ASC NULLS LAST,li.id ASC LIMIT 1
  ) img ON true
  WHERE l.identity_id=identity_value AND l.status='active' AND l.active_until>now()
   AND NOT EXISTS (SELECT 1 FROM public.user_blocks b WHERE actor IS NOT NULL
    AND ((b.blocker_id=actor AND b.blocked_id=l.user_id) OR (b.blocked_id=actor AND b.blocker_id=l.user_id)))
   AND (p_store_category_id IS NULL OR EXISTS (
    SELECT 1 FROM public.listing_store_categories x JOIN category_scope s ON s.id=x.store_category_id
    WHERE x.listing_id=l.id))
 ), horses AS MATERIALIZED (
  SELECT 'horse_offer'::text content_type,NULL::bigint numeric_id,h.id horse_id,h.created_at,
   jsonb_build_object('content_type','horse_offer','content_id',h.id,'offer_type',h.offer_type,'terms',NULL,
    'title',h.title,'description_preview',left(h.description,280),'price',horse_publication_private.public_price(h),
    'category','horses','subcategory',h.offer_type,'detail_category',NULL,'condition',NULL,'country','EE',
    'city',CASE WHEN h.offer_type='wanted' THEN h.details#>>'{wanted,search_area,city_or_municipality}' ELSE h.city END,
    'image_url',img.original_url,'seller_name',ip.display_name,'seller_slug',ip.slug,
    'seller_avatar_url',ip.avatar_url,'seller_type',i.type,'created_at',h.created_at) card
  FROM public.horse_offers h JOIN public.identities i ON i.id=h.identity_id AND i.status='active'
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
  LEFT JOIN LATERAL (
   SELECT im.original_url FROM public.horse_offer_images im WHERE im.horse_offer_id=h.id
   ORDER BY im.is_primary DESC,im.sort_order,im.created_at,im.id LIMIT 1
  ) img ON true
  WHERE h.identity_id=identity_value AND horse_publication_private.is_public(h.id)
   AND (p_store_category_id IS NULL OR EXISTS (
    SELECT 1 FROM public.horse_offer_store_categories x JOIN category_scope s ON s.id=x.store_category_id
    WHERE x.horse_offer_id=h.id))
   AND NOT EXISTS (SELECT 1 FROM public.user_blocks b WHERE actor IS NOT NULL
    AND ((b.blocker_id=actor AND b.blocked_id=h.created_by_user_id)
     OR (b.blocked_id=actor AND b.blocker_id=h.created_by_user_id)))
 ), matched AS MATERIALIZED (SELECT * FROM ordinary UNION ALL SELECT * FROM horses),
 page AS (
  SELECT * FROM matched ORDER BY created_at DESC,content_type,numeric_id DESC,horse_id DESC
  LIMIT p_result_limit OFFSET p_result_offset
 ), totals AS (SELECT count(*) n FROM matched)
 SELECT jsonb_build_object('schema_version',3,'content_scope','public_profile_marketplace',
  'seller_slug',p_seller_slug,'profile_available',identity_value IS NOT NULL,
  'store_category_id',p_store_category_id::text,'sort','newest',
  'items',coalesce((SELECT jsonb_agg(card ORDER BY created_at DESC,content_type,numeric_id DESC,horse_id DESC) FROM page),'[]'::jsonb),
  'total_count',n::text,'result_limit',p_result_limit,'result_offset',p_result_offset,
  'has_more',n>p_result_offset::bigint+p_result_limit,
  'next_offset',CASE WHEN n>p_result_offset::bigint+p_result_limit AND p_result_offset+p_result_limit<=100000
   THEN p_result_offset+p_result_limit ELSE NULL END,
  'window_limit_reached',n>p_result_offset::bigint+p_result_limit AND p_result_offset+p_result_limit>100000)
 INTO result FROM totals;
 RETURN result;
END $function$;

-- RELEASE 08_my_area.sql
-- Full retained definition with the reviewed terms projection/filter changes.
CREATE OR REPLACE FUNCTION public.get_my_marketplace_items_v3(p_expected_identity_id uuid, p_result_limit integer DEFAULT 30, p_result_offset integer DEFAULT 0, p_status_filter text DEFAULT 'all'::text, p_search_query text DEFAULT ''::text, p_store_category_filter uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
 SET "TimeZone" TO 'UTC'
AS $function$
DECLARE
  v_actor uuid := public.listing_actor_uid_hosted_v1();
  v_identity uuid;
  v_result jsonb;
  v_status text := coalesce(nullif(lower(btrim(p_status_filter)),''),'all');
  v_search text := btrim(coalesce(p_search_query,''));
BEGIN
  -- This call authenticates even an empty/no-results page.
  v_identity := public.require_my_active_identity_v2();
  IF p_expected_identity_id IS NULL OR p_expected_identity_id <> v_identity THEN
    RAISE EXCEPTION 'owner_read_identity_changed' USING ERRCODE='42501';
  END IF;
  IF p_result_limit IS NULL OR p_result_limit < 1 OR p_result_limit > 100
    OR p_result_offset IS NULL OR p_result_offset < 0 OR p_result_offset > 100000
    OR char_length(v_status) > 40 OR char_length(v_search) > 200 THEN
    RAISE EXCEPTION 'owner_read_request_invalid' USING ERRCODE='22023';
  END IF;

  WITH owner_window AS MATERIALIZED (
    SELECT * FROM public.get_my_marketplace_items_v1(
      p_result_limit+1,p_result_offset,v_status,v_search,p_store_category_filter
    ) WITH ORDINALITY
  ), owner_page AS MATERIALIZED (
    SELECT * FROM owner_window ORDER BY ordinality LIMIT p_result_limit
  ), priced AS (
    SELECT item.ordinality,
      jsonb_build_object(
        'content_type',item.content_type,'content_id',item.content_id,
        'identity_id',item.identity_id,
        'source_status',item.source_status,'lifecycle_status',item.lifecycle_status,
        'content_variant',item.content_variant,
        'terms',listing_terms_private.project_terms(terms.transaction_kind,terms.rental_period),
        'title',left(coalesce(item.title,''),512),
        'title_truncated',char_length(coalesce(item.title,'')) > 512,
        'description_excerpt',left(coalesce(item.description,''),512),
        'description_truncated',char_length(coalesce(item.description,'')) > 512,
        'image_url',item.image_url,'category',item.category,'subcategory',item.subcategory,
        'condition',item.condition,
        -- Wanted search area comes ONLY from the whitelist, never horse/seller location.
        'city',CASE WHEN item.content_variant = 'wanted' THEN NULL ELSE item.city END,
        'region',CASE WHEN item.content_variant = 'wanted' THEN NULL ELSE item.region END,
        'location_label',CASE WHEN item.content_variant = 'wanted' THEN NULL ELSE item.location_label END,
        'active_until',item.active_until,'published_at',item.published_at,
        'created_at',item.created_at,'sort_at',item.sort_at,
        'money',CASE
          WHEN item.content_type = 'listing' THEN jsonb_build_object(
            'role','listing_price','value',public.listing_price_read_model_v1(
              listing.price_kind,listing.price_amount,listing.currency,listing.price_revision,listing.price))
          WHEN item.content_variant = 'wanted' THEN jsonb_build_object(
            'role','wanted_budget','value',public.project_horse_wanted_owner_summary_v2(offer.details))
          ELSE jsonb_build_object('role','horse_offer_price','value',
            public.horse_owner_price_read_v1(offer.offer_type,offer.price_type,offer.price_amount,offer.currency))
        END
      ) AS value
    FROM owner_page item
    -- Typed primary-key lookups only on the selected page, not client-side N+1 requests.
    LEFT JOIN public.listings listing
      ON listing.id = CASE WHEN item.content_type='listing' THEN item.content_id::bigint ELSE NULL END
      AND listing.identity_id = v_identity
    LEFT JOIN listing_terms_private.listing_terms terms ON terms.listing_id=listing.id
    LEFT JOIN public.horse_offers offer
      ON offer.id = CASE WHEN item.content_type='horse_offer' THEN item.content_id::uuid ELSE NULL END
      AND offer.identity_id = v_identity
  )
  SELECT jsonb_build_object(
    'schema_version',4,'actor_id',v_actor,'identity_id',v_identity,
    'result_limit',p_result_limit,'result_offset',p_result_offset,
    'has_more',(SELECT count(*) > p_result_limit FROM owner_window),
    'next_offset',CASE WHEN (SELECT count(*) > p_result_limit FROM owner_window)
      AND p_result_offset + p_result_limit <= 100000 THEN p_result_offset + p_result_limit ELSE NULL END,
    'window_limit_reached',(SELECT count(*) > p_result_limit FROM owner_window)
      AND p_result_offset + p_result_limit > 100000,
    'items',coalesce((SELECT jsonb_agg(value ORDER BY ordinality) FROM priced),'[]'::jsonb)
  ) INTO v_result;
  RETURN v_result;
END;
$function$;

-- RELEASE 09_message_price.sql
-- Only newly attached message cards use this presentation. Sent cards are never updated.
CREATE FUNCTION listing_terms_private.message_price(p_row public.listings)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_terms listing_terms_private.listing_terms;v_label text;v_period text;
BEGIN
 SELECT * INTO v_terms FROM listing_terms_private.listing_terms WHERE listing_id=p_row.id;
 IF v_terms.transaction_kind IS NULL THEN RETURN p_row.price; END IF;
 v_label:=public.listing_price_legacy_label_v1(public.listing_price_read_model_v1(
  p_row.price_kind,p_row.price_amount,p_row.currency,p_row.price_revision,p_row.price));
 IF v_terms.transaction_kind='free_transfer' THEN RETURN 'Tasuta üleandmine'; END IF;
 IF v_terms.transaction_kind='wanted' THEN
  RETURN CASE p_row.price_kind WHEN 'fixed' THEN 'Ostueelarve kuni '||v_label
   WHEN 'negotiable' THEN 'Ostueelarve kokkuleppel' ELSE 'Ostusoov' END;
 END IF;
 IF v_terms.transaction_kind='rent' THEN
  v_period:=CASE v_terms.rental_period WHEN 'hour' THEN 'tund' WHEN 'day' THEN 'päev'
   WHEN 'week' THEN 'nädal' WHEN 'month' THEN 'kuu' WHEN 'year' THEN 'aasta' END;
  RETURN (CASE p_row.price_kind WHEN 'fixed' THEN v_label
   WHEN 'negotiable' THEN 'Rendihind kokkuleppel' ELSE 'Rendihind täpsustamata' END)
   ||CASE WHEN v_period IS NULL THEN '' ELSE ' / '||v_period END;
 END IF;
 RETURN v_label;
END;
$fn$;

-- RELEASE 10_message_snapshot.sql
-- Full retained definition with the reviewed terms projection/filter changes.
CREATE OR REPLACE FUNCTION messaging_private_v2.offer_snapshot_v1(p_conversation bigint, p_type text, p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
 SET lock_timeout TO '2s'
AS $function$
DECLARE c public.conversations%ROWTYPE;l public.listings%ROWTYPE;s jsonb;card jsonb;
 owner_user uuid;owner_identity uuid;expires timestamptz;
BEGIN
 PERFORM messaging_private_v2.validate_offer_intent_v1(p_type,p_id);
 IF p_type IS NULL THEN RETURN NULL; END IF;
 SELECT * INTO c FROM public.conversations WHERE id=p_conversation;
 IF NOT FOUND THEN RAISE EXCEPTION 'message_thread_unavailable' USING ERRCODE='42501'; END IF;
 CASE p_type
 WHEN 'listing' THEN
  SELECT * INTO l FROM public.listings WHERE id=p_id::bigint FOR SHARE;
  IF NOT FOUND OR l.status<>'active' OR l.active_until IS NULL OR l.active_until<=clock_timestamp()
   OR (public.listing_contact_is_managed_v1(p_conversation,l.id) AND NOT EXISTS(
    SELECT 1 FROM listing_publication_private.publications p WHERE p.listing_id=l.id AND p.state='published')) THEN
   RAISE EXCEPTION 'message_offer_unavailable' USING ERRCODE='42501'; END IF;
  s:=jsonb_build_object('user_id',l.user_id,'identity_id',l.identity_id,
   'card',jsonb_build_object('id',l.id::text,'title',l.title,'image',l.image,'price',listing_terms_private.message_price(l)));
 WHEN 'horse_offer' THEN s:=horse_publication_private.contact_snapshot(p_id::uuid);
 WHEN 'service' THEN
  s:=service_publication_private.contact_snapshot(p_id::uuid);
  SELECT active_until INTO expires FROM service_publication_private.activity WHERE service_id=p_id::uuid FOR SHARE;
  IF NOT FOUND OR expires IS NULL OR expires<=clock_timestamp() THEN RAISE EXCEPTION 'message_offer_unavailable' USING ERRCODE='42501'; END IF;
 WHEN 'job' THEN
  s:=jobs_private.contact_snapshot(p_id::uuid);
  SELECT active_until INTO expires FROM public.jobs WHERE id=p_id::uuid;
  IF expires IS NULL OR expires<=clock_timestamp() THEN RAISE EXCEPTION 'message_offer_unavailable' USING ERRCODE='42501'; END IF;
 END CASE;
 owner_user:=(s->>'user_id')::uuid;owner_identity:=(s->>'identity_id')::uuid;
 IF owner_user IS NULL OR owner_identity IS NULL OR NOT (
  (owner_user=c.buyer_id AND owner_identity=c.buyer_identity_id)
  OR (owner_user=c.seller_id AND owner_identity=c.seller_identity_id)) THEN
  RAISE EXCEPTION 'message_offer_unavailable' USING ERRCODE='42501'; END IF;
 IF p_type='horse_offer' AND ((s->>'active_until') IS NULL OR (s->>'active_until')::timestamptz<=clock_timestamp()) THEN
  RAISE EXCEPTION 'message_offer_unavailable' USING ERRCODE='42501'; END IF;
 card:=s->'card';
 -- Match the bounded existing message-card contract while freezing sent values.
 card:=jsonb_build_object('id',p_id,'title',left(card->>'title',200),
  'image',CASE WHEN length(card->>'image')<=2048 THEN card->>'image' ELSE NULL END,
  'price',left(card->>'price',200)) || CASE WHEN p_type='listing' THEN '{}'::jsonb ELSE jsonb_build_object('content_type',p_type) END;
 RETURN card;
END $function$;

-- RELEASE 11_privileges.sql
-- New public entry points are closed before granting their exact API role.
REVOKE ALL ON ALL TABLES IN SCHEMA listing_terms_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA listing_terms_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.prepare_my_listing_publication_with_terms_v1(uuid,uuid,uuid,jsonb,jsonb,jsonb,jsonb),
 public.get_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid),
 public.cancel_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid),
 public.save_my_listing_edit_with_terms_v1(text,uuid,uuid,jsonb,jsonb,jsonb,text,jsonb,text),
 public.search_public_marketplace_v2(text,text,text,text,text,text,integer,integer,uuid,text)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.prepare_my_listing_publication_with_terms_v1(uuid,uuid,uuid,jsonb,jsonb,jsonb,jsonb),
 public.get_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid),
 public.cancel_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid),
 public.save_my_listing_edit_with_terms_v1(text,uuid,uuid,jsonb,jsonb,jsonb,text,jsonb,text)
 TO authenticated;
GRANT EXECUTE ON FUNCTION public.search_public_marketplace_v2(text,text,text,text,text,text,integer,integer,uuid,text)
 TO anon,authenticated;

-- Their retained definer helpers still execute internally. Stale browser writes
-- cannot omit terms or bypass the coupled money/terms command after cutover.
REVOKE EXECUTE ON FUNCTION public.prepare_my_listing_publication_v1(uuid,uuid,uuid,jsonb,jsonb),
 public.prepare_my_listing_publication_with_location_v1(uuid,uuid,uuid,jsonb,jsonb,jsonb),
 public.save_my_listing_edit_v1(text,uuid,uuid,jsonb,jsonb,jsonb,text),
 public.save_my_listing_basics_v1(text,uuid,jsonb,jsonb,jsonb,text),
 public.set_my_listing_price_core_v1(text,uuid,text,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;

-- Current V2 uses only the new mixed search and upgraded profile/detail readers.
-- Table SELECT remains untouched: current store-category management uses it.
REVOKE EXECUTE ON FUNCTION public.search_public_marketplace_v1(text,text,text,text,text,text,integer,integer,uuid),
 public.search_public_listings_v1(text,text,text,text,text,text,integer,integer),
 public.search_public_listings_v2(text,text,text,text,text,text,integer,integer),
 public.get_public_profile_listings_v1(text,uuid,integer,integer),
 public.get_public_profile_marketplace_v1(text,uuid,integer,integer)
 FROM PUBLIC,anon,authenticated,service_role;

-- Current V2 table access is read-only (store-category ownership lookup). All
-- managed content/photo writes already use checked definer RPCs. Close the old
-- browser raw-DML route so it cannot create untyped listings or bypass commands.
-- Dedicated writers, service_role and existing SELECT privileges are preserved.
REVOKE INSERT,UPDATE,DELETE ON TABLE public.listings,public.listing_images
 FROM PUBLIC,anon,authenticated;

DO $terms_after$
DECLARE snapshot jsonb;
BEGIN
 SELECT result INTO snapshot FROM (
WITH requested_functions(signature,schema_name,function_name,argument_types) AS (VALUES
('account_lifecycle_private.account_is_available(uuid)','account_lifecycle_private','account_is_available',ARRAY['uuid']::text[]),
('auth.uid()','auth','uid',ARRAY[]::text[]),
('listing_publication_private.allocate_managed_publication_attempt_v1(uuid,uuid,uuid,bytea,jsonb,jsonb)','listing_publication_private','allocate_managed_publication_attempt_v1',ARRAY['uuid','uuid','uuid','bytea','jsonb','jsonb']::text[]),
('listing_publication_private.apply_final(uuid,jsonb,text)','listing_publication_private','apply_final',ARRAY['uuid','jsonb','text']::text[]),
('listing_publication_private.assert_hosted_preview_actor(uuid)','listing_publication_private','assert_hosted_preview_actor',ARRAY['uuid']::text[]),
('listing_publication_private.assert_ordinary_publication_v1(uuid)','listing_publication_private','assert_ordinary_publication_v1',ARRAY['uuid']::text[]),
('listing_publication_private.final_material(uuid)','listing_publication_private','final_material',ARRAY['uuid']::text[]),
('listing_publication_private.final_receipt(uuid)','listing_publication_private','final_receipt',ARRAY['uuid']::text[]),
('listing_publication_private.guard_managed_listing()','listing_publication_private','guard_managed_listing',ARRAY[]::text[]),
('listing_publication_private.protect_attempt()','listing_publication_private','protect_attempt',ARRAY[]::text[]),
('listing_publication_private.protect_publication()','listing_publication_private','protect_publication',ARRAY[]::text[]),
('listing_publication_private.require_actor(uuid,uuid)','listing_publication_private','require_actor',ARRAY['uuid','uuid']::text[]),
('listing_publication_private.snapshot(uuid)','listing_publication_private','snapshot',ARRAY['uuid']::text[]),
('messaging_private_v2.offer_snapshot_v1(bigint,text,text)','messaging_private_v2','offer_snapshot_v1',ARRAY['bigint','text','text']::text[]),
('offer_location_private.attach_listing_location()','offer_location_private','attach_listing_location',ARRAY[]::text[]),
('offer_location_private.bind_location(uuid,uuid,text,uuid,jsonb)','offer_location_private','bind_location',ARRAY['uuid','uuid','text','uuid','jsonb']::text[]),
('offer_location_private.consume_selection(uuid,uuid,jsonb)','offer_location_private','consume_selection',ARRAY['uuid','uuid','jsonb']::text[]),
('offer_location_private.listing_details_snapshot_v1(public.listings)','offer_location_private','listing_details_snapshot_v1',ARRAY['public.listings']::text[]),
('offer_location_private.lock_listing_details_v1(text,uuid,uuid,boolean)','offer_location_private','lock_listing_details_v1',ARRAY['text','uuid','uuid','boolean']::text[]),
('offer_location_private.resolve_location(uuid,uuid,text,uuid,jsonb,jsonb)','offer_location_private','resolve_location',ARRAY['uuid','uuid','text','uuid','jsonb','jsonb']::text[]),
('profile_location_private.lock_owner(uuid,uuid)','profile_location_private','lock_owner',ARRAY['uuid','uuid']::text[]),
('profile_location_private.require_account(uuid)','profile_location_private','require_account',ARRAY['uuid']::text[]),
('public.current_user_has_identity_access(uuid)','public','current_user_has_identity_access',ARRAY['uuid']::text[]),
('public.get_my_listing_details_v1(text,uuid,uuid)','public','get_my_listing_details_v1',ARRAY['text','uuid','uuid']::text[]),
('public.get_my_listing_edit_v1(text,uuid,uuid)','public','get_my_listing_edit_v1',ARRAY['text','uuid','uuid']::text[]),
('public.get_my_listing_publication_confirmation_v1(uuid,uuid,uuid)','public','get_my_listing_publication_confirmation_v1',ARRAY['uuid','uuid','uuid']::text[]),
('public.get_my_listing_publication_v1(uuid,uuid,uuid)','public','get_my_listing_publication_v1',ARRAY['uuid','uuid','uuid']::text[]),
('public.get_my_marketplace_items_v1(integer,integer,text,text,uuid)','public','get_my_marketplace_items_v1',ARRAY['integer','integer','text','text','uuid']::text[]),
('public.get_my_marketplace_items_v3(uuid,integer,integer,text,text,uuid)','public','get_my_marketplace_items_v3',ARRAY['uuid','integer','integer','text','text','uuid']::text[]),
('public.get_my_marketplace_message_thread_v2(uuid,uuid,text,text,text)','public','get_my_marketplace_message_thread_v2',ARRAY['uuid','uuid','text','text','text']::text[]),
('public.get_my_offer_message_thread_v1(uuid,uuid,text,text,text,text)','public','get_my_offer_message_thread_v1',ARRAY['uuid','uuid','text','text','text','text']::text[]),
('public.get_public_listing_detail_v1(text)','public','get_public_listing_detail_v1',ARRAY['text']::text[]),
('public.get_public_profile_listings_v1(text,uuid,integer,integer)','public','get_public_profile_listings_v1',ARRAY['text','uuid','integer','integer']::text[]),
('public.get_public_profile_marketplace_v1(text,uuid,integer,integer)','public','get_public_profile_marketplace_v1',ARRAY['text','uuid','integer','integer']::text[]),
('public.get_public_profile_marketplace_v2(text,uuid,integer,integer)','public','get_public_profile_marketplace_v2',ARRAY['text','uuid','integer','integer']::text[]),
('public.guard_listing_price_v2()','public','guard_listing_price_v2',ARRAY[]::text[]),
('public.listing_actor_uid_hosted_v1()','public','listing_actor_uid_hosted_v1',ARRAY[]::text[]),
('public.listing_basics_search_text_v1(public.listings)','public','listing_basics_search_text_v1',ARRAY['public.listings']::text[]),
('public.listing_basics_snapshot_v1(public.listings)','public','listing_basics_snapshot_v1',ARRAY['public.listings']::text[]),
('public.listing_basics_values_v1(public.listings)','public','listing_basics_values_v1',ARRAY['public.listings']::text[]),
('public.listing_create_category_path_valid_v1(jsonb)','public','listing_create_category_path_valid_v1',ARRAY['jsonb']::text[]),
('public.listing_price_currency_scale_v1(text)','public','listing_price_currency_scale_v1',ARRAY['text']::text[]),
('public.listing_price_legacy_label_v1(jsonb)','public','listing_price_legacy_label_v1',ARRAY['jsonb']::text[]),
('public.listing_price_read_model_v1(text,numeric,text,bigint,text)','public','listing_price_read_model_v1',ARRAY['text','numeric','text','bigint','text']::text[]),
('public.listing_price_snapshot_v1(text,numeric,text,bigint,text)','public','listing_price_snapshot_v1',ARRAY['text','numeric','text','bigint','text']::text[]),
('public.listing_price_tuple_valid_v1(text,numeric,text,bigint,text)','public','listing_price_tuple_valid_v1',ARRAY['text','numeric','text','bigint','text']::text[]),
('public.lock_my_listing_basics_v1(text,uuid,boolean)','public','lock_my_listing_basics_v1',ARRAY['text','uuid','boolean']::text[]),
('public.normalize_listing_basics_v1(jsonb)','public','normalize_listing_basics_v1',ARRAY['jsonb']::text[]),
('public.normalize_listing_create_location_v1(jsonb)','public','normalize_listing_create_location_v1',ARRAY['jsonb']::text[]),
('public.normalize_listing_creation_v1(jsonb)','public','normalize_listing_creation_v1',ARRAY['jsonb']::text[]),
('public.normalize_listing_price_v1(jsonb)','public','normalize_listing_price_v1',ARRAY['jsonb']::text[]),
('public.prepare_my_listing_publication_v1(uuid,uuid,uuid,jsonb,jsonb)','public','prepare_my_listing_publication_v1',ARRAY['uuid','uuid','uuid','jsonb','jsonb']::text[]),
('public.prepare_my_listing_publication_with_location_v1(uuid,uuid,uuid,jsonb,jsonb,jsonb)','public','prepare_my_listing_publication_with_location_v1',ARRAY['uuid','uuid','uuid','jsonb','jsonb','jsonb']::text[]),
('public.publish_my_listing_v1(uuid,uuid,uuid,text)','public','publish_my_listing_v1',ARRAY['uuid','uuid','uuid','text']::text[]),
('public.require_listing_create_keys_v1(jsonb,text[])','public','require_listing_create_keys_v1',ARRAY['jsonb','text[]']::text[]),
('public.require_my_active_identity_v2()','public','require_my_active_identity_v2',ARRAY[]::text[]),
('public.save_my_listing_basics_v1(text,uuid,jsonb,jsonb,jsonb,text)','public','save_my_listing_basics_v1',ARRAY['text','uuid','jsonb','jsonb','jsonb','text']::text[]),
('public.save_my_listing_details_v1(text,uuid,uuid,uuid,text,jsonb,jsonb)','public','save_my_listing_details_v1',ARRAY['text','uuid','uuid','uuid','text','jsonb','jsonb']::text[]),
('public.save_my_listing_edit_v1(text,uuid,uuid,jsonb,jsonb,jsonb,text)','public','save_my_listing_edit_v1',ARRAY['text','uuid','uuid','jsonb','jsonb','jsonb','text']::text[]),
('public.search_public_listings_v1(text,text,text,text,text,text,integer,integer)','public','search_public_listings_v1',ARRAY['text','text','text','text','text','text','integer','integer']::text[]),
('public.search_public_listings_v2(text,text,text,text,text,text,integer,integer)','public','search_public_listings_v2',ARRAY['text','text','text','text','text','text','integer','integer']::text[]),
('public.search_public_marketplace_v1(text,text,text,text,text,text,integer,integer,uuid)','public','search_public_marketplace_v1',ARRAY['text','text','text','text','text','text','integer','integer','uuid']::text[]),
('public.send_my_message_v2(uuid,uuid,uuid,text,text,text,uuid)','public','send_my_message_v2',ARRAY['uuid','uuid','uuid','text','text','text','uuid']::text[]),
('public.send_my_offer_message_v1(uuid,uuid,uuid,text,text,text,text,uuid)','public','send_my_offer_message_v1',ARRAY['uuid','uuid','uuid','text','text','text','text','uuid']::text[]),
('public.set_my_listing_price_core_v1(text,uuid,text,jsonb)','public','set_my_listing_price_core_v1',ARRAY['text','uuid','text','jsonb']::text[]),
('listing_terms_private.assert_compatible(jsonb,jsonb,jsonb)','listing_terms_private','assert_compatible',ARRAY['jsonb','jsonb','jsonb']::text[]),
('listing_terms_private.attach_published_terms()','listing_terms_private','attach_published_terms',ARRAY[]::text[]),
('listing_terms_private.category_path(public.listings)','listing_terms_private','category_path',ARRAY['public.listings']::text[]),
('listing_terms_private.check_current_tuple()','listing_terms_private','check_current_tuple',ARRAY[]::text[]),
('listing_terms_private.edit_snapshot(public.listings)','listing_terms_private','edit_snapshot',ARRAY['public.listings']::text[]),
('listing_terms_private.enrich_snapshot(jsonb)','listing_terms_private','enrich_snapshot',ARRAY['jsonb']::text[]),
('listing_terms_private.message_price(public.listings)','listing_terms_private','message_price',ARRAY['public.listings']::text[]),
('listing_terms_private.normalize_terms(jsonb)','listing_terms_private','normalize_terms',ARRAY['jsonb']::text[]),
('listing_terms_private.project_terms(text,text)','listing_terms_private','project_terms',ARRAY['text','text']::text[]),
('listing_terms_private.protect_attempt_terms()','listing_terms_private','protect_attempt_terms',ARRAY[]::text[]),
('listing_terms_private.protect_current_revision()','listing_terms_private','protect_current_revision',ARRAY[]::text[]),
('listing_terms_private.rental_allowed(jsonb)','listing_terms_private','rental_allowed',ARRAY['jsonb']::text[]),
('public.cancel_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid)','public','cancel_my_listing_publication_journey_with_terms_v1',ARRAY['uuid','uuid','uuid']::text[]),
('public.get_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid)','public','get_my_listing_publication_journey_with_terms_v1',ARRAY['uuid','uuid','uuid']::text[]),
('public.prepare_my_listing_publication_with_terms_v1(uuid,uuid,uuid,jsonb,jsonb,jsonb,jsonb)','public','prepare_my_listing_publication_with_terms_v1',ARRAY['uuid','uuid','uuid','jsonb','jsonb','jsonb','jsonb']::text[]),
('public.save_my_listing_edit_with_terms_v1(text,uuid,uuid,jsonb,jsonb,jsonb,text,jsonb,text)','public','save_my_listing_edit_with_terms_v1',ARRAY['text','uuid','uuid','jsonb','jsonb','jsonb','text','jsonb','text']::text[]),
('public.search_public_marketplace_v2(text,text,text,text,text,text,integer,integer,uuid,text)','public','search_public_marketplace_v2',ARRAY['text','text','text','text','text','text','integer','integer','uuid','text']::text[])
), requested_relations(name) AS (VALUES ('account_lifecycle_private.account_states'),('listing_publication_private.attempts'),('listing_publication_private.hosted_preview_settings'),('listing_publication_private.publications'),('offer_location_private.command_locations'),('offer_location_private.listing_attempt_locations'),('offer_location_private.listing_locations'),('public.business_accounts'),('public.business_members'),('public.conversations'),('public.horse_offers'),('public.identities'),('public.identity_profiles'),('public.listing_images'),('public.listing_store_categories'),('public.listings'),('public.messages'),('public.profiles'),('public.store_categories'),('listing_terms_private.attempt_terms'),('listing_terms_private.listing_terms')),
requested_schemas(name,required) AS (VALUES ('account_lifecycle_private',true),('auth',true),('listing_publication_private',true),('messaging_private_v2',true),('offer_location_private',true),('profile_location_private',true),('public',true),('listing_terms_private',false)),
requested_roles(name) AS (VALUES ('anon'),('authenticated'),('postgres'),('selqiro_listing_contact_writer_v1'),('selqiro_listing_final_writer_v1'),('selqiro_listing_price_writer_v1'),('service_role')),
section_limits(name,maximum_rows,maximum_row_bytes) AS (VALUES ('functions',82,49152),('relations',21,16384),('columns',512,16384),('constraints',256,16384),('indexes',256,16384),('triggers',128,16384),('policies',128,16384),('schemas',8,16384),('roles',7,16384),('memberships',64,16384),('defaults',64,16384)),
scoped_functions AS MATERIALIZED (
 SELECT w.*,p.*,l.lanname,
  CASE WHEN p.prokind IN ('f','p') THEN pg_get_functiondef(p.oid) ELSE NULL END definition,
  (SELECT count(*) FROM pg_proc p2 JOIN pg_namespace n2 ON n2.oid=p2.pronamespace
   WHERE n2.nspname=w.schema_name AND p2.proname=w.function_name) overload_count
 FROM requested_functions w LEFT JOIN pg_namespace n ON n.nspname=w.schema_name
 LEFT JOIN pg_proc p ON p.pronamespace=n.oid AND p.proname=w.function_name AND
  ARRAY(SELECT format_type(x.type_oid,NULL) FROM unnest(p.proargtypes::oid[]) WITH ORDINALITY x(type_oid,k) ORDER BY k)=w.argument_types
 LEFT JOIN pg_language l ON l.oid=p.prolang
), scoped_relations AS MATERIALIZED (
 SELECT w.name,c.* FROM requested_relations w LEFT JOIN pg_namespace n ON n.nspname=split_part(w.name,'.',1)
 LEFT JOIN pg_class c ON c.relnamespace=n.oid AND c.relname=split_part(w.name,'.',2)
), selected_columns AS MATERIALIZED (
 SELECT r.name relation,a.*,d.adbin,d.adrelid FROM scoped_relations r JOIN pg_attribute a ON a.attrelid=r.oid
 LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
 WHERE a.attnum>0 AND NOT a.attisdropped
 UNION ALL
 SELECT 'auth.users',a.*,d.adbin,d.adrelid FROM pg_namespace n JOIN pg_class c ON c.relnamespace=n.oid AND c.relname='users'
 JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname IN ('id','created_at','deleted_at','banned_until') AND a.attnum>0 AND NOT a.attisdropped
 LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE n.nspname='auth'
), selected_roles AS MATERIALIZED (
 SELECT w.name,r.* FROM requested_roles w LEFT JOIN pg_roles r ON r.rolname=w.name
), marker AS MATERIALIZED (
 SELECT singleton,project_ref,release_id,instance_id,enabled,release_ready,storage_authority_version
 FROM listing_publication_private.hosted_preview_settings WHERE singleton IS TRUE LIMIT 2
), functions_raw AS (
 SELECT 'functions'::text section,signature key,jsonb_build_object(
 'signature',signature,'found',oid IS NOT NULL,'overload_count',overload_count,
 'metadata',CASE WHEN oid IS NULL THEN NULL ELSE jsonb_build_object(
  'owner',pg_get_userbyid(proowner),'kind',prokind,'language',lanname,'identity_arguments',pg_get_function_identity_arguments(oid),
  'arguments',pg_get_function_arguments(oid),'result',pg_get_function_result(oid),'definer',prosecdef,
  'volatility',provolatile,'strict',proisstrict,'leakproof',proleakproof,'parallel',proparallel,
  'config',to_jsonb(proconfig),'acl',(SELECT jsonb_agg(x::text ORDER BY x::text COLLATE "C") FROM unnest(proacl) x),
  'resolved_acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
    'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",pg_get_userbyid(a.grantor) COLLATE "C",a.privilege_type COLLATE "C"),'[]'::jsonb) FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a),
  'effective_execute',(SELECT jsonb_agg(jsonb_build_object('role',r.name,'allowed',CASE WHEN r.oid IS NULL THEN NULL ELSE has_function_privilege(r.oid,p.oid,'EXECUTE') END) ORDER BY r.name COLLATE "C") FROM selected_roles r),
  'cost',procost,'rows',prorows,'variadic_type',CASE WHEN provariadic=0 THEN NULL ELSE format_type(provariadic,NULL) END,
  'body_bytes',octet_length(prosrc),'body_sha256',encode(sha256(convert_to(prosrc,'UTF8')),'hex'),
  'definition_bytes',octet_length(definition),'definition_sha256',encode(sha256(convert_to(definition,'UTF8')),'hex')) END,
 'definition_status',CASE WHEN oid IS NULL THEN 'missing' WHEN prokind<>'f' THEN 'wrong_kind' WHEN octet_length(definition)>32768 THEN 'oversize' ELSE 'captured' END,
 'definition',CASE WHEN prokind='f' AND octet_length(definition)<=32768 THEN definition ELSE NULL END) fact
 FROM scoped_functions p
), relations_raw AS (
 SELECT 'relations'::text section,name key,jsonb_build_object('name',name,'found',oid IS NOT NULL,
 'kind',relkind,'owner',CASE WHEN oid IS NULL THEN NULL ELSE pg_get_userbyid(relowner) END,
 'rls',relrowsecurity,'force_rls',relforcerowsecurity,'persistence',relpersistence,'acl',(SELECT jsonb_agg(x::text ORDER BY x::text COLLATE "C") FROM unnest(relacl) x),
 'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.name,
  'select',CASE WHEN r.oid IS NULL OR t.oid IS NULL THEN NULL ELSE has_table_privilege(r.oid,t.oid,'SELECT') END,
  'insert',CASE WHEN r.oid IS NULL OR t.oid IS NULL THEN NULL ELSE has_table_privilege(r.oid,t.oid,'INSERT') END,
  'update',CASE WHEN r.oid IS NULL OR t.oid IS NULL THEN NULL ELSE has_table_privilege(r.oid,t.oid,'UPDATE') END,
  'delete',CASE WHEN r.oid IS NULL OR t.oid IS NULL THEN NULL ELSE has_table_privilege(r.oid,t.oid,'DELETE') END,
  'truncate',CASE WHEN r.oid IS NULL OR t.oid IS NULL THEN NULL ELSE has_table_privilege(r.oid,t.oid,'TRUNCATE') END,
  'references',CASE WHEN r.oid IS NULL OR t.oid IS NULL THEN NULL ELSE has_table_privilege(r.oid,t.oid,'REFERENCES') END,
  'trigger',CASE WHEN r.oid IS NULL OR t.oid IS NULL THEN NULL ELSE has_table_privilege(r.oid,t.oid,'TRIGGER') END)
  ORDER BY r.name COLLATE "C") FROM selected_roles r)) fact FROM scoped_relations t
), columns_raw AS (
 SELECT 'columns'::text section,relation||':'||attname key,jsonb_build_object('relation',relation,'name',attname,
 'position',attnum,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,'identity',attidentity,'generated',attgenerated,
 'default',pg_get_expr(adbin,adrelid),'acl',(SELECT jsonb_agg(x::text ORDER BY x::text COLLATE "C") FROM unnest(attacl) x),'collation',CASE WHEN attcollation=0 THEN NULL ELSE attcollation::regcollation::text END) fact FROM selected_columns
), constraints_raw AS (
 SELECT 'constraints'::text section,r.name||':'||c.conname key,jsonb_build_object('relation',r.name,'name',c.conname,
 'kind',c.contype,'validated',c.convalidated,'deferrable',c.condeferrable,'initially_deferred',c.condeferred,
 'definition',pg_get_constraintdef(c.oid,true),'columns',(SELECT coalesce(jsonb_agg(a.attname ORDER BY x.k),'[]'::jsonb)
  FROM unnest(c.conkey) WITH ORDINALITY x(n,k) JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=x.n),
 'referenced_relation',CASE WHEN c.confrelid=0 THEN NULL ELSE c.confrelid::regclass::text END,
 'referenced_columns',(SELECT coalesce(jsonb_agg(a.attname ORDER BY x.k),'[]'::jsonb)
  FROM unnest(c.confkey) WITH ORDINALITY x(n,k) JOIN pg_attribute a ON a.attrelid=c.confrelid AND a.attnum=x.n)) fact
 FROM scoped_relations r JOIN pg_constraint c ON c.conrelid=r.oid
), indexes_raw AS (
 SELECT 'indexes'::text section,r.name||':'||c.relname key,jsonb_build_object('relation',r.name,'name',c.relname,
 'definition',pg_get_indexdef(i.indexrelid),'unique',i.indisunique,'primary',i.indisprimary,'valid',i.indisvalid,
 'ready',i.indisready,'immediate',i.indimmediate,'replident',i.indisreplident) fact
 FROM scoped_relations r JOIN pg_index i ON i.indrelid=r.oid JOIN pg_class c ON c.oid=i.indexrelid
), triggers_raw AS (
 SELECT 'triggers'::text section,r.name||':'||t.tgname key,jsonb_build_object('relation',r.name,'name',t.tgname,
 'definition',pg_get_triggerdef(t.oid,true),'enabled',t.tgenabled,'deferrable',t.tgdeferrable,'initially_deferred',t.tginitdeferred,
 'function',pn.nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
 'function_body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')) fact
 FROM scoped_relations r JOIN pg_trigger t ON t.tgrelid=r.oid AND NOT t.tgisinternal
 JOIN pg_proc p ON p.oid=t.tgfoid JOIN pg_namespace pn ON pn.oid=p.pronamespace
), policies_raw AS (
 SELECT 'policies'::text section,r.name||':'||p.polname key,jsonb_build_object('relation',r.name,'name',p.polname,
 'command',p.polcmd,'permissive',p.polpermissive,
 'roles',(SELECT jsonb_agg(CASE WHEN x.oid=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.oid) END ORDER BY (CASE WHEN x.oid=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.oid) END) COLLATE "C") FROM unnest(p.polroles) x(oid)),
 'using',pg_get_expr(p.polqual,p.polrelid),'with_check',pg_get_expr(p.polwithcheck,p.polrelid)) fact
 FROM scoped_relations r JOIN pg_policy p ON p.polrelid=r.oid
), schemas_raw AS (
 SELECT 'schemas'::text section,w.name key,jsonb_build_object('name',w.name,'required',w.required,'found',n.oid IS NOT NULL,
 'owner',CASE WHEN n.oid IS NULL THEN NULL ELSE pg_get_userbyid(n.nspowner) END,'acl',(SELECT jsonb_agg(x::text ORDER BY x::text COLLATE "C") FROM unnest(n.nspacl) x),
 'observer_usage',CASE WHEN n.oid IS NULL THEN NULL ELSE has_schema_privilege(current_user,n.oid,'USAGE') END,
 'observer_create',CASE WHEN n.oid IS NULL THEN NULL ELSE has_schema_privilege(current_user,n.oid,'CREATE') END) fact
 FROM requested_schemas w LEFT JOIN pg_namespace n ON n.nspname=w.name
), roles_raw AS (
 SELECT 'roles'::text section,name key,jsonb_build_object('name',name,'found',oid IS NOT NULL,'superuser',rolsuper,
 'inherit',rolinherit,'create_role',rolcreaterole,'create_db',rolcreatedb,'login',rolcanlogin,'replication',rolreplication,'bypass_rls',rolbypassrls) fact FROM selected_roles
), memberships_raw AS (
 SELECT 'memberships'::text section,pg_get_userbyid(m.roleid)||':'||pg_get_userbyid(m.member)||':'||pg_get_userbyid(m.grantor) key,
 jsonb_build_object('role',pg_get_userbyid(m.roleid),'member',pg_get_userbyid(m.member),'grantor',pg_get_userbyid(m.grantor),
 'admin',m.admin_option,'inherit',m.inherit_option,'set',m.set_option) fact FROM pg_auth_members m
 WHERE m.roleid IN (SELECT oid FROM selected_roles) OR m.member IN (SELECT oid FROM selected_roles)
), defaults_raw AS (
 SELECT 'defaults'::text section,pg_get_userbyid(d.defaclrole)||':'||coalesce(n.nspname,'*')||':'||d.defaclobjtype::text key,
 jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),'schema',coalesce(n.nspname,'*'),'kind',d.defaclobjtype,'acl',(SELECT jsonb_agg(x::text ORDER BY x::text COLLATE "C") FROM unnest(d.defaclacl) x)) fact
 FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace
 WHERE d.defaclrole IN (SELECT oid FROM selected_roles WHERE name IN ('postgres','selqiro_listing_final_writer_v1','selqiro_listing_price_writer_v1','selqiro_listing_contact_writer_v1'))
 AND (d.defaclnamespace=0 OR n.nspname IN (SELECT name FROM requested_schemas))
), all_raw AS MATERIALIZED (
 SELECT * FROM functions_raw UNION ALL SELECT * FROM relations_raw UNION ALL SELECT * FROM columns_raw
 UNION ALL SELECT * FROM constraints_raw UNION ALL SELECT * FROM indexes_raw UNION ALL SELECT * FROM triggers_raw
 UNION ALL SELECT * FROM policies_raw UNION ALL SELECT * FROM schemas_raw UNION ALL SELECT * FROM roles_raw
 UNION ALL SELECT * FROM memberships_raw UNION ALL SELECT * FROM defaults_raw
), row_hashes AS MATERIALIZED (
 SELECT section,key,octet_length(fact::text) bytes,encode(sha256(convert_to(fact::text,'UTF8')),'hex') sha256 FROM all_raw
), section_counts AS MATERIALIZED (
 SELECT l.name,l.maximum_rows,l.maximum_row_bytes,count(r.key) count,
 coalesce(bool_and(r.bytes<=l.maximum_row_bytes),true) within_bytes FROM section_limits l LEFT JOIN row_hashes r ON r.section=l.name
 GROUP BY l.name,l.maximum_rows,l.maximum_row_bytes
), receipt AS MATERIALIZED (
 SELECT jsonb_build_object('current_role',current_user,'session_role',session_user,'database_name',current_database(),
 'server_version',current_setting('server_version'),'server_version_num',current_setting('server_version_num'),
 'read_only',current_setting('transaction_read_only'),'isolation',current_setting('transaction_isolation'),
 'search_path',current_setting('search_path'),'statement_timeout',current_setting('statement_timeout'),
 'lock_timeout',current_setting('lock_timeout'),'timezone',current_setting('TimeZone'),
 'idle_in_transaction_session_timeout',current_setting('idle_in_transaction_session_timeout'),
 'transaction_timeout',current_setting('transaction_timeout')) context,
 jsonb_build_object('count',(SELECT count(*) FROM marker),'rows',coalesce((SELECT jsonb_agg(to_jsonb(m) ORDER BY instance_id) FROM marker m),'[]'::jsonb)) marker,
 encode(sha256(convert_to(coalesce((SELECT string_agg(section||E'\t'||key||E'\t'||sha256||E'\n','' ORDER BY section COLLATE "C",key COLLATE "C") FROM row_hashes),''),'UTF8')),'hex') fingerprint,
 (SELECT jsonb_agg(jsonb_build_object('section',section,'key',key,'sha256',sha256) ORDER BY section COLLATE "C",key COLLATE "C") FROM row_hashes) rows,
 (SELECT jsonb_object_agg(name,count ORDER BY name COLLATE "C") FROM section_counts) counts,
 (SELECT bool_and(count<=maximum_rows AND within_bytes) FROM section_counts)
 AND (SELECT count(*)=count(DISTINCT (section,key)) FROM row_hashes)
 AND (SELECT bool_and(key !~ E'[\t\n\r]') FROM row_hashes) bounded
), classification AS MATERIALIZED (
 SELECT r.*,r.bounded AND r.context=$ctx${"timezone": "UTC", "isolation": "read committed", "read_only": "off", "search_path": "pg_catalog", "current_role": "postgres", "lock_timeout": "2s", "session_role": "postgres", "database_name": "postgres", "server_version": "17.6", "statement_timeout": "15s", "server_version_num": "170006", "transaction_timeout": "30s", "idle_in_transaction_session_timeout": "20s"}$ctx$::jsonb
 AND r.marker=$marker${"rows": [{"enabled": true, "singleton": true, "release_id": "listing-publication-hosted-preview-v1", "instance_id": "2d088814-0900-448a-a9d1-7b05470cb1d2", "project_ref": "vyjletlmwoiwxsnsunlm", "release_ready": true, "storage_authority_version": "source-part-rfc3986-v1"}], "count": 1}$marker$::jsonb scope_valid FROM receipt r
)
SELECT jsonb_build_object(
 'format','selqiro-listing-offer-terms-release-20261205-v1','schema_version',1,'run_nonce','__SELQIRO_QUERY_NONCE__','mode','apply',
 'state',CASE WHEN scope_valid AND fingerprint='0a83ff112f0e24a32d2261fcbab1a2408ac4fae0a7e8bffde36a244a1d6a5250' THEN 'before'
 WHEN scope_valid AND fingerprint='5ef72ca4fadf232cb915e355e6fc0725285958fd738434ae8a02534bacaa59de' THEN 'after' ELSE 'mismatch' END,
 'scope_valid',scope_valid,'catalog_bounds_valid',bounded,'context',context,'marker',marker,
 'catalog_row_lock_allowed',has_table_privilege(current_user,'pg_catalog.pg_proc','UPDATE'),
 'expected_project_ref','vyjletlmwoiwxsnsunlm','expected_instance_id','2d088814-0900-448a-a9d1-7b05470cb1d2',
 'source_report_sha256','ee3c366f07b3dd3cd6f7e03c7e1414896342af98778840b193d2a85a2f50fad7','source_catalog_sha256','afcbc43dc31be0c337fd2b9ee1725eeb7f816c99706defa7909bb511a266541f',
 'catalog_fingerprint_sha256',fingerprint,
 'before_fingerprint_sha256','0a83ff112f0e24a32d2261fcbab1a2408ac4fae0a7e8bffde36a244a1d6a5250','after_fingerprint_sha256','5ef72ca4fadf232cb915e355e6fc0725285958fd738434ae8a02534bacaa59de',
 'catalog_rows',rows,'section_counts',counts,'commit_confirmed',false,'independent_readback_required',true,
 'application_data_writes',0,'storage_operations',0,'account_content_rows_read',0,
 'ddl_applied_in_transaction',true) result FROM classification) observed;
 IF snapshot->>'state'<>'after' THEN
  RAISE EXCEPTION 'listing_terms_exact_after_required' USING ERRCODE='55000'; END IF;
 PERFORM set_config('selqiro.listing_terms_release_receipt',snapshot::text,true);
END;
$terms_after$;
NOTIFY pgrst,'reload schema';
SELECT current_setting('selqiro.listing_terms_release_receipt')::jsonb result;
COMMIT;

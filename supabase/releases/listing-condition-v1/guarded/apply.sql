-- Exactly four routine replacements; no table, schema, ACL or application-row mutation.
-- A response is provisional until a separate read verifies the committed catalog.
BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL search_path=pg_catalog;
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='20s';
SET LOCAL transaction_timeout='30s';
SET LOCAL timezone='UTC';
DO $condition_lock$
DECLARE locked_count integer;
BEGIN
 IF current_user<>'postgres' OR session_user<>'postgres' OR current_database()<>'postgres' THEN
  RAISE EXCEPTION 'listing_condition_context_mismatch' USING ERRCODE='55000'; END IF;
 PERFORM pg_advisory_xact_lock(7266389342175923);
 IF has_table_privilege(current_user,'pg_catalog.pg_proc','UPDATE') THEN
  PERFORM p.oid FROM pg_catalog.pg_proc p WHERE p.oid IN (to_regprocedure('account_lifecycle_private.account_is_available(uuid)'),to_regprocedure('auth.uid()'),to_regprocedure('listing_publication_private.allocate_managed_publication_attempt_v1(uuid,uuid,uuid,bytea,jsonb,jsonb)'),to_regprocedure('listing_publication_private.apply_final(uuid,jsonb,text)'),to_regprocedure('listing_publication_private.assert_hosted_preview_actor(uuid)'),to_regprocedure('listing_publication_private.assert_ordinary_publication_v1(uuid)'),to_regprocedure('listing_publication_private.final_material(uuid)'),to_regprocedure('listing_publication_private.final_receipt(uuid)'),to_regprocedure('listing_publication_private.guard_managed_listing()'),to_regprocedure('listing_publication_private.protect_attempt()'),to_regprocedure('listing_publication_private.protect_publication()'),to_regprocedure('listing_publication_private.require_actor(uuid,uuid)'),to_regprocedure('listing_publication_private.snapshot(uuid)'),to_regprocedure('listing_terms_private.assert_compatible(jsonb,jsonb,jsonb)'),to_regprocedure('listing_terms_private.attach_published_terms()'),to_regprocedure('listing_terms_private.category_path(public.listings)'),to_regprocedure('listing_terms_private.check_current_tuple()'),to_regprocedure('listing_terms_private.edit_snapshot(public.listings)'),to_regprocedure('listing_terms_private.enrich_snapshot(jsonb)'),to_regprocedure('listing_terms_private.message_price(public.listings)'),to_regprocedure('listing_terms_private.normalize_terms(jsonb)'),to_regprocedure('listing_terms_private.project_terms(text,text)'),to_regprocedure('listing_terms_private.protect_attempt_terms()'),to_regprocedure('listing_terms_private.protect_current_revision()'),to_regprocedure('listing_terms_private.rental_allowed(jsonb)'),to_regprocedure('messaging_private_v2.offer_snapshot_v1(bigint,text,text)'),to_regprocedure('offer_location_private.attach_listing_location()'),to_regprocedure('offer_location_private.bind_location(uuid,uuid,text,uuid,jsonb)'),to_regprocedure('offer_location_private.consume_selection(uuid,uuid,jsonb)'),to_regprocedure('offer_location_private.listing_details_snapshot_v1(public.listings)'),to_regprocedure('offer_location_private.lock_listing_details_v1(text,uuid,uuid,boolean)'),to_regprocedure('offer_location_private.resolve_location(uuid,uuid,text,uuid,jsonb,jsonb)'),to_regprocedure('profile_location_private.lock_owner(uuid,uuid)'),to_regprocedure('profile_location_private.require_account(uuid)'),to_regprocedure('public.cancel_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid)'),to_regprocedure('public.current_user_has_identity_access(uuid)'),to_regprocedure('public.get_my_listing_details_v1(text,uuid,uuid)'),to_regprocedure('public.get_my_listing_edit_v1(text,uuid,uuid)'),to_regprocedure('public.get_my_listing_publication_confirmation_v1(uuid,uuid,uuid)'),to_regprocedure('public.get_my_listing_publication_journey_with_terms_v1(uuid,uuid,uuid)'),to_regprocedure('public.get_my_listing_publication_v1(uuid,uuid,uuid)'),to_regprocedure('public.get_my_marketplace_items_v1(integer,integer,text,text,uuid)'),to_regprocedure('public.get_my_marketplace_items_v3(uuid,integer,integer,text,text,uuid)'),to_regprocedure('public.get_my_marketplace_message_thread_v2(uuid,uuid,text,text,text)'),to_regprocedure('public.get_my_offer_message_thread_v1(uuid,uuid,text,text,text,text)'),to_regprocedure('public.get_public_listing_detail_v1(text)'),to_regprocedure('public.get_public_profile_listings_v1(text,uuid,integer,integer)'),to_regprocedure('public.get_public_profile_marketplace_v1(text,uuid,integer,integer)'),to_regprocedure('public.get_public_profile_marketplace_v2(text,uuid,integer,integer)'),to_regprocedure('public.guard_listing_price_v2()'),to_regprocedure('public.listing_actor_uid_hosted_v1()'),to_regprocedure('public.listing_basics_search_text_v1(public.listings)'),to_regprocedure('public.listing_basics_snapshot_v1(public.listings)'),to_regprocedure('public.listing_basics_values_v1(public.listings)'),to_regprocedure('public.listing_create_category_path_valid_v1(jsonb)'),to_regprocedure('public.listing_price_currency_scale_v1(text)'),to_regprocedure('public.listing_price_legacy_label_v1(jsonb)'),to_regprocedure('public.listing_price_read_model_v1(text,numeric,text,bigint,text)'),to_regprocedure('public.listing_price_snapshot_v1(text,numeric,text,bigint,text)'),to_regprocedure('public.listing_price_tuple_valid_v1(text,numeric,text,bigint,text)'),to_regprocedure('public.lock_my_listing_basics_v1(text,uuid,boolean)'),to_regprocedure('public.normalize_listing_basics_v1(jsonb)'),to_regprocedure('public.normalize_listing_create_location_v1(jsonb)'),to_regprocedure('public.normalize_listing_creation_v1(jsonb)'),to_regprocedure('public.normalize_listing_price_v1(jsonb)'),to_regprocedure('public.prepare_my_listing_publication_v1(uuid,uuid,uuid,jsonb,jsonb)'),to_regprocedure('public.prepare_my_listing_publication_with_location_v1(uuid,uuid,uuid,jsonb,jsonb,jsonb)'),to_regprocedure('public.prepare_my_listing_publication_with_terms_v1(uuid,uuid,uuid,jsonb,jsonb,jsonb,jsonb)'),to_regprocedure('public.publish_my_listing_v1(uuid,uuid,uuid,text)'),to_regprocedure('public.require_listing_create_keys_v1(jsonb,text[])'),to_regprocedure('public.require_my_active_identity_v2()'),to_regprocedure('public.save_my_listing_basics_v1(text,uuid,jsonb,jsonb,jsonb,text)'),to_regprocedure('public.save_my_listing_details_v1(text,uuid,uuid,uuid,text,jsonb,jsonb)'),to_regprocedure('public.save_my_listing_edit_v1(text,uuid,uuid,jsonb,jsonb,jsonb,text)'),to_regprocedure('public.save_my_listing_edit_with_terms_v1(text,uuid,uuid,jsonb,jsonb,jsonb,text,jsonb,text)'),to_regprocedure('public.search_public_listings_v1(text,text,text,text,text,text,integer,integer)'),to_regprocedure('public.search_public_listings_v2(text,text,text,text,text,text,integer,integer)'),to_regprocedure('public.search_public_marketplace_v1(text,text,text,text,text,text,integer,integer,uuid)'),to_regprocedure('public.search_public_marketplace_v2(text,text,text,text,text,text,integer,integer,uuid,text)'),to_regprocedure('public.send_my_message_v2(uuid,uuid,uuid,text,text,text,uuid)'),to_regprocedure('public.send_my_offer_message_v1(uuid,uuid,uuid,text,text,text,text,uuid)'),to_regprocedure('public.set_my_listing_price_core_v1(text,uuid,text,jsonb)')) ORDER BY p.oid FOR UPDATE;
  GET DIAGNOSTICS locked_count=ROW_COUNT;
  IF locked_count<>82 THEN RAISE EXCEPTION 'listing_condition_function_count_mismatch' USING ERRCODE='55000'; END IF;
 END IF;
END;
$condition_lock$;
-- Retain the accepted bounded listing/publication serialization during routine replacement.
LOCK TABLE public.listings,listing_publication_private.attempts,listing_publication_private.publications IN SHARE ROW EXCLUSIVE MODE;
DO $condition_before$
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
 'format','selqiro-listing-condition-release-20261205-v1','schema_version',1,'run_nonce','before-no-request','mode','guard',
 'state',CASE WHEN scope_valid AND fingerprint='5ef72ca4fadf232cb915e355e6fc0725285958fd738434ae8a02534bacaa59de' THEN 'before'
 WHEN scope_valid AND fingerprint='9e4ceda728edcab2135f4d09962e187d5d948e26e2739c00e6636efa98dbb9e1' THEN 'after' ELSE 'mismatch' END,
 'scope_valid',scope_valid,'catalog_bounds_valid',bounded,'context',context,'marker',marker,
 'catalog_row_lock_allowed',has_table_privilege(current_user,'pg_catalog.pg_proc','UPDATE'),
 'expected_project_ref','vyjletlmwoiwxsnsunlm','expected_instance_id','2d088814-0900-448a-a9d1-7b05470cb1d2',
 'source_report_sha256','860cee44f794aae77593654ec1361cd5383af6c6d9a22d2f436b898da6dc7149','source_catalog_sha256','da8717f748ef4c5990a4d23a94d9cc31395bd9c5182941c267eeb2d387492961',
 'catalog_fingerprint_sha256',fingerprint,
 'before_fingerprint_sha256','5ef72ca4fadf232cb915e355e6fc0725285958fd738434ae8a02534bacaa59de','after_fingerprint_sha256','9e4ceda728edcab2135f4d09962e187d5d948e26e2739c00e6636efa98dbb9e1',
 'catalog_rows',rows,'section_counts',counts,'commit_confirmed',false,'independent_readback_required',true,
 'application_data_writes',0,'storage_operations',0,'account_content_rows_read',0,
 'ddl_applied_in_transaction',false) result FROM classification) observed;
 IF snapshot->>'state'<>'before' THEN
  RAISE EXCEPTION 'listing_condition_exact_before_required' USING ERRCODE='55000'; END IF;
END;
$condition_before$;

-- RELEASE 01_basics.sql
-- Category-aware condition extension; retained authority and old canonical values are unchanged.
CREATE OR REPLACE FUNCTION public.normalize_listing_basics_v1(p_basics jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE t text; d text; c text;
BEGIN
  IF p_basics IS NULL OR jsonb_typeof(p_basics) IS DISTINCT FROM 'object'
      OR octet_length(p_basics::text)>24000 THEN
    RAISE EXCEPTION 'listing_basics_shape_invalid' USING ERRCODE='22023';
  END IF;
  IF (SELECT array_agg(key ORDER BY key) FROM jsonb_object_keys(p_basics) AS keys(key))
       IS DISTINCT FROM ARRAY['condition','description','title']::text[]
      OR jsonb_typeof(p_basics->'title') IS DISTINCT FROM 'string'
      OR jsonb_typeof(p_basics->'description') IS DISTINCT FROM 'string'
      OR jsonb_typeof(p_basics->'condition') NOT IN ('null','string') THEN
    RAISE EXCEPTION 'listing_basics_shape_invalid' USING ERRCODE='22023';
  END IF;
  -- Explicit ASCII whitespace contract, independent of client locale.
  t := btrim(regexp_replace(p_basics->>'title',E'[ \\t\\n\\r\\f\\v]+',' ','g'));
  d := btrim(p_basics->>'description',E' \t\n\r\f\013');
  c := p_basics->>'condition';
  IF char_length(t)<2 OR char_length(t)>140 OR char_length(p_basics->>'title')>1024 THEN
    RAISE EXCEPTION 'listing_basics_title_invalid' USING ERRCODE='22023';
  END IF;
  IF char_length(p_basics->>'description')>5000 THEN
    RAISE EXCEPTION 'listing_basics_description_invalid' USING ERRCODE='22023';
  END IF;
  IF c IS NOT NULL AND c NOT IN ('new','used','damaged','property_new','property_renovated','property_good','property_needs_refresh','property_needs_renovation','property_unfinished') THEN
    RAISE EXCEPTION 'listing_basics_condition_invalid' USING ERRCODE='22023';
  END IF;
  RETURN jsonb_build_object('title',t,'description',d,'condition',c);
END $function$;

-- RELEASE 02_creation.sql
-- Category-aware condition extension; retained authority and old canonical values are unchanged.
CREATE OR REPLACE FUNCTION public.normalize_listing_creation_v1(p_input jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
DECLARE basics_value jsonb; price_value jsonb; location_value jsonb; attrs jsonb:='{}';
  e record; lang text;
BEGIN
 IF p_input IS NULL OR octet_length(p_input::text)>65536 THEN
  RAISE EXCEPTION 'listing_create_shape_invalid' USING ERRCODE='22023';
 END IF;
 PERFORM public.require_listing_create_keys_v1(p_input,
   ARRAY['basics','price','category_path','location','attributes','details','language']);
 basics_value:=public.normalize_listing_basics_v1(p_input->'basics');
 IF basics_value->>'description'='' OR (basics_value->>'condition' IS NULL
  AND p_input->'category_path' IS DISTINCT FROM '["real_estate","land"]'::jsonb) THEN
  RAISE EXCEPTION 'listing_create_basics_required' USING ERRCODE='22023';
 END IF;
 price_value:=public.normalize_listing_price_v1(p_input->'price');
 IF public.listing_create_category_path_valid_v1(p_input->'category_path') IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'listing_create_category_invalid' USING ERRCODE='22023';
 END IF;
 -- Broad historical values stay canonical for open attempts. New property codes
 -- require the complete building path; land may newly omit condition.
 IF basics_value->>'condition' IN ('property_new','property_renovated','property_good','property_needs_refresh','property_needs_renovation','property_unfinished')
  AND NOT (jsonb_array_length(p_input->'category_path')=2
   AND p_input#>>'{category_path,0}'='real_estate'
   AND p_input#>>'{category_path,1}' IN ('apartments','houses','commercial_property','garages','vacation_property')) THEN
  RAISE EXCEPTION 'listing_basics_condition_invalid' USING ERRCODE='22023';
 END IF;
 location_value:=public.normalize_listing_create_location_v1(p_input->'location');
 PERFORM public.require_listing_create_keys_v1(p_input->'attributes',
  ARRAY['manufacturer','part_number','oem_number','vehicle_brand','vehicle_model','vehicle_year','engine']);
 FOR e IN SELECT key,value FROM jsonb_each(p_input->'attributes') LOOP
  IF jsonb_typeof(e.value) IS DISTINCT FROM 'string' OR char_length(e.value #>> '{}')>
      (CASE WHEN e.key='vehicle_year' THEN 20 ELSE 160 END) THEN
   RAISE EXCEPTION 'listing_create_attributes_invalid' USING ERRCODE='22023';
  END IF;
  attrs:=attrs||jsonb_build_object(e.key,btrim(e.value #>> '{}'));
 END LOOP;
 IF jsonb_typeof(p_input->'details') IS DISTINCT FROM 'object' THEN
  RAISE EXCEPTION 'listing_create_details_invalid' USING ERRCODE='22023';
 END IF;
 IF (SELECT count(*) FROM jsonb_object_keys(p_input->'details'))>64 THEN
  RAISE EXCEPTION 'listing_create_details_invalid' USING ERRCODE='22023';
 END IF;
 FOR e IN SELECT key,value FROM jsonb_each(p_input->'details') LOOP
  IF e.key !~ '^[A-Za-z][A-Za-z0-9_]{0,63}$' OR e.key IN
    ('constructor','prototype','detailCategory','manufacturer','partNumber','oemNumber',
     'vehicleBrand','vehicleModel','vehicleYear','engine')
     OR jsonb_typeof(e.value) IS DISTINCT FROM 'string' OR char_length(e.value #>> '{}')>1000 THEN
   RAISE EXCEPTION 'listing_create_details_invalid' USING ERRCODE='22023';
  END IF;
 END LOOP;
 IF jsonb_typeof(p_input->'language') IS DISTINCT FROM 'string' THEN
  RAISE EXCEPTION 'listing_create_language_invalid' USING ERRCODE='22023';
 END IF;
 lang:=lower(btrim(p_input->>'language'));
 IF char_length(p_input->>'language')>35 OR lang !~ '^[a-z]{2,3}(-[a-z0-9]{2,8}){0,3}$' THEN
  RAISE EXCEPTION 'listing_create_language_invalid' USING ERRCODE='22023';
 END IF;
 -- Versioned canonical form. Preserve detail text; no translation or unit conversion.
 RETURN jsonb_build_object('version',1,'basics',basics_value,'price',price_value,
  'category_path',p_input->'category_path','location',location_value,'attributes',attrs,
  'details',p_input->'details','language',lang);
END $function$;

-- RELEASE 03_owner.sql
-- Category-aware condition extension; retained authority and old canonical values are unchanged.
CREATE OR REPLACE FUNCTION public.save_my_listing_basics_v1(p_listing_id text, p_expected_identity_id uuid, p_expected_basics jsonb, p_basics jsonb, p_price_change jsonb DEFAULT NULL::jsonb, p_expected_price_revision text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
 SET lock_timeout TO '2s'
AS $function$
DECLARE r public.listings%ROWTYPE; normalized jsonb; price_result jsonb;
  basics_changed boolean; price_changed boolean:=false;
BEGIN
  normalized:=public.normalize_listing_basics_v1(p_basics);
  IF p_expected_basics IS NULL OR jsonb_typeof(p_expected_basics) IS DISTINCT FROM 'object'
     OR octet_length(p_expected_basics::text)>65536 THEN
    RAISE EXCEPTION 'listing_basics_expected_invalid' USING ERRCODE='22023';
  END IF;
  IF (SELECT array_agg(key ORDER BY key) FROM jsonb_object_keys(p_expected_basics) AS keys(key))
       IS DISTINCT FROM ARRAY['condition','description','title']::text[]
     OR EXISTS (SELECT 1 FROM jsonb_each(p_expected_basics) e WHERE jsonb_typeof(e.value) NOT IN ('string','null')) THEN
    RAISE EXCEPTION 'listing_basics_expected_invalid' USING ERRCODE='22023';
  END IF;
  IF p_price_change IS NULL AND p_expected_price_revision IS NOT NULL THEN
    RAISE EXCEPTION 'listing_price_omission_invalid' USING ERRCODE='22023';
  END IF;
  r:=public.lock_my_listing_basics_v1(p_listing_id,p_expected_identity_id,true);
  -- Compare exact original basic fields, BEFORE no-op; do not fetch a new expected baseline.
  IF public.listing_basics_values_v1(r) IS DISTINCT FROM p_expected_basics THEN
    RAISE EXCEPTION 'listing_basics_conflict' USING ERRCODE='40001';
  END IF;
  -- Check the locked row category; a browser cannot choose its authority.
  IF normalized->>'condition' IN ('property_new','property_renovated','property_good','property_needs_refresh','property_needs_renovation','property_unfinished')
   AND NOT (r.category IS NOT DISTINCT FROM 'real_estate'
    AND r.subcategory IS NOT NULL
    AND r.subcategory IN ('apartments','houses','commercial_property','garages','vacation_property')
    AND (jsonb_typeof(r.details->'detailCategory') IS DISTINCT FROM 'string'
     OR coalesce(r.details->>'detailCategory','')='')) THEN
   RAISE EXCEPTION 'listing_basics_condition_invalid' USING ERRCODE='22023';
  END IF;
  basics_changed:=public.listing_basics_values_v1(r) IS DISTINCT FROM normalized;
  IF p_price_change IS NOT NULL THEN
    -- Internal SQL call, not a second client request. Errors roll back the whole call.
    price_result:=public.set_my_listing_price_core_v1(p_listing_id,p_expected_identity_id,
      p_expected_price_revision,p_price_change);
    price_changed:=(price_result->>'changed')::boolean;
    SELECT l.* INTO STRICT r FROM public.listings l WHERE l.id=r.id;
  END IF;
  IF basics_changed THEN
    r.title:=normalized->>'title'; r.description:=normalized->>'description'; r.condition:=normalized->>'condition';
    UPDATE public.listings l SET title=r.title,description=r.description,condition=r.condition,
      search_text=public.listing_basics_search_text_v1(r),updated_by_user_id=public.listing_actor_uid_hosted_v1()
      WHERE l.id=r.id RETURNING l.* INTO r;
  ELSIF price_changed THEN
    UPDATE public.listings l SET updated_by_user_id=public.listing_actor_uid_hosted_v1() WHERE l.id=r.id RETURNING l.* INTO r;
  END IF;
  RETURN jsonb_build_object('schema_version',1,'snapshot',public.listing_basics_snapshot_v1(r),
    'basics_changed',basics_changed,'price_changed',price_changed);
END $function$;

-- RELEASE 04_search.sql
-- Category-aware condition extension; retained authority and old canonical values are unchanged.
CREATE OR REPLACE FUNCTION public.search_public_marketplace_v2(p_search_query text DEFAULT ''::text, p_category text DEFAULT NULL::text, p_subcategory text DEFAULT NULL::text, p_detail_category text DEFAULT NULL::text, p_condition text DEFAULT NULL::text, p_location_query text DEFAULT ''::text, p_result_limit integer DEFAULT 24, p_result_offset integer DEFAULT 0, p_identity_id uuid DEFAULT NULL::uuid, p_transaction_kind text DEFAULT NULL::text)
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
  OR (cond IS NOT NULL AND cond NOT IN('new','used','damaged','property_new','property_renovated','property_good','property_needs_refresh','property_needs_renovation','property_unfinished'))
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

DO $condition_after$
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
 'format','selqiro-listing-condition-release-20261205-v1','schema_version',1,'run_nonce','__SELQIRO_QUERY_NONCE__','mode','apply',
 'state',CASE WHEN scope_valid AND fingerprint='5ef72ca4fadf232cb915e355e6fc0725285958fd738434ae8a02534bacaa59de' THEN 'before'
 WHEN scope_valid AND fingerprint='9e4ceda728edcab2135f4d09962e187d5d948e26e2739c00e6636efa98dbb9e1' THEN 'after' ELSE 'mismatch' END,
 'scope_valid',scope_valid,'catalog_bounds_valid',bounded,'context',context,'marker',marker,
 'catalog_row_lock_allowed',has_table_privilege(current_user,'pg_catalog.pg_proc','UPDATE'),
 'expected_project_ref','vyjletlmwoiwxsnsunlm','expected_instance_id','2d088814-0900-448a-a9d1-7b05470cb1d2',
 'source_report_sha256','860cee44f794aae77593654ec1361cd5383af6c6d9a22d2f436b898da6dc7149','source_catalog_sha256','da8717f748ef4c5990a4d23a94d9cc31395bd9c5182941c267eeb2d387492961',
 'catalog_fingerprint_sha256',fingerprint,
 'before_fingerprint_sha256','5ef72ca4fadf232cb915e355e6fc0725285958fd738434ae8a02534bacaa59de','after_fingerprint_sha256','9e4ceda728edcab2135f4d09962e187d5d948e26e2739c00e6636efa98dbb9e1',
 'catalog_rows',rows,'section_counts',counts,'commit_confirmed',false,'independent_readback_required',true,
 'application_data_writes',0,'storage_operations',0,'account_content_rows_read',0,
 'ddl_applied_in_transaction',true) result FROM classification) observed;
 IF snapshot->>'state'<>'after' THEN
  RAISE EXCEPTION 'listing_condition_exact_after_required' USING ERRCODE='55000'; END IF;
 PERFORM set_config('selqiro.listing_condition_release_receipt',snapshot::text,true);
END;
$condition_after$;
NOTIFY pgrst,'reload schema';
SELECT current_setting('selqiro.listing_condition_release_receipt')::jsonb result;
COMMIT;

-- Independent read-only catalog verification; never a mutation retry.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='20s';
SET LOCAL transaction_timeout='30s';
SET LOCAL timezone='UTC';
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
 SELECT r.*,r.bounded AND r.context=$ctx${"timezone": "UTC", "isolation": "repeatable read", "read_only": "on", "search_path": "pg_catalog", "current_role": "postgres", "lock_timeout": "2s", "session_role": "postgres", "database_name": "postgres", "server_version": "17.6", "statement_timeout": "15s", "server_version_num": "170006", "transaction_timeout": "30s", "idle_in_transaction_session_timeout": "20s"}$ctx$::jsonb
 AND r.marker=$marker${"rows": [{"enabled": true, "singleton": true, "release_id": "listing-publication-hosted-preview-v1", "instance_id": "2d088814-0900-448a-a9d1-7b05470cb1d2", "project_ref": "vyjletlmwoiwxsnsunlm", "release_ready": true, "storage_authority_version": "source-part-rfc3986-v1"}], "count": 1}$marker$::jsonb scope_valid FROM receipt r
)
SELECT jsonb_build_object(
 'format','selqiro-listing-offer-terms-release-20261205-v1','schema_version',1,'run_nonce','__SELQIRO_QUERY_NONCE__','mode','verify',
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
 'ddl_applied_in_transaction',false) result FROM classification;
ROLLBACK;

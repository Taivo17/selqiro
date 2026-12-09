BEGIN;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL lock_timeout='2s';
SET LOCAL statement_timeout='15s';
SET LOCAL selqiro_retirement.run_nonce='__SELQIRO_QUERY_NONCE__';
DO $nonce$ BEGIN
 IF current_setting('selqiro_retirement.run_nonce') !~ '^[0-9a-f]{32}$' THEN
  RAISE EXCEPTION 'legacy_retirement_unbound_nonce'; END IF;
END $nonce$;
-- Fresh, read-only authority check. It never grants permissions or changes roles.
DO $execution$
DECLARE relation regclass; owner_allowed boolean; setting_value text; delegation jsonb;
BEGIN
 IF current_user <> 'postgres' OR NOT has_schema_privilege('postgres','storage','USAGE')
 OR NOT has_table_privilege('postgres','storage.buckets','SELECT')
 OR row_security_active('storage.buckets'::regclass) THEN
  RAISE EXCEPTION 'legacy_retirement_storage_execution_authority'; END IF;
 FOREACH relation IN ARRAY ARRAY['storage.objects'::regclass,'storage.buckets'::regclass] LOOP
  IF NOT has_table_privilege('postgres',relation,'UPDATE,DELETE,TRUNCATE') THEN
   RAISE EXCEPTION 'legacy_retirement_storage_lock_authority: %',relation; END IF;
  SELECT pg_has_role('postgres',relowner,'USAGE') INTO owner_allowed FROM pg_class WHERE oid=relation;
  IF owner_allowed IS NOT TRUE THEN
   owner_allowed:=false;
   BEGIN
    SELECT setting INTO setting_value FROM pg_settings
     WHERE name='supautils.policy_grants' AND context='sighup' AND vartype='string';
    IF FOUND THEN
     delegation:=setting_value::jsonb;
     IF jsonb_typeof(delegation)='object'
      AND jsonb_typeof(delegation->current_user::text)='array' THEN
      SELECT coalesce(bool_or(to_regclass((SELECT string_agg(quote_ident(p.part),'.' ORDER BY p.ordinal)
       FROM unnest(parse_ident(t.value,true)) WITH ORDINALITY p(part,ordinal)))=relation),false)
       INTO owner_allowed FROM jsonb_array_elements_text(delegation->current_user::text) t(value);
     END IF;
    END IF;
   EXCEPTION WHEN OTHERS THEN owner_allowed:=false;
   END;
  END IF;
  IF owner_allowed IS NOT TRUE THEN
   RAISE EXCEPTION 'legacy_retirement_storage_policy_authority: %',relation; END IF;
 END LOOP;
END $execution$;
LOCK TABLE public.messages,public.conversations,public.conversation_participants,storage.objects,storage.buckets IN SHARE ROW EXCLUSIVE MODE;
-- Shared, read-only catalog assertions. Generated wrappers supply pinned JSON.
DO $guard$
DECLARE r record; p record; relation regclass; roles oid[];
BEGIN
 IF current_user <> 'postgres' OR current_setting('server_version_num')::integer < 170000 THEN
  RAISE EXCEPTION 'legacy_retirement_execution_context'; END IF;
 IF (SELECT count(*) FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role','selqiro_listing_contact_writer_v1')) <> 4
 OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN ('anon','authenticated') AND (rolsuper OR rolbypassrls OR rolcreaterole))
 OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_contact_writer_v1' AND (rolcanlogin OR rolsuper OR rolbypassrls))
 OR NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role' AND rolbypassrls) THEN
  RAISE EXCEPTION 'legacy_retirement_role_shape'; END IF;
 FOR r IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated') LOOP
  IF pg_has_role(r.rolname,'selqiro_listing_contact_writer_v1','MEMBER')
   OR pg_has_role('selqiro_listing_contact_writer_v1',r.rolname,'MEMBER')
   OR pg_has_role(r.rolname,'postgres','MEMBER') OR pg_has_role(r.rolname,'service_role','MEMBER') THEN
   RAISE EXCEPTION 'legacy_retirement_role_membership'; END IF;
 END LOOP;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_final_writer_v1' AND
  (rolcanlogin OR rolsuper OR rolbypassrls OR pg_has_role(oid,'anon','MEMBER') OR pg_has_role(oid,'authenticated','MEMBER')
   OR pg_has_role('anon',oid,'MEMBER') OR pg_has_role('authenticated',oid,'MEMBER'))) THEN
  RAISE EXCEPTION 'legacy_retirement_final_writer_role_shape'; END IF;
 FOR r IN SELECT unnest(ARRAY['public.messages','public.conversations','public.conversation_participants','storage.objects','storage.buckets']) name LOOP
  relation := to_regclass(r.name);
  IF relation IS NULL OR NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=relation AND relkind='r' AND relrowsecurity) THEN
   RAISE EXCEPTION 'legacy_retirement_relation_shape: %',r.name; END IF;
  IF r.name LIKE 'public.%' AND NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=relation AND relowner='postgres'::regrole AND NOT relforcerowsecurity) THEN
   RAISE EXCEPTION 'legacy_retirement_relation_owner: %',r.name; END IF;
  IF EXISTS(SELECT 1 FROM pg_class c WHERE c.oid=relation AND (pg_has_role('anon',c.relowner,'MEMBER') OR pg_has_role('authenticated',c.relowner,'MEMBER'))) THEN
   RAISE EXCEPTION 'legacy_retirement_browser_table_owner: %',r.name; END IF;
 END LOOP;
 IF (SELECT count(*) FROM storage.buckets WHERE id IN ('messages','message-attachments-v2','identity-media','listing-images')) <> 4
 OR NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='message-attachments-v2' AND public=false
  AND file_size_limit=2000000 AND allowed_mime_types=ARRAY['image/webp']::text[])
 OR NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='messages' AND public=false)
 OR NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='identity-media' AND public=true) THEN
  RAISE EXCEPTION 'legacy_retirement_bucket_contract'; END IF;
 FOR r IN SELECT * FROM jsonb_to_recordset('[{"signature":"public.contact_my_listing_seller_v1(uuid,uuid,uuid,text)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"5b4ebf03f626899c041088a59aacc012b2d65b9ac01507a31ec5fd45245b8aef","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"ed1f6aa91905aa07b8008ae2e3e8c4477b833f9346a0f4f4fb58a4613c61ff3f"},{"signature":"public.contact_my_service_provider_v1(uuid,uuid,uuid,uuid)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"0db94be7ec7ca70f04178aeb3d1bc97a95d51c27f6d4dd430ce6d74803fad2e9","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"8735f229aff5696ff0a50462d8cd92daf7b700551a4aa1735100127b5ddb746a"},{"signature":"public.contact_my_horse_seller_v1(uuid,uuid,uuid,uuid)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"e3a2435a5dd906935c4c642bad63f485be7630611ca623d2b56e7d552454f38a","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"7868ecf46ab5d0df27729039de23513f0f493f736ae75c0b32f8e21563be11fa"},{"signature":"public.contact_my_job_provider_v1(uuid,uuid,uuid,uuid)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"cb274f6aa96b2d827be6d05c0ebd555feed5112b28d3a4388be04a4710e2dcb8","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json"},{"signature":"public.send_my_message_v2(uuid,uuid,uuid,text,text,text,uuid)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"51f605631130bcebb6b0349082eb901ff4158b68eb677491f4a9b88a28c50a89","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"0846b21b4edaa51c26a8de44e668c36db65de96ff2a76999d99e91cbdae6b79e"},{"signature":"public.send_my_offer_message_v1(uuid,uuid,uuid,text,text,text,text,uuid)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"4ef52d787474421feb98de1f1861e667a79468d2faa69078088172989ef73436","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"2842adcd60c903cff682b1015b38beb8d74f42b02b8bfd39005f1c6283f4f34f"},{"signature":"public.get_my_marketplace_message_thread_v2(uuid,uuid,text,text,text)","owner":"postgres","definer":true,"body_sha256":"0935974d21bdd5487795035d29ea4fe8af3abc1b2ba22cdce9aa8ad0747ed72d","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"c03d9c652a58ba62cca1b7a7e3d538b0709cf512179fe8034dcb335c6a8437de"},{"signature":"public.get_my_offer_message_thread_v1(uuid,uuid,text,text,text,text)","owner":"postgres","definer":true,"body_sha256":"f167226608433fb02203d9918db4634b15b22ddaab4499fc3cad0864a103e125","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"844dc0b88bf1bd68518ab3097d933260d63f817a97dae59d3108417e94be9366"},{"signature":"public.list_my_message_threads_v2(uuid,uuid,timestamp with time zone,text)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"ea23465a4ad4da28151e04e3ddcb17356fed35ec34f065c29df6c73e1b1cbbf8","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/repairs/20261030_messaging_restore/function-pins.json"},{"signature":"public.mark_my_thread_read_v2(uuid,uuid,text,text)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"6f38f871015c4996d6000c4fe07e3476f944687578fc31c869df324c6008ea5b","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/repairs/20261030_messaging_restore/function-pins.json"},{"signature":"public.hide_my_thread_v2(uuid,uuid,text)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"4c96a94b35d82b44cfa10bf69538979d92336f07cc7db040b618fb71b0e8ec23","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/repairs/20261030_messaging_restore/function-pins.json"},{"signature":"public.set_my_thread_block_v2(uuid,uuid,text,boolean)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"2755d8475ddd0c5ee7e61d7e66e96919013202056d8473bb7a81b63ddabb2d81","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/repairs/20261030_messaging_restore/function-pins.json"},{"signature":"public.reserve_my_message_photo_v2(uuid,uuid,uuid,text,text,bigint,text)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"3bbd4c1a0f8c6ab05a2417d4701b2c761f752abaecf9bfb6e6ca914bedb9a6c8","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"c0b99ead37fd92ecb55ed3523fc90cc437f3d25b696c6cfb51b5fcf46c226e25"},{"signature":"public.get_my_message_photo_binding_v2(uuid,uuid,text,text)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"fd00f01e0042ca0d8bae144047aaaed01f3af76e8c45a9814986a72bc24048e9","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"a0e03f1b1f118f2815075f1b3a9f1b1103616a5a823dddbe0ff9b4bc3e198dfa"}]'::jsonb) AS x(signature text,owner text,definer boolean,body_sha256 text,config jsonb,definition_sha256 text) LOOP
  SELECT * INTO p FROM pg_proc WHERE oid=to_regprocedure(r.signature);
  IF NOT FOUND OR pg_get_userbyid(p.proowner) <> r.owner OR p.prosecdef IS DISTINCT FROM true
   OR encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') <> r.body_sha256
   OR coalesce(to_jsonb(p.proconfig),'null'::jsonb) IS DISTINCT FROM coalesce(r.config,'null'::jsonb)
   OR (r.definition_sha256 IS NOT NULL AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') <> r.definition_sha256)
   OR NOT has_function_privilege('authenticated',p.oid,'EXECUTE') OR has_function_privilege('anon',p.oid,'EXECUTE') THEN
   RAISE EXCEPTION 'legacy_retirement_managed_function_drift: %',r.signature; END IF;
 END LOOP;
 FOR r IN SELECT * FROM jsonb_to_recordset('[{"signature":"public.archive_conversation_if_all_deleted(bigint)","owner":"postgres","definer":true,"body_sha256":"e52c00b265815a219cab8e234a59b1221eff2f64d52d07a8fd2842397c15c8a9","config":["search_path=public"],"source":"supabase/migrations/20260722173530_baseline_20260722.sql"},{"signature":"public.restore_conversation_for_participants(bigint)","owner":"postgres","definer":true,"body_sha256":"b6384bfd4d43e0b45e4c4bd7a07bbf9b79453d8a86208a990e3b91517129a279","config":["search_path=public"],"source":"supabase/migrations/20260722173530_baseline_20260722.sql"}]'::jsonb) AS x(signature text,owner text,definer boolean,body_sha256 text,config jsonb) LOOP
  SELECT * INTO p FROM pg_proc WHERE oid=to_regprocedure(r.signature);
  IF NOT FOUND OR pg_get_userbyid(p.proowner) <> r.owner OR p.prosecdef IS DISTINCT FROM true
   OR encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') <> r.body_sha256
   OR to_jsonb(p.proconfig) IS DISTINCT FROM r.config THEN
   RAISE EXCEPTION 'legacy_retirement_legacy_function_drift: %',r.signature; END IF;
 END LOOP;
 -- This earlier profile write path is already retired; never reopen it here.
 IF to_regprocedure('public.save_my_active_identity_profile(text,text,text,text,text,text)') IS NULL
 OR has_function_privilege('anon','public.save_my_active_identity_profile(text,text,text,text,text,text)','EXECUTE')
 OR has_function_privilege('authenticated','public.save_my_active_identity_profile(text,text,text,text,text,text)','EXECUTE') THEN
  RAISE EXCEPTION 'legacy_retirement_old_profile_exposure'; END IF;
 -- Managed SECURITY DEFINER ownership must stay independent of browser roles.
 FOR r IN SELECT unnest(ARRAY['public.messages','public.conversations','public.conversation_participants']) name LOOP
  IF NOT has_table_privilege('selqiro_listing_contact_writer_v1',r.name,'SELECT')
   OR NOT has_table_privilege('selqiro_listing_contact_writer_v1',r.name,'INSERT') THEN
   RAISE EXCEPTION 'legacy_retirement_managed_table_privilege: %',r.name; END IF;
 END LOOP;
 IF NOT has_column_privilege('selqiro_listing_contact_writer_v1','public.conversation_participants','last_read_at','UPDATE')
  OR NOT has_column_privilege('selqiro_listing_contact_writer_v1','public.conversation_participants','deleted_at','UPDATE')
  OR NOT has_column_privilege('selqiro_listing_contact_writer_v1','public.conversation_participants','custom_title','UPDATE') THEN
  RAISE EXCEPTION 'legacy_retirement_managed_participant_privilege'; END IF;
 SELECT array_agg(oid ORDER BY oid) INTO roles FROM pg_roles WHERE rolname IN ('anon','authenticated');
 IF NOT EXISTS(SELECT 1 FROM pg_policy WHERE polrelid='storage.objects'::regclass
  AND polname='message_attachments_v2_server_only' AND NOT polpermissive AND polcmd='*' AND polroles=roles
  AND pg_get_expr(polqual,polrelid)='(bucket_id <> ''message-attachments-v2''::text)'
  AND pg_get_expr(polwithcheck,polrelid)='(bucket_id <> ''message-attachments-v2''::text)') THEN
  RAISE EXCEPTION 'legacy_retirement_v2_private_media_fence_missing'; END IF;
 FOR r IN SELECT * FROM (VALUES
  ('public.messages','legacy_browser_retired_v1','*','false','false'),
  ('public.conversations','legacy_browser_retired_v1','*','false','false'),
  ('public.conversation_participants','legacy_browser_retired_v1','*','false','false'),
  ('storage.objects','legacy_messages_retired_v1','*','(bucket_id <> ''messages''::text)','(bucket_id <> ''messages''::text)'),
  ('storage.buckets','legacy_messages_bucket_retired_v1','*','(id <> ALL (ARRAY[''messages''::text, ''message-attachments-v2''::text]))','(id <> ALL (ARRAY[''messages''::text, ''message-attachments-v2''::text]))'),
  ('storage.objects','legacy_media_insert_retired_v1','a',NULL,'(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))'),
  ('storage.objects','legacy_media_update_retired_v1','w','(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))','(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))'),
  ('storage.objects','legacy_media_delete_retired_v1','d','(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))',NULL)
 ) x(rel,name,command,using_expr,check_expr) LOOP
  SELECT * INTO p FROM pg_policy WHERE polrelid=to_regclass(r.rel) AND polname=r.name;
  IF FOUND AND (p.polpermissive OR p.polcmd::text <> r.command OR p.polroles <> roles
   OR pg_get_expr(p.polqual,p.polrelid) IS DISTINCT FROM r.using_expr
   OR pg_get_expr(p.polwithcheck,p.polrelid) IS DISTINCT FROM r.check_expr) THEN
   RAISE EXCEPTION 'legacy_retirement_policy_collision: %.%',r.rel,r.name; END IF;
 END LOOP;
 IF (SELECT count(*) FROM pg_policy WHERE
  (polrelid IN ('public.messages'::regclass,'public.conversations'::regclass,'public.conversation_participants'::regclass) AND polname='legacy_browser_retired_v1') OR
  (polrelid='storage.objects'::regclass AND polname IN ('legacy_messages_retired_v1','legacy_media_insert_retired_v1','legacy_media_update_retired_v1','legacy_media_delete_retired_v1')) OR
  (polrelid='storage.buckets'::regclass AND polname='legacy_messages_bucket_retired_v1')) NOT IN (0,8) THEN
  RAISE EXCEPTION 'legacy_retirement_partial_install'; END IF;
END $guard$;
DO $installed$
DECLARE r record; role_name text;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_policy WHERE polrelid='public.messages'::regclass AND polname='legacy_browser_retired_v1') THEN RETURN; END IF;
 IF (SELECT count(*) FROM pg_policy WHERE
  (polrelid IN ('public.messages'::regclass,'public.conversations'::regclass,'public.conversation_participants'::regclass) AND polname='legacy_browser_retired_v1') OR
  (polrelid='storage.objects'::regclass AND polname IN ('legacy_messages_retired_v1','legacy_media_insert_retired_v1','legacy_media_update_retired_v1','legacy_media_delete_retired_v1')) OR
  (polrelid='storage.buckets'::regclass AND polname='legacy_messages_bucket_retired_v1')) <> 8
 OR NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='messages' AND public=false) THEN
  RAISE EXCEPTION 'legacy_retirement_not_installed'; END IF;
 FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
  FOR r IN SELECT unnest(ARRAY['public.messages','public.conversations','public.conversation_participants']) name LOOP
   IF has_table_privilege(role_name,r.name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    OR has_any_column_privilege(role_name,r.name,'SELECT,INSERT,UPDATE,REFERENCES') THEN
    RAISE EXCEPTION 'legacy_retirement_direct_privilege_remains: %.%',role_name,r.name; END IF;
  END LOOP;
  IF has_function_privilege(role_name,'public.archive_conversation_if_all_deleted(bigint)','EXECUTE')
   OR has_function_privilege(role_name,'public.restore_conversation_for_participants(bigint)','EXECUTE') THEN
   RAISE EXCEPTION 'legacy_retirement_legacy_rpc_exposed'; END IF;
 END LOOP;
END $installed$;
CREATE TEMP TABLE retirement_before ON COMMIT DROP AS -- Embedded catalog query contains metadata-only SQL. Exact raw catalog is bound before write.
-- Authority normalizes only the explicitly allowed changes and remains stable.
WITH raw AS (-- Catalog and bucket configuration only. No account/application/content rows.
-- All non-system function bodies are hashed, never returned as source text.
WITH namespaces AS (
 SELECT oid,nspname,nspowner,nspacl FROM pg_namespace
 WHERE nspname NOT IN ('pg_catalog','information_schema') AND nspname NOT LIKE 'pg_%'
), relations AS (
 SELECT c.*,n.nspname FROM pg_class c JOIN namespaces n ON n.oid=c.relnamespace
 WHERE c.relkind IN ('r','p','v','m','S','f')
)
SELECT jsonb_build_object(
 'format','selqiro-legacy-v1-retirement-inventory-v1',
 'server_version_num',current_setting('server_version_num'),
 'database',(SELECT jsonb_build_object('name',datname,'owner',pg_get_userbyid(datdba),'acl',coalesce(datacl,acldefault('d',datdba))::text) FROM pg_database WHERE datname=current_database()),
 'roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'super',rolsuper,'bypass_rls',rolbypassrls,'login',rolcanlogin,'inherit',rolinherit,'create_role',rolcreaterole,'create_db',rolcreatedb,'replication',rolreplication,'config_sha256',encode(sha256(convert_to(coalesce(rolconfig::text,''),'UTF8')),'hex')) ORDER BY rolname) FROM pg_roles),
 'membership',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',pg_get_userbyid(roleid),'member',pg_get_userbyid(member),'grantor',pg_get_userbyid(grantor),'admin',admin_option,'inherit',inherit_option,'set',set_option) ORDER BY roleid,member),'[]'::jsonb) FROM pg_auth_members),
 'role_settings',(SELECT coalesce(jsonb_agg(jsonb_build_object('database',setdatabase::text,'role',setrole::text,'config_sha256',encode(sha256(convert_to(setconfig::text,'UTF8')),'hex')) ORDER BY setdatabase,setrole),'[]'::jsonb) FROM pg_db_role_setting),
 'storage_policy_authority',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'context',context,'type',vartype,'value_sha256',encode(sha256(convert_to(setting,'UTF8')),'hex')) ORDER BY name),'[]'::jsonb) FROM pg_settings WHERE name='supautils.policy_grants'),
 'namespaces',(SELECT jsonb_agg(jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),'acl',coalesce(nspacl,acldefault('n',nspowner))::text) ORDER BY nspname) FROM namespaces),
 'default_acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),'namespace',n.nspname,'type',d.defaclobjtype,'acl',d.defaclacl::text) ORDER BY d.defaclrole,d.defaclnamespace,d.defaclobjtype),'[]'::jsonb) FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace),
 'buckets',(SELECT jsonb_agg(jsonb_build_object('id',id,'public',public,'file_size_limit',file_size_limit,'allowed_mime_types',allowed_mime_types,'metadata_sha256',encode(sha256(convert_to(to_jsonb(b)::text,'UTF8')),'hex')) ORDER BY id) FROM storage.buckets b),
 'relations',(SELECT jsonb_agg(jsonb_build_object(
  'name',c.nspname||'.'||c.relname,'owner',pg_get_userbyid(c.relowner),'kind',c.relkind,'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,'options',c.reloptions,
  'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(coalesce(c.relacl,acldefault(CASE WHEN c.relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,c.relowner))) a),
  'columns',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',at.attname,'number',at.attnum,'type',format_type(at.atttypid,at.atttypmod),'not_null',at.attnotnull,'identity',at.attidentity,'generated',at.attgenerated,
   'default',pg_get_expr(ad.adbin,ad.adrelid),
   'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(nullif(at.attacl,ARRAY[]::aclitem[])) a)) ORDER BY at.attnum),'[]'::jsonb)
   FROM pg_attribute at LEFT JOIN pg_attrdef ad ON ad.adrelid=at.attrelid AND ad.adnum=at.attnum WHERE at.attrelid=c.oid AND at.attnum>0 AND NOT at.attisdropped),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,'roles',ARRAY(SELECT CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END FROM unnest(p.polroles) x ORDER BY 1),'using',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY p.polname),'[]'::jsonb) FROM pg_policy p WHERE p.polrelid=c.oid),
  'constraints',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated) ORDER BY conname),'[]'::jsonb) FROM pg_constraint WHERE conrelid=c.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled,'definition',pg_get_triggerdef(oid)) ORDER BY tgname),'[]'::jsonb) FROM pg_trigger WHERE tgrelid=c.oid AND NOT tgisinternal),
  'rules',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',rulename,'definition',pg_get_ruledef(oid)) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=c.oid)
 ) ORDER BY c.nspname,c.relname) FROM relations c),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object(
  'signature',n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')','owner',pg_get_userbyid(p.proowner),'definer',p.prosecdef,'config_sha256',encode(sha256(convert_to(coalesce(p.proconfig::text,''),'UTF8')),'hex'),
  'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
  'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
  'anon_execute',has_function_privilege('anon',p.oid,'EXECUTE'),'authenticated_execute',has_function_privilege('authenticated',p.oid,'EXECUTE'),
  'service_execute',has_function_privilege('service_role',p.oid,'EXECUTE'),'writer_execute',has_function_privilege('selqiro_listing_contact_writer_v1',p.oid,'EXECUTE')
 ) ORDER BY n.nspname,p.proname,oidvectortypes(p.proargtypes)),'[]'::jsonb) FROM pg_proc p JOIN namespaces n ON n.oid=p.pronamespace WHERE p.prokind IN ('f','p'))
) AS result), normalized AS (
 SELECT result, result || jsonb_build_object(
  'relations',(SELECT jsonb_agg(v || jsonb_build_object(
   'acl',CASE WHEN v->>'name' IN ('public.messages','public.conversations','public.conversation_participants') THEN
    (SELECT coalesce(jsonb_agg(a ORDER BY ord),'[]'::jsonb) FROM jsonb_array_elements(v->'acl') WITH ORDINALITY t(a,ord) WHERE a->>'grantee' NOT IN ('PUBLIC','anon','authenticated')) ELSE v->'acl' END,
   'columns',CASE WHEN v->>'name' IN ('public.messages','public.conversations','public.conversation_participants') THEN
    (SELECT jsonb_agg(c || jsonb_build_object('acl',(SELECT coalesce(jsonb_agg(a ORDER BY ord),'[]'::jsonb) FROM jsonb_array_elements(c->'acl') WITH ORDINALITY t(a,ord) WHERE a->>'grantee' NOT IN ('PUBLIC','anon','authenticated'))) ORDER BY (c->>'number')::integer) FROM jsonb_array_elements(v->'columns') c) ELSE v->'columns' END,
   'policies',(SELECT coalesce(jsonb_agg(p ORDER BY p->>'name'),'[]'::jsonb) FROM jsonb_array_elements(v->'policies') p WHERE NOT (
    (v->>'name' IN ('public.messages','public.conversations','public.conversation_participants') AND p->>'name'='legacy_browser_retired_v1') OR
    (v->>'name'='storage.objects' AND p->>'name' IN ('legacy_messages_retired_v1','legacy_media_insert_retired_v1','legacy_media_update_retired_v1','legacy_media_delete_retired_v1')) OR
    (v->>'name'='storage.buckets' AND p->>'name'='legacy_messages_bucket_retired_v1')
   ))) ORDER BY v->>'name') FROM jsonb_array_elements(result->'relations') v),
  'functions',(SELECT jsonb_agg(CASE WHEN replace(v->>'signature',' ','') IN ('public.archive_conversation_if_all_deleted(bigint)','public.restore_conversation_for_participants(bigint)') THEN
   (v-ARRAY['anon_execute','authenticated_execute','service_execute','writer_execute']) || jsonb_build_object('acl',(SELECT coalesce(jsonb_agg(a ORDER BY ord),'[]'::jsonb) FROM jsonb_array_elements(v->'acl') WITH ORDINALITY t(a,ord) WHERE a->>'grantee' NOT IN ('PUBLIC','anon','authenticated')))
   ELSE v END ORDER BY v->>'signature') FROM jsonb_array_elements(result->'functions') v)
 ) authority FROM raw
)
SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') target_fingerprint,
 encode(sha256(convert_to(authority::text,'UTF8')),'hex') authority_fingerprint FROM normalized;
DO $bound$ BEGIN
 IF '__SELQIRO_AUTHORITY_FINGERPRINT__' IS DISTINCT FROM (SELECT authority_fingerprint FROM retirement_before)
 OR '__SELQIRO_TARGET_FINGERPRINT__' IS DISTINCT FROM (SELECT target_fingerprint FROM retirement_before) THEN
  RAISE EXCEPTION 'legacy_retirement_catalog_changed_before_apply'; END IF;
END $bound$;
-- Catalog/ACL changes only. Bucket privacy is prepared through the Storage API. No application row or Storage object deletion.
DO $change$
DECLARE r record; a record; cols text;
BEGIN
 IF EXISTS(SELECT 1 FROM pg_policy WHERE polrelid='public.messages'::regclass AND polname='legacy_browser_retired_v1') THEN
  -- The complete installation is verified below. Never repair partial drift.
  RETURN;
 END IF;
 FOR r IN SELECT unnest(ARRAY['public.messages','public.conversations','public.conversation_participants']) name LOOP
  EXECUTE format('REVOKE ALL PRIVILEGES ON TABLE %s FROM PUBLIC,anon,authenticated',r.name);
  -- Table revocation alone does not remove column-level grants.
  SELECT string_agg(quote_ident(attname),',' ORDER BY attnum) INTO cols FROM pg_attribute
   WHERE attrelid=r.name::regclass AND attnum>0 AND NOT attisdropped;
  EXECUTE format('REVOKE SELECT (%1$s), INSERT (%1$s), UPDATE (%1$s), REFERENCES (%1$s) ON TABLE %2$s FROM PUBLIC,anon,authenticated',cols,r.name);
  EXECUTE format('CREATE POLICY legacy_browser_retired_v1 ON %s AS RESTRICTIVE FOR ALL TO anon,authenticated USING(false) WITH CHECK(false)',r.name);
 END LOOP;
 CREATE POLICY legacy_messages_retired_v1 ON storage.objects AS RESTRICTIVE FOR ALL TO anon,authenticated
  USING(bucket_id <> 'messages') WITH CHECK(bucket_id <> 'messages');
 CREATE POLICY legacy_messages_bucket_retired_v1 ON storage.buckets AS RESTRICTIVE FOR ALL TO anon,authenticated
  USING(id <> ALL(ARRAY['messages','message-attachments-v2'])) WITH CHECK(id <> ALL(ARRAY['messages','message-attachments-v2']));
 CREATE POLICY legacy_media_insert_retired_v1 ON storage.objects AS RESTRICTIVE FOR INSERT TO anon,authenticated
  WITH CHECK(bucket_id <> ALL(ARRAY['listing-images','identity-media']));
 CREATE POLICY legacy_media_update_retired_v1 ON storage.objects AS RESTRICTIVE FOR UPDATE TO anon,authenticated
  USING(bucket_id <> ALL(ARRAY['listing-images','identity-media'])) WITH CHECK(bucket_id <> ALL(ARRAY['listing-images','identity-media']));
 CREATE POLICY legacy_media_delete_retired_v1 ON storage.objects AS RESTRICTIVE FOR DELETE TO anon,authenticated
  USING(bucket_id <> ALL(ARRAY['listing-images','identity-media']));
 REVOKE ALL ON FUNCTION public.archive_conversation_if_all_deleted(bigint),public.restore_conversation_for_participants(bigint) FROM PUBLIC,anon,authenticated;
END $change$;
-- Shared, read-only catalog assertions. Generated wrappers supply pinned JSON.
DO $guard$
DECLARE r record; p record; relation regclass; roles oid[];
BEGIN
 IF current_user <> 'postgres' OR current_setting('server_version_num')::integer < 170000 THEN
  RAISE EXCEPTION 'legacy_retirement_execution_context'; END IF;
 IF (SELECT count(*) FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role','selqiro_listing_contact_writer_v1')) <> 4
 OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN ('anon','authenticated') AND (rolsuper OR rolbypassrls OR rolcreaterole))
 OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_contact_writer_v1' AND (rolcanlogin OR rolsuper OR rolbypassrls))
 OR NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='service_role' AND rolbypassrls) THEN
  RAISE EXCEPTION 'legacy_retirement_role_shape'; END IF;
 FOR r IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon','authenticated') LOOP
  IF pg_has_role(r.rolname,'selqiro_listing_contact_writer_v1','MEMBER')
   OR pg_has_role('selqiro_listing_contact_writer_v1',r.rolname,'MEMBER')
   OR pg_has_role(r.rolname,'postgres','MEMBER') OR pg_has_role(r.rolname,'service_role','MEMBER') THEN
   RAISE EXCEPTION 'legacy_retirement_role_membership'; END IF;
 END LOOP;
 IF EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_final_writer_v1' AND
  (rolcanlogin OR rolsuper OR rolbypassrls OR pg_has_role(oid,'anon','MEMBER') OR pg_has_role(oid,'authenticated','MEMBER')
   OR pg_has_role('anon',oid,'MEMBER') OR pg_has_role('authenticated',oid,'MEMBER'))) THEN
  RAISE EXCEPTION 'legacy_retirement_final_writer_role_shape'; END IF;
 FOR r IN SELECT unnest(ARRAY['public.messages','public.conversations','public.conversation_participants','storage.objects','storage.buckets']) name LOOP
  relation := to_regclass(r.name);
  IF relation IS NULL OR NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=relation AND relkind='r' AND relrowsecurity) THEN
   RAISE EXCEPTION 'legacy_retirement_relation_shape: %',r.name; END IF;
  IF r.name LIKE 'public.%' AND NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=relation AND relowner='postgres'::regrole AND NOT relforcerowsecurity) THEN
   RAISE EXCEPTION 'legacy_retirement_relation_owner: %',r.name; END IF;
  IF EXISTS(SELECT 1 FROM pg_class c WHERE c.oid=relation AND (pg_has_role('anon',c.relowner,'MEMBER') OR pg_has_role('authenticated',c.relowner,'MEMBER'))) THEN
   RAISE EXCEPTION 'legacy_retirement_browser_table_owner: %',r.name; END IF;
 END LOOP;
 IF (SELECT count(*) FROM storage.buckets WHERE id IN ('messages','message-attachments-v2','identity-media','listing-images')) <> 4
 OR NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='message-attachments-v2' AND public=false
  AND file_size_limit=2000000 AND allowed_mime_types=ARRAY['image/webp']::text[])
 OR NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='messages' AND public=false)
 OR NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='identity-media' AND public=true) THEN
  RAISE EXCEPTION 'legacy_retirement_bucket_contract'; END IF;
 FOR r IN SELECT * FROM jsonb_to_recordset('[{"signature":"public.contact_my_listing_seller_v1(uuid,uuid,uuid,text)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"5b4ebf03f626899c041088a59aacc012b2d65b9ac01507a31ec5fd45245b8aef","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"ed1f6aa91905aa07b8008ae2e3e8c4477b833f9346a0f4f4fb58a4613c61ff3f"},{"signature":"public.contact_my_service_provider_v1(uuid,uuid,uuid,uuid)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"0db94be7ec7ca70f04178aeb3d1bc97a95d51c27f6d4dd430ce6d74803fad2e9","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"8735f229aff5696ff0a50462d8cd92daf7b700551a4aa1735100127b5ddb746a"},{"signature":"public.contact_my_horse_seller_v1(uuid,uuid,uuid,uuid)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"e3a2435a5dd906935c4c642bad63f485be7630611ca623d2b56e7d552454f38a","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"7868ecf46ab5d0df27729039de23513f0f493f736ae75c0b32f8e21563be11fa"},{"signature":"public.contact_my_job_provider_v1(uuid,uuid,uuid,uuid)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"cb274f6aa96b2d827be6d05c0ebd555feed5112b28d3a4388be04a4710e2dcb8","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json"},{"signature":"public.send_my_message_v2(uuid,uuid,uuid,text,text,text,uuid)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"51f605631130bcebb6b0349082eb901ff4158b68eb677491f4a9b88a28c50a89","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"0846b21b4edaa51c26a8de44e668c36db65de96ff2a76999d99e91cbdae6b79e"},{"signature":"public.send_my_offer_message_v1(uuid,uuid,uuid,text,text,text,text,uuid)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"4ef52d787474421feb98de1f1861e667a79468d2faa69078088172989ef73436","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"2842adcd60c903cff682b1015b38beb8d74f42b02b8bfd39005f1c6283f4f34f"},{"signature":"public.get_my_marketplace_message_thread_v2(uuid,uuid,text,text,text)","owner":"postgres","definer":true,"body_sha256":"0935974d21bdd5487795035d29ea4fe8af3abc1b2ba22cdce9aa8ad0747ed72d","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"c03d9c652a58ba62cca1b7a7e3d538b0709cf512179fe8034dcb335c6a8437de"},{"signature":"public.get_my_offer_message_thread_v1(uuid,uuid,text,text,text,text)","owner":"postgres","definer":true,"body_sha256":"f167226608433fb02203d9918db4634b15b22ddaab4499fc3cad0864a103e125","config":["search_path=pg_catalog, pg_temp","TimeZone=UTC","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"844dc0b88bf1bd68518ab3097d933260d63f817a97dae59d3108417e94be9366"},{"signature":"public.list_my_message_threads_v2(uuid,uuid,timestamp with time zone,text)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"ea23465a4ad4da28151e04e3ddcb17356fed35ec34f065c29df6c73e1b1cbbf8","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/repairs/20261030_messaging_restore/function-pins.json"},{"signature":"public.mark_my_thread_read_v2(uuid,uuid,text,text)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"6f38f871015c4996d6000c4fe07e3476f944687578fc31c869df324c6008ea5b","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/repairs/20261030_messaging_restore/function-pins.json"},{"signature":"public.hide_my_thread_v2(uuid,uuid,text)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"4c96a94b35d82b44cfa10bf69538979d92336f07cc7db040b618fb71b0e8ec23","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/repairs/20261030_messaging_restore/function-pins.json"},{"signature":"public.set_my_thread_block_v2(uuid,uuid,text,boolean)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"2755d8475ddd0c5ee7e61d7e66e96919013202056d8473bb7a81b63ddabb2d81","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/repairs/20261030_messaging_restore/function-pins.json"},{"signature":"public.reserve_my_message_photo_v2(uuid,uuid,uuid,text,text,bigint,text)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"3bbd4c1a0f8c6ab05a2417d4701b2c761f752abaecf9bfb6e6ca914bedb9a6c8","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"c0b99ead37fd92ecb55ed3523fc90cc437f3d25b696c6cfb51b5fcf46c226e25"},{"signature":"public.get_my_message_photo_binding_v2(uuid,uuid,text,text)","owner":"selqiro_listing_contact_writer_v1","definer":true,"body_sha256":"fd00f01e0042ca0d8bae144047aaaed01f3af76e8c45a9814986a72bc24048e9","config":["search_path=pg_catalog, public, auth, pg_temp","lock_timeout=2s"],"source":"supabase/releases/offer-message-intent-v1/expected-contract.json","definition_sha256":"a0e03f1b1f118f2815075f1b3a9f1b1103616a5a823dddbe0ff9b4bc3e198dfa"}]'::jsonb) AS x(signature text,owner text,definer boolean,body_sha256 text,config jsonb,definition_sha256 text) LOOP
  SELECT * INTO p FROM pg_proc WHERE oid=to_regprocedure(r.signature);
  IF NOT FOUND OR pg_get_userbyid(p.proowner) <> r.owner OR p.prosecdef IS DISTINCT FROM true
   OR encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') <> r.body_sha256
   OR coalesce(to_jsonb(p.proconfig),'null'::jsonb) IS DISTINCT FROM coalesce(r.config,'null'::jsonb)
   OR (r.definition_sha256 IS NOT NULL AND encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') <> r.definition_sha256)
   OR NOT has_function_privilege('authenticated',p.oid,'EXECUTE') OR has_function_privilege('anon',p.oid,'EXECUTE') THEN
   RAISE EXCEPTION 'legacy_retirement_managed_function_drift: %',r.signature; END IF;
 END LOOP;
 FOR r IN SELECT * FROM jsonb_to_recordset('[{"signature":"public.archive_conversation_if_all_deleted(bigint)","owner":"postgres","definer":true,"body_sha256":"e52c00b265815a219cab8e234a59b1221eff2f64d52d07a8fd2842397c15c8a9","config":["search_path=public"],"source":"supabase/migrations/20260722173530_baseline_20260722.sql"},{"signature":"public.restore_conversation_for_participants(bigint)","owner":"postgres","definer":true,"body_sha256":"b6384bfd4d43e0b45e4c4bd7a07bbf9b79453d8a86208a990e3b91517129a279","config":["search_path=public"],"source":"supabase/migrations/20260722173530_baseline_20260722.sql"}]'::jsonb) AS x(signature text,owner text,definer boolean,body_sha256 text,config jsonb) LOOP
  SELECT * INTO p FROM pg_proc WHERE oid=to_regprocedure(r.signature);
  IF NOT FOUND OR pg_get_userbyid(p.proowner) <> r.owner OR p.prosecdef IS DISTINCT FROM true
   OR encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') <> r.body_sha256
   OR to_jsonb(p.proconfig) IS DISTINCT FROM r.config THEN
   RAISE EXCEPTION 'legacy_retirement_legacy_function_drift: %',r.signature; END IF;
 END LOOP;
 -- This earlier profile write path is already retired; never reopen it here.
 IF to_regprocedure('public.save_my_active_identity_profile(text,text,text,text,text,text)') IS NULL
 OR has_function_privilege('anon','public.save_my_active_identity_profile(text,text,text,text,text,text)','EXECUTE')
 OR has_function_privilege('authenticated','public.save_my_active_identity_profile(text,text,text,text,text,text)','EXECUTE') THEN
  RAISE EXCEPTION 'legacy_retirement_old_profile_exposure'; END IF;
 -- Managed SECURITY DEFINER ownership must stay independent of browser roles.
 FOR r IN SELECT unnest(ARRAY['public.messages','public.conversations','public.conversation_participants']) name LOOP
  IF NOT has_table_privilege('selqiro_listing_contact_writer_v1',r.name,'SELECT')
   OR NOT has_table_privilege('selqiro_listing_contact_writer_v1',r.name,'INSERT') THEN
   RAISE EXCEPTION 'legacy_retirement_managed_table_privilege: %',r.name; END IF;
 END LOOP;
 IF NOT has_column_privilege('selqiro_listing_contact_writer_v1','public.conversation_participants','last_read_at','UPDATE')
  OR NOT has_column_privilege('selqiro_listing_contact_writer_v1','public.conversation_participants','deleted_at','UPDATE')
  OR NOT has_column_privilege('selqiro_listing_contact_writer_v1','public.conversation_participants','custom_title','UPDATE') THEN
  RAISE EXCEPTION 'legacy_retirement_managed_participant_privilege'; END IF;
 SELECT array_agg(oid ORDER BY oid) INTO roles FROM pg_roles WHERE rolname IN ('anon','authenticated');
 IF NOT EXISTS(SELECT 1 FROM pg_policy WHERE polrelid='storage.objects'::regclass
  AND polname='message_attachments_v2_server_only' AND NOT polpermissive AND polcmd='*' AND polroles=roles
  AND pg_get_expr(polqual,polrelid)='(bucket_id <> ''message-attachments-v2''::text)'
  AND pg_get_expr(polwithcheck,polrelid)='(bucket_id <> ''message-attachments-v2''::text)') THEN
  RAISE EXCEPTION 'legacy_retirement_v2_private_media_fence_missing'; END IF;
 FOR r IN SELECT * FROM (VALUES
  ('public.messages','legacy_browser_retired_v1','*','false','false'),
  ('public.conversations','legacy_browser_retired_v1','*','false','false'),
  ('public.conversation_participants','legacy_browser_retired_v1','*','false','false'),
  ('storage.objects','legacy_messages_retired_v1','*','(bucket_id <> ''messages''::text)','(bucket_id <> ''messages''::text)'),
  ('storage.buckets','legacy_messages_bucket_retired_v1','*','(id <> ALL (ARRAY[''messages''::text, ''message-attachments-v2''::text]))','(id <> ALL (ARRAY[''messages''::text, ''message-attachments-v2''::text]))'),
  ('storage.objects','legacy_media_insert_retired_v1','a',NULL,'(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))'),
  ('storage.objects','legacy_media_update_retired_v1','w','(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))','(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))'),
  ('storage.objects','legacy_media_delete_retired_v1','d','(bucket_id <> ALL (ARRAY[''listing-images''::text, ''identity-media''::text]))',NULL)
 ) x(rel,name,command,using_expr,check_expr) LOOP
  SELECT * INTO p FROM pg_policy WHERE polrelid=to_regclass(r.rel) AND polname=r.name;
  IF FOUND AND (p.polpermissive OR p.polcmd::text <> r.command OR p.polroles <> roles
   OR pg_get_expr(p.polqual,p.polrelid) IS DISTINCT FROM r.using_expr
   OR pg_get_expr(p.polwithcheck,p.polrelid) IS DISTINCT FROM r.check_expr) THEN
   RAISE EXCEPTION 'legacy_retirement_policy_collision: %.%',r.rel,r.name; END IF;
 END LOOP;
 IF (SELECT count(*) FROM pg_policy WHERE
  (polrelid IN ('public.messages'::regclass,'public.conversations'::regclass,'public.conversation_participants'::regclass) AND polname='legacy_browser_retired_v1') OR
  (polrelid='storage.objects'::regclass AND polname IN ('legacy_messages_retired_v1','legacy_media_insert_retired_v1','legacy_media_update_retired_v1','legacy_media_delete_retired_v1')) OR
  (polrelid='storage.buckets'::regclass AND polname='legacy_messages_bucket_retired_v1')) NOT IN (0,8) THEN
  RAISE EXCEPTION 'legacy_retirement_partial_install'; END IF;
END $guard$;
DO $installed$
DECLARE r record; role_name text;
BEGIN
 IF (SELECT count(*) FROM pg_policy WHERE
  (polrelid IN ('public.messages'::regclass,'public.conversations'::regclass,'public.conversation_participants'::regclass) AND polname='legacy_browser_retired_v1') OR
  (polrelid='storage.objects'::regclass AND polname IN ('legacy_messages_retired_v1','legacy_media_insert_retired_v1','legacy_media_update_retired_v1','legacy_media_delete_retired_v1')) OR
  (polrelid='storage.buckets'::regclass AND polname='legacy_messages_bucket_retired_v1')) <> 8
 OR NOT EXISTS(SELECT 1 FROM storage.buckets WHERE id='messages' AND public=false) THEN
  RAISE EXCEPTION 'legacy_retirement_not_installed'; END IF;
 FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
  FOR r IN SELECT unnest(ARRAY['public.messages','public.conversations','public.conversation_participants']) name LOOP
   IF has_table_privilege(role_name,r.name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    OR has_any_column_privilege(role_name,r.name,'SELECT,INSERT,UPDATE,REFERENCES') THEN
    RAISE EXCEPTION 'legacy_retirement_direct_privilege_remains: %.%',role_name,r.name; END IF;
  END LOOP;
  IF has_function_privilege(role_name,'public.archive_conversation_if_all_deleted(bigint)','EXECUTE')
   OR has_function_privilege(role_name,'public.restore_conversation_for_participants(bigint)','EXECUTE') THEN
   RAISE EXCEPTION 'legacy_retirement_legacy_rpc_exposed'; END IF;
 END LOOP;
END $installed$;
CREATE TEMP TABLE retirement_after ON COMMIT DROP AS SELECT f.*,current_setting('selqiro_retirement.run_nonce') run_nonce FROM (-- Embedded catalog query contains metadata-only SQL. Exact raw catalog is bound before write.
-- Authority normalizes only the explicitly allowed changes and remains stable.
WITH raw AS (-- Catalog and bucket configuration only. No account/application/content rows.
-- All non-system function bodies are hashed, never returned as source text.
WITH namespaces AS (
 SELECT oid,nspname,nspowner,nspacl FROM pg_namespace
 WHERE nspname NOT IN ('pg_catalog','information_schema') AND nspname NOT LIKE 'pg_%'
), relations AS (
 SELECT c.*,n.nspname FROM pg_class c JOIN namespaces n ON n.oid=c.relnamespace
 WHERE c.relkind IN ('r','p','v','m','S','f')
)
SELECT jsonb_build_object(
 'format','selqiro-legacy-v1-retirement-inventory-v1',
 'server_version_num',current_setting('server_version_num'),
 'database',(SELECT jsonb_build_object('name',datname,'owner',pg_get_userbyid(datdba),'acl',coalesce(datacl,acldefault('d',datdba))::text) FROM pg_database WHERE datname=current_database()),
 'roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'super',rolsuper,'bypass_rls',rolbypassrls,'login',rolcanlogin,'inherit',rolinherit,'create_role',rolcreaterole,'create_db',rolcreatedb,'replication',rolreplication,'config_sha256',encode(sha256(convert_to(coalesce(rolconfig::text,''),'UTF8')),'hex')) ORDER BY rolname) FROM pg_roles),
 'membership',(SELECT coalesce(jsonb_agg(jsonb_build_object('role',pg_get_userbyid(roleid),'member',pg_get_userbyid(member),'grantor',pg_get_userbyid(grantor),'admin',admin_option,'inherit',inherit_option,'set',set_option) ORDER BY roleid,member),'[]'::jsonb) FROM pg_auth_members),
 'role_settings',(SELECT coalesce(jsonb_agg(jsonb_build_object('database',setdatabase::text,'role',setrole::text,'config_sha256',encode(sha256(convert_to(setconfig::text,'UTF8')),'hex')) ORDER BY setdatabase,setrole),'[]'::jsonb) FROM pg_db_role_setting),
 'storage_policy_authority',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'context',context,'type',vartype,'value_sha256',encode(sha256(convert_to(setting,'UTF8')),'hex')) ORDER BY name),'[]'::jsonb) FROM pg_settings WHERE name='supautils.policy_grants'),
 'namespaces',(SELECT jsonb_agg(jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),'acl',coalesce(nspacl,acldefault('n',nspowner))::text) ORDER BY nspname) FROM namespaces),
 'default_acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),'namespace',n.nspname,'type',d.defaclobjtype,'acl',d.defaclacl::text) ORDER BY d.defaclrole,d.defaclnamespace,d.defaclobjtype),'[]'::jsonb) FROM pg_default_acl d LEFT JOIN pg_namespace n ON n.oid=d.defaclnamespace),
 'buckets',(SELECT jsonb_agg(jsonb_build_object('id',id,'public',public,'file_size_limit',file_size_limit,'allowed_mime_types',allowed_mime_types,'metadata_sha256',encode(sha256(convert_to(to_jsonb(b)::text,'UTF8')),'hex')) ORDER BY id) FROM storage.buckets b),
 'relations',(SELECT jsonb_agg(jsonb_build_object(
  'name',c.nspname||'.'||c.relname,'owner',pg_get_userbyid(c.relowner),'kind',c.relkind,'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,'options',c.reloptions,
  'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(coalesce(c.relacl,acldefault(CASE WHEN c.relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,c.relowner))) a),
  'columns',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',at.attname,'number',at.attnum,'type',format_type(at.atttypid,at.atttypmod),'not_null',at.attnotnull,'identity',at.attidentity,'generated',at.attgenerated,
   'default',pg_get_expr(ad.adbin,ad.adrelid),
   'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(nullif(at.attacl,ARRAY[]::aclitem[])) a)) ORDER BY at.attnum),'[]'::jsonb)
   FROM pg_attribute at LEFT JOIN pg_attrdef ad ON ad.adrelid=at.attrelid AND ad.adnum=at.attnum WHERE at.attrelid=c.oid AND at.attnum>0 AND NOT at.attisdropped),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,'roles',ARRAY(SELECT CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END FROM unnest(p.polroles) x ORDER BY 1),'using',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY p.polname),'[]'::jsonb) FROM pg_policy p WHERE p.polrelid=c.oid),
  'constraints',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated) ORDER BY conname),'[]'::jsonb) FROM pg_constraint WHERE conrelid=c.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled,'definition',pg_get_triggerdef(oid)) ORDER BY tgname),'[]'::jsonb) FROM pg_trigger WHERE tgrelid=c.oid AND NOT tgisinternal),
  'rules',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',rulename,'definition',pg_get_ruledef(oid)) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=c.oid)
 ) ORDER BY c.nspname,c.relname) FROM relations c),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object(
  'signature',n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')','owner',pg_get_userbyid(p.proowner),'definer',p.prosecdef,'config_sha256',encode(sha256(convert_to(coalesce(p.proconfig::text,''),'UTF8')),'hex'),
  'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
  'acl',(SELECT coalesce(jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.privilege_type),'[]'::jsonb) FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
  'anon_execute',has_function_privilege('anon',p.oid,'EXECUTE'),'authenticated_execute',has_function_privilege('authenticated',p.oid,'EXECUTE'),
  'service_execute',has_function_privilege('service_role',p.oid,'EXECUTE'),'writer_execute',has_function_privilege('selqiro_listing_contact_writer_v1',p.oid,'EXECUTE')
 ) ORDER BY n.nspname,p.proname,oidvectortypes(p.proargtypes)),'[]'::jsonb) FROM pg_proc p JOIN namespaces n ON n.oid=p.pronamespace WHERE p.prokind IN ('f','p'))
) AS result), normalized AS (
 SELECT result, result || jsonb_build_object(
  'relations',(SELECT jsonb_agg(v || jsonb_build_object(
   'acl',CASE WHEN v->>'name' IN ('public.messages','public.conversations','public.conversation_participants') THEN
    (SELECT coalesce(jsonb_agg(a ORDER BY ord),'[]'::jsonb) FROM jsonb_array_elements(v->'acl') WITH ORDINALITY t(a,ord) WHERE a->>'grantee' NOT IN ('PUBLIC','anon','authenticated')) ELSE v->'acl' END,
   'columns',CASE WHEN v->>'name' IN ('public.messages','public.conversations','public.conversation_participants') THEN
    (SELECT jsonb_agg(c || jsonb_build_object('acl',(SELECT coalesce(jsonb_agg(a ORDER BY ord),'[]'::jsonb) FROM jsonb_array_elements(c->'acl') WITH ORDINALITY t(a,ord) WHERE a->>'grantee' NOT IN ('PUBLIC','anon','authenticated'))) ORDER BY (c->>'number')::integer) FROM jsonb_array_elements(v->'columns') c) ELSE v->'columns' END,
   'policies',(SELECT coalesce(jsonb_agg(p ORDER BY p->>'name'),'[]'::jsonb) FROM jsonb_array_elements(v->'policies') p WHERE NOT (
    (v->>'name' IN ('public.messages','public.conversations','public.conversation_participants') AND p->>'name'='legacy_browser_retired_v1') OR
    (v->>'name'='storage.objects' AND p->>'name' IN ('legacy_messages_retired_v1','legacy_media_insert_retired_v1','legacy_media_update_retired_v1','legacy_media_delete_retired_v1')) OR
    (v->>'name'='storage.buckets' AND p->>'name'='legacy_messages_bucket_retired_v1')
   ))) ORDER BY v->>'name') FROM jsonb_array_elements(result->'relations') v),
  'functions',(SELECT jsonb_agg(CASE WHEN replace(v->>'signature',' ','') IN ('public.archive_conversation_if_all_deleted(bigint)','public.restore_conversation_for_participants(bigint)') THEN
   (v-ARRAY['anon_execute','authenticated_execute','service_execute','writer_execute']) || jsonb_build_object('acl',(SELECT coalesce(jsonb_agg(a ORDER BY ord),'[]'::jsonb) FROM jsonb_array_elements(v->'acl') WITH ORDINALITY t(a,ord) WHERE a->>'grantee' NOT IN ('PUBLIC','anon','authenticated')))
   ELSE v END ORDER BY v->>'signature') FROM jsonb_array_elements(result->'functions') v)
 ) authority FROM raw
)
SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') target_fingerprint,
 encode(sha256(convert_to(authority::text,'UTF8')),'hex') authority_fingerprint FROM normalized) f;
DO $preserved$ BEGIN
 IF (SELECT authority_fingerprint FROM retirement_after) IS DISTINCT FROM
    (SELECT authority_fingerprint FROM retirement_before) THEN
  RAISE EXCEPTION 'legacy_retirement_unrelated_metadata_changed'; END IF;
END $preserved$;
DO $receipt$ DECLARE value jsonb; BEGIN SELECT result INTO value FROM (SELECT jsonb_build_object(
 'format','selqiro-legacy-v1-retirement-v1','stage','apply',
 'state','after','recognized',true,
 'read_only',true,'context_verified',true,'authority_verified',true,
 'base_fingerprint','ca61a5e1d773f0a906a4f247546fdf4454d06e506a33131e490bc90e6973e219','target_fingerprint',f.target_fingerprint,
 'authority_fingerprint',f.authority_fingerprint,
 'account_rows_read',false,'account_rows_exported',false,
 'apply_committed',true,'run_nonce',f.run_nonce
) AS result FROM (SELECT target_fingerprint,authority_fingerprint,run_nonce FROM pg_temp.retirement_after) f) r; PERFORM set_config('selqiro_retirement.committed_receipt',value::text,false); END $receipt$;
-- No success receipt is emitted before COMMIT. A lost response requires independent readback.
COMMIT;
SELECT current_setting('selqiro_retirement.committed_receipt')::jsonb AS result;

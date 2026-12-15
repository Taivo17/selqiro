-- Diagnostic only: a fresh read-only transaction, no application/storage writes.
-- It observes the retained summary's inner aggregate, not its actor lock or API.
BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
SET LOCAL search_path=pg_catalog;
DO $initialize$
DECLARE nonce text:='__RUN_NONCE__';
BEGIN
 IF nonce !~ '^[0-9a-f]{32}$' THEN RAISE EXCEPTION 'PHOTO_DIAGNOSTIC_NONCE_INVALID'; END IF;
 PERFORM set_config('selqiro.photo_diagnostic_internal','[]',true);
 PERFORM set_config('selqiro.photo_diagnostic_result',jsonb_build_object(
  'format','selqiro-photo-maintenance-diagnostic-v1','run_nonce',nonce,
  'target',jsonb_build_object('project_matches',false,'release_matches',false,'instance_matches',false),
  'transaction',jsonb_build_object('read_only',current_setting('transaction_read_only')='on',
   'isolation',current_setting('transaction_isolation'),'observer_is_postgres',current_user='postgres'),
  'settings',jsonb_build_object('metadata_status','error','metadata_sqlstate',NULL,
   'postgres_version_num',current_setting('server_version_num')::integer,
   'session',(SELECT jsonb_object_agg(name,CASE WHEN value ~ '^([0-9]{1,10}(ms|s|min|h|d)?|on|off)$'
       THEN value ELSE 'unrecognized' END) FROM (VALUES
      ('statement_timeout',current_setting('statement_timeout')),('lock_timeout',current_setting('lock_timeout')),
      ('join_collapse_limit',current_setting('join_collapse_limit')),('from_collapse_limit',current_setting('from_collapse_limit')),
      ('jit',current_setting('jit'))) v(name,value)),
   'role_overrides','[]'::jsonb,'hosted',jsonb_build_object('enabled',NULL,'release_ready',NULL,
    'storage_authority_matches',NULL,'bucket_contract_matches',NULL)),
  'catalog',jsonb_build_object('functions','[]'::jsonb,'views','[]'::jsonb),
  'scope',jsonb_build_object('allowed_actor_count',0,'selected_profile_count',0,'limit_exceeded',false,
   'definitions_match',false,'authorization_tested',false,'gateway_tested',false,'storage_actions_performed',false),
  'observations','[]'::jsonb)::text,true);
END $initialize$;
SET LOCAL statement_timeout='5s';
SET LOCAL lock_timeout='1s';
SET LOCAL idle_in_transaction_session_timeout='45s';
DO $metadata$
DECLARE result jsonb:=current_setting('selqiro.photo_diagnostic_result')::jsonb;
 functions jsonb; views jsonb; config jsonb; selected jsonb:='[]'; settings jsonb;
 count_actors integer:=0; definitions_match boolean:=false; error_code text;
 role_names text[]:=ARRAY['PUBLIC','postgres','anon','authenticated','service_role','authenticator',
  'selqiro_listing_final_writer_v1','selqiro_listing_contact_writer_v1','selqiro_listing_price_writer_v1'];
BEGIN
 BEGIN
  IF current_user<>'postgres' OR current_setting('transaction_read_only')<>'on'
    OR current_setting('transaction_isolation')<>'read committed' THEN
   RAISE EXCEPTION 'PHOTO_DIAGNOSTIC_OBSERVER_REQUIRED' USING ERRCODE='42501'; END IF;
  WITH expected(signature,body,language,definer,volatility,configuration) AS (VALUES ('public.get_my_listing_cleanup_summary_v1(uuid,uuid)','b988ffe959458ebe85dfa77221c13c5ed6c369e325c9e72814c288df413ff71a','plpgsql',true,'v','["search_path=pg_catalog, public, auth, pg_temp", "lock_timeout=2s"]'::jsonb),('listing_publication_private.require_actor(uuid,uuid)','9a86e4ca817793a77420dfc2e74d9e2df18298436638a7bf241428fca2c9a3f0','plpgsql',false,'v','["search_path=pg_catalog, public, auth, pg_temp"]'::jsonb),('public.lock_listing_creation_actor_v1(uuid)','45c3cd15d8181606e839e83978b114bced5dd5480781a956ed40d96cd62802d8','plpgsql',false,'v','["search_path=pg_catalog, public, auth, pg_temp"]'::jsonb),('listing_publication_private.assert_hosted_preview_actor(uuid)','307f98bf3584f0394697bbb1a4d60c54454c69b193f5c2bba0cf68701d7babc2','plpgsql',true,'v','["search_path=pg_catalog, pg_temp", "lock_timeout=2s"]'::jsonb),('listing_publication_private.hosted_storage_contract_ready()','2e41806725b8c4f9af82e4541d8fc4a17faae54aa36dc5d63be1c40c753f841f','sql',true,'s','["search_path=pg_catalog, pg_temp"]'::jsonb),('public.get_selqiro_hosted_preview_readiness_v1(text,text,uuid,uuid)','39cd23cb54420adec4df25852a7f78ed4bc8914602fa4e83656e401cb7d1c4be','plpgsql',true,'s','["search_path=pg_catalog, pg_temp"]'::jsonb),('listing_publication_private.multipart_object_fully_deleted(uuid)','1baa454f4ae7fab15390498173b9aeb7ca7474d88852b2a2a8d498b0861eee9d','sql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),('listing_publication_private.hosted_terminal_web_deleted_v1(uuid)','f8a3745da338f161672e01279bcbf68ec5ff30628244de2d6a7d34cb38ba3818','sql',true,'s','["search_path=pg_catalog, pg_temp"]'::jsonb),('listing_publication_private.terminal_upload_lineage_v1(uuid)','d24c072f4d985a83e6f6dd8cf7aa2ec502420c81677b8fe15037ef88689546f0','sql',true,'s','["search_path=pg_catalog, pg_temp"]'::jsonb),('listing_publication_private.terminal_upload_absent_v1(uuid)','f9c2e59bbe6566169f4f4967eb9d4ca87a119361efa830db42042c2105c9232f','sql',true,'s','["search_path=pg_catalog, pg_temp"]'::jsonb),('listing_publication_private.hosted_completed_source_deleted_v1(uuid)','fe3615797208d37fe30522c62fef4e7ac29ffc89ff4fedb52d33908c94e59791','sql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),('listing_publication_private.hosted_retired_web_deleted_v1(uuid)','a66d809f5f840520b12140225f31a9313ff71c501f6731c9e44ae4a7479bb5a9','sql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),('listing_publication_private.managed_image_root_v1(uuid)','b298c2f1969266f7378a1f87da9ef22553826b4a57e6f2b8d790f8d7ff2f7cfb','sql',false,'s','["search_path=pg_catalog, pg_temp"]'::jsonb),('listing_publication_private.managed_image_origins_v1(uuid)','da52bce397d85abf784763784bd458e63189eeb10e68d4e5dfd33579e6b3d043','sql',false,'s','["search_path=pg_catalog, pg_temp"]'::jsonb),('horse_publication_private.retired_web_deleted(uuid)','909b805840eb8e0b4f96ceed334a954cc3368c2befd8487d95e966be87362042','sql',true,'s','["search_path=pg_catalog, pg_temp"]'::jsonb),('service_publication_private.retired_web_deleted(uuid)','8499bf5c028efdd7071a1622ce7e991ed3da6eaacd051f8637ba6a8b3c7c3735','sql',true,'s','["search_path=pg_catalog, pg_temp"]'::jsonb)),
  observed AS (SELECT e.*,p.oid,p.proowner,p.prosrc,p.proconfig,p.prosecdef,p.provolatile,p.prokind,
   p.proisstrict,p.proleakproof,p.prosupport,p.probin,l.lanname,p.proacl
   FROM expected e LEFT JOIN pg_proc p ON p.oid=to_regprocedure(e.signature)
   LEFT JOIN pg_language l ON l.oid=p.prolang)
  SELECT jsonb_agg(jsonb_build_object('signature',o.signature,'exists',o.oid IS NOT NULL,
   'owner',CASE WHEN o.oid IS NULL THEN NULL WHEN pg_get_userbyid(o.proowner)=ANY(role_names)
     THEN pg_get_userbyid(o.proowner) ELSE 'other' END,
   'language',CASE WHEN o.oid IS NULL THEN NULL WHEN o.lanname IN('sql','plpgsql') THEN o.lanname ELSE 'other' END,
   'security_definer',o.prosecdef,'volatility',o.provolatile,
   'body_sha256',CASE WHEN o.oid IS NULL THEN NULL ELSE encode(sha256(convert_to(o.prosrc,'UTF8')),'hex') END,
   'configuration_sha256',CASE WHEN o.oid IS NULL THEN NULL ELSE encode(sha256(convert_to(coalesce(to_jsonb(o.proconfig),'[]'::jsonb)::text,'UTF8')),'hex') END,
   'configuration_matches',coalesce(coalesce(to_jsonb(o.proconfig),'[]'::jsonb)=o.configuration AND o.oid IS NOT NULL,false),
   'definition_matches',coalesce(o.oid IS NOT NULL AND pg_get_userbyid(o.proowner)='postgres'
     AND encode(sha256(convert_to(o.prosrc,'UTF8')),'hex')=o.body AND o.lanname=o.language
     AND o.prosecdef=o.definer AND o.provolatile::text=o.volatility AND o.prokind='f'
     AND NOT o.proisstrict AND NOT o.proleakproof AND o.prosupport=0 AND o.probin IS NULL
     AND coalesce(to_jsonb(o.proconfig),'[]'::jsonb)=o.configuration,false),
   'acl',coalesce((SELECT jsonb_agg(jsonb_build_object(
     'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' WHEN pg_get_userbyid(a.grantee)=ANY(role_names) THEN pg_get_userbyid(a.grantee) ELSE 'other' END,
     'grantor',CASE WHEN pg_get_userbyid(a.grantor)=ANY(role_names) THEN pg_get_userbyid(a.grantor) ELSE 'other' END,
     'grantable',a.is_grantable) ORDER BY a.grantee,a.grantor,a.is_grantable)
     FROM aclexplode(coalesce(o.proacl,acldefault('f',o.proowner))) a),'[]'::jsonb),
   'effective_execute',(SELECT jsonb_object_agg(r.name,CASE WHEN pr.oid IS NULL OR o.oid IS NULL THEN NULL
      ELSE has_function_privilege(pr.oid,o.oid,'EXECUTE') END)
     FROM unnest(ARRAY['anon','authenticated','service_role','selqiro_listing_final_writer_v1']) r(name)
     LEFT JOIN pg_roles pr ON pr.rolname=r.name)) ORDER BY o.signature)
  INTO functions FROM observed o;
  IF EXISTS(SELECT 1 FROM jsonb_array_elements(functions) f WHERE jsonb_array_length(f->'acl')>64) THEN
   RAISE EXCEPTION 'PHOTO_DIAGNOSTIC_CATALOG_BOUND' USING ERRCODE='54000'; END IF;
  result:=jsonb_set(result,'{catalog,functions}',functions);
  WITH expected(name,body) AS (VALUES ('listing_publication_private.hosted_s3_multipart_uploads','95b585ba46caa63216086d267f9b9b47181b805b250689d547f6eef924e80a85'),('listing_publication_private.hosted_s3_multipart_uploads_parts','cfb3ca1f0e72f89f7f62699b724f2e1ded05ed4c1d8474e6a426567b17ed8226'),('listing_publication_private.hosted_storage_objects','2901a151da6f9c9079b151442c7cfe8f1afa966a64ca6c333c52f65329c2ba1d'))
  SELECT jsonb_agg(jsonb_build_object('name',e.name,'exists',c.oid IS NOT NULL,
   'owner_is_postgres',coalesce(pg_get_userbyid(c.relowner)='postgres',false),
   'definition_sha256',CASE WHEN c.relkind='v' THEN encode(sha256(convert_to(pg_get_viewdef(c.oid),'UTF8')),'hex') ELSE NULL END,
   'definition_matches',coalesce(c.relkind='v' AND pg_get_userbyid(c.relowner)='postgres'
    AND c.reloptions=ARRAY['security_barrier=true']::text[]
    AND encode(sha256(convert_to(pg_get_viewdef(c.oid),'UTF8')),'hex')=e.body,false)) ORDER BY e.name)
  INTO views FROM expected e LEFT JOIN pg_class c ON c.oid=to_regclass(e.name);
  result:=jsonb_set(result,'{catalog,views}',views);
  definitions_match:=NOT EXISTS(SELECT 1 FROM jsonb_array_elements(functions||views) f WHERE f->>'definition_matches'<>'true');
  result:=jsonb_set(result,'{scope,definitions_match}',to_jsonb(definitions_match));
  SELECT jsonb_build_object('project_matches',s.project_ref='vyjletlmwoiwxsnsunlm',
   'release_matches',s.release_id='listing-publication-hosted-preview-v1',
   'instance_matches',s.instance_id='2d088814-0900-448a-a9d1-7b05470cb1d2'::uuid,
   'enabled',s.enabled,'release_ready',s.release_ready,
   'storage_authority_matches',s.storage_authority_version IS NOT DISTINCT FROM 'source-part-rfc3986-v1')
   INTO config FROM listing_publication_private.hosted_preview_settings s WHERE singleton;
  IF config IS NULL THEN RAISE EXCEPTION 'PHOTO_DIAGNOSTIC_TARGET_UNAVAILABLE' USING ERRCODE='55000'; END IF;
  result:=jsonb_set(result,'{target}',config-ARRAY['enabled','release_ready','storage_authority_matches']);
  result:=jsonb_set(result,'{settings,hosted}',jsonb_build_object('enabled',(config->>'enabled')::boolean,
   'release_ready',(config->>'release_ready')::boolean,'storage_authority_matches',(config->>'storage_authority_matches')::boolean,
   'bucket_contract_matches',EXISTS(SELECT 1 FROM storage.buckets b WHERE b.id='listing-publication-private'
    AND b.public IS FALSE AND b.file_size_limit=26214400 AND cardinality(b.allowed_mime_types)=2
    AND b.allowed_mime_types @> ARRAY['application/octet-stream','image/webp']::text[]
    AND b.allowed_mime_types <@ ARRAY['application/octet-stream','image/webp']::text[])));
  SELECT coalesce(jsonb_agg(jsonb_build_object('role',r.rolname,
    'database_scope',CASE WHEN s.setdatabase=0 THEN 'all' ELSE 'current' END,
    'name',o.option_name,'value',CASE WHEN o.option_value ~ '^([0-9]{1,10}(ms|s|min|h|d)?|on|off)$'
      THEN o.option_value ELSE 'unrecognized' END) ORDER BY r.rolname,s.setdatabase,o.option_name),'[]'::jsonb)
  INTO settings FROM pg_db_role_setting s JOIN pg_roles r ON r.oid=s.setrole
  CROSS JOIN LATERAL pg_options_to_table(s.setconfig) o
  WHERE r.rolname IN('postgres','authenticator','authenticated','service_role')
   AND (s.setdatabase=0 OR s.setdatabase=(SELECT oid FROM pg_database WHERE datname=current_database()))
   AND o.option_name IN('statement_timeout','lock_timeout','join_collapse_limit','from_collapse_limit','jit');
  IF jsonb_array_length(settings)>64 THEN RAISE EXCEPTION 'PHOTO_DIAGNOSTIC_SETTINGS_BOUND' USING ERRCODE='54000'; END IF;
  result:=jsonb_set(result,'{settings,role_overrides}',settings);
  -- The fourth sentinel establishes over-limit without scanning or reporting all accounts.
  SELECT count(*) INTO count_actors FROM (SELECT 1 FROM listing_publication_private.hosted_preview_actors LIMIT 4) bounded;
  result:=jsonb_set(result,'{scope,allowed_actor_count}',to_jsonb(count_actors));
  result:=jsonb_set(result,'{scope,limit_exceeded}',to_jsonb(count_actors>3));
  IF count_actors BETWEEN 1 AND 3 AND definitions_match
   AND NOT EXISTS(SELECT 1 FROM jsonb_each_text(result->'target') WHERE value<>'true')
   AND NOT EXISTS(SELECT 1 FROM jsonb_each_text(result#>'{settings,hosted}') WHERE value IS DISTINCT FROM 'true') THEN
   SELECT coalesce(jsonb_agg(jsonb_build_object('actor',a.actor_user_id,'identity',p.active_identity_id)
     ORDER BY a.actor_user_id),'[]'::jsonb)
   INTO selected FROM (SELECT actor_user_id FROM listing_publication_private.hosted_preview_actors ORDER BY actor_user_id LIMIT 3) a
   JOIN public.profiles p ON p.id=a.actor_user_id
   JOIN public.identities i ON i.id=p.active_identity_id AND i.status='active';
  END IF;
  result:=jsonb_set(result,'{scope,selected_profile_count}',to_jsonb(jsonb_array_length(selected)));
  result:=jsonb_set(result,'{settings,metadata_status}','"ok"');
 EXCEPTION WHEN query_canceled THEN
  error_code:=SQLSTATE;
  result:=jsonb_set(result,'{settings,metadata_status}','"query_canceled"');
  result:=jsonb_set(result,'{settings,metadata_sqlstate}',to_jsonb(error_code));
  selected:='[]';
 WHEN OTHERS THEN
  error_code:=SQLSTATE;
  result:=jsonb_set(result,'{settings,metadata_status}','"error"');
  result:=jsonb_set(result,'{settings,metadata_sqlstate}',to_jsonb(error_code));
  selected:='[]';
 END;
 -- Internal identifiers are transaction-local, never returned or written to a table.
 PERFORM set_config('selqiro.photo_diagnostic_internal',selected::text,true);
 PERFORM set_config('selqiro.photo_diagnostic_result',result::text,true);
END $metadata$;
SET LOCAL statement_timeout='7s';
DO $observe$
DECLARE result jsonb:=current_setting('selqiro.photo_diagnostic_result')::jsonb;
 selected jsonb:=current_setting('selqiro.photo_diagnostic_internal')::jsonb;
 actor uuid; identity_id uuid; summary jsonb:=NULL; status text:='not_selected';
 error_code text:=NULL; started timestamptz:=clock_timestamp(); elapsed integer:=0;
BEGIN
 IF result#>>'{settings,metadata_status}'<>'ok' OR result#>>'{scope,definitions_match}'<>'true'
    OR (result#>>'{scope,limit_exceeded}')::boolean
    OR EXISTS(SELECT 1 FROM jsonb_each_text(result->'target') WHERE value<>'true')
    OR EXISTS(SELECT 1 FROM jsonb_each_text(result#>'{settings,hosted}') WHERE value IS DISTINCT FROM 'true') THEN
  status:='skipped';
 ELSIF jsonb_array_length(selected)>=1 THEN
  actor:=(selected->(1-1)->>'actor')::uuid;
  identity_id:=(selected->(1-1)->>'identity')::uuid;
  BEGIN
   IF current_user<>'postgres' OR current_setting('transaction_read_only')<>'on' THEN
    RAISE EXCEPTION 'PHOTO_DIAGNOSTIC_READ_ONLY_REQUIRED' USING ERRCODE='25006'; END IF;
   -- Refuse a scope changed since the metadata statement. No actor impersonation,
   -- active-identity setting, row locks, worker call, Storage API or object writes.
   IF NOT EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_actors a
      JOIN public.profiles p ON p.id=a.actor_user_id JOIN public.identities i ON i.id=p.active_identity_id
      WHERE a.actor_user_id=actor AND p.active_identity_id=identity_id AND i.status='active') THEN
    RAISE EXCEPTION 'PHOTO_DIAGNOSTIC_SCOPE_CHANGED' USING ERRCODE='40001'; END IF;
   EXECUTE $summary$SELECT jsonb_build_object('schema_version',1,
  'pending',count(*) FILTER(WHERE c.state IN('pending','retry_wait','in_flight') OR (c.state='deleted' AND NOT listing_publication_private.multipart_object_fully_deleted(o.id))),
  'blocked',count(*) FILTER(WHERE c.state='blocked_write_settlement'),
  'needs_attention',count(*) FILTER(WHERE c.state='needs_attention' OR (m.problem IS NOT NULL AND NOT listing_publication_private.multipart_object_fully_deleted(o.id))),
  'oldest_pending_seconds',coalesce(floor(extract(epoch FROM clock_timestamp()-min(c.enqueued_at) FILTER(WHERE NOT listing_publication_private.multipart_object_fully_deleted(o.id))))::bigint,0),
  'reserved_bytes',coalesce(sum(o.reserved_bytes) FILTER(WHERE NOT listing_publication_private.multipart_object_fully_deleted(o.id)),0))
 FROM listing_publication_private.attempts a JOIN listing_publication_private.objects o ON o.attempt_id=a.id
 LEFT JOIN listing_publication_private.cleanup c ON c.object_id=o.id
 LEFT JOIN listing_publication_private.multipart_sessions m ON m.object_id=o.id
 WHERE a.actor_user_id=$1 AND a.identity_id=$2$summary$ INTO summary USING actor,identity_id;
   status:='ok';
  EXCEPTION WHEN query_canceled THEN
   status:='query_canceled'; error_code:=SQLSTATE; summary:=NULL;
  WHEN OTHERS THEN
   status:='error'; error_code:=SQLSTATE; summary:=NULL;
  END;
  elapsed:=greatest(0,least(60000,floor(extract(epoch FROM clock_timestamp()-started)*1000)))::integer;
 END IF;
 result:=jsonb_set(result,'{observations}',(result->'observations')||jsonb_build_array(jsonb_build_object(
  'slot',1,'status',status,'sqlstate',error_code,'elapsed_ms',elapsed,'summary',summary)));
 PERFORM set_config('selqiro.photo_diagnostic_result',result::text,true);
END $observe$;
SET LOCAL statement_timeout='7s';
DO $observe$
DECLARE result jsonb:=current_setting('selqiro.photo_diagnostic_result')::jsonb;
 selected jsonb:=current_setting('selqiro.photo_diagnostic_internal')::jsonb;
 actor uuid; identity_id uuid; summary jsonb:=NULL; status text:='not_selected';
 error_code text:=NULL; started timestamptz:=clock_timestamp(); elapsed integer:=0;
BEGIN
 IF result#>>'{settings,metadata_status}'<>'ok' OR result#>>'{scope,definitions_match}'<>'true'
    OR (result#>>'{scope,limit_exceeded}')::boolean
    OR EXISTS(SELECT 1 FROM jsonb_each_text(result->'target') WHERE value<>'true')
    OR EXISTS(SELECT 1 FROM jsonb_each_text(result#>'{settings,hosted}') WHERE value IS DISTINCT FROM 'true') THEN
  status:='skipped';
 ELSIF jsonb_array_length(selected)>=2 THEN
  actor:=(selected->(2-1)->>'actor')::uuid;
  identity_id:=(selected->(2-1)->>'identity')::uuid;
  BEGIN
   IF current_user<>'postgres' OR current_setting('transaction_read_only')<>'on' THEN
    RAISE EXCEPTION 'PHOTO_DIAGNOSTIC_READ_ONLY_REQUIRED' USING ERRCODE='25006'; END IF;
   -- Refuse a scope changed since the metadata statement. No actor impersonation,
   -- active-identity setting, row locks, worker call, Storage API or object writes.
   IF NOT EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_actors a
      JOIN public.profiles p ON p.id=a.actor_user_id JOIN public.identities i ON i.id=p.active_identity_id
      WHERE a.actor_user_id=actor AND p.active_identity_id=identity_id AND i.status='active') THEN
    RAISE EXCEPTION 'PHOTO_DIAGNOSTIC_SCOPE_CHANGED' USING ERRCODE='40001'; END IF;
   EXECUTE $summary$SELECT jsonb_build_object('schema_version',1,
  'pending',count(*) FILTER(WHERE c.state IN('pending','retry_wait','in_flight') OR (c.state='deleted' AND NOT listing_publication_private.multipart_object_fully_deleted(o.id))),
  'blocked',count(*) FILTER(WHERE c.state='blocked_write_settlement'),
  'needs_attention',count(*) FILTER(WHERE c.state='needs_attention' OR (m.problem IS NOT NULL AND NOT listing_publication_private.multipart_object_fully_deleted(o.id))),
  'oldest_pending_seconds',coalesce(floor(extract(epoch FROM clock_timestamp()-min(c.enqueued_at) FILTER(WHERE NOT listing_publication_private.multipart_object_fully_deleted(o.id))))::bigint,0),
  'reserved_bytes',coalesce(sum(o.reserved_bytes) FILTER(WHERE NOT listing_publication_private.multipart_object_fully_deleted(o.id)),0))
 FROM listing_publication_private.attempts a JOIN listing_publication_private.objects o ON o.attempt_id=a.id
 LEFT JOIN listing_publication_private.cleanup c ON c.object_id=o.id
 LEFT JOIN listing_publication_private.multipart_sessions m ON m.object_id=o.id
 WHERE a.actor_user_id=$1 AND a.identity_id=$2$summary$ INTO summary USING actor,identity_id;
   status:='ok';
  EXCEPTION WHEN query_canceled THEN
   status:='query_canceled'; error_code:=SQLSTATE; summary:=NULL;
  WHEN OTHERS THEN
   status:='error'; error_code:=SQLSTATE; summary:=NULL;
  END;
  elapsed:=greatest(0,least(60000,floor(extract(epoch FROM clock_timestamp()-started)*1000)))::integer;
 END IF;
 result:=jsonb_set(result,'{observations}',(result->'observations')||jsonb_build_array(jsonb_build_object(
  'slot',2,'status',status,'sqlstate',error_code,'elapsed_ms',elapsed,'summary',summary)));
 PERFORM set_config('selqiro.photo_diagnostic_result',result::text,true);
END $observe$;
SET LOCAL statement_timeout='7s';
DO $observe$
DECLARE result jsonb:=current_setting('selqiro.photo_diagnostic_result')::jsonb;
 selected jsonb:=current_setting('selqiro.photo_diagnostic_internal')::jsonb;
 actor uuid; identity_id uuid; summary jsonb:=NULL; status text:='not_selected';
 error_code text:=NULL; started timestamptz:=clock_timestamp(); elapsed integer:=0;
BEGIN
 IF result#>>'{settings,metadata_status}'<>'ok' OR result#>>'{scope,definitions_match}'<>'true'
    OR (result#>>'{scope,limit_exceeded}')::boolean
    OR EXISTS(SELECT 1 FROM jsonb_each_text(result->'target') WHERE value<>'true')
    OR EXISTS(SELECT 1 FROM jsonb_each_text(result#>'{settings,hosted}') WHERE value IS DISTINCT FROM 'true') THEN
  status:='skipped';
 ELSIF jsonb_array_length(selected)>=3 THEN
  actor:=(selected->(3-1)->>'actor')::uuid;
  identity_id:=(selected->(3-1)->>'identity')::uuid;
  BEGIN
   IF current_user<>'postgres' OR current_setting('transaction_read_only')<>'on' THEN
    RAISE EXCEPTION 'PHOTO_DIAGNOSTIC_READ_ONLY_REQUIRED' USING ERRCODE='25006'; END IF;
   -- Refuse a scope changed since the metadata statement. No actor impersonation,
   -- active-identity setting, row locks, worker call, Storage API or object writes.
   IF NOT EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_actors a
      JOIN public.profiles p ON p.id=a.actor_user_id JOIN public.identities i ON i.id=p.active_identity_id
      WHERE a.actor_user_id=actor AND p.active_identity_id=identity_id AND i.status='active') THEN
    RAISE EXCEPTION 'PHOTO_DIAGNOSTIC_SCOPE_CHANGED' USING ERRCODE='40001'; END IF;
   EXECUTE $summary$SELECT jsonb_build_object('schema_version',1,
  'pending',count(*) FILTER(WHERE c.state IN('pending','retry_wait','in_flight') OR (c.state='deleted' AND NOT listing_publication_private.multipart_object_fully_deleted(o.id))),
  'blocked',count(*) FILTER(WHERE c.state='blocked_write_settlement'),
  'needs_attention',count(*) FILTER(WHERE c.state='needs_attention' OR (m.problem IS NOT NULL AND NOT listing_publication_private.multipart_object_fully_deleted(o.id))),
  'oldest_pending_seconds',coalesce(floor(extract(epoch FROM clock_timestamp()-min(c.enqueued_at) FILTER(WHERE NOT listing_publication_private.multipart_object_fully_deleted(o.id))))::bigint,0),
  'reserved_bytes',coalesce(sum(o.reserved_bytes) FILTER(WHERE NOT listing_publication_private.multipart_object_fully_deleted(o.id)),0))
 FROM listing_publication_private.attempts a JOIN listing_publication_private.objects o ON o.attempt_id=a.id
 LEFT JOIN listing_publication_private.cleanup c ON c.object_id=o.id
 LEFT JOIN listing_publication_private.multipart_sessions m ON m.object_id=o.id
 WHERE a.actor_user_id=$1 AND a.identity_id=$2$summary$ INTO summary USING actor,identity_id;
   status:='ok';
  EXCEPTION WHEN query_canceled THEN
   status:='query_canceled'; error_code:=SQLSTATE; summary:=NULL;
  WHEN OTHERS THEN
   status:='error'; error_code:=SQLSTATE; summary:=NULL;
  END;
  elapsed:=greatest(0,least(60000,floor(extract(epoch FROM clock_timestamp()-started)*1000)))::integer;
 END IF;
 result:=jsonb_set(result,'{observations}',(result->'observations')||jsonb_build_array(jsonb_build_object(
  'slot',3,'status',status,'sqlstate',error_code,'elapsed_ms',elapsed,'summary',summary)));
 PERFORM set_config('selqiro.photo_diagnostic_result',result::text,true);
END $observe$;
SELECT current_setting('selqiro.photo_diagnostic_result')::jsonb AS result;
ROLLBACK;

BEGIN READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='15s';
WITH actual AS (-- Catalog-only installed contract. Used before/after installation and by the
-- synthetic native fixture; never issues a cleanup claim or mutates a ledger.
WITH target_names(signature) AS (VALUES
 ('listing_publication_private.terminal_upload_lineage_v1(uuid)'),
 ('listing_publication_private.terminal_upload_absent_v1(uuid)'),
 ('listing_publication_private.protect_terminal_web_cleanup_receipt_v1()'),
 ('listing_publication_private.hosted_terminal_web_deleted_v1(uuid)'),
 ('listing_publication_private.multipart_object_fully_deleted(uuid)'),
 ('listing_publication_private.lock_account_terminal_actor_v1(uuid,uuid)'),
 ('listing_publication_private.lock_account_terminal_cleanup_context_v1(uuid,uuid)'),
 ('listing_publication_private.account_terminal_cleanup_eligible_v1(uuid,uuid)'),
 ('public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)'),
 ('public.record_listing_account_terminal_cleanup_v1(uuid,uuid,uuid,uuid,text)')
), function_facts AS (
 SELECT n.signature,jsonb_build_object('signature',n.signature,'owner',pg_get_userbyid(p.proowner),
  'language',l.lanname,'prosrc_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
  'security_definer',p.prosecdef,'volatility',p.provolatile,'configuration',p.proconfig,
  'kind',p.prokind,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
  'arguments',p.proargnames,'return_type',p.prorettype::regtype::text,'returns_set',p.proretset,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
    'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY a.grantee::regrole::text,a.privilege_type)
   FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a)) AS facts
 FROM target_names n LEFT JOIN pg_proc p ON p.oid=to_regprocedure(n.signature)
 LEFT JOIN pg_language l ON l.oid=p.prolang
), receipt AS (
 SELECT jsonb_build_object('name','listing_publication_private.terminal_web_cleanup_receipts_v1',
  'owner',pg_get_userbyid(c.relowner),'kind',c.relkind,'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY a.attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
   WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',k.conname,'type',k.contype,'definition',pg_get_constraintdef(k.oid),
    'validated',k.convalidated,'deferrable',k.condeferrable,'deferred',k.condeferred) ORDER BY k.conname)
   FROM pg_constraint k WHERE k.conrelid=c.oid),
  'policies',(SELECT jsonb_agg(jsonb_build_object('name',p.polname,'command',p.polcmd,'permissive',p.polpermissive,
    'roles',(SELECT jsonb_agg(r::regrole::text ORDER BY r::regrole::text) FROM unnest(p.polroles) r),
    'using',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY p.polname)
   FROM pg_policy p WHERE p.polrelid=c.oid),
  'triggers',(SELECT jsonb_agg(jsonb_build_object('name',t.tgname,'enabled',t.tgenabled,'definition',pg_get_triggerdef(t.oid)) ORDER BY t.tgname)
   FROM pg_trigger t WHERE t.tgrelid=c.oid AND NOT t.tgisinternal),
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
    'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY a.grantee::regrole::text,a.privilege_type)
   FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a)) AS facts
 FROM pg_class c WHERE c.oid=to_regclass('listing_publication_private.terminal_web_cleanup_receipts_v1')
), view_names(name) AS (VALUES
 ('listing_publication_private.hosted_storage_objects'),
 ('listing_publication_private.hosted_s3_multipart_uploads'),
 ('listing_publication_private.hosted_s3_multipart_uploads_parts')
), view_facts AS (
 SELECT n.name,jsonb_build_object('name',n.name,'owner',pg_get_userbyid(c.relowner),'kind',c.relkind,
  'options',c.reloptions,'definition_sha256',encode(sha256(convert_to(pg_get_viewdef(c.oid),'UTF8')),'hex')) AS facts
 FROM view_names n LEFT JOIN pg_class c ON c.oid=to_regclass(n.name)
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(facts ORDER BY signature) FROM function_facts),
 'receipt',(SELECT facts FROM receipt),
 'metadata_views',(SELECT jsonb_agg(facts ORDER BY name) FROM view_facts)) AS contract), assessed AS (
 SELECT contract,(WITH e(signature,body,owner,language,definer,volatility,config) AS (VALUES
('public.listing_actor_uid_hosted_v1()','ff7f6ce615280095930c983468c5ce5a6c3982bc4f540e4929bb0baf904ce88d','postgres','sql',true,'s','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.hosted_storage_contract_ready()','2e41806725b8c4f9af82e4541d8fc4a17faae54aa36dc5d63be1c40c753f841f','postgres','sql',true,'s','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.assert_hosted_preview_actor(uuid)','307f98bf3584f0394697bbb1a4d60c54454c69b193f5c2bba0cf68701d7babc2','postgres','plpgsql',true,'v','["search_path=pg_catalog, pg_temp","lock_timeout=2s"]'::jsonb),
('public.current_user_has_identity_access(uuid)','b708d7abdfac00c7341979f4ff6dfae2ab2bfb55d311f27c7cc2935167224027','postgres','sql',true,'s','["search_path=public, auth, pg_temp"]'::jsonb),
('public.lock_listing_creation_actor_v1(uuid)','45c3cd15d8181606e839e83978b114bced5dd5480781a956ed40d96cd62802d8','postgres','plpgsql',false,'v','["search_path=pg_catalog, public, auth, pg_temp"]'::jsonb),
('listing_publication_private.require_actor(uuid,uuid)','9a86e4ca817793a77420dfc2e74d9e2df18298436638a7bf241428fca2c9a3f0','postgres','plpgsql',false,'v','["search_path=pg_catalog, public, auth, pg_temp"]'::jsonb),
('listing_publication_private.require_upload_service()','4ad0dfc376d427fd8f15bf9ecb854eedf6e6fc3623eae96b48d5d4fae7be8e81','postgres','plpgsql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.lock_upload_service_actor(uuid,uuid)','1b18c9905f814da8dd912b3aa3d287e24fc0f6cbdcdd0a76fb503e21f64cce2c','postgres','plpgsql',false,'v','["search_path=pg_catalog, public, auth, pg_temp"]'::jsonb),
('listing_publication_private.lock_account_upload_actor_v1(uuid,uuid)','850448443eaf921951a1dfafc66443badea1258057a68037ac4ae594003ea38f','postgres','plpgsql',true,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.lock_account_upload_identity_v1(uuid,uuid)','1b0952696e4e8cd32e339fa60c00a161a5183d72d83950b66ef3a463d838df1e','postgres','plpgsql',true,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),
('jobs_private.require_available_accounts_v1(uuid,uuid)','95fa4091eade87dd25b39d33f705f52ab38fe618a8bca02227c38f6164b33eb5','postgres','plpgsql',true,'v','["search_path=pg_catalog","lock_timeout=2s"]'::jsonb),
('listing_publication_private.managed_image_root_v1(uuid)','b298c2f1969266f7378a1f87da9ef22553826b4a57e6f2b8d790f8d7ff2f7cfb','postgres','sql',false,'s','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.managed_image_origins_v1(uuid)','da52bce397d85abf784763784bd458e63189eeb10e68d4e5dfd33579e6b3d043','postgres','sql',false,'s','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.legacy_cleanup_state_before_multipart_v2(uuid)','fa8d14e981e08676e8b469c68dffa1440280a113884d2cd2f5fea5aaab9a0f9b','postgres','sql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.object_cleanup_state(uuid)','a174df4495613b3745795b889b1173b504651c8c6d3ca1903bf03a1ab3712b9d','postgres','sql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.protect_cleanup()','956ba061c93b40777606ecf91f1f17ca5684428ffc7f8b02f8f6402ab4aa8276','postgres','plpgsql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.protect_slot()','af6f79db1bdca7d8347ae4132fcff06b0954606e44238828e9edf683c2646333','postgres','plpgsql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.protect_object()','eb7ab6d477369b13d9c1561852fda698112301277dd30039e144b7685b297701','postgres','plpgsql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.protect_web_image()','db65e3f490bac3ab8baf31d4d8996d9311899145db7d7fcad8c9b37da89cf13b','postgres','plpgsql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.protect_publication()','18870001360c4cd5d2bf9593b1200d2dadc6bb0d2c8553cdc271778182da3e3d','postgres','plpgsql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.protect_attempt()','afa22939a483484282bf5a780da25f14b207d02e0fb57fce3d53d621645ceb93','postgres','plpgsql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.protect_multipart_session()','a9beb7e226bfd1286ada24a58d65a8bdee2169552b64cb566c01b5d1c439686e','postgres','plpgsql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.protect_managed_image_addition_v1()','e0c5f02c760c5f18fe786bc275b035ee7c924f5098bdc87996b4717b72b4d2f0','postgres','plpgsql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),
('public.record_listing_cleanup_v1(uuid,uuid,text)','3ce56d88e557cc86a02ab3d48b89dadc7958a7a501c05f2f45b1126988bd7b2d','selqiro_listing_final_writer_v1','plpgsql',true,'v','["search_path=pg_catalog, public, pg_temp","lock_timeout=2s"]'::jsonb),
('listing_publication_private.hosted_completed_source_deleted_v1(uuid)','fe3615797208d37fe30522c62fef4e7ac29ffc89ff4fedb52d33908c94e59791','postgres','sql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),
('service_publication_private.retired_web_deleted(uuid)','8499bf5c028efdd7071a1622ce7e991ed3da6eaacd051f8637ba6a8b3c7c3735','postgres','sql',true,'s','["search_path=pg_catalog, pg_temp"]'::jsonb),
('horse_publication_private.retired_web_deleted(uuid)','909b805840eb8e0b4f96ceed334a954cc3368c2befd8487d95e966be87362042','postgres','sql',true,'s','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.hosted_retired_web_deleted_v1(uuid)','a66d809f5f840520b12140225f31a9313ff71c501f6731c9e44ae4a7479bb5a9','postgres','sql',false,'v','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.upload_object_is_published_web_v1(uuid)','d6e9dddf8012357d9c111efa23c89e80785c7550c40c6b3c94dd92ffc35b011a','postgres','sql',true,'s','["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.pending_upload_reserved_bytes_v1(uuid)','f1e4717f54a283f42bd42355385dc181dd988d4d536e4363644e77a492366102','postgres','sql',true,'s','["search_path=pg_catalog, pg_temp"]'::jsonb))
SELECT coalesce(bool_and(coalesce(p.oid IS NOT NULL AND p.prokind='f' AND NOT p.proisstrict AND NOT p.proleakproof
 AND p.proparallel='u' AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')=e.body
 AND pg_get_userbyid(p.proowner)=e.owner AND l.lanname=e.language AND p.prosecdef=e.definer
 AND p.provolatile::text=e.volatility AND to_jsonb(p.proconfig)=e.config,false)),false)
FROM e LEFT JOIN pg_proc p ON p.oid=to_regprocedure(e.signature) LEFT JOIN pg_language l ON l.oid=p.prolang) AS dependencies_ok,(WITH expected_triggers(relation_name,name,function_name,type) AS (VALUES
('listing_publication_private.attempts','protect_attempt','listing_publication_private.protect_attempt()',27),
('listing_publication_private.slots','protect_slot','listing_publication_private.protect_slot()',27),
('listing_publication_private.objects','protect_object','listing_publication_private.protect_object()',27),
('listing_publication_private.cleanup','protect_cleanup','listing_publication_private.protect_cleanup()',27),
('listing_publication_private.web_images','protect_web_image','listing_publication_private.protect_web_image()',27),
('listing_publication_private.publications','protect_publication','listing_publication_private.protect_publication()',27),
('listing_publication_private.multipart_sessions','protect_multipart_session','listing_publication_private.protect_multipart_session()',31),
('listing_publication_private.managed_image_additions_v1','protect_managed_image_addition_v1','listing_publication_private.protect_managed_image_addition_v1()',31)), expected_tables(name) AS (VALUES ('listing_publication_private.attempts'),('listing_publication_private.slots'),('listing_publication_private.objects'),('listing_publication_private.cleanup'),('listing_publication_private.web_images'),('listing_publication_private.publications'),('listing_publication_private.multipart_attempts'),('listing_publication_private.multipart_sessions'),('listing_publication_private.managed_image_additions_v1'),('listing_publication_private.write_settlements'),('listing_publication_private.source_no_release'),('listing_publication_private.source_recorded_no_release'))
SELECT
 current_user='postgres' AND session_user='postgres'
 AND current_setting('server_version_num')::integer >=170000
 AND EXISTS(SELECT 1 FROM pg_roles WHERE rolname='postgres' AND NOT rolsuper AND rolcreaterole AND rolbypassrls)
 AND EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_final_writer_v1'
  AND NOT rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole
  AND NOT rolinherit AND NOT rolreplication AND NOT rolbypassrls)
 AND pg_has_role('postgres','selqiro_listing_final_writer_v1','USAGE')
 AND pg_has_role('postgres','selqiro_listing_final_writer_v1','SET')
 AND NOT has_schema_privilege('selqiro_listing_final_writer_v1','public','CREATE')
 AND NOT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role','authenticator')
  AND (pg_has_role(r.oid,'postgres','MEMBER') OR pg_has_role(r.oid,'selqiro_listing_final_writer_v1','MEMBER')))
 AND NOT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role')
  AND (has_schema_privilege(r.oid,'listing_publication_private','USAGE')
   OR has_schema_privilege(r.oid,'listing_publication_private','CREATE')
   OR has_function_privilege(r.oid,'public.record_listing_cleanup_v1(uuid,uuid,text)','EXECUTE')
   OR has_function_privilege(r.oid,'jobs_private.require_available_accounts_v1(uuid,uuid)','EXECUTE')))
 AND (SELECT coalesce(bool_and(c.oid IS NOT NULL AND c.relkind='r' AND c.relrowsecurity
  AND pg_get_userbyid(c.relowner)='postgres'),false)
  FROM expected_tables e LEFT JOIN pg_class c ON c.oid=to_regclass(e.name))
 AND (SELECT coalesce(bool_and(t.oid IS NOT NULL AND t.tgenabled='O' AND NOT t.tgisinternal
  AND t.tgfoid=to_regprocedure(e.function_name) AND t.tgqual IS NULL AND t.tgtype=e.type
  AND t.tgattr=''::int2vector AND t.tgnargs=0 AND octet_length(t.tgargs)=0 AND t.tgconstraint=0),false)
  FROM expected_triggers e LEFT JOIN pg_trigger t ON t.tgrelid=to_regclass(e.relation_name) AND t.tgname=e.name)
 AND (SELECT count(*)=1 FROM listing_publication_private.hosted_preview_settings)
 AND EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_settings
  WHERE singleton AND project_ref='vyjletlmwoiwxsnsunlm'
   AND instance_id='2d088814-0900-448a-a9d1-7b05470cb1d2'::uuid
   AND release_id='listing-publication-hosted-preview-v1' AND enabled AND release_ready
   AND storage_authority_version='source-part-rfc3986-v1')
 AND listing_publication_private.hosted_storage_contract_ready()) AS base_authority_ok,
 '{"functions":[{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"EXECUTE"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","privilege":"EXECUTE"}],"arguments":["p_object","p_user"],"configuration":["search_path=pg_catalog, pg_temp"],"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","prosrc_sha256":"31010c5145c770da823821abaef0e09cc886b9a4ce623dffff261a2a084e3094","return_type":"boolean","returns_set":false,"security_definer":true,"signature":"listing_publication_private.account_terminal_cleanup_eligible_v1(uuid,uuid)","strict":false,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"EXECUTE"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","privilege":"EXECUTE"}],"arguments":["p_object"],"configuration":["search_path=pg_catalog, pg_temp"],"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","prosrc_sha256":"f8a3745da338f161672e01279bcbf68ec5ff30628244de2d6a7d34cb38ba3818","return_type":"boolean","returns_set":false,"security_definer":true,"signature":"listing_publication_private.hosted_terminal_web_deleted_v1(uuid)","strict":false,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"EXECUTE"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","privilege":"EXECUTE"}],"arguments":["p_user","p_identity"],"configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s"],"kind":"f","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","prosrc_sha256":"66403aac7e37a82dc88179853d8c0889b846dc78ae150c1dabde4a93d8387af7","return_type":"void","returns_set":false,"security_definer":true,"signature":"listing_publication_private.lock_account_terminal_actor_v1(uuid,uuid)","strict":false,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"EXECUTE"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","privilege":"EXECUTE"}],"arguments":["p_user","p_object"],"configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s"],"kind":"f","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","prosrc_sha256":"aca272616c7057b9a4a71a2b018f77688f1e286d8ffeab9adaab67c3d57f716c","return_type":"void","returns_set":false,"security_definer":true,"signature":"listing_publication_private.lock_account_terminal_cleanup_context_v1(uuid,uuid)","strict":false,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"EXECUTE"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","privilege":"EXECUTE"}],"arguments":["p_id"],"configuration":["search_path=pg_catalog, pg_temp"],"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","prosrc_sha256":"1baa454f4ae7fab15390498173b9aeb7ca7474d88852b2a2a8d498b0861eee9d","return_type":"boolean","returns_set":false,"security_definer":false,"signature":"listing_publication_private.multipart_object_fully_deleted(uuid)","strict":false,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"EXECUTE"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","privilege":"EXECUTE"}],"arguments":null,"configuration":["search_path=pg_catalog, pg_temp"],"kind":"f","language":"plpgsql","leakproof":false,"owner":"postgres","parallel":"u","prosrc_sha256":"358340715e8b9ee62dd81f15132b2b4120c1fe385504206045c04069637b4652","return_type":"trigger","returns_set":false,"security_definer":false,"signature":"listing_publication_private.protect_terminal_web_cleanup_receipt_v1()","strict":false,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"EXECUTE"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","privilege":"EXECUTE"}],"arguments":["p_object"],"configuration":["search_path=pg_catalog, pg_temp"],"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","prosrc_sha256":"f9c2e59bbe6566169f4f4967eb9d4ca87a119361efa830db42042c2105c9232f","return_type":"boolean","returns_set":false,"security_definer":true,"signature":"listing_publication_private.terminal_upload_absent_v1(uuid)","strict":false,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"EXECUTE"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","privilege":"EXECUTE"}],"arguments":["p_object"],"configuration":["search_path=pg_catalog, pg_temp"],"kind":"f","language":"sql","leakproof":false,"owner":"postgres","parallel":"u","prosrc_sha256":"d24c072f4d985a83e6f6dd8cf7aa2ec502420c81677b8fe15037ef88689546f0","return_type":"boolean","returns_set":false,"security_definer":true,"signature":"listing_publication_private.terminal_upload_lineage_v1(uuid)","strict":false,"volatility":"s"},{"acl":[{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"},{"grantable":false,"grantee":"service_role","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"}],"arguments":["p_expected_user_id","p_expected_identity_id"],"configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s"],"kind":"f","language":"plpgsql","leakproof":false,"owner":"selqiro_listing_final_writer_v1","parallel":"u","prosrc_sha256":"89e650bd0af7e08d4bed1b80d83093234129f5218466a852b40466ffb9f168bb","return_type":"jsonb","returns_set":false,"security_definer":true,"signature":"public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)","strict":false,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"},{"grantable":false,"grantee":"service_role","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"}],"arguments":["p_expected_user_id","p_expected_identity_id","p_object_id","p_work_key","p_result"],"configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s"],"kind":"f","language":"plpgsql","leakproof":false,"owner":"selqiro_listing_final_writer_v1","parallel":"u","prosrc_sha256":"6f03c6bc5ca42417486b744fbae717d4d087b4116777dce2b4e74d0250ce5994","return_type":"jsonb","returns_set":false,"security_definer":true,"signature":"public.record_listing_account_terminal_cleanup_v1(uuid,uuid,uuid,uuid,text)","strict":false,"volatility":"v"}],"metadata_views":[{"definition_sha256":"95b585ba46caa63216086d267f9b9b47181b805b250689d547f6eef924e80a85","kind":"v","name":"listing_publication_private.hosted_s3_multipart_uploads","options":["security_barrier=true"],"owner":"postgres"},{"definition_sha256":"cfb3ca1f0e72f89f7f62699b724f2e1ded05ed4c1d8474e6a426567b17ed8226","kind":"v","name":"listing_publication_private.hosted_s3_multipart_uploads_parts","options":["security_barrier=true"],"owner":"postgres"},{"definition_sha256":"2901a151da6f9c9079b151442c7cfe8f1afa966a64ca6c333c52f65329c2ba1d","kind":"v","name":"listing_publication_private.hosted_storage_objects","options":["security_barrier=true"],"owner":"postgres"}],"receipt":{"acl":[{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"DELETE"},{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"INSERT"},{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"MAINTAIN"},{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"REFERENCES"},{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"SELECT"},{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"TRIGGER"},{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"TRUNCATE"},{"grantable":false,"grantee":"postgres","grantor":"postgres","privilege":"UPDATE"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","privilege":"INSERT"},{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"postgres","privilege":"SELECT"}],"columns":[{"default":null,"name":"object_id","not_null":true,"type":"uuid"},{"default":null,"name":"session_id","not_null":true,"type":"uuid"},{"default":null,"name":"work_key","not_null":true,"type":"uuid"},{"default":null,"name":"actor_user_id","not_null":true,"type":"uuid"},{"default":null,"name":"identity_id","not_null":true,"type":"uuid"},{"default":null,"name":"origin_attempt_id","not_null":true,"type":"uuid"},{"default":null,"name":"root_attempt_id","not_null":true,"type":"uuid"},{"default":null,"name":"storage_object_id","not_null":true,"type":"uuid"},{"default":null,"name":"storage_version","not_null":true,"type":"text"},{"default":null,"name":"deleted_at","not_null":true,"type":"timestamp with time zone"},{"default":"clock_timestamp()","name":"recorded_at","not_null":true,"type":"timestamp with time zone"}],"constraints":[{"deferrable":false,"deferred":false,"definition":"CHECK ((recorded_at >= deleted_at))","name":"terminal_web_cleanup_receipts_v1_check","type":"c","validated":true},{"deferrable":false,"deferred":false,"definition":"FOREIGN KEY (object_id) REFERENCES listing_publication_private.objects(id) ON DELETE RESTRICT","name":"terminal_web_cleanup_receipts_v1_object_id_fkey","type":"f","validated":true},{"deferrable":false,"deferred":false,"definition":"FOREIGN KEY (origin_attempt_id) REFERENCES listing_publication_private.attempts(id) ON DELETE RESTRICT","name":"terminal_web_cleanup_receipts_v1_origin_attempt_id_fkey","type":"f","validated":true},{"deferrable":false,"deferred":false,"definition":"PRIMARY KEY (object_id)","name":"terminal_web_cleanup_receipts_v1_pkey","type":"p","validated":true},{"deferrable":false,"deferred":false,"definition":"FOREIGN KEY (root_attempt_id) REFERENCES listing_publication_private.publications(attempt_id) ON DELETE RESTRICT","name":"terminal_web_cleanup_receipts_v1_root_attempt_id_fkey","type":"f","validated":true},{"deferrable":false,"deferred":false,"definition":"FOREIGN KEY (session_id) REFERENCES listing_publication_private.multipart_sessions(id) ON DELETE RESTRICT","name":"terminal_web_cleanup_receipts_v1_session_id_fkey","type":"f","validated":true},{"deferrable":false,"deferred":false,"definition":"UNIQUE (session_id)","name":"terminal_web_cleanup_receipts_v1_session_id_key","type":"u","validated":true},{"deferrable":false,"deferred":false,"definition":"CHECK ((storage_version ~ ''^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$''::text))","name":"terminal_web_cleanup_receipts_v1_storage_version_check","type":"c","validated":true},{"deferrable":false,"deferred":false,"definition":"CHECK ((work_key <> ''00000000-0000-0000-0000-000000000000''::uuid))","name":"terminal_web_cleanup_receipts_v1_work_key_check","type":"c","validated":true}],"force_rls":false,"kind":"r","name":"listing_publication_private.terminal_web_cleanup_receipts_v1","owner":"postgres","policies":[{"check":"true","command":"*","name":"terminal_web_cleanup_receipt_writer_v1","permissive":true,"roles":["selqiro_listing_final_writer_v1"],"using":"true"}],"rls":true,"triggers":[{"definition":"CREATE TRIGGER protect_terminal_web_cleanup_receipt_truncate_v1 BEFORE TRUNCATE ON listing_publication_private.terminal_web_cleanup_receipts_v1 FOR EACH STATEMENT EXECUTE FUNCTION listing_publication_private.protect_terminal_web_cleanup_receipt_v1()","enabled":"O","name":"protect_terminal_web_cleanup_receipt_truncate_v1"},{"definition":"CREATE TRIGGER protect_terminal_web_cleanup_receipt_v1 BEFORE INSERT OR DELETE OR UPDATE ON listing_publication_private.terminal_web_cleanup_receipts_v1 FOR EACH ROW EXECUTE FUNCTION listing_publication_private.protect_terminal_web_cleanup_receipt_v1()","enabled":"O","name":"protect_terminal_web_cleanup_receipt_v1"}]}}'::jsonb AS expected FROM actual
), checked AS (SELECT *,coalesce(dependencies_ok AND contract->'functions'=expected->'functions',false) AS functions_ok,
 coalesce(base_authority_ok AND contract->'receipt'=expected->'receipt' AND contract->'metadata_views'=expected->'metadata_views'
 AND (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname||'.'||p.proname=ANY(ARRAY['listing_publication_private.account_terminal_cleanup_eligible_v1','listing_publication_private.hosted_terminal_web_deleted_v1','listing_publication_private.lock_account_terminal_actor_v1','listing_publication_private.lock_account_terminal_cleanup_context_v1','listing_publication_private.protect_terminal_web_cleanup_receipt_v1','listing_publication_private.terminal_upload_absent_v1','listing_publication_private.terminal_upload_lineage_v1','public.claim_listing_account_terminal_cleanup_v1','public.record_listing_account_terminal_cleanup_v1']::text[]))=9,false) AS authority_ok FROM assessed)
SELECT jsonb_build_object('format','selqiro-terminal-upload-cleanup-install-v1',
 'status',CASE WHEN functions_ok AND authority_ok THEN 'ok' ELSE 'unknown' END,
 'release','terminal-upload-cleanup-20261204','contract_sha256',CASE WHEN functions_ok AND authority_ok THEN '6490c09757d787f593fcf1d2b2be67e69b9d451f60feddbaf2403adb04160a2e' END,
 'observed_at',to_char(clock_timestamp() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
 'installed',functions_ok AND authority_ok,'functions_verified',functions_ok,'authority_verified',authority_ok,
 'cleanup_dispatched',false) AS result FROM checked;
COMMIT;

-- Read-only recovery observation; this never installs or repeats a write.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='2s';
WITH observed AS (WITH names(signature) AS (VALUES ('public.claim_listing_account_source_cleanup_v1(uuid,uuid)'),('public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)')), facts AS (
 SELECT n.signature,jsonb_build_object(
  'signature',n.signature,'owner',pg_get_userbyid(p.proowner),'language',l.lanname,
  'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
  'security_definer',p.prosecdef,'volatility',p.provolatile,'configuration',p.proconfig,
  'kind',p.prokind,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
  'arguments',p.proargnames,'return_type',p.prorettype::regtype::text,
  'returns_set',p.proretset,'cost',p.procost,'rows',p.prorows,
  'default_count',p.pronargdefaults,'argument_modes',p.proargmodes,
  'support_function',p.prosupport::oid::bigint,'binary',p.probin,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
    'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,a.privilege_type)
   FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a)) AS fact
 FROM names n LEFT JOIN pg_proc p ON p.oid=to_regprocedure(n.signature)
 LEFT JOIN pg_language l ON l.oid=p.prolang
)
SELECT jsonb_agg(fact ORDER BY signature) AS contract FROM facts), assessed AS (
 SELECT contract,coalesce((WITH expected(signature,body,owner,language,volatility,definer,config) AS (VALUES
('listing_publication_private.account_source_cleanup_eligible_v1(uuid,uuid)','8bb018eb905796074d5aa58761b071a4394ac451e9cf6b59b6c5ba95bf6ba770','postgres','sql','s',true,'["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.account_terminal_cleanup_eligible_v1(uuid,uuid)','31010c5145c770da823821abaef0e09cc886b9a4ce623dffff261a2a084e3094','postgres','sql','s',true,'["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.assert_hosted_preview_actor(uuid)','307f98bf3584f0394697bbb1a4d60c54454c69b193f5c2bba0cf68701d7babc2','postgres','plpgsql','v',true,'["search_path=pg_catalog, pg_temp","lock_timeout=2s"]'::jsonb),
('listing_publication_private.lock_account_source_cleanup_context_v1(uuid,uuid)','fc54d986b3a10c1ddb32a6eddbdf2630bebd150f9cf6641679f371da152397db','postgres','plpgsql','v',true,'["search_path=pg_catalog, pg_temp","lock_timeout=2s"]'::jsonb),
('listing_publication_private.lock_account_terminal_actor_v1(uuid,uuid)','66403aac7e37a82dc88179853d8c0889b846dc78ae150c1dabde4a93d8387af7','postgres','plpgsql','v',true,'["search_path=pg_catalog, pg_temp","lock_timeout=2s"]'::jsonb),
('listing_publication_private.lock_account_terminal_cleanup_context_v1(uuid,uuid)','aca272616c7057b9a4a71a2b018f77688f1e286d8ffeab9adaab67c3d57f716c','postgres','plpgsql','v',true,'["search_path=pg_catalog, pg_temp","lock_timeout=2s"]'::jsonb),
('listing_publication_private.lock_account_upload_actor_v1(uuid,uuid)','850448443eaf921951a1dfafc66443badea1258057a68037ac4ae594003ea38f','postgres','plpgsql','v',true,'["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.lock_account_upload_identity_v1(uuid,uuid)','1b0952696e4e8cd32e339fa60c00a161a5183d72d83950b66ef3a463d838df1e','postgres','plpgsql','v',true,'["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.lock_upload_service_actor(uuid,uuid)','1b18c9905f814da8dd912b3aa3d287e24fc0f6cbdcdd0a76fb503e21f64cce2c','postgres','plpgsql','v',false,'["search_path=pg_catalog, public, auth, pg_temp"]'::jsonb),
('listing_publication_private.object_cleanup_state(uuid)','a174df4495613b3745795b889b1173b504651c8c6d3ca1903bf03a1ab3712b9d','postgres','sql','v',false,'["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.require_upload_service()','4ad0dfc376d427fd8f15bf9ecb854eedf6e6fc3623eae96b48d5d4fae7be8e81','postgres','plpgsql','v',false,'["search_path=pg_catalog, pg_temp"]'::jsonb),
('listing_publication_private.upload_object_is_published_web_v1(uuid)','d6e9dddf8012357d9c111efa23c89e80785c7550c40c6b3c94dd92ffc35b011a','postgres','sql','s',true,'["search_path=pg_catalog, pg_temp"]'::jsonb))
SELECT coalesce(bool_and(coalesce(p.oid IS NOT NULL AND p.prokind='f' AND NOT p.proisstrict
 AND NOT p.proleakproof AND p.proparallel='u' AND p.procost=100
 AND encode(sha256(convert_to(p.prosrc,'UTF8')),'hex')=e.body
 AND pg_get_userbyid(p.proowner)=e.owner AND l.lanname=e.language
 AND p.provolatile::text=e.volatility AND p.prosecdef=e.definer
 AND to_jsonb(p.proconfig)=e.config
 AND (e.signature<>ALL(ARRAY['listing_publication_private.lock_account_upload_actor_v1(uuid,uuid)','listing_publication_private.lock_account_source_cleanup_context_v1(uuid,uuid)','listing_publication_private.account_source_cleanup_eligible_v1(uuid,uuid)','listing_publication_private.object_cleanup_state(uuid)','listing_publication_private.lock_account_terminal_actor_v1(uuid,uuid)','listing_publication_private.lock_account_terminal_cleanup_context_v1(uuid,uuid)','listing_publication_private.account_terminal_cleanup_eligible_v1(uuid,uuid)']::text[])
  OR has_function_privilege('selqiro_listing_final_writer_v1',p.oid,'EXECUTE'))
 AND NOT has_function_privilege('anon',p.oid,'EXECUTE')
 AND NOT has_function_privilege('authenticated',p.oid,'EXECUTE')
 AND NOT has_function_privilege('service_role',p.oid,'EXECUTE'),false)),false)
FROM expected e LEFT JOIN pg_proc p ON p.oid=to_regprocedure(e.signature)
LEFT JOIN pg_language l ON l.oid=p.prolang),false) AS dependencies_ok,
 coalesce((SELECT current_user='postgres' AND session_user='postgres'
 AND current_setting('server_version_num')::integer>=170000
 AND current_setting('server_version_num')::integer<180000
 AND EXISTS(SELECT 1 FROM pg_roles WHERE rolname='postgres' AND NOT rolsuper AND rolcreaterole AND rolbypassrls)
 AND EXISTS(SELECT 1 FROM pg_roles WHERE rolname='selqiro_listing_final_writer_v1'
  AND NOT rolcanlogin AND NOT rolsuper AND NOT rolcreatedb AND NOT rolcreaterole
  AND NOT rolinherit AND NOT rolreplication AND NOT rolbypassrls)
 AND pg_has_role('postgres','selqiro_listing_final_writer_v1','USAGE')
 AND pg_has_role('postgres','selqiro_listing_final_writer_v1','SET')
 AND NOT has_schema_privilege('selqiro_listing_final_writer_v1','public','CREATE')
 AND has_schema_privilege('selqiro_listing_final_writer_v1','listing_publication_private','USAGE')
 AND (SELECT count(*)=4 FROM pg_roles WHERE rolname IN('anon','authenticated','service_role','authenticator'))
 AND NOT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role','authenticator')
  AND (pg_has_role(r.oid,'postgres','MEMBER') OR pg_has_role(r.oid,'selqiro_listing_final_writer_v1','MEMBER')))
 AND NOT EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname IN('anon','authenticated','service_role')
  AND (has_schema_privilege(r.oid,'listing_publication_private','USAGE')
   OR has_schema_privilege(r.oid,'listing_publication_private','CREATE')))
 AND (SELECT count(*)=2 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='public' AND p.proname IN(
   'claim_listing_account_source_cleanup_v1','claim_listing_account_terminal_cleanup_v1'))
 AND (SELECT count(*)=1 FROM listing_publication_private.hosted_preview_settings)
 AND EXISTS(SELECT 1 FROM listing_publication_private.hosted_preview_settings
  WHERE singleton AND project_ref='vyjletlmwoiwxsnsunlm'
   AND instance_id='2d088814-0900-448a-a9d1-7b05470cb1d2'::uuid
   AND release_id='listing-publication-hosted-preview-v1' AND enabled AND release_ready
   AND storage_authority_version='source-part-rfc3986-v1')),false) AS authority_ok FROM observed
), checked AS (SELECT *,CASE
 WHEN dependencies_ok AND authority_ok AND contract='[{"acl":[{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"},{"grantable":false,"grantee":"service_role","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"}],"argument_modes":null,"arguments":["p_expected_user_id","p_expected_identity_id"],"binary":null,"body_sha256":"64ed425cb2c0c4b045d4b64e55f0528c1033d940555ff507f74e8b965bda2e1d","configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s","join_collapse_limit=1"],"cost":100,"default_count":0,"kind":"f","language":"plpgsql","leakproof":false,"owner":"selqiro_listing_final_writer_v1","parallel":"u","return_type":"jsonb","returns_set":false,"rows":0,"security_definer":true,"signature":"public.claim_listing_account_source_cleanup_v1(uuid,uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"},{"grantable":false,"grantee":"service_role","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"}],"argument_modes":null,"arguments":["p_expected_user_id","p_expected_identity_id"],"binary":null,"body_sha256":"7439fa2dd067852e9004079f3cebf488e11dae4147f2af17d6d501d80529008a","configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s","join_collapse_limit=1"],"cost":100,"default_count":0,"kind":"f","language":"plpgsql","leakproof":false,"owner":"selqiro_listing_final_writer_v1","parallel":"u","return_type":"jsonb","returns_set":false,"rows":0,"security_definer":true,"signature":"public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)","strict":false,"support_function":0,"volatility":"v"}]'::jsonb THEN 'installed'
 WHEN dependencies_ok AND authority_ok AND contract='[{"acl":[{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"},{"grantable":false,"grantee":"service_role","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"}],"argument_modes":null,"arguments":["p_expected_user_id","p_expected_identity_id"],"binary":null,"body_sha256":"855fe03a9dd7d41f47495926290ebfe26ffeae8d8ac61572aa8959e0f59ba5d5","configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s"],"cost":100,"default_count":0,"kind":"f","language":"plpgsql","leakproof":false,"owner":"selqiro_listing_final_writer_v1","parallel":"u","return_type":"jsonb","returns_set":false,"rows":0,"security_definer":true,"signature":"public.claim_listing_account_source_cleanup_v1(uuid,uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"},{"grantable":false,"grantee":"service_role","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"}],"argument_modes":null,"arguments":["p_expected_user_id","p_expected_identity_id"],"binary":null,"body_sha256":"89e650bd0af7e08d4bed1b80d83093234129f5218466a852b40466ffb9f168bb","configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s"],"cost":100,"default_count":0,"kind":"f","language":"plpgsql","leakproof":false,"owner":"selqiro_listing_final_writer_v1","parallel":"u","return_type":"jsonb","returns_set":false,"rows":0,"security_definer":true,"signature":"public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)","strict":false,"support_function":0,"volatility":"v"}]'::jsonb THEN 'baseline'
 ELSE 'drift' END AS state FROM assessed)
SELECT jsonb_build_object(
 'format','selqiro-cleanup-claim-planning-receipt-v1','release','cleanup-claim-planning-20261206',
 'contract_sha256','eb02cbf2f8cdc06a59938ef38a67c820e7f1d75d2946eafad7ddbcd6bdfca06e','operation','verify',
 'run_nonce','__SELQIRO_QUERY_NONCE__','state',state,'installed',state='installed',
 'changed',NULL::boolean,'dependencies_verified',dependencies_ok,
 'authority_verified',authority_ok,'functions_verified',state IN('installed','baseline'),
 'cleanup_dispatched',false,
 'observed_at_utc',to_char(clock_timestamp() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')) AS result FROM checked;
ROLLBACK;

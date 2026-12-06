-- Reviewed two-function performance repair; no cleanup call or row deletion.
-- Execute only through the separately authorized installer, never a read-only reader.
BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL search_path=pg_catalog,pg_temp;
SET LOCAL statement_timeout='15s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='20s';
SET LOCAL check_function_bodies=on;
DO $install$
DECLARE actual jsonb; old_oids oid[]; new_oids oid[]; changed boolean;
BEGIN
 IF current_setting('transaction_read_only')<>'off'
  OR current_setting('transaction_isolation')<>'read committed'
  OR (SELECT current_user='postgres' AND session_user='postgres'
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
   AND storage_authority_version='source-part-rfc3986-v1')) IS DISTINCT FROM true
  OR (WITH expected(signature,body,owner,language,volatility,definer,config) AS (VALUES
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
LEFT JOIN pg_language l ON l.oid=p.prolang) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'cleanup_claim_repair_preflight' USING ERRCODE='55000'; END IF;
 IF NOT pg_try_advisory_xact_lock(61206,173) THEN
  RAISE EXCEPTION 'cleanup_claim_repair_busy' USING ERRCODE='55000'; END IF;
 SELECT contract INTO actual FROM (WITH names(signature) AS (VALUES ('public.claim_listing_account_source_cleanup_v1(uuid,uuid)'),('public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)')), facts AS (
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
SELECT jsonb_agg(fact ORDER BY signature) AS contract FROM facts) q;
 SELECT array_agg(to_regprocedure(x)::oid ORDER BY x) INTO old_oids
 FROM unnest(ARRAY['public.claim_listing_account_source_cleanup_v1(uuid,uuid)','public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)']) x;
 IF actual='[{"acl":[{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"},{"grantable":false,"grantee":"service_role","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"}],"argument_modes":null,"arguments":["p_expected_user_id","p_expected_identity_id"],"binary":null,"body_sha256":"855fe03a9dd7d41f47495926290ebfe26ffeae8d8ac61572aa8959e0f59ba5d5","configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s"],"cost":100,"default_count":0,"kind":"f","language":"plpgsql","leakproof":false,"owner":"selqiro_listing_final_writer_v1","parallel":"u","return_type":"jsonb","returns_set":false,"rows":0,"security_definer":true,"signature":"public.claim_listing_account_source_cleanup_v1(uuid,uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"},{"grantable":false,"grantee":"service_role","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"}],"argument_modes":null,"arguments":["p_expected_user_id","p_expected_identity_id"],"binary":null,"body_sha256":"89e650bd0af7e08d4bed1b80d83093234129f5218466a852b40466ffb9f168bb","configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s"],"cost":100,"default_count":0,"kind":"f","language":"plpgsql","leakproof":false,"owner":"selqiro_listing_final_writer_v1","parallel":"u","return_type":"jsonb","returns_set":false,"rows":0,"security_definer":true,"signature":"public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)","strict":false,"support_function":0,"volatility":"v"}]'::jsonb THEN
  changed:=true;
  EXECUTE convert_from(decode('LS0gU2NvcGUgY2FuZGlkYXRlIGVudW1lcmF0aW9uIGJlZm9yZSBleHBlbnNpdmUgcHJvb2YgaGVscGVycy4gVGhlIGNvbXBsZXRlCi0tIGVsaWdpYmlsaXR5IHByZWRpY2F0ZXMsIG9yZGVyaW5nIGFuZCAyMC1yZXN1bHQgbGltaXQgcmVtYWluIGF1dGhvcml0YXRpdmUuCi0tIEEgY2xhaW0tbG9jYWwgcGxhbm5lciBib3VuZCBsaW1pdHMgam9pbi1vcmRlciBzZWFyY2ggb25seSB3aXRoaW4gdGhlc2UgUlBDczsKLS0gbm8gaGVscGVyIGJvZHksIGFjY2VzcyBydWxlLCBsb2NrLCBsZWFzZSwgcmV0cnkgcG9saWN5IG9yIHRpbWVvdXQgaXMgY2hhbmdlZC4KLS0gQ1JFQVRFIE9SIFJFUExBQ0UgcmV0YWlucyB0aGUgYWNjZXB0ZWQgcXVldWUtd3JpdGVyIG93bmVyIGFuZCBleGlzdGluZyBBQ0wuCgpDUkVBVEUgT1IgUkVQTEFDRSBGVU5DVElPTiBwdWJsaWMuY2xhaW1fbGlzdGluZ19hY2NvdW50X3NvdXJjZV9jbGVhbnVwX3YxKHBfZXhwZWN0ZWRfdXNlcl9pZCB1dWlkLHBfZXhwZWN0ZWRfaWRlbnRpdHlfaWQgdXVpZCkKUkVUVVJOUyBqc29uYiBMQU5HVUFHRSBwbHBnc3FsIFNFQ1VSSVRZIERFRklORVIgU0VUIHNlYXJjaF9wYXRoPXBnX2NhdGFsb2cscGdfdGVtcCBTRVQgbG9ja190aW1lb3V0PScycycKU0VUIGpvaW5fY29sbGFwc2VfbGltaXQ9MSBBUyAkZiQKREVDTEFSRSBjYW5kaWRhdGUgcmVjb3JkOyBjIGxpc3RpbmdfcHVibGljYXRpb25fcHJpdmF0ZS5jbGVhbnVwJVJPV1RZUEU7IHQgdGltZXN0YW1wdHo7CkJFR0lOCiBQRVJGT1JNIGxpc3RpbmdfcHVibGljYXRpb25fcHJpdmF0ZS5sb2NrX2FjY291bnRfdXBsb2FkX2FjdG9yX3YxKHBfZXhwZWN0ZWRfdXNlcl9pZCxwX2V4cGVjdGVkX2lkZW50aXR5X2lkKTsKIHQ6PWNsb2NrX3RpbWVzdGFtcCgpOwogLS0gVGhpcyB3b3JrZXIgc2VsZWN0cyBvbmx5IHRoZSB2ZXJpZmllZCBhY2NvdW50J3Mgb3duIG9yaWdpbmFsIFNPVVJDRSB3b3JrLgogLS0gVGhlIGNhbGxlciBjYW5ub3QgY2hvb3NlIGEgZGlmZmVyZW50IHB1Ymxpc2hlciwgaGlzdG9yaWNhbCBpZGVudGl0eSBvciBXRUIuCiBGT1IgY2FuZGlkYXRlIElOCiAgV0lUSCBhY2NvdW50X2NhbmRpZGF0ZXMgQVMgTUFURVJJQUxJWkVEICgKICAgU0VMRUNUIG8uaWQscS5lbnF1ZXVlZF9hdCxxLm9iamVjdF9pZAogICBGUk9NIGxpc3RpbmdfcHVibGljYXRpb25fcHJpdmF0ZS5vYmplY3RzIG8KICAgSk9JTiBsaXN0aW5nX3B1YmxpY2F0aW9uX3ByaXZhdGUuYXR0ZW1wdHMgYSBPTiBhLmlkPW8uYXR0ZW1wdF9pZAogICBKT0lOIGxpc3RpbmdfcHVibGljYXRpb25fcHJpdmF0ZS5jbGVhbnVwIHEgT04gcS5vYmplY3RfaWQ9by5pZAogICBXSEVSRSBhLmFjdG9yX3VzZXJfaWQ9cF9leHBlY3RlZF91c2VyX2lkIEFORCBhLnN0YXRlPSdwdWJsaXNoZWQnCiAgICBBTkQgby5raW5kPSdzb3VyY2UnIEFORCBxLnJlYXNvbj0ncHVibGlzaGVkX3NvdXJjZScKICAgIEFORCAoKHEuc3RhdGUgSU4oJ3BlbmRpbmcnLCdyZXRyeV93YWl0JykgQU5EIChxLm5vdF9iZWZvcmUgSVMgTlVMTCBPUiBxLm5vdF9iZWZvcmU8PXQpKQogICAgIE9SIChxLnN0YXRlPSdpbl9mbGlnaHQnIEFORCBxLmxlYXNlX3VudGlsPD10KSkKICApCiAgU0VMRUNUIHNjb3BlZC5pZCBGUk9NIGFjY291bnRfY2FuZGlkYXRlcyBzY29wZWQKICBXSEVSRSBsaXN0aW5nX3B1YmxpY2F0aW9uX3ByaXZhdGUub2JqZWN0X2NsZWFudXBfc3RhdGUoc2NvcGVkLmlkKT0ncGVuZGluZycKICAgQU5EIGxpc3RpbmdfcHVibGljYXRpb25fcHJpdmF0ZS5hY2NvdW50X3NvdXJjZV9jbGVhbnVwX2VsaWdpYmxlX3YxKHNjb3BlZC5pZCxwX2V4cGVjdGVkX3VzZXJfaWQpCiAgT1JERVIgQlkgc2NvcGVkLmVucXVldWVkX2F0LHNjb3BlZC5vYmplY3RfaWQgTElNSVQgMjAKIExPT1AKICBCRUdJTgogICBQRVJGT1JNIGxpc3RpbmdfcHVibGljYXRpb25fcHJpdmF0ZS5sb2NrX2FjY291bnRfc291cmNlX2NsZWFudXBfY29udGV4dF92MShwX2V4cGVjdGVkX3VzZXJfaWQsY2FuZGlkYXRlLmlkKTsKICBFWENFUFRJT04gV0hFTiBTUUxTVEFURSAnNDI1MDEnIFRIRU4gQ09OVElOVUU7CiAgRU5EOwogIHQ6PWNsb2NrX3RpbWVzdGFtcCgpOwogIFNFTEVDVCBxLiogSU5UTyBjIEZST00gbGlzdGluZ19wdWJsaWNhdGlvbl9wcml2YXRlLmNsZWFudXAgcSBXSEVSRSBxLm9iamVjdF9pZD1jYW5kaWRhdGUuaWQKICAgQU5EIGxpc3RpbmdfcHVibGljYXRpb25fcHJpdmF0ZS5hY2NvdW50X3NvdXJjZV9jbGVhbnVwX2VsaWdpYmxlX3YxKHEub2JqZWN0X2lkLHBfZXhwZWN0ZWRfdXNlcl9pZCkKICAgQU5EIGxpc3RpbmdfcHVibGljYXRpb25fcHJpdmF0ZS5vYmplY3RfY2xlYW51cF9zdGF0ZShxLm9iamVjdF9pZCk9J3BlbmRpbmcnCiAgIEFORCAoKHEuc3RhdGUgSU4oJ3BlbmRpbmcnLCdyZXRyeV93YWl0JykgQU5EIChxLm5vdF9iZWZvcmUgSVMgTlVMTCBPUiBxLm5vdF9iZWZvcmU8PXQpKQogICAgT1IgKHEuc3RhdGU9J2luX2ZsaWdodCcgQU5EIHEubGVhc2VfdW50aWw8PXQpKSBGT1IgVVBEQVRFIE9GIHEgU0tJUCBMT0NLRUQ7CiAgSUYgTk9UIEZPVU5EIFRIRU4gQ09OVElOVUU7IEVORCBJRjsKICBJRiBjLnRyeV9jb3VudD49OCBUSEVOCiAgIFVQREFURSBsaXN0aW5nX3B1YmxpY2F0aW9uX3ByaXZhdGUuY2xlYW51cCBTRVQgc3RhdGU9J25lZWRzX2F0dGVudGlvbicsbGFzdF9lcnJvcj0nbGVhc2VfbG9zdCcgV0hFUkUgb2JqZWN0X2lkPWMub2JqZWN0X2lkOwogICBDT05USU5VRTsKICBFTkQgSUY7CiAgVVBEQVRFIGxpc3RpbmdfcHVibGljYXRpb25fcHJpdmF0ZS5jbGVhbnVwIFNFVCBzdGF0ZT0naW5fZmxpZ2h0Jyx3b3JrX2tleT1nZW5fcmFuZG9tX3V1aWQoKSxsZWFzZV91bnRpbD10K2ludGVydmFsICc2MCBzZWNvbmRzJywKICAgdHJ5X2NvdW50PXRyeV9jb3VudCsxLG5vdF9iZWZvcmU9TlVMTCxsYXN0X2Vycm9yPU5VTEwgV0hFUkUgb2JqZWN0X2lkPWMub2JqZWN0X2lkIFJFVFVSTklORyAqIElOVE8gYzsKICBSRVRVUk4ganNvbmJfYnVpbGRfb2JqZWN0KCdzY2hlbWFfdmVyc2lvbicsMSwnb2JqZWN0X2lkJyxjLm9iamVjdF9pZCwnd29ya19rZXknLGMud29ya19rZXksJ2J1Y2tldF9pZCcsYy5idWNrZXRfaWQsCiAgICdvYmplY3RfcGF0aCcsYy5vYmplY3RfcGF0aCwndHJ5X2NvdW50JyxjLnRyeV9jb3VudCwnbGVhc2VfdW50aWxfZXBvY2gnLGZsb29yKGV4dHJhY3QoZXBvY2ggRlJPTSBjLmxlYXNlX3VudGlsKSk6OmJpZ2ludCk7CiBFTkQgTE9PUDsKIFJFVFVSTiBOVUxMOwpFTkQgJGYkOwoKQ1JFQVRFIE9SIFJFUExBQ0UgRlVOQ1RJT04gcHVibGljLmNsYWltX2xpc3RpbmdfYWNjb3VudF90ZXJtaW5hbF9jbGVhbnVwX3YxKHBfZXhwZWN0ZWRfdXNlcl9pZCB1dWlkLHBfZXhwZWN0ZWRfaWRlbnRpdHlfaWQgdXVpZCkKUkVUVVJOUyBqc29uYiBMQU5HVUFHRSBwbHBnc3FsIFNFQ1VSSVRZIERFRklORVIgU0VUIHNlYXJjaF9wYXRoPXBnX2NhdGFsb2cscGdfdGVtcCBTRVQgbG9ja190aW1lb3V0PScycycKU0VUIGpvaW5fY29sbGFwc2VfbGltaXQ9MSBBUyAkZiQKREVDTEFSRSBjYW5kaWRhdGUgcmVjb3JkOyBjIGxpc3RpbmdfcHVibGljYXRpb25fcHJpdmF0ZS5jbGVhbnVwJVJPV1RZUEU7IHQgdGltZXN0YW1wdHo7CkJFR0lOCiBQRVJGT1JNIGxpc3RpbmdfcHVibGljYXRpb25fcHJpdmF0ZS5sb2NrX2FjY291bnRfdGVybWluYWxfYWN0b3JfdjEocF9leHBlY3RlZF91c2VyX2lkLHBfZXhwZWN0ZWRfaWRlbnRpdHlfaWQpOwogSUYgY3VycmVudF9zZXR0aW5nKCd0cmFuc2FjdGlvbl9pc29sYXRpb24nKTw+J3JlYWQgY29tbWl0dGVkJyBUSEVOCiAgUkFJU0UgRVhDRVBUSU9OICdwdWJsaWNhdGlvbl9yZWFkX2NvbW1pdHRlZF9yZXF1aXJlZCcgVVNJTkcgRVJSQ09ERT0nMjUwMDEnOyBFTkQgSUY7CiB0Oj1jbG9ja190aW1lc3RhbXAoKTsKIEZPUiBjYW5kaWRhdGUgSU4KICBXSVRIIGFjY291bnRfY2FuZGlkYXRlcyBBUyBNQVRFUklBTElaRUQgKAogICBTRUxFQ1Qgby5pZCxxLmVucXVldWVkX2F0LHEub2JqZWN0X2lkCiAgIEZST00gbGlzdGluZ19wdWJsaWNhdGlvbl9wcml2YXRlLm9iamVjdHMgbwogICBKT0lOIGxpc3RpbmdfcHVibGljYXRpb25fcHJpdmF0ZS5hdHRlbXB0cyBhIE9OIGEuaWQ9by5hdHRlbXB0X2lkCiAgIEpPSU4gbGlzdGluZ19wdWJsaWNhdGlvbl9wcml2YXRlLmNsZWFudXAgcSBPTiBxLm9iamVjdF9pZD1vLmlkCiAgIFdIRVJFIGEuYWN0b3JfdXNlcl9pZD1wX2V4cGVjdGVkX3VzZXJfaWQgQU5EIGEuc3RhdGU9J2RlbGV0ZWQnCiAgICBBTkQgKChvLmtpbmQ9J3NvdXJjZScgQU5EIHEucmVhc29uPSdwdWJsaXNoZWRfc291cmNlJykgT1IgKG8ua2luZD0nd2ViJyBBTkQgcS5yZWFzb249J3Rlcm1pbmFsX2RlbGV0ZScpKQogICAgQU5EICgocS5zdGF0ZSBJTigncGVuZGluZycsJ3JldHJ5X3dhaXQnKSBBTkQgcS50cnlfY291bnQ8OCBBTkQgKHEubm90X2JlZm9yZSBJUyBOVUxMIE9SIHEubm90X2JlZm9yZTw9dCkpCiAgICAgT1IgKHEuc3RhdGU9J2luX2ZsaWdodCcgQU5EIHEubGVhc2VfdW50aWw8PXQpKQogICkKICBTRUxFQ1Qgc2NvcGVkLmlkIEZST00gYWNjb3VudF9jYW5kaWRhdGVzIHNjb3BlZAogIFdIRVJFIGxpc3RpbmdfcHVibGljYXRpb25fcHJpdmF0ZS5vYmplY3RfY2xlYW51cF9zdGF0ZShzY29wZWQuaWQpPSdwZW5kaW5nJwogICBBTkQgbGlzdGluZ19wdWJsaWNhdGlvbl9wcml2YXRlLmFjY291bnRfdGVybWluYWxfY2xlYW51cF9lbGlnaWJsZV92MShzY29wZWQuaWQscF9leHBlY3RlZF91c2VyX2lkKQogIE9SREVSIEJZIHNjb3BlZC5lbnF1ZXVlZF9hdCxzY29wZWQub2JqZWN0X2lkIExJTUlUIDIwCiBMT09QCiAgQkVHSU4KICAgUEVSRk9STSBsaXN0aW5nX3B1YmxpY2F0aW9uX3ByaXZhdGUubG9ja19hY2NvdW50X3Rlcm1pbmFsX2NsZWFudXBfY29udGV4dF92MShwX2V4cGVjdGVkX3VzZXJfaWQsY2FuZGlkYXRlLmlkKTsKICBFWENFUFRJT04gV0hFTiBTUUxTVEFURSAnNDI1MDEnIFRIRU4gQ09OVElOVUU7CiAgRU5EOwogIHQ6PWNsb2NrX3RpbWVzdGFtcCgpOwogIFNFTEVDVCBxLiogSU5UTyBjIEZST00gbGlzdGluZ19wdWJsaWNhdGlvbl9wcml2YXRlLmNsZWFudXAgcSBXSEVSRSBxLm9iamVjdF9pZD1jYW5kaWRhdGUuaWQKICAgQU5EIGxpc3RpbmdfcHVibGljYXRpb25fcHJpdmF0ZS5hY2NvdW50X3Rlcm1pbmFsX2NsZWFudXBfZWxpZ2libGVfdjEocS5vYmplY3RfaWQscF9leHBlY3RlZF91c2VyX2lkKQogICBBTkQgbGlzdGluZ19wdWJsaWNhdGlvbl9wcml2YXRlLm9iamVjdF9jbGVhbnVwX3N0YXRlKHEub2JqZWN0X2lkKT0ncGVuZGluZycKICAgQU5EICgocS5zdGF0ZSBJTigncGVuZGluZycsJ3JldHJ5X3dhaXQnKSBBTkQgcS50cnlfY291bnQ8OCBBTkQgKHEubm90X2JlZm9yZSBJUyBOVUxMIE9SIHEubm90X2JlZm9yZTw9dCkpCiAgICBPUiAocS5zdGF0ZT0naW5fZmxpZ2h0JyBBTkQgcS5sZWFzZV91bnRpbDw9dCkpIEZPUiBVUERBVEUgT0YgcSBTS0lQIExPQ0tFRDsKICBJRiBOT1QgRk9VTkQgVEhFTiBDT05USU5VRTsgRU5EIElGOwogIElGIGMudHJ5X2NvdW50Pj04IFRIRU4KICAgVVBEQVRFIGxpc3RpbmdfcHVibGljYXRpb25fcHJpdmF0ZS5jbGVhbnVwIFNFVCBzdGF0ZT0nbmVlZHNfYXR0ZW50aW9uJyxsYXN0X2Vycm9yPSdsZWFzZV9sb3N0JyBXSEVSRSBvYmplY3RfaWQ9Yy5vYmplY3RfaWQ7CiAgIENPTlRJTlVFOwogIEVORCBJRjsKICBVUERBVEUgbGlzdGluZ19wdWJsaWNhdGlvbl9wcml2YXRlLmNsZWFudXAgU0VUIHN0YXRlPSdpbl9mbGlnaHQnLHdvcmtfa2V5PWdlbl9yYW5kb21fdXVpZCgpLGxlYXNlX3VudGlsPXQraW50ZXJ2YWwgJzYwIHNlY29uZHMnLAogICB0cnlfY291bnQ9dHJ5X2NvdW50KzEsbm90X2JlZm9yZT1OVUxMLGxhc3RfZXJyb3I9TlVMTCBXSEVSRSBvYmplY3RfaWQ9Yy5vYmplY3RfaWQgUkVUVVJOSU5HICogSU5UTyBjOwogIFJFVFVSTiBqc29uYl9idWlsZF9vYmplY3QoJ3NjaGVtYV92ZXJzaW9uJywxLCdvYmplY3RfaWQnLGMub2JqZWN0X2lkLCd3b3JrX2tleScsYy53b3JrX2tleSwnYnVja2V0X2lkJyxjLmJ1Y2tldF9pZCwKICAgJ29iamVjdF9wYXRoJyxjLm9iamVjdF9wYXRoLCd0cnlfY291bnQnLGMudHJ5X2NvdW50LCdsZWFzZV91bnRpbF9lcG9jaCcsZmxvb3IoZXh0cmFjdChlcG9jaCBGUk9NIGMubGVhc2VfdW50aWwpKTo6YmlnaW50KTsKIEVORCBMT09QOwogUkVUVVJOIE5VTEw7CkVORCAkZiQ7Cg==','base64'),'UTF8');
 ELSIF actual='[{"acl":[{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"},{"grantable":false,"grantee":"service_role","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"}],"argument_modes":null,"arguments":["p_expected_user_id","p_expected_identity_id"],"binary":null,"body_sha256":"64ed425cb2c0c4b045d4b64e55f0528c1033d940555ff507f74e8b965bda2e1d","configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s","join_collapse_limit=1"],"cost":100,"default_count":0,"kind":"f","language":"plpgsql","leakproof":false,"owner":"selqiro_listing_final_writer_v1","parallel":"u","return_type":"jsonb","returns_set":false,"rows":0,"security_definer":true,"signature":"public.claim_listing_account_source_cleanup_v1(uuid,uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"},{"grantable":false,"grantee":"service_role","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"}],"argument_modes":null,"arguments":["p_expected_user_id","p_expected_identity_id"],"binary":null,"body_sha256":"7439fa2dd067852e9004079f3cebf488e11dae4147f2af17d6d501d80529008a","configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s","join_collapse_limit=1"],"cost":100,"default_count":0,"kind":"f","language":"plpgsql","leakproof":false,"owner":"selqiro_listing_final_writer_v1","parallel":"u","return_type":"jsonb","returns_set":false,"rows":0,"security_definer":true,"signature":"public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)","strict":false,"support_function":0,"volatility":"v"}]'::jsonb THEN changed:=false;
 ELSE RAISE EXCEPTION 'cleanup_claim_repair_unrecognized_baseline' USING ERRCODE='55000'; END IF;
 SELECT contract INTO actual FROM (WITH names(signature) AS (VALUES ('public.claim_listing_account_source_cleanup_v1(uuid,uuid)'),('public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)')), facts AS (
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
SELECT jsonb_agg(fact ORDER BY signature) AS contract FROM facts) q;
 SELECT array_agg(to_regprocedure(x)::oid ORDER BY x) INTO new_oids
 FROM unnest(ARRAY['public.claim_listing_account_source_cleanup_v1(uuid,uuid)','public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)']) x;
 IF actual IS DISTINCT FROM '[{"acl":[{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"},{"grantable":false,"grantee":"service_role","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"}],"argument_modes":null,"arguments":["p_expected_user_id","p_expected_identity_id"],"binary":null,"body_sha256":"64ed425cb2c0c4b045d4b64e55f0528c1033d940555ff507f74e8b965bda2e1d","configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s","join_collapse_limit=1"],"cost":100,"default_count":0,"kind":"f","language":"plpgsql","leakproof":false,"owner":"selqiro_listing_final_writer_v1","parallel":"u","return_type":"jsonb","returns_set":false,"rows":0,"security_definer":true,"signature":"public.claim_listing_account_source_cleanup_v1(uuid,uuid)","strict":false,"support_function":0,"volatility":"v"},{"acl":[{"grantable":false,"grantee":"selqiro_listing_final_writer_v1","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"},{"grantable":false,"grantee":"service_role","grantor":"selqiro_listing_final_writer_v1","privilege":"EXECUTE"}],"argument_modes":null,"arguments":["p_expected_user_id","p_expected_identity_id"],"binary":null,"body_sha256":"7439fa2dd067852e9004079f3cebf488e11dae4147f2af17d6d501d80529008a","configuration":["search_path=pg_catalog, pg_temp","lock_timeout=2s","join_collapse_limit=1"],"cost":100,"default_count":0,"kind":"f","language":"plpgsql","leakproof":false,"owner":"selqiro_listing_final_writer_v1","parallel":"u","return_type":"jsonb","returns_set":false,"rows":0,"security_definer":true,"signature":"public.claim_listing_account_terminal_cleanup_v1(uuid,uuid)","strict":false,"support_function":0,"volatility":"v"}]'::jsonb OR old_oids IS DISTINCT FROM new_oids
  OR (SELECT current_user='postgres' AND session_user='postgres'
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
   AND storage_authority_version='source-part-rfc3986-v1')) IS DISTINCT FROM true
  OR (WITH expected(signature,body,owner,language,volatility,definer,config) AS (VALUES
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
LEFT JOIN pg_language l ON l.oid=p.prolang) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'cleanup_claim_repair_postflight' USING ERRCODE='55000'; END IF;
 PERFORM set_config('selqiro.cleanup_claim_repair_changed',changed::text,false);
END $install$;
NOTIFY pgrst, 'reload schema';
COMMIT;
-- The success receipt is a fresh catalog observation after the write COMMIT.
BEGIN READ ONLY;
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
 'contract_sha256','eb02cbf2f8cdc06a59938ef38a67c820e7f1d75d2946eafad7ddbcd6bdfca06e','operation','apply',
 'run_nonce','__SELQIRO_QUERY_NONCE__','state',state,'installed',state='installed',
 'changed',current_setting('selqiro.cleanup_claim_repair_changed',true)::boolean,'dependencies_verified',dependencies_ok,
 'authority_verified',authority_ok,'functions_verified',state IN('installed','baseline'),
 'cleanup_dispatched',false,
 'observed_at_utc',to_char(clock_timestamp() AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')) AS result FROM checked;
COMMIT;

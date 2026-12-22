-- Existing project administrator, exact retained engine and schema authority.
-- No role, administrator membership, Storage policy, bucket or object changes.
DO $advertising_review_hardening_authority$
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
  OR NOT has_database_privilege(current_user,current_database(),'CREATE')
  OR NOT coalesce(has_schema_privilege(current_user,to_regnamespace('public'),'CREATE'),false)
  OR NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass('advertising_drafts_private.drafts')
   AND pg_get_userbyid(relowner)=current_user AND relkind='r')
  OR NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid=to_regprocedure('advertising_drafts_private.valid_fields(text)')
   AND pg_get_userbyid(proowner)=current_user AND prokind='f') THEN
  RAISE EXCEPTION 'ADVERTISING_REVIEW_HARDENING_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$advertising_review_hardening_authority$;

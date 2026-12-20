-- This release replaces one existing owned function. It neither installs a
-- Storage policy nor changes any role, grant, table, row, bucket or object.
DO $advertising_banner_authority$
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
  OR NOT coalesce(has_schema_privilege(current_user,to_regnamespace('advertising_drafts_private'),'USAGE'),false)
  OR NOT coalesce(has_schema_privilege(current_user,to_regnamespace('advertising_drafts_private'),'CREATE'),false)
  OR NOT EXISTS(SELECT 1 FROM pg_proc WHERE oid=to_regprocedure('advertising_drafts_private.valid_fields(text)')
   AND pg_get_userbyid(proowner)=current_user AND prokind='f') THEN
  RAISE EXCEPTION 'ADVERTISING_BANNER_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$advertising_banner_authority$;

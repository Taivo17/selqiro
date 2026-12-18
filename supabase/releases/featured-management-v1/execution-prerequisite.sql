DO $featured_authority$
BEGIN
 IF current_user<>'postgres' OR NOT has_database_privilege(current_user,current_database(),'CREATE')
  OR NOT has_schema_privilege(current_user,'public','CREATE')
  OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN('anon','authenticated','service_role')
   AND (rolsuper OR rolcreaterole OR pg_has_role(oid,'postgres','MEMBER')))
  OR NOT EXISTS(SELECT 1 FROM pg_extension e JOIN pg_namespace n ON n.oid=e.extnamespace
   WHERE e.extname='pgcrypto' AND e.extversion='1.3' AND n.nspname='extensions') THEN
  RAISE EXCEPTION 'FEATURED_INSTALLER_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$featured_authority$;

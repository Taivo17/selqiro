DO $owner_removal_authority$
BEGIN
 IF current_user<>'postgres' OR NOT has_database_privilege(current_user,current_database(),'CREATE')
  OR NOT has_schema_privilege(current_user,'public','CREATE') THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_INSTALLER_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$owner_removal_authority$;

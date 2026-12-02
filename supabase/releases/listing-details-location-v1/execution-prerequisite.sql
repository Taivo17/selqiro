DO $listing_edit_authority$
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
  OR NOT has_schema_privilege('public','CREATE') OR NOT has_schema_privilege('offer_location_private','CREATE') THEN
  RAISE EXCEPTION 'LISTING_DETAILS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$listing_edit_authority$;

DO $offer_authority$
DECLARE name text;
BEGIN
 IF current_user<>'postgres' OR current_setting('server_version_num')::integer<>170006
  OR NOT has_schema_privilege('public','CREATE') OR NOT has_database_privilege(current_database(),'CREATE') THEN
  RAISE EXCEPTION 'OFFER_LOCATION_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
 FOREACH name IN ARRAY ARRAY['public.listings','listing_publication_private.attempts','listing_publication_private.publications',
  'public.services','service_publication_private.commands','public.jobs','jobs_private.requests',
  'profile_location_private.selections','profile_location_private.profile_locations'] LOOP
  IF NOT coalesce(has_schema_privilege('postgres',split_part(name,'.',1),'USAGE'),false)
   OR NOT coalesce(has_table_privilege('postgres',name,'SELECT'),false) OR coalesce(row_security_active(name::regclass),true) THEN
   RAISE EXCEPTION 'OFFER_LOCATION_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
 END LOOP;
END;
$offer_authority$;

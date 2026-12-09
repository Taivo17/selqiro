-- Fresh, read-only authority check. It never grants permissions or changes roles.
DO $execution$
DECLARE relation regclass; owner_allowed boolean; setting_value text; delegation jsonb;
BEGIN
 IF current_user <> 'postgres' OR NOT has_schema_privilege('postgres','storage','USAGE')
 OR NOT has_table_privilege('postgres','storage.buckets','SELECT')
 OR row_security_active('storage.buckets'::regclass) THEN
  RAISE EXCEPTION 'legacy_retirement_storage_execution_authority'; END IF;
 FOREACH relation IN ARRAY ARRAY['storage.objects'::regclass,'storage.buckets'::regclass] LOOP
  IF NOT has_table_privilege('postgres',relation,'UPDATE,DELETE,TRUNCATE') THEN
   RAISE EXCEPTION 'legacy_retirement_storage_lock_authority: %',relation; END IF;
  SELECT pg_has_role('postgres',relowner,'USAGE') INTO owner_allowed FROM pg_class WHERE oid=relation;
  IF owner_allowed IS NOT TRUE THEN
   owner_allowed:=false;
   BEGIN
    SELECT setting INTO setting_value FROM pg_settings
     WHERE name='supautils.policy_grants' AND context='sighup' AND vartype='string';
    IF FOUND THEN
     delegation:=setting_value::jsonb;
     IF jsonb_typeof(delegation)='object'
      AND jsonb_typeof(delegation->current_user::text)='array' THEN
      SELECT coalesce(bool_or(to_regclass((SELECT string_agg(quote_ident(p.part),'.' ORDER BY p.ordinal)
       FROM unnest(parse_ident(t.value,true)) WITH ORDINALITY p(part,ordinal)))=relation),false)
       INTO owner_allowed FROM jsonb_array_elements_text(delegation->current_user::text) t(value);
     END IF;
    END IF;
   EXCEPTION WHEN OTHERS THEN owner_allowed:=false;
   END;
  END IF;
  IF owner_allowed IS NOT TRUE THEN
   RAISE EXCEPTION 'legacy_retirement_storage_policy_authority: %',relation; END IF;
 END LOOP;
END $execution$;

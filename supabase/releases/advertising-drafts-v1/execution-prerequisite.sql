-- Fresh, read-only execution prerequisites. No role, ACL or provider setting changes.
-- Policy authority is distinct from the ordinary privileges needed by the two
-- locks below. Actual LOCK/CREATE POLICY still enforce authority in apply.sql.
DO $advertising_drafts_authority$
DECLARE storage_policy_allowed boolean; storage_setting text;
 storage_policy_grants jsonb; storage_grant_tables jsonb;
BEGIN
 IF current_user<>'postgres' OR NOT has_database_privilege(current_user,current_database(),'CREATE')
 OR NOT has_schema_privilege(current_user,'public','CREATE') OR current_setting('server_version_num')::integer<>170006
 OR NOT coalesce(has_schema_privilege('postgres','auth','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('auth.users'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('auth.users'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('auth.users')),true)
 OR NOT coalesce(has_schema_privilege('postgres','account_lifecycle_private','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('account_lifecycle_private.account_states')),true)
 OR NOT coalesce(has_schema_privilege('postgres','storage','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.objects'),'SELECT'),false)
 -- PG17 SHARE ROW EXCLUSIVE requires any of these ordinary table privileges.
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.objects'),'MAINTAIN,UPDATE,DELETE,TRUNCATE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.buckets'),'SELECT'),false)
 -- FOR SHARE also requires UPDATE on at least one bucket column.
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('storage.buckets'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('storage.objects')),true)
 OR coalesce(row_security_active(to_regclass('storage.buckets')),true) THEN
  RAISE EXCEPTION 'ADVERTISING_DRAFTS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;

 SELECT pg_has_role('postgres',c.relowner,'USAGE') INTO storage_policy_allowed
  FROM pg_catalog.pg_class c WHERE c.oid=to_regclass('storage.objects');
 IF storage_policy_allowed IS NOT TRUE THEN
  storage_policy_allowed:=false;
  BEGIN
   -- Supautils supports exact table-policy delegation without inheriting the
   -- Storage owner. An arbitrary custom-GUC placeholder is not this registered,
   -- SIGHUP-only provider setting and does not establish policy authority.
   SELECT s.setting INTO storage_setting FROM pg_catalog.pg_settings s
    WHERE s.name='supautils.policy_grants' AND s.context='sighup' AND s.vartype='string';
   IF FOUND THEN
    storage_policy_grants:=storage_setting::jsonb;
    IF jsonb_typeof(storage_policy_grants)='object' THEN
     IF NOT EXISTS(SELECT 1 FROM jsonb_each(storage_policy_grants) g WHERE jsonb_typeof(g.value)<>'array') THEN
      IF NOT EXISTS(SELECT 1 FROM jsonb_each(storage_policy_grants) g
       CROSS JOIN LATERAL jsonb_array_elements(g.value) t WHERE jsonb_typeof(t.value)<>'string') THEN
       storage_grant_tables:=storage_policy_grants->current_user::text;
       IF jsonb_typeof(storage_grant_tables)='array' THEN
        -- Resolve table names as identifiers, never as numeric regclass OIDs.
        SELECT coalesce(bool_or(pg_catalog.to_regclass((SELECT string_agg(pg_catalog.quote_ident(p.part),'.' ORDER BY p.ordinal)
          FROM unnest(pg_catalog.parse_ident(t.value,true)) WITH ORDINALITY p(part,ordinal)))=to_regclass('storage.objects')),false)
         INTO storage_policy_allowed FROM jsonb_array_elements_text(storage_grant_tables) t(value);
       END IF;
      END IF;
     END IF;
    END IF;
   END IF;
  EXCEPTION WHEN OTHERS THEN
   storage_policy_allowed:=false;
  END;
 END IF;
 IF storage_policy_allowed IS NOT TRUE THEN
  RAISE EXCEPTION 'ADVERTISING_DRAFTS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$advertising_drafts_authority$;


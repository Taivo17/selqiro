-- Exact observed catalog guards. This block never reads application rows.
-- The full ACL lists are evidence, not reconstructed role/privilege guesses.
DO $guard$
DECLARE
 expected constant jsonb := __CONTRACT__;
 target jsonb;
 policy_actual jsonb;
 column_actual jsonb;
 actual jsonb;
 r record;
 table_id oid;
 schema_id oid;
 creator_id oid;
 phase text := NULL;
 this_phase text;
 privilege_name text;
 effective jsonb;
 expected_bool boolean;
 browser text;
BEGIN
 IF current_user <> 'postgres' OR current_database() <> 'postgres'
    OR current_setting('server_version_num')::integer < 170000
    OR current_setting('server_version_num')::integer >= 180000 THEN
  RAISE EXCEPTION 'table_privilege_repair_context_unrecognized';
 END IF;
 FOREACH browser IN ARRAY ARRAY['anon','authenticated'] LOOP
  SELECT * INTO r FROM pg_catalog.pg_roles WHERE rolname=browser;
  IF NOT FOUND OR r.rolsuper OR r.rolbypassrls OR r.rolcreaterole
     OR r.rolcreatedb OR r.rolcanlogin OR r.rolreplication OR NOT r.rolinherit THEN
   RAISE EXCEPTION 'table_privilege_repair_browser_authority_unrecognized';
  END IF;
  -- The evidence did not include a reviewed browser-to-other-role membership.
  -- Refuse unknown inheritance even if the current effective table rights
  -- happen to match. Authenticator membership in a browser role is the reverse
  -- direction and remains permitted and preserved by the catalog fingerprint.
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_auth_members m WHERE m.member=r.oid) THEN
   RAISE EXCEPTION 'table_privilege_repair_browser_membership_unrecognized';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_catalog.pg_roles p
             WHERE p.rolname <> browser AND
              (p.rolsuper OR p.rolbypassrls OR p.rolcreaterole
               OR p.rolname IN ('postgres','supabase_admin',
                   'selqiro_listing_price_writer_v1','selqiro_listing_final_writer_v1',
                   'selqiro_listing_contact_writer_v1','selqiro_block_removal_writer_v1'))
              AND pg_catalog.pg_has_role(browser,p.oid,'MEMBER')) THEN
   RAISE EXCEPTION 'table_privilege_repair_browser_membership_unrecognized';
  END IF;
 END LOOP;
 IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role' AND NOT rolsuper AND rolbypassrls)
    OR NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='supabase_admin') THEN
  RAISE EXCEPTION 'table_privilege_repair_required_role_missing';
 END IF;

 FOR target IN SELECT value FROM pg_catalog.jsonb_array_elements(expected->'schemas') LOOP
  SELECT n.oid,pg_catalog.pg_get_userbyid(n.nspowner) AS owner INTO r
   FROM pg_catalog.pg_namespace n WHERE n.nspname=target->>'name';
  IF NOT FOUND OR r.owner IS DISTINCT FROM target->>'owner' THEN
   RAISE EXCEPTION 'table_privilege_repair_schema_authority_changed';
  END IF;
  schema_id := r.oid;
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
    'grantor',pg_catalog.pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END) COLLATE "C",
             pg_catalog.pg_get_userbyid(a.grantor) COLLATE "C",a.privilege_type COLLATE "C",a.is_grantable),'[]'::jsonb)
   INTO actual FROM pg_catalog.pg_namespace n
   CROSS JOIN LATERAL pg_catalog.aclexplode(coalesce(n.nspacl,pg_catalog.acldefault('n',n.nspowner))) a
   WHERE n.oid=schema_id;
  IF actual IS DISTINCT FROM target->'acl' THEN
   RAISE EXCEPTION 'table_privilege_repair_schema_acl_changed';
  END IF;
  FOREACH browser IN ARRAY ARRAY['anon','authenticated'] LOOP
   IF pg_catalog.has_schema_privilege(browser,schema_id,'CREATE')
      OR NOT pg_catalog.has_schema_privilege(browser,schema_id,'USAGE') THEN
    RAISE EXCEPTION 'table_privilege_repair_schema_effective_authority_changed';
   END IF;
  END LOOP;
 END LOOP;

 FOR target IN SELECT value FROM pg_catalog.jsonb_array_elements(expected->'relations') LOOP
  table_id := pg_catalog.to_regclass(target->>'name');
  SELECT c.relkind::text AS kind,pg_catalog.pg_get_userbyid(c.relowner) AS owner,
         c.relrowsecurity AS rls,c.relforcerowsecurity AS force_rls,c.relispartition AS partition
   INTO r FROM pg_catalog.pg_class c WHERE c.oid=table_id;
  IF NOT FOUND OR jsonb_build_object('kind',r.kind,'owner',r.owner,'rls',r.rls,
        'force_rls',r.force_rls,'partition',r.partition)
      IS DISTINCT FROM target-ARRAY['name','before_acl','after_acl','columns','policies','effective_before'] THEN
   RAISE EXCEPTION 'table_privilege_repair_table_authority_changed';
  END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
    'grantor',pg_catalog.pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END) COLLATE "C",
             pg_catalog.pg_get_userbyid(a.grantor) COLLATE "C",a.privilege_type COLLATE "C",a.is_grantable),'[]'::jsonb)
   INTO actual FROM pg_catalog.pg_class c
   CROSS JOIN LATERAL pg_catalog.aclexplode(coalesce(c.relacl,pg_catalog.acldefault('r',c.relowner))) a
   WHERE c.oid=table_id;
  this_phase := CASE WHEN actual=target->'before_acl' THEN 'before'
                     WHEN actual=target->'after_acl' THEN 'after' ELSE NULL END;
  IF this_phase IS NULL THEN RAISE EXCEPTION 'table_privilege_repair_table_acl_unrecognized'; END IF;
  IF phase IS NOT NULL AND phase<>this_phase THEN
   RAISE EXCEPTION 'table_privilege_repair_mixed_state';
  END IF;
  phase := this_phase;

  SELECT coalesce(jsonb_agg(jsonb_build_object('name',a.attname,'number',a.attnum,
       'acl_present',a.attacl IS NOT NULL,'acl_md5',md5(a.attacl::text)) ORDER BY a.attnum),'[]'::jsonb)
   INTO column_actual FROM pg_catalog.pg_attribute a
   WHERE a.attrelid=table_id AND a.attnum>0 AND NOT a.attisdropped;
  IF column_actual IS DISTINCT FROM target->'columns' THEN
   RAISE EXCEPTION 'table_privilege_repair_column_acl_changed';
  END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object('name',p.polname,'command',p.polcmd::text,
      'permissive',p.polpermissive,
      'roles',ARRAY(SELECT CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x) END
                     FROM unnest(p.polroles) x
                     ORDER BY (CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(x) END) COLLATE "C"),
      'using_md5',md5(pg_catalog.pg_get_expr(p.polqual,p.polrelid)),
      'check_md5',md5(pg_catalog.pg_get_expr(p.polwithcheck,p.polrelid))) ORDER BY p.polname COLLATE "C"),'[]'::jsonb)
   INTO policy_actual FROM pg_catalog.pg_policy p WHERE p.polrelid=table_id;
  IF policy_actual IS DISTINCT FROM target->'policies' THEN
   RAISE EXCEPTION 'table_privilege_repair_policy_changed';
  END IF;

  FOR effective IN SELECT value FROM jsonb_array_elements(target->'effective_before') LOOP
   IF NOT EXISTS (SELECT 1 FROM pg_catalog.pg_roles WHERE rolname=effective->>'role') THEN
    RAISE EXCEPTION 'table_privilege_repair_grantee_missing';
   END IF;
   FOREACH privilege_name IN ARRAY ARRAY['select','insert','update','delete','truncate','trigger','references','maintain'] LOOP
    expected_bool := (effective->>privilege_name)::boolean;
    IF phase='after' AND effective->>'role' IN ('anon','authenticated')
       AND privilege_name IN ('truncate','trigger','references','maintain') THEN expected_bool:=false; END IF;
    IF pg_catalog.has_table_privilege(effective->>'role',table_id,upper(privilege_name)) IS DISTINCT FROM expected_bool THEN
     RAISE EXCEPTION 'table_privilege_repair_effective_table_privilege_changed';
    END IF;
   END LOOP;
   FOREACH privilege_name IN ARRAY ARRAY['select','insert','update'] LOOP
    IF pg_catalog.has_any_column_privilege(effective->>'role',table_id,upper(privilege_name))
       IS DISTINCT FROM (effective->>('any_column_'||privilege_name))::boolean THEN
     RAISE EXCEPTION 'table_privilege_repair_effective_column_privilege_changed';
    END IF;
   END LOOP;
  END LOOP;
 END LOOP;

 -- A schema-level REVOKE cannot cancel a global default grant. Reject any new
 -- global record for either observed creator instead of claiming this is safe.
 IF EXISTS (SELECT 1 FROM pg_catalog.pg_default_acl d JOIN pg_catalog.pg_roles pr ON pr.oid=d.defaclrole
            WHERE pr.rolname IN ('postgres','supabase_admin') AND d.defaclobjtype='r' AND d.defaclnamespace=0) THEN
  RAISE EXCEPTION 'table_privilege_repair_global_table_defaults_changed';
 END IF;
 FOR target IN SELECT value FROM pg_catalog.jsonb_array_elements(expected->'defaults') LOOP
  SELECT oid INTO creator_id FROM pg_catalog.pg_roles WHERE rolname=target->>'owner';
  SELECT oid INTO schema_id FROM pg_catalog.pg_namespace WHERE nspname=target->>'namespace';
  IF creator_id IS NULL OR schema_id IS NULL OR NOT EXISTS (
     SELECT 1 FROM pg_catalog.pg_default_acl WHERE defaclrole=creator_id
      AND defaclnamespace=schema_id AND defaclobjtype='r') THEN
   RAISE EXCEPTION 'table_privilege_repair_default_record_missing';
  END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END,
    'grantor',pg_catalog.pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.pg_get_userbyid(a.grantee) END) COLLATE "C",
             pg_catalog.pg_get_userbyid(a.grantor) COLLATE "C",a.privilege_type COLLATE "C",a.is_grantable),'[]'::jsonb)
   INTO actual FROM pg_catalog.pg_default_acl d
   CROSS JOIN LATERAL pg_catalog.aclexplode(d.defaclacl) a
   WHERE d.defaclrole=creator_id AND d.defaclnamespace=schema_id AND d.defaclobjtype='r';
  IF target->>'owner'='supabase_admin' THEN
   IF actual IS DISTINCT FROM target->'before_acl' THEN
    RAISE EXCEPTION 'table_privilege_repair_provider_defaults_changed';
   END IF;
  ELSE
   this_phase := CASE WHEN actual=target->'before_acl' THEN 'before'
                      WHEN actual=target->'after_acl' THEN 'after' ELSE NULL END;
   IF this_phase IS NULL THEN RAISE EXCEPTION 'table_privilege_repair_postgres_defaults_unrecognized'; END IF;
   IF phase IS DISTINCT FROM this_phase THEN RAISE EXCEPTION 'table_privilege_repair_mixed_state'; END IF;
  END IF;
 END LOOP;
 IF phase NOT IN ('before','after') OR phase IS NULL THEN
  RAISE EXCEPTION 'table_privilege_repair_state_missing';
 END IF;
 PERFORM pg_catalog.set_config('selqiro_privilege_repair.state',phase,true);
END $guard$;

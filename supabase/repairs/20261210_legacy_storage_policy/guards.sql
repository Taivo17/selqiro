-- No writes. Expected policy JSON is inserted deterministically by the builder.
IF current_user<>'postgres'
 OR current_setting('server_version_num')::integer<170000
 OR current_setting('transaction_isolation')<>'read committed' THEN
 RAISE EXCEPTION 'legacy_storage_policy_execution_context';
END IF;
IF (SELECT count(*) FROM pg_roles WHERE rolname IN('anon','authenticated','supabase_storage_admin','postgres'))<>4
 OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN('anon','authenticated')
  AND (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)) THEN
 RAISE EXCEPTION 'legacy_storage_policy_role_shape';
END IF;
FOR item IN SELECT * FROM (VALUES
 ('storage.objects','supabase_storage_admin'),('storage.buckets','supabase_storage_admin'),
 ('public.messages','postgres'),('public.conversations','postgres'),('public.conversation_participants','postgres')
) AS x(name,owner) LOOP
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass(item.name) AND relkind='r'
  AND relpersistence='p' AND relrowsecurity AND NOT relforcerowsecurity
  AND pg_get_userbyid(relowner)=item.owner AND NOT relispartition)
 OR EXISTS(SELECT 1 FROM pg_inherits WHERE inhrelid=to_regclass(item.name) OR inhparent=to_regclass(item.name)) THEN
  RAISE EXCEPTION 'legacy_storage_policy_relation_shape';
 END IF;
 IF pg_has_role('anon',item.owner,'MEMBER') OR pg_has_role('authenticated',item.owner,'MEMBER') THEN
  RAISE EXCEPTION 'legacy_storage_policy_browser_owner_membership';
 END IF;
END LOOP;
FOR item IN SELECT t.name,r.role FROM unnest(ARRAY[
 'public.messages','public.conversations','public.conversation_participants']) t(name)
 CROSS JOIN unnest(ARRAY['anon','authenticated']) r(role) LOOP
 IF has_table_privilege(item.role,item.name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN')
 OR has_any_column_privilege(item.role,item.name,'SELECT,INSERT,UPDATE,REFERENCES') THEN
  RAISE EXCEPTION 'legacy_storage_policy_retired_table_exposure';
 END IF;
END LOOP;
IF observed->'public_fences' IS DISTINCT FROM __PUBLIC_FENCES__::jsonb THEN
 RAISE EXCEPTION 'legacy_storage_policy_retired_table_fence_drift';
END IF;
IF observed->'settings' IS DISTINCT FROM __EXPECTED_SETTINGS__::jsonb THEN
 RAISE EXCEPTION 'legacy_storage_policy_project_binding';
END IF;
IF observed->'remaining' IS DISTINCT FROM __REMAINING_POLICIES__::jsonb THEN
 RAISE EXCEPTION 'legacy_storage_policy_surviving_policy_drift';
END IF;
IF observed->'target'=__TARGET_POLICIES__::jsonb THEN
 repair_state:='before';
ELSIF observed->'target'='[]'::jsonb THEN
 repair_state:='after';
ELSE
 RAISE EXCEPTION 'legacy_storage_policy_target_drift_or_partial';
END IF;
authority_fingerprint:=encode(sha256(convert_to((observed-'target')::text,'UTF8')),'hex');
SELECT encode(sha256(convert_to(coalesce(string_agg(
 (p->>'relation')||'|'||(p->>'name')||'|'||(p->>'command')||'|'||(p->>'permissive')||'|'||
 (SELECT string_agg(r,',' ORDER BY r COLLATE "C") FROM jsonb_array_elements_text(p->'roles') r)||'|'||
 coalesce(p->>'using_sha256','NULL')||'|'||coalesce(p->>'check_sha256','NULL'),E'\n'
 ORDER BY (p->>'relation') COLLATE "C",(p->>'name') COLLATE "C"),''),'UTF8')),'hex')
INTO target_fingerprint FROM jsonb_array_elements(observed->'target') p;

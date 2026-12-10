-- Exact known definitions, narrow projection shape and live authority are prerequisites.
IF current_user<>'postgres' OR current_setting('server_version_num')::integer/10000<>17
 OR current_setting('transaction_isolation')<>'read committed' THEN
 RAISE EXCEPTION 'discovery_publication_order_execution_context';
END IF;
IF observed->'settings' IS DISTINCT FROM __EXPECTED_SETTINGS__::jsonb THEN
 RAISE EXCEPTION 'discovery_publication_order_project_binding';
END IF;
IF jsonb_array_length(observed->'installation')<>1
 OR observed#>>'{installation,0,release_fingerprint}'<>'__HISTORICAL_RELEASE__'
 OR observed#>'{installation,0,singleton}' IS DISTINCT FROM 'true'::jsonb THEN
 RAISE EXCEPTION 'discovery_publication_order_historical_installation';
END IF;
IF observed->'protected' IS DISTINCT FROM __PROTECTED_FUNCTIONS__::jsonb
 OR observed->'projection' IS DISTINCT FROM __PROJECTION_SHAPE__::jsonb
 OR observed->'triggers' IS DISTINCT FROM __EXPECTED_TRIGGERS__::jsonb THEN
 RAISE EXCEPTION 'discovery_publication_order_retained_contract_drift';
END IF;
IF observed->'target'=__BEFORE_FUNCTIONS__::jsonb THEN
 repair_state:='before';
ELSIF observed->'target'=__AFTER_FUNCTIONS__::jsonb THEN
 repair_state:='after';
ELSE
 RAISE EXCEPTION 'discovery_publication_order_target_drift_or_partial';
END IF;
FOR item IN SELECT name FROM (VALUES('discovery_private.offers'),('discovery_private.installation'),
 ('public.horse_offers'),('offer_location_private.horse_locations'),('offer_location_private.command_locations'),
 ('listing_publication_private.hosted_preview_settings')) x(name) LOOP
 IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid=to_regclass(item.name) AND relkind='r'
   AND relpersistence='p' AND pg_get_userbyid(relowner)='postgres' AND NOT relispartition)
  OR EXISTS(SELECT 1 FROM pg_inherits WHERE inhrelid=to_regclass(item.name) OR inhparent=to_regclass(item.name)) THEN
  RAISE EXCEPTION 'discovery_publication_order_relation_shape';
 END IF;
END LOOP;
IF NOT EXISTS(SELECT 1 FROM pg_class WHERE oid='discovery_private.offers'::regclass
  AND relrowsecurity AND NOT relforcerowsecurity)
 OR EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='discovery_private.offers'::regclass AND NOT tgisinternal)
 OR EXISTS(SELECT 1 FROM pg_rewrite WHERE ev_class='discovery_private.offers'::regclass) THEN
 RAISE EXCEPTION 'discovery_publication_order_projection_write_authority';
END IF;
IF (SELECT count(*) FROM pg_roles WHERE rolname IN('postgres','anon','authenticated','service_role'))<>4
 OR EXISTS(SELECT 1 FROM pg_roles WHERE rolname IN('anon','authenticated')
  AND (rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb)) THEN
 RAISE EXCEPTION 'discovery_publication_order_role_shape';
END IF;
FOR item IN SELECT r.role FROM unnest(ARRAY['anon','authenticated','service_role']) r(role) LOOP
 IF has_schema_privilege(item.role,'discovery_private','USAGE,CREATE')
  OR has_schema_privilege(item.role,'discovery_geo_private','USAGE,CREATE')
  OR has_table_privilege(item.role,'discovery_private.offers','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN')
  OR has_any_column_privilege(item.role,'discovery_private.offers','SELECT,INSERT,UPDATE,REFERENCES')
  OR EXISTS(SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
   WHERE n.nspname='discovery_private' AND has_function_privilege(item.role,p.oid,'EXECUTE'))
  OR pg_has_role(item.role,'postgres','MEMBER') THEN
  RAISE EXCEPTION 'discovery_publication_order_private_exposure';
 END IF;
END LOOP;
authority_fingerprint:=encode(sha256(convert_to((observed-'target')::text,'UTF8')),'hex');
SELECT encode(sha256(convert_to(string_agg((f->>'signature')||'|'||(f->>'definition_sha256'),E'\n'
 ORDER BY (f->>'signature') COLLATE "C"),'UTF8')),'hex') INTO target_fingerprint
 FROM jsonb_array_elements(observed->'target') f;

-- Read-only guard fragment. Registered GUC metadata, never a custom-setting
-- placeholder, determines one expected extension owner before any DDL.
-- Source semantics: supabase/supautils f5f96758c728d88a61d8eb6f860f966745ee49b9,
-- src/extensions.c, src/pg_prelude.h, src/privileged_extensions.c and src/utils.c.
SELECT coalesce(jsonb_agg(jsonb_build_object('name',name,'context',context,
 'type',vartype,'value',setting) ORDER BY name),'[]'::jsonb) INTO v_cube_settings
FROM pg_catalog.pg_settings WHERE name=ANY(ARRAY[
 'supautils.privileged_extensions','supautils.privileged_role',
 'supautils.superuser','supautils.privileged_extensions_superuser',
 'supautils.extensions_parameter_overrides','supautils.extension_custom_scripts_path',
 'supautils.privileged_extensions_custom_scripts_path',
 'supautils.default_extension_install_schema','supautils.restrict_extension_versions',
 'supautils.version']);
SELECT EXISTS(SELECT 1 FROM pg_catalog.pg_settings WHERE name LIKE 'supautils.%') INTO v_cube_provider_loaded;
SELECT oid,rolsuper INTO STRICT v_cube_caller_oid,v_cube_caller_super FROM pg_roles WHERE rolname=current_user;
SELECT rolname INTO v_cube_bootstrap_name FROM pg_roles WHERE oid=10 AND rolsuper;
IF v_cube_bootstrap_name IS NULL OR v_cube_bootstrap_name !~ '^[a-z_][a-z0-9_]{0,62}$'
 OR (v_cube_caller_super AND v_cube_caller_oid<>10) THEN
 RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
END IF;
v_cube_owner_oid:=v_cube_caller_oid;
v_cube_mode:='caller';
v_cube_privileged:=false;
v_cube_allowed:=false;
-- Supautils warn removes VERSION before privilege elevation and uses this
-- control-file default. Bind the observation for every stage, including off.
SELECT default_version INTO v_cube_default_version
 FROM pg_catalog.pg_available_extensions WHERE name='cube';
IF v_cube_provider_loaded THEN
 IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(v_cube_settings) x WHERE x->>'name'='supautils.privileged_extensions')
  OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(v_cube_settings) x WHERE x->>'name'='supautils.privileged_role')
  OR NOT EXISTS(SELECT 1 FROM jsonb_array_elements(v_cube_settings) x WHERE x->>'name' IN('supautils.superuser','supautils.privileged_extensions_superuser')) THEN
  RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
 END IF;
 FOR v_item IN SELECT value FROM jsonb_array_elements(v_cube_settings) LOOP
  IF octet_length(coalesce(v_item->>'value',''))>65536 OR
   (CASE v_item->>'name'
    WHEN 'supautils.version' THEN v_item->>'context'<>'internal' OR v_item->>'type'<>'string'
    WHEN 'supautils.default_extension_install_schema' THEN v_item->>'context'<>'superuser' OR v_item->>'type'<>'string'
    WHEN 'supautils.restrict_extension_versions' THEN v_item->>'context'<>'superuser' OR v_item->>'type'<>'enum'
    ELSE v_item->>'context'<>'sighup' OR v_item->>'type'<>'string'
   END) THEN
   RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
  END IF;
 END LOOP;
 -- Current and deprecated aliases use the same provider pointer. Conflicting
 -- observations are not resolved by guessing which spelling takes priority.
 IF (SELECT count(DISTINCT coalesce(x->>'value','')) FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name' IN('supautils.superuser','supautils.privileged_extensions_superuser'))<>1
  OR (SELECT count(DISTINCT coalesce(x->>'value','')) FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name' IN('supautils.extension_custom_scripts_path','supautils.privileged_extensions_custom_scripts_path'))>1 THEN
  RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
 END IF;
 SELECT nullif(x->>'value','') INTO v_cube_superuser FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name' IN('supautils.superuser','supautils.privileged_extensions_superuser') LIMIT 1;
 IF v_cube_superuser IS NOT NULL AND NOT EXISTS(SELECT 1 FROM pg_roles
  WHERE rolname=v_cube_superuser AND oid=10 AND rolsuper) THEN
  RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
 END IF;
 SELECT nullif(x->>'value','') INTO v_cube_privileged_role FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name'='supautils.privileged_role';
 IF v_cube_privileged_role IS NOT NULL THEN
  SELECT oid INTO v_cube_privileged_oid FROM pg_roles WHERE rolname=v_cube_privileged_role;
  IF v_cube_privileged_oid IS NULL THEN
   RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
  END IF;
  v_cube_privileged:=pg_has_role(current_user,v_cube_privileged_oid,'USAGE');
 END IF;
 SELECT regexp_replace(coalesce(x->>'value',''),'^[[:space:]]+|[[:space:]]+$','','g') INTO v_cube_allowlist
  FROM jsonb_array_elements(v_cube_settings) x WHERE x->>'name'='supautils.privileged_extensions';
 -- Only unquoted, exact lower-case extension names are supported. Wildcards,
 -- quoted names or a malformed list stop before DDL rather than approximate
 -- Supautils' SplitIdentifierString and prefix matching.
 IF octet_length(v_cube_allowlist)>16384 OR (v_cube_allowlist<>'' AND
  v_cube_allowlist !~ '^[a-z_][a-z0-9_-]*([[:space:]]*,[[:space:]]*[a-z_][a-z0-9_-]*)*$') THEN
  RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
 END IF;
 v_cube_allowed:='cube'=ANY(regexp_split_to_array(v_cube_allowlist,'[[:space:]]*,[[:space:]]*'));
 SELECT nullif(x->>'value','') INTO v_cube_override_text FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name'='supautils.extensions_parameter_overrides';
 IF v_cube_override_text IS NOT NULL THEN
  BEGIN
   v_cube_overrides:=v_cube_override_text::jsonb;
  EXCEPTION WHEN invalid_text_representation THEN
   RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
  END;
  IF jsonb_typeof(v_cube_overrides)<>'object' OR v_cube_overrides?'cube' THEN
   RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
  END IF;
 END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name'='supautils.restrict_extension_versions' AND coalesce(x->>'value','') NOT IN('off','warn')) THEN
  RAISE EXCEPTION 'discovery_location_release_cube_configuration_unrecognized';
 END IF;
 -- A warning is not version pinning: the provider removes the explicit option
 -- before delegation. Accept that path only when its actual default is 1.5.
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(v_cube_settings) x
  WHERE x->>'name'='supautils.restrict_extension_versions' AND x->>'value'='warn')
  AND v_cube_default_version IS DISTINCT FROM '1.5' THEN
  RAISE EXCEPTION 'discovery_location_release_cube_default_version_unrecognized';
 END IF;
 IF v_cube_allowed AND (v_cube_privileged OR v_cube_caller_super) AND v_cube_caller_oid<>10 THEN
  v_cube_owner_oid:=10;
  v_cube_mode:='supautils_bootstrap';
 END IF;
END IF;
-- The standard native trusted-extension path and the recognized delegated
-- path both retain the same 40 bootstrap-owned C members. Provider scripts
-- are fingerprinted, not assumed harmless: exact post-DDL checks still apply.
v_cube_configuration:=jsonb_build_object('registered_settings',v_cube_settings,
 'provider_registered',v_cube_provider_loaded,'caller_oid',v_cube_caller_oid::bigint,
 'caller_superuser',v_cube_caller_super,'privileged_role_member',v_cube_privileged,
 'cube_allowlisted',v_cube_allowed,'bootstrap_name',v_cube_bootstrap_name,'bootstrap_oid',10,
 'cube_control_default_version',v_cube_default_version);
v_cube_context:=jsonb_build_object('mode',v_cube_mode,
 'extension_owner',(SELECT rolname FROM pg_roles WHERE oid=v_cube_owner_oid),
 'extension_owner_oid',v_cube_owner_oid::bigint,'member_owner_oid',10,
 'configuration_fingerprint',encode(sha256(convert_to(v_cube_configuration::text,'UTF8')),'hex'));
v_authority_hash:=encode(sha256(convert_to(jsonb_build_object(
 'catalog',v_authority,'cube_installation',v_cube_context)::text,'UTF8')),'hex');

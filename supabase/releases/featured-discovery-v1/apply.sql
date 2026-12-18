BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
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
DO $featured_lock$ BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-featured-discovery-release-v1',0));
END; $featured_lock$;
DO $featured_guard$ DECLARE observed text; BEGIN
 SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') INTO observed FROM (
WITH dependencies AS (
-- Metadata only: retained authority and declared columns. No application rows.
WITH wanted(signature) AS (VALUES
 ('account_lifecycle_private.account_is_available(uuid)'),
 ('auth.role()'),
 ('auth.uid()'),
 ('discovery_private.admit()'),
 ('discovery_private.card(text, text)'),
 ('discovery_private.country_box(text, text)'),
 ('discovery_private.country_code(text)'),
 ('discovery_private.eligible(text, text, jsonb, uuid)'),
 ('discovery_private.filters(text, jsonb)'),
 ('discovery_private.metres(double precision)'),
 ('discovery_private.refresh(text, text)'),
 ('discovery_private.refresh_binding()'),
 ('discovery_private.refresh_source()'),
 ('discovery_private.search(text, text, uuid, jsonb, integer, jsonb)'),
 ('discovery_private.space_key(text, text)'),
 ('discovery_private.sphere_point(text, text, double precision, double precision)'),
 ('horse_publication_private.is_public(uuid)'),
 ('jobs_private.is_public(public.jobs)'),
 ('jobs_private.public_fields(public.jobs)'),
 ('jobs_private.visible_to_viewer(uuid)'),
 ('public.listing_actor_uid_hosted_v1()'),
 ('public.search_public_jobs_location_v1(text, uuid, jsonb, integer, jsonb)'),
 ('public.search_public_marketplace_location_v1(text, uuid, jsonb, integer, jsonb)'),
 ('public.search_public_services_location_v1(text, uuid, jsonb, integer, jsonb)'),
 ('service_publication_private.is_public(uuid)'),
 ('service_publication_private.public_fields(public.services)'),
 ('service_publication_private.visible_to_viewer(uuid)'),
 ('extensions.hmac(bytea,bytea,text)'),
 ('extensions.hmac(text,text,text)'),
 ('extensions.gen_random_bytes(integer)')
), required_columns(relation,name) AS (VALUES
 ('discovery_private.centers','country_code'),
 ('discovery_private.centers','id'),
 ('discovery_private.centers','location'),
 ('discovery_private.centers','location_hash'),
 ('discovery_private.countries','code'),
 ('discovery_private.offers','country_code'),
 ('discovery_private.offers','identity_id'),
 ('discovery_private.offers','kind'),
 ('discovery_private.offers','offer_id'),
 ('discovery_private.offers','point'),
 ('discovery_private.offers','precision'),
 ('discovery_private.offers','scope'),
 ('discovery_private.offers','sort_at'),
 ('public.admin_users','is_active'),
 ('public.admin_users','user_id'),
 ('public.profiles','active_identity_id'),
 ('public.profiles','id')
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',w.signature,'owner',pg_get_userbyid(p.proowner),
  'definition_sha256',CASE WHEN p.prokind='f' THEN encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') END)
  ORDER BY w.signature COLLATE "C") FROM wanted w LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,'type',format_type(a.atttypid,a.atttypmod))
  ORDER BY w.relation COLLATE "C",w.name COLLATE "C") FROM required_columns w LEFT JOIN pg_attribute a
  ON a.attrelid=to_regclass(w.relation) AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'unexpected_overloads',(SELECT coalesce(jsonb_agg(n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'
  ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",oidvectortypes(p.proargtypes) COLLATE "C"),'[]'::jsonb)
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE EXISTS(SELECT 1 FROM wanted w WHERE split_part(w.signature,'(',1)=n.nspname||'.'||p.proname)
   AND NOT EXISTS(SELECT 1 FROM wanted w WHERE p.oid=to_regprocedure(w.signature)))
) AS result
), featured AS (
-- Exact featured schema and public API metadata. No grants, user rows, signing
-- keys or impression records are read.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='featured_discovery_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='featured_discovery_private' OR
  (n.nspname='public' AND p.proname LIKE '%featured%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex'),
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'view_definition_sha256',CASE WHEN relkind IN('v','m') THEN encode(sha256(convert_to(pg_get_viewdef(r.oid,true),'UTF8')),'hex') END,
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault('r',relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT count(*) FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal)) ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN'),
   'columns',has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES')) ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'capture_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C",t.tgname COLLATE "C"),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'featured_discovery_private' AND t.tgname LIKE 'featured_%'),
 'extra_types',(SELECT count(*) FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0)
) AS result
) SELECT jsonb_build_object('dependencies',dependencies.result,'featured',featured.result) AS result FROM dependencies,featured
 ) q;
 IF observed IS DISTINCT FROM '0633f4d55b607fc9870ec1a5fad10ba63e779774b86fe5c9b32267abeae61ad3' THEN
  RAISE EXCEPTION 'FEATURED_INSTALLATION_BASELINE_CHANGED' USING ERRCODE='55000'; END IF;
END; $featured_guard$;

-- Additive, empty authority. This release offers explicit administrative TEST
-- activation only; it neither migrates legacy boosts nor enables paid purchase.
CREATE SCHEMA featured_discovery_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA featured_discovery_private FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA featured_discovery_private REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

CREATE FUNCTION featured_discovery_private.valid_ref(p_kind text,p_id text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT coalesce(CASE WHEN p_kind='listing' THEN
  p_id ~ '^[1-9][0-9]{0,18}$' AND (length(p_id)<19 OR p_id COLLATE "C"<='9223372036854775807' COLLATE "C")
 WHEN p_kind IN ('horse_offer','service','job') THEN
  p_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND p_id<>'00000000-0000-0000-0000-000000000000' ELSE false END,false)
$fn$;

CREATE TABLE featured_discovery_private.entitlements (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 kind text COLLATE "C" NOT NULL,
 offer_id text COLLATE "C" NOT NULL,
 identity_id uuid NOT NULL CHECK(identity_id<>'00000000-0000-0000-0000-000000000000'::uuid),
 country_code text NOT NULL REFERENCES discovery_private.countries(code),
 source text NOT NULL DEFAULT 'test' CHECK(source='test'),
 starts_at timestamptz NOT NULL CHECK(isfinite(starts_at)),
 ends_at timestamptz NOT NULL CHECK(isfinite(ends_at) AND ends_at>starts_at),
 operation_key uuid NOT NULL UNIQUE CHECK(operation_key<>'00000000-0000-0000-0000-000000000000'::uuid),
 reason text NOT NULL CHECK(reason=btrim(reason) AND length(reason) BETWEEN 1 AND 1000),
 created_by_user_id uuid NOT NULL CHECK(created_by_user_id<>'00000000-0000-0000-0000-000000000000'::uuid),
 created_at timestamptz NOT NULL DEFAULT statement_timestamp() CHECK(isfinite(created_at)),
 revoked_at timestamptz CHECK(isfinite(revoked_at)),
 revoked_by_user_id uuid CHECK(revoked_by_user_id<>'00000000-0000-0000-0000-000000000000'::uuid),
 revoked_reason text CHECK(revoked_reason=btrim(revoked_reason) AND length(revoked_reason) BETWEEN 1 AND 1000),
 CHECK(featured_discovery_private.valid_ref(kind,offer_id)),
 CHECK((revoked_at IS NULL AND revoked_by_user_id IS NULL AND revoked_reason IS NULL)
  OR (revoked_at IS NOT NULL AND revoked_by_user_id IS NOT NULL AND revoked_reason IS NOT NULL))
);
ALTER TABLE featured_discovery_private.entitlements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE featured_discovery_private.entitlements FROM PUBLIC,anon,authenticated,service_role;
CREATE INDEX featured_entitlement_current_offer ON featured_discovery_private.entitlements(country_code,kind,offer_id,identity_id,ends_at)
 WHERE revoked_at IS NULL;
COMMENT ON TABLE featured_discovery_private.entitlements IS
 'Server-authorized test grants only. Legacy listing flags/boost rows, browser data, and an unconfirmed payment never confer eligibility.';

CREATE FUNCTION featured_discovery_private.protect_entitlement()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN
 IF (to_jsonb(NEW)-ARRAY['revoked_at','revoked_by_user_id','revoked_reason'])
   IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['revoked_at','revoked_by_user_id','revoked_reason'])
  OR (OLD.revoked_at IS NOT NULL AND NEW IS DISTINCT FROM OLD) THEN
  RAISE EXCEPTION 'FEATURED_ENTITLEMENT_IMMUTABLE' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END $fn$;
CREATE TRIGGER featured_entitlement_immutable BEFORE UPDATE ON featured_discovery_private.entitlements
 FOR EACH ROW EXECUTE FUNCTION featured_discovery_private.protect_entitlement();
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA featured_discovery_private FROM PUBLIC,anon,authenticated,service_role;

-- Share the existing public discovery filters and live publication/privacy
-- predicates. The featured order never changes ordinary search functions.
CREATE FUNCTION featured_discovery_private.read_context(p_scope text,p_country_code text,p_center_id uuid,p_filters jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE f jsonb;v_view text;v_actor uuid:=public.listing_actor_uid_hosted_v1();v_identity uuid;v_center_hash text;
BEGIN
 IF p_country_code IS NULL OR NOT EXISTS(SELECT 1 FROM discovery_private.countries WHERE code=p_country_code) THEN
  RAISE EXCEPTION 'FEATURED_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 f:=discovery_private.filters(p_scope,p_filters);
 v_view:=CASE WHEN p_scope='jobs' THEN f->>'view' ELSE 'local' END;
 IF v_view='remote' AND p_center_id IS NOT NULL THEN
  RAISE EXCEPTION 'FEATURED_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 IF p_center_id IS NOT NULL THEN
  SELECT encode(location_hash,'hex') INTO v_center_hash FROM discovery_private.centers
   WHERE id=p_center_id AND country_code=p_country_code;
  IF NOT FOUND THEN RAISE EXCEPTION 'DISCOVERY_CENTER_NOT_FOUND' USING ERRCODE='22023'; END IF;
 END IF;
 IF v_actor IS NOT NULL THEN SELECT active_identity_id INTO v_identity FROM public.profiles WHERE id=v_actor; END IF;
 RETURN jsonb_build_object('scope',p_scope,'country_code',p_country_code,'center_id',p_center_id,'view',v_view,'filters',f,
  'viewer_user_id',v_actor,'viewer_identity_id',v_identity,'center_hash',v_center_hash);
END $fn$;

CREATE FUNCTION featured_discovery_private.eligible_offer(p_kind text,p_offer_id text,p_identity_id uuid,p_country text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE o discovery_private.offers%ROWTYPE;v_actor uuid:=public.listing_actor_uid_hosted_v1();
BEGIN
 IF NOT featured_discovery_private.valid_ref(p_kind,p_offer_id) THEN RETURN false; END IF;
 SELECT * INTO o FROM discovery_private.offers WHERE kind=p_kind AND offer_id=p_offer_id
  AND identity_id=p_identity_id AND country_code=p_country;
 IF NOT FOUND THEN RETURN false; END IF;
 RETURN discovery_private.eligible(o.kind,o.offer_id,discovery_private.filters(o.scope,'{}'::jsonb),v_actor)
  OR (o.kind='job' AND discovery_private.eligible(o.kind,o.offer_id,
   discovery_private.filters('jobs','{"view":"remote"}'::jsonb),v_actor));
END $fn$;

-- Only private callers pass a context produced by read_context. A caller may
-- narrow by exact canonical refs, but cannot supply visibility or entitlement.
CREATE FUNCTION featured_discovery_private.visible_entitlements(p_context jsonb,p_offer_refs jsonb DEFAULT NULL)
RETURNS TABLE(entitlement_id uuid,kind text,id text,identity_id uuid,country_code text,featured_until timestamptz,
 distance_m double precision,location_precision text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC'
 SET plan_cache_mode='force_custom_plan' AS $fn$
DECLARE v_center_id uuid:=(p_context->>'center_id')::uuid;v_point discovery_geo_private.cube;v_box discovery_geo_private.cube;
BEGIN
 IF v_center_id IS NOT NULL THEN
  SELECT discovery_private.sphere_point(p_context->>'country_code',p_context->>'scope',
   (c.location->>'latitude')::double precision,(c.location->>'longitude')::double precision)
   INTO v_point FROM discovery_private.centers c WHERE c.id=v_center_id AND c.country_code=p_context->>'country_code'
    AND encode(c.location_hash,'hex')=p_context->>'center_hash';
  IF NOT FOUND THEN RAISE EXCEPTION 'DISCOVERY_CENTER_NOT_FOUND' USING ERRCODE='22023'; END IF;
  v_box:=discovery_private.country_box(p_context->>'country_code',p_context->>'scope');
 END IF;
 RETURN QUERY
 SELECT DISTINCT ON(o.kind,o.offer_id) e.id,o.kind,o.offer_id,o.identity_id,o.country_code,e.ends_at,
  CASE WHEN v_center_id IS NULL THEN NULL::double precision
   ELSE discovery_private.metres(o.point OPERATOR(discovery_geo_private.<->) v_point) END,o.precision
 FROM featured_discovery_private.entitlements e JOIN discovery_private.offers o
  ON o.kind=e.kind AND o.offer_id=e.offer_id AND o.identity_id=e.identity_id AND o.country_code=e.country_code
 WHERE o.scope=p_context->>'scope' AND o.country_code=p_context->>'country_code'
  AND e.source='test' AND e.revoked_at IS NULL AND e.starts_at<=statement_timestamp() AND e.ends_at>statement_timestamp()
  AND (v_center_id IS NULL OR (o.point IS NOT NULL AND o.point OPERATOR(discovery_geo_private.<@) v_box))
  AND (p_offer_refs IS NULL OR EXISTS(SELECT 1 FROM jsonb_array_elements(p_offer_refs) ref
   WHERE ref->>'kind'=o.kind AND ref->>'id'=o.offer_id))
  AND discovery_private.eligible(o.kind,o.offer_id,p_context->'filters',(p_context->>'viewer_user_id')::uuid)
 ORDER BY o.kind,o.offer_id,e.ends_at DESC,e.id;
END $fn$;

CREATE FUNCTION public.search_public_featured_discovery_v1(p_scope text,p_country_code text,p_center_id uuid,
 p_filters jsonb,p_visit_seed uuid,p_result_limit integer DEFAULT 15,p_cursor jsonb DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
DECLARE ctx jsonb;v_context text;v_rank text;v_kind text;v_id text;result jsonb;
BEGIN
 IF p_visit_seed IS NULL OR p_visit_seed='00000000-0000-0000-0000-000000000000'::uuid
  OR p_result_limit IS NULL OR p_result_limit NOT BETWEEN 1 AND 30 THEN
  RAISE EXCEPTION 'FEATURED_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 ctx:=featured_discovery_private.read_context(p_scope,p_country_code,p_center_id,p_filters);
 v_context:=encode(sha256(convert_to(jsonb_build_object('version',1,'context',ctx,'seed',p_visit_seed,'limit',p_result_limit)::text,'UTF8')),'hex');
 IF p_cursor IS NOT NULL THEN
  IF jsonb_typeof(p_cursor) IS DISTINCT FROM 'object' OR octet_length(p_cursor::text)>4096
   OR (SELECT count(*) FROM jsonb_object_keys(p_cursor))<>5
   OR EXISTS(SELECT 1 FROM jsonb_object_keys(p_cursor) k WHERE k NOT IN ('version','context','rank','kind','id'))
   OR p_cursor->'version' IS DISTINCT FROM '1'::jsonb OR p_cursor->>'context' IS DISTINCT FROM v_context
   OR jsonb_typeof(p_cursor->'rank') IS DISTINCT FROM 'string' OR p_cursor->>'rank'!~'^[0-9a-f]{64}$'
   OR jsonb_typeof(p_cursor->'kind') IS DISTINCT FROM 'string' OR jsonb_typeof(p_cursor->'id') IS DISTINCT FROM 'string'
   OR NOT featured_discovery_private.valid_ref(p_cursor->>'kind',p_cursor->>'id')
   OR NOT ((p_scope='marketplace' AND p_cursor->>'kind' IN ('listing','horse_offer'))
    OR (p_scope='services' AND p_cursor->>'kind'='service') OR (p_scope='jobs' AND p_cursor->>'kind'='job')) THEN
   RAISE EXCEPTION 'FEATURED_CURSOR_INVALID' USING ERRCODE='22023'; END IF;
  v_rank:=p_cursor->>'rank';v_kind:=p_cursor->>'kind';v_id:=p_cursor->>'id';
  IF v_rank IS DISTINCT FROM encode(sha256(convert_to(p_visit_seed::text||':'||v_kind||':'||v_id,'UTF8')),'hex') THEN
   RAISE EXCEPTION 'FEATURED_CURSOR_INVALID' USING ERRCODE='22023'; END IF;
 END IF;
 WITH eligible AS MATERIALIZED (
  SELECT e.*,encode(sha256(convert_to(p_visit_seed::text||':'||e.kind||':'||e.id,'UTF8')),'hex') COLLATE "C" AS rank
   FROM featured_discovery_private.visible_entitlements(ctx) e
 ), selected AS MATERIALIZED (
  SELECT * FROM eligible WHERE p_cursor IS NULL OR (rank,kind COLLATE "C",id COLLATE "C")>(v_rank COLLATE "C",v_kind COLLATE "C",v_id COLLATE "C")
   ORDER BY rank,kind COLLATE "C",id COLLATE "C" LIMIT p_result_limit+1
 ), page AS MATERIALIZED (
  SELECT * FROM selected ORDER BY rank,kind COLLATE "C",id COLLATE "C" LIMIT p_result_limit
 ), last_row AS (SELECT * FROM page ORDER BY rank DESC,kind COLLATE "C" DESC,id COLLATE "C" DESC LIMIT 1)
 SELECT jsonb_build_object('schema_version',1,'scope',p_scope,'country_code',p_country_code,'center_id',p_center_id,
  'view',ctx->>'view','visit_seed',p_visit_seed,'result_limit',p_result_limit,'total_count',(SELECT count(*) FROM eligible),
  'items',coalesce((SELECT jsonb_agg(jsonb_build_object('card',discovery_private.card(kind,id),
   'distance_m',distance_m,'location_precision',location_precision,'featured_until',featured_until,
   'impression_token',featured_discovery_private.issue_impression_token(entitlement_id,p_visit_seed,ctx))
   ORDER BY rank,kind COLLATE "C",id COLLATE "C") FROM page),'[]'::jsonb),
  'has_more',(SELECT count(*) FROM selected)>p_result_limit,
  'next_cursor',CASE WHEN (SELECT count(*) FROM selected)>p_result_limit THEN
   (SELECT jsonb_build_object('version',1,'context',v_context,'rank',rank,'kind',kind,'id',id) FROM last_row) END,
  'read_at',statement_timestamp()) INTO result;
 RETURN result;
END $fn$;

CREATE FUNCTION public.get_public_featured_discovery_status_v1(p_scope text,p_country_code text,p_center_id uuid,
 p_filters jsonb,p_offer_refs jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
DECLARE ctx jsonb;r jsonb;result jsonb;
BEGIN
 ctx:=featured_discovery_private.read_context(p_scope,p_country_code,p_center_id,p_filters);
 IF p_offer_refs IS NULL OR jsonb_typeof(p_offer_refs) IS DISTINCT FROM 'array'
  OR jsonb_array_length(p_offer_refs)>60 OR octet_length(p_offer_refs::text)>16384 THEN
  RAISE EXCEPTION 'FEATURED_STATUS_INVALID' USING ERRCODE='22023'; END IF;
 FOR r IN SELECT value FROM jsonb_array_elements(p_offer_refs) LOOP
  IF jsonb_typeof(r) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(r))<>2
   OR NOT (r ? 'kind' AND r ? 'id') OR jsonb_typeof(r->'kind') IS DISTINCT FROM 'string'
   OR jsonb_typeof(r->'id') IS DISTINCT FROM 'string' OR NOT featured_discovery_private.valid_ref(r->>'kind',r->>'id')
   OR NOT ((p_scope='marketplace' AND r->>'kind' IN ('listing','horse_offer'))
    OR (p_scope='services' AND r->>'kind'='service') OR (p_scope='jobs' AND r->>'kind'='job')) THEN
   RAISE EXCEPTION 'FEATURED_STATUS_INVALID' USING ERRCODE='22023'; END IF;
 END LOOP;
 IF (SELECT count(*) FROM jsonb_array_elements(p_offer_refs))<>(SELECT count(DISTINCT value) FROM jsonb_array_elements(p_offer_refs)) THEN
  RAISE EXCEPTION 'FEATURED_STATUS_INVALID' USING ERRCODE='22023'; END IF;
 SELECT jsonb_build_object('schema_version',1,'scope',p_scope,'country_code',p_country_code,'center_id',p_center_id,
  'view',ctx->>'view','items',coalesce(jsonb_agg(jsonb_build_object('kind',kind,'id',id,'featured_until',featured_until)
   ORDER BY kind COLLATE "C",id COLLATE "C"),'[]'::jsonb),'read_at',statement_timestamp()) INTO result
 FROM featured_discovery_private.visible_entitlements(ctx,p_offer_refs);
 RETURN result;
END $fn$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA featured_discovery_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.search_public_featured_discovery_v1(text,text,uuid,jsonb,uuid,integer,jsonb),
 public.get_public_featured_discovery_status_v1(text,text,uuid,jsonb,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.search_public_featured_discovery_v1(text,text,uuid,jsonb,uuid,integer,jsonb),
 public.get_public_featured_discovery_status_v1(text,text,uuid,jsonb,jsonb) TO anon,authenticated;

-- Explicit, audited TEST entitlements only. This module has no price, default
-- campaign duration, payment provider, Energy mutation or automatic content seed.
-- Install after 01_schema.sql/readers defines entitlements and eligible_offer.
CREATE TABLE featured_discovery_private.test_commands (
 operation_key uuid PRIMARY KEY CHECK (operation_key <> '00000000-0000-0000-0000-000000000000'::uuid),
 command text NOT NULL CHECK (command IN ('grant','revoke')),
 entitlement_id uuid NOT NULL REFERENCES featured_discovery_private.entitlements(id),
 admin_user_id uuid NOT NULL,
 reason text NOT NULL CHECK (reason = btrim(reason) AND char_length(reason) BETWEEN 1 AND 1000),
 created_at timestamptz NOT NULL DEFAULT statement_timestamp()
);
REVOKE ALL ON featured_discovery_private.test_commands FROM PUBLIC, anon, authenticated, service_role;
ALTER TABLE featured_discovery_private.test_commands ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION featured_discovery_private.immutable_test_command()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog AS $fn$
BEGIN
 RAISE EXCEPTION 'FEATURED_TEST_AUDIT_IMMUTABLE' USING ERRCODE = '55000';
END;
$fn$;
REVOKE ALL ON FUNCTION featured_discovery_private.immutable_test_command()
 FROM PUBLIC, anon, authenticated, service_role;
CREATE TRIGGER featured_test_command_immutable BEFORE UPDATE OR DELETE
 ON featured_discovery_private.test_commands FOR EACH ROW
 EXECUTE FUNCTION featured_discovery_private.immutable_test_command();

CREATE FUNCTION featured_discovery_private.require_test_admin(p_admin_user_id uuid,p_lock boolean DEFAULT true)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $fn$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' OR p_admin_user_id IS NULL THEN
  RAISE EXCEPTION 'FEATURED_TEST_FORBIDDEN' USING ERRCODE = '42501';
 END IF;
 -- Service-role execution alone cannot invent the administrator in the audit.
 -- Lock the current admin membership before the test entitlement mutation.
 IF p_lock THEN
  PERFORM 1 FROM public.admin_users a WHERE a.user_id = p_admin_user_id AND a.is_active FOR SHARE;
 ELSE
  PERFORM 1 FROM public.admin_users a WHERE a.user_id = p_admin_user_id AND a.is_active;
 END IF;
 IF NOT FOUND OR NOT account_lifecycle_private.account_is_available(p_admin_user_id) THEN
  RAISE EXCEPTION 'FEATURED_TEST_FORBIDDEN' USING ERRCODE = '42501';
 END IF;
END;
$fn$;
REVOKE ALL ON FUNCTION featured_discovery_private.require_test_admin(uuid,boolean)
 FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION featured_discovery_private.test_receipt(p_operation_key uuid,p_outcome text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog SET TimeZone = 'UTC' AS $fn$
 SELECT jsonb_build_object(
  'contract','featured-test-v1','outcome',p_outcome,
  'operation_key',c.operation_key,'command',c.command,
  'entitlement_id',e.id,'source',e.source,'kind',e.kind,'offer_id',e.offer_id,
  'identity_id',e.identity_id,'country_code',e.country_code,
  'starts_at',e.starts_at,'ends_at',e.ends_at,'revoked_at',e.revoked_at,
  'state',CASE WHEN e.revoked_at IS NOT NULL THEN 'revoked'
    WHEN e.ends_at <= statement_timestamp() THEN 'expired'
    WHEN e.starts_at > statement_timestamp() THEN 'scheduled' ELSE 'active' END)
 FROM featured_discovery_private.test_commands c
 JOIN featured_discovery_private.entitlements e ON e.id = c.entitlement_id
 WHERE c.operation_key = p_operation_key AND e.source = 'test';
$fn$;
REVOKE ALL ON FUNCTION featured_discovery_private.test_receipt(uuid,text)
 FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.grant_featured_test_entitlement_v1(
 p_admin_user_id uuid,p_operation_key uuid,p_kind text,p_offer_id text,p_identity_id uuid,
 p_country_code text,p_starts_at timestamptz,p_ends_at timestamptz,p_reason text
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $fn$
DECLARE
 v_command featured_discovery_private.test_commands%rowtype;
 v_entitlement featured_discovery_private.entitlements%rowtype;
 v_reason text := btrim(p_reason);
BEGIN
 PERFORM featured_discovery_private.require_test_admin(p_admin_user_id);
 IF p_operation_key IS NULL OR p_operation_key = '00000000-0000-0000-0000-000000000000'::uuid
   OR p_kind IS NULL OR p_kind NOT IN ('listing','horse_offer','service','job')
   OR p_offer_id IS NULL OR p_offer_id <> btrim(p_offer_id) OR char_length(p_offer_id) NOT BETWEEN 1 AND 80
   OR p_identity_id IS NULL OR p_identity_id = '00000000-0000-0000-0000-000000000000'::uuid
   OR p_country_code IS NULL OR p_country_code !~ '^[A-Z]{2}$'
   OR p_starts_at IS NULL OR NOT isfinite(p_starts_at)
   OR p_ends_at IS NULL OR NOT isfinite(p_ends_at) OR p_starts_at >= p_ends_at
   OR v_reason IS NULL OR char_length(v_reason) NOT BETWEEN 1 AND 1000 THEN
  RAISE EXCEPTION 'FEATURED_TEST_INPUT_INVALID' USING ERRCODE = '22023';
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('featured-test-command:' || p_operation_key::text,0));
 SELECT * INTO v_command FROM featured_discovery_private.test_commands WHERE operation_key = p_operation_key;
 IF FOUND THEN
  SELECT * INTO v_entitlement FROM featured_discovery_private.entitlements WHERE id = v_command.entitlement_id;
  IF v_command.command <> 'grant' OR v_command.admin_user_id <> p_admin_user_id OR v_command.reason <> v_reason
    OR v_entitlement.kind <> p_kind OR v_entitlement.offer_id <> p_offer_id
    OR v_entitlement.identity_id <> p_identity_id OR v_entitlement.country_code <> p_country_code
    OR v_entitlement.starts_at <> p_starts_at OR v_entitlement.ends_at <> p_ends_at
    OR v_entitlement.source <> 'test' THEN
   RAISE EXCEPTION 'FEATURED_TEST_REQUEST_CONFLICT' USING ERRCODE = '22023';
  END IF;
  -- Replay can prove an expired or revoked command; it never reactivates it.
  RETURN featured_discovery_private.test_receipt(p_operation_key,'replayed');
 END IF;
 IF p_ends_at <= statement_timestamp() THEN
  RAISE EXCEPTION 'FEATURED_TEST_INPUT_INVALID' USING ERRCODE = '22023';
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('featured-test-offer:' || p_kind || ':' || p_offer_id || ':' || p_country_code,0));
 IF NOT featured_discovery_private.eligible_offer(p_kind,p_offer_id,p_identity_id,p_country_code) THEN
  RAISE EXCEPTION 'FEATURED_TEST_OFFER_UNAVAILABLE' USING ERRCODE = '42501';
 END IF;
 IF EXISTS(SELECT 1 FROM featured_discovery_private.entitlements e
    WHERE e.kind = p_kind AND e.offer_id = p_offer_id AND e.country_code = p_country_code
      AND e.revoked_at IS NULL AND e.starts_at < p_ends_at AND e.ends_at > p_starts_at) THEN
  RAISE EXCEPTION 'FEATURED_TEST_PERIOD_OVERLAPS' USING ERRCODE = '22023';
 END IF;
 INSERT INTO featured_discovery_private.entitlements
  (kind,offer_id,identity_id,country_code,source,starts_at,ends_at,operation_key,reason,created_by_user_id)
 VALUES(p_kind,p_offer_id,p_identity_id,p_country_code,'test',p_starts_at,p_ends_at,p_operation_key,v_reason,p_admin_user_id)
 RETURNING * INTO v_entitlement;
 INSERT INTO featured_discovery_private.test_commands(operation_key,command,entitlement_id,admin_user_id,reason)
 VALUES(p_operation_key,'grant',v_entitlement.id,p_admin_user_id,v_reason);
 RETURN featured_discovery_private.test_receipt(p_operation_key,'applied');
END;
$fn$;
REVOKE ALL ON FUNCTION public.grant_featured_test_entitlement_v1(uuid,uuid,text,text,uuid,text,timestamptz,timestamptz,text)
 FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.grant_featured_test_entitlement_v1(uuid,uuid,text,text,uuid,text,timestamptz,timestamptz,text)
 TO service_role;

CREATE FUNCTION public.revoke_featured_test_entitlement_v1(
 p_admin_user_id uuid,p_operation_key uuid,p_entitlement_id uuid,p_reason text
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $fn$
DECLARE
 v_command featured_discovery_private.test_commands%rowtype;
 v_entitlement featured_discovery_private.entitlements%rowtype;
 v_reason text := btrim(p_reason);
 v_outcome text := 'applied';
BEGIN
 PERFORM featured_discovery_private.require_test_admin(p_admin_user_id);
 IF p_operation_key IS NULL OR p_operation_key = '00000000-0000-0000-0000-000000000000'::uuid
   OR p_entitlement_id IS NULL OR p_entitlement_id = '00000000-0000-0000-0000-000000000000'::uuid
   OR v_reason IS NULL OR char_length(v_reason) NOT BETWEEN 1 AND 1000 THEN
  RAISE EXCEPTION 'FEATURED_TEST_INPUT_INVALID' USING ERRCODE = '22023';
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('featured-test-command:' || p_operation_key::text,0));
 SELECT * INTO v_command FROM featured_discovery_private.test_commands WHERE operation_key = p_operation_key;
 IF FOUND THEN
  IF v_command.command <> 'revoke' OR v_command.entitlement_id <> p_entitlement_id
    OR v_command.admin_user_id <> p_admin_user_id OR v_command.reason <> v_reason THEN
   RAISE EXCEPTION 'FEATURED_TEST_REQUEST_CONFLICT' USING ERRCODE = '22023';
  END IF;
  RETURN featured_discovery_private.test_receipt(p_operation_key,'replayed');
 END IF;
 SELECT * INTO v_entitlement FROM featured_discovery_private.entitlements
 WHERE id = p_entitlement_id AND source = 'test' FOR UPDATE;
 IF NOT FOUND THEN
  RAISE EXCEPTION 'FEATURED_TEST_OFFER_UNAVAILABLE' USING ERRCODE = '42501';
 END IF;
 IF v_entitlement.revoked_at IS NULL THEN
  UPDATE featured_discovery_private.entitlements
  SET revoked_at = statement_timestamp(),revoked_by_user_id = p_admin_user_id,revoked_reason = v_reason
  WHERE id = p_entitlement_id;
 ELSE
  v_outcome := 'unchanged';
 END IF;
 INSERT INTO featured_discovery_private.test_commands(operation_key,command,entitlement_id,admin_user_id,reason)
 VALUES(p_operation_key,'revoke',p_entitlement_id,p_admin_user_id,v_reason);
 RETURN featured_discovery_private.test_receipt(p_operation_key,v_outcome);
END;
$fn$;
REVOKE ALL ON FUNCTION public.revoke_featured_test_entitlement_v1(uuid,uuid,uuid,text)
 FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.revoke_featured_test_entitlement_v1(uuid,uuid,uuid,text)
 TO service_role;

CREATE FUNCTION public.get_featured_test_operation_v1(p_admin_user_id uuid,p_operation_key uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $fn$
DECLARE v_receipt jsonb;
BEGIN
 PERFORM featured_discovery_private.require_test_admin(p_admin_user_id,false);
 IF p_operation_key IS NULL OR p_operation_key = '00000000-0000-0000-0000-000000000000'::uuid THEN
  RAISE EXCEPTION 'FEATURED_TEST_INPUT_INVALID' USING ERRCODE = '22023';
 END IF;
 v_receipt := featured_discovery_private.test_receipt(p_operation_key,'observed');
 RETURN coalesce(v_receipt,jsonb_build_object('contract','featured-test-v1','outcome','not_found','operation_key',p_operation_key));
END;
$fn$;
REVOKE ALL ON FUNCTION public.get_featured_test_operation_v1(uuid,uuid)
 FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_featured_test_operation_v1(uuid,uuid) TO service_role;

COMMENT ON FUNCTION public.grant_featured_test_entitlement_v1(uuid,uuid,text,text,uuid,text,timestamptz,timestamptz,text)
 IS 'Explicit service-role/admin test grant with mandatory real offer, market, period, reason and idempotency key. No payment or Energy movement.';

-- A read issues a short-lived signed capability. Only an observed card submits
-- it; fetching a page, hidden/off-screen cards and ordinary results do not count.
-- Receipt hashes contain neither account/profile identifiers nor a raw visit ID.
CREATE TABLE featured_discovery_private.impression_signing_key (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 signing_key bytea NOT NULL CHECK (octet_length(signing_key) = 32)
);
INSERT INTO featured_discovery_private.impression_signing_key(singleton,signing_key)
 VALUES(true,extensions.gen_random_bytes(32));

CREATE TABLE featured_discovery_private.impression_receipts (
 receipt_hash bytea PRIMARY KEY CHECK (octet_length(receipt_hash) = 32),
 expires_at timestamptz NOT NULL CHECK (isfinite(expires_at))
);
CREATE INDEX featured_impression_receipt_expiry ON featured_discovery_private.impression_receipts(expires_at);
CREATE TABLE featured_discovery_private.impression_daily (
 entitlement_id uuid NOT NULL REFERENCES featured_discovery_private.entitlements(id),
 impression_day date NOT NULL CHECK (isfinite(impression_day)),
 visible_count bigint NOT NULL CHECK (visible_count > 0),
 PRIMARY KEY(entitlement_id,impression_day)
);
ALTER TABLE featured_discovery_private.impression_signing_key ENABLE ROW LEVEL SECURITY;
ALTER TABLE featured_discovery_private.impression_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE featured_discovery_private.impression_daily ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON featured_discovery_private.impression_signing_key,
 featured_discovery_private.impression_receipts,featured_discovery_private.impression_daily
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION featured_discovery_private.token_base64url(p_value bytea)
RETURNS text LANGUAGE sql IMMUTABLE STRICT SET search_path = pg_catalog AS $fn$
 SELECT rtrim(translate(replace(encode(p_value,'base64'),E'\n',''),'+/','-_'),'=');
$fn$;

CREATE FUNCTION featured_discovery_private.signature_equal(p_left bytea,p_right bytea)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path = pg_catalog AS $fn$
DECLARE v_difference integer := 0;v_index integer;
BEGIN
 IF p_left IS NULL OR p_right IS NULL OR octet_length(p_left) <> 32 OR octet_length(p_right) <> 32 THEN RETURN false; END IF;
 FOR v_index IN 0..31 LOOP
  v_difference := v_difference | (get_byte(p_left,v_index) # get_byte(p_right,v_index));
 END LOOP;
 RETURN v_difference = 0;
END;
$fn$;

CREATE FUNCTION featured_discovery_private.issue_impression_token(
 p_entitlement_id uuid,p_visit_seed uuid,p_context jsonb
)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $fn$
DECLARE
 v_key bytea;v_payload jsonb;v_body text;v_signature text;
 v_now bigint := floor(extract(epoch FROM statement_timestamp()))::bigint;
 v_binding text := jsonb_build_array(p_context->'viewer_user_id',p_context->'viewer_identity_id')::text;
BEGIN
 IF p_entitlement_id IS NULL OR p_visit_seed IS NULL
  OR p_visit_seed = '00000000-0000-0000-0000-000000000000'::uuid
  OR jsonb_typeof(p_context) IS DISTINCT FROM 'object' OR octet_length(p_context::text)>8192 THEN
  RAISE EXCEPTION 'FEATURED_IMPRESSION_CONTEXT_INVALID' USING ERRCODE = '22023';
 END IF;
 SELECT signing_key INTO STRICT v_key FROM featured_discovery_private.impression_signing_key WHERE singleton;
 v_payload := jsonb_build_object('v',1,'entitlement',p_entitlement_id,'seed',p_visit_seed,
  'iat',v_now,'exp',v_now+300,'context',p_context-ARRAY['viewer_user_id','viewer_identity_id']);
 v_body := featured_discovery_private.token_base64url(convert_to(v_payload::text,'UTF8'));
 v_signature := encode(extensions.hmac(convert_to('featured-impression-v1:'||v_body||':'||v_binding,'UTF8'),v_key,'sha256'),'hex');
 RETURN 'fi1.'||v_body||'.'||v_signature;
END;
$fn$;

-- Bounded housekeeping is also called opportunistically by valid observations.
-- A trusted job may call the public wrapper while the portal is idle.
CREATE FUNCTION featured_discovery_private.purge_impression_receipts(p_limit integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $fn$
DECLARE v_count integer;
BEGIN
 IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 5000 THEN
  RAISE EXCEPTION 'FEATURED_IMPRESSION_PURGE_INVALID' USING ERRCODE = '22023';
 END IF;
 WITH expired AS (
  SELECT receipt_hash FROM featured_discovery_private.impression_receipts
  WHERE expires_at <= statement_timestamp() ORDER BY expires_at LIMIT p_limit FOR UPDATE SKIP LOCKED
 ) DELETE FROM featured_discovery_private.impression_receipts r USING expired x WHERE r.receipt_hash = x.receipt_hash;
 GET DIAGNOSTICS v_count = ROW_COUNT;
 RETURN v_count;
END;
$fn$;

CREATE FUNCTION public.purge_featured_impression_receipts_v1(p_limit integer DEFAULT 500)
RETURNS integer LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog AS $fn$
 SELECT featured_discovery_private.purge_impression_receipts(p_limit);
$fn$;
REVOKE ALL ON FUNCTION public.purge_featured_impression_receipts_v1(integer)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.purge_featured_impression_receipts_v1(integer) TO service_role;

CREATE FUNCTION public.record_featured_impression_v1(p_token text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog SET TimeZone = 'UTC' AS $fn$
DECLARE
 v_ignored constant jsonb := '{"contract":"featured-impression-v1","outcome":"ignored"}'::jsonb;
 v_parts text[];v_payload jsonb;v_public_context jsonb;v_context jsonb;v_entitlement uuid;v_seed uuid;
 v_iat bigint;v_exp bigint;v_now timestamptz := statement_timestamp();v_epoch bigint;
 v_actor uuid;v_identity uuid;v_binding text;v_key bytea;v_expected bytea;v_receipt bytea;v_inserted bytea;
 v_grant featured_discovery_private.entitlements%rowtype;
BEGIN
 IF p_token IS NULL OR octet_length(p_token) NOT BETWEEN 20 AND 16384
   OR p_token !~ '^fi1\.[A-Za-z0-9_-]+\.[0-9a-f]{64}$' THEN RETURN v_ignored; END IF;
 -- Malformed or stale capabilities have one indistinguishable no-write outcome.
 BEGIN
  v_parts := string_to_array(p_token,'.');
  v_payload := convert_from(decode(translate(v_parts[2],'-_','+/')||repeat('=',(4-length(v_parts[2])%4)%4),'base64'),'UTF8')::jsonb;
  IF jsonb_typeof(v_payload) IS DISTINCT FROM 'object'
    OR (SELECT count(*) FROM jsonb_object_keys(v_payload)) <> 6
    OR NOT (v_payload ?& ARRAY['v','entitlement','seed','iat','exp','context'])
    OR v_payload->'v' IS DISTINCT FROM '1'::jsonb
    OR jsonb_typeof(v_payload->'entitlement') IS DISTINCT FROM 'string'
    OR jsonb_typeof(v_payload->'seed') IS DISTINCT FROM 'string'
    OR jsonb_typeof(v_payload->'iat') IS DISTINCT FROM 'number'
    OR jsonb_typeof(v_payload->'exp') IS DISTINCT FROM 'number'
    OR v_payload->>'iat' !~ '^[0-9]{1,12}$' OR v_payload->>'exp' !~ '^[0-9]{1,12}$' THEN RETURN v_ignored; END IF;
  v_entitlement := (v_payload->>'entitlement')::uuid;v_seed := (v_payload->>'seed')::uuid;
  IF v_entitlement = '00000000-0000-0000-0000-000000000000'::uuid
    OR v_seed = '00000000-0000-0000-0000-000000000000'::uuid THEN RETURN v_ignored; END IF;
  v_iat := (v_payload->>'iat')::bigint;v_exp := (v_payload->>'exp')::bigint;
  v_epoch := floor(extract(epoch FROM v_now))::bigint;
  IF v_exp <> v_iat+300 OR v_iat > v_epoch OR v_exp <= v_epoch THEN RETURN v_ignored; END IF;
  v_public_context := v_payload->'context';
  IF jsonb_typeof(v_public_context) IS DISTINCT FROM 'object'
    OR (SELECT count(*) FROM jsonb_object_keys(v_public_context)) <> 6
    OR NOT (v_public_context ?& ARRAY['scope','country_code','center_id','view','filters','center_hash']) THEN RETURN v_ignored; END IF;
  v_actor := public.listing_actor_uid_hosted_v1();
  IF v_actor IS NOT NULL THEN SELECT active_identity_id INTO v_identity FROM public.profiles WHERE id = v_actor; END IF;
  v_binding := jsonb_build_array(v_actor,v_identity)::text;
  SELECT signing_key INTO STRICT v_key FROM featured_discovery_private.impression_signing_key WHERE singleton;
  v_expected := extensions.hmac(convert_to('featured-impression-v1:'||v_parts[2]||':'||v_binding,'UTF8'),v_key,'sha256');
  IF NOT featured_discovery_private.signature_equal(v_expected,decode(v_parts[3],'hex')) THEN RETURN v_ignored; END IF;
  v_context := featured_discovery_private.read_context(v_public_context->>'scope',v_public_context->>'country_code',
   (v_public_context->>'center_id')::uuid,v_public_context->'filters');
  IF v_context-ARRAY['viewer_user_id','viewer_identity_id'] IS DISTINCT FROM v_public_context
    OR jsonb_build_array(v_context->'viewer_user_id',v_context->'viewer_identity_id')::text IS DISTINCT FROM v_binding THEN RETURN v_ignored; END IF;
  SELECT * INTO v_grant FROM featured_discovery_private.entitlements WHERE id = v_entitlement AND source = 'test' FOR SHARE;
  IF NOT FOUND OR NOT EXISTS(
   SELECT 1 FROM featured_discovery_private.visible_entitlements(v_context,
    jsonb_build_array(jsonb_build_object('kind',v_grant.kind,'id',v_grant.offer_id))) e
   WHERE e.entitlement_id = v_entitlement
  ) THEN RETURN v_ignored; END IF;
 EXCEPTION WHEN invalid_text_representation OR invalid_parameter_value OR numeric_value_out_of_range
   OR character_not_in_repertoire OR insufficient_privilege THEN RETURN v_ignored;
 END;
 PERFORM featured_discovery_private.purge_impression_receipts(64);
 -- Stable across renewals and filters for this canonical offer within the visit.
 -- Visit seeds are per visit, not persistent identifiers; receipts expire in48h.
 v_receipt := extensions.hmac(convert_to('featured-visit-offer-v1:'||v_seed::text||':'||v_grant.kind||':'||v_grant.offer_id,'UTF8'),v_key,'sha256');
 INSERT INTO featured_discovery_private.impression_receipts(receipt_hash,expires_at)
 VALUES(v_receipt,v_now+interval '48 hours') ON CONFLICT(receipt_hash) DO NOTHING RETURNING receipt_hash INTO v_inserted;
 IF v_inserted IS NULL THEN
  RETURN jsonb_build_object('contract','featured-impression-v1','outcome','duplicate');
 END IF;
 INSERT INTO featured_discovery_private.impression_daily(entitlement_id,impression_day,visible_count)
 VALUES(v_entitlement,(v_now AT TIME ZONE 'UTC')::date,1)
 ON CONFLICT(entitlement_id,impression_day) DO UPDATE
 SET visible_count = featured_discovery_private.impression_daily.visible_count+1;
 RETURN jsonb_build_object('contract','featured-impression-v1','outcome','recorded');
END;
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA featured_discovery_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.record_featured_impression_v1(text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.record_featured_impression_v1(text) TO anon,authenticated;

COMMENT ON FUNCTION public.record_featured_impression_v1(text) IS
 'Records a submitted visible-card observation once per short-lived visit and canonical offer. Signed5-minute read capability, live privacy/filter/entitlement recheck,48-hour keyed receipt retention, UTC daily aggregate only. Diagnostic test metrics, not payment or billable view proof.';

DO $featured_guard$ DECLARE observed text; BEGIN
 SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') INTO observed FROM (
WITH dependencies AS (
-- Metadata only: retained authority and declared columns. No application rows.
WITH wanted(signature) AS (VALUES
 ('account_lifecycle_private.account_is_available(uuid)'),
 ('auth.role()'),
 ('auth.uid()'),
 ('discovery_private.admit()'),
 ('discovery_private.card(text, text)'),
 ('discovery_private.country_box(text, text)'),
 ('discovery_private.country_code(text)'),
 ('discovery_private.eligible(text, text, jsonb, uuid)'),
 ('discovery_private.filters(text, jsonb)'),
 ('discovery_private.metres(double precision)'),
 ('discovery_private.refresh(text, text)'),
 ('discovery_private.refresh_binding()'),
 ('discovery_private.refresh_source()'),
 ('discovery_private.search(text, text, uuid, jsonb, integer, jsonb)'),
 ('discovery_private.space_key(text, text)'),
 ('discovery_private.sphere_point(text, text, double precision, double precision)'),
 ('horse_publication_private.is_public(uuid)'),
 ('jobs_private.is_public(public.jobs)'),
 ('jobs_private.public_fields(public.jobs)'),
 ('jobs_private.visible_to_viewer(uuid)'),
 ('public.listing_actor_uid_hosted_v1()'),
 ('public.search_public_jobs_location_v1(text, uuid, jsonb, integer, jsonb)'),
 ('public.search_public_marketplace_location_v1(text, uuid, jsonb, integer, jsonb)'),
 ('public.search_public_services_location_v1(text, uuid, jsonb, integer, jsonb)'),
 ('service_publication_private.is_public(uuid)'),
 ('service_publication_private.public_fields(public.services)'),
 ('service_publication_private.visible_to_viewer(uuid)'),
 ('extensions.hmac(bytea,bytea,text)'),
 ('extensions.hmac(text,text,text)'),
 ('extensions.gen_random_bytes(integer)')
), required_columns(relation,name) AS (VALUES
 ('discovery_private.centers','country_code'),
 ('discovery_private.centers','id'),
 ('discovery_private.centers','location'),
 ('discovery_private.centers','location_hash'),
 ('discovery_private.countries','code'),
 ('discovery_private.offers','country_code'),
 ('discovery_private.offers','identity_id'),
 ('discovery_private.offers','kind'),
 ('discovery_private.offers','offer_id'),
 ('discovery_private.offers','point'),
 ('discovery_private.offers','precision'),
 ('discovery_private.offers','scope'),
 ('discovery_private.offers','sort_at'),
 ('public.admin_users','is_active'),
 ('public.admin_users','user_id'),
 ('public.profiles','active_identity_id'),
 ('public.profiles','id')
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',w.signature,'owner',pg_get_userbyid(p.proowner),
  'definition_sha256',CASE WHEN p.prokind='f' THEN encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') END)
  ORDER BY w.signature COLLATE "C") FROM wanted w LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,'type',format_type(a.atttypid,a.atttypmod))
  ORDER BY w.relation COLLATE "C",w.name COLLATE "C") FROM required_columns w LEFT JOIN pg_attribute a
  ON a.attrelid=to_regclass(w.relation) AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'unexpected_overloads',(SELECT coalesce(jsonb_agg(n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'
  ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",oidvectortypes(p.proargtypes) COLLATE "C"),'[]'::jsonb)
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE EXISTS(SELECT 1 FROM wanted w WHERE split_part(w.signature,'(',1)=n.nspname||'.'||p.proname)
   AND NOT EXISTS(SELECT 1 FROM wanted w WHERE p.oid=to_regprocedure(w.signature)))
) AS result
), featured AS (
-- Exact featured schema and public API metadata. No grants, user rows, signing
-- keys or impression records are read.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='featured_discovery_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='featured_discovery_private' OR
  (n.nspname='public' AND p.proname LIKE '%featured%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex'),
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'view_definition_sha256',CASE WHEN relkind IN('v','m') THEN encode(sha256(convert_to(pg_get_viewdef(r.oid,true),'UTF8')),'hex') END,
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault('r',relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT count(*) FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal)) ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN'),
   'columns',has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES')) ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'capture_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C",t.tgname COLLATE "C"),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'featured_discovery_private' AND t.tgname LIKE 'featured_%'),
 'extra_types',(SELECT count(*) FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0)
) AS result
) SELECT jsonb_build_object('dependencies',dependencies.result,'featured',featured.result) AS result FROM dependencies,featured
 ) q;
 IF observed IS DISTINCT FROM '3bfb6d5329d898a6fa2b031f553d11dac5ef3efb24745d7b6a5ac482ada322b4' THEN
  RAISE EXCEPTION 'FEATURED_INSTALLATION_VERIFICATION_FAILED' USING ERRCODE='55000'; END IF;
END; $featured_guard$;
NOTIFY pgrst, 'reload schema';
WITH observed AS (
 SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') digest FROM (
WITH dependencies AS (
-- Metadata only: retained authority and declared columns. No application rows.
WITH wanted(signature) AS (VALUES
 ('account_lifecycle_private.account_is_available(uuid)'),
 ('auth.role()'),
 ('auth.uid()'),
 ('discovery_private.admit()'),
 ('discovery_private.card(text, text)'),
 ('discovery_private.country_box(text, text)'),
 ('discovery_private.country_code(text)'),
 ('discovery_private.eligible(text, text, jsonb, uuid)'),
 ('discovery_private.filters(text, jsonb)'),
 ('discovery_private.metres(double precision)'),
 ('discovery_private.refresh(text, text)'),
 ('discovery_private.refresh_binding()'),
 ('discovery_private.refresh_source()'),
 ('discovery_private.search(text, text, uuid, jsonb, integer, jsonb)'),
 ('discovery_private.space_key(text, text)'),
 ('discovery_private.sphere_point(text, text, double precision, double precision)'),
 ('horse_publication_private.is_public(uuid)'),
 ('jobs_private.is_public(public.jobs)'),
 ('jobs_private.public_fields(public.jobs)'),
 ('jobs_private.visible_to_viewer(uuid)'),
 ('public.listing_actor_uid_hosted_v1()'),
 ('public.search_public_jobs_location_v1(text, uuid, jsonb, integer, jsonb)'),
 ('public.search_public_marketplace_location_v1(text, uuid, jsonb, integer, jsonb)'),
 ('public.search_public_services_location_v1(text, uuid, jsonb, integer, jsonb)'),
 ('service_publication_private.is_public(uuid)'),
 ('service_publication_private.public_fields(public.services)'),
 ('service_publication_private.visible_to_viewer(uuid)'),
 ('extensions.hmac(bytea,bytea,text)'),
 ('extensions.hmac(text,text,text)'),
 ('extensions.gen_random_bytes(integer)')
), required_columns(relation,name) AS (VALUES
 ('discovery_private.centers','country_code'),
 ('discovery_private.centers','id'),
 ('discovery_private.centers','location'),
 ('discovery_private.centers','location_hash'),
 ('discovery_private.countries','code'),
 ('discovery_private.offers','country_code'),
 ('discovery_private.offers','identity_id'),
 ('discovery_private.offers','kind'),
 ('discovery_private.offers','offer_id'),
 ('discovery_private.offers','point'),
 ('discovery_private.offers','precision'),
 ('discovery_private.offers','scope'),
 ('discovery_private.offers','sort_at'),
 ('public.admin_users','is_active'),
 ('public.admin_users','user_id'),
 ('public.profiles','active_identity_id'),
 ('public.profiles','id')
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',w.signature,'owner',pg_get_userbyid(p.proowner),
  'definition_sha256',CASE WHEN p.prokind='f' THEN encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') END)
  ORDER BY w.signature COLLATE "C") FROM wanted w LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,'type',format_type(a.atttypid,a.atttypmod))
  ORDER BY w.relation COLLATE "C",w.name COLLATE "C") FROM required_columns w LEFT JOIN pg_attribute a
  ON a.attrelid=to_regclass(w.relation) AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'unexpected_overloads',(SELECT coalesce(jsonb_agg(n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'
  ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",oidvectortypes(p.proargtypes) COLLATE "C"),'[]'::jsonb)
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE EXISTS(SELECT 1 FROM wanted w WHERE split_part(w.signature,'(',1)=n.nspname||'.'||p.proname)
   AND NOT EXISTS(SELECT 1 FROM wanted w WHERE p.oid=to_regprocedure(w.signature)))
) AS result
), featured AS (
-- Exact featured schema and public API metadata. No grants, user rows, signing
-- keys or impression records are read.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='featured_discovery_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='featured_discovery_private' OR
  (n.nspname='public' AND p.proname LIKE '%featured%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex'),
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'view_definition_sha256',CASE WHEN relkind IN('v','m') THEN encode(sha256(convert_to(pg_get_viewdef(r.oid,true),'UTF8')),'hex') END,
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault('r',relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT count(*) FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal)) ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN'),
   'columns',has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES')) ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'capture_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C",t.tgname COLLATE "C"),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'featured_discovery_private' AND t.tgname LIKE 'featured_%'),
 'extra_types',(SELECT count(*) FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0)
) AS result
) SELECT jsonb_build_object('dependencies',dependencies.result,'featured',featured.result) AS result FROM dependencies,featured
 ) q
), state AS (SELECT digest,CASE WHEN digest='0633f4d55b607fc9870ec1a5fad10ba63e779774b86fe5c9b32267abeae61ad3' THEN 'before'
 WHEN digest='3bfb6d5329d898a6fa2b031f553d11dac5ef3efb24745d7b6a5ac482ada322b4' THEN 'after' ELSE 'unknown' END state FROM observed)
SELECT jsonb_build_object('format','selqiro-profile-news-release-v1',
 'run_nonce','__RUN_NONCE__','stage','apply','state',state,
 'recognized',state IN('before','after'),'news_verified',state='after','authority_verified',state='after',
 'read_only',false,'baseline_sha256','0633f4d55b607fc9870ec1a5fad10ba63e779774b86fe5c9b32267abeae61ad3',
 'installed_sha256',CASE WHEN state='before' THEN NULL ELSE digest END) AS result FROM state;
COMMIT;

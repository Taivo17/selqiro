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

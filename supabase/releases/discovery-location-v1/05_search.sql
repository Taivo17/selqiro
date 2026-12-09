CREATE FUNCTION discovery_private.filters(p_scope text,p_filters jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE q text;cat text;sub text;detail text;cond text;transaction_kind text;
 workplace text;employment text;working text;v_view text;k text;allowed text[];
BEGIN
 IF p_filters IS NULL OR jsonb_typeof(p_filters) IS DISTINCT FROM 'object' OR octet_length(p_filters::text)>8192 THEN
  RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 allowed:=CASE p_scope WHEN 'marketplace' THEN ARRAY['query','category','subcategory','detail_category','condition','transaction_kind']
  WHEN 'services' THEN ARRAY['query','category','subcategory']
  WHEN 'jobs' THEN ARRAY['query','category','workplace_type','employment_type','working_time','view'] END;
 IF allowed IS NULL OR EXISTS(SELECT 1 FROM jsonb_object_keys(p_filters) x WHERE NOT x=ANY(allowed)) THEN
  RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 FOR k IN SELECT jsonb_object_keys(p_filters) LOOP
  IF jsonb_typeof(p_filters->k) NOT IN ('string','null') THEN RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 END LOOP;
 q:=btrim(coalesce(p_filters->>'query',''));cat:=nullif(btrim(p_filters->>'category'),'');
 sub:=nullif(btrim(p_filters->>'subcategory'),'');detail:=nullif(btrim(p_filters->>'detail_category'),'');
 cond:=nullif(btrim(p_filters->>'condition'),'');transaction_kind:=nullif(btrim(p_filters->>'transaction_kind'),'');
 IF char_length(q)>(CASE WHEN p_scope='marketplace' THEN 160 ELSE 300 END) OR char_length(cat)>120 OR char_length(sub)>160 THEN
  RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 IF p_scope='marketplace' THEN
  IF (cat IS NOT NULL AND cat!~'^[a-z][a-z0-9_]*$')
   OR (sub IS NOT NULL AND (sub!~'^[a-z][a-z0-9_]*$' OR cat IS NULL))
   OR (detail IS NOT NULL AND (char_length(detail)>160 OR detail!~'^[a-z][a-z0-9_]*$' OR sub IS NULL))
   OR (cond IS NOT NULL AND cond NOT IN ('new','used','damaged','property_new','property_renovated','property_good','property_needs_refresh','property_needs_renovation','property_unfinished'))
   OR (transaction_kind IS NOT NULL AND transaction_kind NOT IN ('sale','wanted','free_transfer','rent'))
   OR (cat='horses' AND (detail IS NOT NULL OR (sub IS NOT NULL AND sub NOT IN ('sale','free_transfer','lease','co_rider','wanted')))) THEN
   RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
  RETURN jsonb_build_object('query',q,'category',cat,'subcategory',sub,'detail_category',detail,'condition',cond,'transaction_kind',transaction_kind);
 ELSIF p_scope='services' THEN
  RETURN jsonb_build_object('query',lower(q),'category',cat,'subcategory',sub);
 END IF;
 workplace:=nullif(btrim(p_filters->>'workplace_type'),'');employment:=nullif(btrim(p_filters->>'employment_type'),'');
 working:=nullif(btrim(p_filters->>'working_time'),'');v_view:=coalesce(nullif(p_filters->>'view',''),'local');
 IF (cat IS NOT NULL AND NOT EXISTS(SELECT 1 FROM jobs_private.categories WHERE code=cat))
  OR (workplace IS NOT NULL AND workplace NOT IN ('on_site','remote','hybrid'))
  OR (employment IS NOT NULL AND employment NOT IN ('permanent','fixed_term','contract','internship','other','task','employment'))
  OR (working IS NOT NULL AND working NOT IN ('full_time','part_time','flexible','other'))
  OR v_view NOT IN ('local','remote')
  OR (v_view='local' AND workplace='remote') OR (v_view='remote' AND workplace IS NOT NULL AND workplace<>'remote') THEN
  RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 IF v_view='remote' THEN workplace:='remote'; END IF;
 RETURN jsonb_build_object('query',q,'category',cat,'workplace_type',workplace,'employment_type',employment,'working_time',working,'view',v_view);
END $fn$;

CREATE FUNCTION discovery_private.search(p_scope text,p_country_code text,p_center_id uuid,p_filters jsonb,p_result_limit integer,p_cursor jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC'
 SET plan_cache_mode='force_custom_plan' SET enable_bitmapscan=off AS $fn$
DECLARE f jsonb;actor uuid:=public.listing_actor_uid_hosted_v1();v_center discovery_private.centers%ROWTYPE;
 v_point discovery_geo_private.cube;v_box discovery_geo_private.cube;v_sort text;v_view text;v_context text;
 v_time timestamptz;v_kind text;v_id text;v_chord double precision;result jsonb;v_has_cursor boolean:=p_cursor IS NOT NULL;
BEGIN
 IF p_country_code IS NULL OR NOT EXISTS(SELECT 1 FROM discovery_private.countries WHERE code=p_country_code)
  OR p_result_limit IS NULL OR p_result_limit NOT BETWEEN 1 AND 30 THEN
  RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 f:=discovery_private.filters(p_scope,p_filters);
 v_view:=CASE WHEN p_scope='jobs' THEN f->>'view' ELSE 'local' END;
 v_sort:=CASE WHEN p_center_id IS NULL THEN 'newest' ELSE 'nearest' END;
 IF v_view='remote' AND p_center_id IS NOT NULL THEN RAISE EXCEPTION 'DISCOVERY_SEARCH_INVALID' USING ERRCODE='22023'; END IF;
 IF p_center_id IS NOT NULL THEN
  SELECT * INTO v_center FROM discovery_private.centers WHERE id=p_center_id AND country_code=p_country_code;
  IF NOT FOUND THEN RAISE EXCEPTION 'DISCOVERY_CENTER_NOT_FOUND' USING ERRCODE='22023'; END IF;
  v_point:=discovery_private.sphere_point(p_country_code,p_scope,(v_center.location->>'latitude')::double precision,(v_center.location->>'longitude')::double precision);
  v_box:=discovery_private.country_box(p_country_code,p_scope);
 END IF;
 -- Context binding is a pagination consistency check, not an authorization
 -- token. Live publication/account/provider/block predicates apply on every read.
 v_context:=encode(sha256(convert_to(jsonb_build_object('version',1,'scope',p_scope,'country',p_country_code,
  'center',p_center_id,'location_hash',encode(v_center.location_hash,'hex'),'filters',f,'sort',v_sort,'view',v_view,
  'actor',actor,'limit',p_result_limit)::text,'UTF8')),'hex');
 IF v_has_cursor THEN
  IF jsonb_typeof(p_cursor) IS DISTINCT FROM 'object' OR octet_length(p_cursor::text)>16384
   OR (SELECT count(*) FROM jsonb_object_keys(p_cursor))<>6
   OR EXISTS(SELECT 1 FROM jsonb_object_keys(p_cursor) k WHERE k NOT IN ('version','context','chord','sort_at','kind','id'))
   OR p_cursor->'version' IS DISTINCT FROM '1'::jsonb OR p_cursor->>'context' IS DISTINCT FROM v_context
   OR jsonb_typeof(p_cursor->'sort_at') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_cursor->'kind') IS DISTINCT FROM 'string' OR jsonb_typeof(p_cursor->'id') IS DISTINCT FROM 'string'
   OR (v_sort='newest' AND p_cursor->'chord' IS DISTINCT FROM 'null'::jsonb)
   OR (v_sort='nearest' AND jsonb_typeof(p_cursor->'chord') IS DISTINCT FROM 'number') THEN
   RAISE EXCEPTION 'DISCOVERY_CURSOR_INVALID' USING ERRCODE='22023'; END IF;
  BEGIN
   v_time:=(p_cursor->>'sort_at')::timestamptz;v_chord:=(p_cursor->>'chord')::double precision;
  EXCEPTION WHEN invalid_text_representation OR invalid_datetime_format OR datetime_field_overflow OR numeric_value_out_of_range THEN
   RAISE EXCEPTION 'DISCOVERY_CURSOR_INVALID' USING ERRCODE='22023';
  END;
  v_kind:=p_cursor->>'kind';v_id:=p_cursor->>'id';
  IF NOT isfinite(v_time) OR char_length(v_id) NOT BETWEEN 1 AND 64
   OR (v_sort='nearest' AND (v_chord<0 OR v_chord>2.000000000001))
   OR NOT ((p_scope='marketplace' AND v_kind IN ('listing','horse_offer')) OR (p_scope='services' AND v_kind='service') OR (p_scope='jobs' AND v_kind='job'))
   OR (v_kind='listing' AND v_id!~'^[0-9]{1,19}$')
   OR (v_kind<>'listing' AND v_id!~'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') THEN
   RAISE EXCEPTION 'DISCOVERY_CURSOR_INVALID' USING ERRCODE='22023'; END IF;
 END IF;
 IF v_sort='nearest' THEN
  WITH selected AS MATERIALIZED (
   SELECT o.kind,o.offer_id,o.sort_at,o.precision,o.point OPERATOR(discovery_geo_private.<->) v_point AS chord
   FROM discovery_private.offers o
   WHERE o.country_code=p_country_code AND o.scope=p_scope AND o.point IS NOT NULL
    AND o.point OPERATOR(discovery_geo_private.<@) v_box
    AND (NOT v_has_cursor OR o.point OPERATOR(discovery_geo_private.<->) v_point>v_chord
     OR (o.point OPERATOR(discovery_geo_private.<->) v_point=v_chord
      AND (o.sort_at<v_time OR (o.sort_at=v_time AND (o.kind,o.offer_id)>(v_kind COLLATE "C",v_id COLLATE "C")))))
    AND discovery_private.eligible(o.kind,o.offer_id,f,actor)
   ORDER BY o.point OPERATOR(discovery_geo_private.<->) v_point,o.sort_at DESC,o.kind,o.offer_id
   LIMIT p_result_limit+1
  ), page AS MATERIALIZED (SELECT * FROM selected ORDER BY chord,sort_at DESC,kind,offer_id LIMIT p_result_limit),
  last_row AS (SELECT * FROM page ORDER BY chord DESC,sort_at,kind DESC,offer_id DESC LIMIT 1)
  SELECT jsonb_build_object('schema_version',1,'scope',p_scope,'country_code',p_country_code,'center_id',p_center_id,
   'sort',v_sort,'view',v_view,'result_limit',p_result_limit,'read_at',statement_timestamp(),
   'items',coalesce((SELECT jsonb_agg(jsonb_build_object('card',discovery_private.card(kind,offer_id),
    'distance_m',discovery_private.metres(chord),'location_precision',precision) ORDER BY chord,sort_at DESC,kind,offer_id) FROM page),'[]'::jsonb),
   'has_more',(SELECT count(*) FROM selected)>p_result_limit,
   'next_cursor',CASE WHEN (SELECT count(*) FROM selected)>p_result_limit THEN
    (SELECT jsonb_build_object('version',1,'context',v_context,'chord',chord,'sort_at',sort_at,'kind',kind,'id',offer_id) FROM last_row) END)
  INTO result;
 ELSE
  WITH selected AS MATERIALIZED (
   SELECT o.kind,o.offer_id,o.sort_at,o.precision FROM discovery_private.offers o
   WHERE o.country_code=p_country_code AND o.scope=p_scope
    AND (NOT v_has_cursor OR o.sort_at<v_time OR (o.sort_at=v_time AND (o.kind,o.offer_id)>(v_kind COLLATE "C",v_id COLLATE "C")))
    AND discovery_private.eligible(o.kind,o.offer_id,f,actor)
   ORDER BY o.sort_at DESC,o.kind,o.offer_id LIMIT p_result_limit+1
  ), page AS MATERIALIZED (SELECT * FROM selected ORDER BY sort_at DESC,kind,offer_id LIMIT p_result_limit),
  last_row AS (SELECT * FROM page ORDER BY sort_at,kind DESC,offer_id DESC LIMIT 1)
  SELECT jsonb_build_object('schema_version',1,'scope',p_scope,'country_code',p_country_code,'center_id',p_center_id,
   'sort',v_sort,'view',v_view,'result_limit',p_result_limit,'read_at',statement_timestamp(),
   'items',coalesce((SELECT jsonb_agg(jsonb_build_object('card',discovery_private.card(kind,offer_id),
    'distance_m',NULL,'location_precision',precision) ORDER BY sort_at DESC,kind,offer_id) FROM page),'[]'::jsonb),
   'has_more',(SELECT count(*) FROM selected)>p_result_limit,
   'next_cursor',CASE WHEN (SELECT count(*) FROM selected)>p_result_limit THEN
    (SELECT jsonb_build_object('version',1,'context',v_context,'chord',NULL,'sort_at',sort_at,'kind',kind,'id',offer_id) FROM last_row) END)
  INTO result;
 END IF;
 RETURN result;
END $fn$;

CREATE FUNCTION public.search_public_marketplace_location_v1(p_country_code text,p_center_id uuid DEFAULT NULL,p_filters jsonb DEFAULT '{}'::jsonb,p_result_limit integer DEFAULT 30,p_cursor jsonb DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT discovery_private.search('marketplace',p_country_code,p_center_id,p_filters,p_result_limit,p_cursor)
$fn$;
CREATE FUNCTION public.search_public_services_location_v1(p_country_code text,p_center_id uuid DEFAULT NULL,p_filters jsonb DEFAULT '{}'::jsonb,p_result_limit integer DEFAULT 30,p_cursor jsonb DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT discovery_private.search('services',p_country_code,p_center_id,p_filters,p_result_limit,p_cursor)
$fn$;
CREATE FUNCTION public.search_public_jobs_location_v1(p_country_code text,p_center_id uuid DEFAULT NULL,p_filters jsonb DEFAULT '{}'::jsonb,p_result_limit integer DEFAULT 30,p_cursor jsonb DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT discovery_private.search('jobs',p_country_code,p_center_id,p_filters,p_result_limit,p_cursor)
$fn$;
REVOKE ALL ON FUNCTION discovery_private.filters(text,jsonb),discovery_private.search(text,text,uuid,jsonb,integer,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.search_public_marketplace_location_v1(text,uuid,jsonb,integer,jsonb),
 public.search_public_services_location_v1(text,uuid,jsonb,integer,jsonb),public.search_public_jobs_location_v1(text,uuid,jsonb,integer,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.search_public_marketplace_location_v1(text,uuid,jsonb,integer,jsonb),
 public.search_public_services_location_v1(text,uuid,jsonb,integer,jsonb),public.search_public_jobs_location_v1(text,uuid,jsonb,integer,jsonb)
 TO anon,authenticated;

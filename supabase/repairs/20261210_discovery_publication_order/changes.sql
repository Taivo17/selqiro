-- First publication controls horse discovery order. Preserve existing function authority.
CREATE OR REPLACE FUNCTION discovery_private.refresh(p_kind text,p_id text)
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_identity uuid;v_sort timestamptz;v_country text;v_scope text;v_binding uuid;v_location jsonb;
 v_source_found boolean:=false;v_precision text;v_point discovery_geo_private.cube;
BEGIN
 IF p_kind='listing' THEN
  v_scope:='marketplace';
  SELECT l.identity_id,l.created_at,discovery_private.country_code(l.country) INTO v_identity,v_sort,v_country
   FROM public.listings l WHERE l.id=p_id::bigint;
  v_source_found:=FOUND;
  IF v_source_found THEN
   SELECT c.binding_id,c.location INTO v_binding,v_location FROM offer_location_private.listing_locations b
    JOIN offer_location_private.command_locations c ON c.binding_id=b.binding_id
    WHERE b.listing_id=p_id::bigint AND c.identity_id=v_identity AND c.offer_kind='listing';
  END IF;
 ELSIF p_kind='horse_offer' THEN
  v_scope:='marketplace';
  -- The existing public horse contract is Estonia-only, including wanted ads.
  SELECT h.identity_id,coalesce(h.published_at,h.created_at),'EE' INTO v_identity,v_sort,v_country
   FROM public.horse_offers h WHERE h.id=p_id::uuid;
  v_source_found:=FOUND;
  IF v_source_found THEN
   SELECT c.binding_id,c.location INTO v_binding,v_location FROM offer_location_private.horse_locations b
    JOIN offer_location_private.command_locations c ON c.binding_id=b.binding_id
    WHERE b.horse_offer_id=p_id::uuid AND c.identity_id=v_identity AND c.offer_kind='horse_offer'
     AND c.location->>'country_code'='EE';
  END IF;
 ELSIF p_kind='service' THEN
  v_scope:='services';
  SELECT s.identity_id,coalesce(s.published_at,s.created_at),discovery_private.country_code(s.country)
   INTO v_identity,v_sort,v_country FROM public.services s WHERE s.id=p_id::uuid;
  v_source_found:=FOUND;
  IF v_source_found THEN
   SELECT c.binding_id,c.location INTO v_binding,v_location FROM offer_location_private.service_locations b
    JOIN offer_location_private.command_locations c ON c.binding_id=b.binding_id
    WHERE b.service_id=p_id::uuid AND c.identity_id=v_identity AND c.offer_kind='service';
  END IF;
 ELSIF p_kind='job' THEN
  v_scope:='jobs';
  SELECT j.identity_id,coalesce(j.published_at,j.created_at),discovery_private.country_code(j.country_code)
   INTO v_identity,v_sort,v_country FROM public.jobs j WHERE j.id=p_id::uuid;
  v_source_found:=FOUND;
  IF v_source_found THEN
   SELECT c.binding_id,c.location INTO v_binding,v_location FROM offer_location_private.job_locations b
    JOIN offer_location_private.command_locations c ON c.binding_id=b.binding_id
    WHERE b.job_id=p_id::uuid AND c.identity_id=v_identity AND c.offer_kind='job';
  END IF;
 ELSE RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023';
 END IF;
 IF NOT v_source_found THEN
  DELETE FROM discovery_private.offers WHERE kind=p_kind AND offer_id=p_id; RETURN;
 END IF;
 -- Malformed/incomplete legacy metadata cannot make an unrelated writer fail.
 -- It simply cannot acquire a searchable index entry until its own data is valid.
 IF v_identity IS NULL OR v_sort IS NULL OR NOT isfinite(v_sort) THEN
  DELETE FROM discovery_private.offers WHERE kind=p_kind AND offer_id=p_id; RETURN;
 END IF;
 IF v_location IS NOT NULL THEN
  IF NOT profile_location_private.valid_location(v_location) THEN
   RAISE EXCEPTION 'DISCOVERY_LOCATION_BINDING_INVALID' USING ERRCODE='23514'; END IF;
  v_country:=v_location->>'country_code';v_precision:=v_location->>'precision';
  v_point:=discovery_private.sphere_point(v_country,v_scope,(v_location->>'latitude')::double precision,(v_location->>'longitude')::double precision);
 END IF;
 INSERT INTO discovery_private.offers(kind,offer_id,scope,identity_id,country_code,sort_at,binding_id,precision,point)
 VALUES(p_kind,p_id,v_scope,v_identity,v_country,v_sort,v_binding,v_precision,v_point)
 ON CONFLICT(kind,offer_id) DO UPDATE SET scope=excluded.scope,identity_id=excluded.identity_id,
  country_code=excluded.country_code,sort_at=excluded.sort_at,binding_id=excluded.binding_id,
  precision=excluded.precision,point=excluded.point;
END $fn$;

-- Retire only marketplace cursor contexts whose ordering changed. Public cursor schema stays at v1.
CREATE OR REPLACE FUNCTION discovery_private.search(p_scope text,p_country_code text,p_center_id uuid,p_filters jsonb,p_result_limit integer,p_cursor jsonb)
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
 v_context:=encode(sha256(convert_to(jsonb_build_object('version',CASE WHEN p_scope='marketplace' THEN 2 ELSE 1 END,'scope',p_scope,'country',p_country_code,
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

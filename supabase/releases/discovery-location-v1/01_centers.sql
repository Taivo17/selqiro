-- Public search centers contain only the existing normalized coarse location
-- shape. They are never populated from profile addresses, offer coordinates,
-- arbitrary browser JSON or provider raw responses.
CREATE TABLE discovery_private.centers (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 location jsonb NOT NULL CHECK(profile_location_private.valid_location(location)),
 location_hash bytea NOT NULL UNIQUE CHECK(octet_length(location_hash)=32),
 country_code text NOT NULL REFERENCES discovery_private.countries(code),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp() CHECK(isfinite(created_at)),
 CHECK(country_code=location->>'country_code'),
 CHECK(location_hash=sha256(convert_to(location::text,'UTF8')))
);
CREATE TABLE discovery_private.lookup_admission (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 attempts timestamptz[] NOT NULL DEFAULT ARRAY[]::timestamptz[] CHECK(cardinality(attempts)<=120),
 provider_attempts timestamptz[] NOT NULL DEFAULT ARRAY[]::timestamptz[] CHECK(cardinality(provider_attempts)<=1000),
 center_count integer NOT NULL DEFAULT 0 CHECK(center_count BETWEEN 0 AND 100000)
);
CREATE TABLE discovery_private.lookup_cache (
 country_code text NOT NULL REFERENCES discovery_private.countries(code),
 language text NOT NULL CHECK(language IN ('et','en')),
 query_hash text NOT NULL CHECK(query_hash ~ '^[0-9a-f]{64}$'),
 locations jsonb NOT NULL DEFAULT '[]'::jsonb CHECK(jsonb_typeof(locations)='array' AND jsonb_array_length(locations)<=8),
 lease_id uuid UNIQUE,
 lease_until timestamptz,
 expires_at timestamptz NOT NULL CHECK(isfinite(expires_at)),
 PRIMARY KEY(country_code,language,query_hash),
 CHECK((lease_id IS NULL)=(lease_until IS NULL)),
 CHECK(lease_until IS NULL OR isfinite(lease_until))
);
ALTER TABLE discovery_private.centers ENABLE ROW LEVEL SECURITY;
ALTER TABLE discovery_private.lookup_admission ENABLE ROW LEVEL SECURITY;
ALTER TABLE discovery_private.lookup_cache ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE discovery_private.centers,discovery_private.lookup_admission,discovery_private.lookup_cache
 FROM PUBLIC,anon,authenticated,service_role;
INSERT INTO discovery_private.lookup_admission(singleton) VALUES(true);

CREATE FUNCTION discovery_private.admit()
RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_times timestamptz[];v_now timestamptz:=clock_timestamp();
BEGIN
 SELECT attempts INTO v_times FROM discovery_private.lookup_admission WHERE singleton FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'DISCOVERY_LOCATION_UNAVAILABLE' USING ERRCODE='55000'; END IF;
 SELECT coalesce(array_agg(t ORDER BY t),ARRAY[]::timestamptz[]) INTO v_times
  FROM unnest(v_times)t WHERE t>v_now-interval '1 minute';
 IF cardinality(v_times)>=120 THEN RETURN false; END IF;
 UPDATE discovery_private.lookup_admission SET attempts=array_append(v_times,v_now) WHERE singleton;
 RETURN true;
END $fn$;

CREATE FUNCTION public.reserve_discovery_location_lookup_v1(p_country_code text,p_language text,p_query_hash text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_now timestamptz;v_cache discovery_private.lookup_cache%ROWTYPE;
 v_global timestamptz[];v_public timestamptz[];v_next timestamptz;v_lease uuid;v_wait integer;
BEGIN
 IF p_country_code IS NULL OR NOT EXISTS(SELECT 1 FROM discovery_private.countries WHERE code=p_country_code)
  OR p_language IS NULL OR p_language NOT IN ('et','en') OR p_query_hash IS NULL OR p_query_hash !~ '^[0-9a-f]{64}$' THEN
  RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 IF NOT discovery_private.admit() THEN
  RETURN jsonb_build_object('state','limited','retry_after_seconds',60); END IF;
 v_now:=clock_timestamp();
 SELECT * INTO v_cache FROM discovery_private.lookup_cache
  WHERE country_code=p_country_code AND language=p_language AND query_hash=p_query_hash;
 IF FOUND AND v_cache.lease_id IS NULL AND v_cache.expires_at>v_now THEN
  RETURN jsonb_build_object('state','cached','locations',v_cache.locations); END IF;
 IF FOUND AND v_cache.lease_id IS NOT NULL AND v_cache.lease_until>v_now THEN
  RETURN jsonb_build_object('state','limited','retry_after_seconds',greatest(1,ceil(extract(epoch FROM v_cache.lease_until-v_now))::integer)); END IF;
 -- Same global provider row and spacing as authenticated profile lookup. Public
 -- admission is locked first; existing profile lookup never locks our row.
 SELECT attempts INTO v_global FROM profile_location_private.lookup_budget WHERE singleton FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'DISCOVERY_LOCATION_UNAVAILABLE' USING ERRCODE='55000'; END IF;
 SELECT provider_attempts INTO v_public FROM discovery_private.lookup_admission WHERE singleton;
 v_now:=clock_timestamp();
 SELECT coalesce(array_agg(t ORDER BY t),ARRAY[]::timestamptz[]) INTO v_global FROM unnest(v_global)t WHERE t>v_now-interval '24 hours';
 SELECT coalesce(array_agg(t ORDER BY t),ARRAY[]::timestamptz[]) INTO v_public FROM unnest(v_public)t WHERE t>v_now-interval '24 hours';
 v_next:=v_now;
 IF cardinality(v_global)>0 THEN v_next:=greatest(v_next,v_global[cardinality(v_global)]+interval '250 milliseconds'); END IF;
 IF cardinality(v_global)>=3000 THEN v_next:=greatest(v_next,v_global[1]+interval '24 hours'); END IF;
 IF cardinality(v_public)>=1000 THEN v_next:=greatest(v_next,v_public[1]+interval '24 hours'); END IF;
 IF v_next>v_now THEN
  v_wait:=least(86400,greatest(1,ceil(extract(epoch FROM v_next-v_now))::integer));
  RETURN jsonb_build_object('state','limited','retry_after_seconds',v_wait); END IF;
 -- A cache miss may reclaim only expired leases/results. No active entry is
 -- evicted to conceal uncertainty about an in-flight provider request.
 IF v_cache.country_code IS NULL AND (SELECT count(*) FROM discovery_private.lookup_cache)>=1024 THEN
  DELETE FROM discovery_private.lookup_cache WHERE expires_at<=v_now AND (lease_until IS NULL OR lease_until<=v_now);
  IF (SELECT count(*) FROM discovery_private.lookup_cache)>=1024 THEN
   RETURN jsonb_build_object('state','limited','retry_after_seconds',30); END IF;
 END IF;
 UPDATE profile_location_private.lookup_budget SET attempts=array_append(v_global,v_now) WHERE singleton;
 UPDATE discovery_private.lookup_admission SET provider_attempts=array_append(v_public,v_now) WHERE singleton;
 v_lease:=gen_random_uuid();
 INSERT INTO discovery_private.lookup_cache(country_code,language,query_hash,lease_id,lease_until,expires_at)
  VALUES(p_country_code,p_language,p_query_hash,v_lease,v_now+interval '30 seconds',v_now)
  ON CONFLICT(country_code,language,query_hash) DO UPDATE SET locations='[]',lease_id=excluded.lease_id,
   lease_until=excluded.lease_until,expires_at=excluded.expires_at;
 RETURN jsonb_build_object('state','claimed','lease_id',v_lease);
END $fn$;

CREATE FUNCTION public.complete_discovery_location_lookup_v1(p_lease_id uuid,p_locations jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_cache discovery_private.lookup_cache%ROWTYPE;v_location jsonb;v_name text;v_now timestamptz:=clock_timestamp();
BEGIN
 IF p_lease_id IS NULL OR p_locations IS NULL OR jsonb_typeof(p_locations) IS DISTINCT FROM 'array'
  OR octet_length(p_locations::text)>131072 OR jsonb_array_length(p_locations)>8 THEN
  RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO v_cache FROM discovery_private.lookup_cache WHERE lease_id=p_lease_id FOR UPDATE;
 v_now:=clock_timestamp();
 IF NOT FOUND OR v_cache.lease_until<=v_now THEN RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 SELECT CASE v_cache.language WHEN 'et' THEN et ELSE en END INTO v_name
  FROM discovery_private.countries WHERE code=v_cache.country_code;
 FOR v_location IN SELECT value FROM jsonb_array_elements(p_locations) LOOP
  IF NOT profile_location_private.valid_location(v_location)
   OR v_location->>'country_code' IS DISTINCT FROM v_cache.country_code
   OR v_location->>'country_name' IS DISTINCT FROM v_name THEN
   RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 END LOOP;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(p_locations) x GROUP BY x->>'source_id' HAVING count(*)>1) THEN
  RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 UPDATE discovery_private.lookup_cache SET locations=p_locations,lease_id=NULL,lease_until=NULL,
  expires_at=v_now+CASE WHEN jsonb_array_length(p_locations)=0 THEN interval '5 minutes' ELSE interval '24 hours' END
  WHERE country_code=v_cache.country_code AND language=v_cache.language AND query_hash=v_cache.query_hash;
 RETURN jsonb_build_object('stored',true);
END $fn$;

CREATE FUNCTION public.select_discovery_location_center_v1(p_location jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE v_center discovery_private.centers%ROWTYPE;v_hash bytea;v_count integer;
BEGIN
 IF NOT profile_location_private.valid_location(p_location) OR octet_length(p_location::text)>16384
  OR NOT EXISTS(SELECT 1 FROM discovery_private.countries WHERE code=p_location->>'country_code'
   AND p_location->>'country_name' IN (en,et)) THEN
  RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 IF NOT discovery_private.admit() THEN RAISE EXCEPTION 'DISCOVERY_LOCATION_RATE_LIMITED' USING ERRCODE='54000'; END IF;
 v_hash:=sha256(convert_to(p_location::text,'UTF8'));
 SELECT * INTO v_center FROM discovery_private.centers WHERE location_hash=v_hash;
 IF FOUND THEN
  IF v_center.location IS DISTINCT FROM p_location THEN RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 ELSE
  SELECT center_count INTO v_count FROM discovery_private.lookup_admission WHERE singleton;
  IF v_count>=100000 THEN RAISE EXCEPTION 'DISCOVERY_LOCATION_CAPACITY' USING ERRCODE='54000'; END IF;
  INSERT INTO discovery_private.centers(location,location_hash,country_code)
   VALUES(p_location,v_hash,p_location->>'country_code') RETURNING * INTO v_center;
  UPDATE discovery_private.lookup_admission SET center_count=center_count+1 WHERE singleton;
 END IF;
 RETURN jsonb_build_object('center',jsonb_build_object('id',v_center.id,'location',v_center.location));
END $fn$;

CREATE FUNCTION public.get_public_discovery_center_v1(p_center_id uuid,p_country_code text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_center discovery_private.centers%ROWTYPE;
BEGIN
 IF p_center_id IS NULL OR p_country_code IS NULL OR NOT EXISTS(SELECT 1 FROM discovery_private.countries WHERE code=p_country_code) THEN
  RAISE EXCEPTION 'DISCOVERY_LOCATION_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO v_center FROM discovery_private.centers WHERE id=p_center_id AND country_code=p_country_code;
 IF NOT FOUND THEN RETURN NULL; END IF;
 RETURN jsonb_build_object('center',jsonb_build_object('id',v_center.id,'location',v_center.location));
END $fn$;

REVOKE ALL ON FUNCTION discovery_private.admit() FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.reserve_discovery_location_lookup_v1(text,text,text),
 public.complete_discovery_location_lookup_v1(uuid,jsonb),public.select_discovery_location_center_v1(jsonb),
 public.get_public_discovery_center_v1(uuid,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.reserve_discovery_location_lookup_v1(text,text,text),
 public.complete_discovery_location_lookup_v1(uuid,jsonb),public.select_discovery_location_center_v1(jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_public_discovery_center_v1(uuid,text) TO anon,authenticated,service_role;

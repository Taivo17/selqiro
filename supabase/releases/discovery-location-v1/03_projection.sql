-- A private read index only. Original rows and their current access predicates
-- remain authoritative; this table contains no card/body/media payload.
CREATE TABLE discovery_private.offers (
 kind text COLLATE "C" NOT NULL CHECK(kind IN ('listing','horse_offer','service','job')),
 offer_id text COLLATE "C" NOT NULL CHECK(length(offer_id) BETWEEN 1 AND 64),
 scope text NOT NULL CHECK(scope IN ('marketplace','services','jobs')),
 identity_id uuid NOT NULL,
 country_code text REFERENCES discovery_private.countries(code),
 sort_at timestamptz NOT NULL CHECK(isfinite(sort_at)),
 binding_id uuid REFERENCES offer_location_private.command_locations(binding_id) ON DELETE RESTRICT,
 precision text CHECK(precision IN ('locality','region')),
 point discovery_geo_private.cube,
 PRIMARY KEY(kind,offer_id),
 CHECK((point IS NULL)=(precision IS NULL)),
 CHECK(point IS NULL OR (binding_id IS NOT NULL AND country_code IS NOT NULL
  AND discovery_geo_private.cube_dim(point)=4 AND discovery_geo_private.cube_is_point(point))),
 CHECK(scope=CASE kind WHEN 'listing' THEN 'marketplace' WHEN 'horse_offer' THEN 'marketplace' WHEN 'service' THEN 'services' ELSE 'jobs' END)
);
ALTER TABLE discovery_private.offers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE discovery_private.offers FROM PUBLIC,anon,authenticated,service_role;
CREATE INDEX discovery_offers_country_newest ON discovery_private.offers(country_code,scope,sort_at DESC,kind,offer_id);
CREATE INDEX discovery_offers_point_gist ON discovery_private.offers USING gist(point) WHERE point IS NOT NULL;

CREATE FUNCTION discovery_private.refresh(p_kind text,p_id text)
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
  SELECT h.identity_id,h.created_at,'EE' INTO v_identity,v_sort,v_country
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

CREATE FUNCTION discovery_private.refresh_source()
RETURNS trigger LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF TG_OP='DELETE' THEN PERFORM discovery_private.refresh(TG_ARGV[0],OLD.id::text); RETURN OLD; END IF;
 PERFORM discovery_private.refresh(TG_ARGV[0],NEW.id::text); RETURN NEW;
END $fn$;
CREATE FUNCTION discovery_private.refresh_binding()
RETURNS trigger LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_id text;
BEGIN
 IF TG_OP='DELETE' THEN v_id:=to_jsonb(OLD)->>TG_ARGV[1];
 ELSE v_id:=to_jsonb(NEW)->>TG_ARGV[1]; END IF;
 PERFORM discovery_private.refresh(TG_ARGV[0],v_id);
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $fn$;

CREATE TRIGGER zz_discovery_listing_source AFTER INSERT OR UPDATE OR DELETE ON public.listings
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source('listing');
CREATE TRIGGER zz_discovery_horse_source AFTER INSERT OR UPDATE OR DELETE ON public.horse_offers
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source('horse_offer');
CREATE TRIGGER zz_discovery_service_source AFTER INSERT OR UPDATE OR DELETE ON public.services
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source('service');
CREATE TRIGGER zz_discovery_job_source AFTER INSERT OR UPDATE OR DELETE ON public.jobs
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_source('job');
CREATE TRIGGER discovery_listing_binding AFTER INSERT OR UPDATE OR DELETE ON offer_location_private.listing_locations
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding('listing','listing_id');
CREATE TRIGGER discovery_horse_binding AFTER INSERT OR UPDATE OR DELETE ON offer_location_private.horse_locations
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding('horse_offer','horse_offer_id');
CREATE TRIGGER discovery_service_binding AFTER INSERT OR UPDATE OR DELETE ON offer_location_private.service_locations
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding('service','service_id');
CREATE TRIGGER discovery_job_binding AFTER INSERT OR UPDATE OR DELETE ON offer_location_private.job_locations
 FOR EACH ROW EXECUTE FUNCTION discovery_private.refresh_binding('job','job_id');
REVOKE ALL ON FUNCTION discovery_private.refresh(text,text),discovery_private.refresh_source(),discovery_private.refresh_binding()
 FROM PUBLIC,anon,authenticated,service_role;

-- Rebuild the private projection from current source identities and current
-- accepted offer binding links. No command history, profile point or precise
-- latitude/longitude column participates. No public/application row is changed.
DO $seed$
DECLARE r record;
BEGIN
 FOR r IN SELECT 'listing'::text kind,id::text id FROM public.listings
  UNION ALL SELECT 'horse_offer',id::text FROM public.horse_offers
  UNION ALL SELECT 'service',id::text FROM public.services
  UNION ALL SELECT 'job',id::text FROM public.jobs LOOP
  PERFORM discovery_private.refresh(r.kind,r.id);
 END LOOP;
END $seed$;
ANALYZE discovery_private.offers;

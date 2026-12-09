-- Add coarse, explicitly selected horse locations without touching private
-- exact coordinates, existing events or the canonical publication functions.
-- The release preflight pins these three existing bodies and current ACLs.
ALTER TABLE offer_location_private.command_locations
 DROP CONSTRAINT command_locations_offer_kind_check;
ALTER TABLE offer_location_private.command_locations
 ADD CONSTRAINT command_locations_offer_kind_check
 CHECK(offer_kind IN ('listing','service','job','horse_offer'));

CREATE OR REPLACE FUNCTION public.get_my_offer_location_binding_v1(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_offer_kind text,p_request_key uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $offer_binding_read$
DECLARE v_row offer_location_private.command_locations%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 IF p_offer_kind IS NULL OR p_offer_kind NOT IN ('listing','service','job','horse_offer') OR p_request_key IS NULL THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 SELECT * INTO v_row FROM offer_location_private.command_locations
  WHERE user_id=p_expected_user_id AND offer_kind=p_offer_kind AND request_key=p_request_key;
 IF NOT FOUND THEN RETURN jsonb_build_object('found',false,'location',NULL); END IF;
 IF v_row.identity_id IS DISTINCT FROM p_expected_identity_id THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_ACTOR_CHANGED' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('found',true,'location',v_row.location);
END;
$offer_binding_read$;

CREATE OR REPLACE FUNCTION offer_location_private.resolve_location(p_user uuid,p_identity uuid,p_kind text,p_request uuid,
 p_command jsonb,p_current jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $offer_resolve$
DECLARE v_action text; v_selection profile_location_private.selections%ROWTYPE;
 v_bound offer_location_private.command_locations%ROWTYPE; v_found boolean; v_location jsonb;
BEGIN
 IF p_user IS NULL OR p_identity IS NULL OR p_kind IS NULL OR p_kind NOT IN ('listing','service','job','horse_offer') OR p_request IS NULL
  OR jsonb_typeof(p_command) IS DISTINCT FROM 'object' OR jsonb_typeof(p_command->'action') IS DISTINCT FROM 'string'
  OR (p_current IS NOT NULL AND NOT profile_location_private.valid_location(p_current)) THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
 v_action:=p_command->>'action';
 SELECT * INTO v_bound FROM offer_location_private.command_locations
  WHERE user_id=p_user AND offer_kind=p_kind AND request_key=p_request FOR SHARE;
 v_found:=FOUND;
 IF v_found AND v_bound.identity_id IS DISTINCT FROM p_identity THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_ACTOR_CHANGED' USING ERRCODE='42501'; END IF;
 IF v_action IN ('keep','clear','replay') THEN
  IF (SELECT count(*) FROM jsonb_object_keys(p_command))<>1 THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
  IF v_action='replay' THEN
   IF NOT v_found THEN RAISE EXCEPTION 'PROFILE_EDITOR_CONFLICT' USING ERRCODE='40001'; END IF;
   RETURN v_bound.location;
  END IF;
  v_location:=CASE WHEN v_action='keep' THEN p_current ELSE NULL END;
 ELSIF v_action='select' THEN
  IF (SELECT count(*) FROM jsonb_object_keys(p_command))<>2 OR NOT p_command ? 'selection_id'
   OR jsonb_typeof(p_command->'selection_id') IS DISTINCT FROM 'string'
   OR p_command->>'selection_id' !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
  SELECT * INTO v_selection FROM profile_location_private.selections
   WHERE selection_id=(p_command->>'selection_id')::uuid FOR UPDATE;
  IF NOT FOUND OR v_selection.expires_at<=clock_timestamp() THEN
   RAISE EXCEPTION 'LOCATION_SELECTION_EXPIRED' USING ERRCODE='22023'; END IF;
  IF v_selection.user_id IS DISTINCT FROM p_user OR v_selection.identity_id IS DISTINCT FROM p_identity THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_FORBIDDEN' USING ERRCODE='42501'; END IF;
  v_location:=v_selection.location;
 ELSE RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
 IF v_found AND v_bound.location IS DISTINCT FROM v_location THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_CONFLICT' USING ERRCODE='40001'; END IF;
 RETURN v_location;
END;
$offer_resolve$;

CREATE OR REPLACE FUNCTION offer_location_private.bind_location(p_user uuid,p_identity uuid,p_kind text,p_request uuid,p_location jsonb)
RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $offer_bind$
DECLARE v_row offer_location_private.command_locations%ROWTYPE;
BEGIN
 IF p_user IS NULL OR p_identity IS NULL OR p_kind IS NULL OR p_kind NOT IN ('listing','service','job','horse_offer') OR p_request IS NULL
  OR (p_location IS NOT NULL AND NOT profile_location_private.valid_location(p_location)) THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
 INSERT INTO offer_location_private.command_locations(user_id,identity_id,offer_kind,request_key,location)
  VALUES(p_user,p_identity,p_kind,p_request,p_location)
  ON CONFLICT (user_id,offer_kind,request_key) DO NOTHING;
 SELECT * INTO STRICT v_row FROM offer_location_private.command_locations
  WHERE user_id=p_user AND offer_kind=p_kind AND request_key=p_request FOR SHARE;
 IF v_row.identity_id IS DISTINCT FROM p_identity OR v_row.location IS DISTINCT FROM p_location THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_CONFLICT' USING ERRCODE='40001'; END IF;
 RETURN v_row.binding_id;
END;
$offer_bind$;

CREATE TABLE offer_location_private.horse_attempt_locations (
 attempt_id uuid PRIMARY KEY REFERENCES horse_publication_private.commands(attempt_id) ON DELETE RESTRICT,
 binding_id uuid NOT NULL UNIQUE REFERENCES offer_location_private.command_locations(binding_id) ON DELETE RESTRICT
);
CREATE TABLE offer_location_private.horse_locations (
 horse_offer_id uuid PRIMARY KEY REFERENCES public.horse_offers(id) ON DELETE CASCADE,
 binding_id uuid NOT NULL REFERENCES offer_location_private.command_locations(binding_id) ON DELETE RESTRICT
);
ALTER TABLE offer_location_private.horse_attempt_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE offer_location_private.horse_locations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE offer_location_private.horse_attempt_locations,offer_location_private.horse_locations
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION offer_location_private.horse_location_matches(p_horse public.horse_offers,p_location jsonb)
RETURNS boolean LANGUAGE sql IMMUTABLE SECURITY DEFINER SET search_path=pg_catalog AS $horse_location_match$
 SELECT p_location IS NULL OR (
  profile_location_private.valid_location(p_location)
  AND p_location->>'country_code'='EE'
  AND p_horse.market_country_code='EE' AND p_horse.horse_location_country_code='EE'
  AND CASE WHEN p_horse.offer_type='wanted' THEN
   p_horse.details #>> '{wanted,search_area,city_or_municipality}' IS NOT DISTINCT FROM p_location->>'place_name'
   AND coalesce(p_horse.details #>> '{wanted,search_area,region}','')=p_location->>'region_name'
  ELSE p_horse.city IS NOT DISTINCT FROM p_location->>'place_name'
   AND coalesce(p_horse.region,'')=p_location->>'region_name' END
 );
$horse_location_match$;
REVOKE ALL ON FUNCTION offer_location_private.horse_location_matches(public.horse_offers,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.prepare_my_horse_publication_with_location_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_request_key uuid,p_offer_id uuid,p_expected_revision text,
 p_content jsonb,p_gallery jsonb,p_confirmations jsonb,p_policy_snapshot jsonb,p_location_command jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s'
AS $horse_location_prepare$
DECLARE v_attempt uuid; v_existing_binding uuid; v_binding uuid; v_current jsonb; v_location jsonb; v_result jsonb;
 v_horse public.horse_offers%ROWTYPE; v_proposed public.horse_offers%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 SELECT a.id,b.binding_id,l.location INTO v_attempt,v_existing_binding,v_current
 FROM listing_publication_private.attempts a
 LEFT JOIN offer_location_private.horse_attempt_locations b ON b.attempt_id=a.id
 LEFT JOIN offer_location_private.command_locations l ON l.binding_id=b.binding_id
 WHERE a.actor_user_id=p_expected_user_id AND a.request_key=p_request_key FOR UPDATE OF a;
 IF v_attempt IS NOT NULL AND v_existing_binding IS NULL THEN
  RAISE EXCEPTION 'OFFER_LOCATION_LEGACY_REQUEST' USING ERRCODE='22023'; END IF;
 IF v_attempt IS NULL AND p_offer_id IS NOT NULL THEN
  SELECT h.* INTO v_horse FROM public.horse_offers h
   WHERE h.id=p_offer_id AND h.identity_id=p_expected_identity_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'horse_offer_unavailable' USING ERRCODE='42501'; END IF;
  SELECT l.location INTO v_current FROM offer_location_private.horse_locations b
   JOIN offer_location_private.command_locations l ON l.binding_id=b.binding_id
   WHERE b.horse_offer_id=p_offer_id AND l.user_id=p_expected_user_id
    AND l.identity_id=p_expected_identity_id AND l.offer_kind='horse_offer';
 END IF;
 v_location:=offer_location_private.resolve_location(p_expected_user_id,p_expected_identity_id,
  'horse_offer',p_request_key,p_location_command,v_current);
 -- Normalize with the canonical domain validator. No private horseLat/horseLng
 -- is copied to, replaced by, or used to derive this public locality.
 IF v_location IS NOT NULL THEN
  IF v_attempt IS NOT NULL THEN
   SELECT (jsonb_populate_record(NULL::public.horse_offers,c.proposed_content)).* INTO v_proposed
    FROM horse_publication_private.commands c WHERE c.attempt_id=v_attempt;
  ELSE v_proposed:=horse_publication_private.normalize_content(v_horse,p_content); END IF;
  IF NOT coalesce(offer_location_private.horse_location_matches(v_proposed,v_location),false) THEN
   RAISE EXCEPTION 'OFFER_LOCATION_CONTENT_MISMATCH' USING ERRCODE='22023'; END IF;
 END IF;
 v_binding:=offer_location_private.bind_location(p_expected_user_id,p_expected_identity_id,
  'horse_offer',p_request_key,v_location);
 -- Existing revision, policy, account, confirmation and gallery checks remain
 -- authoritative, including its exact input fingerprint on every retry.
 v_result:=public.prepare_my_horse_publication_v1(p_expected_user_id,p_expected_identity_id,p_request_key,
  p_offer_id,p_expected_revision,p_content,p_gallery,p_confirmations,p_policy_snapshot);
 v_attempt:=(v_result->>'attempt_id')::uuid;
 IF v_attempt IS NULL OR NOT EXISTS(SELECT 1 FROM horse_publication_private.commands c
  WHERE c.attempt_id=v_attempt AND c.actor_user_id=p_expected_user_id
   AND c.identity_id=p_expected_identity_id AND c.request_key=p_request_key) THEN
  RAISE EXCEPTION 'OFFER_LOCATION_ATTEMPT_MISMATCH' USING ERRCODE='55000'; END IF;
 INSERT INTO offer_location_private.horse_attempt_locations(attempt_id,binding_id)
  VALUES(v_attempt,v_binding) ON CONFLICT(attempt_id) DO NOTHING;
 IF NOT EXISTS(SELECT 1 FROM offer_location_private.horse_attempt_locations
  WHERE attempt_id=v_attempt AND binding_id=v_binding) THEN
  RAISE EXCEPTION 'OFFER_LOCATION_REQUEST_CONFLICT' USING ERRCODE='22023'; END IF;
 PERFORM offer_location_private.consume_selection(p_expected_user_id,p_expected_identity_id,p_location_command);
 RETURN v_result;
END;
$horse_location_prepare$;
REVOKE ALL ON FUNCTION public.prepare_my_horse_publication_with_location_v1(uuid,uuid,uuid,uuid,text,jsonb,jsonb,jsonb,jsonb,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.prepare_my_horse_publication_with_location_v1(uuid,uuid,uuid,uuid,text,jsonb,jsonb,jsonb,jsonb,jsonb)
 TO authenticated;

CREATE FUNCTION offer_location_private.attach_horse_location()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $horse_location_attach$
DECLARE v_binding uuid; v_location jsonb; v_horse public.horse_offers%ROWTYPE;
BEGIN
 SELECT b.binding_id,l.location INTO v_binding,v_location
 FROM offer_location_private.horse_attempt_locations b
 JOIN offer_location_private.command_locations l ON l.binding_id=b.binding_id
  AND l.user_id=NEW.actor_user_id AND l.identity_id=NEW.identity_id
  AND l.offer_kind='horse_offer' AND l.request_key=NEW.request_key
 WHERE b.attempt_id=NEW.attempt_id;
 IF NOT FOUND THEN
  IF EXISTS(SELECT 1 FROM offer_location_private.horse_attempt_locations WHERE attempt_id=NEW.attempt_id) THEN
   RAISE EXCEPTION 'OFFER_LOCATION_BINDING_MISMATCH' USING ERRCODE='55000'; END IF;
  RETURN NEW;
 END IF;
 SELECT * INTO v_horse FROM public.horse_offers WHERE id=NEW.horse_offer_id AND identity_id=NEW.identity_id;
 IF NOT FOUND OR NEW.state IS DISTINCT FROM 'published'
  OR v_horse.current_publication_event_id IS DISTINCT FROM NEW.publication_event_id
  OR NOT coalesce(offer_location_private.horse_location_matches(v_horse,v_location),false) THEN
  RAISE EXCEPTION 'OFFER_LOCATION_CONTENT_MISMATCH' USING ERRCODE='55000'; END IF;
 INSERT INTO offer_location_private.horse_locations(horse_offer_id,binding_id)
  VALUES(NEW.horse_offer_id,v_binding) ON CONFLICT(horse_offer_id) DO UPDATE SET binding_id=excluded.binding_id;
 RETURN NEW;
END;
$horse_location_attach$;
REVOKE ALL ON FUNCTION offer_location_private.attach_horse_location() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER attach_horse_offer_location AFTER UPDATE OF state ON horse_publication_private.commands
 FOR EACH ROW WHEN(NEW.state='published' AND OLD.state IS DISTINCT FROM NEW.state)
 EXECUTE FUNCTION offer_location_private.attach_horse_location();

CREATE FUNCTION offer_location_private.invalidate_horse_location()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $horse_location_invalidate$
BEGIN
 DELETE FROM offer_location_private.horse_locations WHERE horse_offer_id=NEW.id;
 RETURN NEW;
END;
$horse_location_invalidate$;
REVOKE ALL ON FUNCTION offer_location_private.invalidate_horse_location() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER invalidate_horse_offer_location AFTER UPDATE OF market_country_code,horse_location_country_code,
 city,region,details,horse_lat,horse_lng,identity_id ON public.horse_offers FOR EACH ROW
 WHEN(OLD.market_country_code IS DISTINCT FROM NEW.market_country_code
  OR OLD.horse_location_country_code IS DISTINCT FROM NEW.horse_location_country_code
  OR OLD.identity_id IS DISTINCT FROM NEW.identity_id OR OLD.city IS DISTINCT FROM NEW.city OR OLD.region IS DISTINCT FROM NEW.region
  OR (OLD.details #> '{wanted,search_area}') IS DISTINCT FROM (NEW.details #> '{wanted,search_area}')
  OR OLD.horse_lat IS DISTINCT FROM NEW.horse_lat OR OLD.horse_lng IS DISTINCT FROM NEW.horse_lng)
 EXECUTE FUNCTION offer_location_private.invalidate_horse_location();

CREATE FUNCTION public.get_my_horse_offer_location_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_offer_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s'
AS $horse_location_read$
DECLARE v_location jsonb;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 IF NOT EXISTS(SELECT 1 FROM public.horse_offers WHERE id=p_offer_id AND identity_id=p_expected_identity_id) THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_FORBIDDEN' USING ERRCODE='42501'; END IF;
 SELECT l.location INTO v_location FROM offer_location_private.horse_locations b
  JOIN offer_location_private.command_locations l ON l.binding_id=b.binding_id
  JOIN public.horse_offers h ON h.id=b.horse_offer_id
  WHERE b.horse_offer_id=p_offer_id AND l.identity_id=p_expected_identity_id AND l.offer_kind='horse_offer'
   AND offer_location_private.horse_location_matches(h,l.location);
 RETURN jsonb_build_object('location',v_location);
END;
$horse_location_read$;
REVOKE ALL ON FUNCTION public.get_my_horse_offer_location_v1(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_horse_offer_location_v1(uuid,uuid,uuid) TO authenticated;

-- Add a separately confirmed coarse location to NEW ordinary publication intents.
-- The accepted v1 content fingerprint, payload, image pipeline and final receipt
-- remain unchanged. Historical attempts and listings are never populated.
CREATE TABLE offer_location_private.listing_attempt_locations (
 attempt_id uuid PRIMARY KEY REFERENCES listing_publication_private.attempts(id) ON DELETE RESTRICT,
 binding_id uuid NOT NULL UNIQUE REFERENCES offer_location_private.command_locations(binding_id) ON DELETE RESTRICT
);
CREATE TABLE offer_location_private.listing_locations (
 listing_id bigint PRIMARY KEY REFERENCES public.listings(id) ON DELETE CASCADE,
 binding_id uuid NOT NULL REFERENCES offer_location_private.command_locations(binding_id) ON DELETE RESTRICT
);
ALTER TABLE offer_location_private.listing_attempt_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE offer_location_private.listing_locations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON offer_location_private.listing_attempt_locations,offer_location_private.listing_locations
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.prepare_my_listing_publication_with_location_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_request_key uuid,
 p_input jsonb,p_images jsonb,p_location_command jsonb
) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path=pg_catalog SET lock_timeout='2s' AS $listing_location_prepare$
DECLARE v_attempt uuid; v_existing_binding uuid; v_binding uuid; v_current jsonb;
 v_location jsonb; v_result jsonb; v_normalized jsonb;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_AUTH_CHANGED' USING ERRCODE='42501';
 END IF;
 -- Account -> profile -> identity is the common owner lock order. It also
 -- serializes a legacy prepare racing this new wrapper for the same owner.
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 SELECT a.id,b.binding_id,c.location INTO v_attempt,v_existing_binding,v_current
 FROM listing_publication_private.attempts a
 LEFT JOIN offer_location_private.listing_attempt_locations b ON b.attempt_id=a.id
 LEFT JOIN offer_location_private.command_locations c ON c.binding_id=b.binding_id
 WHERE a.actor_user_id=p_expected_user_id AND a.request_key=p_request_key
 FOR UPDATE OF a;
 IF v_attempt IS NOT NULL AND v_existing_binding IS NULL THEN
  RAISE EXCEPTION 'OFFER_LOCATION_LEGACY_REQUEST' USING ERRCODE='22023';
 END IF;
 v_location:=offer_location_private.resolve_location(p_expected_user_id,p_expected_identity_id,
  'listing',p_request_key,p_location_command,v_current);
 v_normalized:=public.normalize_listing_creation_v1(p_input);
 IF v_location IS NOT NULL AND (
  v_normalized->'location'->>'country' IS DISTINCT FROM v_location->>'country_name'
  OR v_normalized->'location'->>'city' IS DISTINCT FROM v_location->>'place_name'
 ) THEN RAISE EXCEPTION 'OFFER_LOCATION_CONTENT_MISMATCH' USING ERRCODE='22023'; END IF;
 -- A failure in either binding or the accepted prepare rolls back both. The old
 -- function still checks its immutable content/images fingerprint on every retry.
 v_binding:=offer_location_private.bind_location(p_expected_user_id,p_expected_identity_id,
  'listing',p_request_key,v_location);
 v_result:=public.prepare_my_listing_publication_v1(p_expected_user_id,p_expected_identity_id,
  p_request_key,p_input,p_images);
 IF v_existing_binding IS NULL AND v_result->>'replayed'='true' THEN
  RAISE EXCEPTION 'OFFER_LOCATION_LEGACY_REQUEST' USING ERRCODE='22023';
 END IF;
 v_attempt:=(v_result->>'attempt_id')::uuid;
 IF v_attempt IS NULL OR NOT EXISTS(
  SELECT 1 FROM listing_publication_private.attempts a WHERE a.id=v_attempt
   AND a.actor_user_id=p_expected_user_id AND a.identity_id=p_expected_identity_id AND a.request_key=p_request_key
 ) THEN RAISE EXCEPTION 'OFFER_LOCATION_ATTEMPT_MISMATCH' USING ERRCODE='55000'; END IF;
 INSERT INTO offer_location_private.listing_attempt_locations(attempt_id,binding_id)
 VALUES(v_attempt,v_binding) ON CONFLICT(attempt_id) DO NOTHING;
 IF NOT EXISTS(SELECT 1 FROM offer_location_private.listing_attempt_locations
  WHERE attempt_id=v_attempt AND binding_id=v_binding) THEN
  RAISE EXCEPTION 'OFFER_LOCATION_REQUEST_CONFLICT' USING ERRCODE='22023';
 END IF;
 PERFORM offer_location_private.consume_selection(p_expected_user_id,p_expected_identity_id,p_location_command);
 RETURN v_result;
END;
$listing_location_prepare$;
REVOKE ALL ON FUNCTION public.prepare_my_listing_publication_with_location_v1(uuid,uuid,uuid,jsonb,jsonb,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.prepare_my_listing_publication_with_location_v1(uuid,uuid,uuid,jsonb,jsonb,jsonb)
 TO authenticated;

CREATE FUNCTION offer_location_private.attach_listing_location()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $listing_location_attach$
DECLARE v_binding uuid; v_location jsonb; v_user uuid; v_identity uuid;
BEGIN
 SELECT b.binding_id,c.location,a.actor_user_id,a.identity_id
 INTO v_binding,v_location,v_user,v_identity
 FROM offer_location_private.listing_attempt_locations b
 JOIN listing_publication_private.attempts a ON a.id=b.attempt_id
 JOIN offer_location_private.command_locations c ON c.binding_id=b.binding_id
  AND c.user_id=a.actor_user_id AND c.identity_id=a.identity_id
  AND c.offer_kind='listing' AND c.request_key=a.request_key
 WHERE b.attempt_id=NEW.attempt_id;
 IF NOT FOUND THEN
  IF EXISTS(SELECT 1 FROM offer_location_private.listing_attempt_locations WHERE attempt_id=NEW.attempt_id) THEN
   RAISE EXCEPTION 'OFFER_LOCATION_BINDING_MISMATCH' USING ERRCODE='55000';
  END IF;
  RETURN NEW; -- An accepted older intent retains its original finalization path.
 END IF;
 IF NEW.state IS DISTINCT FROM 'published' OR NOT EXISTS(
  SELECT 1 FROM public.listings l WHERE l.id=NEW.listing_id
   AND l.identity_id=v_identity AND l.created_by_user_id=v_user
   AND (v_location IS NULL OR (l.country IS NOT DISTINCT FROM v_location->>'country_name'
    AND l.city IS NOT DISTINCT FROM v_location->>'place_name'))
 ) THEN RAISE EXCEPTION 'OFFER_LOCATION_CONTENT_MISMATCH' USING ERRCODE='55000'; END IF;
 INSERT INTO offer_location_private.listing_locations(listing_id,binding_id) VALUES(NEW.listing_id,v_binding);
 RETURN NEW;
END;
$listing_location_attach$;
REVOKE ALL ON FUNCTION offer_location_private.attach_listing_location() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER attach_offer_location AFTER INSERT ON listing_publication_private.publications
 FOR EACH ROW EXECUTE FUNCTION offer_location_private.attach_listing_location();

CREATE FUNCTION offer_location_private.invalidate_listing_location()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $listing_location_invalidate$
BEGIN
 -- A legacy manual edit cannot leave a verified point for a different place.
 -- The immutable request evidence remains; no new location is inferred from text.
 DELETE FROM offer_location_private.listing_locations WHERE listing_id=NEW.id;
 RETURN NEW;
END;
$listing_location_invalidate$;
REVOKE ALL ON FUNCTION offer_location_private.invalidate_listing_location() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER invalidate_offer_location AFTER UPDATE OF country,city,listing_lat,listing_lng ON public.listings
 FOR EACH ROW WHEN (OLD.country IS DISTINCT FROM NEW.country OR OLD.city IS DISTINCT FROM NEW.city
  OR OLD.listing_lat IS DISTINCT FROM NEW.listing_lat OR OLD.listing_lng IS DISTINCT FROM NEW.listing_lng)
 EXECUTE FUNCTION offer_location_private.invalidate_listing_location();

-- ASUKOHT-2: coarse offer locations. No old row backfill, no new provider, no exact-address copy.
CREATE SCHEMA offer_location_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA offer_location_private FROM PUBLIC,anon,authenticated,service_role;

CREATE TABLE offer_location_private.command_locations (
 binding_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 offer_kind text NOT NULL CHECK(offer_kind IN ('listing','service','job')),
 request_key uuid NOT NULL,
 location jsonb CHECK(location IS NULL OR profile_location_private.valid_location(location)),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp() CHECK(isfinite(created_at)),
 UNIQUE(user_id,offer_kind,request_key)
);
ALTER TABLE offer_location_private.command_locations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE offer_location_private.command_locations FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION offer_location_private.protect_binding()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $offer_binding_immutable$
BEGIN
 RAISE EXCEPTION 'OFFER_LOCATION_IMMUTABLE' USING ERRCODE='55000';
END;
$offer_binding_immutable$;
REVOKE ALL ON FUNCTION offer_location_private.protect_binding() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER offer_location_binding_immutable BEFORE UPDATE ON offer_location_private.command_locations
 FOR EACH ROW EXECUTE FUNCTION offer_location_private.protect_binding();

CREATE FUNCTION public.get_my_offer_location_default_v1(p_expected_user_id uuid,p_expected_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $offer_default$
DECLARE v_location jsonb;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 SELECT l.location INTO v_location FROM profile_location_private.profile_locations l
  JOIN public.identity_profiles p ON p.identity_id=l.identity_id
  WHERE l.identity_id=p_expected_identity_id AND l.location->>'country_name'=p.country AND l.location->>'place_name'=p.city;
 RETURN jsonb_build_object('location',v_location);
END;
$offer_default$;
REVOKE ALL ON FUNCTION public.get_my_offer_location_default_v1(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_offer_location_default_v1(uuid,uuid) TO authenticated;

CREATE FUNCTION public.get_my_offer_location_binding_v1(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_offer_kind text,p_request_key uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $offer_binding_read$
DECLARE v_row offer_location_private.command_locations%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 IF p_offer_kind IS NULL OR p_offer_kind NOT IN ('listing','service','job') OR p_request_key IS NULL THEN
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
REVOKE ALL ON FUNCTION public.get_my_offer_location_binding_v1(uuid,uuid,text,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_offer_location_binding_v1(uuid,uuid,text,uuid) TO authenticated;

-- Caller has already locked the active owner and the canonical domain entity.
-- A replay can use only an immutable existing binding. It never resolves today's profile.
CREATE FUNCTION offer_location_private.resolve_location(p_user uuid,p_identity uuid,p_kind text,p_request uuid,
 p_command jsonb,p_current jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $offer_resolve$
DECLARE v_action text; v_selection profile_location_private.selections%ROWTYPE;
 v_bound offer_location_private.command_locations%ROWTYPE; v_found boolean; v_location jsonb;
BEGIN
 IF p_user IS NULL OR p_identity IS NULL OR p_kind IS NULL OR p_kind NOT IN ('listing','service','job') OR p_request IS NULL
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
REVOKE ALL ON FUNCTION offer_location_private.resolve_location(uuid,uuid,text,uuid,jsonb,jsonb) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION offer_location_private.bind_location(p_user uuid,p_identity uuid,p_kind text,p_request uuid,p_location jsonb)
RETURNS uuid LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $offer_bind$
DECLARE v_row offer_location_private.command_locations%ROWTYPE;
BEGIN
 IF p_user IS NULL OR p_identity IS NULL OR p_kind IS NULL OR p_kind NOT IN ('listing','service','job') OR p_request IS NULL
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
REVOKE ALL ON FUNCTION offer_location_private.bind_location(uuid,uuid,text,uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION offer_location_private.consume_selection(p_user uuid,p_identity uuid,p_command jsonb)
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $offer_consume$
BEGIN
 IF p_command->>'action'='select' THEN
  DELETE FROM profile_location_private.selections WHERE selection_id=(p_command->>'selection_id')::uuid
   AND user_id=p_user AND identity_id=p_identity;
 END IF;
END;
$offer_consume$;
REVOKE ALL ON FUNCTION offer_location_private.consume_selection(uuid,uuid,jsonb) FROM PUBLIC,anon,authenticated,service_role;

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

-- A service keeps one immutable location decision with each new publication
-- command. The accepted content snapshots, receipts and legacy RPCs stay v1.
CREATE TABLE offer_location_private.service_command_locations (
 attempt_id uuid PRIMARY KEY REFERENCES service_publication_private.commands(attempt_id) ON DELETE RESTRICT,
 binding_id uuid NOT NULL UNIQUE REFERENCES offer_location_private.command_locations(binding_id) ON DELETE RESTRICT
);
CREATE TABLE offer_location_private.service_locations (
 service_id uuid PRIMARY KEY REFERENCES public.services(id) ON DELETE CASCADE,
 binding_id uuid NOT NULL REFERENCES offer_location_private.command_locations(binding_id) ON DELETE RESTRICT
);
ALTER TABLE offer_location_private.service_command_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE offer_location_private.service_locations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON offer_location_private.service_command_locations,offer_location_private.service_locations
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION offer_location_private.protect_service_location_command()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $service_location_immutable$
BEGIN RAISE EXCEPTION 'OFFER_LOCATION_COMMAND_IMMUTABLE' USING ERRCODE='55000'; END;
$service_location_immutable$;
REVOKE ALL ON FUNCTION offer_location_private.protect_service_location_command() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER service_location_command_immutable BEFORE UPDATE OR DELETE ON offer_location_private.service_command_locations
 FOR EACH ROW EXECUTE FUNCTION offer_location_private.protect_service_location_command();

CREATE FUNCTION public.prepare_my_service_publication_with_location_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_request_key uuid,p_service_id uuid,p_expected_revision text,
 p_content jsonb,p_gallery jsonb,p_policy_snapshot jsonb,p_location_command jsonb
) RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s'
AS $service_location_prepare$
DECLARE v_attempt uuid; v_prior_binding uuid; v_binding uuid; v_current jsonb; v_location jsonb;
 v_service public.services%ROWTYPE; v_result jsonb;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_AUTH_CHANGED' USING ERRCODE='42501';
 END IF;
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 SELECT a.id,b.binding_id INTO v_attempt,v_prior_binding
 FROM listing_publication_private.attempts a
 LEFT JOIN offer_location_private.service_command_locations b ON b.attempt_id=a.id
 WHERE a.actor_user_id=p_expected_user_id AND a.request_key=p_request_key FOR UPDATE OF a;
 IF v_attempt IS NOT NULL AND v_prior_binding IS NULL THEN
  RAISE EXCEPTION 'OFFER_LOCATION_LEGACY_REQUEST' USING ERRCODE='22023';
 END IF;
 IF v_attempt IS NOT NULL THEN
  -- Replay resolves the original binding before examining a subsequently edited
  -- service. The legacy prepare independently checks its exact old fingerprint.
  v_location:=offer_location_private.resolve_location(p_expected_user_id,p_expected_identity_id,
   'service',p_request_key,p_location_command,NULL);
  v_binding:=offer_location_private.bind_location(p_expected_user_id,p_expected_identity_id,
   'service',p_request_key,v_location);
  IF v_prior_binding IS DISTINCT FROM v_binding THEN
   RAISE EXCEPTION 'OFFER_LOCATION_REQUEST_CONFLICT' USING ERRCODE='22023';
  END IF;
  RETURN public.prepare_my_service_publication_v1(p_expected_user_id,p_expected_identity_id,p_request_key,
   p_service_id,p_expected_revision,p_content,p_gallery,p_policy_snapshot);
 END IF;
 IF p_service_id IS NOT NULL THEN
  SELECT * INTO v_service FROM public.services WHERE id=p_service_id AND identity_id=p_expected_identity_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'service_unavailable' USING ERRCODE='42501'; END IF;
  SELECT c.location INTO v_current FROM offer_location_private.service_locations l
   JOIN offer_location_private.command_locations c ON c.binding_id=l.binding_id
   WHERE l.service_id=p_service_id AND c.identity_id=p_expected_identity_id AND c.offer_kind='service';
 END IF;
 v_location:=offer_location_private.resolve_location(p_expected_user_id,p_expected_identity_id,
  'service',p_request_key,p_location_command,v_current);
 IF v_location IS NOT NULL AND (p_content->>'country' IS DISTINCT FROM v_location->>'country_name'
  OR p_content->>'city' IS DISTINCT FROM v_location->>'place_name') THEN
  RAISE EXCEPTION 'OFFER_LOCATION_CONTENT_MISMATCH' USING ERRCODE='22023';
 END IF;
 IF v_location IS NULL THEN
  IF p_location_command->>'action'='keep' AND p_service_id IS NOT NULL THEN
   -- A legacy unconfirmed location may be kept verbatim, never inferred from its text.
   IF p_content->>'country' IS DISTINCT FROM v_service.country OR p_content->>'city' IS DISTINCT FROM v_service.city THEN
    RAISE EXCEPTION 'OFFER_LOCATION_CONTENT_MISMATCH' USING ERRCODE='22023';
   END IF;
  ELSIF p_content->>'country' IS NOT NULL OR p_content->>'city' IS NOT NULL THEN
   RAISE EXCEPTION 'OFFER_LOCATION_CONTENT_MISMATCH' USING ERRCODE='22023';
  END IF;
 END IF;
 v_binding:=offer_location_private.bind_location(p_expected_user_id,p_expected_identity_id,'service',p_request_key,v_location);
 v_result:=public.prepare_my_service_publication_v1(p_expected_user_id,p_expected_identity_id,p_request_key,
  p_service_id,p_expected_revision,p_content,p_gallery,p_policy_snapshot);
 v_attempt:=(v_result->>'attempt_id')::uuid;
 IF v_attempt IS NULL OR NOT EXISTS(SELECT 1 FROM service_publication_private.commands c
  WHERE c.attempt_id=v_attempt AND c.actor_user_id=p_expected_user_id AND c.identity_id=p_expected_identity_id
   AND c.request_key=p_request_key AND c.state='prepared') THEN
  RAISE EXCEPTION 'OFFER_LOCATION_ATTEMPT_MISMATCH' USING ERRCODE='55000';
 END IF;
 INSERT INTO offer_location_private.service_command_locations(attempt_id,binding_id) VALUES(v_attempt,v_binding);
 PERFORM offer_location_private.consume_selection(p_expected_user_id,p_expected_identity_id,p_location_command);
 RETURN v_result;
END;
$service_location_prepare$;
REVOKE ALL ON FUNCTION public.prepare_my_service_publication_with_location_v1(uuid,uuid,uuid,uuid,text,jsonb,jsonb,jsonb,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.prepare_my_service_publication_with_location_v1(uuid,uuid,uuid,uuid,text,jsonb,jsonb,jsonb,jsonb)
 TO authenticated;

CREATE FUNCTION offer_location_private.attach_service_location()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $service_location_attach$
DECLARE v_binding uuid; v_location jsonb;
BEGIN
 SELECT b.binding_id,c.location INTO v_binding,v_location
 FROM offer_location_private.service_command_locations b
 JOIN offer_location_private.command_locations c ON c.binding_id=b.binding_id
  AND c.user_id=NEW.actor_user_id AND c.identity_id=NEW.identity_id
  AND c.offer_kind='service' AND c.request_key=NEW.request_key
 WHERE b.attempt_id=NEW.attempt_id;
 IF NOT FOUND THEN
  IF EXISTS(SELECT 1 FROM offer_location_private.service_command_locations WHERE attempt_id=NEW.attempt_id) THEN
   RAISE EXCEPTION 'OFFER_LOCATION_BINDING_MISMATCH' USING ERRCODE='55000';
  END IF;
  RETURN NEW;
 END IF;
 IF NOT EXISTS(SELECT 1 FROM public.services s WHERE s.id=NEW.service_id AND s.identity_id=NEW.identity_id
  AND s.edit_revision=NEW.published_revision AND (v_location IS NULL OR
   (s.country IS NOT DISTINCT FROM v_location->>'country_name' AND s.city IS NOT DISTINCT FROM v_location->>'place_name'))) THEN
  RAISE EXCEPTION 'OFFER_LOCATION_CONTENT_MISMATCH' USING ERRCODE='55000';
 END IF;
 IF v_location IS NULL THEN
  DELETE FROM offer_location_private.service_locations WHERE service_id=NEW.service_id;
 ELSE
  INSERT INTO offer_location_private.service_locations(service_id,binding_id) VALUES(NEW.service_id,v_binding)
   ON CONFLICT(service_id) DO UPDATE SET binding_id=excluded.binding_id;
 END IF;
 RETURN NEW;
END;
$service_location_attach$;
REVOKE ALL ON FUNCTION offer_location_private.attach_service_location() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER attach_offer_location AFTER UPDATE OF state ON service_publication_private.commands
 FOR EACH ROW WHEN(OLD.state='prepared' AND NEW.state='published')
 EXECUTE FUNCTION offer_location_private.attach_service_location();

CREATE FUNCTION offer_location_private.invalidate_service_location()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $service_location_invalidate$
BEGIN
 DELETE FROM offer_location_private.service_locations WHERE service_id=NEW.id;
 RETURN NEW;
END;
$service_location_invalidate$;
REVOKE ALL ON FUNCTION offer_location_private.invalidate_service_location() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER invalidate_offer_location AFTER UPDATE OF country,city,service_lat,service_lng ON public.services
 FOR EACH ROW WHEN(OLD.country IS DISTINCT FROM NEW.country OR OLD.city IS DISTINCT FROM NEW.city
  OR OLD.service_lat IS DISTINCT FROM NEW.service_lat OR OLD.service_lng IS DISTINCT FROM NEW.service_lng)
 EXECUTE FUNCTION offer_location_private.invalidate_service_location();

CREATE FUNCTION public.get_my_service_publication_with_location_v1(p_expected_user_id uuid,p_expected_identity_id uuid,p_service_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s'
AS $service_location_owner$
DECLARE v_snapshot jsonb; v_location jsonb;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_AUTH_CHANGED' USING ERRCODE='42501';
 END IF;
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 v_snapshot:=public.get_my_service_publication_snapshot_v1(p_expected_user_id,p_expected_identity_id,p_service_id);
 IF v_snapshot IS NOT NULL THEN
  SELECT c.location INTO v_location FROM offer_location_private.service_locations l
   JOIN offer_location_private.command_locations c ON c.binding_id=l.binding_id
   WHERE l.service_id=p_service_id AND c.identity_id=p_expected_identity_id AND c.offer_kind='service';
  IF v_location IS NOT NULL AND (v_snapshot->'content'->>'country' IS DISTINCT FROM v_location->>'country_name'
   OR v_snapshot->'content'->>'city' IS DISTINCT FROM v_location->>'place_name') THEN
   RAISE EXCEPTION 'OFFER_LOCATION_CONTENT_MISMATCH' USING ERRCODE='55000';
  END IF;
 END IF;
 RETURN jsonb_build_object('snapshot',v_snapshot,'location',v_location);
END;
$service_location_owner$;
REVOKE ALL ON FUNCTION public.get_my_service_publication_with_location_v1(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_service_publication_with_location_v1(uuid,uuid,uuid) TO authenticated;

-- A job owns one pointer to an immutable coarse location. Profile changes never move it.
CREATE TABLE offer_location_private.job_locations (
 job_id uuid PRIMARY KEY REFERENCES public.jobs(id) ON DELETE CASCADE,
 binding_id uuid NOT NULL REFERENCES offer_location_private.command_locations(binding_id) ON DELETE RESTRICT
);
ALTER TABLE offer_location_private.job_locations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE offer_location_private.job_locations FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION offer_location_private.invalidate_job_location()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $job_location_invalidate$
BEGIN
 DELETE FROM offer_location_private.job_locations WHERE job_id=NEW.id;
 RETURN NEW;
END;
$job_location_invalidate$;
REVOKE ALL ON FUNCTION offer_location_private.invalidate_job_location() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER job_location_text_changed_v1 AFTER UPDATE OF country_code,city,location_label ON public.jobs
 FOR EACH ROW WHEN (OLD.country_code IS DISTINCT FROM NEW.country_code OR OLD.city IS DISTINCT FROM NEW.city
  OR OLD.location_label IS DISTINCT FROM NEW.location_label)
 EXECUTE FUNCTION offer_location_private.invalidate_job_location();

CREATE FUNCTION public.get_my_job_with_location_v2(p_expected_user_id uuid,p_expected_identity_id uuid,p_job_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET timezone='UTC' SET lock_timeout='2s' AS $job_location_read$
DECLARE reply jsonb;
BEGIN
 PERFORM jobs_private.require_actor(p_expected_user_id,p_expected_identity_id);
 -- One statement snapshot keeps the old owner record and its point in the same revision.
 SELECT jsonb_build_object('job',jobs_private.owner_fields(j,p_expected_user_id),'location',b.location) INTO reply
 FROM public.jobs j LEFT JOIN offer_location_private.job_locations l ON l.job_id=j.id
 LEFT JOIN offer_location_private.command_locations b ON b.binding_id=l.binding_id
  AND b.offer_kind='job' AND b.identity_id=j.identity_id
 WHERE j.id=p_job_id AND j.identity_id=p_expected_identity_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'job_unavailable' USING ERRCODE='42501'; END IF;
 RETURN reply;
END;
$job_location_read$;
REVOKE ALL ON FUNCTION public.get_my_job_with_location_v2(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_job_with_location_v2(uuid,uuid,uuid) TO authenticated;

-- Save-only V2: original request bytes are retained; V1 content, operations and receipts stay unchanged.
CREATE FUNCTION public.save_my_job_with_location_v2(p_expected_user_id uuid,p_expected_identity_id uuid,p_request_key uuid,
 p_request jsonb,p_location_command jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET timezone='UTC' SET lock_timeout='2s' AS $job_location_save$
DECLARE j public.jobs%ROWTYPE; r jobs_private.requests%ROWTYPE; bound offer_location_private.command_locations%ROWTYPE;
 job_id uuid; revision bigint; normalized jsonb; fingerprint bytea; reply jsonb; chosen jsonb; current_location jsonb;
 command jsonb; action text; binding uuid; changed boolean:=false; t timestamptz; account_owner uuid;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'job_identity_forbidden' USING ERRCODE='42501'; END IF;
 -- New confirmed-place writes use current launch owner admission, including private profiles.
 -- Existing V1 business-member writes and their receipts are not changed by this release.
 -- The shared owner admission locks account availability before profile/identity/business rows.
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 PERFORM jobs_private.require_actor(p_expected_user_id,p_expected_identity_id);
 PERFORM jobs_private.require_key(p_request_key);
 IF p_request IS NULL OR jsonb_typeof(p_request)<>'object' OR octet_length(p_request::text)>120000
  OR (SELECT count(*) FROM jsonb_object_keys(p_request))<>5
  OR NOT p_request ?& ARRAY['job_id','expected_revision','content','policy_snapshot','location'] THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 command:=p_request->'location'; action:=command->>'action';
 IF jsonb_typeof(command) IS DISTINCT FROM 'object' OR action IS NULL OR action NOT IN('select','keep','clear') THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 IF action='select' THEN
  IF (SELECT count(*) FROM jsonb_object_keys(command))<>2 OR NOT command ? 'selection'
   OR jsonb_typeof(command->'selection') IS DISTINCT FROM 'object'
   OR (SELECT count(*) FROM jsonb_object_keys(command->'selection'))<>3
   OR NOT (command->'selection') ?& ARRAY['location','proof','expires_at']
   OR NOT profile_location_private.valid_location(command#>'{selection,location}')
   OR jsonb_typeof(command#>'{selection,proof}') IS DISTINCT FROM 'string'
   OR char_length(command#>>'{selection,proof}') NOT BETWEEN 1 AND 16384
   OR command#>>'{selection,proof}' !~ '^[A-Za-z0-9._-]+$'
   OR jsonb_typeof(command#>'{selection,expires_at}') IS DISTINCT FROM 'number'
   OR command#>>'{selection,expires_at}' !~ '^[1-9][0-9]{0,15}$' THEN
   RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 ELSIF (SELECT count(*) FROM jsonb_object_keys(command))<>1 THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 fingerprint:=sha256(convert_to(jsonb_build_object('identity',p_expected_identity_id,'operation','save','request',p_request)::text,'UTF8'));
 SELECT * INTO r FROM jobs_private.requests WHERE actor_user_id=p_expected_user_id AND request_key=p_request_key;
 IF FOUND THEN
  IF r.identity_id IS DISTINCT FROM p_expected_identity_id OR r.operation IS DISTINCT FROM 'save'
   OR r.request_hash IS DISTINCT FROM fingerprint OR r.request IS DISTINCT FROM p_request OR r.result->>'schema_version' IS DISTINCT FROM '2' THEN
   RAISE EXCEPTION 'job_request_conflict' USING ERRCODE='22023'; END IF;
  SELECT * INTO bound FROM offer_location_private.command_locations
   WHERE user_id=p_expected_user_id AND offer_kind='job' AND request_key=p_request_key;
  IF NOT FOUND OR bound.identity_id IS DISTINCT FROM p_expected_identity_id
   OR r.result->'location' IS DISTINCT FROM coalesce(bound.location,'null'::jsonb) THEN
   RAISE EXCEPTION 'job_request_conflict' USING ERRCODE='22023'; END IF;
  -- Historical replay is independent of the current revision and of expired selection proofs.
  RETURN r.result;
 END IF;
 IF EXISTS(SELECT 1 FROM offer_location_private.command_locations
  WHERE user_id=p_expected_user_id AND offer_kind='job' AND request_key=p_request_key)
  OR p_location_command->>'action'='replay' THEN
  RAISE EXCEPTION 'job_request_conflict' USING ERRCODE='40001'; END IF;
 IF p_location_command->>'action' IS DISTINCT FROM action THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 SELECT CASE WHEN i.type='private' THEN i.user_id WHEN i.type='business' THEN b.owner_user_id END
 INTO account_owner FROM public.identities i LEFT JOIN public.business_accounts b ON b.id=i.business_account_id
 WHERE i.id=p_expected_identity_id;
 PERFORM jobs_private.require_available_accounts_v1(p_expected_user_id,account_owner);
 IF jsonb_typeof(p_request->'job_id') NOT IN('string','null')
  OR jsonb_typeof(p_request->'expected_revision') NOT IN('string','null') THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 job_id:=(p_request->>'job_id')::uuid;
 IF job_id IS NOT NULL THEN
  revision:=jobs_private.require_revision(p_request->>'expected_revision');
  SELECT * INTO j FROM public.jobs WHERE id=job_id AND identity_id=p_expected_identity_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'job_unavailable' USING ERRCODE='42501'; END IF;
  IF j.edit_revision<>revision THEN RAISE EXCEPTION 'job_edit_conflict' USING ERRCODE='40001'; END IF;
  SELECT b.location INTO current_location FROM offer_location_private.job_locations l
   JOIN offer_location_private.command_locations b ON b.binding_id=l.binding_id AND b.offer_kind='job'
   AND b.identity_id=p_expected_identity_id WHERE l.job_id=j.id;
 ELSIF p_request->>'expected_revision' IS NOT NULL THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 normalized:=jobs_private.normalize_content(p_request->'content');
 chosen:=offer_location_private.resolve_location(p_expected_user_id,p_expected_identity_id,'job',p_request_key,p_location_command,current_location);
 IF action='select' AND chosen IS DISTINCT FROM command#>'{selection,location}'
  OR action='clear' AND chosen IS NOT NULL THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 IF chosen IS NOT NULL AND (chosen->>'country_code' IS DISTINCT FROM normalized->>'countryCode'
  OR chosen->>'place_name' IS DISTINCT FROM normalized->>'city' OR normalized->>'locationLabel' IS NOT NULL) THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 IF job_id IS NULL OR j.status='draft' THEN
  IF p_request->'policy_snapshot' IS DISTINCT FROM '[]'::jsonb THEN
   RAISE EXCEPTION 'job_draft_policy_invalid' USING ERRCODE='22023'; END IF;
 ELSE PERFORM jobs_private.accept_policies(p_expected_user_id,p_expected_identity_id,p_request->'policy_snapshot'); END IF;
 t:=clock_timestamp();
 IF job_id IS NULL THEN
  INSERT INTO public.jobs(identity_id,created_by_user_id,title,description,category,country_code,city,location_label,
   workplace_type,employment_type,working_time,salary_min,salary_max,salary_currency,salary_period,created_at,updated_at)
  VALUES(p_expected_identity_id,p_expected_user_id,normalized->>'title',normalized->>'description',normalized->>'category',normalized->>'countryCode',
   normalized->>'city',normalized->>'locationLabel',normalized->>'workplaceType',normalized->>'employmentType',normalized->>'workingTime',
   (normalized->>'salaryMin')::numeric,(normalized->>'salaryMax')::numeric,normalized->>'salaryCurrency',normalized->>'salaryPeriod',t,t)
  RETURNING * INTO j; changed:=true;
 ELSIF jobs_private.content(j) IS DISTINCT FROM normalized OR current_location IS DISTINCT FROM chosen THEN
  UPDATE public.jobs SET title=normalized->>'title',description=normalized->>'description',category=normalized->>'category',
   country_code=normalized->>'countryCode',city=normalized->>'city',location_label=normalized->>'locationLabel',
   workplace_type=normalized->>'workplaceType',employment_type=normalized->>'employmentType',working_time=normalized->>'workingTime',
   salary_min=(normalized->>'salaryMin')::numeric,salary_max=(normalized->>'salaryMax')::numeric,
   salary_currency=normalized->>'salaryCurrency',salary_period=normalized->>'salaryPeriod',edit_revision=edit_revision+1,updated_at=t
  WHERE id=j.id RETURNING * INTO j; changed:=true;
 END IF;
 binding:=offer_location_private.bind_location(p_expected_user_id,p_expected_identity_id,'job',p_request_key,chosen);
 IF chosen IS NULL THEN DELETE FROM offer_location_private.job_locations l WHERE l.job_id=j.id;
 ELSE INSERT INTO offer_location_private.job_locations(job_id,binding_id) VALUES(j.id,binding)
  ON CONFLICT ON CONSTRAINT job_locations_pkey DO UPDATE SET binding_id=EXCLUDED.binding_id; END IF;
 reply:=jsonb_build_object('schema_version',2,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,
  'request_key',p_request_key,'operation','save','job',jobs_private.owner_fields(j,p_expected_user_id),'changed',changed,'location',chosen);
 INSERT INTO jobs_private.requests(actor_user_id,request_key,identity_id,operation,request,request_hash,result)
  VALUES(p_expected_user_id,p_request_key,p_expected_identity_id,'save',p_request,fingerprint,reply);
 PERFORM offer_location_private.consume_selection(p_expected_user_id,p_expected_identity_id,p_location_command);
 RETURN reply;
END;
$job_location_save$;
REVOKE ALL ON FUNCTION public.save_my_job_with_location_v2(uuid,uuid,uuid,jsonb,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.save_my_job_with_location_v2(uuid,uuid,uuid,jsonb,jsonb) TO authenticated;

NOTIFY pgrst, 'reload schema';

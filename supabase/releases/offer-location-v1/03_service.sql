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

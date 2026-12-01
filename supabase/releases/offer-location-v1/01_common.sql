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

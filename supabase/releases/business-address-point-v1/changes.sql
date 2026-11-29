-- ASUKOHT-1C. The existing profile text writer, revision and coarse location
-- contract remain authoritative. Only a server-prepared business point is new.
CREATE SCHEMA profile_address_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA profile_address_private FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION profile_address_private.valid_binding(p_location jsonb,p_point jsonb)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $address_valid$
DECLARE field_name text; field_value text;
BEGIN
 IF NOT profile_location_private.valid_location(p_location)
  OR p_point IS NULL OR jsonb_typeof(p_point) IS DISTINCT FROM 'object'
  OR (SELECT count(*) FROM jsonb_object_keys(p_point))<>8
  OR EXISTS(SELECT 1 FROM jsonb_object_keys(p_point) k WHERE k NOT IN
   ('country_code','address_text','formatted_address','latitude','longitude','source','source_id','source_kind')) THEN RETURN false; END IF;
 FOR field_name IN SELECT unnest(ARRAY['country_code','address_text','formatted_address','source','source_id','source_kind']) LOOP
  IF jsonb_typeof(p_point->field_name) IS DISTINCT FROM 'string' THEN RETURN false; END IF;
  field_value:=p_point->>field_name;
  IF field_value IS DISTINCT FROM btrim(field_value)
   OR (field_name<>'address_text' AND field_value IS DISTINCT FROM normalize(field_value,NFC))
   OR field_value ~ '[[:cntrl:]]' OR field_value ~ U&'[\0080-\009F\2028\2029]' THEN RETURN false; END IF;
 END LOOP;
 IF p_point->>'country_code' IS DISTINCT FROM p_location->>'country_code'
  OR char_length(p_point->>'address_text') NOT BETWEEN 1 AND 240
  OR char_length(p_point->>'formatted_address') NOT BETWEEN 1 AND 400
  OR char_length(p_point->>'source_id') NOT BETWEEN 1 AND 2048
  OR p_point->>'source' IS DISTINCT FROM 'geoapify'
  OR p_point->>'source_kind' NOT IN ('building','amenity')
  OR jsonb_typeof(p_point->'latitude') IS DISTINCT FROM 'number'
  OR jsonb_typeof(p_point->'longitude') IS DISTINCT FROM 'number' THEN RETURN false; END IF;
 RETURN (p_point->>'latitude')::numeric BETWEEN -90 AND 90
  AND (p_point->>'longitude')::numeric BETWEEN -180 AND 180;
EXCEPTION WHEN invalid_text_representation OR numeric_value_out_of_range THEN RETURN false;
END;
$address_valid$;
REVOKE ALL ON FUNCTION profile_address_private.valid_binding(jsonb,jsonb) FROM PUBLIC,anon,authenticated,service_role;

CREATE TABLE profile_address_private.points (
 identity_id uuid PRIMARY KEY REFERENCES public.identity_profiles(identity_id) ON DELETE CASCADE,
 bound_location jsonb NOT NULL,
 point jsonb NOT NULL,
 selected_at timestamptz NOT NULL DEFAULT clock_timestamp() CHECK(isfinite(selected_at)),
 CONSTRAINT business_address_point_location_fkey FOREIGN KEY(identity_id)
  REFERENCES profile_location_private.profile_locations(identity_id) ON DELETE CASCADE,
 CONSTRAINT business_address_point_valid CHECK(profile_address_private.valid_binding(bound_location,point))
);
CREATE TABLE profile_address_private.selections (
 selection_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 expected_revision uuid,
 bound_location jsonb NOT NULL,
 point jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp() CHECK(isfinite(created_at)),
 expires_at timestamptz NOT NULL CHECK(isfinite(expires_at) AND expires_at>created_at AND expires_at<=created_at+interval '15 minutes'),
 CONSTRAINT business_address_selection_valid CHECK(profile_address_private.valid_binding(bound_location,point))
);
CREATE INDEX business_address_selections_owner_expiry ON profile_address_private.selections(user_id,expires_at);
ALTER TABLE profile_address_private.points ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_address_private.selections ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE profile_address_private.points,profile_address_private.selections FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION profile_address_private.read_point(p_identity_id uuid,p_location jsonb,p_address_text text)
RETURNS jsonb LANGUAGE sql STABLE SET search_path=pg_catalog AS $address_read_point$
 SELECT p.point FROM profile_address_private.points p WHERE p.identity_id=p_identity_id
  AND p.bound_location=p_location AND p.point->>'address_text'=p_address_text
  AND profile_address_private.valid_binding(p.bound_location,p.point)
$address_read_point$;
REVOKE ALL ON FUNCTION profile_address_private.read_point(uuid,jsonb,text) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION profile_address_private.invalidate_text()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $address_invalidate_text$
BEGIN
 DELETE FROM profile_address_private.points WHERE identity_id=NEW.identity_id;
 RETURN NEW;
END;
$address_invalidate_text$;
REVOKE ALL ON FUNCTION profile_address_private.invalidate_text() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER business_address_text_changed_v1 AFTER UPDATE OF address_text ON public.identity_profiles
 FOR EACH ROW WHEN(OLD.address_text IS DISTINCT FROM NEW.address_text)
 EXECUTE FUNCTION profile_address_private.invalidate_text();

CREATE FUNCTION profile_address_private.invalidate_location()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $address_invalidate_location$
BEGIN
 DELETE FROM profile_address_private.points WHERE identity_id=NEW.identity_id;
 RETURN NEW;
END;
$address_invalidate_location$;
REVOKE ALL ON FUNCTION profile_address_private.invalidate_location() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER business_address_location_changed_v1 AFTER UPDATE OF location ON profile_location_private.profile_locations
 FOR EACH ROW WHEN(OLD.location IS DISTINCT FROM NEW.location)
 EXECUTE FUNCTION profile_address_private.invalidate_location();

CREATE FUNCTION public.prepare_profile_address_point_v1(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_expected_revision uuid,p_location jsonb,p_point jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $address_prepare$
DECLARE v_identity public.identities%ROWTYPE; v_revision uuid; v_exists boolean; v_now timestamptz; v_selection uuid;
BEGIN
 -- Service-only capability creation follows server Auth verification. The DB
 -- independently locks active account, selected identity and business ownership.
 v_identity:=profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 IF v_identity.type IS DISTINCT FROM 'business' THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_FORBIDDEN' USING ERRCODE='42501'; END IF;
 SELECT p.profile_revision INTO v_revision FROM public.identity_profiles p WHERE p.identity_id=v_identity.id FOR SHARE;
 v_exists:=FOUND;
 IF (v_exists AND v_revision IS DISTINCT FROM p_expected_revision) OR (NOT v_exists AND p_expected_revision IS NOT NULL) THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_CONFLICT' USING ERRCODE='40001'; END IF;
 IF NOT profile_address_private.valid_binding(p_location,p_point) THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
 v_now:=clock_timestamp();
 DELETE FROM profile_address_private.selections WHERE user_id=p_expected_user_id AND expires_at<=v_now;
 IF (SELECT count(*) FROM profile_address_private.selections WHERE user_id=p_expected_user_id)>=20 THEN
  RAISE EXCEPTION 'LOCATION_RATE_LIMITED' USING ERRCODE='54000'; END IF;
 INSERT INTO profile_address_private.selections(user_id,identity_id,expected_revision,bound_location,point,created_at,expires_at)
 VALUES(p_expected_user_id,p_expected_identity_id,p_expected_revision,p_location,p_point,v_now,v_now+interval '15 minutes')
 RETURNING selection_id INTO v_selection;
 RETURN jsonb_build_object('selection_id',v_selection);
END;
$address_prepare$;
REVOKE ALL ON FUNCTION public.prepare_profile_address_point_v1(uuid,uuid,uuid,jsonb,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.prepare_profile_address_point_v1(uuid,uuid,uuid,jsonb,jsonb) TO service_role;

CREATE FUNCTION public.get_my_profile_editor_v3(p_expected_user_id uuid,p_expected_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $address_owner_read$
DECLARE v_saved jsonb; v_point jsonb;
BEGIN
 v_saved:=public.get_my_profile_editor_v2(p_expected_user_id,p_expected_identity_id);
 IF v_saved#>>'{profile,identity_type}'='business' THEN
  v_point:=profile_address_private.read_point(p_expected_identity_id,v_saved->'location',v_saved#>>'{profile,address_text}');
 END IF;
 RETURN jsonb_build_object('profile',v_saved->'profile','location',v_saved->'location','address_point',v_point);
END;
$address_owner_read$;
REVOKE ALL ON FUNCTION public.get_my_profile_editor_v3(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_profile_editor_v3(uuid,uuid) TO authenticated;

CREATE FUNCTION public.save_my_profile_editor_v3(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_expected_revision uuid,p_patch jsonb,p_location_command jsonb,p_address_command jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $address_owner_save$
DECLARE v_before jsonb; v_saved jsonb; v_point jsonb; v_action text; v_selection_id uuid;
 v_existing profile_address_private.points%ROWTYPE; v_had_point boolean;
 v_selection profile_address_private.selections%ROWTYPE;
BEGIN
 -- The existing v2 read authenticates, locks active account/actor and gives the
 -- revision from the same locked profile. No second revision is introduced.
 v_before:=public.get_my_profile_editor_v2(p_expected_user_id,p_expected_identity_id);
 IF (v_before#>>'{profile,revision}')::uuid IS DISTINCT FROM p_expected_revision THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_CONFLICT' USING ERRCODE='40001'; END IF;
 IF p_address_command IS NULL OR jsonb_typeof(p_address_command) IS DISTINCT FROM 'object'
  OR jsonb_typeof(p_address_command->'action') IS DISTINCT FROM 'string' THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
 v_action:=p_address_command->>'action';
 IF v_action IN ('keep','clear') THEN
  IF (SELECT count(*) FROM jsonb_object_keys(p_address_command))<>1 THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
 ELSIF v_action='select' THEN
  IF v_before#>>'{profile,identity_type}' IS DISTINCT FROM 'business' THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_FORBIDDEN' USING ERRCODE='42501'; END IF;
  IF (SELECT count(*) FROM jsonb_object_keys(p_address_command))<>2
   OR jsonb_typeof(p_address_command->'selection_id') IS DISTINCT FROM 'string'
   OR p_address_command->>'selection_id' !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
  v_selection_id:=(p_address_command->>'selection_id')::uuid;
  SELECT * INTO v_selection FROM profile_address_private.selections WHERE selection_id=v_selection_id FOR UPDATE;
  IF NOT FOUND OR v_selection.expires_at<=clock_timestamp() THEN
   RAISE EXCEPTION 'LOCATION_SELECTION_EXPIRED' USING ERRCODE='22023'; END IF;
  IF v_selection.user_id IS DISTINCT FROM p_expected_user_id OR v_selection.identity_id IS DISTINCT FROM p_expected_identity_id THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_FORBIDDEN' USING ERRCODE='42501'; END IF;
  IF v_selection.expected_revision IS DISTINCT FROM p_expected_revision THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_CONFLICT' USING ERRCODE='40001'; END IF;
 ELSE RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
 SELECT * INTO v_existing FROM profile_address_private.points WHERE identity_id=p_expected_identity_id FOR UPDATE;
 v_had_point:=FOUND;

 -- Exactly one delegation owns text validation, normalized values, the coarse
 -- selection and the single profile revision. Every later error rolls it back.
 v_saved:=public.save_my_profile_editor_v2(p_expected_user_id,p_expected_identity_id,p_expected_revision,p_patch,p_location_command);
 IF v_action='keep' THEN
  IF v_had_point AND (v_saved#>>'{profile,identity_type}' IS DISTINCT FROM 'business'
   OR v_existing.bound_location IS DISTINCT FROM v_saved->'location'
   OR v_existing.point->>'address_text' IS DISTINCT FROM v_saved#>>'{profile,address_text}') THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
 ELSIF v_action='clear' THEN
  DELETE FROM profile_address_private.points WHERE identity_id=p_expected_identity_id;
 ELSE
  IF v_saved#>>'{profile,identity_type}' IS DISTINCT FROM 'business'
   OR v_saved#>>'{profile,location_visibility}' IS DISTINCT FROM 'exact'
   OR v_selection.bound_location IS DISTINCT FROM v_saved->'location'
   OR v_selection.point->>'address_text' IS DISTINCT FROM v_saved#>>'{profile,address_text}'
   OR NOT profile_address_private.valid_binding(v_selection.bound_location,v_selection.point) THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_INVALID_INPUT' USING ERRCODE='22023'; END IF;
  INSERT INTO profile_address_private.points(identity_id,bound_location,point,selected_at)
   VALUES(p_expected_identity_id,v_selection.bound_location,v_selection.point,clock_timestamp())
   ON CONFLICT(identity_id) DO UPDATE SET bound_location=EXCLUDED.bound_location,point=EXCLUDED.point,selected_at=EXCLUDED.selected_at;
  DELETE FROM profile_address_private.selections WHERE selection_id=v_selection_id;
 END IF;
 IF v_saved#>>'{profile,identity_type}'='business' THEN
  v_point:=profile_address_private.read_point(p_expected_identity_id,v_saved->'location',v_saved#>>'{profile,address_text}');
 END IF;
 RETURN jsonb_build_object('profile',v_saved->'profile','location',v_saved->'location','address_point',v_point);
END;
$address_owner_save$;
REVOKE ALL ON FUNCTION public.save_my_profile_editor_v3(uuid,uuid,uuid,jsonb,jsonb,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.save_my_profile_editor_v3(uuid,uuid,uuid,jsonb,jsonb,jsonb) TO authenticated;

CREATE FUNCTION public.get_public_profile_location_v2(p_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $address_public_read$
DECLARE v_slug text; v_public record; v_location jsonb; v_point jsonb;
BEGIN
 IF p_identity_id IS NULL THEN RETURN NULL; END IF;
 SELECT p.slug INTO v_slug FROM public.identity_profiles p WHERE p.identity_id=p_identity_id;
 IF v_slug IS NULL OR btrim(v_slug)='' THEN RETURN NULL; END IF;
 SELECT s.* INTO v_public FROM public.get_store_by_slug(v_slug) s WHERE s.identity_id=p_identity_id;
 IF NOT FOUND THEN RETURN NULL; END IF;
 IF v_public.location_visibility IN ('city','exact') THEN
  SELECT l.location INTO v_location FROM profile_location_private.profile_locations l
   WHERE l.identity_id=p_identity_id AND l.location->>'country_name'=v_public.country
    AND l.location->>'place_name'=v_public.city AND profile_location_private.valid_location(l.location);
 END IF;
 IF v_public.identity_type='business' AND v_public.location_visibility='exact' AND v_location IS NOT NULL THEN
  v_point:=profile_address_private.read_point(p_identity_id,v_location,v_public.address_text);
 END IF;
 RETURN jsonb_build_object('identity_id',p_identity_id,'location',
  CASE WHEN v_location IS NULL THEN NULL ELSE jsonb_build_object(
   'country_code',v_location->'country_code','country_name',v_location->'country_name',
   'place_name',v_location->'place_name','region_name',v_location->'region_name',
   'latitude',v_location->'latitude','longitude',v_location->'longitude','precision',v_location->'precision') END,
  'address_point',CASE WHEN v_point IS NULL THEN NULL ELSE jsonb_build_object(
   'country_code',v_point->'country_code','address_text',v_point->'address_text',
   'formatted_address',v_point->'formatted_address','latitude',v_point->'latitude','longitude',v_point->'longitude') END);
END;
$address_public_read$;
REVOKE ALL ON FUNCTION public.get_public_profile_location_v2(uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_public_profile_location_v2(uuid) TO anon,authenticated;

NOTIFY pgrst, 'reload schema';

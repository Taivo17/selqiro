-- Additive, empty authority. This release offers explicit administrative TEST
-- activation only; it neither migrates legacy boosts nor enables paid purchase.
CREATE SCHEMA featured_discovery_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA featured_discovery_private FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA featured_discovery_private REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

CREATE FUNCTION featured_discovery_private.valid_ref(p_kind text,p_id text)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT coalesce(CASE WHEN p_kind='listing' THEN
  p_id ~ '^[1-9][0-9]{0,18}$' AND (length(p_id)<19 OR p_id COLLATE "C"<='9223372036854775807' COLLATE "C")
 WHEN p_kind IN ('horse_offer','service','job') THEN
  p_id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND p_id<>'00000000-0000-0000-0000-000000000000' ELSE false END,false)
$fn$;

CREATE TABLE featured_discovery_private.entitlements (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 kind text COLLATE "C" NOT NULL,
 offer_id text COLLATE "C" NOT NULL,
 identity_id uuid NOT NULL CHECK(identity_id<>'00000000-0000-0000-0000-000000000000'::uuid),
 country_code text NOT NULL REFERENCES discovery_private.countries(code),
 source text NOT NULL DEFAULT 'test' CHECK(source='test'),
 starts_at timestamptz NOT NULL CHECK(isfinite(starts_at)),
 ends_at timestamptz NOT NULL CHECK(isfinite(ends_at) AND ends_at>starts_at),
 operation_key uuid NOT NULL UNIQUE CHECK(operation_key<>'00000000-0000-0000-0000-000000000000'::uuid),
 reason text NOT NULL CHECK(reason=btrim(reason) AND length(reason) BETWEEN 1 AND 1000),
 created_by_user_id uuid NOT NULL CHECK(created_by_user_id<>'00000000-0000-0000-0000-000000000000'::uuid),
 created_at timestamptz NOT NULL DEFAULT statement_timestamp() CHECK(isfinite(created_at)),
 revoked_at timestamptz CHECK(isfinite(revoked_at)),
 revoked_by_user_id uuid CHECK(revoked_by_user_id<>'00000000-0000-0000-0000-000000000000'::uuid),
 revoked_reason text CHECK(revoked_reason=btrim(revoked_reason) AND length(revoked_reason) BETWEEN 1 AND 1000),
 CHECK(featured_discovery_private.valid_ref(kind,offer_id)),
 CHECK((revoked_at IS NULL AND revoked_by_user_id IS NULL AND revoked_reason IS NULL)
  OR (revoked_at IS NOT NULL AND revoked_by_user_id IS NOT NULL AND revoked_reason IS NOT NULL))
);
ALTER TABLE featured_discovery_private.entitlements ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE featured_discovery_private.entitlements FROM PUBLIC,anon,authenticated,service_role;
CREATE INDEX featured_entitlement_current_offer ON featured_discovery_private.entitlements(country_code,kind,offer_id,identity_id,ends_at)
 WHERE revoked_at IS NULL;
COMMENT ON TABLE featured_discovery_private.entitlements IS
 'Server-authorized test grants only. Legacy listing flags/boost rows, browser data, and an unconfirmed payment never confer eligibility.';

CREATE FUNCTION featured_discovery_private.protect_entitlement()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN
 IF (to_jsonb(NEW)-ARRAY['revoked_at','revoked_by_user_id','revoked_reason'])
   IS DISTINCT FROM (to_jsonb(OLD)-ARRAY['revoked_at','revoked_by_user_id','revoked_reason'])
  OR (OLD.revoked_at IS NOT NULL AND NEW IS DISTINCT FROM OLD) THEN
  RAISE EXCEPTION 'FEATURED_ENTITLEMENT_IMMUTABLE' USING ERRCODE='42501'; END IF;
 RETURN NEW;
END $fn$;
CREATE TRIGGER featured_entitlement_immutable BEFORE UPDATE ON featured_discovery_private.entitlements
 FOR EACH ROW EXECUTE FUNCTION featured_discovery_private.protect_entitlement();
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA featured_discovery_private FROM PUBLIC,anon,authenticated,service_role;

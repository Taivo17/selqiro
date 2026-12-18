-- A read issues a short-lived signed capability. Only an observed card submits
-- it; fetching a page, hidden/off-screen cards and ordinary results do not count.
-- Receipt hashes contain neither account/profile identifiers nor a raw visit ID.
CREATE TABLE featured_discovery_private.impression_signing_key (
 singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
 signing_key bytea NOT NULL CHECK (octet_length(signing_key) = 32)
);
INSERT INTO featured_discovery_private.impression_signing_key(singleton,signing_key)
 VALUES(true,extensions.gen_random_bytes(32));

CREATE TABLE featured_discovery_private.impression_receipts (
 receipt_hash bytea PRIMARY KEY CHECK (octet_length(receipt_hash) = 32),
 expires_at timestamptz NOT NULL CHECK (isfinite(expires_at))
);
CREATE INDEX featured_impression_receipt_expiry ON featured_discovery_private.impression_receipts(expires_at);
CREATE TABLE featured_discovery_private.impression_daily (
 entitlement_id uuid NOT NULL REFERENCES featured_discovery_private.entitlements(id),
 impression_day date NOT NULL CHECK (isfinite(impression_day)),
 visible_count bigint NOT NULL CHECK (visible_count > 0),
 PRIMARY KEY(entitlement_id,impression_day)
);
ALTER TABLE featured_discovery_private.impression_signing_key ENABLE ROW LEVEL SECURITY;
ALTER TABLE featured_discovery_private.impression_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE featured_discovery_private.impression_daily ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON featured_discovery_private.impression_signing_key,
 featured_discovery_private.impression_receipts,featured_discovery_private.impression_daily
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION featured_discovery_private.token_base64url(p_value bytea)
RETURNS text LANGUAGE sql IMMUTABLE STRICT SET search_path = pg_catalog AS $fn$
 SELECT rtrim(translate(replace(encode(p_value,'base64'),E'\n',''),'+/','-_'),'=');
$fn$;

CREATE FUNCTION featured_discovery_private.signature_equal(p_left bytea,p_right bytea)
RETURNS boolean LANGUAGE plpgsql IMMUTABLE SET search_path = pg_catalog AS $fn$
DECLARE v_difference integer := 0;v_index integer;
BEGIN
 IF p_left IS NULL OR p_right IS NULL OR octet_length(p_left) <> 32 OR octet_length(p_right) <> 32 THEN RETURN false; END IF;
 FOR v_index IN 0..31 LOOP
  v_difference := v_difference | (get_byte(p_left,v_index) # get_byte(p_right,v_index));
 END LOOP;
 RETURN v_difference = 0;
END;
$fn$;

CREATE FUNCTION featured_discovery_private.issue_impression_token(
 p_entitlement_id uuid,p_visit_seed uuid,p_context jsonb
)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $fn$
DECLARE
 v_key bytea;v_payload jsonb;v_body text;v_signature text;
 v_now bigint := floor(extract(epoch FROM statement_timestamp()))::bigint;
 v_binding text := jsonb_build_array(p_context->'viewer_user_id',p_context->'viewer_identity_id')::text;
BEGIN
 IF p_entitlement_id IS NULL OR p_visit_seed IS NULL
  OR p_visit_seed = '00000000-0000-0000-0000-000000000000'::uuid
  OR jsonb_typeof(p_context) IS DISTINCT FROM 'object' OR octet_length(p_context::text)>8192 THEN
  RAISE EXCEPTION 'FEATURED_IMPRESSION_CONTEXT_INVALID' USING ERRCODE = '22023';
 END IF;
 SELECT signing_key INTO STRICT v_key FROM featured_discovery_private.impression_signing_key WHERE singleton;
 v_payload := jsonb_build_object('v',1,'entitlement',p_entitlement_id,'seed',p_visit_seed,
  'iat',v_now,'exp',v_now+300,'context',p_context-ARRAY['viewer_user_id','viewer_identity_id']);
 v_body := featured_discovery_private.token_base64url(convert_to(v_payload::text,'UTF8'));
 v_signature := encode(extensions.hmac(convert_to('featured-impression-v1:'||v_body||':'||v_binding,'UTF8'),v_key,'sha256'),'hex');
 RETURN 'fi1.'||v_body||'.'||v_signature;
END;
$fn$;

-- Bounded housekeeping is also called opportunistically by valid observations.
-- A trusted job may call the public wrapper while the portal is idle.
CREATE FUNCTION featured_discovery_private.purge_impression_receipts(p_limit integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $fn$
DECLARE v_count integer;
BEGIN
 IF p_limit IS NULL OR p_limit NOT BETWEEN 1 AND 5000 THEN
  RAISE EXCEPTION 'FEATURED_IMPRESSION_PURGE_INVALID' USING ERRCODE = '22023';
 END IF;
 WITH expired AS (
  SELECT receipt_hash FROM featured_discovery_private.impression_receipts
  WHERE expires_at <= statement_timestamp() ORDER BY expires_at LIMIT p_limit FOR UPDATE SKIP LOCKED
 ) DELETE FROM featured_discovery_private.impression_receipts r USING expired x WHERE r.receipt_hash = x.receipt_hash;
 GET DIAGNOSTICS v_count = ROW_COUNT;
 RETURN v_count;
END;
$fn$;

CREATE FUNCTION public.purge_featured_impression_receipts_v1(p_limit integer DEFAULT 500)
RETURNS integer LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog AS $fn$
 SELECT featured_discovery_private.purge_impression_receipts(p_limit);
$fn$;
REVOKE ALL ON FUNCTION public.purge_featured_impression_receipts_v1(integer)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.purge_featured_impression_receipts_v1(integer) TO service_role;

CREATE FUNCTION public.record_featured_impression_v1(p_token text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog SET TimeZone = 'UTC' AS $fn$
DECLARE
 v_ignored constant jsonb := '{"contract":"featured-impression-v1","outcome":"ignored"}'::jsonb;
 v_parts text[];v_payload jsonb;v_public_context jsonb;v_context jsonb;v_entitlement uuid;v_seed uuid;
 v_iat bigint;v_exp bigint;v_now timestamptz := statement_timestamp();v_epoch bigint;
 v_actor uuid;v_identity uuid;v_binding text;v_key bytea;v_expected bytea;v_receipt bytea;v_inserted bytea;
 v_grant featured_discovery_private.entitlements%rowtype;
BEGIN
 IF p_token IS NULL OR octet_length(p_token) NOT BETWEEN 20 AND 16384
   OR p_token !~ '^fi1\.[A-Za-z0-9_-]+\.[0-9a-f]{64}$' THEN RETURN v_ignored; END IF;
 -- Malformed or stale capabilities have one indistinguishable no-write outcome.
 BEGIN
  v_parts := string_to_array(p_token,'.');
  v_payload := convert_from(decode(translate(v_parts[2],'-_','+/')||repeat('=',(4-length(v_parts[2])%4)%4),'base64'),'UTF8')::jsonb;
  IF jsonb_typeof(v_payload) IS DISTINCT FROM 'object'
    OR (SELECT count(*) FROM jsonb_object_keys(v_payload)) <> 6
    OR NOT (v_payload ?& ARRAY['v','entitlement','seed','iat','exp','context'])
    OR v_payload->'v' IS DISTINCT FROM '1'::jsonb
    OR jsonb_typeof(v_payload->'entitlement') IS DISTINCT FROM 'string'
    OR jsonb_typeof(v_payload->'seed') IS DISTINCT FROM 'string'
    OR jsonb_typeof(v_payload->'iat') IS DISTINCT FROM 'number'
    OR jsonb_typeof(v_payload->'exp') IS DISTINCT FROM 'number'
    OR v_payload->>'iat' !~ '^[0-9]{1,12}$' OR v_payload->>'exp' !~ '^[0-9]{1,12}$' THEN RETURN v_ignored; END IF;
  v_entitlement := (v_payload->>'entitlement')::uuid;v_seed := (v_payload->>'seed')::uuid;
  IF v_entitlement = '00000000-0000-0000-0000-000000000000'::uuid
    OR v_seed = '00000000-0000-0000-0000-000000000000'::uuid THEN RETURN v_ignored; END IF;
  v_iat := (v_payload->>'iat')::bigint;v_exp := (v_payload->>'exp')::bigint;
  v_epoch := floor(extract(epoch FROM v_now))::bigint;
  IF v_exp <> v_iat+300 OR v_iat > v_epoch OR v_exp <= v_epoch THEN RETURN v_ignored; END IF;
  v_public_context := v_payload->'context';
  IF jsonb_typeof(v_public_context) IS DISTINCT FROM 'object'
    OR (SELECT count(*) FROM jsonb_object_keys(v_public_context)) <> 6
    OR NOT (v_public_context ?& ARRAY['scope','country_code','center_id','view','filters','center_hash']) THEN RETURN v_ignored; END IF;
  v_actor := public.listing_actor_uid_hosted_v1();
  IF v_actor IS NOT NULL THEN SELECT active_identity_id INTO v_identity FROM public.profiles WHERE id = v_actor; END IF;
  v_binding := jsonb_build_array(v_actor,v_identity)::text;
  SELECT signing_key INTO STRICT v_key FROM featured_discovery_private.impression_signing_key WHERE singleton;
  v_expected := extensions.hmac(convert_to('featured-impression-v1:'||v_parts[2]||':'||v_binding,'UTF8'),v_key,'sha256');
  IF NOT featured_discovery_private.signature_equal(v_expected,decode(v_parts[3],'hex')) THEN RETURN v_ignored; END IF;
  v_context := featured_discovery_private.read_context(v_public_context->>'scope',v_public_context->>'country_code',
   (v_public_context->>'center_id')::uuid,v_public_context->'filters');
  IF v_context-ARRAY['viewer_user_id','viewer_identity_id'] IS DISTINCT FROM v_public_context
    OR jsonb_build_array(v_context->'viewer_user_id',v_context->'viewer_identity_id')::text IS DISTINCT FROM v_binding THEN RETURN v_ignored; END IF;
  SELECT * INTO v_grant FROM featured_discovery_private.entitlements WHERE id = v_entitlement AND source = 'test' FOR SHARE;
  IF NOT FOUND OR NOT EXISTS(
   SELECT 1 FROM featured_discovery_private.visible_entitlements(v_context,
    jsonb_build_array(jsonb_build_object('kind',v_grant.kind,'id',v_grant.offer_id))) e
   WHERE e.entitlement_id = v_entitlement
  ) THEN RETURN v_ignored; END IF;
 EXCEPTION WHEN invalid_text_representation OR invalid_parameter_value OR numeric_value_out_of_range
   OR character_not_in_repertoire OR insufficient_privilege THEN RETURN v_ignored;
 END;
 PERFORM featured_discovery_private.purge_impression_receipts(64);
 -- Stable across renewals and filters for this canonical offer within the visit.
 -- Visit seeds are per visit, not persistent identifiers; receipts expire in48h.
 v_receipt := extensions.hmac(convert_to('featured-visit-offer-v1:'||v_seed::text||':'||v_grant.kind||':'||v_grant.offer_id,'UTF8'),v_key,'sha256');
 INSERT INTO featured_discovery_private.impression_receipts(receipt_hash,expires_at)
 VALUES(v_receipt,v_now+interval '48 hours') ON CONFLICT(receipt_hash) DO NOTHING RETURNING receipt_hash INTO v_inserted;
 IF v_inserted IS NULL THEN
  RETURN jsonb_build_object('contract','featured-impression-v1','outcome','duplicate');
 END IF;
 INSERT INTO featured_discovery_private.impression_daily(entitlement_id,impression_day,visible_count)
 VALUES(v_entitlement,(v_now AT TIME ZONE 'UTC')::date,1)
 ON CONFLICT(entitlement_id,impression_day) DO UPDATE
 SET visible_count = featured_discovery_private.impression_daily.visible_count+1;
 RETURN jsonb_build_object('contract','featured-impression-v1','outcome','recorded');
END;
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA featured_discovery_private FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.record_featured_impression_v1(text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.record_featured_impression_v1(text) TO anon,authenticated;

COMMENT ON FUNCTION public.record_featured_impression_v1(text) IS
 'Records a submitted visible-card observation once per short-lived visit and canonical offer. Signed5-minute read capability, live privacy/filter/entitlement recheck,48-hour keyed receipt retention, UTC daily aggregate only. Diagnostic test metrics, not payment or billable view proof.';

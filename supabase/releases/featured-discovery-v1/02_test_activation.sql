-- Explicit, audited TEST entitlements only. This module has no price, default
-- campaign duration, payment provider, Energy mutation or automatic content seed.
-- Install after 01_schema.sql/readers defines entitlements and eligible_offer.
CREATE TABLE featured_discovery_private.test_commands (
 operation_key uuid PRIMARY KEY CHECK (operation_key <> '00000000-0000-0000-0000-000000000000'::uuid),
 command text NOT NULL CHECK (command IN ('grant','revoke')),
 entitlement_id uuid NOT NULL REFERENCES featured_discovery_private.entitlements(id),
 admin_user_id uuid NOT NULL,
 reason text NOT NULL CHECK (reason = btrim(reason) AND char_length(reason) BETWEEN 1 AND 1000),
 created_at timestamptz NOT NULL DEFAULT statement_timestamp()
);
REVOKE ALL ON featured_discovery_private.test_commands FROM PUBLIC, anon, authenticated, service_role;
ALTER TABLE featured_discovery_private.test_commands ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION featured_discovery_private.immutable_test_command()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog AS $fn$
BEGIN
 RAISE EXCEPTION 'FEATURED_TEST_AUDIT_IMMUTABLE' USING ERRCODE = '55000';
END;
$fn$;
REVOKE ALL ON FUNCTION featured_discovery_private.immutable_test_command()
 FROM PUBLIC, anon, authenticated, service_role;
CREATE TRIGGER featured_test_command_immutable BEFORE UPDATE OR DELETE
 ON featured_discovery_private.test_commands FOR EACH ROW
 EXECUTE FUNCTION featured_discovery_private.immutable_test_command();

CREATE FUNCTION featured_discovery_private.require_test_admin(p_admin_user_id uuid,p_lock boolean DEFAULT true)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $fn$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' OR p_admin_user_id IS NULL THEN
  RAISE EXCEPTION 'FEATURED_TEST_FORBIDDEN' USING ERRCODE = '42501';
 END IF;
 -- Service-role execution alone cannot invent the administrator in the audit.
 -- Lock the current admin membership before the test entitlement mutation.
 IF p_lock THEN
  PERFORM 1 FROM public.admin_users a WHERE a.user_id = p_admin_user_id AND a.is_active FOR SHARE;
 ELSE
  PERFORM 1 FROM public.admin_users a WHERE a.user_id = p_admin_user_id AND a.is_active;
 END IF;
 IF NOT FOUND OR NOT account_lifecycle_private.account_is_available(p_admin_user_id) THEN
  RAISE EXCEPTION 'FEATURED_TEST_FORBIDDEN' USING ERRCODE = '42501';
 END IF;
END;
$fn$;
REVOKE ALL ON FUNCTION featured_discovery_private.require_test_admin(uuid,boolean)
 FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION featured_discovery_private.test_receipt(p_operation_key uuid,p_outcome text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog SET TimeZone = 'UTC' AS $fn$
 SELECT jsonb_build_object(
  'contract','featured-test-v1','outcome',p_outcome,
  'operation_key',c.operation_key,'command',c.command,
  'entitlement_id',e.id,'source',e.source,'kind',e.kind,'offer_id',e.offer_id,
  'identity_id',e.identity_id,'country_code',e.country_code,
  'starts_at',e.starts_at,'ends_at',e.ends_at,'revoked_at',e.revoked_at,
  'state',CASE WHEN e.revoked_at IS NOT NULL THEN 'revoked'
    WHEN e.ends_at <= statement_timestamp() THEN 'expired'
    WHEN e.starts_at > statement_timestamp() THEN 'scheduled' ELSE 'active' END)
 FROM featured_discovery_private.test_commands c
 JOIN featured_discovery_private.entitlements e ON e.id = c.entitlement_id
 WHERE c.operation_key = p_operation_key AND e.source = 'test';
$fn$;
REVOKE ALL ON FUNCTION featured_discovery_private.test_receipt(uuid,text)
 FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION public.grant_featured_test_entitlement_v1(
 p_admin_user_id uuid,p_operation_key uuid,p_kind text,p_offer_id text,p_identity_id uuid,
 p_country_code text,p_starts_at timestamptz,p_ends_at timestamptz,p_reason text
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $fn$
DECLARE
 v_command featured_discovery_private.test_commands%rowtype;
 v_entitlement featured_discovery_private.entitlements%rowtype;
 v_reason text := btrim(p_reason);
BEGIN
 PERFORM featured_discovery_private.require_test_admin(p_admin_user_id);
 IF p_operation_key IS NULL OR p_operation_key = '00000000-0000-0000-0000-000000000000'::uuid
   OR p_kind IS NULL OR p_kind NOT IN ('listing','horse_offer','service','job')
   OR p_offer_id IS NULL OR p_offer_id <> btrim(p_offer_id) OR char_length(p_offer_id) NOT BETWEEN 1 AND 80
   OR p_identity_id IS NULL OR p_identity_id = '00000000-0000-0000-0000-000000000000'::uuid
   OR p_country_code IS NULL OR p_country_code !~ '^[A-Z]{2}$'
   OR p_starts_at IS NULL OR NOT isfinite(p_starts_at)
   OR p_ends_at IS NULL OR NOT isfinite(p_ends_at) OR p_starts_at >= p_ends_at
   OR v_reason IS NULL OR char_length(v_reason) NOT BETWEEN 1 AND 1000 THEN
  RAISE EXCEPTION 'FEATURED_TEST_INPUT_INVALID' USING ERRCODE = '22023';
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('featured-test-command:' || p_operation_key::text,0));
 SELECT * INTO v_command FROM featured_discovery_private.test_commands WHERE operation_key = p_operation_key;
 IF FOUND THEN
  SELECT * INTO v_entitlement FROM featured_discovery_private.entitlements WHERE id = v_command.entitlement_id;
  IF v_command.command <> 'grant' OR v_command.admin_user_id <> p_admin_user_id OR v_command.reason <> v_reason
    OR v_entitlement.kind <> p_kind OR v_entitlement.offer_id <> p_offer_id
    OR v_entitlement.identity_id <> p_identity_id OR v_entitlement.country_code <> p_country_code
    OR v_entitlement.starts_at <> p_starts_at OR v_entitlement.ends_at <> p_ends_at
    OR v_entitlement.source <> 'test' THEN
   RAISE EXCEPTION 'FEATURED_TEST_REQUEST_CONFLICT' USING ERRCODE = '22023';
  END IF;
  -- Replay can prove an expired or revoked command; it never reactivates it.
  RETURN featured_discovery_private.test_receipt(p_operation_key,'replayed');
 END IF;
 IF p_ends_at <= statement_timestamp() THEN
  RAISE EXCEPTION 'FEATURED_TEST_INPUT_INVALID' USING ERRCODE = '22023';
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('featured-test-offer:' || p_kind || ':' || p_offer_id || ':' || p_country_code,0));
 IF NOT featured_discovery_private.eligible_offer(p_kind,p_offer_id,p_identity_id,p_country_code) THEN
  RAISE EXCEPTION 'FEATURED_TEST_OFFER_UNAVAILABLE' USING ERRCODE = '42501';
 END IF;
 IF EXISTS(SELECT 1 FROM featured_discovery_private.entitlements e
    WHERE e.kind = p_kind AND e.offer_id = p_offer_id AND e.country_code = p_country_code
      AND e.revoked_at IS NULL AND e.starts_at < p_ends_at AND e.ends_at > p_starts_at) THEN
  RAISE EXCEPTION 'FEATURED_TEST_PERIOD_OVERLAPS' USING ERRCODE = '22023';
 END IF;
 INSERT INTO featured_discovery_private.entitlements
  (kind,offer_id,identity_id,country_code,source,starts_at,ends_at,operation_key,reason,created_by_user_id)
 VALUES(p_kind,p_offer_id,p_identity_id,p_country_code,'test',p_starts_at,p_ends_at,p_operation_key,v_reason,p_admin_user_id)
 RETURNING * INTO v_entitlement;
 INSERT INTO featured_discovery_private.test_commands(operation_key,command,entitlement_id,admin_user_id,reason)
 VALUES(p_operation_key,'grant',v_entitlement.id,p_admin_user_id,v_reason);
 RETURN featured_discovery_private.test_receipt(p_operation_key,'applied');
END;
$fn$;
REVOKE ALL ON FUNCTION public.grant_featured_test_entitlement_v1(uuid,uuid,text,text,uuid,text,timestamptz,timestamptz,text)
 FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.grant_featured_test_entitlement_v1(uuid,uuid,text,text,uuid,text,timestamptz,timestamptz,text)
 TO service_role;

CREATE FUNCTION public.revoke_featured_test_entitlement_v1(
 p_admin_user_id uuid,p_operation_key uuid,p_entitlement_id uuid,p_reason text
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $fn$
DECLARE
 v_command featured_discovery_private.test_commands%rowtype;
 v_entitlement featured_discovery_private.entitlements%rowtype;
 v_reason text := btrim(p_reason);
 v_outcome text := 'applied';
BEGIN
 PERFORM featured_discovery_private.require_test_admin(p_admin_user_id);
 IF p_operation_key IS NULL OR p_operation_key = '00000000-0000-0000-0000-000000000000'::uuid
   OR p_entitlement_id IS NULL OR p_entitlement_id = '00000000-0000-0000-0000-000000000000'::uuid
   OR v_reason IS NULL OR char_length(v_reason) NOT BETWEEN 1 AND 1000 THEN
  RAISE EXCEPTION 'FEATURED_TEST_INPUT_INVALID' USING ERRCODE = '22023';
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('featured-test-command:' || p_operation_key::text,0));
 SELECT * INTO v_command FROM featured_discovery_private.test_commands WHERE operation_key = p_operation_key;
 IF FOUND THEN
  IF v_command.command <> 'revoke' OR v_command.entitlement_id <> p_entitlement_id
    OR v_command.admin_user_id <> p_admin_user_id OR v_command.reason <> v_reason THEN
   RAISE EXCEPTION 'FEATURED_TEST_REQUEST_CONFLICT' USING ERRCODE = '22023';
  END IF;
  RETURN featured_discovery_private.test_receipt(p_operation_key,'replayed');
 END IF;
 SELECT * INTO v_entitlement FROM featured_discovery_private.entitlements
 WHERE id = p_entitlement_id AND source = 'test' FOR UPDATE;
 IF NOT FOUND THEN
  RAISE EXCEPTION 'FEATURED_TEST_OFFER_UNAVAILABLE' USING ERRCODE = '42501';
 END IF;
 IF v_entitlement.revoked_at IS NULL THEN
  UPDATE featured_discovery_private.entitlements
  SET revoked_at = statement_timestamp(),revoked_by_user_id = p_admin_user_id,revoked_reason = v_reason
  WHERE id = p_entitlement_id;
 ELSE
  v_outcome := 'unchanged';
 END IF;
 INSERT INTO featured_discovery_private.test_commands(operation_key,command,entitlement_id,admin_user_id,reason)
 VALUES(p_operation_key,'revoke',p_entitlement_id,p_admin_user_id,v_reason);
 RETURN featured_discovery_private.test_receipt(p_operation_key,v_outcome);
END;
$fn$;
REVOKE ALL ON FUNCTION public.revoke_featured_test_entitlement_v1(uuid,uuid,uuid,text)
 FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.revoke_featured_test_entitlement_v1(uuid,uuid,uuid,text)
 TO service_role;

CREATE FUNCTION public.get_featured_test_operation_v1(p_admin_user_id uuid,p_operation_key uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $fn$
DECLARE v_receipt jsonb;
BEGIN
 PERFORM featured_discovery_private.require_test_admin(p_admin_user_id,false);
 IF p_operation_key IS NULL OR p_operation_key = '00000000-0000-0000-0000-000000000000'::uuid THEN
  RAISE EXCEPTION 'FEATURED_TEST_INPUT_INVALID' USING ERRCODE = '22023';
 END IF;
 v_receipt := featured_discovery_private.test_receipt(p_operation_key,'observed');
 RETURN coalesce(v_receipt,jsonb_build_object('contract','featured-test-v1','outcome','not_found','operation_key',p_operation_key));
END;
$fn$;
REVOKE ALL ON FUNCTION public.get_featured_test_operation_v1(uuid,uuid)
 FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_featured_test_operation_v1(uuid,uuid) TO service_role;

COMMENT ON FUNCTION public.grant_featured_test_entitlement_v1(uuid,uuid,text,text,uuid,text,timestamptz,timestamptz,text)
 IS 'Explicit service-role/admin test grant with mandatory real offer, market, period, reason and idempotency key. No payment or Energy movement.';

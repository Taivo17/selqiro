-- Additive My Area administration of free TEST visibility. No new entitlement
-- source, commercial price, duration default, Energy movement, or automatic grant.
-- HTTP verifies the Bearer user before supplying p_actor_user_id. Browser roles
-- cannot execute these service-only entry points or their private helpers.

CREATE FUNCTION featured_discovery_private.management_context(p_user uuid,p_identity uuid,p_lock boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE active_id uuid;i public.identities%ROWTYPE;b public.business_accounts%ROWTYPE;owner_id uuid;locked_owner uuid;allowed boolean;
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' OR p_user IS NULL OR p_identity IS NULL
  OR p_user='00000000-0000-0000-0000-000000000000'::uuid OR p_identity='00000000-0000-0000-0000-000000000000'::uuid THEN
  RAISE EXCEPTION 'FEATURED_MANAGEMENT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF current_setting('transaction_isolation')<>'read committed' THEN
  RAISE EXCEPTION 'FEATURED_MANAGEMENT_CONTEXT_CHANGED' USING ERRCODE='40001'; END IF;
 SELECT CASE WHEN x.type='private' THEN x.user_id WHEN x.type='business' THEN a.owner_user_id END INTO owner_id
  FROM public.identities x LEFT JOIN public.business_accounts a ON a.id=x.business_account_id WHERE x.id=p_identity;
 IF owner_id IS NULL THEN RAISE EXCEPTION 'FEATURED_MANAGEMENT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF p_lock THEN
  -- Match the accepted account lock order before any profile/identity lock.
  PERFORM jobs_private.require_available_accounts_v1(p_user,owner_id);
  SELECT p.active_identity_id INTO active_id FROM public.profiles p WHERE p.id=p_user FOR UPDATE;
 ELSE
  IF NOT account_lifecycle_private.account_is_available(p_user) OR NOT account_lifecycle_private.account_is_available(owner_id) THEN
   RAISE EXCEPTION 'FEATURED_MANAGEMENT_FORBIDDEN' USING ERRCODE='42501'; END IF;
  SELECT p.active_identity_id INTO active_id FROM public.profiles p WHERE p.id=p_user;
 END IF;
 IF active_id IS DISTINCT FROM p_identity THEN
  RAISE EXCEPTION 'FEATURED_MANAGEMENT_CONTEXT_CHANGED' USING ERRCODE='42501'; END IF;
 IF p_lock THEN SELECT * INTO i FROM public.identities WHERE id=p_identity AND status='active' FOR SHARE;
 ELSE SELECT * INTO i FROM public.identities WHERE id=p_identity AND status='active'; END IF;
 IF NOT FOUND THEN RAISE EXCEPTION 'FEATURED_MANAGEMENT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF i.type='private' THEN
  IF i.user_id IS DISTINCT FROM p_user THEN RAISE EXCEPTION 'FEATURED_MANAGEMENT_FORBIDDEN' USING ERRCODE='42501'; END IF;
  locked_owner:=i.user_id;
 ELSIF i.type='business' THEN
  IF p_lock THEN SELECT * INTO b FROM public.business_accounts WHERE id=i.business_account_id AND status='active' FOR SHARE;
  ELSE SELECT * INTO b FROM public.business_accounts WHERE id=i.business_account_id AND status='active'; END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'FEATURED_MANAGEMENT_FORBIDDEN' USING ERRCODE='42501'; END IF;
  IF p_lock THEN
   PERFORM 1 FROM public.business_members WHERE business_account_id=b.id AND user_id=p_user AND status='active' FOR SHARE;
  ELSE PERFORM 1 FROM public.business_members WHERE business_account_id=b.id AND user_id=p_user AND status='active'; END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'FEATURED_MANAGEMENT_FORBIDDEN' USING ERRCODE='42501'; END IF;
  locked_owner:=b.owner_user_id;
 ELSE RAISE EXCEPTION 'FEATURED_MANAGEMENT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF locked_owner IS DISTINCT FROM owner_id THEN
  RAISE EXCEPTION 'FEATURED_MANAGEMENT_CONTEXT_CHANGED' USING ERRCODE='40001'; END IF;
 IF p_lock THEN PERFORM 1 FROM public.admin_users WHERE user_id=p_user AND is_active FOR SHARE;
 ELSE PERFORM 1 FROM public.admin_users WHERE user_id=p_user AND is_active; END IF;
 allowed:=FOUND;
 RETURN allowed;
END $fn$;

CREATE FUNCTION featured_discovery_private.management_command(c jsonb)
RETURNS void LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $fn$
DECLARE s timestamptz;e timestamptz;key text;
BEGIN
 IF c IS NULL OR jsonb_typeof(c) IS DISTINCT FROM 'object' OR octet_length(c::text)>4096
  OR jsonb_typeof(c->'action') IS DISTINCT FROM 'string' OR c->>'action' NOT IN ('grant','revoke')
  OR jsonb_typeof(c->'operationId') IS DISTINCT FROM 'string' OR c->>'operationId' !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  OR c->>'operationId'='00000000-0000-0000-0000-000000000000'
  OR jsonb_typeof(c->'kind') IS DISTINCT FROM 'string' OR jsonb_typeof(c->'offerId') IS DISTINCT FROM 'string'
  OR NOT featured_discovery_private.valid_ref(c->>'kind',c->>'offerId') THEN
  RAISE EXCEPTION 'FEATURED_MANAGEMENT_INVALID' USING ERRCODE='22023'; END IF;
 FOR key IN SELECT jsonb_object_keys(c) LOOP
  IF key<>ALL(CASE WHEN c->>'action'='grant' THEN ARRAY['action','operationId','kind','offerId','startsAt','endsAt']
   ELSE ARRAY['action','operationId','kind','offerId','entitlementId'] END) THEN
   RAISE EXCEPTION 'FEATURED_MANAGEMENT_INVALID' USING ERRCODE='22023'; END IF;
 END LOOP;
 IF c->>'action'='grant' THEN
  IF (SELECT count(*) FROM jsonb_object_keys(c))<>6 OR jsonb_typeof(c->'startsAt') IS DISTINCT FROM 'string'
   OR jsonb_typeof(c->'endsAt') IS DISTINCT FROM 'string'
   OR c->>'startsAt' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?(Z|\+00:00)$'
   OR c->>'endsAt' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]{1,6})?(Z|\+00:00)$' THEN
   RAISE EXCEPTION 'FEATURED_MANAGEMENT_INVALID' USING ERRCODE='22023'; END IF;
  BEGIN s:=(c->>'startsAt')::timestamptz;e:=(c->>'endsAt')::timestamptz;
  EXCEPTION WHEN invalid_datetime_format OR datetime_field_overflow THEN
   RAISE EXCEPTION 'FEATURED_MANAGEMENT_INVALID' USING ERRCODE='22023'; END;
  IF NOT isfinite(s) OR NOT isfinite(e) OR s>=e THEN RAISE EXCEPTION 'FEATURED_MANAGEMENT_INVALID' USING ERRCODE='22023'; END IF;
 ELSE
  IF (SELECT count(*) FROM jsonb_object_keys(c))<>5 OR jsonb_typeof(c->'entitlementId') IS DISTINCT FROM 'string'
   OR c->>'entitlementId' !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
   OR c->>'entitlementId'='00000000-0000-0000-0000-000000000000' THEN
   RAISE EXCEPTION 'FEATURED_MANAGEMENT_INVALID' USING ERRCODE='22023'; END IF;
 END IF;
END $fn$;

CREATE FUNCTION featured_discovery_private.management_receipt(p_user uuid,p_identity uuid,c jsonb,r jsonb)
RETURNS jsonb LANGUAGE sql STABLE SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
 SELECT jsonb_build_object('schemaVersion',1,'actorUserId',p_user,'identityId',p_identity,'action',c->>'action',
  'operationId',c->>'operationId','kind',c->>'kind','offerId',c->>'offerId','outcome',r->>'outcome','readAt',statement_timestamp(),
  'receipt',CASE WHEN r->>'outcome'='not_found' THEN NULL ELSE jsonb_build_object(
   'entitlementId',r->>'entitlement_id','startsAt',r->'starts_at','endsAt',r->'ends_at','state',r->>'state') END);
$fn$;

CREATE FUNCTION featured_discovery_private.management_operation(p_user uuid,p_identity uuid,c jsonb)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
DECLARE command featured_discovery_private.test_commands%ROWTYPE;e featured_discovery_private.entitlements%ROWTYPE;reason text;
BEGIN
 reason:=CASE WHEN c->>'action'='grant' THEN 'My Area: free TEST featured activation' ELSE 'My Area: stop TEST featured activation' END;
 SELECT * INTO command FROM featured_discovery_private.test_commands WHERE operation_key=(c->>'operationId')::uuid;
 IF NOT FOUND THEN RETURN featured_discovery_private.management_receipt(p_user,p_identity,c,jsonb_build_object('outcome','not_found')); END IF;
 SELECT * INTO e FROM featured_discovery_private.entitlements WHERE id=command.entitlement_id;
 IF command.admin_user_id IS DISTINCT FROM p_user OR command.command IS DISTINCT FROM c->>'action' OR command.reason IS DISTINCT FROM reason
  OR e.identity_id IS DISTINCT FROM p_identity OR e.kind IS DISTINCT FROM c->>'kind' OR e.offer_id IS DISTINCT FROM c->>'offerId' OR e.source IS DISTINCT FROM 'test'
  OR (c->>'action'='grant' AND (e.starts_at IS DISTINCT FROM (c->>'startsAt')::timestamptz OR e.ends_at IS DISTINCT FROM (c->>'endsAt')::timestamptz))
  OR (c->>'action'='revoke' AND e.id IS DISTINCT FROM (c->>'entitlementId')::uuid) THEN
  RAISE EXCEPTION 'FEATURED_MANAGEMENT_CONFLICT' USING ERRCODE='22023'; END IF;
 RETURN featured_discovery_private.management_receipt(p_user,p_identity,c,
  featured_discovery_private.test_receipt(command.operation_key,'observed'));
END $fn$;

CREATE FUNCTION featured_discovery_private.management_item(p_identity uuid,p_kind text,p_offer_id text)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
DECLARE o discovery_private.offers%ROWTYPE;e featured_discovery_private.entitlements%ROWTYPE;available boolean:=false;n bigint:=0;
BEGIN
 SELECT * INTO o FROM discovery_private.offers WHERE kind=p_kind AND offer_id=p_offer_id AND identity_id=p_identity;
 IF FOUND THEN available:=featured_discovery_private.eligible_offer(p_kind,p_offer_id,p_identity,o.country_code); END IF;
 SELECT count(*) INTO n FROM featured_discovery_private.entitlements WHERE kind=p_kind AND offer_id=p_offer_id
  AND identity_id=p_identity AND source='test' AND revoked_at IS NULL AND ends_at>statement_timestamp();
 SELECT * INTO e FROM featured_discovery_private.entitlements WHERE kind=p_kind AND offer_id=p_offer_id
  AND identity_id=p_identity AND source='test' AND revoked_at IS NULL AND ends_at>statement_timestamp()
  ORDER BY (starts_at<=statement_timestamp()) DESC,starts_at,ends_at,id LIMIT 1;
 RETURN jsonb_build_object('kind',p_kind,'offerId',p_offer_id,'eligible',available,'canActivate',available AND n=0,'canRevoke',n>0,
  'status',CASE WHEN n>0 THEN CASE WHEN e.starts_at>statement_timestamp() THEN 'scheduled' ELSE 'active' END
    WHEN available THEN 'none' ELSE 'unavailable' END,
  'entitlementId',e.id,'startsAt',e.starts_at,'endsAt',e.ends_at,'otherEntitlementCount',greatest(n-1,0));
END $fn$;

CREATE FUNCTION public.get_my_featured_management_v1(p_actor_user_id uuid,p_identity_id uuid,p_offers jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' SET statement_timeout='10s' AS $fn$
DECLARE allowed boolean;r jsonb;items jsonb:='[]';
BEGIN
 allowed:=featured_discovery_private.management_context(p_actor_user_id,p_identity_id,false);
 IF p_offers IS NULL OR jsonb_typeof(p_offers) IS DISTINCT FROM 'array' OR jsonb_array_length(p_offers)>60 OR octet_length(p_offers::text)>16384 THEN
  RAISE EXCEPTION 'FEATURED_MANAGEMENT_INVALID' USING ERRCODE='22023'; END IF;
 FOR r IN SELECT value FROM jsonb_array_elements(p_offers) LOOP
  IF jsonb_typeof(r) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(r))<>2
   OR jsonb_typeof(r->'kind') IS DISTINCT FROM 'string' OR jsonb_typeof(r->'offerId') IS DISTINCT FROM 'string'
   OR NOT featured_discovery_private.valid_ref(r->>'kind',r->>'offerId') THEN
   RAISE EXCEPTION 'FEATURED_MANAGEMENT_INVALID' USING ERRCODE='22023'; END IF;
 END LOOP;
 IF (SELECT count(*) FROM jsonb_array_elements(p_offers))<>(SELECT count(DISTINCT value) FROM jsonb_array_elements(p_offers)) THEN
  RAISE EXCEPTION 'FEATURED_MANAGEMENT_INVALID' USING ERRCODE='22023'; END IF;
 IF allowed THEN
  SELECT coalesce(jsonb_agg(featured_discovery_private.management_item(p_identity_id,value->>'kind',value->>'offerId') ORDER BY ord),'[]'::jsonb)
   INTO items FROM jsonb_array_elements(p_offers) WITH ORDINALITY AS refs(value,ord);
 END IF;
 RETURN jsonb_build_object('schemaVersion',1,'actorUserId',p_actor_user_id,'identityId',p_identity_id,
  'canManage',allowed,'mode','test','readAt',statement_timestamp(),'items',items);
END $fn$;

CREATE FUNCTION public.get_my_featured_test_operation_v1(p_actor_user_id uuid,p_identity_id uuid,p_command jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' SET statement_timeout='10s' AS $fn$
BEGIN
 IF NOT featured_discovery_private.management_context(p_actor_user_id,p_identity_id,false) THEN
  RAISE EXCEPTION 'FEATURED_MANAGEMENT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 PERFORM featured_discovery_private.management_command(p_command);
 RETURN featured_discovery_private.management_operation(p_actor_user_id,p_identity_id,p_command);
END $fn$;

CREATE FUNCTION public.manage_my_featured_test_v1(p_actor_user_id uuid,p_identity_id uuid,p_command jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC'
 SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE c jsonb:=p_command;r jsonb;offer_identity uuid;country text;e featured_discovery_private.entitlements%ROWTYPE;
BEGIN
 IF NOT featured_discovery_private.management_context(p_actor_user_id,p_identity_id,true) THEN
  RAISE EXCEPTION 'FEATURED_MANAGEMENT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 PERFORM featured_discovery_private.management_command(c);
 -- Use the same command lock as the installed TEST API; same-key retries cannot
 -- race an unresolved command into a second grant or a different request.
 PERFORM pg_advisory_xact_lock(hashtextextended('featured-test-command:'||(c->>'operationId'),0));
 r:=featured_discovery_private.management_operation(p_actor_user_id,p_identity_id,c);
 IF r->>'outcome'<>'not_found' THEN RETURN jsonb_set(r,'{outcome}','"replayed"'::jsonb); END IF;
 IF c->>'action'='grant' THEN
  IF c->>'kind'='listing' THEN SELECT identity_id INTO offer_identity FROM public.listings WHERE id=(c->>'offerId')::bigint FOR SHARE;
  ELSIF c->>'kind'='horse_offer' THEN SELECT identity_id INTO offer_identity FROM public.horse_offers WHERE id=(c->>'offerId')::uuid FOR SHARE;
  ELSIF c->>'kind'='service' THEN SELECT identity_id INTO offer_identity FROM public.services WHERE id=(c->>'offerId')::uuid FOR SHARE;
  ELSE SELECT identity_id INTO offer_identity FROM public.jobs WHERE id=(c->>'offerId')::uuid FOR SHARE; END IF;
  IF offer_identity IS DISTINCT FROM p_identity_id THEN
   RAISE EXCEPTION 'FEATURED_MANAGEMENT_OFFER_UNAVAILABLE' USING ERRCODE='42501'; END IF;
  SELECT country_code INTO country FROM discovery_private.offers WHERE kind=c->>'kind' AND offer_id=c->>'offerId' AND identity_id=offer_identity;
  IF country IS NULL OR NOT featured_discovery_private.eligible_offer(c->>'kind',c->>'offerId',offer_identity,country) THEN
   RAISE EXCEPTION 'FEATURED_MANAGEMENT_OFFER_UNAVAILABLE' USING ERRCODE='42501'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('featured-test-offer:'||(c->>'kind')||':'||(c->>'offerId')||':'||country,0));
  -- The simple UI sells no queue of future periods. A later existing grant is
  -- still shown/revocable by status, but another cannot be silently stacked.
  IF EXISTS(SELECT 1 FROM featured_discovery_private.entitlements WHERE kind=c->>'kind' AND offer_id=c->>'offerId'
   AND identity_id=p_identity_id AND source='test' AND revoked_at IS NULL AND ends_at>statement_timestamp()) THEN
   RAISE EXCEPTION 'FEATURED_MANAGEMENT_CONFLICT' USING ERRCODE='22023'; END IF;
  r:=public.grant_featured_test_entitlement_v1(p_actor_user_id,(c->>'operationId')::uuid,c->>'kind',c->>'offerId',offer_identity,country,
   (c->>'startsAt')::timestamptz,(c->>'endsAt')::timestamptz,'My Area: free TEST featured activation');
 ELSE
  SELECT * INTO e FROM featured_discovery_private.entitlements WHERE id=(c->>'entitlementId')::uuid
   AND identity_id=p_identity_id AND kind=c->>'kind' AND offer_id=c->>'offerId' AND source='test';
  IF NOT FOUND THEN RAISE EXCEPTION 'FEATURED_MANAGEMENT_OFFER_UNAVAILABLE' USING ERRCODE='42501'; END IF;
  r:=public.revoke_featured_test_entitlement_v1(p_actor_user_id,(c->>'operationId')::uuid,e.id,'My Area: stop TEST featured activation');
 END IF;
 RETURN featured_discovery_private.management_receipt(p_actor_user_id,p_identity_id,c,r);
END $fn$;

REVOKE ALL ON FUNCTION featured_discovery_private.management_context(uuid,uuid,boolean),
 featured_discovery_private.management_command(jsonb),featured_discovery_private.management_receipt(uuid,uuid,jsonb,jsonb),
 featured_discovery_private.management_operation(uuid,uuid,jsonb),featured_discovery_private.management_item(uuid,text,text)
 FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.get_my_featured_management_v1(uuid,uuid,jsonb),
 public.manage_my_featured_test_v1(uuid,uuid,jsonb),public.get_my_featured_test_operation_v1(uuid,uuid,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_featured_management_v1(uuid,uuid,jsonb),
 public.manage_my_featured_test_v1(uuid,uuid,jsonb),public.get_my_featured_test_operation_v1(uuid,uuid,jsonb) TO service_role;

COMMENT ON FUNCTION public.manage_my_featured_test_v1(uuid,uuid,jsonb) IS
 'Verified server actor only: current active admin and accessible active profile, own published offer, explicit free TEST period. Calls existing strict TEST grant/revoke; no money or Energy.';

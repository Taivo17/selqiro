-- Generated from the four reviewed small SQL modules. No user rows are copied.
-- New state is deliberately separate from untrusted legacy store_follows rows.
CREATE SCHEMA profile_following_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA profile_following_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE profile_following_private.pairs (
 follower_identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 target_identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 follower_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 target_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 is_following boolean NOT NULL,
 revision uuid NOT NULL,
 updated_at timestamptz NOT NULL,
 PRIMARY KEY (follower_identity_id,target_identity_id),
 CHECK (follower_identity_id<>target_identity_id),
 CHECK (follower_user_id<>target_user_id),
 CHECK (revision<>'00000000-0000-0000-0000-000000000000'::uuid),
 CHECK (isfinite(updated_at))
);
ALTER TABLE profile_following_private.pairs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE profile_following_private.pairs FROM PUBLIC,anon,authenticated,service_role;
-- False rows are revision tombstones. No legacy row is adopted or backfilled.

-- The context is locked before the pair state is read or changed. Shared locks on
-- both identities avoid actor-exclusive/target-shared opposite-follow deadlocks.
CREATE FUNCTION profile_following_private.lock_context(
 p_user uuid,p_identity uuid,p_target uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $function$
DECLARE
 initial_target_owner uuid; initial_actor_business uuid; initial_target_business uuid;
 actor_identity public.identities%ROWTYPE; target_identity public.identities%ROWTYPE;
 actor_business public.business_accounts%ROWTYPE; target_business public.business_accounts%ROWTYPE;
 target_owner uuid; active_identity uuid; one_id uuid;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_READ_COMMITTED_REQUIRED' USING ERRCODE='22023'; END IF;
 IF p_user IS NULL OR auth.uid() IS DISTINCT FROM p_user OR auth.role() IS DISTINCT FROM 'authenticated' THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 IF p_identity IS NULL OR p_target IS NULL OR p_identity='00000000-0000-0000-0000-000000000000'::uuid
 OR p_target='00000000-0000-0000-0000-000000000000'::uuid THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT i.business_account_id INTO initial_actor_business FROM public.identities i WHERE i.id=p_identity;
 SELECT CASE WHEN i.type='private' THEN i.user_id WHEN i.type='business' THEN b.owner_user_id END,
  i.business_account_id INTO initial_target_owner,initial_target_business
 FROM public.identities i LEFT JOIN public.business_accounts b ON b.id=i.business_account_id WHERE i.id=p_target;
 -- Availability locks precede profile/identity/business locks, as in the
 -- accepted profile-location/account-lifecycle contracts. UUID order is global.
 FOR one_id IN SELECT DISTINCT x FROM unnest(ARRAY[p_user,initial_target_owner]) x WHERE x IS NOT NULL ORDER BY x LOOP
  PERFORM 1 FROM auth.users WHERE id=one_id FOR SHARE;
 END LOOP;
 FOR one_id IN SELECT DISTINCT x FROM unnest(ARRAY[p_user,initial_target_owner]) x WHERE x IS NOT NULL ORDER BY x LOOP
  PERFORM 1 FROM account_lifecycle_private.account_states WHERE account_user_id=one_id FOR SHARE;
 END LOOP;
 IF NOT account_lifecycle_private.account_is_available(p_user) THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 SELECT p.active_identity_id INTO active_identity FROM public.profiles p WHERE p.id=p_user FOR SHARE;
 IF NOT FOUND OR active_identity IS DISTINCT FROM p_identity THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_ACTOR_CHANGED' USING ERRCODE='42501'; END IF;
 FOR one_id IN SELECT DISTINCT x FROM unnest(ARRAY[p_identity,p_target]) x ORDER BY x LOOP
  PERFORM 1 FROM public.identities WHERE id=one_id FOR SHARE;
 END LOOP;
 SELECT * INTO actor_identity FROM public.identities WHERE id=p_identity;
 SELECT * INTO target_identity FROM public.identities WHERE id=p_target;
 IF actor_identity.id IS NULL OR actor_identity.status IS DISTINCT FROM 'active'
 OR actor_identity.business_account_id IS DISTINCT FROM initial_actor_business THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 -- Never acquire an unexpectedly changed business/account later out of order.
 IF target_identity.business_account_id IS DISTINCT FROM initial_target_business THEN RETURN NULL; END IF;
 FOR one_id IN SELECT DISTINCT x FROM unnest(ARRAY[initial_actor_business,initial_target_business]) x
  WHERE x IS NOT NULL ORDER BY x LOOP
  PERFORM 1 FROM public.business_accounts WHERE id=one_id FOR SHARE;
 END LOOP;
 IF actor_identity.type='private' THEN
  IF actor_identity.user_id IS DISTINCT FROM p_user OR actor_identity.business_account_id IS NOT NULL THEN
   RAISE EXCEPTION 'PROFILE_FOLLOW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 ELSIF actor_identity.type='business' THEN
  SELECT * INTO actor_business FROM public.business_accounts WHERE id=actor_identity.business_account_id;
  IF actor_business.id IS NULL OR actor_business.owner_user_id IS DISTINCT FROM p_user
  OR actor_business.status IS DISTINCT FROM 'active' THEN
   RAISE EXCEPTION 'PROFILE_FOLLOW_FORBIDDEN' USING ERRCODE='42501'; END IF;
  PERFORM 1 FROM public.business_members WHERE business_account_id=actor_business.id
   AND user_id=p_user AND status='active' FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'PROFILE_FOLLOW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 ELSE RAISE EXCEPTION 'PROFILE_FOLLOW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF target_identity.id IS NULL OR target_identity.status IS DISTINCT FROM 'active' THEN RETURN NULL; END IF;
 IF target_identity.type='private' THEN
  IF target_identity.business_account_id IS NOT NULL THEN RETURN NULL; END IF;
  target_owner:=target_identity.user_id;
 ELSIF target_identity.type='business' THEN
  SELECT * INTO target_business FROM public.business_accounts WHERE id=target_identity.business_account_id;
  IF target_business.id IS NULL OR target_business.status IS DISTINCT FROM 'active' THEN RETURN NULL; END IF;
  target_owner:=target_business.owner_user_id;
 ELSE RETURN NULL; END IF;
 IF target_owner IS NULL OR target_owner IS DISTINCT FROM initial_target_owner OR target_owner=p_user
 OR p_identity=p_target OR NOT account_lifecycle_private.account_is_available(target_owner) THEN RETURN NULL; END IF;
 -- A real public identity profile is necessary; created_by_user_id is not an owner.
 PERFORM 1 FROM public.identity_profiles WHERE identity_id=p_target FOR SHARE;
 IF NOT FOUND THEN RETURN NULL; END IF;
 -- Match provider-controls' existing content/identity -> account-block order.
 -- SHARE also excludes non-RPC INSERT/DELETE while the decision is committed.
 LOCK TABLE public.user_blocks IN SHARE MODE;
 IF EXISTS(SELECT 1 FROM public.user_blocks WHERE
  (blocker_id=p_user AND blocked_id=target_owner) OR (blocker_id=target_owner AND blocked_id=p_user)) THEN RETURN NULL; END IF;
 RETURN target_owner;
END;
$function$;
REVOKE ALL ON FUNCTION profile_following_private.lock_context(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION profile_following_private.snapshot(p_user uuid,p_identity uuid,p_target uuid,
 p_available boolean,p_following boolean,p_revision uuid,p_outcome text) RETURNS jsonb
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $function$
 SELECT jsonb_build_object('contract','profile-following-v2','actor_user_id',p_user,
  'actor_identity_id',p_identity,'target_identity_id',p_target,'available',p_available,
  'can_follow',p_available,'is_following',p_following,'revision',p_revision,'outcome',p_outcome);
$function$;
REVOKE ALL ON FUNCTION profile_following_private.snapshot(uuid,uuid,uuid,boolean,boolean,uuid,text)
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.get_my_profile_follow_v2(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_target_identity_id uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET statement_timeout='5s' AS $function$
DECLARE active_identity uuid; actor_ok boolean; target_owner uuid;
 pair_follower uuid; pair_target uuid; pair_following boolean; pair_revision uuid;
BEGIN
 IF p_expected_user_id IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id
 OR auth.role() IS DISTINCT FROM 'authenticated' THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 IF p_expected_identity_id IS NULL OR p_target_identity_id IS NULL
 OR p_expected_identity_id='00000000-0000-0000-0000-000000000000'::uuid
 OR p_target_identity_id='00000000-0000-0000-0000-000000000000'::uuid THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 -- One MVCC statement observes actor, public target, bilateral blocks and pair.
 -- Reads take no user_blocks table lock and cannot hold up block writers.
 SELECT p.active_identity_id,
  coalesce(a.status='active' AND account_lifecycle_private.account_is_available(p_expected_user_id)
   AND ((a.type='private' AND a.user_id=p_expected_user_id AND a.business_account_id IS NULL)
    OR (a.type='business' AND ab.owner_user_id=p_expected_user_id AND ab.status='active'
     AND EXISTS(SELECT 1 FROM public.business_members m WHERE m.business_account_id=ab.id
      AND m.user_id=p_expected_user_id AND m.status='active'))),false),
  CASE WHEN t.status='active' AND ip.identity_id IS NOT NULL AND t.id<>p_expected_identity_id
    AND ((t.type='private' AND t.business_account_id IS NULL) OR (t.type='business' AND tb.status='active'))
    AND canonical.owner_id IS NOT NULL AND canonical.owner_id<>p_expected_user_id
    AND account_lifecycle_private.account_is_available(canonical.owner_id)
    AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE
     (b.blocker_id=p_expected_user_id AND b.blocked_id=canonical.owner_id)
     OR (b.blocker_id=canonical.owner_id AND b.blocked_id=p_expected_user_id))
   THEN canonical.owner_id END,
  f.follower_user_id,f.target_user_id,f.is_following,f.revision
 INTO active_identity,actor_ok,target_owner,pair_follower,pair_target,pair_following,pair_revision
 FROM (SELECT 1) seed
 LEFT JOIN public.profiles p ON p.id=p_expected_user_id
 LEFT JOIN public.identities a ON a.id=p.active_identity_id
 LEFT JOIN public.business_accounts ab ON ab.id=a.business_account_id
 LEFT JOIN public.identities t ON t.id=p_target_identity_id
 LEFT JOIN public.business_accounts tb ON tb.id=t.business_account_id
 LEFT JOIN public.identity_profiles ip ON ip.identity_id=t.id
 LEFT JOIN LATERAL (SELECT CASE WHEN t.type='private' THEN t.user_id WHEN t.type='business' THEN tb.owner_user_id END owner_id) canonical ON true
 LEFT JOIN profile_following_private.pairs f ON f.follower_identity_id=p_expected_identity_id AND f.target_identity_id=p_target_identity_id;
 IF active_identity IS DISTINCT FROM p_expected_identity_id THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_ACTOR_CHANGED' USING ERRCODE='42501'; END IF;
 IF NOT actor_ok THEN RAISE EXCEPTION 'PROFILE_FOLLOW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF target_owner IS NULL THEN
  RETURN profile_following_private.snapshot(p_expected_user_id,p_expected_identity_id,p_target_identity_id,false,false,NULL,'unavailable'); END IF;
 RETURN profile_following_private.snapshot(p_expected_user_id,p_expected_identity_id,p_target_identity_id,true,
  coalesce(pair_following AND pair_follower=p_expected_user_id AND pair_target=target_owner,false),pair_revision,'current');
END;
$function$;
REVOKE ALL ON FUNCTION public.get_my_profile_follow_v2(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_profile_follow_v2(uuid,uuid,uuid) TO authenticated;

CREATE FUNCTION public.set_my_profile_follow_v2(p_expected_user_id uuid,p_expected_identity_id uuid,
 p_target_identity_id uuid,p_is_following boolean,p_expected_revision uuid,p_next_revision uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='5s' AS $function$
DECLARE target_owner uuid; pair profile_following_private.pairs%ROWTYPE; actual boolean; outcome text;
BEGIN
 IF p_is_following IS NULL OR p_next_revision IS NULL
 OR p_next_revision='00000000-0000-0000-0000-000000000000'::uuid
 OR p_expected_revision='00000000-0000-0000-0000-000000000000'::uuid
 OR p_next_revision=p_expected_revision THEN
  RAISE EXCEPTION 'PROFILE_FOLLOW_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 target_owner:=profile_following_private.lock_context(p_expected_user_id,p_expected_identity_id,p_target_identity_id);
 IF target_owner IS NULL THEN RAISE EXCEPTION 'PROFILE_FOLLOW_UNAVAILABLE' USING ERRCODE='42501'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-profile-follow-v2:'||p_expected_identity_id::text||':'||p_target_identity_id::text,0));
 SELECT * INTO pair FROM profile_following_private.pairs
  WHERE follower_identity_id=p_expected_identity_id AND target_identity_id=p_target_identity_id FOR UPDATE;
 actual:=coalesce(pair.is_following AND pair.follower_user_id=p_expected_user_id AND pair.target_user_id=target_owner,false);
 IF pair.revision=p_next_revision AND pair.is_following=p_is_following
 AND pair.follower_user_id=p_expected_user_id AND pair.target_user_id=target_owner THEN
  RETURN profile_following_private.snapshot(p_expected_user_id,p_expected_identity_id,p_target_identity_id,true,actual,pair.revision,'replayed'); END IF;
 IF pair.revision IS DISTINCT FROM p_expected_revision OR pair.revision=p_next_revision THEN
  RETURN profile_following_private.snapshot(p_expected_user_id,p_expected_identity_id,p_target_identity_id,true,actual,pair.revision,'conflict'); END IF;
 outcome:=CASE WHEN actual=p_is_following THEN 'unchanged' ELSE 'applied' END;
 INSERT INTO profile_following_private.pairs(follower_identity_id,target_identity_id,follower_user_id,target_user_id,is_following,revision,updated_at)
 VALUES(p_expected_identity_id,p_target_identity_id,p_expected_user_id,target_owner,p_is_following,p_next_revision,clock_timestamp())
 ON CONFLICT(follower_identity_id,target_identity_id) DO UPDATE SET follower_user_id=EXCLUDED.follower_user_id,
  target_user_id=EXCLUDED.target_user_id,is_following=EXCLUDED.is_following,revision=EXCLUDED.revision,updated_at=EXCLUDED.updated_at;
 RETURN profile_following_private.snapshot(p_expected_user_id,p_expected_identity_id,p_target_identity_id,true,p_is_following,p_next_revision,outcome);
END;
$function$;
REVOKE ALL ON FUNCTION public.set_my_profile_follow_v2(uuid,uuid,uuid,boolean,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.set_my_profile_follow_v2(uuid,uuid,uuid,boolean,uuid,uuid) TO authenticated;

-- Retire only the four observed legacy RPC signatures. Keep their definitions,
-- the legacy table, all rows/policies/indexes and admin definer readers intact.
REVOKE ALL ON FUNCTION public.get_identity_store_follow_status_v2(uuid,uuid),
 public.get_store_follow_state_identity(uuid,uuid),public.get_store_follow_state_identity(uuid),
 public.toggle_store_follow_identity(uuid) FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON TABLE public.store_follows FROM PUBLIC,anon,authenticated,service_role;
-- Table REVOKE does not remove independent column grants. The accepted snapshot
-- has none; close these exact observed columns defensively and verify no escape.
REVOKE ALL (id,follower_id,store_owner_id,created_at,follower_identity_id,store_identity_id)
 ON TABLE public.store_follows FROM PUBLIC,anon,authenticated,service_role;

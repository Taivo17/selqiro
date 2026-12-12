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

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

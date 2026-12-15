CREATE FUNCTION profile_news_private.require_actor(p_user uuid,p_identity uuid) RETURNS void
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v_active uuid;v_ok boolean;
BEGIN
 IF auth.role() IS DISTINCT FROM 'authenticated' OR auth.uid() IS DISTINCT FROM p_user OR p_user IS NULL THEN
  RAISE EXCEPTION 'news_auth_changed' USING ERRCODE='42501'; END IF;
 IF NOT profile_announcements_private.valid_id(p_user) OR NOT profile_announcements_private.valid_id(p_identity) THEN
  RAISE EXCEPTION 'news_input_invalid' USING ERRCODE='22023'; END IF;
 SELECT p.active_identity_id,coalesce(i.status='active' AND account_lifecycle_private.account_is_available(p_user)
  AND ((i.type='private' AND i.user_id=p_user AND i.business_account_id IS NULL)
   OR (i.type='business' AND b.owner_user_id=p_user AND b.status='active'
    AND EXISTS(SELECT 1 FROM public.business_members m WHERE m.business_account_id=b.id AND m.user_id=p_user AND m.status='active'))),false)
 INTO v_active,v_ok FROM (SELECT 1) seed LEFT JOIN public.profiles p ON p.id=p_user
 LEFT JOIN public.identities i ON i.id=p.active_identity_id LEFT JOIN public.business_accounts b ON b.id=i.business_account_id;
 IF v_active IS DISTINCT FROM p_identity THEN RAISE EXCEPTION 'news_context_changed' USING ERRCODE='42501'; END IF;
 IF NOT v_ok THEN RAISE EXCEPTION 'news_forbidden' USING ERRCODE='42501'; END IF;
END $fn$;
CREATE FUNCTION profile_news_private.authors(p_user uuid,p_identity uuid)
RETURNS TABLE(identity_id uuid,owner_user_id uuid) LANGUAGE sql STABLE SECURITY DEFINER
SET search_path=pg_catalog SET plan_cache_mode='force_custom_plan' AS $fn$
 WITH candidates AS (
  SELECT p_identity identity_id,p_user owner_user_id
  UNION ALL
  SELECT f.target_identity_id,f.target_user_id FROM profile_following_private.pairs f
  WHERE f.follower_identity_id=p_identity AND f.follower_user_id=p_user AND f.is_following
   AND f.target_identity_id<>p_identity AND f.target_user_id<>p_user
 )
 -- Set-wise equivalent of public_owner plus the News link/hide requirements.
 -- Keep this truth table paired with the pinned public_owner/account predicates.
 SELECT c.identity_id,c.owner_user_id FROM candidates c
 JOIN public.identities i ON i.id=c.identity_id AND i.status='active'
 LEFT JOIN public.business_accounts b ON b.id=i.business_account_id
 JOIN public.identity_profiles ip ON ip.identity_id=i.id AND nullif(btrim(ip.slug),'') IS NOT NULL
 JOIN account_lifecycle_private.account_states s ON s.account_user_id=c.owner_user_id AND s.state='active' AND s.revision>0
 JOIN auth.users u ON u.id=c.owner_user_id AND u.deleted_at IS NULL
  AND (u.banned_until IS NULL OR u.banned_until<=statement_timestamp())
  AND (u.created_at IS NULL OR isfinite(u.created_at))
 WHERE ((i.type='private' AND i.user_id=c.owner_user_id AND i.business_account_id IS NULL)
  OR (i.type='business' AND b.status='active' AND b.owner_user_id=c.owner_user_id))
 AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE
  (b.blocker_id=p_user AND b.blocked_id=c.owner_user_id) OR (b.blocked_id=p_user AND b.blocker_id=c.owner_user_id))
 AND NOT EXISTS(SELECT 1 FROM provider_controls_private.hidden_providers h WHERE h.viewer_user_id=p_user
  AND h.provider_identity_id=c.identity_id AND h.hidden_until>statement_timestamp());
$fn$;
CREATE FUNCTION profile_news_private.eligible(e profile_news_private.events,p_user uuid) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF profile_announcements_private.public_owner(e.identity_id,p_user) IS DISTINCT FROM e.owner_user_id
 OR EXISTS(SELECT 1 FROM provider_controls_private.hidden_providers h WHERE h.viewer_user_id=p_user
  AND h.provider_identity_id=e.identity_id AND h.hidden_until>statement_timestamp()) THEN RETURN false; END IF;
 IF e.kind='listing' THEN
  RETURN EXISTS(SELECT 1 FROM public.listings l WHERE l.id=e.content_id::bigint AND l.identity_id=e.identity_id
   AND l.user_id=e.owner_user_id AND discovery_private.eligible('listing',e.content_id,'{"query":""}'::jsonb,p_user));
 ELSIF e.kind='horse_offer' THEN
  RETURN EXISTS(SELECT 1 FROM public.horse_offers h WHERE h.id=e.content_id::uuid AND h.identity_id=e.identity_id
   AND discovery_private.eligible('horse_offer',e.content_id,'{"query":""}'::jsonb,p_user));
 ELSE
  RETURN EXISTS(SELECT 1 FROM profile_announcements_private.posts p WHERE p.id=e.content_id::uuid
   AND p.identity_id=e.identity_id AND p.user_id=e.owner_user_id AND p.state='published'
   AND NOT EXISTS(SELECT 1 FROM unnest(p.asset_ids) chosen(id)
    LEFT JOIN profile_announcements_private.assets a ON a.id=chosen.id
    WHERE a.id IS NULL OR a.status IS DISTINCT FROM 'ready' OR a.announcement_id IS DISTINCT FROM p.id
     OR a.identity_id IS DISTINCT FROM p.identity_id OR a.user_id IS DISTINCT FROM p.user_id));
 END IF;
END $fn$;
CREATE FUNCTION profile_news_private.publisher(p_identity uuid) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('identityId',i.id,'slug',ip.slug,
  'displayName',coalesce(nullif(btrim(ip.display_name),''),nullif(btrim(i.display_name),''),'Selqiro'),
  'avatarUrl',CASE WHEN ip.avatar_url ~ '^https?://' OR ip.avatar_url ~ '^/[^/]' THEN ip.avatar_url END)
 FROM public.identities i JOIN public.identity_profiles ip ON ip.identity_id=i.id WHERE i.id=p_identity;
$fn$;
CREATE FUNCTION profile_news_private.card(e profile_news_private.events) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
DECLARE result jsonb;
BEGIN
 IF e.kind='announcement' THEN
  SELECT profile_announcements_private.post_json(p,false) INTO result FROM profile_announcements_private.posts p WHERE p.id=e.content_id::uuid;
 ELSE result:=discovery_private.card(e.kind,e.content_id); END IF;
 RETURN result;
END $fn$;
CREATE FUNCTION profile_news_private.read_view(p_user uuid,p_identity uuid,p_view uuid)
RETURNS profile_news_private.views LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v profile_news_private.views;
BEGIN
 PERFORM profile_news_private.require_actor(p_user,p_identity);
 SELECT * INTO v FROM profile_news_private.views WHERE id=p_view AND user_id=p_user AND identity_id=p_identity;
 IF NOT FOUND OR v.expires_at<=clock_timestamp() THEN RAISE EXCEPTION 'news_snapshot_expired' USING ERRCODE='22023'; END IF;
 IF v.scope_revision IS DISTINCT FROM coalesce((SELECT revision FROM profile_news_private.scopes WHERE identity_id=p_identity),'00000000-0000-0000-0000-000000000000'::uuid) THEN
  RAISE EXCEPTION 'news_context_changed' USING ERRCODE='40001'; END IF;
 RETURN v;
END $fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA profile_news_private FROM PUBLIC,anon,authenticated,service_role;

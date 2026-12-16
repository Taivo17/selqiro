CREATE FUNCTION profile_news_private.eligible_v3(e profile_news_private.events_v3,p_user uuid) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF e.kind<>'job' THEN
  RETURN profile_news_private.eligible_v2(ROW(e.kind,e.content_id,e.identity_id,e.owner_user_id,e.first_published_at,e.publication_xid)::profile_news_private.events_v2,p_user);
 END IF;
 IF profile_announcements_private.public_owner(e.identity_id,p_user) IS DISTINCT FROM e.owner_user_id
  OR owner_content_removal_private.is_removed('job',e.content_id::uuid)
  OR EXISTS(SELECT 1 FROM provider_controls_private.hidden_providers h WHERE h.viewer_user_id=p_user
   AND h.provider_identity_id=e.identity_id AND h.hidden_until>statement_timestamp()) THEN RETURN false; END IF;
 -- Use the canonical public job predicates without a discovery locality filter:
 -- News includes on-site, hybrid and remote work, and both employment and tasks.
 RETURN EXISTS(SELECT 1 FROM public.jobs j
  JOIN profile_news_private.job_events captured ON captured.kind='job' AND captured.content_id=j.id::text
  JOIN jobs_private.requests receipt ON receipt.actor_user_id=captured.publication_actor_user_id
   AND receipt.request_key=captured.publication_request_key
  WHERE j.id=e.content_id::uuid AND j.identity_id=e.identity_id AND j.published_at=e.first_published_at
   AND captured.identity_id=e.identity_id AND captured.owner_user_id=e.owner_user_id
   AND profile_news_private.canonical_owner(j.identity_id)=e.owner_user_id
   AND jobs_private.is_public(j) AND jobs_private.visible_to_viewer(j.identity_id)
   AND profile_news_private.job_publication_matches(j,receipt));
END $fn$;
CREATE FUNCTION profile_news_private.card_v3(e profile_news_private.events_v3) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
DECLARE result jsonb;
BEGIN
 IF e.kind<>'job' THEN
  RETURN profile_news_private.card_v2(ROW(e.kind,e.content_id,e.identity_id,e.owner_user_id,e.first_published_at,e.publication_xid)::profile_news_private.events_v2);
 END IF;
 SELECT jobs_private.public_fields(j) INTO result FROM public.jobs j WHERE j.id=e.content_id::uuid;
 -- The public job schema is retained; only its preview description is bounded.
 -- Full descriptions remain in the job detail and source content is not changed.
 RETURN jsonb_set(result,'{content,description}',to_jsonb(btrim(left(result#>>'{content,description}',280),U&'\0009\000a\000b\000c\000d\0020\00a0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200a\2028\2029\202f\205f\3000\feff')));
END $fn$;
REVOKE ALL ON FUNCTION profile_news_private.eligible_v3(profile_news_private.events_v3,uuid),
 profile_news_private.card_v3(profile_news_private.events_v3) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION profile_news_private.read_view_v3(p_user uuid,p_identity uuid,p_view uuid)
RETURNS profile_news_private.views_v3 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v profile_news_private.views_v3;
BEGIN
 PERFORM profile_news_private.require_actor(p_user,p_identity);
 SELECT * INTO v FROM profile_news_private.views_v3 WHERE id=p_view AND user_id=p_user AND identity_id=p_identity;
 IF NOT FOUND OR v.expires_at<=clock_timestamp() THEN RAISE EXCEPTION 'news_snapshot_expired' USING ERRCODE='22023'; END IF;
 IF v.scope_revision IS DISTINCT FROM coalesce((SELECT revision FROM profile_news_private.scopes WHERE identity_id=p_identity),'00000000-0000-0000-0000-000000000000'::uuid) THEN
  RAISE EXCEPTION 'news_context_changed' USING ERRCODE='40001'; END IF;
 RETURN v;
END $fn$;
REVOKE ALL ON FUNCTION profile_news_private.read_view_v3(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;

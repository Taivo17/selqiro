CREATE FUNCTION profile_news_private.eligible_v2(e profile_news_private.events_v2,p_user uuid) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF e.kind<>'service' THEN
  RETURN profile_news_private.eligible(ROW(e.kind,e.content_id,e.identity_id,e.owner_user_id,e.first_published_at,e.publication_xid)::profile_news_private.events,p_user);
 END IF;
 -- Current final receipts may be written by another authorized business
 -- member. Membership changes do not withdraw business-owned service content.
 IF profile_announcements_private.public_owner(e.identity_id,p_user) IS DISTINCT FROM e.owner_user_id
  OR owner_content_removal_private.is_removed('service',e.content_id::uuid) THEN RETURN false; END IF;
 RETURN EXISTS(SELECT 1 FROM public.services s WHERE s.id=e.content_id::uuid AND s.identity_id=e.identity_id
  AND profile_news_private.canonical_owner(s.identity_id)=e.owner_user_id
  AND EXISTS(SELECT 1 FROM service_publication_private.heads h
   JOIN service_publication_private.events receipt ON receipt.id=h.event_id AND receipt.service_id=s.id
   WHERE h.service_id=s.id AND receipt.identity_id=e.identity_id AND receipt.decision='published')
  AND discovery_private.eligible('service',e.content_id,'{"query":""}'::jsonb,p_user));
END $fn$;
CREATE FUNCTION profile_news_private.card_v2(e profile_news_private.events_v2) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog SET TimeZone='UTC' AS $fn$
DECLARE result jsonb;
BEGIN
 IF e.kind<>'service' THEN
  RETURN profile_news_private.card(ROW(e.kind,e.content_id,e.identity_id,e.owner_user_id,e.first_published_at,e.publication_xid)::profile_news_private.events);
 END IF;
 result:=discovery_private.card('service',e.content_id);
 -- Keep canonical price/identity/media semantics while bounding a News card.
 -- Full descriptions and galleries remain available in the service detail.
 RETURN result||jsonb_build_object('description',left(result->>'description',280),
  'images',CASE WHEN jsonb_array_length(result->'images')>0 THEN jsonb_build_array(result->'images'->0) ELSE '[]'::jsonb END);
END $fn$;
REVOKE ALL ON FUNCTION profile_news_private.eligible_v2(profile_news_private.events_v2,uuid),
 profile_news_private.card_v2(profile_news_private.events_v2) FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION profile_news_private.read_view_v2(p_user uuid,p_identity uuid,p_view uuid)
RETURNS profile_news_private.views_v2 LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v profile_news_private.views_v2;
BEGIN
 PERFORM profile_news_private.require_actor(p_user,p_identity);
 SELECT * INTO v FROM profile_news_private.views_v2 WHERE id=p_view AND user_id=p_user AND identity_id=p_identity;
 IF NOT FOUND OR v.expires_at<=clock_timestamp() THEN RAISE EXCEPTION 'news_snapshot_expired' USING ERRCODE='22023'; END IF;
 IF v.scope_revision IS DISTINCT FROM coalesce((SELECT revision FROM profile_news_private.scopes WHERE identity_id=p_identity),'00000000-0000-0000-0000-000000000000'::uuid) THEN
  RAISE EXCEPTION 'news_context_changed' USING ERRCODE='40001'; END IF;
 RETURN v;
END $fn$;
REVOKE ALL ON FUNCTION profile_news_private.read_view_v2(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;

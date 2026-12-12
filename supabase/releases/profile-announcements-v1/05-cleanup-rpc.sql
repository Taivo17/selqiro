CREATE FUNCTION profile_announcements_private.detach_deleted_post() RETURNS trigger
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 UPDATE profile_announcements_private.assets SET attached_at=NULL,detached_at=clock_timestamp()
 WHERE announcement_id=OLD.id AND status<>'retired';
 RETURN OLD;
END;
$fn$;
REVOKE ALL ON FUNCTION profile_announcements_private.detach_deleted_post() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER profile_announcement_delete_detaches_photos BEFORE DELETE ON profile_announcements_private.posts
 FOR EACH ROW EXECUTE FUNCTION profile_announcements_private.detach_deleted_post();
CREATE FUNCTION public.claim_profile_announcement_cleanup_v1(p_claim_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE candidate record; a profile_announcements_private.assets%ROWTYPE; now_value timestamptz:=clock_timestamp();
 claimed integer:=0; locked_post uuid; result_value jsonb;
BEGIN
 PERFORM profile_announcements_private.require_service();
 IF NOT profile_announcements_private.valid_id(p_claim_id) THEN RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 -- Empty maintenance must not accumulate permanent empty-batch rows. A
 -- reused id that has never issued objects may later claim its first batch.
 IF NOT EXISTS(SELECT 1 FROM profile_announcements_private.cleanup_batches WHERE claim_id=p_claim_id)
  AND NOT EXISTS(SELECT 1 FROM profile_announcements_private.assets WHERE deleted_at IS NULL AND attached_at IS NULL
   AND coalesce(detached_at,created_at)<=now_value-interval '24 hours'
   AND (write_deadline IS NULL OR write_deadline<=now_value-interval '10 minutes')
   AND (cleanup_claimed_at IS NULL OR cleanup_claimed_at<=now_value-interval '10 minutes') LIMIT 1) THEN RETURN '[]'::jsonb; END IF;
 INSERT INTO profile_announcements_private.cleanup_batches(claim_id,created_at) VALUES(p_claim_id,now_value) ON CONFLICT DO NOTHING;
 IF FOUND THEN
  -- A single call examines at most 20 already aged candidates and claims at
  -- most two. Temporary account visibility/block changes are never deletion
  -- reasons. Attached draft/published photos remain durable.
  FOR candidate IN SELECT id,announcement_id FROM profile_announcements_private.assets
   WHERE deleted_at IS NULL AND attached_at IS NULL AND coalesce(detached_at,created_at)<=now_value-interval '24 hours'
    AND (write_deadline IS NULL OR write_deadline<=now_value-interval '10 minutes')
    AND (cleanup_claimed_at IS NULL OR cleanup_claimed_at<=now_value-interval '10 minutes')
   ORDER BY coalesce(detached_at,created_at),id LIMIT 20
  LOOP
   locked_post:=NULL;
   SELECT id INTO locked_post FROM profile_announcements_private.posts WHERE id=candidate.announcement_id FOR UPDATE SKIP LOCKED;
   IF locked_post IS NULL AND EXISTS(SELECT 1 FROM profile_announcements_private.posts WHERE id=candidate.announcement_id) THEN CONTINUE; END IF;
   SELECT * INTO a FROM profile_announcements_private.assets WHERE id=candidate.id FOR UPDATE SKIP LOCKED;
   IF NOT FOUND OR a.deleted_at IS NOT NULL OR a.attached_at IS NOT NULL
    OR coalesce(a.detached_at,a.created_at)>now_value-interval '24 hours'
    OR (a.write_deadline IS NOT NULL AND a.write_deadline>now_value-interval '10 minutes')
    OR (a.cleanup_claimed_at IS NOT NULL AND a.cleanup_claimed_at>now_value-interval '10 minutes')
    OR EXISTS(SELECT 1 FROM profile_announcements_private.posts p WHERE p.id=a.announcement_id AND p.state<>'removed' AND a.id=ANY(p.asset_ids)) THEN CONTINUE; END IF;
   UPDATE profile_announcements_private.assets SET status='retired',cleanup_claim_id=p_claim_id,cleanup_claimed_at=now_value WHERE id=a.id;
   claimed:=claimed+1; EXIT WHEN claimed=2;
  END LOOP;
  IF claimed=0 THEN DELETE FROM profile_announcements_private.cleanup_batches WHERE claim_id=p_claim_id; END IF;
 END IF;
 -- A repeated claim id only reads that original batch; it can never dispatch
 -- an extra set of objects or revive an asset after a delayed acknowledgement.
 SELECT coalesce(jsonb_agg(jsonb_build_object('assetId',id,'identityId',identity_id,'objectPath',object_path,'claimId',cleanup_claim_id) ORDER BY id),'[]'::jsonb)
 INTO result_value FROM profile_announcements_private.assets WHERE cleanup_claim_id=p_claim_id AND deleted_at IS NULL;
 RETURN result_value;
END;
$fn$;
CREATE FUNCTION public.finish_profile_announcement_cleanup_v1(p_asset_id uuid,p_claim_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a profile_announcements_private.assets%ROWTYPE;
BEGIN
 PERFORM profile_announcements_private.require_service();
 IF NOT profile_announcements_private.valid_id(p_asset_id) OR NOT profile_announcements_private.valid_id(p_claim_id) THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM profile_announcements_private.assets WHERE id=p_asset_id FOR UPDATE;
 IF NOT FOUND OR a.status<>'retired' OR a.cleanup_claim_id IS DISTINCT FROM p_claim_id OR a.attached_at IS NOT NULL THEN
  RAISE EXCEPTION 'ANNOUNCEMENT_CLEANUP_CONFLICT' USING ERRCODE='42501'; END IF;
 -- Service calls this only after an independent exact-key Storage absence
 -- check. The immutable ledger/key remains permanently as a tombstone.
 IF a.deleted_at IS NULL THEN UPDATE profile_announcements_private.assets SET deleted_at=clock_timestamp() WHERE id=a.id; END IF;
 RETURN jsonb_build_object('assetId',p_asset_id,'claimId',p_claim_id,'status','deleted');
END;
$fn$;
REVOKE ALL ON FUNCTION public.claim_profile_announcement_cleanup_v1(uuid),public.finish_profile_announcement_cleanup_v1(uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.claim_profile_announcement_cleanup_v1(uuid),public.finish_profile_announcement_cleanup_v1(uuid,uuid) TO service_role;

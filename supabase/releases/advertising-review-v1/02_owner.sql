CREATE FUNCTION public.get_my_advertising_review_v1(p_actor_user_id uuid,p_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE d advertising_drafts_private.drafts%ROWTYPE; r advertising_review_private.reviews%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id;
 SELECT * INTO r FROM advertising_review_private.reviews WHERE user_id=p_actor_user_id AND identity_id=p_identity_id AND draft_id=d.draft_id
  ORDER BY (draft_revision=d.revision) DESC,submitted_at DESC,id DESC LIMIT 1;
 RETURN jsonb_build_object('review',advertising_review_private.projection(r),'currentRevision',d.revision);
END;
$fn$;
CREATE FUNCTION public.submit_my_advertising_review_v1(p_actor_user_id uuid,p_identity_id uuid,
 p_expected_revision uuid,p_draft_id uuid,p_content_revision uuid,p_request_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE d advertising_drafts_private.drafts%ROWTYPE; r advertising_review_private.reviews%ROWTYPE;
 c advertising_review_private.commands%ROWTYPE; command_hash text; now_value bigint; outcome_value text:='applied';
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_revision) OR NOT advertising_drafts_private.valid_id(p_draft_id)
  OR NOT advertising_drafts_private.valid_id(p_content_revision) OR NOT advertising_drafts_private.valid_id(p_request_id) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 command_hash:=encode(sha256(convert_to(jsonb_build_object('revision',p_expected_revision,'draftId',p_draft_id,
  'contentRevision',p_content_revision)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-review-command:'||p_request_id::text,0));
 SELECT * INTO c FROM advertising_review_private.commands WHERE request_id=p_request_id;
 IF FOUND THEN
  IF c.kind<>'submit' OR c.actor_user_id<>p_actor_user_id OR c.identity_id<>p_identity_id OR c.command_sha256<>command_hash THEN
   RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
  SELECT * INTO r FROM advertising_review_private.reviews WHERE id=c.review_id;
  RETURN jsonb_build_object('outcome','replayed','review',advertising_review_private.projection(r));
 END IF;
 SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id FOR UPDATE;
 IF d.revision IS DISTINCT FROM p_expected_revision OR d.draft_id IS DISTINCT FROM p_draft_id OR d.content_revision IS DISTINCT FROM p_content_revision THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 IF NOT advertising_review_private.valid_complete(d) THEN RAISE EXCEPTION 'AD_REVIEW_INCOMPLETE' USING ERRCODE='22023'; END IF;
 now_value:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF (SELECT count(*) FROM advertising_review_private.commands WHERE actor_user_id=p_actor_user_id AND kind='submit' AND created_at>now_value-86400000)>=100 THEN
  RAISE EXCEPTION 'AD_REVIEW_LIMIT' USING ERRCODE='54000'; END IF;
 SELECT * INTO r FROM advertising_review_private.reviews WHERE user_id=p_actor_user_id AND identity_id=p_identity_id AND draft_revision=p_expected_revision;
 IF FOUND THEN outcome_value:='existing';
 ELSE
  INSERT INTO advertising_review_private.reviews(id,version,user_id,identity_id,draft_revision,draft_id,content_revision,photo_id,snapshot_sha256,status,submitted_at)
   VALUES(p_request_id,p_request_id,p_actor_user_id,p_identity_id,p_expected_revision,p_draft_id,p_content_revision,d.photo_id,
    advertising_review_private.snapshot(d),'pending',now_value) RETURNING * INTO r;
 END IF;
 INSERT INTO advertising_review_private.commands(request_id,actor_user_id,identity_id,kind,review_id,command_sha256,created_at)
  VALUES(p_request_id,p_actor_user_id,p_identity_id,'submit',r.id,command_hash,now_value);
 RETURN jsonb_build_object('outcome',outcome_value,'review',advertising_review_private.projection(r));
END;
$fn$;
REVOKE ALL ON FUNCTION public.get_my_advertising_review_v1(uuid,uuid),public.submit_my_advertising_review_v1(uuid,uuid,uuid,uuid,uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_advertising_review_v1(uuid,uuid),public.submit_my_advertising_review_v1(uuid,uuid,uuid,uuid,uuid,uuid) TO service_role;

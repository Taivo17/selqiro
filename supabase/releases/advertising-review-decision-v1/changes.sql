-- Approval needs no explanation. A correction still needs a bounded reason.
-- Preserve every existing row, grant, timestamp constraint and request binding.
ALTER TABLE advertising_review_private.reviews DROP CONSTRAINT reviews_check1;
ALTER TABLE advertising_review_private.reviews ADD CONSTRAINT reviews_check1 CHECK(
 (status='pending' AND decided_at IS NULL AND reason IS NULL AND decided_by IS NULL)
 OR (status='needs_changes' AND decided_at IS NOT NULL AND reason IS NOT NULL AND decided_by IS NOT NULL)
 OR (status='approved' AND decided_at IS NOT NULL AND decided_by IS NOT NULL)
);

CREATE OR REPLACE FUNCTION public.decide_advertising_review_v1(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid,
 p_expected_version uuid,p_decision text,p_reason text,p_request_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; c advertising_review_private.commands%ROWTYPE;
 command_hash text; now_value bigint;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_review_id) OR NOT advertising_drafts_private.valid_id(p_expected_version)
  OR NOT advertising_drafts_private.valid_id(p_request_id) OR p_expected_version=p_request_id OR p_decision IS NULL
  OR p_decision NOT IN ('approved','needs_changes')
  OR (p_decision='needs_changes' AND p_reason IS NULL)
  OR (p_reason IS NOT NULL AND (p_reason<>btrim(p_reason,E' \t\r\n\f\v'||U&'\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')
  OR advertising_drafts_private.utf16_length(p_reason) NOT BETWEEN 10 AND 1000
  OR regexp_replace(p_reason,E'[\t\r\n]','','g') ~ '[[:cntrl:]]')) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 command_hash:=encode(sha256(convert_to(jsonb_build_object('reviewId',p_review_id,'expectedVersion',p_expected_version,
  'decision',p_decision,'reason',p_reason)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-review-command:'||p_request_id::text,0));
 SELECT * INTO c FROM advertising_review_private.commands WHERE request_id=p_request_id;
 IF FOUND THEN
  IF c.kind<>'decide' OR c.actor_user_id<>p_actor_user_id OR c.identity_id<>p_identity_id
   OR c.review_id<>p_review_id OR c.command_sha256<>command_hash THEN
   RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
  r:=advertising_review_private.lock_review(p_review_id);
  RETURN jsonb_build_object('outcome','replayed','review',advertising_review_private.projection(r));
 END IF;
 r:=advertising_review_private.lock_review(p_review_id);
 IF r.version<>p_expected_version OR r.status<>'pending' OR NOT advertising_review_private.is_current(r) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 now_value:=floor(extract(epoch FROM clock_timestamp())*1000)::bigint;
 IF (SELECT count(*) FROM advertising_review_private.commands WHERE actor_user_id=p_actor_user_id AND kind='decide' AND created_at>now_value-86400000)>=1000 THEN
  RAISE EXCEPTION 'AD_REVIEW_LIMIT' USING ERRCODE='54000'; END IF;
 UPDATE advertising_review_private.reviews SET version=p_request_id,status=p_decision,reason=p_reason,
  decided_at=greatest(now_value,submitted_at),decided_by=p_actor_user_id WHERE id=p_review_id RETURNING * INTO r;
 INSERT INTO advertising_review_private.commands(request_id,actor_user_id,identity_id,kind,review_id,command_sha256,created_at)
  VALUES(p_request_id,p_actor_user_id,p_identity_id,'decide',p_review_id,command_hash,now_value);
 RETURN jsonb_build_object('outcome','applied','review',advertising_review_private.projection(r));
END;
$fn$;

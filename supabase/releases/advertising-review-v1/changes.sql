-- Manual content review only. A review has no public delivery, price, Energy,
-- destination-fetch or external safety-check authority.
CREATE SCHEMA advertising_review_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA advertising_review_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE advertising_review_private.reviews (
 id uuid PRIMARY KEY,
 version uuid NOT NULL,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 draft_revision uuid NOT NULL,
 draft_id uuid NOT NULL,
 content_revision uuid NOT NULL,
 photo_id uuid NOT NULL,
 snapshot_sha256 text NOT NULL CHECK(snapshot_sha256 ~ '^[0-9a-f]{64}$'),
 status text NOT NULL CHECK(status IN ('pending','needs_changes','approved')),
 submitted_at bigint NOT NULL CHECK(submitted_at BETWEEN 0 AND 8640000000000000),
 decided_at bigint CHECK(decided_at BETWEEN submitted_at AND 8640000000000000),
 reason text CHECK(advertising_drafts_private.utf16_length(reason) BETWEEN 10 AND 1000),
 decided_by uuid,
 UNIQUE(user_id,identity_id,draft_revision),
 CHECK((status='pending' AND decided_at IS NULL AND reason IS NULL AND decided_by IS NULL)
  OR (status IN ('needs_changes','approved') AND decided_at IS NOT NULL AND reason IS NOT NULL AND decided_by IS NOT NULL))
);
CREATE INDEX advertising_review_owner ON advertising_review_private.reviews(user_id,identity_id,submitted_at DESC,id DESC);
CREATE INDEX advertising_review_queue ON advertising_review_private.reviews(submitted_at,id) WHERE status='pending';
-- Operation hashes bind a request id to the verified actor and exact command.
-- No duplicate copy of the creative or its private media is retained here.
CREATE TABLE advertising_review_private.commands (
 request_id uuid PRIMARY KEY,
 actor_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 kind text NOT NULL CHECK(kind IN ('submit','decide')),
 review_id uuid NOT NULL REFERENCES advertising_review_private.reviews(id) ON DELETE CASCADE,
 command_sha256 text NOT NULL CHECK(command_sha256 ~ '^[0-9a-f]{64}$'),
 created_at bigint NOT NULL CHECK(created_at BETWEEN 0 AND 8640000000000000)
);
CREATE INDEX advertising_review_command_budget ON advertising_review_private.commands(actor_user_id,created_at);
ALTER TABLE advertising_review_private.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_review_private.commands ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE advertising_review_private.reviews,advertising_review_private.commands FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION advertising_review_private.require_admin(p_user uuid,p_identity uuid) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE active_id uuid;
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF NOT advertising_drafts_private.valid_id(p_user) OR NOT advertising_drafts_private.valid_id(p_identity) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 PERFORM profile_location_private.require_account(p_user);
 -- Shared locks retain account/profile/identity membership during a decision.
 -- Two administrators can review each other's ads without exclusive identity
 -- locks forming a cycle. Owner switches and revocations still wait or win first.
 SELECT active_identity_id INTO active_id FROM public.profiles WHERE id=p_user FOR SHARE;
 IF active_id IS DISTINCT FROM p_identity THEN RAISE EXCEPTION 'PROFILE_EDITOR_ACTOR_CHANGED' USING ERRCODE='42501'; END IF;
 PERFORM advertising_review_private.lock_subject(p_user,p_identity);
 PERFORM 1 FROM public.admin_users WHERE user_id=p_user AND is_active FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
END;
$fn$;
-- Same accepted owner semantics as draft editing, without requiring the owner
-- to keep this profile selected while an administrator reviews the submission.
CREATE FUNCTION advertising_review_private.owner_available(p_user uuid,p_identity uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT EXISTS(SELECT 1 FROM auth.users u JOIN account_lifecycle_private.account_states s ON s.account_user_id=u.id
  JOIN public.identities i ON i.id=p_identity
  WHERE u.id=p_user AND u.deleted_at IS NULL AND (u.banned_until IS NULL OR u.banned_until<=statement_timestamp())
   AND (u.created_at IS NULL OR isfinite(u.created_at)) AND s.state='active' AND s.revision>0 AND i.status='active'
   AND ((i.type='private' AND i.user_id=p_user AND i.business_account_id IS NULL)
    OR (i.type='business' AND EXISTS(SELECT 1 FROM public.business_accounts b JOIN public.business_members m ON m.business_account_id=b.id
     WHERE b.id=i.business_account_id AND b.owner_user_id=p_user AND b.status='active' AND m.user_id=p_user AND m.status='active'))));
$fn$;
CREATE FUNCTION advertising_review_private.lock_subject(p_user uuid,p_identity uuid) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE i public.identities%ROWTYPE;
BEGIN
 PERFORM profile_location_private.require_account(p_user);
 SELECT * INTO i FROM public.identities WHERE id=p_identity FOR SHARE;
 IF i.type='business' THEN
  PERFORM 1 FROM public.business_accounts WHERE id=i.business_account_id FOR SHARE;
  PERFORM 1 FROM public.business_members WHERE business_account_id=i.business_account_id AND user_id=p_user FOR SHARE;
 END IF;
 IF NOT advertising_review_private.owner_available(p_user,p_identity) THEN
  RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
END;
$fn$;
CREATE FUNCTION advertising_review_private.snapshot(p_draft advertising_drafts_private.drafts) RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT encode(sha256(convert_to(jsonb_build_object('revision',p_draft.revision,'draftId',p_draft.draft_id,
  'contentRevision',p_draft.content_revision,'fields',p_draft.fields,'location',p_draft.location,
  'photo',(SELECT advertising_drafts_private.photo_json(a) FROM advertising_drafts_private.assets a
   WHERE a.id=p_draft.photo_id AND a.user_id=p_draft.user_id AND a.identity_id=p_draft.identity_id
    AND a.draft_id=p_draft.draft_id AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL))::text,'UTF8')),'hex');
$fn$;
CREATE FUNCTION advertising_review_private.is_current(r advertising_review_private.reviews) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d JOIN advertising_drafts_private.assets a ON a.id=d.photo_id
  WHERE d.user_id=r.user_id AND d.identity_id=r.identity_id AND d.revision=r.draft_revision AND d.draft_id=r.draft_id
   AND d.content_revision=r.content_revision AND d.photo_id=r.photo_id AND a.status='ready'
   AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL AND advertising_review_private.snapshot(d)=r.snapshot_sha256);
$fn$;
CREATE FUNCTION advertising_review_private.projection(r advertising_review_private.reviews) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN r.id IS NULL THEN NULL ELSE jsonb_build_object('id',r.id,'version',r.version,
  'draftRevision',r.draft_revision,'draftId',r.draft_id,'contentRevision',r.content_revision,
  'status',CASE WHEN advertising_review_private.is_current(r) THEN r.status ELSE 'stale' END,
  'submittedAt',r.submitted_at,'decidedAt',r.decided_at,'reason',r.reason,'linkCheck','not_configured','publishable',false) END;
$fn$;
CREATE FUNCTION advertising_review_private.valid_complete(d advertising_drafts_private.drafts) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v jsonb; f jsonb; format_value text; host text; raw_url text;
BEGIN
 IF d.draft_id IS NULL OR d.photo_id IS NULL OR NOT advertising_drafts_private.valid_fields(d.fields) THEN RETURN false; END IF;
 v:=d.fields::jsonb; f:=v->'fields'; format_value:=coalesce(v->'presentation'->>'format','card');
 IF btrim(f->>'advertiserName')='' OR btrim(f->>'headline')='' OR (format_value='card' AND btrim(f->>'description')='')
  OR f->>'countryCode'='' OR f->>'surface'='' OR (f->>'scope'='local' AND (f->>'centerId'='' OR d.location IS NULL)) THEN RETURN false; END IF;
 -- Additional conservative syntax check. The HTTP boundary validates the URL
 -- with the shared browser/server normalizer. Neither check fetches a website.
 raw_url:=btrim(f->>'destinationUrl');
 IF raw_url !~* '^https://' OR raw_url ~ '[[:space:][:cntrl:]\\]' THEN RETURN false; END IF;
 host:=lower(regexp_replace(regexp_replace(substring(raw_url FROM 9),'[/?#].*$',''),':443$',''));
 IF host='' OR char_length(host)>253 OR host !~ '^[^./:@?#[:space:][:cntrl:]]+(\.[^./:@?#[:space:][:cntrl:]]+)+$' OR host ~ '\.[0-9]+$'
  OR host ~ '(^|\.)(localhost|local|internal|lan|home|test|invalid|onion|arpa)$'
  OR host ~ '(^|\.)-|-(\.|$)|\.\.' OR host ~ '[@:]' THEN RETURN false; END IF;
 RETURN EXISTS(SELECT 1 FROM advertising_drafts_private.assets a WHERE a.id=d.photo_id AND a.user_id=d.user_id
  AND a.identity_id=d.identity_id AND a.draft_id=d.draft_id AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL);
END;
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA advertising_review_private FROM PUBLIC,anon,authenticated,service_role;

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

CREATE FUNCTION public.get_advertising_review_queue_v1(p_actor_user_id uuid,p_identity_id uuid,p_after_submitted_at bigint,p_after_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE items jsonb:='[]'::jsonb; cursor_value jsonb; row_value record; n integer:=0;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 IF (p_after_submitted_at IS NULL)<>(p_after_id IS NULL) OR (p_after_id IS NOT NULL AND
  (NOT advertising_drafts_private.valid_id(p_after_id) OR p_after_submitted_at NOT BETWEEN 0 AND 8640000000000000)) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 FOR row_value IN SELECT r,d.fields FROM advertising_review_private.reviews r
  JOIN advertising_drafts_private.drafts d ON d.user_id=r.user_id AND d.identity_id=r.identity_id AND d.revision=r.draft_revision
  WHERE r.status='pending' AND (p_after_id IS NULL OR (r.submitted_at,r.id)>(p_after_submitted_at,p_after_id))
   AND advertising_review_private.owner_available(r.user_id,r.identity_id) AND advertising_review_private.is_current(r)
  ORDER BY r.submitted_at,r.id LIMIT 21 LOOP
  n:=n+1; IF n>20 THEN EXIT; END IF;
  items:=items||jsonb_build_array(jsonb_build_object('review',advertising_review_private.projection(row_value.r),
   'identityId',(row_value.r).identity_id,'advertiserName',row_value.fields::jsonb->'fields'->>'advertiserName',
   'countryCode',row_value.fields::jsonb->'fields'->>'countryCode','surface',row_value.fields::jsonb->'fields'->>'surface',
   'scope',row_value.fields::jsonb->'fields'->>'scope'));
  cursor_value:=jsonb_build_object('submittedAt',(row_value.r).submitted_at,'id',(row_value.r).id);
 END LOOP;
 RETURN jsonb_build_object('items',items,'nextCursor',CASE WHEN n>20 THEN cursor_value ELSE NULL END);
END;
$fn$;
CREATE FUNCTION advertising_review_private.lock_review(p_id uuid) RETURNS advertising_review_private.reviews
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE;
BEGIN
 IF NOT advertising_drafts_private.valid_id(p_id) THEN RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO r FROM advertising_review_private.reviews WHERE id=p_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 PERFORM advertising_review_private.lock_subject(r.user_id,r.identity_id);
 -- All mutations take the draft lock before the review lock. A concurrent
 -- owner save cannot replace any bytes while an administrator decides.
 PERFORM 1 FROM advertising_drafts_private.drafts WHERE user_id=r.user_id AND identity_id=r.identity_id FOR SHARE;
 SELECT * INTO r FROM advertising_review_private.reviews WHERE id=p_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN r;
END;
$fn$;
CREATE FUNCTION public.get_advertising_review_detail_v1(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; d advertising_drafts_private.drafts%ROWTYPE;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 r:=advertising_review_private.lock_review(p_review_id);
 IF advertising_review_private.is_current(r) THEN
  SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=r.user_id AND identity_id=r.identity_id;
 END IF;
 RETURN jsonb_build_object('review',advertising_review_private.projection(r),'record',advertising_drafts_private.record_json(d),'identityId',r.identity_id);
END;
$fn$;
CREATE FUNCTION public.get_advertising_review_photo_v1(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid,p_expected_version uuid,p_photo_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; a advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) OR NOT advertising_drafts_private.valid_id(p_photo_id) THEN
  RAISE EXCEPTION 'AD_REVIEW_INVALID' USING ERRCODE='22023'; END IF;
 r:=advertising_review_private.lock_review(p_review_id);
 IF r.version<>p_expected_version OR r.photo_id<>p_photo_id OR NOT advertising_review_private.is_current(r) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=r.photo_id AND user_id=r.user_id AND identity_id=r.identity_id
  AND draft_id=r.draft_id AND status='ready' AND cleanup_claim_id IS NULL AND deleted_at IS NULL FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_REVIEW_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('reviewId',r.id,'version',r.version,'identityId',r.identity_id,'photo',advertising_drafts_private.photo_json(a),'objectPath',a.object_path);
END;
$fn$;
REVOKE ALL ON FUNCTION advertising_review_private.lock_review(uuid) FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON FUNCTION public.get_advertising_review_queue_v1(uuid,uuid,bigint,uuid),public.get_advertising_review_detail_v1(uuid,uuid,uuid),
 public.get_advertising_review_photo_v1(uuid,uuid,uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_advertising_review_queue_v1(uuid,uuid,bigint,uuid),public.get_advertising_review_detail_v1(uuid,uuid,uuid),
 public.get_advertising_review_photo_v1(uuid,uuid,uuid,uuid,uuid) TO service_role;

CREATE FUNCTION public.decide_advertising_review_v1(p_actor_user_id uuid,p_identity_id uuid,p_review_id uuid,
 p_expected_version uuid,p_decision text,p_reason text,p_request_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; c advertising_review_private.commands%ROWTYPE;
 command_hash text; now_value bigint;
BEGIN
 PERFORM advertising_review_private.require_admin(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_review_id) OR NOT advertising_drafts_private.valid_id(p_expected_version)
  OR NOT advertising_drafts_private.valid_id(p_request_id) OR p_expected_version=p_request_id OR p_decision IS NULL
  OR p_decision NOT IN ('approved','needs_changes') OR p_reason IS NULL OR p_reason<>btrim(p_reason,E' \t\r\n\f\v'||U&'\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF')
  OR advertising_drafts_private.utf16_length(p_reason) NOT BETWEEN 10 AND 1000
  OR regexp_replace(p_reason,E'[\t\r\n]','','g') ~ '[[:cntrl:]]' THEN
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
REVOKE ALL ON FUNCTION public.decide_advertising_review_v1(uuid,uuid,uuid,uuid,text,text,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.decide_advertising_review_v1(uuid,uuid,uuid,uuid,text,text,uuid) TO service_role;
COMMENT ON FUNCTION public.decide_advertising_review_v1(uuid,uuid,uuid,uuid,text,text,uuid) IS
 'Active administrator manual content decision for the exact saved private draft. Never public, paid or an external destination safety verdict.';

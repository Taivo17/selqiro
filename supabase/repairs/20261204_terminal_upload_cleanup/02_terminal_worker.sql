-- Same current actor and historical identity locks as account SOURCE cleanup.
-- Protected terminal lineage cannot reopen; take root before attached origin,
-- publication tombstone before queue. The private owner sees all public rows.
CREATE FUNCTION listing_publication_private.lock_account_terminal_actor_v1(p_user uuid,p_identity uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' AS $f$
BEGIN
 PERFORM listing_publication_private.require_upload_service();
 -- Reuse the accepted single-account case of the lifecycle fence. Auth and
 -- account state are locked before profile/identity, including at result time.
 -- No additional privilege on jobs_private is given to the queue writer.
 PERFORM jobs_private.require_available_accounts_v1(p_user,p_user);
 PERFORM listing_publication_private.lock_account_upload_actor_v1(p_user,p_identity);
END $f$;

CREATE FUNCTION listing_publication_private.lock_account_terminal_cleanup_context_v1(p_user uuid,p_object uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' AS $f$
DECLARE origin_id uuid; target_identity uuid; root_id uuid;
BEGIN
 SELECT a.id,a.identity_id INTO origin_id,target_identity FROM listing_publication_private.objects o
 JOIN listing_publication_private.attempts a ON a.id=o.attempt_id
 WHERE o.id=p_object AND a.actor_user_id=p_user AND a.state='deleted' AND o.kind IN('source','web');
 IF NOT FOUND OR listing_publication_private.lock_account_upload_identity_v1(p_user,target_identity) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'publication_account_terminal_unavailable' USING ERRCODE='42501'; END IF;
 root_id:=listing_publication_private.managed_image_root_v1(origin_id);
 IF root_id IS NULL THEN RAISE EXCEPTION 'publication_account_terminal_unavailable' USING ERRCODE='42501'; END IF;
 PERFORM 1 FROM listing_publication_private.attempts a
  WHERE a.id=root_id AND a.identity_id=target_identity AND a.state='deleted' FOR SHARE;
 IF NOT FOUND THEN RAISE EXCEPTION 'publication_account_terminal_unavailable' USING ERRCODE='42501'; END IF;
 IF root_id<>origin_id THEN
  PERFORM 1 FROM listing_publication_private.attempts a
   WHERE a.id=origin_id AND a.actor_user_id=p_user AND a.identity_id=target_identity AND a.state='deleted' FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'publication_account_terminal_unavailable' USING ERRCODE='42501'; END IF;
 END IF;
 PERFORM 1 FROM listing_publication_private.publications p
  WHERE p.attempt_id=root_id AND p.state='deleting' AND p.deleted_at IS NOT NULL FOR SHARE;
 IF NOT FOUND OR listing_publication_private.terminal_upload_lineage_v1(p_object) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'publication_account_terminal_unavailable' USING ERRCODE='42501'; END IF;
END $f$;

CREATE FUNCTION listing_publication_private.account_terminal_cleanup_eligible_v1(p_object uuid,p_user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $f$
 SELECT coalesce((SELECT a.actor_user_id=p_user
  AND listing_publication_private.terminal_upload_lineage_v1(o.id)
  AND m.problem IS NULL AND m.part_sign_epoch+600<=extract(epoch FROM statement_timestamp())
  AND NOT EXISTS(SELECT 1 FROM listing_publication_private.hosted_storage_objects z
   WHERE z.bucket_id=o.bucket_id AND z.name=o.object_path
    AND (z.id<>m.storage_object_id OR z.version IS DISTINCT FROM m.storage_version))
  AND NOT EXISTS(SELECT 1 FROM listing_publication_private.hosted_s3_multipart_uploads u
   WHERE u.id=m.upload_id OR (u.bucket_id=o.bucket_id AND u.key=o.object_path))
  AND NOT EXISTS(SELECT 1 FROM listing_publication_private.hosted_s3_multipart_uploads_parts part
   WHERE part.upload_id=m.upload_id OR (part.bucket_id=o.bucket_id AND part.key=o.object_path))
  AND NOT EXISTS(SELECT 1 FROM listing_publication_private.terminal_web_cleanup_receipts_v1 r WHERE r.object_id=o.id)
  AND EXISTS(SELECT 1 FROM public.identities i WHERE i.id=a.identity_id AND i.status='active'
   AND ((i.type='private' AND i.user_id=p_user) OR (i.type='business' AND EXISTS(
    SELECT 1 FROM public.business_members bm WHERE bm.business_account_id=i.business_account_id
     AND bm.user_id=p_user AND bm.status='active'))))
 FROM listing_publication_private.objects o JOIN listing_publication_private.attempts a ON a.id=o.attempt_id
 JOIN listing_publication_private.multipart_sessions m ON m.object_id=o.id WHERE o.id=p_object),false);
$f$;

CREATE FUNCTION public.claim_listing_account_terminal_cleanup_v1(p_expected_user_id uuid,p_expected_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' AS $f$
DECLARE candidate record; c listing_publication_private.cleanup%ROWTYPE; t timestamptz;
BEGIN
 PERFORM listing_publication_private.lock_account_terminal_actor_v1(p_expected_user_id,p_expected_identity_id);
 IF current_setting('transaction_isolation')<>'read committed' THEN
  RAISE EXCEPTION 'publication_read_committed_required' USING ERRCODE='25001'; END IF;
 t:=clock_timestamp();
 FOR candidate IN
  SELECT o.id FROM listing_publication_private.objects o
  JOIN listing_publication_private.attempts a ON a.id=o.attempt_id
  JOIN listing_publication_private.cleanup q ON q.object_id=o.id
  WHERE a.actor_user_id=p_expected_user_id AND a.state='deleted'
   AND ((o.kind='source' AND q.reason='published_source') OR (o.kind='web' AND q.reason='terminal_delete'))
   AND listing_publication_private.object_cleanup_state(o.id)='pending'
   AND listing_publication_private.account_terminal_cleanup_eligible_v1(o.id,p_expected_user_id)
   AND ((q.state IN('pending','retry_wait') AND q.try_count<8 AND (q.not_before IS NULL OR q.not_before<=t))
    OR (q.state='in_flight' AND q.lease_until<=t))
  ORDER BY q.enqueued_at,q.object_id LIMIT 20
 LOOP
  BEGIN
   PERFORM listing_publication_private.lock_account_terminal_cleanup_context_v1(p_expected_user_id,candidate.id);
  EXCEPTION WHEN SQLSTATE '42501' THEN CONTINUE;
  END;
  t:=clock_timestamp();
  SELECT q.* INTO c FROM listing_publication_private.cleanup q WHERE q.object_id=candidate.id
   AND listing_publication_private.account_terminal_cleanup_eligible_v1(q.object_id,p_expected_user_id)
   AND listing_publication_private.object_cleanup_state(q.object_id)='pending'
   AND ((q.state IN('pending','retry_wait') AND q.try_count<8 AND (q.not_before IS NULL OR q.not_before<=t))
    OR (q.state='in_flight' AND q.lease_until<=t)) FOR UPDATE OF q SKIP LOCKED;
  IF NOT FOUND THEN CONTINUE; END IF;
  IF c.try_count>=8 THEN
   UPDATE listing_publication_private.cleanup SET state='needs_attention',last_error='lease_lost' WHERE object_id=c.object_id;
   CONTINUE;
  END IF;
  UPDATE listing_publication_private.cleanup SET state='in_flight',work_key=gen_random_uuid(),lease_until=t+interval '60 seconds',
   try_count=try_count+1,not_before=NULL,last_error=NULL WHERE object_id=c.object_id RETURNING * INTO c;
  RETURN jsonb_build_object('schema_version',1,'object_id',c.object_id,'work_key',c.work_key,'bucket_id',c.bucket_id,
   'object_path',c.object_path,'try_count',c.try_count,'lease_until_epoch',floor(extract(epoch FROM c.lease_until))::bigint);
 END LOOP;
 RETURN NULL;
END $f$;

CREATE FUNCTION public.record_listing_account_terminal_cleanup_v1(
 p_expected_user_id uuid,p_expected_identity_id uuid,p_object_id uuid,p_work_key uuid,p_result text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s' AS $f$
DECLARE saved jsonb; bound record;
BEGIN
 PERFORM listing_publication_private.lock_account_terminal_actor_v1(p_expected_user_id,p_expected_identity_id);
 PERFORM listing_publication_private.lock_account_terminal_cleanup_context_v1(p_expected_user_id,p_object_id);
 SELECT o.kind,q.state,q.deleted_at,m.problem,m.id AS session_id,m.storage_object_id,m.storage_version,
  a.actor_user_id,a.identity_id,a.id AS origin_id,listing_publication_private.managed_image_root_v1(a.id) AS root_id
 INTO bound FROM listing_publication_private.objects o
 JOIN listing_publication_private.attempts a ON a.id=o.attempt_id
 JOIN listing_publication_private.cleanup q ON q.object_id=o.id
 JOIN listing_publication_private.multipart_sessions m ON m.object_id=o.id
 WHERE o.id=p_object_id AND a.actor_user_id=p_expected_user_id AND q.work_key=p_work_key
  AND listing_publication_private.terminal_upload_lineage_v1(o.id) FOR UPDATE OF q;
 IF NOT FOUND THEN RAISE EXCEPTION 'publication_account_terminal_binding' USING ERRCODE='42501'; END IF;
 -- An old generic 'deleted' WEB row cannot be converted into a new proof.
 -- Replays are accepted only after this scoped recorder already wrote its receipt.
 IF bound.kind='web' AND bound.state='deleted' AND NOT EXISTS(
  SELECT 1 FROM listing_publication_private.terminal_web_cleanup_receipts_v1 r
  WHERE r.object_id=p_object_id AND r.session_id=bound.session_id AND r.work_key=p_work_key) THEN
  RAISE EXCEPTION 'publication_terminal_receipt_missing' USING ERRCODE='55000'; END IF;
 IF p_result='deleted' AND bound.state<>'deleted' AND (bound.problem IS NOT NULL
  OR listing_publication_private.terminal_upload_absent_v1(p_object_id) IS DISTINCT FROM true) THEN
  RAISE EXCEPTION 'publication_terminal_cleanup_not_observed' USING ERRCODE='55000'; END IF;
 -- Exact existing queue contract owns lease expiry, result validation and backoff.
 saved:=public.record_listing_cleanup_v1(p_object_id,p_work_key,p_result);
 IF p_result='deleted' AND bound.kind='web' AND bound.state<>'deleted' THEN
  INSERT INTO listing_publication_private.terminal_web_cleanup_receipts_v1(
   object_id,session_id,work_key,actor_user_id,identity_id,origin_attempt_id,root_attempt_id,storage_object_id,storage_version,deleted_at)
  SELECT p_object_id,bound.session_id,p_work_key,bound.actor_user_id,bound.identity_id,bound.origin_id,bound.root_id,
   bound.storage_object_id,bound.storage_version,q.deleted_at FROM listing_publication_private.cleanup q WHERE q.object_id=p_object_id;
 END IF;
 IF p_result='deleted' AND (CASE bound.kind
  WHEN 'source' THEN listing_publication_private.hosted_completed_source_deleted_v1(p_object_id)
  WHEN 'web' THEN listing_publication_private.hosted_terminal_web_deleted_v1(p_object_id)
  ELSE false END) IS DISTINCT FROM true THEN
  RAISE EXCEPTION 'publication_terminal_cleanup_not_observed' USING ERRCODE='55000'; END IF;
 RETURN saved;
END $f$;

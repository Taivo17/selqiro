-- Scope candidate enumeration before expensive proof helpers. The complete
-- eligibility predicates, ordering and 20-result limit remain authoritative.
-- A claim-local planner bound limits join-order search only within these RPCs;
-- no helper body, access rule, lock, lease, retry policy or timeout is changed.
-- CREATE OR REPLACE retains the accepted queue-writer owner and existing ACL.

CREATE OR REPLACE FUNCTION public.claim_listing_account_source_cleanup_v1(p_expected_user_id uuid,p_expected_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s'
SET join_collapse_limit=1 AS $f$
DECLARE candidate record; c listing_publication_private.cleanup%ROWTYPE; t timestamptz;
BEGIN
 PERFORM listing_publication_private.lock_account_upload_actor_v1(p_expected_user_id,p_expected_identity_id);
 t:=clock_timestamp();
 -- This worker selects only the verified account's own original SOURCE work.
 -- The caller cannot choose a different publisher, historical identity or WEB.
 FOR candidate IN
  WITH account_candidates AS MATERIALIZED (
   SELECT o.id,q.enqueued_at,q.object_id
   FROM listing_publication_private.objects o
   JOIN listing_publication_private.attempts a ON a.id=o.attempt_id
   JOIN listing_publication_private.cleanup q ON q.object_id=o.id
   WHERE a.actor_user_id=p_expected_user_id AND a.state='published'
    AND o.kind='source' AND q.reason='published_source'
    AND ((q.state IN('pending','retry_wait') AND (q.not_before IS NULL OR q.not_before<=t))
     OR (q.state='in_flight' AND q.lease_until<=t))
  )
  SELECT scoped.id FROM account_candidates scoped
  WHERE listing_publication_private.object_cleanup_state(scoped.id)='pending'
   AND listing_publication_private.account_source_cleanup_eligible_v1(scoped.id,p_expected_user_id)
  ORDER BY scoped.enqueued_at,scoped.object_id LIMIT 20
 LOOP
  BEGIN
   PERFORM listing_publication_private.lock_account_source_cleanup_context_v1(p_expected_user_id,candidate.id);
  EXCEPTION WHEN SQLSTATE '42501' THEN CONTINUE;
  END;
  t:=clock_timestamp();
  SELECT q.* INTO c FROM listing_publication_private.cleanup q WHERE q.object_id=candidate.id
   AND listing_publication_private.account_source_cleanup_eligible_v1(q.object_id,p_expected_user_id)
   AND listing_publication_private.object_cleanup_state(q.object_id)='pending'
   AND ((q.state IN('pending','retry_wait') AND (q.not_before IS NULL OR q.not_before<=t))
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

CREATE OR REPLACE FUNCTION public.claim_listing_account_terminal_cleanup_v1(p_expected_user_id uuid,p_expected_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET lock_timeout='2s'
SET join_collapse_limit=1 AS $f$
DECLARE candidate record; c listing_publication_private.cleanup%ROWTYPE; t timestamptz;
BEGIN
 PERFORM listing_publication_private.lock_account_terminal_actor_v1(p_expected_user_id,p_expected_identity_id);
 IF current_setting('transaction_isolation')<>'read committed' THEN
  RAISE EXCEPTION 'publication_read_committed_required' USING ERRCODE='25001'; END IF;
 t:=clock_timestamp();
 FOR candidate IN
  WITH account_candidates AS MATERIALIZED (
   SELECT o.id,q.enqueued_at,q.object_id
   FROM listing_publication_private.objects o
   JOIN listing_publication_private.attempts a ON a.id=o.attempt_id
   JOIN listing_publication_private.cleanup q ON q.object_id=o.id
   WHERE a.actor_user_id=p_expected_user_id AND a.state='deleted'
    AND ((o.kind='source' AND q.reason='published_source') OR (o.kind='web' AND q.reason='terminal_delete'))
    AND ((q.state IN('pending','retry_wait') AND q.try_count<8 AND (q.not_before IS NULL OR q.not_before<=t))
     OR (q.state='in_flight' AND q.lease_until<=t))
  )
  SELECT scoped.id FROM account_candidates scoped
  WHERE listing_publication_private.object_cleanup_state(scoped.id)='pending'
   AND listing_publication_private.account_terminal_cleanup_eligible_v1(scoped.id,p_expected_user_id)
  ORDER BY scoped.enqueued_at,scoped.object_id LIMIT 20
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

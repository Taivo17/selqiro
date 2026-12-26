-- This projection is not a permission. Even a recorded clean result still
-- needs its own separately authorized confirmation. No URL or ID leaves SQL.
CREATE FUNCTION public.observation_redirect_status(
 actor uuid,ident uuid,review uuid,expected uuid,revision uuid,source_id uuid,hop uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE
 n bigint:=floor(extract(epoch FROM statement_timestamp())*1000)::bigint;
 r advertising_review_private.reviews%ROWTYPE;
 prior advertising_link_safety_private.jobs%ROWTYPE;
 latest advertising_link_safety_private.jobs%ROWTYPE;
 h advertising_observation_private.destination_hold%ROWTYPE;
 w advertising_observation_private.lookup_window%ROWTYPE;
 a advertising_observation_private.fixture_recheck%ROWTYPE;
 origin_hash text; target_hash text;
 payload jsonb; url_text text; cause text; action text; gate text;
 source_until bigint; target_until bigint; observation_until bigint; provider_until bigint;
 daily_until bigint; running_until bigint; waiting_until bigint; redirect_live boolean; source_ok boolean;
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF current_setting('transaction_isolation')<>'read committed' OR current_setting('transaction_read_only')<>'on'
    OR coalesce(current_setting('fixture.lookup_enabled',true),'on')<>'on'
    OR EXISTS (SELECT 1 FROM unnest(ARRAY[actor,ident,review,expected,revision,source_id,hop]) id
               WHERE advertising_drafts_private.valid_id(id) IS NOT TRUE)
 THEN RETURN NULL; END IF;
 -- authorize() takes mutation locks. Here the same availability and active
 -- identity conditions must hold within this single read-only snapshot.
 IF NOT EXISTS (
   SELECT 1 FROM public.admin_users u JOIN public.profiles p ON p.id=u.user_id
   WHERE u.user_id=actor AND u.is_active AND p.active_identity_id=ident
 ) OR advertising_review_private.owner_available(actor,ident) IS NOT TRUE THEN RETURN NULL; END IF;
 SELECT * INTO r FROM advertising_review_private.reviews
 WHERE id=review AND version=expected AND draft_revision=revision AND status='approved';
 IF NOT FOUND OR advertising_review_private.owner_available(r.user_id,r.identity_id) IS NOT TRUE
    OR advertising_review_private.is_current(r) IS NOT TRUE
 THEN RETURN NULL; END IF;
 origin_hash:=advertising_link_safety_private.destination(r);
 target_hash:=advertising_observation_private.recovery_target(origin_hash);
 IF target_hash IS NULL THEN RETURN NULL; END IF;
 SELECT * INTO h FROM advertising_observation_private.destination_hold WHERE destination_sha256=target_hash;
 IF NOT FOUND OR h.witness IS NULL OR h.response_status IS DISTINCT FROM 302 OR h.observed_at>n
 THEN RETURN NULL; END IF;
 SELECT * INTO prior FROM advertising_link_safety_private.jobs
 WHERE id=source_id AND review_id=review AND draft_revision=revision AND snapshot_sha256=r.snapshot_sha256
   AND destination_sha256=origin_hash AND policy_version='web-risk-lookup-v1'
   AND source='lookup' AND state='completed' AND cached_threat IS NULL AND finished_at<=h.observed_at
   AND result->>'verdict'='no_known_threats' AND advertising_link_safety_private.result_ok(result)
   AND (result->>'checkedAt')::bigint<=h.observed_at AND (result->>'expiresAt')::bigint>h.observed_at;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT fields::jsonb->'fields'->>'destinationUrl' INTO url_text FROM advertising_drafts_private.drafts d
 WHERE user_id=r.user_id AND identity_id=r.identity_id AND d.revision=r.draft_revision;
 payload:=jsonb_build_object('policy','ad-destination-v1','redirects','[]'::jsonb,
   'saved',jsonb_build_object('reviewId',review,'reviewVersion',expected,'draftRevision',r.draft_revision,
     'destinationUrl',url_text),'checkedDestinationUrl',url_text,
   'lookup',jsonb_build_object('reviewId',review,'reviewVersion',expected,'draftRevision',r.draft_revision,
     'configured',true,'check',advertising_link_safety_private.job_projection(prior),
     'scope','submitted_url_only','publishable',false));
 IF h.witness IS DISTINCT FROM advertising_observation_private.route_seal(
   advertising_observation_private.binding(actor,ident,payload),hop,h.observed_at,h.response_status,h.destination_sha256)
 THEN RETURN NULL; END IF;

 SELECT * INTO latest FROM advertising_link_safety_private.jobs
 WHERE review_id=review AND draft_revision=r.draft_revision AND snapshot_sha256=r.snapshot_sha256
   AND destination_sha256=origin_hash AND policy_version='web-risk-lookup-v1'
 ORDER BY created_at DESC,id DESC LIMIT 1;
 IF NOT FOUND OR latest.created_at>n OR EXISTS (
   SELECT 1 FROM advertising_link_safety_private.jobs j WHERE j.review_id=review
   AND j.draft_revision=r.draft_revision AND j.snapshot_sha256=r.snapshot_sha256
   AND j.destination_sha256=origin_hash AND j.created_at=latest.created_at AND j.id<>latest.id
 ) THEN RETURN NULL; END IF;
 SELECT blocked_until INTO provider_until FROM advertising_link_safety_private.provider_state WHERE singleton;
 IF NOT FOUND THEN RETURN NULL; END IF;
 SELECT * INTO w FROM advertising_observation_private.lookup_window WHERE destination_sha256=h.destination_sha256;
 SELECT * INTO a FROM advertising_observation_private.fixture_recheck
 WHERE destination_sha256=h.destination_sha256 AND advertising_observation_private.recheck_key(check_id)=h.recovery;
 SELECT max(greatest((j.cached_threat->>'expiresAt')::bigint,
   CASE WHEN j.result->>'verdict'='threat_detected' THEN (j.result->>'expiresAt')::bigint END))
 INTO target_until FROM advertising_link_safety_private.jobs j WHERE j.destination_sha256=h.destination_sha256;
 SELECT max(greatest((j.cached_threat->>'expiresAt')::bigint,
   CASE WHEN j.result->>'verdict'='threat_detected' OR (j.review_id=review AND j.draft_revision=r.draft_revision
     AND j.snapshot_sha256=r.snapshot_sha256 AND j.state='completed') THEN (j.result->>'expiresAt')::bigint END))
 INTO source_until FROM advertising_link_safety_private.jobs j WHERE j.destination_sha256=origin_hash;

 redirect_live:=h.observed_at>n-__TRACE_MS__;
 source_ok:=latest.source='lookup' AND latest.state='completed' AND latest.cached_threat IS NULL
   AND latest.finished_at<=n AND latest.result->>'verdict'='no_known_threats'
   AND advertising_link_safety_private.result_ok(latest.result)
   AND (latest.result->>'checkedAt')::bigint<=n AND (latest.result->>'expiresAt')::bigint>n;
 cause:=CASE
   WHEN target_until>n OR a.state='threat' THEN 'threat'
   WHEN a.state IN ('failed','interrupted') THEN a.state
   WHEN a.state IN ('running','reserved') AND w.retry_at>n THEN 'checking'
   WHEN a.state IN ('running','reserved') THEN 'interrupted'
   WHEN EXISTS (SELECT 1 FROM advertising_observation_private.fixture_renewal f
      JOIN advertising_observation_private.reservations z USING (reservation_id)
      WHERE z.check_id=source_id AND h.recovery=sha256(convert_to('renewed-v1','UTF8')||uuid_send(f.reservation_id)))
     THEN 'renewed'
   ELSE 'unverified' END;
 action:='review';
 SELECT max(j.created_at+60000) INTO running_until FROM advertising_link_safety_private.jobs j
 WHERE j.destination_sha256 IN (origin_hash,target_hash) AND j.state='running';
 IF running_until IS NOT NULL THEN
   cause:=CASE WHEN running_until>n THEN 'checking' ELSE 'interrupted' END;
 ELSIF EXISTS (SELECT 1 FROM advertising_observation_private.destination_hold WHERE destination_sha256=origin_hash)
    OR EXISTS (SELECT 1 FROM advertising_link_safety_private.jobs j WHERE j.destination_sha256=origin_hash
      AND ((j.cached_threat->>'expiresAt')::bigint>n
        OR (j.result->>'verdict'='threat_detected' AND (j.result->>'expiresAt')::bigint>n))) THEN
   cause:='source_blocked';
 ELSIF EXISTS (SELECT 1 FROM advertising_link_safety_private.jobs j
     WHERE j.destination_sha256=h.destination_sha256 AND sha256(uuid_send(j.id))=h.recovery) THEN
   cause:='direct';
 ELSIF redirect_live AND latest.id=source_id AND source_ok THEN
   IF a.state='clear' AND a.expires_at>n AND a.finished_at<=n AND a.actor_user_id IS NULL
      AND h.ticket IS NULL AND h.written_in IS NOT NULL AND w.pending IS NULL AND w.clear_key IS NULL
      AND coalesce(target_until,0)<=n THEN
     cause:='clear_recorded';
     action:='confirm';
   ELSIF a.state='clear' AND a.expires_at>n THEN
     cause:='unverified';
   ELSIF cause<>'checking' THEN
     action:='recheck';
   END IF;
 ELSIF NOT redirect_live AND source_ok AND latest.id<>source_id AND latest.created_at>h.observed_at THEN
   cause:='expired';
   observation_until:=advertising_observation_private.observation_wait(r.user_id,latest.id,statement_timestamp());
   IF observation_until IS NULL THEN RETURN NULL; END IF;
   IF observation_until<0 THEN cause:='spent'; ELSE action:='renew'; END IF;
 ELSE
   cause:='expired';
   action:='check_source';
 END IF;

 IF action IN ('recheck','check_source') THEN
   daily_until:=advertising_observation_private.daily_wait(actor,n,action='check_source');
   IF daily_until IS NULL THEN RETURN NULL; END IF;
 END IF;
 IF action='check_source' THEN
   SELECT greatest(source_until,max(retry_at)) INTO source_until FROM advertising_observation_private.lookup_window
     WHERE destination_sha256=origin_hash;
 ELSE source_until:=NULL; END IF;
 IF action='confirm' THEN
   -- Confirmation consumes no new lookup. Its normal one-minute dispatch
   -- limit and the daily budget cannot prevent reading a completed result.
   waiting_until:=provider_until;
 ELSE
   waiting_until:=greatest(h.recover_after,w.retry_at,target_until,daily_until,observation_until,source_until,running_until,
     CASE WHEN action IN ('recheck','check_source') OR cause='checking' THEN provider_until END);
 END IF;
 IF waiting_until>n AND (action<>'review' OR cause='checking') THEN
   gate:=CASE WHEN waiting_until=daily_until THEN 'daily'
     WHEN waiting_until=source_until THEN 'source'
     WHEN waiting_until=observation_until THEN 'observation'
     WHEN waiting_until=provider_until THEN 'provider' ELSE 'window' END;
   action:='wait';
 ELSE waiting_until:=NULL; END IF;
 RETURN jsonb_build_object('blocked',true,'reason',cause,'next',action,'gate',gate,'retryAt',waiting_until,
   'asOf',n,'canNavigate',false,'publishable',false);
END;
$fn$;
REVOKE ALL ON FUNCTION public.observation_redirect_status(uuid,uuid,uuid,uuid,uuid,uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.observation_redirect_status(uuid,uuid,uuid,uuid,uuid,uuid,uuid)
 TO service_role;

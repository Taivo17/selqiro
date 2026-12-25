-- Private advisory reads for the disposable gateway. All timestamps come
-- from one statement snapshot. No counter repair, reservation or lock.
CREATE FUNCTION advertising_observation_private.daily_wait(actor uuid,n bigint,source_check boolean)
RETURNS bigint LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE
 day_now date:=DATE '1970-01-01'+(n/86400000)::integer;
 day_end bigint:=(n/86400000+1)*86400000;
 d advertising_observation_private.account_day%ROWTYPE;
 b advertising_link_safety_private.lookup_budget%ROWTYPE;
BEGIN
 SELECT * INTO d FROM advertising_observation_private.account_day WHERE singleton;
 SELECT * INTO b FROM advertising_link_safety_private.lookup_budget WHERE singleton;
 IF d.utc_day IS NULL OR b.utc_day IS DISTINCT FROM d.utc_day OR d.utc_day>day_now
   OR b.reservations<>(SELECT coalesce(sum(used),0) FROM advertising_observation_private.account_usage)
 THEN RETURN NULL; END IF;
 IF d.utc_day=day_now AND (b.reservations>=500 OR EXISTS (
   SELECT 1 FROM advertising_observation_private.account_usage
   WHERE bucket=advertising_observation_private.usage_key(d.salt,'lookup-actor',actor::text) AND used>=20
 )) THEN RETURN day_end; END IF;
 IF source_check AND EXISTS (
   SELECT 1 FROM advertising_link_safety_private.jobs WHERE created_at>=day_end-86400000
   HAVING count(*)>=2000 OR count(*) FILTER (WHERE actor_user_id=actor)>=100
 ) THEN RETURN day_end; END IF;
 RETURN 0;
END;
$fn$;

-- Same rolling windows as observation.take. The real action always checks
-- again. A spent permit cannot be made reusable by this calculation.
CREATE FUNCTION advertising_observation_private.observation_wait(
 advertiser uuid,source_job uuid,at_time timestamptz)
RETURNS bigint LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path=pg_catalog AS $fn$
DECLARE guard advertising_observation_private.clock_state%ROWTYPE;
 owner_bucket bytea; host_bucket bytea; job_bucket bytea;
 host text; cutoff timestamptz:=at_time-interval '24 hours';
 minute_start timestamptz:=at_time-interval '60 seconds'; retry timestamptz;
BEGIN
 SELECT * INTO guard FROM advertising_observation_private.clock_state WHERE singleton;
 IF NOT FOUND OR guard.last_issued_at>at_time
    OR guard.event_count<>(SELECT count(*) FROM advertising_observation_private.usage_events)
    OR guard.last_issued_at IS DISTINCT FROM (SELECT max(issued_at) FROM advertising_observation_private.usage_events)
 THEN RETURN NULL; END IF;
 SELECT advertising_observation_private.quota_host(d.fields::jsonb->'fields'->>'destinationUrl')
 INTO host FROM advertising_link_safety_private.jobs j
 JOIN advertising_review_private.reviews r ON r.id=j.review_id
 JOIN advertising_drafts_private.drafts d ON d.user_id=r.user_id AND d.identity_id=r.identity_id
 WHERE j.id=source_job AND d.revision=j.draft_revision AND r.user_id=advertiser;
 IF host IS NULL THEN RETURN NULL; END IF;
 owner_bucket:=advertising_observation_private.usage_key(guard.salt,'owner',advertiser::text);
 host_bucket:=advertising_observation_private.usage_key(guard.salt,'host',host);
 job_bucket:=advertising_observation_private.usage_key(guard.salt,'check',source_job::text);
 IF EXISTS (SELECT 1 FROM advertising_observation_private.reservations WHERE check_id=source_job)
    OR EXISTS (SELECT 1 FROM advertising_observation_private.usage_events WHERE check_key=job_bucket)
 THEN RETURN -1; END IF;
 SELECT greatest(
   max(issued_at) FILTER(WHERE owner_key=owner_bucket)+interval '60 seconds',
   max(issued_at) FILTER(WHERE host_key=host_bucket)+interval '5 minutes',
   CASE WHEN count(*)>=200 THEN min(issued_at)+interval '24 hours' END,
   CASE WHEN count(*) FILTER(WHERE issued_at>minute_start)>=10
     THEN min(issued_at) FILTER(WHERE issued_at>minute_start)+interval '60 seconds' END,
   CASE WHEN count(*) FILTER(WHERE owner_key=owner_bucket)>=10
     THEN min(issued_at) FILTER(WHERE owner_key=owner_bucket)+interval '24 hours' END,
   CASE WHEN count(*) FILTER(WHERE host_key=host_bucket)>=20
     THEN min(issued_at) FILTER(WHERE host_key=host_bucket)+interval '24 hours' END
 ) INTO retry FROM advertising_observation_private.usage_events WHERE issued_at>cutoff;
 RETURN coalesce(ceil(extract(epoch FROM retry)*1000)::bigint,0);
END;
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.daily_wait(uuid,bigint,boolean),
 advertising_observation_private.observation_wait(uuid,uuid,timestamptz)
 FROM PUBLIC,anon,authenticated,service_role;

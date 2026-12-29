-- Disposable direct-source trial only. A receipt proves one committed
-- confirmation. It is never a grant and contains no raw selector or URL.
CREATE TABLE advertising_observation_private.direct_receipt (
 operation_key bytea PRIMARY KEY CHECK (octet_length(operation_key)=32),
 scope_key bytea NOT NULL CHECK (octet_length(scope_key)=32),
 confirmed_at bigint NOT NULL CHECK (confirmed_at>0)
);
ALTER TABLE advertising_observation_private.direct_receipt ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON advertising_observation_private.direct_receipt FROM PUBLIC,anon,authenticated,service_role;

-- Rebuild the same binding on every read. Do not lock rows or invoke a
-- mutation to find out what happened after a lost response.
CREATE FUNCTION advertising_observation_private.direct_scope(
 actor uuid,ident uuid,review uuid,expected uuid,job_id uuid,operation uuid)
RETURNS bytea LANGUAGE sql STABLE STRICT SECURITY INVOKER SET search_path=pg_catalog AS $fn$
 SELECT sha256(uuid_send($6)||uuid_send($1)||uuid_send($2)||uuid_send(r.id)||uuid_send(r.version)
   ||uuid_send(r.draft_revision)||uuid_send(p.check_id)||uuid_send(p.reservation_id)
   ||uuid_send(j.id)||convert_to(j.destination_sha256,'UTF8'))
 FROM advertising_observation_private.prior_decision p
 JOIN advertising_review_private.reviews r ON r.id=p.review_id AND r.version=p.approved_version
   AND r.draft_revision=p.revision AND r.status='approved' AND r.decided_by=$1
 JOIN advertising_link_safety_private.jobs old_job ON old_job.id=p.check_id
   AND old_job.review_id=r.id AND old_job.claim_review_version=r.version
   AND old_job.draft_revision=r.draft_revision AND old_job.snapshot_sha256=r.snapshot_sha256
   AND old_job.source='lookup' AND old_job.state='stale' AND old_job.result IS NULL
 JOIN advertising_link_safety_private.jobs j ON j.id=$5 AND j.id<>old_job.id
   AND j.review_id=r.id AND j.claim_review_version=r.version AND j.draft_revision=r.draft_revision
   AND j.snapshot_sha256=r.snapshot_sha256 AND j.destination_sha256=old_job.destination_sha256
   AND j.actor_user_id=$1 AND j.actor_identity_id=$2 AND j.actor_mode='admin'
   AND j.source='lookup' AND j.state='completed' AND j.cached_threat IS NULL
   AND j.result->>'verdict'='no_known_threats' AND advertising_link_safety_private.result_ok(j.result)
   AND (j.result->>'expiresAt')::bigint>floor(extract(epoch FROM statement_timestamp())*1000)
 JOIN advertising_observation_private.direct_plan plan ON plan.fresh=j.id AND plan.operation=$6
 WHERE r.id=$3 AND r.version=$4 AND advertising_review_private.is_current(r)
   AND advertising_link_safety_private.destination(r)=j.destination_sha256
   AND advertising_review_private.owner_available(r.user_id,r.identity_id)
   AND advertising_review_private.owner_available($1,$2)
   AND EXISTS (SELECT 1 FROM public.admin_users u JOIN public.profiles a ON a.id=u.user_id
               WHERE u.user_id=$1 AND u.is_active AND a.active_identity_id=$2)
   AND advertising_drafts_private.valid_id($6) AND substr($6::text,15,1)='4'
   AND $6 NOT IN ($1,$2,$3,$4,$5,p.pending_version,p.revision,p.check_id,p.reservation_id)
   AND coalesce(current_setting('fixture.lookup_enabled',true),'on')='on';
$fn$;
REVOKE ALL ON FUNCTION advertising_observation_private.direct_scope(uuid,uuid,uuid,uuid,uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.fixture_confirm(
 actor uuid,ident uuid,review uuid,expected uuid,job_id uuid,operation uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog
 SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE binding bytea;
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF current_setting('transaction_isolation')<>'read committed' OR current_setting('transaction_read_only')<>'off'
 THEN RETURN false; END IF;
 binding:=advertising_observation_private.direct_scope($1,$2,$3,$4,$5,$6);
 IF binding IS NULL OR EXISTS (SELECT 1 FROM advertising_observation_private.direct_receipt
     WHERE operation_key=sha256(uuid_send($6))) THEN RETURN false; END IF;
 -- The existing authority rechecks the admin, destination, job and hold
 -- under lock. A failed receipt insert must roll back its deletion too.
 IF public.observation_confirm($1,$2,$3,$4,$5) IS NOT TRUE THEN RETURN false; END IF;
 IF binding IS DISTINCT FROM advertising_observation_private.direct_scope($1,$2,$3,$4,$5,$6)
 THEN RAISE EXCEPTION 'FIXTURE_SCOPE_CHANGED'; END IF;
 INSERT INTO advertising_observation_private.direct_receipt
 VALUES (sha256(uuid_send($6)),binding,floor(extract(epoch FROM clock_timestamp())*1000)::bigint);
 RETURN true;
END;
$fn$;

CREATE FUNCTION public.fixture_result(
 actor uuid,ident uuid,review uuid,expected uuid,job_id uuid,operation uuid)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF current_setting('transaction_isolation')<>'read committed' OR current_setting('transaction_read_only')<>'on'
 THEN RETURN false; END IF;
 RETURN EXISTS (
   SELECT 1 FROM advertising_observation_private.direct_receipt c
   JOIN advertising_link_safety_private.jobs j ON j.id=$5
   WHERE c.operation_key=sha256(uuid_send($6))
     AND c.scope_key=advertising_observation_private.direct_scope($1,$2,$3,$4,$5,$6)
     AND c.confirmed_at<=floor(extract(epoch FROM statement_timestamp())*1000)
     AND NOT EXISTS (SELECT 1 FROM advertising_observation_private.destination_hold h
                     WHERE h.destination_sha256=j.destination_sha256)
 );
END;
$fn$;
REVOKE ALL ON FUNCTION public.fixture_confirm(uuid,uuid,uuid,uuid,uuid,uuid),
 public.fixture_result(uuid,uuid,uuid,uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.fixture_confirm(uuid,uuid,uuid,uuid,uuid,uuid),
 public.fixture_result(uuid,uuid,uuid,uuid,uuid,uuid) TO service_role;

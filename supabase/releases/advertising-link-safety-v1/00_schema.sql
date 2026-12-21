-- Lookup-only destination evidence. No publication, review decision or Energy authority.
CREATE SCHEMA advertising_link_safety_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA advertising_link_safety_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE advertising_link_safety_private.jobs (
 id uuid PRIMARY KEY,
 actor_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 actor_identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 actor_mode text NOT NULL CHECK(actor_mode IN ('owner','admin')),
 review_id uuid NOT NULL REFERENCES advertising_review_private.reviews(id) ON DELETE CASCADE,
 claim_review_version uuid NOT NULL,
 draft_revision uuid NOT NULL,
 snapshot_sha256 text NOT NULL CHECK(snapshot_sha256 ~ '^[0-9a-f]{64}$'),
 destination_sha256 text NOT NULL CHECK(destination_sha256 ~ '^[0-9a-f]{64}$'),
 policy_version text NOT NULL CHECK(policy_version='web-risk-lookup-v1'),
 command_sha256 text NOT NULL CHECK(command_sha256 ~ '^[0-9a-f]{64}$'),
 source text NOT NULL CHECK(source IN ('lookup','cache')),
 state text NOT NULL CHECK(state IN ('running','completed','failed','stale','unknown')),
 created_at bigint NOT NULL CHECK(created_at BETWEEN 0 AND 8640000000000000),
 finished_at bigint CHECK(finished_at BETWEEN created_at AND 8640000000000000),
 result jsonb,
 -- Provider-positive evidence survives a stale review, but is never projected
 -- as that review's result. It can only seed a newly authorized URL binding.
 cached_threat jsonb,
 error text CHECK(error IN ('provider_unavailable','provider_failed','invalid_result','invalid_url','timeout','interrupted','stale')),
 finish_sha256 text CHECK(finish_sha256 ~ '^[0-9a-f]{64}$'),
 CHECK(cached_threat IS NULL OR (source='lookup' AND state IN ('completed','stale')
  AND jsonb_typeof(cached_threat)='object' AND cached_threat->>'verdict'='threat_detected') IS TRUE),
 CHECK((state='running' AND source='lookup' AND finished_at IS NULL AND result IS NULL AND error IS NULL AND finish_sha256 IS NULL)
  OR (state='completed' AND finished_at IS NOT NULL AND result IS NOT NULL AND error IS NULL AND finish_sha256 IS NOT NULL)
  OR (state='failed' AND source='lookup' AND finished_at IS NOT NULL AND result IS NULL AND error IN ('provider_unavailable','invalid_result','invalid_url') AND finish_sha256 IS NOT NULL)
  OR (state='stale' AND finished_at IS NOT NULL AND result IS NULL AND error='stale' AND finish_sha256 IS NOT NULL)
  OR (state='unknown' AND source='lookup' AND finished_at IS NOT NULL AND result IS NULL AND error IN ('interrupted','timeout','provider_failed') AND finish_sha256 IS NOT NULL))
);
CREATE INDEX advertising_link_safety_review ON advertising_link_safety_private.jobs(review_id,draft_revision,created_at DESC,id DESC);
CREATE INDEX advertising_link_safety_url ON advertising_link_safety_private.jobs(destination_sha256,policy_version,created_at DESC,id DESC);
CREATE UNIQUE INDEX advertising_link_safety_running_url ON advertising_link_safety_private.jobs(destination_sha256,policy_version) WHERE source='lookup' AND state='running';
CREATE INDEX advertising_link_safety_budget ON advertising_link_safety_private.jobs(created_at,actor_user_id) WHERE source='lookup';
CREATE TABLE advertising_link_safety_private.provider_state (
 singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
 failures integer NOT NULL DEFAULT 0 CHECK(failures BETWEEN 0 AND 16),
 blocked_until bigint NOT NULL DEFAULT 0 CHECK(blocked_until BETWEEN 0 AND 8640000000000000),
 last_failure_at bigint NOT NULL DEFAULT 0 CHECK(last_failure_at BETWEEN 0 AND 8640000000000000)
);
INSERT INTO advertising_link_safety_private.provider_state(singleton) VALUES(true);
ALTER TABLE advertising_link_safety_private.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_link_safety_private.provider_state ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA advertising_link_safety_private FROM PUBLIC,anon,authenticated,service_role;

-- Additive, service-only assistance. Existing review rows and RPCs are untouched.
CREATE SCHEMA advertising_review_ai_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA advertising_review_ai_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE advertising_review_ai_private.review_metadata (
 review_id uuid PRIMARY KEY REFERENCES advertising_review_private.reviews(id) ON DELETE CASCADE,
 communication_language text CHECK(communication_language IN ('et','en','fi','ru','de','fr','es','sv','lv','lt','pl','it')),
 reason_bundle jsonb,
 CHECK(reason_bundle IS NULL OR jsonb_typeof(reason_bundle)='object')
);
CREATE TABLE advertising_review_ai_private.command_bindings (
 request_id uuid PRIMARY KEY REFERENCES advertising_review_private.commands(request_id) ON DELETE CASCADE,
 command_sha256 text NOT NULL CHECK(command_sha256 ~ '^[0-9a-f]{64}$')
);
CREATE TABLE advertising_review_ai_private.jobs (
 id uuid PRIMARY KEY,
 actor_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 actor_identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 actor_mode text NOT NULL CHECK(actor_mode IN ('owner','admin')),
 review_id uuid NOT NULL REFERENCES advertising_review_private.reviews(id) ON DELETE CASCADE,
 review_version uuid NOT NULL,
 draft_revision uuid NOT NULL,
 snapshot_sha256 text NOT NULL CHECK(snapshot_sha256 ~ '^[0-9a-f]{64}$'),
 kind text NOT NULL CHECK(kind IN ('analysis','composition')),
 policy_version text NOT NULL CHECK(char_length(policy_version) BETWEEN 1 AND 100),
 model text NOT NULL CHECK(char_length(model) BETWEEN 1 AND 100),
 input jsonb,
 command_sha256 text NOT NULL CHECK(command_sha256 ~ '^[0-9a-f]{64}$'),
 state text NOT NULL CHECK(state IN ('running','completed','failed','stale')),
 created_at bigint NOT NULL CHECK(created_at BETWEEN 0 AND 8640000000000000),
 finished_at bigint CHECK(finished_at BETWEEN created_at AND 8640000000000000),
 result jsonb,
 error text CHECK(error IN ('provider_unavailable','provider_failed','invalid_result','timeout','interrupted','stale')),
 usage jsonb,
 finish_sha256 text CHECK(finish_sha256 ~ '^[0-9a-f]{64}$'),
 CHECK((state='running' AND finished_at IS NULL AND result IS NULL AND error IS NULL AND finish_sha256 IS NULL)
  OR (state='completed' AND finished_at IS NOT NULL AND result IS NOT NULL AND error IS NULL AND finish_sha256 IS NOT NULL)
  OR (state='failed' AND finished_at IS NOT NULL AND result IS NULL AND error IS NOT NULL AND error<>'stale' AND finish_sha256 IS NOT NULL)
  OR (state='stale' AND finished_at IS NOT NULL AND result IS NULL AND error='stale' AND finish_sha256 IS NOT NULL))
);
CREATE INDEX advertising_review_ai_budget ON advertising_review_ai_private.jobs(created_at,actor_user_id);
CREATE INDEX advertising_review_ai_source ON advertising_review_ai_private.jobs(review_id,review_version,kind,created_at DESC,id DESC);
ALTER TABLE advertising_review_ai_private.review_metadata ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_review_ai_private.command_bindings ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_review_ai_private.jobs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA advertising_review_ai_private FROM PUBLIC,anon,authenticated,service_role;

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

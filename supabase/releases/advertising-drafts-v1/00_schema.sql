-- A private draft is not an advertisement campaign. This namespace contains no
-- public readers, paid status, moderation decision or Energy mutation.
CREATE SCHEMA advertising_drafts_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA advertising_drafts_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE advertising_drafts_private.drafts (
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 revision uuid NOT NULL,
 draft_id uuid,
 content_revision uuid,
 fields text,
 photo_id uuid,
 location jsonb,
 updated_at timestamptz NOT NULL CHECK(isfinite(updated_at)),
 PRIMARY KEY(user_id,identity_id),
 CHECK((draft_id IS NULL AND content_revision IS NULL AND fields IS NULL AND photo_id IS NULL AND location IS NULL)
  OR (draft_id IS NOT NULL AND content_revision IS NOT NULL AND fields IS NOT NULL)),
 CHECK(fields IS NULL OR octet_length(fields)<=64000),
 CHECK(location IS NULL OR jsonb_typeof(location)='object'),
 CHECK(revision::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
);
CREATE INDEX advertising_draft_photo_ref ON advertising_drafts_private.drafts(photo_id) WHERE photo_id IS NOT NULL;
-- No owner foreign keys here: account/identity deletion must not erase the only
-- immutable Storage key. Cleanup verifies that no current draft references it.
CREATE TABLE advertising_drafts_private.assets (
 id uuid PRIMARY KEY,
 draft_id uuid NOT NULL,
 user_id uuid NOT NULL,
 identity_id uuid NOT NULL,
 base_revision uuid,
 object_path text NOT NULL UNIQUE,
 name text NOT NULL CHECK(char_length(name)<=255 AND name!~'[[:cntrl:]]'),
 last_modified bigint NOT NULL CHECK(last_modified BETWEEN 0 AND 8640000000000000),
 source_sha256 text NOT NULL CHECK(source_sha256 ~ '^[0-9a-f]{64}$'),
 source_bytes integer NOT NULL CHECK(source_bytes BETWEEN 1 AND 2097152),
 source_mime text NOT NULL CHECK(source_mime IN ('image/jpeg','image/png','image/webp')),
 status text NOT NULL CHECK(status IN ('reserved','writing','ready','retired')),
 sha256 text CHECK(sha256 ~ '^[0-9a-f]{64}$'),
 bytes integer CHECK(bytes BETWEEN 1 AND 4194304),
 width integer CHECK(width BETWEEN 1 AND 2048),
 height integer CHECK(height BETWEEN 1 AND 2048),
 write_token uuid UNIQUE,
 write_started_at timestamptz,
 write_deadline timestamptz,
 ready_at timestamptz,
 created_at timestamptz NOT NULL CHECK(isfinite(created_at)),
 detached_at timestamptz,
 cleanup_claim_id uuid,
 cleanup_claimed_at timestamptz,
 deleted_at timestamptz,
 CHECK(object_path='advertising-drafts-v1/'||identity_id::text||'/'||id::text||'.webp'),
 CHECK(status NOT IN ('writing','ready') OR (sha256 IS NOT NULL AND bytes IS NOT NULL AND width IS NOT NULL
  AND height IS NOT NULL AND write_token IS NOT NULL AND write_started_at IS NOT NULL AND write_deadline IS NOT NULL)),
 CHECK(status<>'ready' OR ready_at IS NOT NULL),
 CHECK((write_token IS NULL)=(write_started_at IS NULL) AND (write_token IS NULL)=(write_deadline IS NULL)),
 CHECK((cleanup_claim_id IS NULL)=(cleanup_claimed_at IS NULL)),
 CHECK(deleted_at IS NULL OR (status='retired' AND cleanup_claim_id IS NOT NULL)),
 CHECK((write_started_at IS NULL OR isfinite(write_started_at)) AND (write_deadline IS NULL OR isfinite(write_deadline))
  AND (ready_at IS NULL OR isfinite(ready_at)) AND (detached_at IS NULL OR isfinite(detached_at))
  AND (cleanup_claimed_at IS NULL OR isfinite(cleanup_claimed_at)) AND (deleted_at IS NULL OR isfinite(deleted_at))),
 CHECK(id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
);
CREATE INDEX advertising_draft_assets_owner ON advertising_drafts_private.assets(user_id,identity_id,created_at);
CREATE INDEX advertising_draft_assets_cleanup ON advertising_drafts_private.assets(coalesce(detached_at,created_at),id) WHERE deleted_at IS NULL;
-- Opaque command hashes prevent a previously used revision from being reused
-- after a delete/new-draft cycle. No old creative text or destination is kept.
CREATE TABLE advertising_drafts_private.operations (
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 revision uuid NOT NULL,
 command_sha256 text NOT NULL CHECK(command_sha256 ~ '^[0-9a-f]{64}$'),
 created_at timestamptz NOT NULL CHECK(isfinite(created_at)),
 PRIMARY KEY(user_id,identity_id,revision)
);
CREATE INDEX advertising_draft_operations_budget ON advertising_drafts_private.operations(user_id,created_at);
CREATE TABLE advertising_drafts_private.cleanup_batches (
 claim_id uuid PRIMARY KEY,
 created_at timestamptz NOT NULL CHECK(isfinite(created_at))
);
ALTER TABLE advertising_drafts_private.drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_drafts_private.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_drafts_private.operations ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_drafts_private.cleanup_batches ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE advertising_drafts_private.drafts,advertising_drafts_private.assets,advertising_drafts_private.operations,
 advertising_drafts_private.cleanup_batches FROM PUBLIC,anon,authenticated,service_role;
-- Existing permissive upload policies cannot expose this new private namespace.
CREATE POLICY advertising_drafts_server_only_v1 ON storage.objects AS RESTRICTIVE
 FOR ALL TO anon,authenticated
 USING(bucket_id<>'listing-publication-private' OR name NOT LIKE 'advertising-drafts-v1/%')
 WITH CHECK(bucket_id<>'listing-publication-private' OR name NOT LIKE 'advertising-drafts-v1/%');

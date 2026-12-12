-- Announcements have independent authority and lifecycle. Nothing is imported
-- from legacy product_showcases or listing publication attempts.
CREATE SCHEMA profile_announcements_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA profile_announcements_private FROM PUBLIC,anon,authenticated,service_role;
CREATE FUNCTION profile_announcements_private.valid_text(p_text text) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 -- JavaScript strings count supplementary characters as two UTF-16 units.
 -- Use the same length and leading/trailing whitespace contract as .trim().
 SELECT p_text IS NOT NULL AND char_length(p_text)>0
  AND char_length(p_text)+char_length(regexp_replace(p_text,U&'[^\+010000-\+10FFFF]','','g'))<=2000
  AND p_text!~U&'^[\0009-\000D\0020\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]|[\0009-\000D\0020\00A0\1680\2000-\200A\2028\2029\202F\205F\3000\FEFF]$';
$fn$;
REVOKE ALL ON FUNCTION profile_announcements_private.valid_text(text) FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE profile_announcements_private.posts (
 id uuid PRIMARY KEY,
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 revision uuid NOT NULL,
 text text NOT NULL CHECK(profile_announcements_private.valid_text(text)),
 state text NOT NULL CHECK(state IN ('draft','published','removed')),
 asset_ids uuid[] NOT NULL DEFAULT ARRAY[]::uuid[] CHECK(cardinality(asset_ids)<=10 AND array_position(asset_ids,NULL) IS NULL),
 first_published_at timestamptz,
 created_at timestamptz NOT NULL,
 updated_at timestamptz NOT NULL,
 CHECK(state<>'published' OR first_published_at IS NOT NULL),
 CHECK(state<>'removed' OR cardinality(asset_ids)=0),
 CHECK(isfinite(created_at) AND isfinite(updated_at) AND (first_published_at IS NULL OR isfinite(first_published_at))),
 CHECK(id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$'),
 CHECK(revision::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
);
CREATE INDEX profile_announcements_owner_page ON profile_announcements_private.posts(identity_id,user_id,updated_at DESC,id DESC) WHERE state<>'removed';
CREATE INDEX profile_announcements_public_page ON profile_announcements_private.posts(identity_id,first_published_at DESC,id DESC) WHERE state='published';
-- This ledger deliberately has no cascading owner, identity or post foreign
-- key: an account deletion must not erase the only immutable Storage key.
CREATE TABLE profile_announcements_private.assets (
 id uuid PRIMARY KEY,
 announcement_id uuid NOT NULL,
 user_id uuid NOT NULL,
 identity_id uuid NOT NULL,
 object_path text NOT NULL UNIQUE,
 source_sha256 text NOT NULL CHECK(source_sha256 ~ '^[0-9a-f]{64}$'),
 source_bytes integer NOT NULL CHECK(source_bytes BETWEEN 1 AND 2097152),
 status text NOT NULL CHECK(status IN ('reserved','writing','ready','retired')),
 sha256 text CHECK(sha256 ~ '^[0-9a-f]{64}$'),
 bytes integer CHECK(bytes BETWEEN 1 AND 4194304),
 width integer CHECK(width BETWEEN 1 AND 2048),
 height integer CHECK(height BETWEEN 1 AND 2048),
 write_token uuid UNIQUE,
 write_started_at timestamptz,
 write_deadline timestamptz,
 ready_at timestamptz,
 created_at timestamptz NOT NULL,
 attached_at timestamptz,
 detached_at timestamptz,
 cleanup_claim_id uuid,
 cleanup_claimed_at timestamptz,
 deleted_at timestamptz,
 CHECK(object_path='announcements-v1/'||identity_id::text||'/'||id::text||'.webp'),
 CHECK(status NOT IN ('writing','ready') OR (sha256 IS NOT NULL AND bytes IS NOT NULL AND width IS NOT NULL AND height IS NOT NULL AND write_token IS NOT NULL AND write_started_at IS NOT NULL AND write_deadline IS NOT NULL)),
 CHECK(status<>'ready' OR ready_at IS NOT NULL),
 CHECK((write_token IS NULL)=(write_started_at IS NULL) AND (write_token IS NULL)=(write_deadline IS NULL)),
 CHECK(attached_at IS NULL OR detached_at IS NULL),
 CHECK((cleanup_claim_id IS NULL)=(cleanup_claimed_at IS NULL)),
 CHECK(deleted_at IS NULL OR (status='retired' AND cleanup_claim_id IS NOT NULL)),
 CHECK(isfinite(created_at) AND (write_started_at IS NULL OR isfinite(write_started_at)) AND (write_deadline IS NULL OR isfinite(write_deadline)) AND (ready_at IS NULL OR isfinite(ready_at)) AND (attached_at IS NULL OR isfinite(attached_at)) AND (detached_at IS NULL OR isfinite(detached_at)) AND (cleanup_claimed_at IS NULL OR isfinite(cleanup_claimed_at)) AND (deleted_at IS NULL OR isfinite(deleted_at))),
 CHECK(id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
);
CREATE INDEX profile_announcements_assets_post ON profile_announcements_private.assets(announcement_id,id);
CREATE INDEX profile_announcements_assets_owner ON profile_announcements_private.assets(identity_id,user_id,created_at) WHERE status<>'retired';
CREATE INDEX profile_announcements_assets_user ON profile_announcements_private.assets(user_id,created_at) WHERE attached_at IS NULL AND status<>'retired';
CREATE INDEX profile_announcements_cleanup ON profile_announcements_private.assets(coalesce(detached_at,created_at),id) WHERE deleted_at IS NULL AND attached_at IS NULL;
ALTER TABLE profile_announcements_private.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_announcements_private.assets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE profile_announcements_private.posts,profile_announcements_private.assets FROM PUBLIC,anon,authenticated,service_role;
-- Existing general/permissive Storage policies cannot grant the browser direct
-- access to this new private namespace, including its uploaded draft photos.
CREATE POLICY profile_announcements_server_only_v1 ON storage.objects AS RESTRICTIVE
 FOR ALL TO anon,authenticated
 USING(bucket_id<>'listing-publication-private' OR name NOT LIKE 'announcements-v1/%')
 WITH CHECK(bucket_id<>'listing-publication-private' OR name NOT LIKE 'announcements-v1/%');

CREATE TABLE profile_announcements_private.cleanup_batches (
 claim_id uuid PRIMARY KEY, created_at timestamptz NOT NULL CHECK(isfinite(created_at))
);
ALTER TABLE profile_announcements_private.cleanup_batches ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE profile_announcements_private.cleanup_batches FROM PUBLIC,anon,authenticated,service_role;

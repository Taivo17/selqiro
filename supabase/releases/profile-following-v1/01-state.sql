-- New state is deliberately separate from untrusted legacy store_follows rows.
CREATE SCHEMA profile_following_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA profile_following_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE profile_following_private.pairs (
 follower_identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 target_identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 follower_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 target_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 is_following boolean NOT NULL,
 revision uuid NOT NULL,
 updated_at timestamptz NOT NULL,
 PRIMARY KEY (follower_identity_id,target_identity_id),
 CHECK (follower_identity_id<>target_identity_id),
 CHECK (follower_user_id<>target_user_id),
 CHECK (revision<>'00000000-0000-0000-0000-000000000000'::uuid),
 CHECK (isfinite(updated_at))
);
ALTER TABLE profile_following_private.pairs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE profile_following_private.pairs FROM PUBLIC,anon,authenticated,service_role;
-- False rows are revision tombstones. No legacy row is adopted or backfilled.

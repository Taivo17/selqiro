-- Retire only the four observed legacy RPC signatures. Keep their definitions,
-- the legacy table, all rows/policies/indexes and admin definer readers intact.
REVOKE ALL ON FUNCTION public.get_identity_store_follow_status_v2(uuid,uuid),
 public.get_store_follow_state_identity(uuid,uuid),public.get_store_follow_state_identity(uuid),
 public.toggle_store_follow_identity(uuid) FROM PUBLIC,anon,authenticated,service_role;
REVOKE ALL ON TABLE public.store_follows FROM PUBLIC,anon,authenticated,service_role;
-- Table REVOKE does not remove independent column grants. The accepted snapshot
-- has none; close these exact observed columns defensively and verify no escape.
REVOKE ALL (id,follower_id,store_owner_id,created_at,follower_identity_id,store_identity_id)
 ON TABLE public.store_follows FROM PUBLIC,anon,authenticated,service_role;

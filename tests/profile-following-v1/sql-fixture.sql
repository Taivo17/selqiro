-- Synthetic structure only; contains no real accounts or application rows.
SET check_function_bodies=off;
SET search_path=pg_catalog;
CREATE ROLE "anon" NOSUPERUSER NOBYPASSRLS NOLOGIN INHERIT;
CREATE ROLE "authenticated" NOSUPERUSER NOBYPASSRLS NOLOGIN INHERIT;
CREATE ROLE "dashboard_user" NOSUPERUSER NOBYPASSRLS NOLOGIN INHERIT;
CREATE ROLE "selqiro_block_removal_writer_v1" NOSUPERUSER NOBYPASSRLS NOLOGIN NOINHERIT;
CREATE ROLE "selqiro_listing_contact_writer_v1" NOSUPERUSER NOBYPASSRLS NOLOGIN NOINHERIT;
CREATE ROLE "selqiro_listing_final_writer_v1" NOSUPERUSER NOBYPASSRLS NOLOGIN NOINHERIT;
CREATE ROLE "selqiro_listing_price_writer_v1" NOSUPERUSER NOBYPASSRLS NOLOGIN NOINHERIT;
CREATE ROLE "service_role" NOSUPERUSER BYPASSRLS NOLOGIN INHERIT;
CREATE ROLE "supabase_admin" SUPERUSER BYPASSRLS LOGIN INHERIT;
CREATE ROLE "supabase_auth_admin" NOSUPERUSER NOBYPASSRLS LOGIN NOINHERIT;
CREATE SCHEMA "account_lifecycle_private" AUTHORIZATION "postgres";
REVOKE ALL ON SCHEMA "account_lifecycle_private" FROM PUBLIC;
SET ROLE "postgres";
GRANT CREATE ON SCHEMA "account_lifecycle_private" TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT USAGE ON SCHEMA "account_lifecycle_private" TO "postgres";
RESET ROLE;
CREATE SCHEMA "auth" AUTHORIZATION "supabase_admin";
REVOKE ALL ON SCHEMA "auth" FROM PUBLIC;
SET ROLE "supabase_admin";
GRANT CREATE ON SCHEMA "auth" TO "supabase_admin";
RESET ROLE;
SET ROLE "supabase_admin";
GRANT USAGE ON SCHEMA "auth" TO "supabase_admin";
RESET ROLE;
SET ROLE "supabase_admin";
GRANT USAGE ON SCHEMA "auth" TO "postgres";
RESET ROLE;
SET ROLE "supabase_admin";
GRANT USAGE ON SCHEMA "auth" TO "anon";
RESET ROLE;
SET ROLE "supabase_admin";
GRANT USAGE ON SCHEMA "auth" TO "authenticated";
RESET ROLE;
SET ROLE "supabase_admin";
GRANT USAGE ON SCHEMA "auth" TO "service_role";
RESET ROLE;
SET ROLE "supabase_admin";
GRANT CREATE ON SCHEMA "auth" TO "supabase_auth_admin";
RESET ROLE;
SET ROLE "supabase_admin";
GRANT USAGE ON SCHEMA "auth" TO "supabase_auth_admin";
RESET ROLE;
SET ROLE "supabase_admin";
GRANT CREATE ON SCHEMA "auth" TO "dashboard_user";
RESET ROLE;
SET ROLE "supabase_admin";
GRANT USAGE ON SCHEMA "auth" TO "dashboard_user";
RESET ROLE;
CREATE SCHEMA "profile_location_private" AUTHORIZATION "postgres";
REVOKE ALL ON SCHEMA "profile_location_private" FROM PUBLIC;
SET ROLE "postgres";
GRANT CREATE ON SCHEMA "profile_location_private" TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT USAGE ON SCHEMA "profile_location_private" TO "postgres";
RESET ROLE;
CREATE SCHEMA "provider_controls_private" AUTHORIZATION "postgres";
REVOKE ALL ON SCHEMA "provider_controls_private" FROM PUBLIC;
SET ROLE "postgres";
GRANT CREATE ON SCHEMA "provider_controls_private" TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT USAGE ON SCHEMA "provider_controls_private" TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT USAGE ON SCHEMA "provider_controls_private" TO "selqiro_block_removal_writer_v1";
RESET ROLE;
REVOKE ALL ON SCHEMA "public" FROM PUBLIC;
SET ROLE "pg_database_owner";
GRANT USAGE ON SCHEMA "public" TO PUBLIC;
RESET ROLE;
SET ROLE "pg_database_owner";
GRANT CREATE ON SCHEMA "public" TO "pg_database_owner";
RESET ROLE;
SET ROLE "pg_database_owner";
GRANT USAGE ON SCHEMA "public" TO "pg_database_owner";
RESET ROLE;
SET ROLE "pg_database_owner";
GRANT USAGE ON SCHEMA "public" TO "postgres";
RESET ROLE;
SET ROLE "pg_database_owner";
GRANT USAGE ON SCHEMA "public" TO "anon";
RESET ROLE;
SET ROLE "pg_database_owner";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
RESET ROLE;
SET ROLE "pg_database_owner";
GRANT USAGE ON SCHEMA "public" TO "service_role";
RESET ROLE;
SET ROLE "pg_database_owner";
GRANT USAGE ON SCHEMA "public" TO "selqiro_listing_price_writer_v1";
RESET ROLE;
SET ROLE "pg_database_owner";
GRANT USAGE ON SCHEMA "public" TO "selqiro_listing_final_writer_v1";
RESET ROLE;
SET ROLE "pg_database_owner";
GRANT USAGE ON SCHEMA "public" TO "selqiro_listing_contact_writer_v1";
RESET ROLE;
SET ROLE "pg_database_owner";
GRANT USAGE ON SCHEMA "public" TO "selqiro_block_removal_writer_v1";
RESET ROLE;
CREATE TABLE account_lifecycle_private.account_states("account_user_id" uuid NOT NULL,"state" text NOT NULL DEFAULT 'active'::text,"revision" bigint NOT NULL DEFAULT 1);
ALTER TABLE account_lifecycle_private.account_states OWNER TO "postgres";
ALTER TABLE account_lifecycle_private.account_states ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE account_lifecycle_private.account_states FROM PUBLIC;
SET ROLE "postgres";
GRANT DELETE ON TABLE account_lifecycle_private.account_states TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE account_lifecycle_private.account_states TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE account_lifecycle_private.account_states TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE account_lifecycle_private.account_states TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE account_lifecycle_private.account_states TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE account_lifecycle_private.account_states TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE account_lifecycle_private.account_states TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE account_lifecycle_private.account_states TO "postgres";
RESET ROLE;
CREATE TABLE auth.users(fixture_unused_1 text,"id" uuid NOT NULL,fixture_unused_3 text,fixture_unused_4 text,fixture_unused_5 text,fixture_unused_6 text,fixture_unused_7 text,fixture_unused_8 text,fixture_unused_9 text,fixture_unused_10 text,fixture_unused_11 text,fixture_unused_12 text,fixture_unused_13 text,fixture_unused_14 text,fixture_unused_15 text,fixture_unused_16 text,fixture_unused_17 text,fixture_unused_18 text,fixture_unused_19 text,"created_at" timestamp with time zone,fixture_unused_21 text,fixture_unused_22 text,fixture_unused_23 text,fixture_unused_24 text,fixture_unused_25 text,fixture_unused_26 text,fixture_unused_27 text,fixture_unused_28 text,fixture_unused_29 text,"banned_until" timestamp with time zone,fixture_unused_31 text,fixture_unused_32 text,fixture_unused_33 text,"deleted_at" timestamp with time zone);
ALTER TABLE auth.users OWNER TO "supabase_auth_admin";
ALTER TABLE auth.users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE auth.users FROM PUBLIC;
SET ROLE "supabase_auth_admin";
GRANT DELETE ON TABLE auth.users TO "postgres";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT INSERT ON TABLE auth.users TO "postgres";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT MAINTAIN ON TABLE auth.users TO "postgres";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT REFERENCES ON TABLE auth.users TO "postgres";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT SELECT ON TABLE auth.users TO "postgres" WITH GRANT OPTION;
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT TRIGGER ON TABLE auth.users TO "postgres";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT TRUNCATE ON TABLE auth.users TO "postgres";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT UPDATE ON TABLE auth.users TO "postgres";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT DELETE ON TABLE auth.users TO "supabase_auth_admin";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT INSERT ON TABLE auth.users TO "supabase_auth_admin";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT MAINTAIN ON TABLE auth.users TO "supabase_auth_admin";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT REFERENCES ON TABLE auth.users TO "supabase_auth_admin";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT SELECT ON TABLE auth.users TO "supabase_auth_admin";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT TRIGGER ON TABLE auth.users TO "supabase_auth_admin";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT TRUNCATE ON TABLE auth.users TO "supabase_auth_admin";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT UPDATE ON TABLE auth.users TO "supabase_auth_admin";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT DELETE ON TABLE auth.users TO "dashboard_user";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT INSERT ON TABLE auth.users TO "dashboard_user";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT MAINTAIN ON TABLE auth.users TO "dashboard_user";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT REFERENCES ON TABLE auth.users TO "dashboard_user";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT SELECT ON TABLE auth.users TO "dashboard_user";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT TRIGGER ON TABLE auth.users TO "dashboard_user";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT TRUNCATE ON TABLE auth.users TO "dashboard_user";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT UPDATE ON TABLE auth.users TO "dashboard_user";
RESET ROLE;
CREATE TABLE public.admin_users(fixture_unused_1 text,"user_id" uuid NOT NULL,fixture_unused_3 text,"is_active" boolean NOT NULL DEFAULT true);
ALTER TABLE public.admin_users OWNER TO "postgres";
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_users FROM PUBLIC;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.admin_users TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.admin_users TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.admin_users TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.admin_users TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.admin_users TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.admin_users TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.admin_users TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.admin_users TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.admin_users TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.admin_users TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.admin_users TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.admin_users TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.admin_users TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.admin_users TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.admin_users TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.admin_users TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.admin_users TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.admin_users TO "service_role";
RESET ROLE;
CREATE TABLE public.business_accounts("id" uuid NOT NULL DEFAULT gen_random_uuid(),"owner_user_id" uuid NOT NULL,fixture_unused_3 text,fixture_unused_4 text,fixture_unused_5 text,"status" text NOT NULL DEFAULT 'active'::text);
ALTER TABLE public.business_accounts OWNER TO "postgres";
ALTER TABLE public.business_accounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.business_accounts FROM PUBLIC;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.business_accounts TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.business_accounts TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.business_accounts TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.business_accounts TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.business_accounts TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.business_accounts TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.business_accounts TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.business_accounts TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.business_accounts TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.business_accounts TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.business_accounts TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.business_accounts TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.business_accounts TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.business_accounts TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.business_accounts TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.business_accounts TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.business_accounts TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.business_accounts TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ("owner_user_id") ON TABLE public.business_accounts TO "authenticated";
RESET ROLE;
CREATE TABLE public.business_members(fixture_unused_1 text,"business_account_id" uuid NOT NULL,"user_id" uuid NOT NULL,"role" text NOT NULL DEFAULT 'owner'::text,"status" text NOT NULL DEFAULT 'active'::text);
ALTER TABLE public.business_members OWNER TO "postgres";
ALTER TABLE public.business_members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.business_members FROM PUBLIC;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.business_members TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.business_members TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.business_members TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.business_members TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.business_members TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.business_members TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.business_members TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.business_members TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.business_members TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.business_members TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.business_members TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.business_members TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.business_members TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.business_members TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.business_members TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.business_members TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.business_members TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.business_members TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.business_members TO "selqiro_listing_contact_writer_v1";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.business_members TO "selqiro_listing_contact_writer_v1";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ("business_account_id") ON TABLE public.business_members TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ("user_id") ON TABLE public.business_members TO "authenticated";
RESET ROLE;
CREATE TABLE public.identities("id" uuid NOT NULL DEFAULT gen_random_uuid(),"type" text NOT NULL,"user_id" uuid,"business_account_id" uuid,fixture_unused_5 text,fixture_unused_6 text,"status" text NOT NULL DEFAULT 'active'::text);
ALTER TABLE public.identities OWNER TO "postgres";
ALTER TABLE public.identities ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.identities FROM PUBLIC;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.identities TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.identities TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.identities TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.identities TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.identities TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.identities TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.identities TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.identities TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.identities TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.identities TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.identities TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.identities TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.identities TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.identities TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.identities TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.identities TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.identities TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.identities TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.identities TO "selqiro_listing_contact_writer_v1";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.identities TO "selqiro_listing_contact_writer_v1";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ("type") ON TABLE public.identities TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ("user_id") ON TABLE public.identities TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ("business_account_id") ON TABLE public.identities TO "authenticated";
RESET ROLE;
CREATE TABLE public.identity_profiles(fixture_unused_1 text,"identity_id" uuid NOT NULL,fixture_unused_3 text,"slug" text,fixture_unused_5 text,fixture_unused_6 text,fixture_unused_7 text,fixture_unused_8 text,fixture_unused_9 text,fixture_unused_10 text,fixture_unused_11 text,fixture_unused_12 text,fixture_unused_13 text,fixture_unused_14 text,fixture_unused_15 text,fixture_unused_16 text,fixture_unused_17 text,"created_by_user_id" uuid);
ALTER TABLE public.identity_profiles OWNER TO "postgres";
ALTER TABLE public.identity_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.identity_profiles FROM PUBLIC;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.identity_profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.identity_profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.identity_profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.identity_profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.identity_profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.identity_profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.identity_profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.identity_profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.identity_profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.identity_profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.identity_profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.identity_profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.identity_profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.identity_profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.identity_profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.identity_profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ("identity_id") ON TABLE public.identity_profiles TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ("identity_id") ON TABLE public.identity_profiles TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ("slug") ON TABLE public.identity_profiles TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ("slug") ON TABLE public.identity_profiles TO "authenticated";
RESET ROLE;
CREATE TABLE public.profiles("id" uuid NOT NULL,fixture_unused_2 text,fixture_unused_3 text,fixture_unused_4 text,fixture_unused_5 text,fixture_unused_6 text,fixture_unused_7 text,fixture_unused_8 text,fixture_unused_9 text,fixture_unused_10 text,fixture_unused_11 text,fixture_unused_12 text,fixture_unused_13 text,fixture_unused_14 text,fixture_unused_15 text,fixture_unused_16 text,fixture_unused_17 text,"active_identity_id" uuid);
ALTER TABLE public.profiles OWNER TO "postgres";
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.profiles FROM PUBLIC;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.profiles TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.profiles TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.profiles TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.profiles TO "selqiro_listing_contact_writer_v1";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.profiles TO "selqiro_listing_contact_writer_v1";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ("id") ON TABLE public.profiles TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ("active_identity_id") ON TABLE public.profiles TO "authenticated";
RESET ROLE;
CREATE TABLE public.store_follows("id" uuid NOT NULL DEFAULT gen_random_uuid(),"follower_id" uuid NOT NULL,"store_owner_id" uuid NOT NULL,"created_at" timestamp with time zone NOT NULL DEFAULT now(),"follower_identity_id" uuid,"store_identity_id" uuid);
ALTER TABLE public.store_follows OWNER TO "postgres";
ALTER TABLE public.store_follows ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.store_follows FROM PUBLIC;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.store_follows TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.store_follows TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.store_follows TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.store_follows TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.store_follows TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.store_follows TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.store_follows TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.store_follows TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.store_follows TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.store_follows TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.store_follows TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.store_follows TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.store_follows TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.store_follows TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.store_follows TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.store_follows TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.store_follows TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.store_follows TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.store_follows TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.store_follows TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.store_follows TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.store_follows TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.store_follows TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.store_follows TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.store_follows TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.store_follows TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.store_follows TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.store_follows TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.store_follows TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.store_follows TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.store_follows TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.store_follows TO "service_role";
RESET ROLE;
CREATE TABLE public.user_blocks(fixture_unused_1 text,"blocker_id" uuid NOT NULL,"blocked_id" uuid NOT NULL);
ALTER TABLE public.user_blocks OWNER TO "postgres";
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.user_blocks FROM PUBLIC;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.user_blocks TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.user_blocks TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.user_blocks TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.user_blocks TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.user_blocks TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.user_blocks TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.user_blocks TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.user_blocks TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.user_blocks TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.user_blocks TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.user_blocks TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ON TABLE public.user_blocks TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT MAINTAIN ON TABLE public.user_blocks TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT REFERENCES ON TABLE public.user_blocks TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.user_blocks TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRIGGER ON TABLE public.user_blocks TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT TRUNCATE ON TABLE public.user_blocks TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.user_blocks TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.user_blocks TO "selqiro_listing_contact_writer_v1";
RESET ROLE;
SET ROLE "postgres";
GRANT UPDATE ON TABLE public.user_blocks TO "selqiro_listing_contact_writer_v1";
RESET ROLE;
SET ROLE "postgres";
GRANT DELETE ON TABLE public.user_blocks TO "selqiro_block_removal_writer_v1";
RESET ROLE;
SET ROLE "postgres";
GRANT SELECT ON TABLE public.user_blocks TO "selqiro_block_removal_writer_v1";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ("blocker_id") ON TABLE public.user_blocks TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT INSERT ("blocked_id") ON TABLE public.user_blocks TO "authenticated";
RESET ROLE;
ALTER TABLE account_lifecycle_private.account_states ADD CONSTRAINT "account_states_pkey" PRIMARY KEY (account_user_id);
ALTER TABLE auth.users ADD CONSTRAINT "users_pkey" PRIMARY KEY (id);
ALTER TABLE public.business_accounts ADD CONSTRAINT "business_accounts_pkey" PRIMARY KEY (id);
ALTER TABLE public.business_members ADD CONSTRAINT "business_members_business_account_id_user_id_key" UNIQUE (business_account_id, user_id);
ALTER TABLE public.identities ADD CONSTRAINT "identities_pkey" PRIMARY KEY (id);
ALTER TABLE public.identity_profiles ADD CONSTRAINT "identity_profiles_identity_id_key" UNIQUE (identity_id);
ALTER TABLE public.identity_profiles ADD CONSTRAINT "identity_profiles_slug_key" UNIQUE (slug);
ALTER TABLE public.profiles ADD CONSTRAINT "profiles_pkey" PRIMARY KEY (id);
ALTER TABLE public.store_follows ADD CONSTRAINT "store_follows_pkey" PRIMARY KEY (id);
ALTER TABLE public.user_blocks ADD CONSTRAINT "user_blocks_blocker_id_blocked_id_key" UNIQUE (blocker_id, blocked_id);
ALTER TABLE account_lifecycle_private.account_states ADD CONSTRAINT "account_states_auth_user_fkey" FOREIGN KEY (account_user_id) REFERENCES auth.users(id) ON DELETE RESTRICT;
ALTER TABLE public.admin_users ADD CONSTRAINT "admin_users_user_id_fkey" FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX admin_users_user_id_unique ON public.admin_users USING btree (user_id);
ALTER TABLE public.business_accounts ADD CONSTRAINT "business_accounts_owner_user_id_fkey" FOREIGN KEY (owner_user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.business_members ADD CONSTRAINT "business_members_business_account_id_fkey" FOREIGN KEY (business_account_id) REFERENCES public.business_accounts(id) ON DELETE CASCADE;
ALTER TABLE public.business_members ADD CONSTRAINT "business_members_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.identities ADD CONSTRAINT "identities_business_account_id_fkey" FOREIGN KEY (business_account_id) REFERENCES public.business_accounts(id) ON DELETE CASCADE;
ALTER TABLE public.identities ADD CONSTRAINT "identities_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.identity_profiles ADD CONSTRAINT "identity_profiles_created_by_user_id_fkey" FOREIGN KEY (created_by_user_id) REFERENCES auth.users(id);
ALTER TABLE public.identity_profiles ADD CONSTRAINT "identity_profiles_identity_id_fkey" FOREIGN KEY (identity_id) REFERENCES public.identities(id) ON DELETE CASCADE;
ALTER TABLE public.profiles ADD CONSTRAINT "profiles_active_identity_id_fkey" FOREIGN KEY (active_identity_id) REFERENCES public.identities(id);
ALTER TABLE public.profiles ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.store_follows ADD CONSTRAINT "store_follows_follower_id_fkey" FOREIGN KEY (follower_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.store_follows ADD CONSTRAINT "store_follows_store_owner_id_fkey" FOREIGN KEY (store_owner_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
CREATE UNIQUE INDEX store_follows_identity_unique ON public.store_follows USING btree (follower_identity_id, store_identity_id);
CREATE UNIQUE INDEX store_follows_identity_unique_idx ON public.store_follows USING btree (follower_identity_id, store_identity_id) WHERE ((follower_identity_id IS NOT NULL) AND (store_identity_id IS NOT NULL));
ALTER TABLE public.user_blocks ADD CONSTRAINT "user_blocks_blocked_id_fkey" FOREIGN KEY (blocked_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.user_blocks ADD CONSTRAINT "user_blocks_blocker_id_fkey" FOREIGN KEY (blocker_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
ALTER TABLE public.store_follows ADD CONSTRAINT "store_follows_check" CHECK ((follower_id <> store_owner_id));
CREATE INDEX idx_store_follows_follower_id ON public.store_follows USING btree (follower_id);
CREATE INDEX idx_store_follows_store_owner_id ON public.store_follows USING btree (store_owner_id);
CREATE INDEX store_follows_follower_identity_id_idx ON public.store_follows USING btree (follower_identity_id);
CREATE INDEX store_follows_store_identity_id_idx ON public.store_follows USING btree (store_identity_id);
CREATE OR REPLACE FUNCTION account_lifecycle_private.account_is_available(p_account_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
 SELECT EXISTS (
  SELECT 1
  FROM account_lifecycle_private.account_states AS s
  JOIN auth.users AS u ON u.id = s.account_user_id
  WHERE s.account_user_id = p_account_user_id
    AND s.state = 'active'
    AND s.revision > 0
    AND u.deleted_at IS NULL
    AND (u.banned_until IS NULL OR u.banned_until <= pg_catalog.statement_timestamp())
    AND (u.created_at IS NULL OR pg_catalog.isfinite(u.created_at))
 );
$function$;
ALTER FUNCTION account_lifecycle_private.account_is_available(uuid) OWNER TO "postgres";
REVOKE ALL ON FUNCTION account_lifecycle_private.account_is_available(uuid) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION account_lifecycle_private.account_is_available(uuid) TO "postgres";
RESET ROLE;
CREATE OR REPLACE FUNCTION auth.role()
 RETURNS text
 LANGUAGE sql
 STABLE
AS $function$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  )::text
$function$;
ALTER FUNCTION auth.role() OWNER TO "supabase_auth_admin";
REVOKE ALL ON FUNCTION auth.role() FROM PUBLIC;
SET ROLE "supabase_auth_admin";
GRANT EXECUTE ON FUNCTION auth.role() TO PUBLIC;
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT EXECUTE ON FUNCTION auth.role() TO "supabase_auth_admin";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT EXECUTE ON FUNCTION auth.role() TO "dashboard_user";
RESET ROLE;
CREATE OR REPLACE FUNCTION auth.uid()
 RETURNS uuid
 LANGUAGE sql
 STABLE
AS $function$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$function$;
ALTER FUNCTION auth.uid() OWNER TO "supabase_auth_admin";
REVOKE ALL ON FUNCTION auth.uid() FROM PUBLIC;
SET ROLE "supabase_auth_admin";
GRANT EXECUTE ON FUNCTION auth.uid() TO PUBLIC;
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT EXECUTE ON FUNCTION auth.uid() TO "supabase_auth_admin";
RESET ROLE;
SET ROLE "supabase_auth_admin";
GRANT EXECUTE ON FUNCTION auth.uid() TO "dashboard_user";
RESET ROLE;
CREATE OR REPLACE FUNCTION profile_location_private.lock_owner(p_expected_user_id uuid, p_expected_identity_id uuid)
 RETURNS public.identities
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
AS $function$
DECLARE v_active uuid; v_identity public.identities%ROWTYPE; v_business public.business_accounts%ROWTYPE; v_member public.business_members%ROWTYPE;
BEGIN
 -- Trusted caller only. Browser entry points first bind auth.uid(); service-only
 -- preparation is called after server Auth.getUser and still rechecks DB ownership.
 PERFORM profile_location_private.require_account(p_expected_user_id);
 SELECT p.active_identity_id INTO v_active FROM public.profiles p WHERE p.id=p_expected_user_id FOR UPDATE;
 IF NOT FOUND OR p_expected_identity_id IS NULL OR v_active IS DISTINCT FROM p_expected_identity_id THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_ACTOR_CHANGED' USING ERRCODE='42501'; END IF;
 SELECT i.* INTO v_identity FROM public.identities i WHERE i.id=v_active FOR UPDATE;
 IF NOT FOUND OR v_identity.status IS DISTINCT FROM 'active' THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF v_identity.type='private' THEN
  IF v_identity.user_id IS DISTINCT FROM p_expected_user_id OR v_identity.business_account_id IS NOT NULL THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_FORBIDDEN' USING ERRCODE='42501'; END IF;
 ELSIF v_identity.type='business' THEN
  SELECT b.* INTO v_business FROM public.business_accounts b WHERE b.id=v_identity.business_account_id FOR UPDATE;
  IF NOT FOUND OR v_business.owner_user_id IS DISTINCT FROM p_expected_user_id OR v_business.status IS DISTINCT FROM 'active' THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_FORBIDDEN' USING ERRCODE='42501'; END IF;
  SELECT m.* INTO v_member FROM public.business_members m
   WHERE m.business_account_id=v_business.id AND m.user_id=p_expected_user_id FOR UPDATE;
  IF NOT FOUND OR v_member.status IS DISTINCT FROM 'active' THEN
   RAISE EXCEPTION 'PROFILE_EDITOR_FORBIDDEN' USING ERRCODE='42501'; END IF;
 ELSE RAISE EXCEPTION 'PROFILE_EDITOR_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN v_identity;
END;
$function$;
ALTER FUNCTION profile_location_private.lock_owner(uuid,uuid) OWNER TO "postgres";
REVOKE ALL ON FUNCTION profile_location_private.lock_owner(uuid,uuid) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION profile_location_private.lock_owner(uuid,uuid) TO "postgres";
RESET ROLE;
CREATE OR REPLACE FUNCTION profile_location_private.require_account(p_user uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
 SET lock_timeout TO '2s'
AS $function$
DECLARE deleted_value timestamptz; banned_value timestamptz; created_value timestamptz; state_value text; revision_value bigint;
BEGIN
 IF p_user IS NULL THEN RAISE EXCEPTION 'PROFILE_EDITOR_AUTH_CHANGED' USING ERRCODE='42501'; END IF;
 -- Lock account availability before the profile/identity/business locks. A
 -- future closure must finish its Auth/state-only transition before content work.
 SELECT u.deleted_at,u.banned_until,u.created_at INTO deleted_value,banned_value,created_value
  FROM auth.users u WHERE u.id=p_user FOR SHARE;
 IF NOT FOUND OR deleted_value IS NOT NULL OR (banned_value IS NOT NULL AND banned_value>statement_timestamp())
  OR (created_value IS NOT NULL AND NOT isfinite(created_value)) THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_FORBIDDEN' USING ERRCODE='42501'; END IF;
 SELECT s.state,s.revision INTO state_value,revision_value FROM account_lifecycle_private.account_states s
  WHERE s.account_user_id=p_user FOR SHARE;
 IF NOT FOUND OR state_value IS DISTINCT FROM 'active' OR revision_value IS NULL OR revision_value<=0 THEN
  RAISE EXCEPTION 'PROFILE_EDITOR_FORBIDDEN' USING ERRCODE='42501'; END IF;
END;
$function$;
ALTER FUNCTION profile_location_private.require_account(uuid) OWNER TO "postgres";
REVOKE ALL ON FUNCTION profile_location_private.require_account(uuid) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION profile_location_private.require_account(uuid) TO "postgres";
RESET ROLE;
CREATE OR REPLACE FUNCTION provider_controls_private.is_own_provider(p_actor uuid, p_identity uuid, p_account uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
 SELECT p_actor=p_account OR EXISTS(SELECT 1 FROM public.identities i
 LEFT JOIN public.business_accounts b ON b.id=i.business_account_id
 WHERE i.id=p_identity AND ((i.type='private' AND i.user_id=p_actor)
 OR (i.type='business' AND (b.owner_user_id=p_actor OR EXISTS(SELECT 1 FROM public.business_members m
 WHERE m.business_account_id=i.business_account_id AND m.user_id=p_actor AND m.status='active')))));
$function$;
ALTER FUNCTION provider_controls_private.is_own_provider(uuid,uuid,uuid) OWNER TO "postgres";
REVOKE ALL ON FUNCTION provider_controls_private.is_own_provider(uuid,uuid,uuid) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION provider_controls_private.is_own_provider(uuid,uuid,uuid) TO "postgres";
RESET ROLE;
CREATE OR REPLACE FUNCTION provider_controls_private.lock_target(p_actor uuid, p_type text, p_id text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE identity_value uuid;business_value uuid;
BEGIN
 PERFORM provider_controls_private.validate_target(p_type,p_id);
 PERFORM 1 FROM public.profiles WHERE id=p_actor FOR KEY SHARE;
 CASE p_type
 WHEN 'listing' THEN SELECT identity_id INTO identity_value FROM public.listings WHERE id=p_id::bigint FOR SHARE;
 WHEN 'horse_offer' THEN SELECT identity_id INTO identity_value FROM public.horse_offers WHERE id=p_id::uuid FOR SHARE;
 WHEN 'service' THEN SELECT identity_id INTO identity_value FROM public.services WHERE id=p_id::uuid FOR SHARE;
 WHEN 'profile' THEN identity_value:=p_id::uuid;
 WHEN 'hidden_provider' THEN SELECT provider_identity_id INTO identity_value FROM provider_controls_private.hidden_providers
  WHERE viewer_user_id=p_actor AND provider_identity_id=p_id::uuid;
 ELSE NULL;
 END CASE;
 IF identity_value IS NOT NULL THEN
  SELECT business_account_id INTO business_value FROM public.identities WHERE id=identity_value FOR SHARE;
  IF business_value IS NOT NULL THEN PERFORM 1 FROM public.business_accounts WHERE id=business_value FOR SHARE;END IF;
 END IF;
END $function$;
ALTER FUNCTION provider_controls_private.lock_target(uuid,text,text) OWNER TO "postgres";
REVOKE ALL ON FUNCTION provider_controls_private.lock_target(uuid,text,text) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION provider_controls_private.lock_target(uuid,text,text) TO "postgres";
RESET ROLE;
CREATE OR REPLACE FUNCTION provider_controls_private.require_actor(p_expected_user_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE actor uuid:=auth.uid();
BEGIN
 IF actor IS NULL OR p_expected_user_id IS NULL OR actor<>p_expected_user_id
 OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=actor) THEN
  RAISE EXCEPTION 'provider_control_actor_mismatch' USING ERRCODE='42501';END IF;
 RETURN actor;
END $function$;
ALTER FUNCTION provider_controls_private.require_actor(uuid) OWNER TO "postgres";
REVOKE ALL ON FUNCTION provider_controls_private.require_actor(uuid) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION provider_controls_private.require_actor(uuid) TO "postgres";
RESET ROLE;
CREATE OR REPLACE FUNCTION provider_controls_private.resolve_target(p_actor uuid, p_type text, p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE identity_value uuid;account_value uuid;metadata jsonb;identity_active boolean;
BEGIN
 PERFORM provider_controls_private.validate_target(p_type,p_id);
 CASE p_type
 WHEN 'listing' THEN
  SELECT l.identity_id,l.user_id INTO identity_value,account_value FROM public.listings l
  JOIN public.identities i ON i.id=l.identity_id AND i.status='active'
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
  WHERE l.id=p_id::bigint AND l.status='active' AND (l.active_until IS NULL OR l.active_until>statement_timestamp());
 WHEN 'horse_offer' THEN
  SELECT h.identity_id,h.created_by_user_id INTO identity_value,account_value FROM public.horse_offers h
  JOIN public.identities i ON i.id=h.identity_id AND i.status='active'
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
  WHERE h.id=p_id::uuid AND horse_publication_private.is_public(h.id);
 WHEN 'service' THEN
  SELECT s.identity_id,CASE WHEN i.type='private' THEN i.user_id ELSE b.owner_user_id END
  INTO identity_value,account_value FROM public.services s JOIN public.identities i ON i.id=s.identity_id AND i.status='active'
  LEFT JOIN public.business_accounts b ON b.id=i.business_account_id
  WHERE s.id=p_id::uuid AND service_publication_private.is_public(s.id);
 WHEN 'profile' THEN
  SELECT i.id,CASE WHEN i.type='private' THEN i.user_id ELSE b.owner_user_id END
  INTO identity_value,account_value FROM public.identities i
  JOIN public.identity_profiles ip ON ip.identity_id=i.id
  LEFT JOIN public.business_accounts b ON b.id=i.business_account_id WHERE i.id=p_id::uuid AND i.status='active';
 WHEN 'hidden_provider' THEN
  SELECT i.id,CASE WHEN i.type='private' THEN i.user_id ELSE b.owner_user_id END
  INTO identity_value,account_value FROM provider_controls_private.hidden_providers h
  JOIN public.identities i ON i.id=h.provider_identity_id
  LEFT JOIN public.business_accounts b ON b.id=i.business_account_id
  WHERE h.viewer_user_id=p_actor AND h.provider_identity_id=p_id::uuid;
 WHEN 'blocked_account' THEN
  SELECT b.blocked_id INTO account_value FROM public.user_blocks b WHERE b.id=p_id::bigint AND b.blocker_id=p_actor;
  IF account_value IS NOT NULL THEN
   SELECT i.id INTO identity_value FROM public.identities i LEFT JOIN public.identity_profiles ip ON ip.identity_id=i.id
   WHERE i.type='private' AND i.user_id=account_value ORDER BY (i.status='active') DESC,ip.slug NULLS LAST,i.id LIMIT 1;
  END IF;
 WHEN 'conversation' THEN
  SELECT CASE WHEN c.buyer_id=p_actor THEN c.seller_identity_id ELSE c.buyer_identity_id END,
   CASE WHEN c.buyer_id=p_actor THEN c.seller_id ELSE c.buyer_id END INTO identity_value,account_value
  FROM public.conversations c WHERE c.id=p_id::bigint AND p_actor IN(c.buyer_id,c.seller_id)
  AND messaging_private_v2.exact_thread(c.id,p_actor,CASE WHEN c.buyer_id=p_actor THEN c.buyer_identity_id ELSE c.seller_identity_id END);
 END CASE;
 IF identity_value IS NULL AND account_value IS NULL THEN RETURN NULL;END IF;
 -- The caller's own block must remain readable for reconciliation and undo.
 -- An incoming block alone cannot reveal a formerly public content target.
 IF p_type NOT IN('hidden_provider','blocked_account','conversation') AND EXISTS(SELECT 1 FROM public.user_blocks b
 WHERE b.blocker_id=account_value AND b.blocked_id=p_actor)
 AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE b.blocker_id=p_actor AND b.blocked_id=account_value) THEN RETURN NULL;END IF;
 SELECT jsonb_build_object('identity_id',i.id,'display_name',left(coalesce(nullif(ip.display_name,''),nullif(i.display_name,''),'Selqiro'),200),
  'slug',CASE WHEN length(ip.slug)<=512 THEN ip.slug END,
  'avatar_url',CASE WHEN length(ip.avatar_url)<=2048 AND ip.avatar_url~'^(https?://|/api/)' THEN ip.avatar_url END,
  'identity_active',i.status='active') INTO metadata
 FROM public.identities i LEFT JOIN public.identity_profiles ip ON ip.identity_id=i.id WHERE i.id=identity_value;
 IF metadata IS NULL THEN metadata:=jsonb_build_object('identity_id',NULL,'display_name','Selqiro',
 'slug',NULL,'avatar_url',NULL,'identity_active',false);END IF;
 RETURN metadata||jsonb_build_object('account_id',account_value,'target_token',encode(sha256(convert_to(
  jsonb_build_array(p_actor,p_type,p_id,identity_value,account_value)::text,'UTF8')),'hex'));
END $function$;
ALTER FUNCTION provider_controls_private.resolve_target(uuid,text,text) OWNER TO "postgres";
REVOKE ALL ON FUNCTION provider_controls_private.resolve_target(uuid,text,text) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION provider_controls_private.resolve_target(uuid,text,text) TO "postgres";
RESET ROLE;
CREATE OR REPLACE FUNCTION provider_controls_private.validate_target(p_type text, p_id text)
 RETURNS void
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
BEGIN
 IF p_type IS NULL OR p_id IS NULL OR p_type NOT IN('listing','horse_offer','service','profile','hidden_provider','blocked_account','conversation') THEN
  RAISE EXCEPTION 'provider_control_target_invalid' USING ERRCODE='22023';END IF;
 IF p_type='listing' THEN
  IF p_id!~'^(0|[1-9][0-9]{0,18}|-[1-9][0-9]{0,18})$' THEN
   RAISE EXCEPTION 'provider_control_target_invalid' USING ERRCODE='22023';END IF;
  IF p_id::numeric NOT BETWEEN -9223372036854775808 AND 9223372036854775807 THEN
   RAISE EXCEPTION 'provider_control_target_invalid' USING ERRCODE='22023';END IF;
 ELSIF p_type IN('blocked_account','conversation') THEN
  IF p_id!~'^[1-9][0-9]{0,18}$' THEN RAISE EXCEPTION 'provider_control_target_invalid' USING ERRCODE='22023';END IF;
  IF p_id::numeric>9223372036854775807 THEN RAISE EXCEPTION 'provider_control_target_invalid' USING ERRCODE='22023';END IF;
 ELSIF p_id!~'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  OR p_id='00000000-0000-0000-0000-000000000000' THEN
  RAISE EXCEPTION 'provider_control_target_invalid' USING ERRCODE='22023';END IF;
END $function$;
ALTER FUNCTION provider_controls_private.validate_target(text,text) OWNER TO "postgres";
REVOKE ALL ON FUNCTION provider_controls_private.validate_target(text,text) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION provider_controls_private.validate_target(text,text) TO "postgres";
RESET ROLE;
CREATE OR REPLACE FUNCTION public.admin_dashboard_stats()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not is_admin() then
    raise exception 'not allowed';
  end if;

  return jsonb_build_object(
    'users', (
      select count(*) from profiles
    ),
    'identities', (
      select count(*) from identity_profiles
    ),
    'listings', (
      select count(*) from listings
    ),
    'openReports', (
      select count(*) from reports where status = 'open'
    ),
    'blocks', (
      select count(*) from user_blocks
    ),
    'follows', (
      select count(*) from store_follows
    )
  );
end;
$function$;
ALTER FUNCTION public.admin_dashboard_stats() OWNER TO "postgres";
REVOKE ALL ON FUNCTION public.admin_dashboard_stats() FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.admin_dashboard_stats() TO PUBLIC;
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.admin_dashboard_stats() TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.admin_dashboard_stats() TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.admin_dashboard_stats() TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.admin_dashboard_stats() TO "service_role";
RESET ROLE;
CREATE OR REPLACE FUNCTION public.admin_identities_list()
 RETURNS TABLE(identity_id uuid, display_name text, slug text, owner_user_id uuid, owner_email text, listings_count bigint, followers_count bigint, reports_count bigint, created_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not is_admin() then
    raise exception 'not allowed';
  end if;

  return query
  select
    ip.identity_id,
    ip.display_name::text,
    ip.slug::text,
    ip.created_by_user_id as owner_user_id,
    p.email::text as owner_email,
    (
      select count(*)
      from listings l
      where l.identity_id = ip.identity_id
    ) as listings_count,
    (
      select count(*)
      from store_follows sf
      where sf.store_identity_id = ip.identity_id
    ) as followers_count,
    (
      select count(*)
      from reports r
      where r.reported_user_id = ip.created_by_user_id
    ) as reports_count,
    ip.created_at
  from identity_profiles ip
  left join profiles p
    on p.id = ip.created_by_user_id
  order by ip.created_at desc;
end;
$function$;
ALTER FUNCTION public.admin_identities_list() OWNER TO "postgres";
REVOKE ALL ON FUNCTION public.admin_identities_list() FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.admin_identities_list() TO PUBLIC;
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.admin_identities_list() TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.admin_identities_list() TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.admin_identities_list() TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.admin_identities_list() TO "service_role";
RESET ROLE;
CREATE OR REPLACE FUNCTION public.current_user_has_identity_access(p_identity_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
  select
    auth.uid() is not null
    and exists (
      select 1
      from public.identities identity
      where identity.id = p_identity_id
        and identity.status = 'active'
        and (
          (
            identity.type = 'private'
            and identity.user_id = auth.uid()
          )
          or
          (
            identity.type = 'business'
            and exists (
              select 1
              from public.business_members member
              where member.business_account_id =
                identity.business_account_id
                and member.user_id = auth.uid()
                and member.status = 'active'
            )
          )
        )
    );
$function$;
ALTER FUNCTION public.current_user_has_identity_access(uuid) OWNER TO "postgres";
REVOKE ALL ON FUNCTION public.current_user_has_identity_access(uuid) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.current_user_has_identity_access(uuid) TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.current_user_has_identity_access(uuid) TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.current_user_has_identity_access(uuid) TO "service_role";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.current_user_has_identity_access(uuid) TO "selqiro_listing_price_writer_v1";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.current_user_has_identity_access(uuid) TO "selqiro_listing_final_writer_v1";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.current_user_has_identity_access(uuid) TO "selqiro_listing_contact_writer_v1";
RESET ROLE;
CREATE OR REPLACE FUNCTION public.get_identity_store_follow_status_v2(p_follower_identity_id uuid, p_store_identity_id uuid)
 RETURNS TABLE(is_following boolean, followers_count bigint)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select
    exists (
      select 1
      from store_follows sf
      where sf.follower_identity_id = p_follower_identity_id
        and sf.store_identity_id = p_store_identity_id
    ) as is_following,
    (
      select count(*)
      from store_follows sf
      where sf.store_identity_id = p_store_identity_id
    ) as followers_count;
$function$;
ALTER FUNCTION public.get_identity_store_follow_status_v2(uuid,uuid) OWNER TO "postgres";
REVOKE ALL ON FUNCTION public.get_identity_store_follow_status_v2(uuid,uuid) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_identity_store_follow_status_v2(uuid,uuid) TO PUBLIC;
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_identity_store_follow_status_v2(uuid,uuid) TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_identity_store_follow_status_v2(uuid,uuid) TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_identity_store_follow_status_v2(uuid,uuid) TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_identity_store_follow_status_v2(uuid,uuid) TO "service_role";
RESET ROLE;
CREATE OR REPLACE FUNCTION public.get_my_active_identity_profile()
 RETURNS TABLE(id uuid, identity_id uuid, display_name text, slug text, bio text, avatar_url text, banner_url text, banner_dominant_color text)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
AS $function$
 SELECT ip.id,ip.identity_id,ip.display_name,ip.slug,ip.bio,profile_media_private.slot_url(ip.identity_id,'avatar'),profile_media_private.slot_url(ip.identity_id,'cover'),ip.banner_dominant_color
 FROM public.profiles p JOIN public.identity_profiles ip ON ip.identity_id=p.active_identity_id
 WHERE p.id=auth.uid() AND public.user_has_identity_access_v2(auth.uid(),p.active_identity_id)
 LIMIT 1;
$function$;
ALTER FUNCTION public.get_my_active_identity_profile() OWNER TO "postgres";
REVOKE ALL ON FUNCTION public.get_my_active_identity_profile() FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_my_active_identity_profile() TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_my_active_identity_profile() TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_my_active_identity_profile() TO "service_role";
RESET ROLE;
CREATE OR REPLACE FUNCTION public.get_my_identities()
 RETURNS TABLE(id uuid, type text, display_name text, avatar_url text, business_account_id uuid, role text, is_active boolean, slug text)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select
    i.id,
    i.type,
    i.display_name,
    profile_media_private.slot_url(i.id,'avatar'),
    i.business_account_id,
    null::text as role,
    true as is_active,
    ip.slug
  from identities i
  left join identity_profiles ip
    on ip.identity_id = i.id
  where i.type = 'private'
    and i.user_id = auth.uid()
    and i.status = 'active'

  union all

  select
    i.id,
    i.type,
    i.display_name,
    profile_media_private.slot_url(i.id,'avatar'),
    i.business_account_id,
    bm.role,
    true as is_active,
    ip.slug
  from identities i
  join business_members bm
    on bm.business_account_id = i.business_account_id
  left join identity_profiles ip
    on ip.identity_id = i.id
  where i.type = 'business'
    and bm.user_id = auth.uid()
    and bm.status = 'active'
    and i.status = 'active';
$function$;
ALTER FUNCTION public.get_my_identities() OWNER TO "postgres";
REVOKE ALL ON FUNCTION public.get_my_identities() FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_my_identities() TO PUBLIC;
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_my_identities() TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_my_identities() TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_my_identities() TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_my_identities() TO "service_role";
RESET ROLE;
CREATE OR REPLACE FUNCTION public.get_store_by_slug(store_slug_input text)
 RETURNS TABLE(identity_profile_id uuid, identity_id uuid, identity_type text, business_account_id uuid, display_name text, slug text, bio text, avatar_url text, banner_url text, banner_dominant_color text, contact_phone text, contact_email text, website_url text, address_text text, city text, country text, lat double precision, lng double precision, location_visibility text, legacy_user_id uuid, is_premium boolean)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'auth', 'pg_temp'
AS $function$
 WITH selected AS MATERIALIZED(
  SELECT ip.id identity_profile_id,i.id identity_id,i.type identity_type,i.business_account_id,
   ip.display_name,ip.slug,coalesce(ip.bio,p.bio) bio,profile_media_private.slot_url(i.id,'avatar') avatar_url,
   profile_media_private.slot_url(i.id,'cover') banner_url,coalesce(ip.banner_dominant_color,p.banner_dominant_color) banner_dominant_color,
   ip.contact_phone,ip.contact_email,ip.website_url,ip.address_text,ip.city,ip.country,
   ip.lat,ip.lng,ip.location_visibility,i.user_id legacy_user_id,coalesce(p.is_premium,false) is_premium,
   CASE WHEN i.type='private' THEN i.user_id ELSE business.owner_user_id END block_account_id,
   i.status identity_status,business.status business_status
  FROM public.identity_profiles ip JOIN public.identities i ON i.id=ip.identity_id
  LEFT JOIN public.profiles p ON p.id=i.user_id
  LEFT JOIN public.business_accounts business ON business.id=i.business_account_id
  WHERE ip.slug=store_slug_input OR p.store_slug=store_slug_input
  ORDER BY CASE WHEN ip.slug=store_slug_input THEN 0 ELSE 1 END LIMIT 1
 )
 SELECT s.identity_profile_id,s.identity_id,s.identity_type,s.business_account_id,s.display_name,s.slug,s.bio,
 s.avatar_url,s.banner_url,s.banner_dominant_color,s.contact_phone,s.contact_email,s.website_url,
 CASE WHEN s.identity_type='business' AND s.location_visibility='exact' THEN s.address_text ELSE NULL END,
 CASE WHEN s.location_visibility IN('city','exact') THEN s.city ELSE NULL END,
 CASE WHEN s.location_visibility IN('city','exact') THEN s.country ELSE NULL END,
 CASE WHEN s.identity_type='business' AND s.location_visibility='exact' THEN s.lat ELSE NULL END,
 CASE WHEN s.identity_type='business' AND s.location_visibility='exact' THEN s.lng ELSE NULL END,
 CASE WHEN s.identity_type='business' AND s.location_visibility='exact' THEN 'exact'
      WHEN s.location_visibility IN('city','exact') THEN 'city' ELSE 'hidden' END,
 s.legacy_user_id,s.is_premium FROM selected s
 WHERE s.identity_type IN ('private','business')
 AND account_lifecycle_private.account_is_available(s.block_account_id)
 AND s.identity_status='active' AND (s.identity_type='private' OR s.business_status='active')
 AND NOT EXISTS(SELECT 1 FROM public.user_blocks b WHERE auth.uid() IS NOT NULL
 AND ((b.blocker_id=auth.uid() AND b.blocked_id=s.block_account_id)
 OR (b.blocked_id=auth.uid() AND b.blocker_id=s.block_account_id)));
$function$;
ALTER FUNCTION public.get_store_by_slug(text) OWNER TO "postgres";
REVOKE ALL ON FUNCTION public.get_store_by_slug(text) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_store_by_slug(text) TO PUBLIC;
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_store_by_slug(text) TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_store_by_slug(text) TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_store_by_slug(text) TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_store_by_slug(text) TO "service_role";
RESET ROLE;
CREATE OR REPLACE FUNCTION public.get_store_follow_state_identity(p_follower_identity_id uuid, p_store_identity_id uuid)
 RETURNS TABLE(is_following boolean, followers_count bigint)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select
    exists (
      select 1
      from store_follows sf
      where sf.follower_identity_id = p_follower_identity_id
        and sf.store_identity_id = p_store_identity_id
    ) as is_following,
    (
      select count(*)
      from store_follows sf
      where sf.store_identity_id = p_store_identity_id
    ) as followers_count;
$function$;
ALTER FUNCTION public.get_store_follow_state_identity(uuid,uuid) OWNER TO "postgres";
REVOKE ALL ON FUNCTION public.get_store_follow_state_identity(uuid,uuid) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_store_follow_state_identity(uuid,uuid) TO PUBLIC;
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_store_follow_state_identity(uuid,uuid) TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_store_follow_state_identity(uuid,uuid) TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_store_follow_state_identity(uuid,uuid) TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_store_follow_state_identity(uuid,uuid) TO "service_role";
RESET ROLE;
CREATE OR REPLACE FUNCTION public.get_store_follow_state_identity(p_store_identity_id uuid)
 RETURNS TABLE(is_following boolean, followers_count bigint)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with me as (
    select active_identity_id
    from profiles
    where id = auth.uid()
    limit 1
  )
  select
    exists (
      select 1
      from store_follows sf, me
      where sf.follower_identity_id = me.active_identity_id
        and sf.store_identity_id = p_store_identity_id
    ) as is_following,
    (
      select count(*)
      from store_follows sf
      where sf.store_identity_id = p_store_identity_id
    ) as followers_count;
$function$;
ALTER FUNCTION public.get_store_follow_state_identity(uuid) OWNER TO "postgres";
REVOKE ALL ON FUNCTION public.get_store_follow_state_identity(uuid) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_store_follow_state_identity(uuid) TO PUBLIC;
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_store_follow_state_identity(uuid) TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_store_follow_state_identity(uuid) TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_store_follow_state_identity(uuid) TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.get_store_follow_state_identity(uuid) TO "service_role";
RESET ROLE;
CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1
    from admin_users au
    where au.user_id = auth.uid()
      and au.is_active = true
  );
$function$;
ALTER FUNCTION public.is_admin() OWNER TO "postgres";
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.is_admin() TO PUBLIC;
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.is_admin() TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.is_admin() TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.is_admin() TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.is_admin() TO "service_role";
RESET ROLE;
CREATE OR REPLACE FUNCTION public.require_my_active_identity_v2()
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_active_identity_id uuid;
begin
  if v_user_id is null then
    raise exception
      'Authentication is required.'
      using errcode = '42501';
  end if;

  select profile.active_identity_id
  into v_active_identity_id
  from public.profiles profile
  where profile.id = v_user_id;

  if v_active_identity_id is null then
    raise exception
      'Active identity is missing.'
      using errcode = '22023';
  end if;

  if not public.current_user_has_identity_access(
    v_active_identity_id
  ) then
    raise exception
      'The active identity does not belong to the authenticated user.'
      using errcode = '42501';
  end if;

  return v_active_identity_id;
end;
$function$;
ALTER FUNCTION public.require_my_active_identity_v2() OWNER TO "postgres";
REVOKE ALL ON FUNCTION public.require_my_active_identity_v2() FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.require_my_active_identity_v2() TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.require_my_active_identity_v2() TO "service_role";
RESET ROLE;
CREATE OR REPLACE FUNCTION public.set_my_active_identity_v2(p_identity_id uuid)
 RETURNS TABLE(identity_id uuid, identity_type text, display_name text, avatar_url text, slug text, changed boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
declare
  v_user_id uuid := auth.uid();

  v_previous_identity_id uuid;
  v_identity_type text;
  v_display_name text;
  v_avatar_url text;
  v_slug text;
begin
  if v_user_id is null then
    raise exception
      'Authentication is required.'
      using errcode = '42501';
  end if;

  if p_identity_id is null then
    raise exception
      'Identity ID is required.'
      using errcode = '22023';
  end if;

  /*
   * The target must be an existing active identity.
   */
  select
    i.type::text,
    i.display_name,
    profile_media_private.slot_url(i.id,'avatar'),
    ip.slug
  into
    v_identity_type,
    v_display_name,
    v_avatar_url,
    v_slug
  from public.identities i
  left join public.identity_profiles ip
    on ip.identity_id = i.id
  where i.id = p_identity_id
    and i.status = 'active';

  if not found then
    raise exception
      'The selected identity does not exist or is inactive.'
      using errcode = '22023';
  end if;

  /*
   * Private ownership or active business membership
   * must be valid for the authenticated user.
   */
  if not coalesce(
    public.current_user_has_identity_access(
      p_identity_id
    ),
    false
  ) then
    raise exception
      'The selected identity is not accessible to the authenticated user.'
      using errcode = '42501';
  end if;

  /*
   * Lock the user's profile so concurrent switches are
   * serialized.
   */
  select profile.active_identity_id
  into v_previous_identity_id
  from public.profiles profile
  where profile.id = v_user_id
  for update;

  if not found then
    raise exception
      'The authenticated user profile does not exist.'
      using errcode = '22023';
  end if;

  if v_previous_identity_id
    is distinct from p_identity_id
  then
    update public.profiles
    set active_identity_id = p_identity_id
    where id = v_user_id;
  end if;

  return query
  select
    p_identity_id,
    v_identity_type,
    v_display_name,
    v_avatar_url,
    v_slug,
    (
      v_previous_identity_id
      is distinct from p_identity_id
    );
end;
$function$;
ALTER FUNCTION public.set_my_active_identity_v2(uuid) OWNER TO "postgres";
REVOKE ALL ON FUNCTION public.set_my_active_identity_v2(uuid) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.set_my_active_identity_v2(uuid) TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.set_my_active_identity_v2(uuid) TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.set_my_active_identity_v2(uuid) TO "service_role";
RESET ROLE;
CREATE OR REPLACE FUNCTION public.toggle_store_follow_identity(p_store_identity_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_follower_identity_id uuid;
  v_store_owner_id uuid;
  v_exists boolean;
begin
  select active_identity_id
  into v_follower_identity_id
  from profiles
  where id = v_user_id;

  select created_by_user_id
  into v_store_owner_id
  from identity_profiles
  where identity_id = p_store_identity_id
  limit 1;

  if v_user_id is null or v_follower_identity_id is null or p_store_identity_id is null or v_store_owner_id is null then
    raise exception 'missing follow identity data';
  end if;

  if v_follower_identity_id = p_store_identity_id then
    raise exception 'cannot follow own store';
  end if;

  select exists (
    select 1
    from store_follows
    where follower_identity_id = v_follower_identity_id
      and store_identity_id = p_store_identity_id
  )
  into v_exists;

  if v_exists then
    delete from store_follows
    where follower_identity_id = v_follower_identity_id
      and store_identity_id = p_store_identity_id;

    return false;
  end if;

  insert into store_follows (
    follower_id,
    store_owner_id,
    follower_identity_id,
    store_identity_id
  )
  values (
    v_user_id,
    v_store_owner_id,
    v_follower_identity_id,
    p_store_identity_id
  );

  return true;
end;
$function$;
ALTER FUNCTION public.toggle_store_follow_identity(uuid) OWNER TO "postgres";
REVOKE ALL ON FUNCTION public.toggle_store_follow_identity(uuid) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.toggle_store_follow_identity(uuid) TO PUBLIC;
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.toggle_store_follow_identity(uuid) TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.toggle_store_follow_identity(uuid) TO "anon";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.toggle_store_follow_identity(uuid) TO "authenticated";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.toggle_store_follow_identity(uuid) TO "service_role";
RESET ROLE;
CREATE OR REPLACE FUNCTION public.user_has_identity_access_v2(p_user_id uuid, p_identity_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
  select
    p_user_id is not null
    and p_identity_id is not null
    and exists (
      select 1
      from public.identities identity
      where identity.id =
        p_identity_id
        and identity.status =
          'active'
        and (
          (
            identity.type =
              'private'
            and identity.user_id =
              p_user_id
          )
          or
          (
            identity.type =
              'business'
            and exists (
              select 1
              from public.business_members member
              where member.business_account_id =
                identity.business_account_id
                and member.user_id =
                  p_user_id
                and member.status =
                  'active'
            )
          )
        )
    );
$function$;
ALTER FUNCTION public.user_has_identity_access_v2(uuid,uuid) OWNER TO "postgres";
REVOKE ALL ON FUNCTION public.user_has_identity_access_v2(uuid,uuid) FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.user_has_identity_access_v2(uuid,uuid) TO "postgres";
RESET ROLE;
CREATE OR REPLACE FUNCTION public.validate_profile_active_identity_v2()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth', 'pg_temp'
AS $function$
declare
  v_user_id uuid := auth.uid();
  v_jwt_role text := coalesce(auth.role(), '');
begin
  if new.active_identity_id
    is not distinct from old.active_identity_id
  then
    return new;
  end if;

  /*
   * SQL Editor, postgres and trusted backend jobs may
   * operate without an end-user JWT.
   *
   * Anonymous or authenticated JWT requests without a
   * user ID must never bypass the identity check.
   */
  if v_user_id is null then
    if v_jwt_role in ('anon', 'authenticated') then
      raise exception
        'Authentication is required to change active identity.'
        using errcode = '42501';
    end if;

    return new;
  end if;

  if new.id is distinct from v_user_id then
    raise exception
      'A user can change only their own active identity.'
      using errcode = '42501';
  end if;

  if new.active_identity_id is null then
    raise exception
      'Active identity cannot be empty.'
      using errcode = '22023';
  end if;

  if not coalesce(
    public.current_user_has_identity_access(
      new.active_identity_id
    ),
    false
  ) then
    raise exception
      'The selected identity is not accessible to the authenticated user.'
      using errcode = '42501';
  end if;

  return new;
end;
$function$;
ALTER FUNCTION public.validate_profile_active_identity_v2() OWNER TO "postgres";
REVOKE ALL ON FUNCTION public.validate_profile_active_identity_v2() FROM PUBLIC;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.validate_profile_active_identity_v2() TO "postgres";
RESET ROLE;
SET ROLE "postgres";
GRANT EXECUTE ON FUNCTION public.validate_profile_active_identity_v2() TO "service_role";
RESET ROLE;
CREATE POLICY "Users can create own follows" ON public.store_follows AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ((auth.uid() = follower_id));
CREATE POLICY "Users can delete own follows" ON public.store_follows AS PERMISSIVE FOR DELETE TO "authenticated" USING ((auth.uid() = follower_id));
CREATE POLICY "Users can follow stores" ON public.store_follows AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (((auth.uid() = follower_id) AND (follower_id <> store_owner_id)));
CREATE POLICY "Users can unfollow stores" ON public.store_follows AS PERMISSIVE FOR DELETE TO "authenticated" USING ((auth.uid() = follower_id));
CREATE POLICY "Users can view their own store follows" ON public.store_follows AS PERMISSIVE FOR SELECT TO "authenticated" USING (((auth.uid() = follower_id) OR (auth.uid() = store_owner_id)));
CREATE TRIGGER validate_profile_active_identity_before_write BEFORE UPDATE OF active_identity_id ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.validate_profile_active_identity_v2();
SET check_function_bodies=on;

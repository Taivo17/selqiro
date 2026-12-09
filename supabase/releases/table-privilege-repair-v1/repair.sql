-- Only these observed grants are removed. SELECT and all DML, column grants,
-- service roles and writer roles are preserved by the exact catalog guards.
REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN
 ON TABLE public.listings, public.listing_images, public.user_blocks
 FROM anon, authenticated RESTRICT;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
 REVOKE TRUNCATE, TRIGGER, REFERENCES, MAINTAIN ON TABLES
 FROM anon, authenticated RESTRICT;

-- supabase_admin defaults are provider-managed and deliberately unchanged.

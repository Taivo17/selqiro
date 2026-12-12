-- Synthetic local-only provider surface. The two policy expressions and bucket
-- limits match accepted production evidence; the provider source gate is a
-- deliberate fixture switch, not a replacement production implementation.
CREATE ROLE supabase_storage_admin NOLOGIN NOBYPASSRLS;
CREATE SCHEMA storage AUTHORIZATION supabase_storage_admin;
GRANT USAGE ON SCHEMA storage TO postgres,anon,authenticated,service_role;
CREATE TABLE storage.buckets(id text PRIMARY KEY,public boolean NOT NULL,file_size_limit bigint,allowed_mime_types text[]);
CREATE TABLE storage.objects(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),bucket_id text NOT NULL,name text NOT NULL,UNIQUE(bucket_id,name));
ALTER TABLE storage.objects OWNER TO supabase_storage_admin;
ALTER TABLE storage.buckets OWNER TO supabase_storage_admin;
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
ALTER TABLE storage.buckets ENABLE ROW LEVEL SECURITY;
GRANT ALL ON storage.objects,storage.buckets TO postgres,service_role;
GRANT SELECT,INSERT,UPDATE,DELETE ON storage.objects TO anon,authenticated;
GRANT supabase_storage_admin TO postgres;
INSERT INTO storage.buckets VALUES('listing-publication-private',false,26214400,ARRAY['application/octet-stream','image/webp']);
CREATE FUNCTION public.listing_source_part_allowed_hosted_v1(text,text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT current_setting('fixture.source_gate',true)='allow' AND $1='listing-publication-private' AND $2 LIKE 'v1/%/source.upload';
$fn$;
CREATE POLICY listing_hosted_multipart_operation_fence ON storage.objects AS RESTRICTIVE FOR ALL TO authenticated,anon
 USING(bucket_id<>'listing-publication-private' OR public.listing_source_part_allowed_hosted_v1(bucket_id,name))
 WITH CHECK(bucket_id<>'listing-publication-private' OR public.listing_source_part_allowed_hosted_v1(bucket_id,name));
CREATE POLICY listing_hosted_multipart_source_part ON storage.objects FOR ALL TO authenticated
 USING(bucket_id='listing-publication-private' AND public.listing_source_part_allowed_hosted_v1(bucket_id,name))
 WITH CHECK(bucket_id='listing-publication-private' AND public.listing_source_part_allowed_hosted_v1(bucket_id,name));
-- This broad fixture grant proves the additional restrictive namespace fence
-- remains effective even if an unrelated permissive policy also exists.
CREATE POLICY fixture_other_public ON storage.objects FOR ALL TO anon,authenticated USING(true) WITH CHECK(true);

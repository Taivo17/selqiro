-- Reference targets for NEW metadata capture only. No semantic production baseline
-- is inferred from these deliberately minimal parent tables. Domain suites load
-- actual retained writers independently before executing the new wrappers.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN;
CREATE SCHEMA auth;
CREATE SCHEMA listing_publication_private;
CREATE SCHEMA service_publication_private;
CREATE SCHEMA jobs_private;
CREATE TABLE auth.users(id uuid PRIMARY KEY);
CREATE TABLE public.identities(id uuid PRIMARY KEY);
CREATE TABLE public.listings(id bigint PRIMARY KEY,country text,city text,listing_lat double precision,listing_lng double precision);
CREATE TABLE public.services(id uuid PRIMARY KEY,country text,city text,service_lat double precision,service_lng double precision);
CREATE TABLE public.jobs(id uuid PRIMARY KEY,country_code text,city text,location_label text);
CREATE TABLE listing_publication_private.attempts(id uuid PRIMARY KEY);
CREATE TABLE listing_publication_private.publications(attempt_id uuid PRIMARY KEY,listing_id bigint);
CREATE TABLE service_publication_private.commands(attempt_id uuid PRIMARY KEY,state text);
CREATE TABLE jobs_private.requests(actor_user_id uuid,request_key uuid,identity_id uuid,operation text,request jsonb,request_hash bytea,result jsonb);

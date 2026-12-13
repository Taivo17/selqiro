-- A removal receipt is a separate irreversible state. Archived, sold and closed
-- remain ordinary lifecycle choices. Canonical rows are retained for immutable
-- publication/communication lineage; every live read and edit is fenced below.
CREATE SCHEMA owner_content_removal_private;
REVOKE ALL ON SCHEMA owner_content_removal_private FROM PUBLIC,anon,authenticated,service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA owner_content_removal_private REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
CREATE TABLE owner_content_removal_private.receipts (
 actor_user_id uuid NOT NULL,identity_id uuid NOT NULL,
 content_type text NOT NULL CHECK(content_type IN('horse_offer','service','job')),
 content_id uuid NOT NULL,expected_revision bigint NOT NULL CHECK(expected_revision>0),
 request_key uuid NOT NULL,retained_files integer NOT NULL DEFAULT 0 CHECK(retained_files>=0),
 removed_at timestamptz NOT NULL DEFAULT clock_timestamp() CHECK(isfinite(removed_at)),
 PRIMARY KEY(actor_user_id,request_key),UNIQUE(content_type,content_id)
);
ALTER TABLE owner_content_removal_private.receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON owner_content_removal_private.receipts FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION owner_content_removal_private.is_removed(p_type text,p_id uuid) RETURNS boolean
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT EXISTS(SELECT 1 FROM owner_content_removal_private.receipts WHERE content_type=p_type AND content_id=p_id);
$fn$;
CREATE FUNCTION owner_content_removal_private.require_actor(p_user uuid,p_identity uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
BEGIN
 IF auth.role() IS DISTINCT FROM 'authenticated' OR auth.uid() IS DISTINCT FROM p_user OR p_user IS NULL THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_FORBIDDEN' USING ERRCODE='42501'; END IF;
 PERFORM profile_location_private.lock_owner(p_user,p_identity);
END;
$fn$;
CREATE FUNCTION owner_content_removal_private.valid_command(p_user uuid,p_identity uuid,p_type text,p_id uuid,p_revision bigint,p_request uuid)
RETURNS void LANGUAGE plpgsql IMMUTABLE SET search_path=pg_catalog AS $fn$
BEGIN
 IF p_type IS NULL OR p_type NOT IN('horse_offer','service','job') OR p_revision IS NULL OR p_revision<1
  OR p_user IS NULL OR p_identity IS NULL OR p_id IS NULL OR p_request IS NULL
  OR EXISTS(SELECT 1 FROM unnest(ARRAY[p_user,p_identity,p_id,p_request]) v
   WHERE v='00000000-0000-0000-0000-000000000000'::uuid) THEN
  RAISE EXCEPTION 'OWNER_REMOVAL_INPUT' USING ERRCODE='22023'; END IF;
END;
$fn$;
CREATE FUNCTION owner_content_removal_private.protect_receipt() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $fn$
BEGIN RAISE EXCEPTION 'OWNER_REMOVAL_RECEIPT_IMMUTABLE' USING ERRCODE='55000'; END;
$fn$;
CREATE TRIGGER owner_removal_receipt_immutable BEFORE UPDATE OR DELETE ON owner_content_removal_private.receipts
FOR EACH ROW EXECUTE FUNCTION owner_content_removal_private.protect_receipt();

-- Args: canonical content type, NEW column containing its UUID. This catches
-- existing write paths as well as future ones, including publication commands
-- and adding new photo memberships. Cleanup DELETE remains allowed.
CREATE FUNCTION owner_content_removal_private.reject_removed_write() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE target uuid;
BEGIN
 target:=(to_jsonb(NEW)->>TG_ARGV[1])::uuid;
 -- References and canonical writes serialize on the same row as removal.
 -- A fresh VOLATILE snapshot after that lock observes a removal committed while
 -- this statement was waiting; a statement-start snapshot would permit revival.
 IF target IS NOT NULL THEN
  CASE TG_ARGV[0]
   WHEN 'service' THEN PERFORM 1 FROM public.services WHERE id=target FOR UPDATE;
   WHEN 'horse_offer' THEN PERFORM 1 FROM public.horse_offers WHERE id=target FOR UPDATE;
   WHEN 'job' THEN PERFORM 1 FROM public.jobs WHERE id=target FOR UPDATE;
   ELSE RAISE EXCEPTION 'OWNER_REMOVAL_FENCE_INVALID' USING ERRCODE='55000';
  END CASE;
 END IF;
 IF target IS NOT NULL AND owner_content_removal_private.is_removed(TG_ARGV[0],target) THEN
  RAISE EXCEPTION 'OWNER_CONTENT_REMOVED' USING ERRCODE='40001'; END IF;
 RETURN NEW;
END;
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA owner_content_removal_private FROM PUBLIC,anon,authenticated,service_role;
GRANT USAGE ON SCHEMA owner_content_removal_private TO selqiro_listing_final_writer_v1;
GRANT EXECUTE ON FUNCTION owner_content_removal_private.is_removed(text,uuid) TO selqiro_listing_final_writer_v1;

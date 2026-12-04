-- Hosted logical deletion of completed uploads from deleted ordinary listings.
-- No Storage-table write, hidden-volume claim, auxiliary receipt or quota change.
CREATE TABLE listing_publication_private.terminal_web_cleanup_receipts_v1 (
 object_id uuid PRIMARY KEY REFERENCES listing_publication_private.objects(id) ON DELETE RESTRICT,
 session_id uuid NOT NULL UNIQUE REFERENCES listing_publication_private.multipart_sessions(id) ON DELETE RESTRICT,
 work_key uuid NOT NULL,
 actor_user_id uuid NOT NULL,
 identity_id uuid NOT NULL,
 origin_attempt_id uuid NOT NULL REFERENCES listing_publication_private.attempts(id) ON DELETE RESTRICT,
 root_attempt_id uuid NOT NULL REFERENCES listing_publication_private.publications(attempt_id) ON DELETE RESTRICT,
 storage_object_id uuid NOT NULL,
 storage_version text NOT NULL,
 deleted_at timestamptz NOT NULL,
 recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 CHECK(work_key<>'00000000-0000-0000-0000-000000000000'::uuid),
 CHECK(storage_version ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
 CHECK(recorded_at>=deleted_at)
);
ALTER TABLE listing_publication_private.terminal_web_cleanup_receipts_v1 ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON listing_publication_private.terminal_web_cleanup_receipts_v1 FROM PUBLIC,anon,authenticated,service_role;

-- The protected deletion tombstone and retained origin authorize this class.
-- These authoritative reads run as the existing private schema owner. RLS-hidden
-- public content cannot accidentally look deleted to the ledger writer.
CREATE FUNCTION listing_publication_private.terminal_upload_lineage_v1(p_object uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $f$
 SELECT coalesce((SELECT a.state='deleted' AND a.closed_at IS NOT NULL
  AND root.state='deleted' AND root.closed_at IS NOT NULL AND root.identity_id=a.identity_id
  AND p.state='deleting' AND p.deleted_at IS NOT NULL AND p.published_at IS NOT NULL
  AND p.confirmation_sha256 ~ '^[0-9a-f]{64}$'
  AND NOT EXISTS(SELECT 1 FROM public.listings l WHERE l.id=p.listing_id)
  AND NOT EXISTS(SELECT 1 FROM public.listing_images i WHERE i.listing_id=p.listing_id
   OR i.original_url='/api/v2/listing-media/'||a.id::text||'/'||s.ordinal::text
   OR i.medium_url='/api/v2/listing-media/'||a.id::text||'/'||s.ordinal::text
   OR i.thumb_url='/api/v2/listing-media/'||a.id::text||'/'||s.ordinal::text)
  AND NOT EXISTS(SELECT 1 FROM service_publication_private.commands c WHERE c.attempt_id IN(a.id,root.id))
  AND NOT EXISTS(SELECT 1 FROM horse_publication_private.commands c WHERE c.attempt_id IN(a.id,root.id))
  AND o.dispatch_key IS NULL AND o.dispatch_recorded_at IS NULL
  AND o.bucket_id='listing-publication-private'
  AND o.object_path='v1/'||a.id::text||'/'||s.id::text||
   CASE o.kind WHEN 'source' THEN '/source.upload' WHEN 'web' THEN '/web-v1.webp' END
  AND ((o.kind='source' AND q.reason='published_source') OR (o.kind='web' AND q.reason='terminal_delete'))
  AND q.bucket_id=o.bucket_id AND q.object_path=o.object_path
  AND m.provider_contract='supabase-s3-session-v1' AND m.state='completed'
  AND m.upload_id IS NOT NULL AND m.create_received_at IS NOT NULL
  AND m.part_key IS NOT NULL AND m.part_sign_epoch IS NOT NULL
  AND m.complete_key IS NOT NULL AND m.part_etag IS NOT NULL AND m.complete_etag IS NOT NULL
  AND m.completed_at IS NOT NULL AND m.verified_at IS NOT NULL
  AND m.storage_object_id IS NOT NULL AND m.storage_version IS NOT NULL
  AND w.state='ready' AND w.ready_id IS NOT NULL AND w.ready_at IS NOT NULL
  AND w.intent->>'source_sha256'=encode(s.expected_source_sha256,'hex')
  AND w.intent->>'source_bytes'=s.expected_source_bytes::text
  AND CASE o.kind
   WHEN 'source' THEN m.observed_sha256=encode(s.expected_source_sha256,'hex') AND m.observed_bytes=s.expected_source_bytes
   WHEN 'web' THEN m.observed_sha256=w.intent->>'web_sha256' AND m.observed_bytes::text=w.intent->>'web_bytes'
   ELSE false END
  AND NOT EXISTS(SELECT 1 FROM listing_publication_private.write_settlements z WHERE z.object_id=o.id)
  AND NOT EXISTS(SELECT 1 FROM listing_publication_private.source_no_release z WHERE z.object_id=o.id)
  AND NOT EXISTS(SELECT 1 FROM listing_publication_private.source_recorded_no_release z WHERE z.object_id=o.id)
 FROM listing_publication_private.objects o
 JOIN listing_publication_private.attempts a ON a.id=o.attempt_id
 JOIN listing_publication_private.slots s ON s.id=o.slot_id AND s.attempt_id=a.id
 JOIN listing_publication_private.multipart_attempts ma ON ma.attempt_id=a.id
 JOIN listing_publication_private.multipart_sessions m ON m.object_id=o.id
 JOIN listing_publication_private.cleanup q ON q.object_id=o.id
 JOIN listing_publication_private.web_images w ON w.slot_id=s.id AND w.attempt_id=a.id
 JOIN listing_publication_private.publications p ON p.attempt_id=listing_publication_private.managed_image_root_v1(a.id)
 JOIN listing_publication_private.attempts root ON root.id=p.attempt_id
 WHERE o.id=p_object),false);
$f$;

CREATE FUNCTION listing_publication_private.terminal_upload_absent_v1(p_object uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $f$
 SELECT coalesce((SELECT m.part_sign_epoch+600<=extract(epoch FROM statement_timestamp())
  AND NOT EXISTS(SELECT 1 FROM listing_publication_private.hosted_storage_objects z
   WHERE z.bucket_id=o.bucket_id AND z.name=o.object_path)
  AND NOT EXISTS(SELECT 1 FROM listing_publication_private.hosted_s3_multipart_uploads u
   WHERE u.id=m.upload_id OR (u.bucket_id=o.bucket_id AND u.key=o.object_path))
  AND NOT EXISTS(SELECT 1 FROM listing_publication_private.hosted_s3_multipart_uploads_parts part
   WHERE part.upload_id=m.upload_id OR (part.bucket_id=o.bucket_id AND part.key=o.object_path))
 FROM listing_publication_private.objects o JOIN listing_publication_private.multipart_sessions m ON m.object_id=o.id
 WHERE o.id=p_object),false);
$f$;

-- This append-only receipt is separate from the provider's physical-volume
-- oracle. It is written only by the scoped recorder after its fresh DELETE/GET
-- result and an in-transaction, authoritative hosted absence check.
CREATE FUNCTION listing_publication_private.protect_terminal_web_cleanup_receipt_v1()
RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $f$
BEGIN
 IF TG_OP<>'INSERT' OR current_user<>'selqiro_listing_final_writer_v1' THEN
  RAISE EXCEPTION 'publication_terminal_receipt_immutable' USING ERRCODE='42501'; END IF;
 IF listing_publication_private.terminal_upload_lineage_v1(NEW.object_id) IS DISTINCT FROM true
  OR listing_publication_private.terminal_upload_absent_v1(NEW.object_id) IS DISTINCT FROM true
  OR NOT EXISTS(SELECT 1 FROM listing_publication_private.objects o
   JOIN listing_publication_private.attempts a ON a.id=o.attempt_id
   JOIN listing_publication_private.multipart_sessions m ON m.object_id=o.id
   JOIN listing_publication_private.cleanup q ON q.object_id=o.id
   WHERE o.id=NEW.object_id AND o.kind='web' AND q.reason='terminal_delete' AND q.state='deleted'
    AND q.work_key=NEW.work_key AND q.deleted_at=NEW.deleted_at
    AND q.lease_until>clock_timestamp() AND m.problem IS NULL
    AND m.id=NEW.session_id AND a.actor_user_id=NEW.actor_user_id AND a.identity_id=NEW.identity_id
    AND a.id=NEW.origin_attempt_id AND listing_publication_private.managed_image_root_v1(a.id)=NEW.root_attempt_id
    AND m.storage_object_id=NEW.storage_object_id AND m.storage_version=NEW.storage_version) THEN
  RAISE EXCEPTION 'publication_terminal_receipt_binding' USING ERRCODE='55000'; END IF;
 NEW.recorded_at:=clock_timestamp();
 RETURN NEW;
END $f$;
CREATE TRIGGER protect_terminal_web_cleanup_receipt_v1 BEFORE INSERT OR UPDATE OR DELETE
 ON listing_publication_private.terminal_web_cleanup_receipts_v1 FOR EACH ROW
 EXECUTE FUNCTION listing_publication_private.protect_terminal_web_cleanup_receipt_v1();
CREATE TRIGGER protect_terminal_web_cleanup_receipt_truncate_v1 BEFORE TRUNCATE
 ON listing_publication_private.terminal_web_cleanup_receipts_v1 FOR EACH STATEMENT
 EXECUTE FUNCTION listing_publication_private.protect_terminal_web_cleanup_receipt_v1();

CREATE FUNCTION listing_publication_private.hosted_terminal_web_deleted_v1(p_object uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog,pg_temp AS $f$
 SELECT coalesce((SELECT o.kind='web' AND q.reason='terminal_delete' AND q.state='deleted'
  AND q.work_key=r.work_key AND q.deleted_at=r.deleted_at
  AND m.id=r.session_id AND m.storage_object_id=r.storage_object_id AND m.storage_version=r.storage_version
  AND a.id=r.origin_attempt_id AND a.actor_user_id=r.actor_user_id AND a.identity_id=r.identity_id
  AND listing_publication_private.managed_image_root_v1(a.id)=r.root_attempt_id
  AND listing_publication_private.terminal_upload_lineage_v1(o.id)
  AND listing_publication_private.terminal_upload_absent_v1(o.id)
 FROM listing_publication_private.terminal_web_cleanup_receipts_v1 r
 JOIN listing_publication_private.objects o ON o.id=r.object_id
 JOIN listing_publication_private.attempts a ON a.id=o.attempt_id
 JOIN listing_publication_private.multipart_sessions m ON m.object_id=o.id
 JOIN listing_publication_private.cleanup q ON q.object_id=o.id
 WHERE r.object_id=p_object),false);
$f$;

-- Preserve every accepted d1ac589 alternative verbatim after the new OR.
CREATE OR REPLACE FUNCTION listing_publication_private.multipart_object_fully_deleted(p_id uuid)
RETURNS boolean LANGUAGE sql SET search_path=pg_catalog,pg_temp AS $f$
 SELECT listing_publication_private.hosted_terminal_web_deleted_v1(p_id) OR
 service_publication_private.retired_web_deleted(p_id) OR horse_publication_private.retired_web_deleted(p_id) OR
 listing_publication_private.hosted_retired_web_deleted_v1(p_id) OR
 listing_publication_private.hosted_completed_source_deleted_v1(p_id) OR
 (coalesce(c.state='deleted',false) AND (m.id IS NULL OR
  (EXISTS(SELECT 1 FROM listing_publication_private.multipart_auxiliary_receipts r WHERE r.session_id=m.id)
   AND NOT EXISTS(SELECT 1 FROM listing_publication_private.hosted_storage_objects z WHERE z.bucket_id=o.bucket_id AND z.name=o.object_path))))
 FROM listing_publication_private.objects o LEFT JOIN listing_publication_private.cleanup c ON c.object_id=o.id
 LEFT JOIN listing_publication_private.multipart_sessions m ON m.object_id=o.id WHERE o.id=p_id;
$f$;

SET LOCAL request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
ALTER TABLE listing_publication_private.cleanup DISABLE TRIGGER USER;
DELETE FROM storage.objects z USING listing_publication_private.objects o
 WHERE o.attempt_id=test_terminal.uid(30000) AND o.kind='source'
 AND z.bucket_id=o.bucket_id AND z.name=o.object_path;
UPDATE listing_publication_private.cleanup
 SET state='deleted',work_key=gen_random_uuid(),deleted_at=clock_timestamp()
 WHERE object_id IN(SELECT id FROM listing_publication_private.objects WHERE attempt_id=test_terminal.uid(30000) AND kind='source');
ALTER TABLE listing_publication_private.cleanup ENABLE TRIGGER USER;

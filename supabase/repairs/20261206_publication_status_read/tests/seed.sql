-- Synthetic publication states. Trigger disabling here only constructs negative
-- proof examples; no candidate function disables a trigger or changes rows.
SELECT test_terminal.make_published(200);
SELECT test_terminal.make_published(201,1,'ordinary',200);
SELECT test_terminal.make_published(202,1,'ordinary',200);
UPDATE listing_publication_private.managed_image_additions_v1 SET attached_at=NULL WHERE attempt_id=test_terminal.uid(20200);
SELECT test_terminal.make_published(300);
SELECT test_terminal.make_published(301,1,'horse');
SELECT test_terminal.make_published(302,1,'service');
SELECT test_terminal.make_published(n,2) FROM generate_series(600,609) n;

DO $seed$
DECLARE j integer;a uuid:=test_terminal.uid(30000);s uuid;o uuid;w uuid;m uuid;wm uuid;z uuid;wz uuid;r uuid;
BEGIN
 FOR j IN 1..9 LOOP
  s:=test_terminal.uid(31000+j*20);o:=test_terminal.uid(31001+j*20);w:=test_terminal.uid(31002+j*20);
  m:=test_terminal.uid(31003+j*20);wm:=test_terminal.uid(31004+j*20);z:=test_terminal.uid(31005+j*20);wz:=test_terminal.uid(31006+j*20);r:=test_terminal.uid(31007+j*20);
  INSERT INTO listing_publication_private.slots SELECT s,a,j,gen_random_uuid(),expected_source_bytes,expected_source_sha256 FROM listing_publication_private.slots WHERE id=test_terminal.uid(30001);
  INSERT INTO listing_publication_private.objects SELECT o,a,s,'source',bucket_id,'v1/'||a||'/'||s||'/source.upload',reserved_bytes,NULL,NULL FROM listing_publication_private.objects WHERE id=test_terminal.uid(30002);
  INSERT INTO listing_publication_private.objects SELECT w,a,s,'web',bucket_id,'v1/'||a||'/'||s||'/web-v1.webp',reserved_bytes,NULL,NULL FROM listing_publication_private.objects WHERE id=test_terminal.uid(30003);
  INSERT INTO listing_publication_private.cleanup SELECT o,bucket_id,object_path,'published_source','pending',now(),NULL,NULL,0,NULL,NULL,NULL FROM listing_publication_private.objects WHERE id=o;
  INSERT INTO listing_publication_private.multipart_sessions SELECT (jsonb_populate_record(NULL::listing_publication_private.multipart_sessions,to_jsonb(x)||jsonb_build_object('id',m,'object_id',o,'upload_id','source-'||j,'storage_object_id',z,'storage_version',z::text))).* FROM listing_publication_private.multipart_sessions x WHERE id=test_terminal.uid(30004);
  INSERT INTO listing_publication_private.multipart_sessions SELECT (jsonb_populate_record(NULL::listing_publication_private.multipart_sessions,to_jsonb(x)||jsonb_build_object('id',wm,'object_id',w,'upload_id','web-'||j,'storage_object_id',wz,'storage_version',wz::text))).* FROM listing_publication_private.multipart_sessions x WHERE id=test_terminal.uid(30005);
  INSERT INTO listing_publication_private.web_images SELECT gen_random_uuid(),a,s,gen_random_uuid(),'ready',intent,r,ready_at FROM listing_publication_private.web_images WHERE slot_id=test_terminal.uid(30001);
  INSERT INTO storage.objects SELECT z,z::text,bucket_id,object_path FROM listing_publication_private.objects WHERE id=o;
  INSERT INTO storage.objects SELECT wz,wz::text,bucket_id,object_path FROM listing_publication_private.objects WHERE id=w;
 END LOOP;
END $seed$;

SELECT test_terminal.make(700,'web');
SELECT test_terminal.make(701,'source');
SELECT test_terminal.make(702,'web');
SELECT test_terminal.make(703,'web');
SELECT test_terminal.make(704,'web');
SELECT test_terminal.make(705,'web');
SELECT test_terminal.make(706,'source');
SELECT test_terminal.make(707,'source');
SELECT test_terminal.make(708,'web');
SELECT test_terminal.make(709,'web');
SELECT test_terminal.make_published(710,1,'ordinary',NULL,'queue_reason');
SELECT test_terminal.make_published(711);

ALTER TABLE listing_publication_private.cleanup DISABLE TRIGGER USER;
DELETE FROM storage.objects z USING listing_publication_private.objects o
 WHERE o.id IN(SELECT test_terminal.uid(n*10+2) FROM generate_series(702,708) n)
 AND z.bucket_id=o.bucket_id AND z.name=o.object_path;
UPDATE listing_publication_private.cleanup
 SET state='deleted',work_key=gen_random_uuid(),deleted_at=clock_timestamp()-interval '1 hour'
 WHERE object_id IN(SELECT test_terminal.uid(n*10+2) FROM generate_series(702,708) n);
DELETE FROM listing_publication_private.cleanup WHERE object_id IN(test_terminal.uid(7092),test_terminal.uid(71102));
ALTER TABLE listing_publication_private.cleanup ENABLE TRIGGER USER;

ALTER TABLE listing_publication_private.terminal_web_cleanup_receipts_v1 DISABLE TRIGGER USER;
INSERT INTO listing_publication_private.terminal_web_cleanup_receipts_v1
 (object_id,session_id,work_key,actor_user_id,identity_id,origin_attempt_id,root_attempt_id,storage_object_id,storage_version,deleted_at)
 SELECT o.id,m.id,q.work_key,a.actor_user_id,a.identity_id,a.id,a.id,m.storage_object_id,m.storage_version,q.deleted_at
 FROM listing_publication_private.objects o
 JOIN listing_publication_private.attempts a ON a.id=o.attempt_id
 JOIN listing_publication_private.multipart_sessions m ON m.object_id=o.id
 JOIN listing_publication_private.cleanup q ON q.object_id=o.id
 WHERE o.id IN(test_terminal.uid(7022),test_terminal.uid(7042),test_terminal.uid(7052));
UPDATE listing_publication_private.terminal_web_cleanup_receipts_v1 SET work_key=gen_random_uuid() WHERE object_id=test_terminal.uid(7042);
ALTER TABLE listing_publication_private.terminal_web_cleanup_receipts_v1 ENABLE TRIGGER USER;
INSERT INTO storage.objects SELECT gen_random_uuid(),gen_random_uuid()::text,bucket_id,object_path
 FROM listing_publication_private.objects WHERE id=test_terminal.uid(7052);
UPDATE listing_publication_private.multipart_sessions SET observed_sha256=repeat('d',64) WHERE object_id=test_terminal.uid(7072);
DELETE FROM listing_publication_private.multipart_sessions WHERE object_id=test_terminal.uid(7082);

INSERT INTO listing_publication_private.attempts VALUES
 (test_terminal.uid(80000),test_terminal.uid(1),test_terminal.uid(11),test_terminal.uid(80001),decode(repeat('a',64),'hex'),NULL,'{}','deleted',now()-interval '3 days',now()-interval '2 days',now()-interval '1 day'),
 (test_terminal.uid(90000),test_terminal.uid(1),test_terminal.uid(11),test_terminal.uid(90001),decode(repeat('a',64),'hex'),NULL,'{}','cancelled',now()-interval '3 days',now()-interval '2 days',now()-interval '1 day'),
 (test_terminal.uid(90100),test_terminal.uid(1),test_terminal.uid(11),test_terminal.uid(90101),decode(repeat('a',64),'hex'),'{"draft":"synthetic"}','{}','open',now()-interval '3 days',now()-interval '2 days',NULL),
 (test_terminal.uid(90200),test_terminal.uid(1),test_terminal.uid(11),test_terminal.uid(90201),decode(repeat('a',64),'hex'),'{"draft":"synthetic"}','{}','open',now(),now()+interval '1 day',NULL);
INSERT INTO listing_publication_private.publications VALUES(test_terminal.uid(80000),800,repeat('c',64),now()-interval '2 days','deleting',now()-interval '1 day');
INSERT INTO listing_publication_private.closed_journey_requests VALUES(test_terminal.uid(1),test_terminal.uid(11),test_terminal.uid(90301));
INSERT INTO listing_terms_private.attempt_terms SELECT id,'sale',NULL FROM listing_publication_private.attempts;

-- Each case is executed in a real SQL subtransaction and rolled back by run_case.
DO $matrix$
DECLARE item record;body text;
BEGIN
 FOR item IN SELECT * FROM (VALUES
  ('published attempt', $s$UPDATE listing_publication_private.attempts SET state='published' WHERE id=test_terminal.uid(2000)$s$),
  ('cancelled attempt', $s$UPDATE listing_publication_private.attempts SET state='cancelled' WHERE id=test_terminal.uid(2000)$s$),
  ('expired attempt', $s$UPDATE listing_publication_private.attempts SET state='expired' WHERE id=test_terminal.uid(2000)$s$),
  ('open attempt', $s$UPDATE listing_publication_private.attempts SET state='open' WHERE id=test_terminal.uid(2000)$s$),
  ('no deletion tombstone', $s$DELETE FROM listing_publication_private.publications WHERE attempt_id=test_terminal.uid(2000)$s$),
  ('publication still live', $s$UPDATE listing_publication_private.publications SET state='published',deleted_at=NULL WHERE attempt_id=test_terminal.uid(2000)$s$),
  ('RLS-hidden live listing', $s$INSERT INTO public.listings VALUES(200,test_terminal.uid(12),test_terminal.uid(1),test_terminal.uid(1))$s$),
  ('RLS-hidden live gallery reference', $s$INSERT INTO public.listing_images VALUES(200,999,test_terminal.uid(1),0,'/api/v2/listing-media/'||test_terminal.uid(2000)::text||'/0',NULL,NULL)$s$),
  ('service family', $s$INSERT INTO service_publication_private.commands(attempt_id) VALUES(test_terminal.uid(2000))$s$),
  ('horse family', $s$INSERT INTO horse_publication_private.commands(attempt_id) VALUES(test_terminal.uid(2000))$s$),
  ('wrong original account', $s$UPDATE listing_publication_private.attempts SET actor_user_id=test_terminal.uid(2) WHERE id=test_terminal.uid(2000)$s$),
  ('historical membership revoked', $s$UPDATE public.business_members SET status='inactive' WHERE user_id=test_terminal.uid(1)$s$),
  ('historical identity inactive', $s$UPDATE public.identities SET status='inactive' WHERE id=test_terminal.uid(12)$s$),
  ('unverified session', $s$UPDATE listing_publication_private.multipart_sessions SET verified_at=NULL WHERE object_id=test_terminal.uid(2002)$s$),
  ('incomplete session', $s$UPDATE listing_publication_private.multipart_sessions SET state='completing',completed_at=NULL WHERE object_id=test_terminal.uid(2002)$s$),
  ('session problem', $s$UPDATE listing_publication_private.multipart_sessions SET problem='web_mismatch' WHERE object_id=test_terminal.uid(2002)$s$),
  ('wrong WEB hash', $s$UPDATE listing_publication_private.multipart_sessions SET observed_sha256=repeat('c',64) WHERE object_id=test_terminal.uid(2002)$s$),
  ('wrong WEB bytes', $s$UPDATE listing_publication_private.multipart_sessions SET observed_bytes=513 WHERE object_id=test_terminal.uid(2002)$s$),
  ('wrong source intent', $s$UPDATE listing_publication_private.web_images SET intent=intent||'{"source_bytes":2}' WHERE attempt_id=test_terminal.uid(2000)$s$),
  ('legacy dispatch', $s$UPDATE listing_publication_private.objects SET dispatch_key=gen_random_uuid() WHERE id=test_terminal.uid(2002)$s$),
  ('legacy settlement', $s$INSERT INTO listing_publication_private.write_settlements VALUES(test_terminal.uid(2002))$s$),
  ('missing multipart attempt', $s$DELETE FROM listing_publication_private.multipart_attempts WHERE attempt_id=test_terminal.uid(2000)$s$),
  ('conflicting storage ID', $s$UPDATE storage.objects SET id=gen_random_uuid() WHERE id=test_terminal.uid(2004)$s$),
  ('conflicting storage version', $s$UPDATE storage.objects SET version=gen_random_uuid()::text WHERE id=test_terminal.uid(2004)$s$),
  ('live part window', $s$UPDATE listing_publication_private.multipart_sessions SET part_sign_epoch=extract(epoch FROM now())::bigint WHERE object_id=test_terminal.uid(2002)$s$),
  ('upload metadata by ID', $s$PERFORM test_terminal.make(197);UPDATE listing_publication_private.multipart_sessions SET problem='web_mismatch' WHERE object_id=test_terminal.uid(1972);INSERT INTO storage.s3_multipart_uploads SELECT 'upload-200',bucket_id,object_path,'other' FROM listing_publication_private.objects WHERE id=test_terminal.uid(1972)$s$),
  ('upload metadata by path', $s$INSERT INTO storage.s3_multipart_uploads SELECT 'other',bucket_id,object_path,'other' FROM listing_publication_private.objects WHERE id=test_terminal.uid(2002)$s$),
  ('part metadata by ID', $s$PERFORM test_terminal.make(197);UPDATE listing_publication_private.multipart_sessions SET problem='web_mismatch' WHERE object_id=test_terminal.uid(1972);INSERT INTO storage.s3_multipart_uploads_parts(upload_id,bucket_id,key) SELECT 'upload-200',bucket_id,object_path FROM listing_publication_private.objects WHERE id=test_terminal.uid(1972)$s$),
  ('part metadata by path', $s$INSERT INTO storage.s3_multipart_uploads_parts(upload_id,bucket_id,key) SELECT 'other',bucket_id,object_path FROM listing_publication_private.objects WHERE id=test_terminal.uid(2002)$s$)
 ) AS m(name,mutation) LOOP
  body:=format($q$DO $x$ DECLARE t jsonb;BEGIN
   PERFORM test_terminal.make(200);%s;
   SET LOCAL ROLE service_role;
   t:=public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
   RESET ROLE;
   PERFORM test_terminal.check('no deletion task',t IS NULL);
   PERFORM test_terminal.check('no receipt issued',NOT EXISTS(SELECT 1 FROM listing_publication_private.terminal_web_cleanup_receipts_v1));
  END $x$;$q$,item.mutation);
  PERFORM test_terminal.run_case('claim excludes '||item.name,body);
 END LOOP;
END $matrix$;

DO $matrix$ DECLARE item record;body text;BEGIN
 FOR item IN SELECT * FROM (VALUES
  ('closed account', $s$UPDATE account_lifecycle_private.account_states SET state='closed' WHERE account_user_id=test_terminal.uid(1)$s$),
  ('suspended account', $s$UPDATE account_lifecycle_private.account_states SET state='suspended' WHERE account_user_id=test_terminal.uid(1)$s$),
  ('missing lifecycle state', $s$DELETE FROM account_lifecycle_private.account_states WHERE account_user_id=test_terminal.uid(1)$s$),
  ('invalid lifecycle revision', $s$UPDATE account_lifecycle_private.account_states SET revision=0 WHERE account_user_id=test_terminal.uid(1)$s$),
  ('deleted Auth account', $s$UPDATE auth.users SET deleted_at=now() WHERE id=test_terminal.uid(1)$s$),
  ('banned Auth account', $s$UPDATE auth.users SET banned_until=now()+interval '1 day' WHERE id=test_terminal.uid(1)$s$),
  ('missing Auth account', $s$DELETE FROM auth.users WHERE id=test_terminal.uid(1)$s$),
  ('current identity changed', $s$UPDATE public.profiles SET active_identity_id=test_terminal.uid(12) WHERE id=test_terminal.uid(1)$s$),
  ('preview allowlist removed', $s$DELETE FROM listing_publication_private.hosted_preview_actors WHERE actor_user_id=test_terminal.uid(1)$s$)
 ) AS m(name,mutation) LOOP
  body:=format($q$DO $x$ DECLARE o uuid;t jsonb;BEGIN
   o:=test_terminal.make(201);
   SET LOCAL ROLE service_role;
   t:=public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
   RESET ROLE;
   DELETE FROM storage.objects WHERE id=test_terminal.uid(2014);%s;
   SET LOCAL ROLE service_role;
   PERFORM test_terminal.reject('revoked recorder',format('SELECT public.record_listing_account_terminal_cleanup_v1(%%L,%%L,%%L,%%L,%%L)',
    test_terminal.uid(1),test_terminal.uid(11),o,t->>'work_key','deleted'),'42501');
   PERFORM test_terminal.reject('revoked claimant','SELECT public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11))','42501');
   RESET ROLE;
   PERFORM test_terminal.check('revocation did not credit',EXISTS(SELECT 1 FROM listing_publication_private.cleanup WHERE object_id=o AND state='in_flight')
    AND NOT EXISTS(SELECT 1 FROM listing_publication_private.terminal_web_cleanup_receipts_v1));
  END $x$;$q$,item.mutation);
  PERFORM test_terminal.run_case('claim and record reject '||item.name,body);
 END LOOP;
END $matrix$;

DO $matrix$ DECLARE item record;body text;BEGIN
 FOR item IN SELECT * FROM (VALUES
  ('changed version', $s$UPDATE storage.objects SET version=gen_random_uuid()::text WHERE id=test_terminal.uid(2024)$s$),
  ('new multipart part', $s$DELETE FROM storage.objects WHERE id=test_terminal.uid(2024);INSERT INTO storage.s3_multipart_uploads_parts(upload_id,bucket_id,key) SELECT 'upload-202',bucket_id,object_path FROM listing_publication_private.objects WHERE id=test_terminal.uid(2022)$s$),
  ('new multipart upload', $s$DELETE FROM storage.objects WHERE id=test_terminal.uid(2024);INSERT INTO storage.s3_multipart_uploads SELECT 'upload-202',bucket_id,object_path,'other' FROM listing_publication_private.objects WHERE id=test_terminal.uid(2022)$s$),
  ('new session problem', $s$DELETE FROM storage.objects WHERE id=test_terminal.uid(2024);UPDATE listing_publication_private.multipart_sessions SET problem='web_mismatch' WHERE object_id=test_terminal.uid(2022)$s$)
 ) AS m(name,mutation) LOOP
  body:=format($q$DO $x$ DECLARE o uuid;t jsonb;BEGIN
   o:=test_terminal.make(202);
   SET LOCAL ROLE service_role;
   t:=public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));RESET ROLE;%s;
   SET LOCAL ROLE service_role;
   PERFORM test_terminal.reject('late failure',format('SELECT public.record_listing_account_terminal_cleanup_v1(%%L,%%L,%%L,%%L,%%L)',
    test_terminal.uid(1),test_terminal.uid(11),o,t->>'work_key','deleted'),'55000');RESET ROLE;
   PERFORM test_terminal.check('late failure atomic',EXISTS(SELECT 1 FROM listing_publication_private.cleanup WHERE object_id=o AND state='in_flight')
    AND NOT EXISTS(SELECT 1 FROM listing_publication_private.terminal_web_cleanup_receipts_v1));
  END $x$;$q$,item.mutation);
  PERFORM test_terminal.run_case('record rejects '||item.name,body);
 END LOOP;
END $matrix$;

SELECT test_terminal.run_case('wrong work key expired lease and wrong actor cannot record', $case$
DO $x$ DECLARE o uuid;t jsonb;k uuid;BEGIN
 o:=test_terminal.make(203,'web',NULL,'{"state":"in_flight","try_count":1}');
 SELECT work_key INTO k FROM listing_publication_private.cleanup WHERE object_id=o;
 DELETE FROM storage.objects WHERE id=test_terminal.uid(2034);
 SET LOCAL ROLE service_role;
 PERFORM test_terminal.reject('expired result',format('SELECT public.record_listing_account_terminal_cleanup_v1(%L,%L,%L,%L,%L)',
  test_terminal.uid(1),test_terminal.uid(11),o,k,'deleted'),'55000');
 t:=public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
 PERFORM test_terminal.reject('replaced work key',format('SELECT public.record_listing_account_terminal_cleanup_v1(%L,%L,%L,%L,%L)',
  test_terminal.uid(1),test_terminal.uid(11),o,k,'deleted'),'42501');
 PERFORM test_terminal.reject('different actor',format('SELECT public.record_listing_account_terminal_cleanup_v1(%L,%L,%L,%L,%L)',
  test_terminal.uid(2),test_terminal.uid(21),o,t->>'work_key','deleted'),'42501');
 PERFORM test_terminal.reject('invalid result',format('SELECT public.record_listing_account_terminal_cleanup_v1(%L,%L,%L,%L,%L)',
  test_terminal.uid(1),test_terminal.uid(11),o,t->>'work_key','ok'),'22023');
 RESET ROLE;
 UPDATE public.business_members SET status='inactive' WHERE user_id=test_terminal.uid(1);
 SET LOCAL ROLE service_role;
 PERFORM test_terminal.reject('historical membership after lease',format('SELECT public.record_listing_account_terminal_cleanup_v1(%L,%L,%L,%L,%L)',
  test_terminal.uid(1),test_terminal.uid(11),o,t->>'work_key','deleted'),'42501');
 RESET ROLE;
 PERFORM test_terminal.check('no invalid result proof',NOT EXISTS(SELECT 1 FROM listing_publication_private.terminal_web_cleanup_receipts_v1));
END $x$;
$case$);

SELECT test_terminal.run_case('API roles cannot access private proof or generic worker', $case$
DO $x$ BEGIN
 SET LOCAL ROLE anon;
 PERFORM test_terminal.reject('anon claim','SELECT public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11))','42501');
 RESET ROLE;
 SET LOCAL ROLE authenticated;
 PERFORM test_terminal.reject('browser record','SELECT public.record_listing_account_terminal_cleanup_v1(NULL,NULL,NULL,NULL,''deleted'')','42501');
 RESET ROLE;
 SET LOCAL ROLE service_role;
 PERFORM test_terminal.reject('service direct receipt read','SELECT * FROM listing_publication_private.terminal_web_cleanup_receipts_v1','42501');
 PERFORM test_terminal.reject('service generic recorder','SELECT public.record_listing_cleanup_v1(NULL,NULL,''deleted'')','42501');
 PERFORM test_terminal.reject('service direct lifecycle helper','SELECT jobs_private.require_available_accounts_v1(NULL,NULL)','42501');
 RESET ROLE;
END $x$;
$case$);

SELECT test_terminal.run_case('completed WEB requires provider absence and durable receipt', $case$
DO $x$ DECLARE o uuid;t jsonb;r jsonb;BEGIN
 o:=test_terminal.make(100);
 PERFORM test_terminal.check('WEB charged initially',listing_publication_private.pending_upload_reserved_bytes_v1(test_terminal.uid(1))=4194304);
 SET LOCAL ROLE service_role;
 t:=public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
 RESET ROLE;
 PERFORM test_terminal.check('exact task',t->>'object_id'=o::text AND t->>'schema_version'='1'
  AND t->>'try_count'='1' AND (SELECT count(*) FROM jsonb_object_keys(t))=7);
 SET LOCAL ROLE service_role;
 PERFORM test_terminal.reject('metadata still present',format('SELECT public.record_listing_account_terminal_cleanup_v1(%L,%L,%L,%L,%L)',
  test_terminal.uid(1),test_terminal.uid(11),o,t->>'work_key','deleted'),'55000');
 RESET ROLE;
 PERFORM test_terminal.check('failed proof leaves lease',EXISTS(SELECT 1 FROM listing_publication_private.cleanup WHERE object_id=o AND state='in_flight'));
 DELETE FROM storage.objects WHERE id=test_terminal.uid(1004);
 SET LOCAL ROLE service_role;
 r:=public.record_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11),o,(t->>'work_key')::uuid,'deleted');
 RESET ROLE;
 PERFORM test_terminal.check('exact result',r=jsonb_build_object('object_id',o,'work_key',t->>'work_key','state','deleted'));
 PERFORM test_terminal.check('durable WEB proof',listing_publication_private.hosted_terminal_web_deleted_v1(o));
 PERFORM test_terminal.check('WEB releases derived budget',listing_publication_private.pending_upload_reserved_bytes_v1(test_terminal.uid(1))=0);
 PERFORM test_terminal.check('exact one receipt',(SELECT count(*)=1 FROM listing_publication_private.terminal_web_cleanup_receipts_v1));
 SET LOCAL ROLE service_role;
 r:=public.record_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11),o,(t->>'work_key')::uuid,'deleted');
 RESET ROLE;
 PERFORM test_terminal.check('idempotent receipt',(SELECT count(*)=1 FROM listing_publication_private.terminal_web_cleanup_receipts_v1) AND r->>'state'='deleted');
 UPDATE listing_publication_private.multipart_sessions SET problem='web_mismatch' WHERE object_id=o;
 PERFORM test_terminal.check('later diagnostic does not undo proof',listing_publication_private.hosted_terminal_web_deleted_v1(o));
 PERFORM test_terminal.reject('receipt immutable even owner',format('UPDATE listing_publication_private.terminal_web_cleanup_receipts_v1 SET work_key=gen_random_uuid() WHERE object_id=%L',o),'42501');
 PERFORM test_terminal.reject('receipt delete forbidden',format('DELETE FROM listing_publication_private.terminal_web_cleanup_receipts_v1 WHERE object_id=%L',o),'42501');
 PERFORM test_terminal.reject('receipt truncate forbidden','TRUNCATE listing_publication_private.terminal_web_cleanup_receipts_v1','42501');
 INSERT INTO storage.objects SELECT test_terminal.uid(1004),test_terminal.uid(1004)::text,bucket_id,object_path FROM listing_publication_private.objects WHERE id=o;
 PERFORM test_terminal.check('object reappearance removes absence proof',NOT listing_publication_private.hosted_terminal_web_deleted_v1(o)
  AND listing_publication_private.pending_upload_reserved_bytes_v1(test_terminal.uid(1))=4194304);
END $x$;
$case$);

SELECT test_terminal.run_case('completed SOURCE reuses accepted proof and no WEB receipt', $case$
DO $x$ DECLARE o uuid;t jsonb;BEGIN
 o:=test_terminal.make(101,'source');
 SET LOCAL ROLE service_role;
 t:=public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
 RESET ROLE;
 DELETE FROM storage.objects WHERE id=test_terminal.uid(1014);
 SET LOCAL ROLE service_role;
 PERFORM public.record_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11),o,(t->>'work_key')::uuid,'deleted');
 RESET ROLE;
 PERFORM test_terminal.check('SOURCE proof retained',listing_publication_private.hosted_completed_source_deleted_v1(o));
 PERFORM test_terminal.check('SOURCE derived release',listing_publication_private.pending_upload_reserved_bytes_v1(test_terminal.uid(1))=0);
 PERFORM test_terminal.check('SOURCE no WEB receipt',NOT EXISTS(SELECT 1 FROM listing_publication_private.terminal_web_cleanup_receipts_v1));
END $x$;
$case$);

SELECT test_terminal.run_case('attached historical origin and root tombstone', $case$
DO $x$ DECLARE root_object uuid;o uuid;t jsonb;BEGIN
 root_object:=test_terminal.make(102);
 o:=test_terminal.make(103,'web',102);
 -- Root WEB has an unresolved session; only the attached original actor's WEB is eligible.
 UPDATE listing_publication_private.multipart_sessions SET problem='web_mismatch' WHERE object_id=root_object;
 SET LOCAL ROLE service_role;
 t:=public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
 RESET ROLE;
 PERFORM test_terminal.check('attached selected',t->>'object_id'=o::text);
 DELETE FROM storage.objects WHERE id=test_terminal.uid(1034);
 SET LOCAL ROLE service_role;
 PERFORM public.record_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11),o,(t->>'work_key')::uuid,'deleted');
 RESET ROLE;
 PERFORM test_terminal.check('attached root receipt',EXISTS(SELECT 1 FROM listing_publication_private.terminal_web_cleanup_receipts_v1
  WHERE object_id=o AND origin_attempt_id=test_terminal.uid(1030) AND root_attempt_id=test_terminal.uid(1020)));
END $x$;
$case$);

SELECT test_terminal.run_case('historical generic deleted WEB is not back-credited', $case$
DO $x$ DECLARE o uuid;k uuid;BEGIN
 o:=test_terminal.make(104,'web',NULL,'{"state":"deleted"}');
 DELETE FROM storage.objects WHERE id=test_terminal.uid(1044);
 SELECT work_key INTO k FROM listing_publication_private.cleanup WHERE object_id=o;
 PERFORM test_terminal.check('old deleted still charged',NOT listing_publication_private.hosted_terminal_web_deleted_v1(o)
  AND listing_publication_private.pending_upload_reserved_bytes_v1(test_terminal.uid(1))=4194304);
 SET LOCAL ROLE service_role;
 PERFORM test_terminal.reject('old generic deleted cannot mint receipt',format('SELECT public.record_listing_account_terminal_cleanup_v1(%L,%L,%L,%L,%L)',
  test_terminal.uid(1),test_terminal.uid(11),o,k,'deleted'),'55000');
 RESET ROLE;
 PERFORM test_terminal.check('no retroactive receipt',NOT EXISTS(SELECT 1 FROM listing_publication_private.terminal_web_cleanup_receipts_v1));
END $x$;
$case$);

SELECT test_terminal.run_case('lost provider acknowledgement resumes through a fresh lease', $case$
DO $x$ DECLARE o uuid;t jsonb;BEGIN
 o:=test_terminal.make(105,'web',NULL,'{"state":"in_flight","try_count":1}');
 DELETE FROM storage.objects WHERE id=test_terminal.uid(1054);
 PERFORM test_terminal.check('absence alone no proof',NOT listing_publication_private.hosted_terminal_web_deleted_v1(o));
 SET LOCAL ROLE service_role;
 t:=public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
 RESET ROLE;
 PERFORM test_terminal.check('retry lease count',t->>'object_id'=o::text AND t->>'try_count'='2');
 SET LOCAL ROLE service_role;
 PERFORM public.record_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11),o,(t->>'work_key')::uuid,'deleted');
 RESET ROLE;
 PERFORM test_terminal.check('retry recorded proof',listing_publication_private.hosted_terminal_web_deleted_v1(o));
END $x$;
$case$);

SELECT test_terminal.run_case('queue backoff and maximum tries remain bounded', $case$
DO $x$ DECLARE o uuid;t jsonb;r jsonb;BEGIN
 o:=test_terminal.make(106);
 SET LOCAL ROLE service_role;
 t:=public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
 r:=public.record_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11),o,(t->>'work_key')::uuid,'timeout');
 RESET ROLE;
 PERFORM test_terminal.check('timeout waits',r->>'state'='retry_wait' AND EXISTS(SELECT 1 FROM listing_publication_private.cleanup
  WHERE object_id=o AND last_error='timeout' AND deleted_at IS NULL AND not_before>now()));
 SET LOCAL ROLE service_role;
 t:=public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
 RESET ROLE;
 PERFORM test_terminal.check('backoff not selected',t IS NULL);
 o:=test_terminal.make(107,'web',NULL,'{"state":"in_flight","try_count":8}');
 SET LOCAL ROLE service_role;
 t:=public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
 RESET ROLE;
 PERFORM test_terminal.check('exhausted expired lease attention',t IS NULL AND EXISTS(SELECT 1 FROM listing_publication_private.cleanup
  WHERE object_id=o AND state='needs_attention' AND try_count=8 AND last_error='lease_lost'));
END $x$;
$case$);

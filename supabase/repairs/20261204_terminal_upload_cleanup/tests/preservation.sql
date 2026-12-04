SELECT test_terminal.run_case('preserve ordinary retired WEB alternative', $case$
DO $x$ DECLARE o uuid;BEGIN
 o:=test_terminal.make(300,'web',NULL,'{"state":"deleted","reason":"published_image_removed"}');
 DELETE FROM storage.objects WHERE id=test_terminal.uid(3004);
 PERFORM test_terminal.check('original retired predicate',listing_publication_private.hosted_retired_web_deleted_v1(o));
 PERFORM test_terminal.check('new finality retains retired',listing_publication_private.multipart_object_fully_deleted(o));
 PERFORM test_terminal.check('retired needs no new receipt',NOT EXISTS(SELECT 1 FROM listing_publication_private.terminal_web_cleanup_receipts_v1));
END $x$;
$case$);

SELECT test_terminal.run_case('preserve service retired WEB alternative', $case$
DO $x$ DECLARE o uuid;BEGIN
 o:=test_terminal.make(301,'web',NULL,'{"state":"deleted","reason":"published_image_removed"}');
 DELETE FROM storage.objects WHERE id=test_terminal.uid(3014);
 UPDATE listing_publication_private.attempts SET state='published' WHERE id=test_terminal.uid(3010);
 INSERT INTO service_publication_private.commands(attempt_id,state,actor_user_id,identity_id,publication_event_id,service_id)
 VALUES(test_terminal.uid(3010),'published',test_terminal.uid(1),test_terminal.uid(12),test_terminal.uid(3016),test_terminal.uid(3017));
 INSERT INTO service_publication_private.events VALUES(test_terminal.uid(3016),test_terminal.uid(3017),
  test_terminal.uid(12),test_terminal.uid(1),test_terminal.uid(3010),'published');
 PERFORM test_terminal.check('accepted service proof',service_publication_private.retired_web_deleted(o));
 PERFORM test_terminal.check('service proof preserved',listing_publication_private.multipart_object_fully_deleted(o)
  AND NOT listing_publication_private.hosted_terminal_web_deleted_v1(o));
END $x$;
$case$);

SELECT test_terminal.run_case('preserve horse retired WEB alternative', $case$
DO $x$ DECLARE o uuid;BEGIN
 o:=test_terminal.make(302,'web',NULL,'{"state":"deleted","reason":"published_image_removed"}');
 DELETE FROM storage.objects WHERE id=test_terminal.uid(3024);
 UPDATE listing_publication_private.attempts SET state='published' WHERE id=test_terminal.uid(3020);
 INSERT INTO horse_publication_private.commands(attempt_id,state,actor_user_id,identity_id,publication_event_id,horse_offer_id)
 VALUES(test_terminal.uid(3020),'published',test_terminal.uid(1),test_terminal.uid(12),test_terminal.uid(3026),test_terminal.uid(3027));
 INSERT INTO public.horse_offer_publication_events VALUES(test_terminal.uid(3026),test_terminal.uid(3027),
  test_terminal.uid(12),test_terminal.uid(1),test_terminal.uid(3020),'published');
 PERFORM test_terminal.check('accepted horse proof',horse_publication_private.retired_web_deleted(o));
 PERFORM test_terminal.check('horse proof preserved',listing_publication_private.multipart_object_fully_deleted(o)
  AND NOT listing_publication_private.hosted_terminal_web_deleted_v1(o));
END $x$;
$case$);

SELECT test_terminal.run_case('preserve original nonmultipart deleted alternative', $case$
DO $x$ DECLARE o uuid;BEGIN
 o:=test_terminal.make(303,'web',NULL,'{"state":"deleted"}');
 DELETE FROM listing_publication_private.multipart_sessions WHERE object_id=o;
 DELETE FROM storage.objects WHERE id=test_terminal.uid(3034);
 PERFORM test_terminal.check('original nonmultipart unchanged',listing_publication_private.multipart_object_fully_deleted(o));
END $x$;
$case$);

SELECT test_terminal.run_case('preserve original genuine auxiliary receipt alternative', $case$
DO $x$ DECLARE o uuid;BEGIN
 o:=test_terminal.make(304,'web',NULL,'{"state":"deleted"}');
 DELETE FROM storage.objects WHERE id=test_terminal.uid(3044);
 -- Synthetic oracle fixture only; the new installer/worker never creates this.
 INSERT INTO listing_publication_private.multipart_auxiliary_receipts VALUES(test_terminal.uid(3043),now());
 PERFORM test_terminal.check('original auxiliary unchanged',listing_publication_private.multipart_object_fully_deleted(o));
 PERFORM test_terminal.check('auxiliary not a terminal receipt',NOT listing_publication_private.hosted_terminal_web_deleted_v1(o));
END $x$;
$case$);

SELECT test_terminal.run_case('active lease and unsupported queue binding remain unclaimable', $case$
DO $x$ DECLARE t jsonb;BEGIN
 PERFORM test_terminal.make(305,'web',NULL,'{"state":"in_flight","lease_offset":"1 minute"}');
 PERFORM test_terminal.make(306,'web',NULL,'{"reason":"published_image_removed"}');
 PERFORM test_terminal.make(307,'web',NULL,'{"queue_path":"wrong/path"}');
 PERFORM test_terminal.make(308,'source',NULL,'{"reason":"terminal_delete"}');
 SET LOCAL ROLE service_role;
 t:=public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
 RESET ROLE;
 PERFORM test_terminal.check('no unsupported queue task',t IS NULL);
END $x$;
$case$);

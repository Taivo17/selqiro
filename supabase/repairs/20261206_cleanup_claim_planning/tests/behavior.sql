-- Each run_case rolls back all synthetic row and role changes, then records
-- only its passed case name. No provider operation or deletion RPC is used.
SET statement_timeout='8s';

SELECT test_terminal.run_case('source_claims_ordinary_horse_service_and_attached_child_in_order',$case$
 SET LOCAL join_collapse_limit=8;
 SET LOCAL ROLE service_role;
 DO $test$ DECLARE n integer; got jsonb; BEGIN
  FOR n IN 200..203 LOOP
   got:=public.claim_listing_account_source_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
   IF got->>'object_id'<>test_terminal.uid(n*100+2)::text OR (got->>'try_count')::integer<>1
    OR (got->>'lease_until_epoch')::bigint<extract(epoch FROM clock_timestamp())::bigint+50
    OR current_setting('join_collapse_limit')<>'8' THEN RAISE EXCEPTION 'claim_result_or_scope'; END IF;
  END LOOP;
  IF public.claim_listing_account_source_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11)) IS NOT NULL THEN
   RAISE EXCEPTION 'source_claimed_foreign_or_deleted_work'; END IF;
 END $test$;
$case$);

SELECT test_terminal.run_case('terminal_claims_deleted_source_and_web_in_order',$case$
 SET LOCAL join_collapse_limit=8;
 SET LOCAL ROLE service_role;
 DO $test$ DECLARE n integer; got jsonb; BEGIN
  FOR n IN 500..501 LOOP
   got:=public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
   IF got->>'object_id'<>test_terminal.uid(n*10+2)::text OR (got->>'try_count')::integer<>1
    OR current_setting('join_collapse_limit')<>'8' THEN RAISE EXCEPTION 'terminal_claim_result_or_scope'; END IF;
  END LOOP;
  IF public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11)) IS NOT NULL THEN
   RAISE EXCEPTION 'terminal_claimed_published_work'; END IF;
 END $test$;
$case$);

SELECT test_terminal.run_case('actor_denial_restores_planner_setting_for_both_claims',$case$
 SET LOCAL join_collapse_limit=8;
 SET LOCAL ROLE service_role;
 DO $test$ BEGIN
  BEGIN
   PERFORM public.claim_listing_account_source_cleanup_v1(test_terminal.uid(1),test_terminal.uid(21));
   RAISE EXCEPTION 'expected_actor_denial';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF current_setting('join_collapse_limit')<>'8' THEN RAISE EXCEPTION 'source_setting_leaked'; END IF;
  BEGIN
   PERFORM public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(21));
   RAISE EXCEPTION 'expected_actor_denial';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  IF current_setting('join_collapse_limit')<>'8' THEN RAISE EXCEPTION 'terminal_setting_leaked'; END IF;
 END $test$;
$case$);

SELECT test_terminal.run_case('authenticated_role_still_cannot_execute_claims',$case$
 SET LOCAL ROLE authenticated;
 DO $test$ BEGIN
  BEGIN
   PERFORM public.claim_listing_account_source_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
   RAISE EXCEPTION 'expected_permission_denial';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN
   PERFORM public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
   RAISE EXCEPTION 'expected_permission_denial';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 END $test$;
$case$);

SELECT test_terminal.run_case('source_expired_eighth_lease_becomes_attention_before_next_candidate',$case$
 SELECT test_terminal.make_published(70,1,'ordinary',NULL,NULL,'{"state":"in_flight","try_count":8}');
 SET LOCAL ROLE service_role;
 DO $test$ BEGIN
  IF public.claim_listing_account_source_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11))->>'object_id'
   <>test_terminal.uid(20002)::text THEN RAISE EXCEPTION 'wrong_next_source'; END IF;
 END $test$;
 RESET ROLE;
 DO $test$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM listing_publication_private.cleanup WHERE object_id=test_terminal.uid(7002)
    AND state='needs_attention' AND try_count=8 AND last_error='lease_lost') THEN RAISE EXCEPTION 'source_retry_guard_changed'; END IF;
 END $test$;
$case$);

SELECT test_terminal.run_case('source_pending_eighth_try_preserves_retained_trigger_rejection',$case$
 SELECT test_terminal.make_published(70,1,'ordinary',NULL,NULL,'{"try_count":8}');
 SET LOCAL join_collapse_limit=8;
 SET LOCAL ROLE service_role;
 DO $test$ BEGIN
  BEGIN
   PERFORM public.claim_listing_account_source_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11));
   RAISE EXCEPTION 'expected_retained_trigger_rejection';
  EXCEPTION WHEN SQLSTATE '55000' THEN NULL; END;
  IF current_setting('join_collapse_limit')<>'8' THEN RAISE EXCEPTION 'setting_leaked_after_trigger_rejection'; END IF;
 END $test$;
$case$);

SELECT test_terminal.run_case('terminal_pending_eighth_try_is_excluded',$case$
 SELECT test_terminal.make(10,'web',NULL,'{"try_count":8}');
 SET LOCAL ROLE service_role;
 DO $test$ BEGIN
  IF public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11))->>'object_id'
   <>test_terminal.uid(5002)::text THEN RAISE EXCEPTION 'terminal_pending_retry_limit_changed'; END IF;
 END $test$;
 RESET ROLE;
 DO $test$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM listing_publication_private.cleanup WHERE object_id=test_terminal.uid(102)
   AND state='pending' AND try_count=8) THEN RAISE EXCEPTION 'excluded_row_changed'; END IF;
 END $test$;
$case$);

SELECT test_terminal.run_case('terminal_expired_eighth_lease_becomes_attention',$case$
 SELECT test_terminal.make(10,'source',NULL,'{"state":"in_flight","try_count":8}');
 SET LOCAL ROLE service_role;
 DO $test$ BEGIN
  IF public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11))->>'object_id'
   <>test_terminal.uid(5002)::text THEN RAISE EXCEPTION 'terminal_expired_retry_limit_changed'; END IF;
 END $test$;
 RESET ROLE;
 DO $test$ BEGIN
  IF NOT EXISTS(SELECT 1 FROM listing_publication_private.cleanup WHERE object_id=test_terminal.uid(102)
   AND state='needs_attention' AND try_count=8) THEN RAISE EXCEPTION 'terminal_retry_guard_changed'; END IF;
 END $test$;
$case$);

SELECT test_terminal.run_case('future_backoff_and_live_lease_remain_unclaimable',$case$
 SELECT test_terminal.make_published(70,1,'ordinary',NULL,NULL,'{"state":"retry_wait","not_before":"1 day"}');
 SELECT test_terminal.make_published(71,1,'ordinary',NULL,NULL,'{"state":"in_flight","lease_offset":"1 day"}');
 SELECT test_terminal.make(10,'source',NULL,'{"not_before":"1 day"}');
 SELECT test_terminal.make(11,'web',NULL,'{"state":"in_flight","lease_offset":"1 day"}');
 SET LOCAL ROLE service_role;
 DO $test$ BEGIN
  IF public.claim_listing_account_source_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11))->>'object_id'
   <>test_terminal.uid(20002)::text THEN RAISE EXCEPTION 'source_due_guard_changed'; END IF;
  IF public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11))->>'object_id'
   <>test_terminal.uid(5002)::text THEN RAISE EXCEPTION 'terminal_due_guard_changed'; END IF;
 END $test$;
$case$);

SELECT test_terminal.run_case('terminal_cannot_claim_rls_hidden_public_content',$case$
 SELECT test_terminal.make(10,'web');
 INSERT INTO public.listings VALUES(10,test_terminal.uid(12),test_terminal.uid(1),test_terminal.uid(1));
 SET LOCAL ROLE service_role;
 DO $test$ BEGIN
  IF public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11))->>'object_id'
   <>test_terminal.uid(5002)::text THEN RAISE EXCEPTION 'hidden_public_content_was_treated_as_absent'; END IF;
 END $test$;
$case$);

SELECT test_terminal.run_case('published_to_deleted_source_handoff_uses_terminal_proof',$case$
 UPDATE listing_publication_private.attempts SET state='deleted' WHERE id=test_terminal.uid(20000);
 UPDATE listing_publication_private.publications SET state='deleting',deleted_at=now() WHERE attempt_id=test_terminal.uid(20000);
 DELETE FROM public.listing_images WHERE listing_id=200;
 DELETE FROM public.listings WHERE id=200;
 INSERT INTO listing_publication_private.cleanup
 SELECT id,bucket_id,object_path,'terminal_delete','pending',now(),NULL,NULL,0,NULL,NULL,NULL
 FROM listing_publication_private.objects WHERE id=test_terminal.uid(20003);
 SET LOCAL ROLE service_role;
 DO $test$ BEGIN
  IF public.claim_listing_account_source_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11))->>'object_id'
   <>test_terminal.uid(20102)::text THEN RAISE EXCEPTION 'deleted_source_entered_published_claim'; END IF;
  IF public.claim_listing_account_terminal_cleanup_v1(test_terminal.uid(1),test_terminal.uid(11))->>'object_id'
   <>test_terminal.uid(20002)::text THEN RAISE EXCEPTION 'deleted_source_not_available_to_terminal_claim'; END IF;
 END $test$;
$case$);

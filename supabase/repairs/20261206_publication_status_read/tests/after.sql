SET request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
DO $test$
DECLARE c record;
BEGIN
 FOR c IN SELECT * FROM test_terminal.receipt_cases LOOP
  PERFORM test_terminal.check('candidate_receipt_'||c.name,
   listing_publication_private.final_receipt(c.attempt_id) IS NOT DISTINCT FROM c.expected);
 END LOOP;
 FOR c IN SELECT * FROM test_terminal.status_cases LOOP
  PERFORM test_terminal.check('candidate_status_'||c.name,
   public.get_my_listing_publication_journey_with_terms_v1(test_terminal.uid(1),test_terminal.uid(11),c.request_key) IS NOT DISTINCT FROM c.expected);
 END LOOP;
 FOR c IN SELECT * FROM test_terminal.auth_cases LOOP
  PERFORM test_terminal.check('candidate_actor_'||c.name,
   test_terminal.capture_denial(c.setup,c.claim,c.expected_user,c.expected_identity) IS NOT DISTINCT FROM c.expected);
 END LOOP;
END $test$;

SELECT test_terminal.reject('ordinary_status_denies_horse',
 'SELECT public.get_my_listing_publication_journey_with_terms_v1(test_terminal.uid(1),test_terminal.uid(11),(SELECT request_key FROM listing_publication_private.attempts WHERE id=test_terminal.uid(30100)))','55000');
SELECT test_terminal.reject('ordinary_status_denies_service',
 'SELECT public.get_my_listing_publication_journey_with_terms_v1(test_terminal.uid(1),test_terminal.uid(11),(SELECT request_key FROM listing_publication_private.attempts WHERE id=test_terminal.uid(30200)))','55000');

BEGIN ISOLATION LEVEL REPEATABLE READ;
SELECT test_terminal.reject('reject_repeatable_read',
 'SELECT public.get_my_listing_publication_journey_with_terms_v1(test_terminal.uid(1),test_terminal.uid(11),test_terminal.uid(99999))','25001');
COMMIT;
BEGIN ISOLATION LEVEL SERIALIZABLE;
SELECT test_terminal.reject('reject_serializable',
 'SELECT public.get_my_listing_publication_journey_with_terms_v1(test_terminal.uid(1),test_terminal.uid(11),test_terminal.uid(99999))','25001');
COMMIT;

DO $test$
DECLARE role_name text;denied boolean;
BEGIN
 FOREACH role_name IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
  denied:=false;
  BEGIN
   EXECUTE 'SET LOCAL ROLE '||quote_ident(role_name);
   PERFORM listing_publication_private.require_status_actor_v1('00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000011');
  EXCEPTION WHEN insufficient_privilege THEN denied:=true;
  END;
  PERFORM test_terminal.check('private_helper_denies_'||role_name,denied);
 END LOOP;
 PERFORM test_terminal.check('status_api_only_authenticated',
  has_function_privilege('authenticated','public.get_my_listing_publication_journey_v2(uuid,uuid,uuid)','EXECUTE')
  AND NOT has_function_privilege('anon','public.get_my_listing_publication_journey_v2(uuid,uuid,uuid)','EXECUTE')
  AND NOT has_function_privilege('service_role','public.get_my_listing_publication_journey_v2(uuid,uuid,uuid)','EXECUTE'));
END $test$;

-- Actual authenticated RPC execution, including the owner-only nested helper.
SET ROLE authenticated;
SELECT public.get_my_listing_publication_journey_with_terms_v1(
 '00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000090301');
RESET ROLE;
SELECT test_terminal.check('authenticated_rpc_calls_owner_only_helper',true);

BEGIN;
UPDATE public.profiles SET active_identity_id=test_terminal.uid(12) WHERE id=test_terminal.uid(1);
SELECT test_terminal.check('business_actor_retains_status_access',
 (public.get_my_listing_publication_journey_with_terms_v1(test_terminal.uid(1),test_terminal.uid(12),
  (SELECT request_key FROM listing_publication_private.attempts WHERE id=test_terminal.uid(7000)))->'receipt'->>'state')='deleting');
UPDATE public.profiles SET active_identity_id=test_terminal.uid(11) WHERE id=test_terminal.uid(1);
COMMIT;

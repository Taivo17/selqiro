CREATE TABLE test_terminal.receipt_cases(name text PRIMARY KEY,attempt_id uuid,expected_state text,expected_count bigint,expected jsonb);
INSERT INTO test_terminal.receipt_cases(name,attempt_id,expected_state,expected_count) VALUES
 ('published_with_attached_and_unattached_family',test_terminal.uid(20000),'published',3),
 ('published_ten_photos',test_terminal.uid(30000),'published',10),
 ('deleting_pending_web',test_terminal.uid(7000),'deleting',1),
 ('deleting_pending_source',test_terminal.uid(7010),'deleting',1),
 ('deleted_valid_terminal_receipt',test_terminal.uid(7020),'deleted',0),
 ('missing_terminal_receipt',test_terminal.uid(7030),'deleting',1),
 ('wrong_terminal_receipt_key',test_terminal.uid(7040),'deleting',1),
 ('fresh_storage_presence_after_receipt',test_terminal.uid(7050),'deleting',1),
 ('completed_source_absence',test_terminal.uid(7060),'deleted',0),
 ('wrong_source_hash',test_terminal.uid(7070),'deleting',1),
 ('legacy_no_multipart_deleted',test_terminal.uid(7080),'deleted',0),
 ('missing_cleanup_row',test_terminal.uid(7090),'deleting',1),
 ('published_other_cleanup_reason',test_terminal.uid(71000),'published',0),
 ('published_missing_cleanup',test_terminal.uid(71100),'published',0),
 ('empty_deleted_publication',test_terminal.uid(80000),'deleted',0),
 ('closed_without_publication',test_terminal.uid(90000),NULL,NULL),
 ('unknown_attempt',test_terminal.uid(99999),NULL,NULL);
UPDATE test_terminal.receipt_cases SET expected=listing_publication_private.final_receipt(attempt_id);
DO $test$
DECLARE c record;
BEGIN
 FOR c IN SELECT * FROM test_terminal.receipt_cases LOOP
  PERFORM test_terminal.check('baseline_receipt_'||c.name,
   (c.expected_state IS NULL AND c.expected IS NULL) OR
   (c.expected->>'state'=c.expected_state AND (c.expected->>'files_remaining')::bigint=c.expected_count));
 END LOOP;
END $test$;

CREATE TABLE test_terminal.status_cases(name text PRIMARY KEY,request_key uuid,expected jsonb);
INSERT INTO test_terminal.status_cases(name,request_key)
 SELECT c.name,a.request_key FROM (VALUES
  ('published_family',20000),('published_ten',30000),('deleted_empty',80000),
  ('cancelled',90000),('expired_open',90100),('editable_open',90200),
  ('foreign_account_request',60000)) c(name,id)
 JOIN listing_publication_private.attempts a ON a.id=test_terminal.uid(c.id);
INSERT INTO test_terminal.status_cases(name,request_key) VALUES
 ('closed_intent_no_attempt',test_terminal.uid(90301)),('unknown_intent',test_terminal.uid(99999));
SET request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
UPDATE test_terminal.status_cases SET expected=public.get_my_listing_publication_journey_with_terms_v1(test_terminal.uid(1),test_terminal.uid(11),request_key);

CREATE TABLE test_terminal.auth_cases(name text PRIMARY KEY,claim uuid,expected_user uuid,expected_identity uuid,setup text,expected_code text,expected jsonb);
INSERT INTO test_terminal.auth_cases(name,claim,expected_user,expected_identity,setup,expected_code) VALUES
 ('anonymous_claim',NULL,test_terminal.uid(1),test_terminal.uid(11),'','42501'),
 ('expected_user_changed',test_terminal.uid(1),test_terminal.uid(2),test_terminal.uid(11),'','42501'),
 ('null_expected_identity',test_terminal.uid(1),test_terminal.uid(1),NULL,'','42501'),
 ('active_identity_changed',test_terminal.uid(1),test_terminal.uid(1),test_terminal.uid(12),'','42501'),
 ('profile_missing',test_terminal.uid(1),test_terminal.uid(1),test_terminal.uid(11),'DELETE FROM public.profiles WHERE id=test_terminal.uid(1)','42501'),
 ('identity_inactive',test_terminal.uid(1),test_terminal.uid(1),test_terminal.uid(11),'UPDATE public.identities SET status=''inactive'' WHERE id=test_terminal.uid(11)','42501'),
 ('identity_owner_changed',test_terminal.uid(1),test_terminal.uid(1),test_terminal.uid(11),'UPDATE public.identities SET user_id=test_terminal.uid(2) WHERE id=test_terminal.uid(11)','42501'),
 ('business_member_missing',test_terminal.uid(1),test_terminal.uid(1),test_terminal.uid(12),'UPDATE public.profiles SET active_identity_id=test_terminal.uid(12) WHERE id=test_terminal.uid(1);DELETE FROM public.business_members WHERE user_id=test_terminal.uid(1)','42501'),
 ('business_member_inactive',test_terminal.uid(1),test_terminal.uid(1),test_terminal.uid(12),'UPDATE public.profiles SET active_identity_id=test_terminal.uid(12) WHERE id=test_terminal.uid(1);UPDATE public.business_members SET status=''inactive'' WHERE user_id=test_terminal.uid(1)','42501'),
 ('allowlist_revoked',test_terminal.uid(1),test_terminal.uid(1),test_terminal.uid(11),'DELETE FROM listing_publication_private.hosted_preview_actors WHERE actor_user_id=test_terminal.uid(1)','42501'),
 ('hosted_disabled',test_terminal.uid(1),test_terminal.uid(1),test_terminal.uid(11),'UPDATE listing_publication_private.hosted_preview_settings SET enabled=false','55000'),
 ('storage_contract_changed',test_terminal.uid(1),test_terminal.uid(1),test_terminal.uid(11),'UPDATE storage.buckets SET public=true','55000');

CREATE FUNCTION test_terminal.capture_denial(p_setup text,p_claim uuid,p_user uuid,p_identity uuid)
RETURNS jsonb LANGUAGE plpgsql AS $test$
DECLARE answer jsonb;
BEGIN
 BEGIN
  IF p_setup<>'' THEN EXECUTE p_setup; END IF;
  PERFORM set_config('request.jwt.claim.sub',coalesce(p_claim::text,''),true);
  BEGIN
   PERFORM public.get_my_listing_publication_journey_with_terms_v1(p_user,p_identity,
    (SELECT request_key FROM listing_publication_private.attempts WHERE id=test_terminal.uid(30000)));
   answer:=jsonb_build_object('code','UNEXPECTED_SUCCESS');
  EXCEPTION WHEN OTHERS THEN answer:=jsonb_build_object('code',SQLSTATE,'message',SQLERRM);
  END;
  RAISE EXCEPTION 'rollback_synthetic_case' USING ERRCODE='Z0001';
 EXCEPTION WHEN SQLSTATE 'Z0001' THEN NULL;
 END;
 RETURN answer;
END $test$;
UPDATE test_terminal.auth_cases SET expected=test_terminal.capture_denial(setup,claim,expected_user,expected_identity);
DO $test$
DECLARE c record;
BEGIN
 FOR c IN SELECT * FROM test_terminal.auth_cases LOOP
  PERFORM test_terminal.check('baseline_auth_'||c.name,c.expected->>'code'=c.expected_code);
 END LOOP;
END $test$;

CREATE TABLE test_terminal.proof_calls(object_id uuid,planner text);
CREATE OR REPLACE FUNCTION listing_publication_private.multipart_object_fully_deleted(p_id uuid)
RETURNS boolean LANGUAGE plpgsql SET search_path=pg_catalog,pg_temp AS $proof$
BEGIN
 INSERT INTO test_terminal.proof_calls VALUES(p_id,current_setting('join_collapse_limit'));
 RETURN test_terminal.retained_deleted(p_id);
END $proof$;
SELECT test_terminal.check('instrumented_family_exact_json',
 listing_publication_private.final_receipt(test_terminal.uid(20000))=
 (SELECT expected FROM test_terminal.receipt_cases WHERE name='published_with_attached_and_unattached_family'));
CREATE TEMP TABLE scope_result AS SELECT
 jsonb_agg(object_id ORDER BY object_id) AS calls,
 jsonb_agg(DISTINCT planner) AS nested_planners FROM test_terminal.proof_calls;
TRUNCATE test_terminal.proof_calls;
SELECT listing_publication_private.final_receipt(test_terminal.uid(7000));
SELECT 'STATUS_SCOPE:'||replace(encode(convert_to(jsonb_build_object(
 'calls',r.calls,'nested_planners',r.nested_planners,
 'caller_planner',current_setting('join_collapse_limit'),
 'deleting_calls',(SELECT count(*) FROM test_terminal.proof_calls))::text,'UTF8'),'base64'),E'\n','') AS result
FROM scope_result r;

CREATE FUNCTION public.claim_advertising_review_ai_v1(p_actor_user_id uuid,p_identity_id uuid,p_actor_mode text,p_review_id uuid,p_expected_version uuid,p_request_id uuid,p_kind text,p_policy_version text,p_model text,p_input jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' SET statement_timeout='10s' AS $fn$
DECLARE r advertising_review_private.reviews%ROWTYPE; j advertising_review_ai_private.jobs%ROWTYPE; h text;
 now_value bigint:=floor(extract(epoch FROM statement_timestamp())*1000)::bigint; day_start bigint; language_value text;
BEGIN
 r:=advertising_review_ai_private.authorize(p_actor_user_id,p_identity_id,p_actor_mode,p_review_id);
 IF NOT advertising_drafts_private.valid_id(p_expected_version) OR NOT advertising_drafts_private.valid_id(p_request_id)
  OR advertising_review_ai_private.input_ok(p_kind,p_input) IS NOT TRUE OR p_kind IS NULL
  OR p_policy_version IS NULL OR p_policy_version !~ '^[A-Za-z0-9._-]{1,100}$'
  OR p_model IS NULL OR p_model !~ '^[A-Za-z0-9._-]{1,100}$'
  OR (p_actor_mode='owner' AND p_kind<>'analysis') THEN RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 IF r.version<>p_expected_version OR r.status<>'pending' OR NOT advertising_review_private.is_current(r) THEN
  RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
 IF p_kind='composition' THEN
  SELECT communication_language INTO language_value FROM advertising_review_ai_private.review_metadata WHERE review_id=r.id;
  IF language_value IS NOT NULL AND language_value<>p_input->>'targetLanguage' THEN RAISE EXCEPTION 'AD_REVIEW_AI_INVALID' USING ERRCODE='22023'; END IF;
 END IF;
 h:=encode(sha256(convert_to(jsonb_build_object('actor',p_actor_user_id,'identity',p_identity_id,'mode',p_actor_mode,
  'review',p_review_id,'version',p_expected_version,'kind',p_kind,'policy',p_policy_version,'model',p_model,'input',p_input)::text,'UTF8')),'hex');
 PERFORM pg_advisory_xact_lock(hashtextextended('advertising-review-ai-request:'||p_request_id::text,0));
 SELECT * INTO j FROM advertising_review_ai_private.jobs WHERE id=p_request_id;
 IF FOUND THEN
  IF j.command_sha256<>h THEN RAISE EXCEPTION 'AD_REVIEW_CONFLICT' USING ERRCODE='40001'; END IF;
  RETURN jsonb_build_object('outcome','existing','job',advertising_review_ai_private.job_projection(j));
 END IF;
 -- A durable running reservation never expires into a second provider call.
 -- An interrupted display is informational; an unknown outcome remains reserved.
 SELECT * INTO j FROM advertising_review_ai_private.jobs
  WHERE review_id=r.id AND review_version=r.version AND kind=p_kind
   AND ((p_kind='analysis' AND (state='running' OR (state='completed' AND policy_version=p_policy_version AND model=p_model)))
    OR (p_kind='composition' AND actor_user_id=p_actor_user_id AND state IN ('running','completed')
     AND policy_version=p_policy_version AND model=p_model AND input=p_input))
  ORDER BY created_at DESC,id DESC LIMIT 1;
 IF FOUND THEN RETURN jsonb_build_object('outcome','existing','job',advertising_review_ai_private.job_projection(j)); END IF;
 -- Global serialization closes the different-review admission race. Counters
 -- count reservations, including failures and uncertain writes, before I/O.
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-review-ai-budget-v1',0));
 day_start:=(now_value/86400000)*86400000;
 IF (SELECT count(*) FROM advertising_review_ai_private.jobs WHERE created_at>=day_start)>=100
  OR (SELECT count(*) FROM advertising_review_ai_private.jobs WHERE actor_user_id=p_actor_user_id AND created_at>=day_start)>=20
  OR (p_kind='analysis' AND (SELECT count(*) FROM advertising_review_ai_private.jobs WHERE review_id=r.id AND review_version=r.version AND kind='analysis' AND policy_version=p_policy_version)>=2)
  OR (p_kind='composition' AND (SELECT count(*) FROM advertising_review_ai_private.jobs WHERE review_id=r.id AND actor_user_id=p_actor_user_id AND kind='composition')>=10) THEN
  RETURN jsonb_build_object('outcome','limited','job',NULL);
 END IF;
 INSERT INTO advertising_review_ai_private.jobs(id,actor_user_id,actor_identity_id,actor_mode,review_id,review_version,draft_revision,snapshot_sha256,kind,policy_version,model,input,command_sha256,state,created_at)
 VALUES(p_request_id,p_actor_user_id,p_identity_id,p_actor_mode,r.id,r.version,r.draft_revision,r.snapshot_sha256,p_kind,p_policy_version,p_model,p_input,h,'running',now_value) RETURNING * INTO j;
 RETURN jsonb_build_object('outcome','claimed','job',advertising_review_ai_private.job_projection(j));
END;
$fn$;
REVOKE ALL ON FUNCTION public.claim_advertising_review_ai_v1(uuid,uuid,text,uuid,uuid,uuid,text,text,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.claim_advertising_review_ai_v1(uuid,uuid,text,uuid,uuid,uuid,text,text,text,jsonb) TO service_role;

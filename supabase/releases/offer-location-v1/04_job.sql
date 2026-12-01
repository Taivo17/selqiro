-- A job owns one pointer to an immutable coarse location. Profile changes never move it.
CREATE TABLE offer_location_private.job_locations (
 job_id uuid PRIMARY KEY REFERENCES public.jobs(id) ON DELETE CASCADE,
 binding_id uuid NOT NULL REFERENCES offer_location_private.command_locations(binding_id) ON DELETE RESTRICT
);
ALTER TABLE offer_location_private.job_locations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE offer_location_private.job_locations FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION offer_location_private.invalidate_job_location()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $job_location_invalidate$
BEGIN
 DELETE FROM offer_location_private.job_locations WHERE job_id=NEW.id;
 RETURN NEW;
END;
$job_location_invalidate$;
REVOKE ALL ON FUNCTION offer_location_private.invalidate_job_location() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER job_location_text_changed_v1 AFTER UPDATE OF country_code,city,location_label ON public.jobs
 FOR EACH ROW WHEN (OLD.country_code IS DISTINCT FROM NEW.country_code OR OLD.city IS DISTINCT FROM NEW.city
  OR OLD.location_label IS DISTINCT FROM NEW.location_label)
 EXECUTE FUNCTION offer_location_private.invalidate_job_location();

CREATE FUNCTION public.get_my_job_with_location_v2(p_expected_user_id uuid,p_expected_identity_id uuid,p_job_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET timezone='UTC' SET lock_timeout='2s' AS $job_location_read$
DECLARE reply jsonb;
BEGIN
 PERFORM jobs_private.require_actor(p_expected_user_id,p_expected_identity_id);
 -- One statement snapshot keeps the old owner record and its point in the same revision.
 SELECT jsonb_build_object('job',jobs_private.owner_fields(j,p_expected_user_id),'location',b.location) INTO reply
 FROM public.jobs j LEFT JOIN offer_location_private.job_locations l ON l.job_id=j.id
 LEFT JOIN offer_location_private.command_locations b ON b.binding_id=l.binding_id
  AND b.offer_kind='job' AND b.identity_id=j.identity_id
 WHERE j.id=p_job_id AND j.identity_id=p_expected_identity_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'job_unavailable' USING ERRCODE='42501'; END IF;
 RETURN reply;
END;
$job_location_read$;
REVOKE ALL ON FUNCTION public.get_my_job_with_location_v2(uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_job_with_location_v2(uuid,uuid,uuid) TO authenticated;

-- Save-only V2: original request bytes are retained; V1 content, operations and receipts stay unchanged.
CREATE FUNCTION public.save_my_job_with_location_v2(p_expected_user_id uuid,p_expected_identity_id uuid,p_request_key uuid,
 p_request jsonb,p_location_command jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,pg_temp SET timezone='UTC' SET lock_timeout='2s' AS $job_location_save$
DECLARE j public.jobs%ROWTYPE; r jobs_private.requests%ROWTYPE; bound offer_location_private.command_locations%ROWTYPE;
 job_id uuid; revision bigint; normalized jsonb; fingerprint bytea; reply jsonb; chosen jsonb; current_location jsonb;
 command jsonb; action text; binding uuid; changed boolean:=false; t timestamptz; account_owner uuid;
BEGIN
 IF auth.uid() IS NULL OR auth.uid() IS DISTINCT FROM p_expected_user_id THEN
  RAISE EXCEPTION 'job_identity_forbidden' USING ERRCODE='42501'; END IF;
 -- New confirmed-place writes use current launch owner admission, including private profiles.
 -- Existing V1 business-member writes and their receipts are not changed by this release.
 -- The shared owner admission locks account availability before profile/identity/business rows.
 PERFORM profile_location_private.lock_owner(p_expected_user_id,p_expected_identity_id);
 PERFORM jobs_private.require_actor(p_expected_user_id,p_expected_identity_id);
 PERFORM jobs_private.require_key(p_request_key);
 IF p_request IS NULL OR jsonb_typeof(p_request)<>'object' OR octet_length(p_request::text)>120000
  OR (SELECT count(*) FROM jsonb_object_keys(p_request))<>5
  OR NOT p_request ?& ARRAY['job_id','expected_revision','content','policy_snapshot','location'] THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 command:=p_request->'location'; action:=command->>'action';
 IF jsonb_typeof(command) IS DISTINCT FROM 'object' OR action IS NULL OR action NOT IN('select','keep','clear') THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 IF action='select' THEN
  IF (SELECT count(*) FROM jsonb_object_keys(command))<>2 OR NOT command ? 'selection'
   OR jsonb_typeof(command->'selection') IS DISTINCT FROM 'object'
   OR (SELECT count(*) FROM jsonb_object_keys(command->'selection'))<>3
   OR NOT (command->'selection') ?& ARRAY['location','proof','expires_at']
   OR NOT profile_location_private.valid_location(command#>'{selection,location}')
   OR jsonb_typeof(command#>'{selection,proof}') IS DISTINCT FROM 'string'
   OR char_length(command#>>'{selection,proof}') NOT BETWEEN 1 AND 16384
   OR command#>>'{selection,proof}' !~ '^[A-Za-z0-9._-]+$'
   OR jsonb_typeof(command#>'{selection,expires_at}') IS DISTINCT FROM 'number'
   OR command#>>'{selection,expires_at}' !~ '^[1-9][0-9]{0,15}$' THEN
   RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 ELSIF (SELECT count(*) FROM jsonb_object_keys(command))<>1 THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 fingerprint:=sha256(convert_to(jsonb_build_object('identity',p_expected_identity_id,'operation','save','request',p_request)::text,'UTF8'));
 SELECT * INTO r FROM jobs_private.requests WHERE actor_user_id=p_expected_user_id AND request_key=p_request_key;
 IF FOUND THEN
  IF r.identity_id IS DISTINCT FROM p_expected_identity_id OR r.operation IS DISTINCT FROM 'save'
   OR r.request_hash IS DISTINCT FROM fingerprint OR r.request IS DISTINCT FROM p_request OR r.result->>'schema_version' IS DISTINCT FROM '2' THEN
   RAISE EXCEPTION 'job_request_conflict' USING ERRCODE='22023'; END IF;
  SELECT * INTO bound FROM offer_location_private.command_locations
   WHERE user_id=p_expected_user_id AND offer_kind='job' AND request_key=p_request_key;
  IF NOT FOUND OR bound.identity_id IS DISTINCT FROM p_expected_identity_id
   OR r.result->'location' IS DISTINCT FROM coalesce(bound.location,'null'::jsonb) THEN
   RAISE EXCEPTION 'job_request_conflict' USING ERRCODE='22023'; END IF;
  -- Historical replay is independent of the current revision and of expired selection proofs.
  RETURN r.result;
 END IF;
 IF EXISTS(SELECT 1 FROM offer_location_private.command_locations
  WHERE user_id=p_expected_user_id AND offer_kind='job' AND request_key=p_request_key)
  OR p_location_command->>'action'='replay' THEN
  RAISE EXCEPTION 'job_request_conflict' USING ERRCODE='40001'; END IF;
 IF p_location_command->>'action' IS DISTINCT FROM action THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 SELECT CASE WHEN i.type='private' THEN i.user_id WHEN i.type='business' THEN b.owner_user_id END
 INTO account_owner FROM public.identities i LEFT JOIN public.business_accounts b ON b.id=i.business_account_id
 WHERE i.id=p_expected_identity_id;
 PERFORM jobs_private.require_available_accounts_v1(p_expected_user_id,account_owner);
 IF jsonb_typeof(p_request->'job_id') NOT IN('string','null')
  OR jsonb_typeof(p_request->'expected_revision') NOT IN('string','null') THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 job_id:=(p_request->>'job_id')::uuid;
 IF job_id IS NOT NULL THEN
  revision:=jobs_private.require_revision(p_request->>'expected_revision');
  SELECT * INTO j FROM public.jobs WHERE id=job_id AND identity_id=p_expected_identity_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'job_unavailable' USING ERRCODE='42501'; END IF;
  IF j.edit_revision<>revision THEN RAISE EXCEPTION 'job_edit_conflict' USING ERRCODE='40001'; END IF;
  SELECT b.location INTO current_location FROM offer_location_private.job_locations l
   JOIN offer_location_private.command_locations b ON b.binding_id=l.binding_id AND b.offer_kind='job'
   AND b.identity_id=p_expected_identity_id WHERE l.job_id=j.id;
 ELSIF p_request->>'expected_revision' IS NOT NULL THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 normalized:=jobs_private.normalize_content(p_request->'content');
 chosen:=offer_location_private.resolve_location(p_expected_user_id,p_expected_identity_id,'job',p_request_key,p_location_command,current_location);
 IF action='select' AND chosen IS DISTINCT FROM command#>'{selection,location}'
  OR action='clear' AND chosen IS NOT NULL THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 IF chosen IS NOT NULL AND (chosen->>'country_code' IS DISTINCT FROM normalized->>'countryCode'
  OR chosen->>'place_name' IS DISTINCT FROM normalized->>'city' OR normalized->>'locationLabel' IS NOT NULL) THEN
  RAISE EXCEPTION 'job_command_invalid' USING ERRCODE='22023'; END IF;
 IF job_id IS NULL OR j.status='draft' THEN
  IF p_request->'policy_snapshot' IS DISTINCT FROM '[]'::jsonb THEN
   RAISE EXCEPTION 'job_draft_policy_invalid' USING ERRCODE='22023'; END IF;
 ELSE PERFORM jobs_private.accept_policies(p_expected_user_id,p_expected_identity_id,p_request->'policy_snapshot'); END IF;
 t:=clock_timestamp();
 IF job_id IS NULL THEN
  INSERT INTO public.jobs(identity_id,created_by_user_id,title,description,category,country_code,city,location_label,
   workplace_type,employment_type,working_time,salary_min,salary_max,salary_currency,salary_period,created_at,updated_at)
  VALUES(p_expected_identity_id,p_expected_user_id,normalized->>'title',normalized->>'description',normalized->>'category',normalized->>'countryCode',
   normalized->>'city',normalized->>'locationLabel',normalized->>'workplaceType',normalized->>'employmentType',normalized->>'workingTime',
   (normalized->>'salaryMin')::numeric,(normalized->>'salaryMax')::numeric,normalized->>'salaryCurrency',normalized->>'salaryPeriod',t,t)
  RETURNING * INTO j; changed:=true;
 ELSIF jobs_private.content(j) IS DISTINCT FROM normalized OR current_location IS DISTINCT FROM chosen THEN
  UPDATE public.jobs SET title=normalized->>'title',description=normalized->>'description',category=normalized->>'category',
   country_code=normalized->>'countryCode',city=normalized->>'city',location_label=normalized->>'locationLabel',
   workplace_type=normalized->>'workplaceType',employment_type=normalized->>'employmentType',working_time=normalized->>'workingTime',
   salary_min=(normalized->>'salaryMin')::numeric,salary_max=(normalized->>'salaryMax')::numeric,
   salary_currency=normalized->>'salaryCurrency',salary_period=normalized->>'salaryPeriod',edit_revision=edit_revision+1,updated_at=t
  WHERE id=j.id RETURNING * INTO j; changed:=true;
 END IF;
 binding:=offer_location_private.bind_location(p_expected_user_id,p_expected_identity_id,'job',p_request_key,chosen);
 IF chosen IS NULL THEN DELETE FROM offer_location_private.job_locations l WHERE l.job_id=j.id;
 ELSE INSERT INTO offer_location_private.job_locations(job_id,binding_id) VALUES(j.id,binding)
  ON CONFLICT ON CONSTRAINT job_locations_pkey DO UPDATE SET binding_id=EXCLUDED.binding_id; END IF;
 reply:=jsonb_build_object('schema_version',2,'actor_user_id',p_expected_user_id,'identity_id',p_expected_identity_id,
  'request_key',p_request_key,'operation','save','job',jobs_private.owner_fields(j,p_expected_user_id),'changed',changed,'location',chosen);
 INSERT INTO jobs_private.requests(actor_user_id,request_key,identity_id,operation,request,request_hash,result)
  VALUES(p_expected_user_id,p_request_key,p_expected_identity_id,'save',p_request,fingerprint,reply);
 PERFORM offer_location_private.consume_selection(p_expected_user_id,p_expected_identity_id,p_location_command);
 RETURN reply;
END;
$job_location_save$;
REVOKE ALL ON FUNCTION public.save_my_job_with_location_v2(uuid,uuid,uuid,jsonb,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.save_my_job_with_location_v2(uuid,uuid,uuid,jsonb,jsonb) TO authenticated;

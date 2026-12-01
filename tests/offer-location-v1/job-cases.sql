-- Synthetic isolated fixture only. Load job-fixture.py output into a fresh database first.
CREATE FUNCTION pg_temp.assert_job_location(ok boolean, message text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'job location assertion failed: %',message; END IF; END $$;
CREATE FUNCTION pg_temp.job_location_error(command text, expected_state text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE actual text;
BEGIN
 BEGIN EXECUTE command;
 EXCEPTION WHEN OTHERS THEN GET STACKED DIAGNOSTICS actual=RETURNED_SQLSTATE;
  IF actual IS DISTINCT FROM expected_state THEN RAISE EXCEPTION 'expected %, got % for %',expected_state,actual,command; END IF;
  RETURN;
 END;
 RAISE EXCEPTION 'expected error % for %',expected_state,command;
END $$;

INSERT INTO auth.users(id,created_at) VALUES
 ('10000000-0000-4000-8000-000000000001',now()),('10000000-0000-4000-8000-000000000002',now()),('10000000-0000-4000-8000-000000000003',now());
INSERT INTO public.business_accounts(id,owner_user_id,status,name) VALUES
 ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','active','Synthetic business');
INSERT INTO public.identities(id,type,user_id,business_account_id,status) VALUES
 ('20000000-0000-4000-8000-000000000001','private','10000000-0000-4000-8000-000000000001',NULL,'active'),
 ('20000000-0000-4000-8000-000000000002','business',NULL,'30000000-0000-4000-8000-000000000001','active'),
 ('20000000-0000-4000-8000-000000000003','private','10000000-0000-4000-8000-000000000002',NULL,'active');
INSERT INTO public.business_members VALUES
 ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','active'),
 ('30000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000003','active');
INSERT INTO public.profiles(id,active_identity_id) VALUES
 ('10000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001'),
 ('10000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000003'),
 ('10000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000002');
INSERT INTO public.identity_profiles(identity_id,slug,display_name,country,city) VALUES
 ('20000000-0000-4000-8000-000000000001','synthetic-private','Synthetic private','Eesti','Paide'),
 ('20000000-0000-4000-8000-000000000002','synthetic-business','Synthetic business','Eesti','Paide'),
 ('20000000-0000-4000-8000-000000000003','synthetic-other','Synthetic other','Eesti','Tartu');
INSERT INTO listing_publication_private.hosted_preview_actors(actor_user_id) SELECT id FROM auth.users;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',false);
SELECT set_config('request.jwt.claim.role','authenticated',false);

DO $job_cases$
DECLARE u uuid:='10000000-0000-4000-8000-000000000001'; i uuid:='20000000-0000-4000-8000-000000000001';
 business uuid:='20000000-0000-4000-8000-000000000002'; other_user uuid:='10000000-0000-4000-8000-000000000002';
 other_identity uuid:='20000000-0000-4000-8000-000000000003'; member uuid:='10000000-0000-4000-8000-000000000003';
 point jsonb:='{"country_code":"EE","country_name":"Eesti","place_name":"Paide","region_name":"Järvamaa","latitude":58.885,"longitude":25.558,"precision":"locality","source":"geoapify","source_id":"synthetic-paide","source_kind":"city"}';
 point2 jsonb; point3 jsonb; content jsonb:='{"title":"Synthetic task","description":"A synthetic task","category":"other","countryCode":"EE","city":"Paide","locationLabel":null,"workplaceType":"on_site","employmentType":"task","workingTime":null,"salaryMin":null,"salaryMax":null,"salaryCurrency":null,"salaryPeriod":null}';
 original_content jsonb; req jsonb; first_request jsonb; first_reply jsonb; reply jsonb; old_reply jsonb; old_key uuid:=gen_random_uuid();
 first_key uuid:=gen_random_uuid(); key uuid; ticket uuid; job_value uuid; business_job uuid; legacy_id uuid; revision text; before_count bigint; policies jsonb;
BEGIN
 PERFORM pg_temp.assert_job_location(has_function_privilege('authenticated','public.save_my_job_with_location_v2(uuid,uuid,uuid,jsonb,jsonb)','EXECUTE'), 'authenticated V2 save grant');
 PERFORM pg_temp.assert_job_location(NOT has_function_privilege('anon','public.save_my_job_with_location_v2(uuid,uuid,uuid,jsonb,jsonb)','EXECUTE'), 'anonymous V2 save denied');
 PERFORM pg_temp.assert_job_location(NOT has_function_privilege('authenticated','public.prepare_profile_location_v1(uuid,uuid,jsonb)','EXECUTE'), 'browser cannot register trusted point');
 PERFORM pg_temp.assert_job_location(NOT has_table_privilege('authenticated','offer_location_private.job_locations','INSERT'), 'closed job pointer table');
 PERFORM pg_temp.assert_job_location(NOT has_table_privilege('authenticated','offer_location_private.command_locations','SELECT'), 'closed immutable location bindings');
 RAISE NOTICE 'PASS job location ACL boundary';

 original_content:=content;
 old_reply:=public.save_my_job_v1(u,i,old_key,NULL,NULL,content,'[]'); legacy_id:=(old_reply#>>'{job,job_id}')::uuid;
 PERFORM pg_temp.assert_job_location(old_reply->>'schema_version'='1' AND (SELECT count(*) FROM jsonb_object_keys(old_reply#>'{job,content}'))=13, 'old save/content contract unchanged');
 req:=jsonb_build_object('job_id',NULL,'expected_revision',NULL,'content',content,'policy_snapshot','[]'::jsonb,'location',jsonb_build_object('action','clear'));
 PERFORM pg_temp.job_location_error(format('SELECT public.save_my_job_with_location_v2(%L,%L,%L,%L::jsonb,%L::jsonb)',u,i,old_key,req,'{"action":"clear"}'),'22023');
 PERFORM pg_temp.assert_job_location(NOT EXISTS(SELECT 1 FROM offer_location_private.command_locations WHERE user_id=u AND request_key=old_key AND offer_kind='job'), 'old receipt cannot acquire a location retroactively');
 PERFORM pg_temp.assert_job_location(public.save_my_job_v1(u,i,old_key,NULL,NULL,content,'[]')=old_reply,'old replay result is exact');
 RAISE NOTICE 'PASS legacy job request and 13-key content preserved; retrobinding refused';

 INSERT INTO profile_location_private.profile_locations(identity_id,location) VALUES(i,point);
 ticket:=(public.prepare_profile_location_v1(u,i,point)->>'selection_id')::uuid;
 first_request:=jsonb_build_object('job_id',NULL,'expected_revision',NULL,'content',content,'policy_snapshot','[]'::jsonb,
  'location',jsonb_build_object('action','select','selection',jsonb_build_object('location',point,'proof','synthetic.proof','expires_at',4102444800)));
 first_reply:=public.save_my_job_with_location_v2(u,i,first_key,first_request,jsonb_build_object('action','select','selection_id',ticket));
 job_value:=(first_reply#>>'{job,job_id}')::uuid;
 PERFORM pg_temp.assert_job_location(first_reply#>>'{job,edit_revision}'='1' AND first_reply->'location'=point,'new private task stores point with revision1');
 PERFORM pg_temp.assert_job_location(NOT EXISTS(SELECT 1 FROM profile_location_private.selections WHERE selection_id=ticket),'selected ticket consumed once');
 PERFORM pg_temp.assert_job_location(public.get_my_job_with_location_v2(u,i,job_value)->'location'=point,'owner envelope has saved point');
 point2:=jsonb_set(point,'{latitude}','58.886');
 UPDATE profile_location_private.profile_locations SET location=point2 WHERE identity_id=i;
 PERFORM pg_temp.assert_job_location(public.get_my_job_with_location_v2(u,i,job_value)->'location'=point,'profile edits cannot move task point');
 PERFORM pg_temp.assert_job_location(public.save_my_job_with_location_v2(u,i,first_key,first_request,'{"action":"replay"}')=first_reply,'same request replays without ticket/proof');
 PERFORM pg_temp.job_location_error(format('UPDATE offer_location_private.command_locations SET location=%L WHERE user_id=%L AND request_key=%L',point2,u,first_key),'55000');
 RAISE NOTICE 'PASS frozen offer location, one-use selection, exact historical replay and immutable binding';

 key:=gen_random_uuid(); ticket:=(public.prepare_profile_location_v1(u,i,point2)->>'selection_id')::uuid;
 req:=jsonb_set(jsonb_set(jsonb_set(first_request,'{job_id}',to_jsonb(job_value)),'{expected_revision}','"1"'),'{location,selection,location}',point2);
 reply:=public.save_my_job_with_location_v2(u,i,key,req,jsonb_build_object('action','select','selection_id',ticket));
 PERFORM pg_temp.assert_job_location(reply#>>'{job,edit_revision}'='2' AND reply->'changed'='true' AND reply#>'{job,content}'=content,'point-only save advances exactly one revision');
 req:=jsonb_set(jsonb_set(req,'{expected_revision}','"2"'),'{location}','{"action":"keep"}');
 reply:=public.save_my_job_with_location_v2(u,i,gen_random_uuid(),req,'{"action":"keep"}');
 PERFORM pg_temp.assert_job_location(reply#>>'{job,edit_revision}'='2' AND reply->'changed'='false' AND reply->'location'=point2,'same point keep is a no-op revision');
 PERFORM pg_temp.assert_job_location(public.save_my_job_with_location_v2(u,i,first_key,first_request,'{"action":"replay"}')=first_reply,'old receipt stays historical after later point change');
 PERFORM pg_temp.assert_job_location(public.get_my_job_with_location_v2(u,i,job_value)->'location'=point2,'replay cannot reset latest point');
 RAISE NOTICE 'PASS point-only CAS and unchanged keep revision semantics';

 point3:=point||'{"place_name":"Tartu","region_name":"Tartumaa","source_id":"synthetic-tartu","latitude":58.38,"longitude":26.72}'::jsonb;
 content:=content||'{"city":"Tartu","title":"Changed content and place"}'::jsonb;
 ticket:=(public.prepare_profile_location_v1(u,i,point3)->>'selection_id')::uuid;
 req:=jsonb_set(jsonb_set(req,'{content}',content),'{location}',jsonb_build_object('action','select','selection',jsonb_build_object('location',point3,'proof','synthetic.proof','expires_at',4102444800)));
 reply:=public.save_my_job_with_location_v2(u,i,gen_random_uuid(),req,jsonb_build_object('action','select','selection_id',ticket));
 PERFORM pg_temp.assert_job_location(reply#>>'{job,edit_revision}'='3' AND reply->'location'=point3 AND reply#>'{job,content}'=content,'content plus location is one atomic revision');
 key:=gen_random_uuid();
 PERFORM pg_temp.job_location_error(format('SELECT public.save_my_job_with_location_v2(%L,%L,%L,%L::jsonb,%L::jsonb)',u,i,key,req,'{"action":"keep"}'),'22023');
 PERFORM pg_temp.assert_job_location(NOT EXISTS(SELECT 1 FROM offer_location_private.command_locations WHERE user_id=u AND request_key=key),'bad command cannot bind');
 req:=jsonb_set(req,'{location}','{"action":"keep"}');
 PERFORM pg_temp.job_location_error(format('SELECT public.save_my_job_with_location_v2(%L,%L,%L,%L::jsonb,%L::jsonb)',u,i,key,req,'{"action":"keep"}'),'40001');
 PERFORM pg_temp.assert_job_location((public.get_my_job_with_location_v2(u,i,job_value)#>>'{job,edit_revision}')='3','stale CAS changes nothing');
 RAISE NOTICE 'PASS content and point commit together; mismatched command and stale revision are rejected';

 req:=jsonb_set(jsonb_set(req,'{expected_revision}','"3"'),'{location}','{"action":"clear"}');
 reply:=public.save_my_job_with_location_v2(u,i,gen_random_uuid(),req,'{"action":"clear"}');
 PERFORM pg_temp.assert_job_location(reply#>>'{job,edit_revision}'='4' AND reply->'location'='null'::jsonb,'explicit clear increments once');
 PERFORM pg_temp.assert_job_location(NOT EXISTS(SELECT 1 FROM offer_location_private.job_locations l WHERE l.job_id=job_value),'clear removes pointer');
 ticket:=(public.prepare_profile_location_v1(u,i,point3)->>'selection_id')::uuid;
 req:=jsonb_set(jsonb_set(req,'{expected_revision}','"4"'),'{location}',jsonb_build_object('action','select','selection',jsonb_build_object('location',point3,'proof','synthetic.proof','expires_at',4102444800)));
 reply:=public.save_my_job_with_location_v2(u,i,gen_random_uuid(),req,jsonb_build_object('action','select','selection_id',ticket));
 content:=content||'{"title":"Legacy title only"}'::jsonb;
 reply:=public.save_my_job_v1(u,i,gen_random_uuid(),job_value,'5',content,'[]');
 PERFORM pg_temp.assert_job_location(public.get_my_job_with_location_v2(u,i,job_value)->'location'=point3,'legacy non-location edit keeps point');
 content:=content||'{"countryCode":"FI","city":"Helsinki"}'::jsonb;
 reply:=public.save_my_job_v1(u,i,gen_random_uuid(),job_value,'6',content,'[]');
 PERFORM pg_temp.assert_job_location(public.get_my_job_with_location_v2(u,i,job_value)->'location'='null'::jsonb,'legacy city/country edit invalidates stale point');
 PERFORM pg_temp.assert_job_location(reply#>>'{job,edit_revision}'='7','legacy invalidation adds no second revision');
 PERFORM pg_temp.assert_job_location(public.save_my_job_with_location_v2(u,i,first_key,first_request,'{"action":"replay"}')=first_reply,'historical v2 receipt survives legacy invalidation');
 RAISE NOTICE 'PASS clear, legacy edit invalidation and unchanged V1 revision accounting';

 key:=gen_random_uuid();ticket:=gen_random_uuid();
 INSERT INTO profile_location_private.selections(selection_id,user_id,identity_id,location,created_at,expires_at)
 VALUES(ticket,u,i,point,clock_timestamp()-interval '2 minutes',clock_timestamp()-interval '1 minute');
 SELECT count(*) INTO before_count FROM public.jobs;
 PERFORM pg_temp.job_location_error(format('SELECT public.save_my_job_with_location_v2(%L,%L,%L,%L::jsonb,%L::jsonb)',u,i,key,first_request,jsonb_build_object('action','select','selection_id',ticket)),'22023');
 PERFORM pg_temp.assert_job_location((SELECT count(*) FROM public.jobs)=before_count,'expired ticket cannot create job');
 PERFORM pg_temp.assert_job_location(NOT EXISTS(SELECT 1 FROM jobs_private.requests WHERE actor_user_id=u AND request_key=key),'expired ticket creates no receipt');
 ticket:=(public.prepare_profile_location_v1(other_user,other_identity,point)->>'selection_id')::uuid;
 PERFORM pg_temp.job_location_error(format('SELECT public.save_my_job_with_location_v2(%L,%L,%L,%L::jsonb,%L::jsonb)',u,i,key,first_request,jsonb_build_object('action','select','selection_id',ticket)),'42501');
 PERFORM pg_temp.job_location_error(format('SELECT public.prepare_profile_location_v1(%L,%L,%L::jsonb)',u,i,point||'{"precision":"exact","source_kind":"building"}'::jsonb),'22023');
 RAISE NOTICE 'PASS expired, cross-actor and exact-address points cannot be persisted';

 UPDATE public.profiles SET active_identity_id=business WHERE id=u;
 PERFORM pg_temp.job_location_error(format('SELECT public.save_my_job_with_location_v2(%L,%L,%L,%L::jsonb,%L::jsonb)',u,i,key,first_request,'{"action":"clear"}'),'42501');
 ticket:=(public.prepare_profile_location_v1(u,business,point)->>'selection_id')::uuid;
 reply:=public.save_my_job_with_location_v2(u,business,gen_random_uuid(),first_request,jsonb_build_object('action','select','selection_id',ticket));
 PERFORM pg_temp.assert_job_location(reply#>>'{job,identity_id}'=business::text AND reply->'location'=point,'business owner can save confirmed coarse point');
 business_job:=(reply#>>'{job,job_id}')::uuid;
 policies:='[{"documentId":"50000000-0000-0000-0000-000000000001","version":"1","contentHash":"testhash","accepted":true}]';
 reply:=public.publish_my_job_v1(u,business,gen_random_uuid(),business_job,'1',policies);
 PERFORM pg_temp.assert_job_location(reply->>'schema_version'='1' AND reply#>>'{job,status}'='published','separate legacy publication contract succeeds after V2 save');
 PERFORM pg_temp.assert_job_location(public.get_my_job_with_location_v2(u,business,business_job)->'location'=point,'publication keeps saved point');
 req:=jsonb_set(jsonb_set(jsonb_set(first_request,'{job_id}',to_jsonb(business_job)),'{expected_revision}','"2"'),'{location}','{"action":"keep"}');
 PERFORM pg_temp.job_location_error(format('SELECT public.save_my_job_with_location_v2(%L,%L,%L,%L::jsonb,%L::jsonb)',u,business,gen_random_uuid(),req,'{"action":"keep"}'),'42501');
 req:=jsonb_set(jsonb_set(req,'{policy_snapshot}',policies),'{content,title}','"Published edit"');
 reply:=public.save_my_job_with_location_v2(u,business,gen_random_uuid(),req,'{"action":"keep"}');
 PERFORM pg_temp.assert_job_location(reply#>>'{job,edit_revision}'='3' AND reply#>>'{job,status}'='published','published V2 edit retains required policy gate');
 RAISE NOTICE 'PASS real publication and policy gates remain authoritative after V2 location save';
 PERFORM set_config('request.jwt.claim.sub',member::text,true);
 req:=jsonb_set(first_request,'{location}','{"action":"clear"}');
 PERFORM pg_temp.job_location_error(format('SELECT public.save_my_job_with_location_v2(%L,%L,%L,%L::jsonb,%L::jsonb)',member,business,key,req,'{"action":"clear"}'),'42501');
 reply:=public.save_my_job_v1(member,business,gen_random_uuid(),NULL,NULL,original_content,'[]');
 PERFORM pg_temp.assert_job_location(reply->>'schema_version'='1','legacy business-member behavior remains accepted');
 PERFORM set_config('request.jwt.claim.sub',u::text,true);
 UPDATE auth.users SET banned_until=clock_timestamp()+interval '1 day' WHERE id=u;
 PERFORM pg_temp.job_location_error(format('SELECT public.save_my_job_with_location_v2(%L,%L,%L,%L::jsonb,%L::jsonb)',u,business,key,req,'{"action":"clear"}'),'42501');
 UPDATE auth.users SET banned_until=NULL WHERE id=u;
 RAISE NOTICE 'PASS private/business owner admission, active-profile switch and account availability; V1 member contract preserved';
END;
$job_cases$;

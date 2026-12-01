-- Bounded metadata only. No application, Auth or Storage rows are read.
WITH requested_functions(signature) AS (VALUES
('account_lifecycle_private.account_is_available(uuid)'),
('listing_publication_private.allocate_managed_publication_attempt_v1(uuid,uuid,uuid,bytea,jsonb,jsonb)'),
('listing_publication_private.apply_final(uuid,jsonb,text)'),
('listing_publication_private.assert_final_last_boundary(uuid)'),
('listing_publication_private.assert_non_horse_attempt_v1(uuid)'),
('listing_publication_private.assert_ordinary_publication_v1(uuid)'),
('listing_publication_private.final_material(uuid)'),
('listing_publication_private.final_receipt(uuid)'),
('listing_publication_private.guard_closed_journey_request()'),
('listing_publication_private.guard_managed_listing()'),
('listing_publication_private.normalize_images(jsonb)'),
('listing_publication_private.pending_upload_reserved_bytes_v1(uuid)'),
('listing_publication_private.protect_attempt()'),
('listing_publication_private.protect_publication()'),
('listing_publication_private.require_actor(uuid,uuid)'),
('listing_publication_private.require_policies()'),
('listing_publication_private.snapshot(uuid)'),
('listing_publication_private.upload_object_is_published_web_v1(uuid)'),
('public.cancel_my_service_publication_v1(uuid,uuid,uuid,uuid)'),
('public.get_my_listing_publication_confirmation_v1(uuid,uuid,uuid)'),
('public.get_my_service_publication_attempt_v1(uuid,uuid,uuid,uuid)'),
('public.get_my_service_publication_snapshot_v1(uuid,uuid,uuid)'),
('public.get_public_service_v1(uuid)'),
('public.listing_create_category_path_valid_v1(jsonb)'),
('public.listing_final_guard_state_v1(bigint)'),
('public.normalize_listing_basics_v1(jsonb)'),
('public.normalize_listing_create_location_v1(jsonb)'),
('public.normalize_listing_creation_v1(jsonb)'),
('public.normalize_listing_price_v1(jsonb)'),
('public.prepare_my_listing_publication_v1(uuid,uuid,uuid,jsonb,jsonb)'),
('public.prepare_my_service_publication_v1(uuid,uuid,uuid,uuid,text,jsonb,jsonb,jsonb)'),
('public.publish_my_listing_v1(uuid,uuid,uuid,text)'),
('public.publish_my_service_v1(uuid,uuid,uuid,uuid)'),
('public.require_listing_create_keys_v1(jsonb,text[])'),
('public.set_my_service_activity_v1(uuid,uuid,uuid,text,text,text)'),
('service_publication_private.accept_shown_policies(uuid,uuid,jsonb)'),
('service_publication_private.advance_revision()'),
('service_publication_private.assert_actor(uuid,uuid)'),
('service_publication_private.attempt_publication_matches(uuid,uuid,uuid)'),
('service_publication_private.close_published_attempt(uuid,uuid,uuid)'),
('service_publication_private.content(public.services)'),
('service_publication_private.content_snapshot(uuid)'),
('service_publication_private.current_policies()'),
('service_publication_private.has_current_publication(uuid)'),
('service_publication_private.image_projection(uuid,boolean)'),
('service_publication_private.is_public(uuid)'),
('service_publication_private.normalize_content(public.services,jsonb)'),
('service_publication_private.normalize_gallery(uuid,uuid,jsonb)'),
('service_publication_private.protect_receipt()'),
('service_publication_private.require_policies()'),
('service_publication_private.snapshot(uuid)'),
('service_publication_private.start_activity()'),
('service_publication_private.visible_to_viewer(uuid)')
), requested_columns(relation,name) AS (VALUES
('listing_publication_private.attempts','id'),
('listing_publication_private.attempts','actor_user_id'),
('listing_publication_private.attempts','identity_id'),
('listing_publication_private.attempts','request_key'),
('listing_publication_private.attempts','intent_sha256'),
('listing_publication_private.attempts','payload'),
('listing_publication_private.attempts','state'),
('listing_publication_private.publications','attempt_id'),
('listing_publication_private.publications','listing_id'),
('listing_publication_private.publications','state'),
('public.listings','id'),
('public.listings','identity_id'),
('public.listings','created_by_user_id'),
('public.listings','country'),
('public.listings','city'),
('public.listings','listing_lat'),
('public.listings','listing_lng'),
('public.services','id'),
('public.services','identity_id'),
('public.services','country'),
('public.services','city'),
('public.services','service_lat'),
('public.services','service_lng'),
('public.services','edit_revision'),
('service_publication_private.commands','attempt_id'),
('service_publication_private.commands','actor_user_id'),
('service_publication_private.commands','identity_id'),
('service_publication_private.commands','request_key'),
('service_publication_private.commands','service_id'),
('service_publication_private.commands','state'),
('service_publication_private.commands','published_revision'),
('service_publication_private.events','id'),
('service_publication_private.events','service_id'),
('service_publication_private.events','submission_key'),
('service_publication_private.events','content_snapshot'),
('service_publication_private.events','content_hash')
), requested_keys(relation,names) AS (VALUES
('listing_publication_private.attempts',ARRAY['id']::text[]),
('listing_publication_private.attempts',ARRAY['actor_user_id','request_key']::text[]),
('listing_publication_private.publications',ARRAY['attempt_id']::text[]),
('listing_publication_private.publications',ARRAY['listing_id']::text[]),
('public.listings',ARRAY['id']::text[]),
('public.services',ARRAY['id']::text[]),
('service_publication_private.commands',ARRAY['attempt_id']::text[]),
('service_publication_private.commands',ARRAY['actor_user_id','request_key']::text[]),
('service_publication_private.events',ARRAY['id']::text[]),
('service_publication_private.events',ARRAY['submission_key']::text[])
), functions AS MATERIALIZED (
 SELECT w.signature,p.*,n.nspname,l.lanname FROM requested_functions w
 LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)
 LEFT JOIN pg_namespace n ON n.oid=p.pronamespace
 LEFT JOIN pg_language l ON l.oid=p.prolang
), roles AS (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object(
 'format','selqiro-offer-location-retained-domain-catalog-v1',
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',signature,'present',p.oid IS NOT NULL,
  'overloads',(SELECT count(*) FROM pg_proc x WHERE x.pronamespace=p.pronamespace AND x.proname=p.proname),
  'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',p.lanname,
  'arguments',pg_get_function_identity_arguments(p.oid),'result',pg_get_function_result(p.oid),
  'definer',p.prosecdef,'strict',p.proisstrict,'volatility',p.provolatile,'parallel',p.proparallel,
  'leakproof',p.proleakproof,'config',to_jsonb(p.proconfig),
  'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
  'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
  'grants',(SELECT jsonb_agg(jsonb_build_object('role',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type COLLATE "C")
   FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
  'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
   ORDER BY r.rolname COLLATE "C") FROM roles r)) ORDER BY signature COLLATE "C") FROM functions p),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,'present',a.attnum IS NOT NULL,
  'relation_kind',c.relkind,'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,
  'generated',a.attgenerated,'identity',a.attidentity)
  ORDER BY w.relation COLLATE "C",w.name COLLATE "C") FROM requested_columns w
  LEFT JOIN pg_class c ON c.oid=to_regclass(w.relation)
  LEFT JOIN pg_attribute a ON a.attrelid=c.oid AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'keys',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'columns',w.names,
  'valid_unique_key',EXISTS(SELECT 1 FROM pg_index i WHERE i.indrelid=to_regclass(w.relation)
   AND i.indisunique AND i.indisvalid AND i.indisready AND i.indpred IS NULL AND i.indexprs IS NULL
   AND i.indnatts=i.indnkeyatts AND (SELECT array_agg(a.attname::text ORDER BY k.ord)
    FROM unnest(i.indkey::smallint[]) WITH ORDINALITY k(num,ord)
    JOIN pg_attribute a ON a.attrelid=i.indrelid AND a.attnum=k.num)=w.names))
  ORDER BY w.relation COLLATE "C",w.names::text COLLATE "C") FROM requested_keys w),
 'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,
  'enabled',t.tgenabled,'definition',pg_get_triggerdef(t.oid),
  'function',t.tgfoid::regprocedure::text,'function_owner',pg_get_userbyid(p.proowner),
  'function_definer',p.prosecdef,'function_config',to_jsonb(p.proconfig),
  'function_body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'))
  ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C",t.tgname COLLATE "C"),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace JOIN pg_proc p ON p.oid=t.tgfoid
  WHERE NOT t.tgisinternal AND t.tgrelid IN (SELECT DISTINCT to_regclass(relation) FROM requested_columns)
  AND NOT (n.nspname||'.'||c.relname,t.tgname) IN
   (('public.listings','invalidate_offer_location'),('listing_publication_private.publications','attach_offer_location'),
    ('public.services','invalidate_offer_location'),('service_publication_private.commands','attach_offer_location'))),
 'roles',(SELECT jsonb_agg(rolname ORDER BY rolname COLLATE "C") FROM roles)
 ) value)
SELECT jsonb_build_object('catalog',value,
 'sha256',encode(sha256(convert_to(value::text,'UTF8')),'hex'),
 'coverage',CASE WHEN EXISTS(SELECT 1 FROM functions WHERE oid IS NULL)
  OR (SELECT count(*) FROM roles)<>3
  OR EXISTS(SELECT 1 FROM jsonb_array_elements(value->'columns') x WHERE x->>'present'<>'true')
  OR EXISTS(SELECT 1 FROM jsonb_array_elements(value->'keys') x WHERE x->>'valid_unique_key'<>'true')
  THEN 'incomplete' ELSE 'complete' END) result FROM facts;

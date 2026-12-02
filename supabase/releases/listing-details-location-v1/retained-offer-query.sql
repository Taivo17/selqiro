-- Metadata only. New private scope is closed; counts expose any extra object.
WITH scope AS MATERIALIZED (SELECT oid,nspname,nspowner,nspacl FROM pg_namespace WHERE nspname='offer_location_private'),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE (n.nspname='offer_location_private' AND p.proname NOT IN ('lock_listing_details_v1','listing_details_snapshot_v1','apply_listing_detail_changes_v1')) OR (n.nspname='public' AND p.proname IN
   ('get_my_offer_location_default_v1','get_my_offer_location_binding_v1','prepare_my_listing_publication_with_location_v1','prepare_my_service_publication_with_location_v1','get_my_service_publication_with_location_v1','save_my_job_with_location_v2','get_my_job_with_location_v2'))),
 tables AS MATERIALIZED (SELECT c.*,n.nspname FROM pg_class c JOIN scope n ON n.oid=c.relnamespace WHERE c.relkind IN ('r','p')),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object(
  'format','selqiro-offer-location-catalog-v1',
  'counts',jsonb_build_object('schemas',(SELECT count(*) FROM scope),'relations',(SELECT count(*) FROM pg_class WHERE relnamespace IN (SELECT oid FROM scope)),
   'tables',(SELECT count(*) FROM tables),'functions',(SELECT count(*) FROM functions),
   'columns',(SELECT count(*) FROM pg_attribute WHERE attrelid IN (SELECT oid FROM tables) AND attnum>0 AND NOT attisdropped),
   'constraints',(SELECT count(*) FROM pg_constraint WHERE conrelid IN (SELECT oid FROM tables)),
   'policies',(SELECT count(*) FROM pg_policy WHERE polrelid IN (SELECT oid FROM tables)),
   'table_triggers',(SELECT count(*) FROM pg_trigger WHERE tgrelid IN (SELECT oid FROM tables) AND NOT tgisinternal)),
  'schema',(SELECT jsonb_build_object('name',nspname,'owner',pg_get_userbyid(nspowner),
   'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
    FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a),
   'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'usage',has_schema_privilege(r.oid,s.oid,'USAGE'),
    'create',has_schema_privilege(r.oid,s.oid,'CREATE')) ORDER BY r.rolname COLLATE "C") FROM roles r)) FROM scope s),
  'functions',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')' name,jsonb_build_object(
    'name',nspname||'.'||p.proname||'('||replace(oidvectortypes(p.proargtypes),', ',',')||')',
    'owner',pg_get_userbyid(p.proowner),'kind',p.prokind,'language',l.lanname,
    'result',pg_get_function_result(p.oid),'arguments',pg_get_function_identity_arguments(p.oid),
    'definer',p.prosecdef,'volatility',p.provolatile,'strict',p.proisstrict,'leakproof',p.proleakproof,'parallel',p.proparallel,
    'config',to_jsonb(p.proconfig),'body_sha256',encode(sha256(convert_to(p.prosrc,'UTF8')),'hex'),
    'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex'),
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
      ORDER BY r.rolname COLLATE "C") FROM roles r)) facts
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 32
  ) x),
  'tables',(SELECT coalesce(jsonb_agg(facts ORDER BY name COLLATE "C"),'[]'::jsonb) FROM (
   SELECT c.nspname||'.'||c.relname name,jsonb_build_object('name',c.nspname||'.'||c.relname,
    'kind',c.relkind,'owner',pg_get_userbyid(c.relowner),'rls',c.relrowsecurity,'force_rls',c.relforcerowsecurity,
    'grants',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'grantor',pg_get_userbyid(a.grantor),'privilege',a.privilege_type,'grantable',a.is_grantable)
     ORDER BY (CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END) COLLATE "C",a.privilege_type COLLATE "C")
     FROM aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a),
    'effective',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'select',has_table_privilege(r.oid,c.oid,'SELECT'),
     'insert',has_table_privilege(r.oid,c.oid,'INSERT'),'update',has_table_privilege(r.oid,c.oid,'UPDATE'),
     'delete',has_table_privilege(r.oid,c.oid,'DELETE'),'truncate',has_table_privilege(r.oid,c.oid,'TRUNCATE'),
     'references',has_table_privilege(r.oid,c.oid,'REFERENCES'),'trigger',has_table_privilege(r.oid,c.oid,'TRIGGER'),
     'maintain',has_table_privilege(r.oid,c.oid,'MAINTAIN')) ORDER BY r.rolname COLLATE "C") FROM roles r),
    'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
     'not_null',a.attnotnull,'identity',a.attidentity,'generated',a.attgenerated,'default',pg_get_expr(d.adbin,d.adrelid),
     'acl',to_jsonb(a.attacl)) ORDER BY a.attnum) FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
     WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
    'constraints',(SELECT jsonb_agg(jsonb_build_object('name',k.conname,'kind',k.contype,'validated',k.convalidated,
     'deferrable',k.condeferrable,'definition',pg_get_constraintdef(k.oid,true)) ORDER BY k.conname COLLATE "C")
     FROM pg_constraint k WHERE k.conrelid=c.oid),
    'indexes',(SELECT jsonb_agg(jsonb_build_object('name',ci.relname,'unique',i.indisunique,'primary',i.indisprimary,
     'valid',i.indisvalid,'ready',i.indisready,'definition',pg_get_indexdef(i.indexrelid)) ORDER BY ci.relname COLLATE "C")
     FROM pg_index i JOIN pg_class ci ON ci.oid=i.indexrelid WHERE i.indrelid=c.oid)) facts
   FROM tables c ORDER BY c.relname COLLATE "C" LIMIT 16
  ) x),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object(
   'name',t.tgname,'relation',n.nspname||'.'||c.relname,'enabled',t.tgenabled,
   'function',t.tgfoid::regprocedure::text,'definition',pg_get_triggerdef(t.oid))
   ORDER BY t.tgname COLLATE "C",n.nspname COLLATE "C",c.relname COLLATE "C"),'[]'::jsonb)
   FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
   WHERE NOT t.tgisinternal AND (t.tgrelid IN (SELECT oid FROM tables) OR (n.nspname||'.'||c.relname,t.tgname) IN (('public.listings','invalidate_offer_location'),('listing_publication_private.publications','attach_offer_location'),('public.services','invalidate_offer_location'),('service_publication_private.commands','attach_offer_location'),('public.jobs','job_location_text_changed_v1'))))
 ) result)
SELECT jsonb_build_object('catalog',result,'sha256',encode(sha256(convert_to(result::text,'UTF8')),'hex')) AS result FROM facts;

-- Bounded catalog metadata only; no application rows or credentials.
WITH requested(schema,name) AS (VALUES ('public','lock_my_listing_basics_v1'),('public','public_listing_detail_field_spec_v1'),('public','listing_basics_search_text_v1')),
 functions AS MATERIALIZED (SELECT p.*,n.nspname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN requested w ON (w.schema,w.name)=(n.nspname,p.proname)),
 roles AS MATERIALIZED (SELECT oid,rolname FROM pg_roles WHERE rolname IN ('anon','authenticated','service_role')),
 facts AS (SELECT jsonb_build_object('format','selqiro-listing-details-dependencies-v1','function_count',(SELECT count(*) FROM functions),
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
   FROM functions p JOIN pg_language l ON l.oid=p.prolang ORDER BY nspname COLLATE "C",proname COLLATE "C",p.oid LIMIT 16
  ) x), 'columns',(SELECT jsonb_agg(jsonb_build_object('name',w.name,'present',a.attnum IS NOT NULL,
 'type',format_type(a.atttypid,a.atttypmod),'not_null',a.attnotnull,'identity',a.attidentity,
 'generated',a.attgenerated,'default',pg_get_expr(d.adbin,d.adrelid),'acl',to_jsonb(a.attacl)) ORDER BY w.name COLLATE "C")
 FROM (VALUES ('category'),('subcategory'),('details'),('manufacturer'),('part_number'),('oem_number'),('vehicle_brand'),('vehicle_model'),('vehicle_year'),('engine'),('search_text'),('updated_by_user_id')) w(name)
 LEFT JOIN pg_attribute a ON a.attrelid='public.listings'::regclass AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped
 LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum)
 ) catalog)
SELECT jsonb_build_object('catalog',catalog,'sha256',encode(sha256(convert_to(catalog::text,'UTF8')),'hex')) result FROM facts;

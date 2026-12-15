BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
DO $news_authority$
BEGIN
 IF current_user<>'postgres' OR NOT has_database_privilege(current_user,current_database(),'CREATE')
  OR NOT has_schema_privilege(current_user,'public','CREATE') THEN
  RAISE EXCEPTION 'NEWS_INSTALLER_AUTHORITY_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$news_authority$;
WITH observed AS (
WITH catalog AS (
-- Metadata only. Accepted dependency pins plus the exact new News surface.
WITH dependencies AS (
WITH wanted(signature) AS (VALUES
 ('account_lifecycle_private.account_is_available(uuid)'),
 ('auth.role()'),
 ('auth.uid()'),
 ('discovery_private.card(text,text)'),
 ('discovery_private.eligible(text,text,jsonb,uuid)'),
 ('horse_publication_private.is_public(uuid)'),
 ('profile_announcements_private.post_json(profile_announcements_private.posts,boolean)'),
 ('profile_announcements_private.public_owner(uuid,uuid)'),
 ('profile_announcements_private.valid_id(uuid)')
), required_columns(relation,name) AS (VALUES
 ('account_lifecycle_private.account_states','account_user_id'),
 ('account_lifecycle_private.account_states','revision'),
 ('account_lifecycle_private.account_states','state'),
 ('auth.users','banned_until'),
 ('auth.users','created_at'),
 ('auth.users','deleted_at'),
 ('auth.users','id'),
 ('profile_announcements_private.assets','announcement_id'),
 ('profile_announcements_private.assets','attached_at'),
 ('profile_announcements_private.assets','bytes'),
 ('profile_announcements_private.assets','cleanup_claim_id'),
 ('profile_announcements_private.assets','cleanup_claimed_at'),
 ('profile_announcements_private.assets','created_at'),
 ('profile_announcements_private.assets','deleted_at'),
 ('profile_announcements_private.assets','detached_at'),
 ('profile_announcements_private.assets','height'),
 ('profile_announcements_private.assets','id'),
 ('profile_announcements_private.assets','identity_id'),
 ('profile_announcements_private.assets','object_path'),
 ('profile_announcements_private.assets','ready_at'),
 ('profile_announcements_private.assets','sha256'),
 ('profile_announcements_private.assets','source_bytes'),
 ('profile_announcements_private.assets','source_sha256'),
 ('profile_announcements_private.assets','status'),
 ('profile_announcements_private.assets','user_id'),
 ('profile_announcements_private.assets','width'),
 ('profile_announcements_private.assets','write_deadline'),
 ('profile_announcements_private.assets','write_started_at'),
 ('profile_announcements_private.assets','write_token'),
 ('profile_announcements_private.posts','asset_ids'),
 ('profile_announcements_private.posts','created_at'),
 ('profile_announcements_private.posts','first_published_at'),
 ('profile_announcements_private.posts','id'),
 ('profile_announcements_private.posts','identity_id'),
 ('profile_announcements_private.posts','revision'),
 ('profile_announcements_private.posts','state'),
 ('profile_announcements_private.posts','text'),
 ('profile_announcements_private.posts','updated_at'),
 ('profile_announcements_private.posts','user_id'),
 ('profile_following_private.pairs','follower_identity_id'),
 ('profile_following_private.pairs','follower_user_id'),
 ('profile_following_private.pairs','is_following'),
 ('profile_following_private.pairs','revision'),
 ('profile_following_private.pairs','target_identity_id'),
 ('profile_following_private.pairs','target_user_id'),
 ('profile_following_private.pairs','updated_at'),
 ('provider_controls_private.hidden_providers','hidden_until'),
 ('provider_controls_private.hidden_providers','provider_identity_id'),
 ('provider_controls_private.hidden_providers','viewer_user_id'),
 ('public.business_accounts','id'),
 ('public.business_accounts','owner_user_id'),
 ('public.business_accounts','status'),
 ('public.business_members','business_account_id'),
 ('public.business_members','status'),
 ('public.business_members','user_id'),
 ('public.horse_offers','created_by_user_id'),
 ('public.horse_offers','id'),
 ('public.horse_offers','identity_id'),
 ('public.horse_offers','published_at'),
 ('public.horse_offers','status'),
 ('public.identities','business_account_id'),
 ('public.identities','display_name'),
 ('public.identities','id'),
 ('public.identities','status'),
 ('public.identities','type'),
 ('public.identities','user_id'),
 ('public.identity_profiles','avatar_url'),
 ('public.identity_profiles','display_name'),
 ('public.identity_profiles','identity_id'),
 ('public.identity_profiles','slug'),
 ('public.listings','created_at'),
 ('public.listings','id'),
 ('public.listings','identity_id'),
 ('public.listings','status'),
 ('public.listings','user_id'),
 ('public.profiles','active_identity_id'),
 ('public.profiles','id'),
 ('public.user_blocks','blocked_id'),
 ('public.user_blocks','blocker_id')
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',w.signature,
  'owner',pg_get_userbyid(p.proowner),
  'definition_sha256',CASE WHEN p.prokind='f' THEN encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') END)
  ORDER BY w.signature COLLATE "C") FROM wanted w LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,
  'type',format_type(a.atttypid,a.atttypmod)) ORDER BY w.relation COLLATE "C",w.name COLLATE "C")
  FROM required_columns w LEFT JOIN pg_attribute a ON a.attrelid=to_regclass(w.relation)
   AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'unexpected_overloads',(SELECT coalesce(jsonb_agg(n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'
  ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",oidvectortypes(p.proargtypes) COLLATE "C"),'[]'::jsonb)
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE EXISTS(SELECT 1 FROM wanted w WHERE split_part(w.signature,'(',1)=n.nspname||'.'||p.proname)
   AND NOT EXISTS(SELECT 1 FROM wanted w WHERE p.oid=to_regprocedure(w.signature)))
) AS result
), news AS (
-- Exact new surface only: functions, schema, tables, effective API privileges
-- and capture triggers. No News/user rows are read.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='profile_news_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='profile_news_private' OR
  (n.nspname='public' AND p.proname LIKE '%profile_news%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex'),
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault('r',relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT count(*) FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal)) ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN'),
   'columns',has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES')) ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'capture_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname COLLATE "C",c.relname COLLATE "C",t.tgname COLLATE "C"),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'profile_news_private' AND t.tgname LIKE 'profile_news_%'),
 'extra_types',(SELECT count(*) FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0)
) AS result
) SELECT jsonb_build_object('dependencies',dependencies.result,'news',news.result) AS result FROM dependencies,news
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
), state AS (SELECT digest,CASE WHEN digest='ac2f5f55e30826b3e3f4f23623efa2a52a596b67daff3b2584c97e72ed3edcc8' THEN 'before' WHEN digest='3010f8e438aa98fa2088de085e3563b4c67efe145a89a8b54663a53e9e3cb9ac' THEN 'after' ELSE 'unknown' END AS state FROM observed)
SELECT jsonb_build_object('format','selqiro-profile-news-release-v1',
 'run_nonce','__RUN_NONCE__','stage','preflight','state',state,
 'recognized',state IN('before','after'),'news_verified',state='after','authority_verified',state='after',
 'read_only',true,'baseline_sha256','ac2f5f55e30826b3e3f4f23623efa2a52a596b67daff3b2584c97e72ed3edcc8',
 'installed_sha256',CASE WHEN state='before' THEN NULL ELSE digest END) AS result FROM state;
ROLLBACK;

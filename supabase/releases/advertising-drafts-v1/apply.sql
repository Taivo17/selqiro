BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
-- Fresh, read-only execution prerequisites. No role, ACL or provider setting changes.
-- Policy authority is distinct from the ordinary privileges needed by the two
-- locks below. Actual LOCK/CREATE POLICY still enforce authority in apply.sql.
DO $advertising_drafts_authority$
DECLARE storage_policy_allowed boolean; storage_setting text;
 storage_policy_grants jsonb; storage_grant_tables jsonb;
BEGIN
 IF current_user<>'postgres' OR NOT has_database_privilege(current_user,current_database(),'CREATE')
 OR NOT has_schema_privilege(current_user,'public','CREATE') OR current_setting('server_version_num')::integer<>170006
 OR NOT coalesce(has_schema_privilege('postgres','auth','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('auth.users'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('auth.users'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('auth.users')),true)
 OR NOT coalesce(has_schema_privilege('postgres','account_lifecycle_private','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('account_lifecycle_private.account_states')),true)
 OR NOT coalesce(has_schema_privilege('postgres','storage','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.objects'),'SELECT'),false)
 -- PG17 SHARE ROW EXCLUSIVE requires any of these ordinary table privileges.
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.objects'),'MAINTAIN,UPDATE,DELETE,TRUNCATE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.buckets'),'SELECT'),false)
 -- FOR SHARE also requires UPDATE on at least one bucket column.
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('storage.buckets'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('storage.objects')),true)
 OR coalesce(row_security_active(to_regclass('storage.buckets')),true) THEN
  RAISE EXCEPTION 'ADVERTISING_DRAFTS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;

 SELECT pg_has_role('postgres',c.relowner,'USAGE') INTO storage_policy_allowed
  FROM pg_catalog.pg_class c WHERE c.oid=to_regclass('storage.objects');
 IF storage_policy_allowed IS NOT TRUE THEN
  storage_policy_allowed:=false;
  BEGIN
   -- Supautils supports exact table-policy delegation without inheriting the
   -- Storage owner. An arbitrary custom-GUC placeholder is not this registered,
   -- SIGHUP-only provider setting and does not establish policy authority.
   SELECT s.setting INTO storage_setting FROM pg_catalog.pg_settings s
    WHERE s.name='supautils.policy_grants' AND s.context='sighup' AND s.vartype='string';
   IF FOUND THEN
    storage_policy_grants:=storage_setting::jsonb;
    IF jsonb_typeof(storage_policy_grants)='object' THEN
     IF NOT EXISTS(SELECT 1 FROM jsonb_each(storage_policy_grants) g WHERE jsonb_typeof(g.value)<>'array') THEN
      IF NOT EXISTS(SELECT 1 FROM jsonb_each(storage_policy_grants) g
       CROSS JOIN LATERAL jsonb_array_elements(g.value) t WHERE jsonb_typeof(t.value)<>'string') THEN
       storage_grant_tables:=storage_policy_grants->current_user::text;
       IF jsonb_typeof(storage_grant_tables)='array' THEN
        -- Resolve table names as identifiers, never as numeric regclass OIDs.
        SELECT coalesce(bool_or(pg_catalog.to_regclass((SELECT string_agg(pg_catalog.quote_ident(p.part),'.' ORDER BY p.ordinal)
          FROM unnest(pg_catalog.parse_ident(t.value,true)) WITH ORDINALITY p(part,ordinal)))=to_regclass('storage.objects')),false)
         INTO storage_policy_allowed FROM jsonb_array_elements_text(storage_grant_tables) t(value);
       END IF;
      END IF;
     END IF;
    END IF;
   END IF;
  EXCEPTION WHEN OTHERS THEN
   storage_policy_allowed:=false;
  END;
 END IF;
 IF storage_policy_allowed IS NOT TRUE THEN
  RAISE EXCEPTION 'ADVERTISING_DRAFTS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$advertising_drafts_authority$;

DO $advertising_drafts_lock$ BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('selqiro-advertising-drafts-v1',0));
END; $advertising_drafts_lock$;
LOCK TABLE storage.objects IN SHARE ROW EXCLUSIVE MODE;
DO $advertising_drafts_bucket$ BEGIN
 PERFORM 1 FROM storage.buckets WHERE id='listing-publication-private' FOR SHARE;
END; $advertising_drafts_bucket$;
DO $advertising_drafts_guard$ DECLARE observed text; BEGIN
 SELECT digest INTO observed FROM (
WITH catalog AS (
-- Exact retained dependencies and the entire additive private draft surface.
WITH dependencies AS (
-- Metadata and the one existing private bucket only.
-- No users, profiles, draft text, destinations or Storage objects are read.
WITH wanted(signature) AS (VALUES
 ('auth.role()'),
 ('profile_location_private.lock_owner(uuid,uuid)'),
 ('profile_location_private.require_account(uuid)'),
 ('profile_location_private.valid_location(jsonb)')
), required_columns(relation,name) AS (VALUES
 ('auth.users','id'),('auth.users','created_at'),('auth.users','deleted_at'),('auth.users','banned_until'),
 ('account_lifecycle_private.account_states','account_user_id'),
 ('account_lifecycle_private.account_states','state'),('account_lifecycle_private.account_states','revision'),
 ('public.profiles','id'),('public.profiles','active_identity_id'),
 ('public.identities','id'),('public.identities','type'),('public.identities','status'),
 ('public.identities','user_id'),('public.identities','business_account_id'),
 ('public.business_accounts','id'),('public.business_accounts','owner_user_id'),('public.business_accounts','status'),
 ('public.business_members','business_account_id'),('public.business_members','user_id'),('public.business_members','status'),
 ('storage.objects','bucket_id'),('storage.objects','name'),('storage.buckets','id'),
 ('storage.buckets','public'),('storage.buckets','file_size_limit'),('storage.buckets','allowed_mime_types')
), canonical_relations AS (
 SELECT c.* FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='discovery_private' AND c.relname IN ('countries','centers')
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',w.signature,
  'owner',pg_get_userbyid(p.proowner),
  'definition_sha256',CASE WHEN p.prokind='f' THEN encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') END,
  'private_acl',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
    FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a) END,
  'private_api_execute',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
    ORDER BY r.rolname) FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')) END)
  ORDER BY w.signature COLLATE "C") FROM wanted w LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,
  'type',format_type(a.atttypid,a.atttypmod)) ORDER BY w.relation COLLATE "C",w.name COLLATE "C")
  FROM required_columns w LEFT JOIN pg_attribute a ON a.attrelid=to_regclass(w.relation)
   AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'unexpected_overloads',(SELECT coalesce(jsonb_agg(n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'
  ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",oidvectortypes(p.proargtypes) COLLATE "C"),'[]'::jsonb)
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE EXISTS(SELECT 1 FROM wanted w WHERE split_part(w.signature,'(',1)=n.nspname||'.'||p.proname)
   AND NOT EXISTS(SELECT 1 FROM wanted w WHERE p.oid=to_regprocedure(w.signature))),
 'canonical_relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,
  'owner',pg_get_userbyid(relowner),'rls',relrowsecurity,'force_rls',relforcerowsecurity,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault('r',relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'default',pg_get_expr(d.adbin,d.adrelid),'acl',a.attacl::text) ORDER BY a.attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
   WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),
    'validated',convalidated,'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname)
   FROM pg_constraint WHERE conrelid=c.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
    ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=c.oid),
  'policies',(SELECT count(*) FROM pg_policy WHERE polrelid=c.oid),
  'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,
    'schema',has_schema_privilege(r.oid,c.relnamespace,'USAGE,CREATE'),
    'table',has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN'),
    'columns',has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')) ORDER BY r.rolname)
   FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')))
  ORDER BY relname),'[]'::jsonb) FROM canonical_relations c),
 'private_bucket',(SELECT jsonb_build_object('id',id,'public',public,'file_size_limit',file_size_limit,
  'allowed_mime_types',(SELECT jsonb_agg(m ORDER BY m COLLATE "C") FROM unnest(allowed_mime_types) m))
  FROM storage.buckets WHERE id='listing-publication-private'),
 'storage_rls',(SELECT jsonb_build_object('rls',relrowsecurity,'force_rls',relforcerowsecurity)
  FROM pg_class WHERE oid=to_regclass('storage.objects')),
 'browser_roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'superuser',rolsuper,'bypass_rls',rolbypassrls)
  ORDER BY rolname) FROM pg_roles WHERE rolname IN ('anon','authenticated'))
) AS result
), advertising AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_drafts_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_drafts_private' OR
  (n.nspname='public' AND p.proname LIKE '%advertising_draft%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',CASE WHEN prokind IN ('f','p') THEN encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex') END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,'options',reloptions,
  'view',CASE WHEN relkind IN ('v','m') THEN pg_get_viewdef(r.oid,true) END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault(CASE WHEN relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',polname,'permissive',polpermissive,'command',polcmd::text,
   'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(polroles) x),
   'qual',pg_get_expr(polqual,polrelid),'check',pg_get_expr(polwithcheck,polrelid)) ORDER BY polname),'[]'::jsonb)
   FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal),
  'rules',(SELECT coalesce(jsonb_agg(pg_get_ruledef(oid) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=r.oid))
   ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',CASE WHEN r.relkind<>'S' THEN has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN')
    ELSE has_sequence_privilege(roles.oid,r.oid,'USAGE,SELECT,UPDATE') END,
   'columns',CASE WHEN r.relkind<>'S' THEN has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES') ELSE false END)
   ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'storage_policy',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',p.polname,
  'permissive',p.polpermissive,'command',p.polcmd::text,
  'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(p.polroles) x),
  'qual',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY n.nspname,c.relname,p.polname),'[]'::jsonb)
  FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE p.polname LIKE 'advertising_drafts_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_drafts_private'
   AND (t.tgname LIKE '%advertising_draft%' OR t.tgfoid IN (SELECT oid FROM funcs))),
 'extra_types',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.typname,'kind',t.typtype::text,
  'base',format_type(t.typbasetype,t.typtypmod),'default',t.typdefault) ORDER BY t.typname),'[]'::jsonb)
  FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0),
 'default_acls',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),
  'kind',d.defaclobjtype::text,'acl',d.defaclacl::text) ORDER BY pg_get_userbyid(d.defaclrole),d.defaclobjtype),'[]'::jsonb)
  FROM pg_default_acl d JOIN ns ON ns.oid=d.defaclnamespace),
 'extra_objects',jsonb_build_object(
  'operators',(SELECT count(*) FROM pg_operator o JOIN ns ON ns.oid=o.oprnamespace),
  'operator_classes',(SELECT count(*) FROM pg_opclass o JOIN ns ON ns.oid=o.opcnamespace),
  'operator_families',(SELECT count(*) FROM pg_opfamily o JOIN ns ON ns.oid=o.opfnamespace),
  'collations',(SELECT count(*) FROM pg_collation o JOIN ns ON ns.oid=o.collnamespace),
  'conversions',(SELECT count(*) FROM pg_conversion o JOIN ns ON ns.oid=o.connamespace),
  'text_search',(SELECT count(*) FROM pg_ts_config o JOIN ns ON ns.oid=o.cfgnamespace)+
   (SELECT count(*) FROM pg_ts_dict o JOIN ns ON ns.oid=o.dictnamespace)+
   (SELECT count(*) FROM pg_ts_parser o JOIN ns ON ns.oid=o.prsnamespace)+
   (SELECT count(*) FROM pg_ts_template o JOIN ns ON ns.oid=o.tmplnamespace))
) AS result
) SELECT jsonb_build_object('dependencies',dependencies.result,'advertising',advertising.result) AS result FROM dependencies,advertising
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
) q;
 IF observed IS DISTINCT FROM '29b9df7b69c3eeb83bd17e8a7d2ed53fc24fcf983979524e8f8da46a570c607c' THEN RAISE EXCEPTION 'ADVERTISING_DRAFTS_BASELINE_CHANGED' USING ERRCODE='55000'; END IF;
END; $advertising_drafts_guard$;
-- Additive private server drafts and a restrictive Storage prefix policy.
-- No campaign activation, payment, Energy change, provider purchase or user-data backfill.
-- A private draft is not an advertisement campaign. This namespace contains no
-- public readers, paid status, moderation decision or Energy mutation.
CREATE SCHEMA advertising_drafts_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA advertising_drafts_private FROM PUBLIC,anon,authenticated,service_role;
CREATE TABLE advertising_drafts_private.drafts (
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 revision uuid NOT NULL,
 draft_id uuid,
 content_revision uuid,
 fields text,
 photo_id uuid,
 location jsonb,
 updated_at timestamptz NOT NULL CHECK(isfinite(updated_at)),
 PRIMARY KEY(user_id,identity_id),
 CHECK((draft_id IS NULL AND content_revision IS NULL AND fields IS NULL AND photo_id IS NULL AND location IS NULL)
  OR (draft_id IS NOT NULL AND content_revision IS NOT NULL AND fields IS NOT NULL)),
 CHECK(fields IS NULL OR octet_length(fields)<=64000),
 CHECK(location IS NULL OR jsonb_typeof(location)='object'),
 CHECK(revision::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
);
CREATE INDEX advertising_draft_photo_ref ON advertising_drafts_private.drafts(photo_id) WHERE photo_id IS NOT NULL;
-- No owner foreign keys here: account/identity deletion must not erase the only
-- immutable Storage key. Cleanup verifies that no current draft references it.
CREATE TABLE advertising_drafts_private.assets (
 id uuid PRIMARY KEY,
 draft_id uuid NOT NULL,
 user_id uuid NOT NULL,
 identity_id uuid NOT NULL,
 base_revision uuid,
 object_path text NOT NULL UNIQUE,
 name text NOT NULL CHECK(char_length(name)<=255 AND name!~'[[:cntrl:]]'),
 last_modified bigint NOT NULL CHECK(last_modified BETWEEN 0 AND 8640000000000000),
 source_sha256 text NOT NULL CHECK(source_sha256 ~ '^[0-9a-f]{64}$'),
 source_bytes integer NOT NULL CHECK(source_bytes BETWEEN 1 AND 2097152),
 source_mime text NOT NULL CHECK(source_mime IN ('image/jpeg','image/png','image/webp')),
 status text NOT NULL CHECK(status IN ('reserved','writing','ready','retired')),
 sha256 text CHECK(sha256 ~ '^[0-9a-f]{64}$'),
 bytes integer CHECK(bytes BETWEEN 1 AND 4194304),
 width integer CHECK(width BETWEEN 1 AND 2048),
 height integer CHECK(height BETWEEN 1 AND 2048),
 write_token uuid UNIQUE,
 write_started_at timestamptz,
 write_deadline timestamptz,
 ready_at timestamptz,
 created_at timestamptz NOT NULL CHECK(isfinite(created_at)),
 detached_at timestamptz,
 cleanup_claim_id uuid,
 cleanup_claimed_at timestamptz,
 deleted_at timestamptz,
 CHECK(object_path='advertising-drafts-v1/'||identity_id::text||'/'||id::text||'.webp'),
 CHECK(status NOT IN ('writing','ready') OR (sha256 IS NOT NULL AND bytes IS NOT NULL AND width IS NOT NULL
  AND height IS NOT NULL AND write_token IS NOT NULL AND write_started_at IS NOT NULL AND write_deadline IS NOT NULL)),
 CHECK(status<>'ready' OR ready_at IS NOT NULL),
 CHECK((write_token IS NULL)=(write_started_at IS NULL) AND (write_token IS NULL)=(write_deadline IS NULL)),
 CHECK((cleanup_claim_id IS NULL)=(cleanup_claimed_at IS NULL)),
 CHECK(deleted_at IS NULL OR (status='retired' AND cleanup_claim_id IS NOT NULL)),
 CHECK((write_started_at IS NULL OR isfinite(write_started_at)) AND (write_deadline IS NULL OR isfinite(write_deadline))
  AND (ready_at IS NULL OR isfinite(ready_at)) AND (detached_at IS NULL OR isfinite(detached_at))
  AND (cleanup_claimed_at IS NULL OR isfinite(cleanup_claimed_at)) AND (deleted_at IS NULL OR isfinite(deleted_at))),
 CHECK(id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')
);
CREATE INDEX advertising_draft_assets_owner ON advertising_drafts_private.assets(user_id,identity_id,created_at);
CREATE INDEX advertising_draft_assets_cleanup ON advertising_drafts_private.assets(coalesce(detached_at,created_at),id) WHERE deleted_at IS NULL;
-- Opaque command hashes prevent a previously used revision from being reused
-- after a delete/new-draft cycle. No old creative text or destination is kept.
CREATE TABLE advertising_drafts_private.operations (
 user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 identity_id uuid NOT NULL REFERENCES public.identities(id) ON DELETE CASCADE,
 revision uuid NOT NULL,
 command_sha256 text NOT NULL CHECK(command_sha256 ~ '^[0-9a-f]{64}$'),
 created_at timestamptz NOT NULL CHECK(isfinite(created_at)),
 PRIMARY KEY(user_id,identity_id,revision)
);
CREATE INDEX advertising_draft_operations_budget ON advertising_drafts_private.operations(user_id,created_at);
CREATE TABLE advertising_drafts_private.cleanup_batches (
 claim_id uuid PRIMARY KEY,
 created_at timestamptz NOT NULL CHECK(isfinite(created_at))
);
ALTER TABLE advertising_drafts_private.drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_drafts_private.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_drafts_private.operations ENABLE ROW LEVEL SECURITY;
ALTER TABLE advertising_drafts_private.cleanup_batches ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE advertising_drafts_private.drafts,advertising_drafts_private.assets,advertising_drafts_private.operations,
 advertising_drafts_private.cleanup_batches FROM PUBLIC,anon,authenticated,service_role;
-- Existing permissive upload policies cannot expose this new private namespace.
CREATE POLICY advertising_drafts_server_only_v1 ON storage.objects AS RESTRICTIVE
 FOR ALL TO anon,authenticated
 USING(bucket_id<>'listing-publication-private' OR name NOT LIKE 'advertising-drafts-v1/%')
 WITH CHECK(bucket_id<>'listing-publication-private' OR name NOT LIKE 'advertising-drafts-v1/%');

CREATE FUNCTION advertising_drafts_private.valid_id(p_id uuid) RETURNS boolean
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT p_id IS NOT NULL AND p_id::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$';
$fn$;
CREATE FUNCTION advertising_drafts_private.require_service() RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
BEGIN
 IF auth.role() IS DISTINCT FROM 'service_role' OR current_setting('role',true) IS DISTINCT FROM 'service_role' THEN
  RAISE EXCEPTION 'AD_DRAFT_SERVICE_REQUIRED' USING ERRCODE='42501'; END IF;
END;
$fn$;
CREATE FUNCTION advertising_drafts_private.require_actor(p_user uuid,p_identity uuid) RETURNS void
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF NOT advertising_drafts_private.valid_id(p_user) OR NOT advertising_drafts_private.valid_id(p_identity) THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 -- App verifies Auth.getUser before service RPC. This trusted SQL function
 -- still rejects inactive accounts, another owner and a changed active profile.
 PERFORM profile_location_private.lock_owner(p_user,p_identity);
END;
$fn$;
CREATE FUNCTION advertising_drafts_private.utf16_length(p_text text) RETURNS integer
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $fn$
 SELECT char_length(p_text)+char_length(regexp_replace(p_text,U&'[^\+010000-\+10FFFF]','','g'));
$fn$;
CREATE FUNCTION advertising_drafts_private.valid_fields(p_text text) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
DECLARE v jsonb; f jsonb; k text; n integer;
BEGIN
 IF p_text IS NULL OR advertising_drafts_private.utf16_length(p_text)>16000 THEN RETURN false; END IF;
 BEGIN v:=p_text::jsonb; EXCEPTION WHEN OTHERS THEN RETURN false; END;
 IF jsonb_typeof(v) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(v))<>2
  OR v->'version' IS DISTINCT FROM '2'::jsonb OR NOT (v ? 'fields') THEN RETURN false; END IF;
 f:=v->'fields';
 IF jsonb_typeof(f) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(f))<>9
  OR EXISTS(SELECT 1 FROM jsonb_object_keys(f) key WHERE key NOT IN
   ('advertiserName','headline','description','destinationUrl','countryCode','surface','scope','centerId','radiusKm')) THEN RETURN false; END IF;
 FOR k IN SELECT jsonb_object_keys(f) LOOP
  IF jsonb_typeof(f->k) IS DISTINCT FROM 'string' THEN RETURN false; END IF;
  n:=CASE k WHEN 'advertiserName' THEN 80 WHEN 'headline' THEN 80 WHEN 'description' THEN 180 WHEN 'destinationUrl' THEN 2048 ELSE NULL END;
  IF n IS NOT NULL AND advertising_drafts_private.utf16_length(f->>k)>n THEN RETURN false; END IF;
 END LOOP;
 IF f->>'countryCode'<>'' AND NOT EXISTS(SELECT 1 FROM discovery_private.countries WHERE code=f->>'countryCode') THEN RETURN false; END IF;
 IF f->>'surface' NOT IN ('','products','services','jobs') OR f->>'scope' NOT IN ('country','local')
  OR f->>'radiusKm' NOT IN ('10','25','50') OR (f->>'scope'='country' AND f->>'centerId'<>'')
  OR (f->>'centerId'<>'' AND (f->>'countryCode'='' OR f->>'centerId'!~'^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$')) THEN RETURN false; END IF;
 RETURN true;
END;
$fn$;
CREATE FUNCTION advertising_drafts_private.photo_json(p_asset advertising_drafts_private.assets) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('id',p_asset.id,'name',p_asset.name,'type','image/webp','lastModified',p_asset.last_modified,
  'byteLength',p_asset.bytes,'width',p_asset.width,'height',p_asset.height,'sha256',p_asset.sha256);
$fn$;
CREATE FUNCTION advertising_drafts_private.record_json(p_draft advertising_drafts_private.drafts) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT CASE WHEN p_draft.user_id IS NULL THEN NULL ELSE jsonb_build_object('revision',p_draft.revision,
  'savedAt',floor(extract(epoch FROM p_draft.updated_at)*1000)::bigint,
  'draft',CASE WHEN p_draft.draft_id IS NULL THEN NULL ELSE jsonb_build_object('draftId',p_draft.draft_id,
   'contentRevision',p_draft.content_revision,'fields',p_draft.fields,'photo',
    (SELECT advertising_drafts_private.photo_json(a) FROM advertising_drafts_private.assets a
     WHERE a.id=p_draft.photo_id AND a.user_id=p_draft.user_id AND a.identity_id=p_draft.identity_id
      AND a.draft_id=p_draft.draft_id AND a.status='ready')) END) END;
$fn$;
CREATE FUNCTION advertising_drafts_private.asset_json(p_asset advertising_drafts_private.assets) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $fn$
 SELECT jsonb_build_object('draftId',p_asset.draft_id,'userId',p_asset.user_id,'identityId',p_asset.identity_id,
  'photoId',p_asset.id,'objectPath',p_asset.object_path,'name',p_asset.name,'lastModified',p_asset.last_modified,
  'sourceSha256',p_asset.source_sha256,'sourceBytes',p_asset.source_bytes,'sourceMime',p_asset.source_mime,
  'status',p_asset.status,'sha256',p_asset.sha256,'bytes',p_asset.bytes,'width',p_asset.width,'height',p_asset.height);
$fn$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA advertising_drafts_private FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION public.get_my_advertising_draft_v1(p_actor_user_id uuid,p_identity_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE d advertising_drafts_private.drafts%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id;
 IF d.photo_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.assets a
  WHERE a.id=d.photo_id AND a.user_id=d.user_id AND a.identity_id=d.identity_id AND a.draft_id=d.draft_id AND a.status='ready') THEN
  RAISE EXCEPTION 'AD_DRAFT_IMAGE_NOT_READY' USING ERRCODE='42501'; END IF;
 RETURN jsonb_build_object('record',advertising_drafts_private.record_json(d));
END;
$fn$;
CREATE FUNCTION public.save_my_advertising_draft_v1(p_actor_user_id uuid,p_identity_id uuid,
 p_expected_revision uuid,p_next_revision uuid,p_draft jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE d advertising_drafts_private.drafts%ROWTYPE; old_photo uuid; chosen_draft uuid; chosen_revision uuid;
 chosen_photo uuid; chosen_fields text; chosen_location jsonb; f jsonb; chosen_center uuid;
 operation_hash text; prior_hash text; now_value timestamptz;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_next_revision)
  OR (p_expected_revision IS NOT NULL AND NOT advertising_drafts_private.valid_id(p_expected_revision))
  OR p_next_revision IS NOT DISTINCT FROM p_expected_revision THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 IF p_draft IS NOT NULL AND jsonb_typeof(p_draft)<>'null' THEN
  IF jsonb_typeof(p_draft) IS DISTINCT FROM 'object' OR (SELECT count(*) FROM jsonb_object_keys(p_draft))<>4
   OR NOT (p_draft ?& ARRAY['draftId','contentRevision','fields','photoId'])
   OR jsonb_typeof(p_draft->'draftId') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_draft->'contentRevision') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_draft->'fields') IS DISTINCT FROM 'string'
   OR jsonb_typeof(p_draft->'photoId') NOT IN ('string','null') THEN
   RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
  BEGIN
   chosen_draft:=(p_draft->>'draftId')::uuid; chosen_revision:=(p_draft->>'contentRevision')::uuid;
   chosen_photo:=(p_draft->>'photoId')::uuid;
  EXCEPTION WHEN OTHERS THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END;
  chosen_fields:=p_draft->>'fields';
  IF NOT advertising_drafts_private.valid_id(chosen_draft) OR NOT advertising_drafts_private.valid_id(chosen_revision)
   OR (chosen_photo IS NOT NULL AND NOT advertising_drafts_private.valid_id(chosen_photo))
   OR NOT advertising_drafts_private.valid_fields(chosen_fields) THEN
   RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 END IF;
 operation_hash:=encode(sha256(convert_to(jsonb_build_object('expectedRevision',p_expected_revision,
  'nextRevision',p_next_revision,'draft',p_draft)::text,'UTF8')),'hex');
 SELECT * INTO d FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id FOR UPDATE;
 SELECT command_sha256 INTO prior_hash FROM advertising_drafts_private.operations
  WHERE user_id=p_actor_user_id AND identity_id=p_identity_id AND revision=p_next_revision;
 IF FOUND THEN
  IF prior_hash IS DISTINCT FROM operation_hash THEN RAISE EXCEPTION 'AD_DRAFT_CONFLICT' USING ERRCODE='40001'; END IF;
  RETURN jsonb_build_object('outcome',CASE WHEN d.revision=p_next_revision THEN 'replayed' ELSE 'conflict' END,
   'record',advertising_drafts_private.record_json(d));
 END IF;
 IF d.revision IS DISTINCT FROM p_expected_revision THEN
  RETURN jsonb_build_object('outcome','conflict','record',advertising_drafts_private.record_json(d)); END IF;
 IF (SELECT count(*) FROM advertising_drafts_private.operations
  WHERE user_id=p_actor_user_id AND created_at>clock_timestamp()-interval '24 hours')>=1000 THEN
  RAISE EXCEPTION 'AD_DRAFT_LIMIT' USING ERRCODE='54000'; END IF;
 IF chosen_fields IS NOT NULL THEN
  f:=chosen_fields::jsonb->'fields';
  IF f->>'scope'='local' AND f->>'centerId'<>'' THEN
   chosen_center:=(f->>'centerId')::uuid;
   -- The provider selection endpoint created this immutable coarse center.
   -- Browser coordinates/free text never enter the stored geographic snapshot.
   SELECT c.location INTO chosen_location FROM discovery_private.centers c
    WHERE c.id=chosen_center AND c.country_code=f->>'countryCode'
     AND c.location->>'country_code'=f->>'countryCode'
     AND c.location->>'source_kind'='city' AND c.location->>'precision'='locality';
   IF NOT FOUND THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
  END IF;
 END IF;
 old_photo:=d.photo_id;
 -- Deterministic asset locks serialize attachment against cleanup. A cleanup
 -- claim first retires the asset, so a later save cannot bring it back.
 PERFORM 1 FROM advertising_drafts_private.assets a WHERE a.id IN (old_photo,chosen_photo) ORDER BY a.id FOR UPDATE;
 IF chosen_photo IS NOT NULL AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.assets a
  WHERE a.id=chosen_photo AND a.user_id=p_actor_user_id AND a.identity_id=p_identity_id
   AND a.draft_id=chosen_draft AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL) THEN
  RAISE EXCEPTION 'AD_DRAFT_IMAGE_NOT_READY' USING ERRCODE='42501'; END IF;
 now_value:=clock_timestamp();
 INSERT INTO advertising_drafts_private.drafts(user_id,identity_id,revision,draft_id,content_revision,fields,photo_id,location,updated_at)
  VALUES(p_actor_user_id,p_identity_id,p_next_revision,chosen_draft,chosen_revision,chosen_fields,chosen_photo,chosen_location,now_value)
  ON CONFLICT(user_id,identity_id) DO UPDATE SET revision=excluded.revision,draft_id=excluded.draft_id,
   content_revision=excluded.content_revision,fields=excluded.fields,photo_id=excluded.photo_id,
   location=excluded.location,updated_at=excluded.updated_at RETURNING * INTO d;
 IF old_photo IS NOT NULL AND old_photo IS DISTINCT FROM chosen_photo THEN
  UPDATE advertising_drafts_private.assets SET detached_at=now_value WHERE id=old_photo; END IF;
 IF chosen_photo IS NOT NULL THEN UPDATE advertising_drafts_private.assets SET detached_at=NULL WHERE id=chosen_photo; END IF;
 INSERT INTO advertising_drafts_private.operations(user_id,identity_id,revision,command_sha256,created_at)
  VALUES(p_actor_user_id,p_identity_id,p_next_revision,operation_hash,now_value);
 RETURN jsonb_build_object('outcome','applied','record',advertising_drafts_private.record_json(d));
END;
$fn$;
REVOKE ALL ON FUNCTION public.get_my_advertising_draft_v1(uuid,uuid),public.save_my_advertising_draft_v1(uuid,uuid,uuid,uuid,jsonb)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_my_advertising_draft_v1(uuid,uuid),public.save_my_advertising_draft_v1(uuid,uuid,uuid,uuid,jsonb) TO service_role;

CREATE FUNCTION public.begin_my_advertising_draft_photo_v1(p_actor_user_id uuid,p_identity_id uuid,
 p_draft_id uuid,p_photo_id uuid,p_expected_revision uuid,p_name text,p_last_modified bigint,
 p_source_sha256 text,p_source_bytes integer,p_source_mime text)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a advertising_drafts_private.assets%ROWTYPE; current_revision uuid; now_value timestamptz;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF NOT advertising_drafts_private.valid_id(p_draft_id) OR NOT advertising_drafts_private.valid_id(p_photo_id)
  OR (p_expected_revision IS NOT NULL AND NOT advertising_drafts_private.valid_id(p_expected_revision))
  OR p_name IS NULL OR advertising_drafts_private.utf16_length(p_name)>255 OR p_name~'[[:cntrl:]]'
  OR p_last_modified IS NULL OR p_last_modified NOT BETWEEN 0 AND 8640000000000000
  OR p_source_sha256 IS NULL OR p_source_sha256!~'^[0-9a-f]{64}$' OR p_source_bytes IS NULL
  OR p_source_bytes NOT BETWEEN 1 AND 2097152 OR p_source_mime IS NULL OR p_source_mime NOT IN ('image/jpeg','image/png','image/webp') THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id FOR UPDATE;
 IF FOUND THEN
  IF a.user_id IS DISTINCT FROM p_actor_user_id OR a.identity_id IS DISTINCT FROM p_identity_id
   OR a.draft_id IS DISTINCT FROM p_draft_id OR a.base_revision IS DISTINCT FROM p_expected_revision
   OR a.name IS DISTINCT FROM p_name OR a.last_modified IS DISTINCT FROM p_last_modified
   OR a.source_sha256 IS DISTINCT FROM p_source_sha256 OR a.source_bytes IS DISTINCT FROM p_source_bytes
   OR a.source_mime IS DISTINCT FROM p_source_mime OR a.status='retired' THEN
   RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
  RETURN advertising_drafts_private.asset_json(a);
 END IF;
 SELECT revision INTO current_revision FROM advertising_drafts_private.drafts
  WHERE user_id=p_actor_user_id AND identity_id=p_identity_id;
 IF current_revision IS DISTINCT FROM p_expected_revision THEN RAISE EXCEPTION 'AD_DRAFT_CONFLICT' USING ERRCODE='40001'; END IF;
 now_value:=clock_timestamp();
 IF (SELECT count(*) FROM advertising_drafts_private.assets WHERE user_id=p_actor_user_id AND created_at>now_value-interval '1 hour')>=30
  OR (SELECT count(*) FROM advertising_drafts_private.assets other WHERE other.user_id=p_actor_user_id AND other.status<>'retired'
   AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE d.user_id=other.user_id AND d.identity_id=other.identity_id AND d.photo_id=other.id))>=8 THEN
  RAISE EXCEPTION 'AD_DRAFT_LIMIT' USING ERRCODE='54000'; END IF;
 INSERT INTO advertising_drafts_private.assets(id,draft_id,user_id,identity_id,base_revision,object_path,name,last_modified,
  source_sha256,source_bytes,source_mime,status,created_at)
 VALUES(p_photo_id,p_draft_id,p_actor_user_id,p_identity_id,p_expected_revision,
  'advertising-drafts-v1/'||p_identity_id::text||'/'||p_photo_id::text||'.webp',p_name,p_last_modified,
  p_source_sha256,p_source_bytes,p_source_mime,'reserved',now_value) RETURNING * INTO a;
 RETURN advertising_drafts_private.asset_json(a);
END;
$fn$;
CREATE FUNCTION public.get_my_advertising_draft_photo_v1(p_actor_user_id uuid,p_identity_id uuid,p_draft_id uuid,p_photo_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id AND draft_id=p_draft_id
  AND user_id=p_actor_user_id AND identity_id=p_identity_id;
 IF NOT FOUND OR a.status='retired' THEN RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN advertising_drafts_private.asset_json(a);
END;
$fn$;
CREATE FUNCTION public.prepare_advertising_draft_photo_v1(p_actor_user_id uuid,p_identity_id uuid,p_draft_id uuid,p_photo_id uuid,
 p_source_sha256 text,p_source_bytes integer,p_sha256 text,p_bytes integer,p_width integer,p_height integer,p_write_token uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a advertising_drafts_private.assets%ROWTYPE; current_revision uuid; allowed boolean:=false; now_value timestamptz;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 IF p_sha256 IS NULL OR p_sha256!~'^[0-9a-f]{64}$' OR p_bytes IS NULL OR p_bytes NOT BETWEEN 1 AND 4194304
  OR p_width IS NULL OR p_width NOT BETWEEN 1 AND 2048 OR p_height IS NULL OR p_height NOT BETWEEN 1 AND 2048
  OR NOT advertising_drafts_private.valid_id(p_write_token) THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id FOR UPDATE;
 IF NOT FOUND OR a.user_id IS DISTINCT FROM p_actor_user_id OR a.identity_id IS DISTINCT FROM p_identity_id
  OR a.draft_id IS DISTINCT FROM p_draft_id OR a.source_sha256 IS DISTINCT FROM p_source_sha256
  OR a.source_bytes IS DISTINCT FROM p_source_bytes OR a.status='retired' OR a.cleanup_claim_id IS NOT NULL THEN
  RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF a.status='reserved' THEN
  SELECT revision INTO current_revision FROM advertising_drafts_private.drafts WHERE user_id=p_actor_user_id AND identity_id=p_identity_id;
  IF current_revision IS DISTINCT FROM a.base_revision THEN RAISE EXCEPTION 'AD_DRAFT_CONFLICT' USING ERRCODE='40001'; END IF;
  now_value:=clock_timestamp();
  UPDATE advertising_drafts_private.assets SET status='writing',sha256=p_sha256,bytes=p_bytes,width=p_width,height=p_height,
   write_token=p_write_token,write_started_at=now_value,write_deadline=now_value+interval '2 minutes'
   WHERE id=p_photo_id RETURNING * INTO a;
  allowed:=true;
 ELSIF a.sha256 IS DISTINCT FROM p_sha256 OR a.bytes IS DISTINCT FROM p_bytes OR a.width IS DISTINCT FROM p_width OR a.height IS DISTINCT FROM p_height THEN
  RAISE EXCEPTION 'AD_DRAFT_CONFLICT' USING ERRCODE='40001';
 END IF;
 RETURN advertising_drafts_private.asset_json(a)||jsonb_build_object('writeAllowed',allowed);
END;
$fn$;
CREATE FUNCTION public.finish_advertising_draft_photo_v1(p_actor_user_id uuid,p_identity_id uuid,p_draft_id uuid,p_photo_id uuid,
 p_sha256 text,p_bytes integer,p_width integer,p_height integer)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id FOR UPDATE;
 IF NOT FOUND OR a.user_id IS DISTINCT FROM p_actor_user_id OR a.identity_id IS DISTINCT FROM p_identity_id
  OR a.draft_id IS DISTINCT FROM p_draft_id OR a.status NOT IN ('writing','ready') OR a.cleanup_claim_id IS NOT NULL
  OR a.sha256 IS DISTINCT FROM p_sha256 OR a.bytes IS DISTINCT FROM p_bytes OR a.width IS DISTINCT FROM p_width OR a.height IS DISTINCT FROM p_height THEN
  RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF a.status='writing' THEN UPDATE advertising_drafts_private.assets SET status='ready',ready_at=clock_timestamp()
  WHERE id=p_photo_id RETURNING * INTO a; END IF;
 RETURN advertising_drafts_private.asset_json(a);
END;
$fn$;
CREATE FUNCTION public.get_my_advertising_draft_media_v1(p_actor_user_id uuid,p_identity_id uuid,p_revision uuid,p_photo_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE chosen advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_actor(p_actor_user_id,p_identity_id);
 SELECT a.* INTO chosen FROM advertising_drafts_private.drafts d JOIN advertising_drafts_private.assets a
  ON a.id=d.photo_id AND a.draft_id=d.draft_id AND a.user_id=d.user_id AND a.identity_id=d.identity_id
 WHERE d.user_id=p_actor_user_id AND d.identity_id=p_identity_id AND d.revision=p_revision AND d.photo_id=p_photo_id
  AND a.status='ready' AND a.cleanup_claim_id IS NULL AND a.deleted_at IS NULL;
 IF NOT FOUND THEN RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 RETURN advertising_drafts_private.asset_json(chosen);
END;
$fn$;
REVOKE ALL ON FUNCTION public.begin_my_advertising_draft_photo_v1(uuid,uuid,uuid,uuid,uuid,text,bigint,text,integer,text),
 public.get_my_advertising_draft_photo_v1(uuid,uuid,uuid,uuid),
 public.prepare_advertising_draft_photo_v1(uuid,uuid,uuid,uuid,text,integer,text,integer,integer,integer,uuid),
 public.finish_advertising_draft_photo_v1(uuid,uuid,uuid,uuid,text,integer,integer,integer),
 public.get_my_advertising_draft_media_v1(uuid,uuid,uuid,uuid) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.begin_my_advertising_draft_photo_v1(uuid,uuid,uuid,uuid,uuid,text,bigint,text,integer,text),
 public.get_my_advertising_draft_photo_v1(uuid,uuid,uuid,uuid),
 public.prepare_advertising_draft_photo_v1(uuid,uuid,uuid,uuid,text,integer,text,integer,integer,integer,uuid),
 public.finish_advertising_draft_photo_v1(uuid,uuid,uuid,uuid,text,integer,integer,integer),
 public.get_my_advertising_draft_media_v1(uuid,uuid,uuid,uuid) TO service_role;

CREATE FUNCTION public.claim_advertising_draft_cleanup_v1(p_claim_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE now_value timestamptz; result_value jsonb;
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF NOT advertising_drafts_private.valid_id(p_claim_id) THEN RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 -- One bounded global pass, even when many owner operations finish together.
 IF NOT pg_try_advisory_xact_lock(818120203662001::bigint) THEN RETURN '[]'::jsonb; END IF;
 now_value:=clock_timestamp();
 IF EXISTS(SELECT 1 FROM advertising_drafts_private.cleanup_batches WHERE claim_id=p_claim_id) THEN
  SELECT coalesce(jsonb_agg(jsonb_build_object('photoId',a.id,'identityId',a.identity_id,'objectPath',a.object_path,'claimId',p_claim_id) ORDER BY a.id),'[]'::jsonb)
   INTO result_value FROM advertising_drafts_private.assets a WHERE cleanup_claim_id=p_claim_id AND deleted_at IS NULL;
  RETURN result_value;
 END IF;
 IF EXISTS(SELECT 1 FROM advertising_drafts_private.cleanup_batches WHERE created_at>now_value-interval '5 seconds') THEN RETURN '[]'::jsonb; END IF;
 DELETE FROM advertising_drafts_private.cleanup_batches WHERE created_at<now_value-interval '1 day';
 INSERT INTO advertising_drafts_private.cleanup_batches(claim_id,created_at) VALUES(p_claim_id,now_value);
 WITH candidates AS (
  SELECT a.id FROM advertising_drafts_private.assets a
  WHERE a.deleted_at IS NULL
   AND coalesce(a.detached_at,a.created_at)<=now_value-interval '24 hours'
   AND (a.write_deadline IS NULL OR a.write_deadline<=now_value-interval '5 minutes')
   AND (a.cleanup_claimed_at IS NULL OR a.cleanup_claimed_at<=now_value-interval '5 minutes')
   AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE d.photo_id=a.id)
  ORDER BY coalesce(a.detached_at,a.created_at),a.id LIMIT 2 FOR UPDATE OF a SKIP LOCKED
 ), claimed AS (
  UPDATE advertising_drafts_private.assets a SET status='retired',cleanup_claim_id=p_claim_id,cleanup_claimed_at=now_value
   FROM candidates c WHERE a.id=c.id AND NOT EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE d.photo_id=a.id)
   RETURNING a.id,a.identity_id,a.object_path
 ) SELECT coalesce(jsonb_agg(jsonb_build_object('photoId',id,'identityId',identity_id,'objectPath',object_path,'claimId',p_claim_id) ORDER BY id),'[]'::jsonb)
  INTO result_value FROM claimed;
 RETURN result_value;
END;
$fn$;
CREATE FUNCTION public.finish_advertising_draft_cleanup_v1(p_photo_id uuid,p_claim_id uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog SET lock_timeout='2s' AS $fn$
DECLARE a advertising_drafts_private.assets%ROWTYPE;
BEGIN
 PERFORM advertising_drafts_private.require_service();
 IF NOT advertising_drafts_private.valid_id(p_photo_id) OR NOT advertising_drafts_private.valid_id(p_claim_id) THEN
  RAISE EXCEPTION 'AD_DRAFT_INPUT_INVALID' USING ERRCODE='22023'; END IF;
 SELECT * INTO a FROM advertising_drafts_private.assets WHERE id=p_photo_id FOR UPDATE;
 IF NOT FOUND OR a.status<>'retired' OR a.cleanup_claim_id IS DISTINCT FROM p_claim_id
  OR EXISTS(SELECT 1 FROM advertising_drafts_private.drafts d WHERE d.photo_id=a.id) THEN
  RAISE EXCEPTION 'AD_DRAFT_FORBIDDEN' USING ERRCODE='42501'; END IF;
 IF a.deleted_at IS NULL THEN UPDATE advertising_drafts_private.assets SET deleted_at=clock_timestamp() WHERE id=p_photo_id; END IF;
 RETURN jsonb_build_object('photoId',p_photo_id,'claimId',p_claim_id,'status','deleted');
END;
$fn$;
REVOKE ALL ON FUNCTION public.claim_advertising_draft_cleanup_v1(uuid),public.finish_advertising_draft_cleanup_v1(uuid,uuid)
 FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.claim_advertising_draft_cleanup_v1(uuid),public.finish_advertising_draft_cleanup_v1(uuid,uuid) TO service_role;

DO $advertising_drafts_guard$ DECLARE observed text; BEGIN
 SELECT digest INTO observed FROM (
WITH catalog AS (
-- Exact retained dependencies and the entire additive private draft surface.
WITH dependencies AS (
-- Metadata and the one existing private bucket only.
-- No users, profiles, draft text, destinations or Storage objects are read.
WITH wanted(signature) AS (VALUES
 ('auth.role()'),
 ('profile_location_private.lock_owner(uuid,uuid)'),
 ('profile_location_private.require_account(uuid)'),
 ('profile_location_private.valid_location(jsonb)')
), required_columns(relation,name) AS (VALUES
 ('auth.users','id'),('auth.users','created_at'),('auth.users','deleted_at'),('auth.users','banned_until'),
 ('account_lifecycle_private.account_states','account_user_id'),
 ('account_lifecycle_private.account_states','state'),('account_lifecycle_private.account_states','revision'),
 ('public.profiles','id'),('public.profiles','active_identity_id'),
 ('public.identities','id'),('public.identities','type'),('public.identities','status'),
 ('public.identities','user_id'),('public.identities','business_account_id'),
 ('public.business_accounts','id'),('public.business_accounts','owner_user_id'),('public.business_accounts','status'),
 ('public.business_members','business_account_id'),('public.business_members','user_id'),('public.business_members','status'),
 ('storage.objects','bucket_id'),('storage.objects','name'),('storage.buckets','id'),
 ('storage.buckets','public'),('storage.buckets','file_size_limit'),('storage.buckets','allowed_mime_types')
), canonical_relations AS (
 SELECT c.* FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='discovery_private' AND c.relname IN ('countries','centers')
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',w.signature,
  'owner',pg_get_userbyid(p.proowner),
  'definition_sha256',CASE WHEN p.prokind='f' THEN encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') END,
  'private_acl',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
    FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a) END,
  'private_api_execute',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
    ORDER BY r.rolname) FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')) END)
  ORDER BY w.signature COLLATE "C") FROM wanted w LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,
  'type',format_type(a.atttypid,a.atttypmod)) ORDER BY w.relation COLLATE "C",w.name COLLATE "C")
  FROM required_columns w LEFT JOIN pg_attribute a ON a.attrelid=to_regclass(w.relation)
   AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'unexpected_overloads',(SELECT coalesce(jsonb_agg(n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'
  ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",oidvectortypes(p.proargtypes) COLLATE "C"),'[]'::jsonb)
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE EXISTS(SELECT 1 FROM wanted w WHERE split_part(w.signature,'(',1)=n.nspname||'.'||p.proname)
   AND NOT EXISTS(SELECT 1 FROM wanted w WHERE p.oid=to_regprocedure(w.signature))),
 'canonical_relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,
  'owner',pg_get_userbyid(relowner),'rls',relrowsecurity,'force_rls',relforcerowsecurity,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault('r',relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'default',pg_get_expr(d.adbin,d.adrelid),'acl',a.attacl::text) ORDER BY a.attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
   WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),
    'validated',convalidated,'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname)
   FROM pg_constraint WHERE conrelid=c.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
    ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=c.oid),
  'policies',(SELECT count(*) FROM pg_policy WHERE polrelid=c.oid),
  'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,
    'schema',has_schema_privilege(r.oid,c.relnamespace,'USAGE,CREATE'),
    'table',has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN'),
    'columns',has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')) ORDER BY r.rolname)
   FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')))
  ORDER BY relname),'[]'::jsonb) FROM canonical_relations c),
 'private_bucket',(SELECT jsonb_build_object('id',id,'public',public,'file_size_limit',file_size_limit,
  'allowed_mime_types',(SELECT jsonb_agg(m ORDER BY m COLLATE "C") FROM unnest(allowed_mime_types) m))
  FROM storage.buckets WHERE id='listing-publication-private'),
 'storage_rls',(SELECT jsonb_build_object('rls',relrowsecurity,'force_rls',relforcerowsecurity)
  FROM pg_class WHERE oid=to_regclass('storage.objects')),
 'browser_roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'superuser',rolsuper,'bypass_rls',rolbypassrls)
  ORDER BY rolname) FROM pg_roles WHERE rolname IN ('anon','authenticated'))
) AS result
), advertising AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_drafts_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_drafts_private' OR
  (n.nspname='public' AND p.proname LIKE '%advertising_draft%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',CASE WHEN prokind IN ('f','p') THEN encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex') END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,'options',reloptions,
  'view',CASE WHEN relkind IN ('v','m') THEN pg_get_viewdef(r.oid,true) END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault(CASE WHEN relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',polname,'permissive',polpermissive,'command',polcmd::text,
   'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(polroles) x),
   'qual',pg_get_expr(polqual,polrelid),'check',pg_get_expr(polwithcheck,polrelid)) ORDER BY polname),'[]'::jsonb)
   FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal),
  'rules',(SELECT coalesce(jsonb_agg(pg_get_ruledef(oid) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=r.oid))
   ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',CASE WHEN r.relkind<>'S' THEN has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN')
    ELSE has_sequence_privilege(roles.oid,r.oid,'USAGE,SELECT,UPDATE') END,
   'columns',CASE WHEN r.relkind<>'S' THEN has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES') ELSE false END)
   ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'storage_policy',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',p.polname,
  'permissive',p.polpermissive,'command',p.polcmd::text,
  'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(p.polroles) x),
  'qual',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY n.nspname,c.relname,p.polname),'[]'::jsonb)
  FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE p.polname LIKE 'advertising_drafts_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_drafts_private'
   AND (t.tgname LIKE '%advertising_draft%' OR t.tgfoid IN (SELECT oid FROM funcs))),
 'extra_types',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.typname,'kind',t.typtype::text,
  'base',format_type(t.typbasetype,t.typtypmod),'default',t.typdefault) ORDER BY t.typname),'[]'::jsonb)
  FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0),
 'default_acls',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),
  'kind',d.defaclobjtype::text,'acl',d.defaclacl::text) ORDER BY pg_get_userbyid(d.defaclrole),d.defaclobjtype),'[]'::jsonb)
  FROM pg_default_acl d JOIN ns ON ns.oid=d.defaclnamespace),
 'extra_objects',jsonb_build_object(
  'operators',(SELECT count(*) FROM pg_operator o JOIN ns ON ns.oid=o.oprnamespace),
  'operator_classes',(SELECT count(*) FROM pg_opclass o JOIN ns ON ns.oid=o.opcnamespace),
  'operator_families',(SELECT count(*) FROM pg_opfamily o JOIN ns ON ns.oid=o.opfnamespace),
  'collations',(SELECT count(*) FROM pg_collation o JOIN ns ON ns.oid=o.collnamespace),
  'conversions',(SELECT count(*) FROM pg_conversion o JOIN ns ON ns.oid=o.connamespace),
  'text_search',(SELECT count(*) FROM pg_ts_config o JOIN ns ON ns.oid=o.cfgnamespace)+
   (SELECT count(*) FROM pg_ts_dict o JOIN ns ON ns.oid=o.dictnamespace)+
   (SELECT count(*) FROM pg_ts_parser o JOIN ns ON ns.oid=o.prsnamespace)+
   (SELECT count(*) FROM pg_ts_template o JOIN ns ON ns.oid=o.tmplnamespace))
) AS result
) SELECT jsonb_build_object('dependencies',dependencies.result,'advertising',advertising.result) AS result FROM dependencies,advertising
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
) q;
 IF observed IS DISTINCT FROM 'ef1e8cc4d7f1fc44ae188985713bc5502fecd269ade9e2ca07ef2bfce467bc10' THEN RAISE EXCEPTION 'ADVERTISING_DRAFTS_VERIFICATION_FAILED' USING ERRCODE='55000'; END IF;
END; $advertising_drafts_guard$;
NOTIFY pgrst,'reload schema';
COMMIT;

-- ACK only after commit; the installer still performs a separate readback.
BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;
SET LOCAL search_path=pg_catalog;
SET LOCAL timezone='UTC';
SET LOCAL jit=off;
SET LOCAL statement_timeout='25s';
SET LOCAL lock_timeout='2s';
SET LOCAL idle_in_transaction_session_timeout='30s';
-- Fresh, read-only execution prerequisites. No role, ACL or provider setting changes.
-- Policy authority is distinct from the ordinary privileges needed by the two
-- locks below. Actual LOCK/CREATE POLICY still enforce authority in apply.sql.
DO $advertising_drafts_authority$
DECLARE storage_policy_allowed boolean; storage_setting text;
 storage_policy_grants jsonb; storage_grant_tables jsonb;
BEGIN
 IF current_user<>'postgres' OR NOT has_database_privilege(current_user,current_database(),'CREATE')
 OR NOT has_schema_privilege(current_user,'public','CREATE') OR current_setting('server_version_num')::integer<>170006
 OR NOT coalesce(has_schema_privilege('postgres','auth','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('auth.users'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('auth.users'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('auth.users')),true)
 OR NOT coalesce(has_schema_privilege('postgres','account_lifecycle_private','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'SELECT'),false)
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('account_lifecycle_private.account_states'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('account_lifecycle_private.account_states')),true)
 OR NOT coalesce(has_schema_privilege('postgres','storage','USAGE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.objects'),'SELECT'),false)
 -- PG17 SHARE ROW EXCLUSIVE requires any of these ordinary table privileges.
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.objects'),'MAINTAIN,UPDATE,DELETE,TRUNCATE'),false)
 OR NOT coalesce(has_table_privilege('postgres',to_regclass('storage.buckets'),'SELECT'),false)
 -- FOR SHARE also requires UPDATE on at least one bucket column.
 OR NOT coalesce(has_any_column_privilege('postgres',to_regclass('storage.buckets'),'UPDATE'),false)
 OR coalesce(row_security_active(to_regclass('storage.objects')),true)
 OR coalesce(row_security_active(to_regclass('storage.buckets')),true) THEN
  RAISE EXCEPTION 'ADVERTISING_DRAFTS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;

 SELECT pg_has_role('postgres',c.relowner,'USAGE') INTO storage_policy_allowed
  FROM pg_catalog.pg_class c WHERE c.oid=to_regclass('storage.objects');
 IF storage_policy_allowed IS NOT TRUE THEN
  storage_policy_allowed:=false;
  BEGIN
   -- Supautils supports exact table-policy delegation without inheriting the
   -- Storage owner. An arbitrary custom-GUC placeholder is not this registered,
   -- SIGHUP-only provider setting and does not establish policy authority.
   SELECT s.setting INTO storage_setting FROM pg_catalog.pg_settings s
    WHERE s.name='supautils.policy_grants' AND s.context='sighup' AND s.vartype='string';
   IF FOUND THEN
    storage_policy_grants:=storage_setting::jsonb;
    IF jsonb_typeof(storage_policy_grants)='object' THEN
     IF NOT EXISTS(SELECT 1 FROM jsonb_each(storage_policy_grants) g WHERE jsonb_typeof(g.value)<>'array') THEN
      IF NOT EXISTS(SELECT 1 FROM jsonb_each(storage_policy_grants) g
       CROSS JOIN LATERAL jsonb_array_elements(g.value) t WHERE jsonb_typeof(t.value)<>'string') THEN
       storage_grant_tables:=storage_policy_grants->current_user::text;
       IF jsonb_typeof(storage_grant_tables)='array' THEN
        -- Resolve table names as identifiers, never as numeric regclass OIDs.
        SELECT coalesce(bool_or(pg_catalog.to_regclass((SELECT string_agg(pg_catalog.quote_ident(p.part),'.' ORDER BY p.ordinal)
          FROM unnest(pg_catalog.parse_ident(t.value,true)) WITH ORDINALITY p(part,ordinal)))=to_regclass('storage.objects')),false)
         INTO storage_policy_allowed FROM jsonb_array_elements_text(storage_grant_tables) t(value);
       END IF;
      END IF;
     END IF;
    END IF;
   END IF;
  EXCEPTION WHEN OTHERS THEN
   storage_policy_allowed:=false;
  END;
 END IF;
 IF storage_policy_allowed IS NOT TRUE THEN
  RAISE EXCEPTION 'ADVERTISING_DRAFTS_EXECUTION_AUTHORITY_REQUIRED' USING ERRCODE='42501';
 END IF;
END;
$advertising_drafts_authority$;

DO $advertising_drafts_guard$ DECLARE observed text; BEGIN
 SELECT digest INTO observed FROM (
WITH catalog AS (
-- Exact retained dependencies and the entire additive private draft surface.
WITH dependencies AS (
-- Metadata and the one existing private bucket only.
-- No users, profiles, draft text, destinations or Storage objects are read.
WITH wanted(signature) AS (VALUES
 ('auth.role()'),
 ('profile_location_private.lock_owner(uuid,uuid)'),
 ('profile_location_private.require_account(uuid)'),
 ('profile_location_private.valid_location(jsonb)')
), required_columns(relation,name) AS (VALUES
 ('auth.users','id'),('auth.users','created_at'),('auth.users','deleted_at'),('auth.users','banned_until'),
 ('account_lifecycle_private.account_states','account_user_id'),
 ('account_lifecycle_private.account_states','state'),('account_lifecycle_private.account_states','revision'),
 ('public.profiles','id'),('public.profiles','active_identity_id'),
 ('public.identities','id'),('public.identities','type'),('public.identities','status'),
 ('public.identities','user_id'),('public.identities','business_account_id'),
 ('public.business_accounts','id'),('public.business_accounts','owner_user_id'),('public.business_accounts','status'),
 ('public.business_members','business_account_id'),('public.business_members','user_id'),('public.business_members','status'),
 ('storage.objects','bucket_id'),('storage.objects','name'),('storage.buckets','id'),
 ('storage.buckets','public'),('storage.buckets','file_size_limit'),('storage.buckets','allowed_mime_types')
), canonical_relations AS (
 SELECT c.* FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='discovery_private' AND c.relname IN ('countries','centers')
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',w.signature,
  'owner',pg_get_userbyid(p.proowner),
  'definition_sha256',CASE WHEN p.prokind='f' THEN encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') END,
  'private_acl',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
    FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a) END,
  'private_api_execute',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
    ORDER BY r.rolname) FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')) END)
  ORDER BY w.signature COLLATE "C") FROM wanted w LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,
  'type',format_type(a.atttypid,a.atttypmod)) ORDER BY w.relation COLLATE "C",w.name COLLATE "C")
  FROM required_columns w LEFT JOIN pg_attribute a ON a.attrelid=to_regclass(w.relation)
   AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'unexpected_overloads',(SELECT coalesce(jsonb_agg(n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'
  ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",oidvectortypes(p.proargtypes) COLLATE "C"),'[]'::jsonb)
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE EXISTS(SELECT 1 FROM wanted w WHERE split_part(w.signature,'(',1)=n.nspname||'.'||p.proname)
   AND NOT EXISTS(SELECT 1 FROM wanted w WHERE p.oid=to_regprocedure(w.signature))),
 'canonical_relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,
  'owner',pg_get_userbyid(relowner),'rls',relrowsecurity,'force_rls',relforcerowsecurity,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault('r',relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'default',pg_get_expr(d.adbin,d.adrelid),'acl',a.attacl::text) ORDER BY a.attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
   WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),
    'validated',convalidated,'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname)
   FROM pg_constraint WHERE conrelid=c.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
    ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=c.oid),
  'policies',(SELECT count(*) FROM pg_policy WHERE polrelid=c.oid),
  'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,
    'schema',has_schema_privilege(r.oid,c.relnamespace,'USAGE,CREATE'),
    'table',has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN'),
    'columns',has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')) ORDER BY r.rolname)
   FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')))
  ORDER BY relname),'[]'::jsonb) FROM canonical_relations c),
 'private_bucket',(SELECT jsonb_build_object('id',id,'public',public,'file_size_limit',file_size_limit,
  'allowed_mime_types',(SELECT jsonb_agg(m ORDER BY m COLLATE "C") FROM unnest(allowed_mime_types) m))
  FROM storage.buckets WHERE id='listing-publication-private'),
 'storage_rls',(SELECT jsonb_build_object('rls',relrowsecurity,'force_rls',relforcerowsecurity)
  FROM pg_class WHERE oid=to_regclass('storage.objects')),
 'browser_roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'superuser',rolsuper,'bypass_rls',rolbypassrls)
  ORDER BY rolname) FROM pg_roles WHERE rolname IN ('anon','authenticated'))
) AS result
), advertising AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_drafts_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_drafts_private' OR
  (n.nspname='public' AND p.proname LIKE '%advertising_draft%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',CASE WHEN prokind IN ('f','p') THEN encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex') END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,'options',reloptions,
  'view',CASE WHEN relkind IN ('v','m') THEN pg_get_viewdef(r.oid,true) END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault(CASE WHEN relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',polname,'permissive',polpermissive,'command',polcmd::text,
   'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(polroles) x),
   'qual',pg_get_expr(polqual,polrelid),'check',pg_get_expr(polwithcheck,polrelid)) ORDER BY polname),'[]'::jsonb)
   FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal),
  'rules',(SELECT coalesce(jsonb_agg(pg_get_ruledef(oid) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=r.oid))
   ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',CASE WHEN r.relkind<>'S' THEN has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN')
    ELSE has_sequence_privilege(roles.oid,r.oid,'USAGE,SELECT,UPDATE') END,
   'columns',CASE WHEN r.relkind<>'S' THEN has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES') ELSE false END)
   ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'storage_policy',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',p.polname,
  'permissive',p.polpermissive,'command',p.polcmd::text,
  'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(p.polroles) x),
  'qual',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY n.nspname,c.relname,p.polname),'[]'::jsonb)
  FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE p.polname LIKE 'advertising_drafts_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_drafts_private'
   AND (t.tgname LIKE '%advertising_draft%' OR t.tgfoid IN (SELECT oid FROM funcs))),
 'extra_types',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.typname,'kind',t.typtype::text,
  'base',format_type(t.typbasetype,t.typtypmod),'default',t.typdefault) ORDER BY t.typname),'[]'::jsonb)
  FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0),
 'default_acls',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),
  'kind',d.defaclobjtype::text,'acl',d.defaclacl::text) ORDER BY pg_get_userbyid(d.defaclrole),d.defaclobjtype),'[]'::jsonb)
  FROM pg_default_acl d JOIN ns ON ns.oid=d.defaclnamespace),
 'extra_objects',jsonb_build_object(
  'operators',(SELECT count(*) FROM pg_operator o JOIN ns ON ns.oid=o.oprnamespace),
  'operator_classes',(SELECT count(*) FROM pg_opclass o JOIN ns ON ns.oid=o.opcnamespace),
  'operator_families',(SELECT count(*) FROM pg_opfamily o JOIN ns ON ns.oid=o.opfnamespace),
  'collations',(SELECT count(*) FROM pg_collation o JOIN ns ON ns.oid=o.collnamespace),
  'conversions',(SELECT count(*) FROM pg_conversion o JOIN ns ON ns.oid=o.connamespace),
  'text_search',(SELECT count(*) FROM pg_ts_config o JOIN ns ON ns.oid=o.cfgnamespace)+
   (SELECT count(*) FROM pg_ts_dict o JOIN ns ON ns.oid=o.dictnamespace)+
   (SELECT count(*) FROM pg_ts_parser o JOIN ns ON ns.oid=o.prsnamespace)+
   (SELECT count(*) FROM pg_ts_template o JOIN ns ON ns.oid=o.tmplnamespace))
) AS result
) SELECT jsonb_build_object('dependencies',dependencies.result,'advertising',advertising.result) AS result FROM dependencies,advertising
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
) q;
 IF observed IS DISTINCT FROM 'ef1e8cc4d7f1fc44ae188985713bc5502fecd269ade9e2ca07ef2bfce467bc10' THEN RAISE EXCEPTION 'ADVERTISING_DRAFTS_VERIFICATION_FAILED' USING ERRCODE='55000'; END IF;
END; $advertising_drafts_guard$;
WITH observed AS (
WITH catalog AS (
-- Exact retained dependencies and the entire additive private draft surface.
WITH dependencies AS (
-- Metadata and the one existing private bucket only.
-- No users, profiles, draft text, destinations or Storage objects are read.
WITH wanted(signature) AS (VALUES
 ('auth.role()'),
 ('profile_location_private.lock_owner(uuid,uuid)'),
 ('profile_location_private.require_account(uuid)'),
 ('profile_location_private.valid_location(jsonb)')
), required_columns(relation,name) AS (VALUES
 ('auth.users','id'),('auth.users','created_at'),('auth.users','deleted_at'),('auth.users','banned_until'),
 ('account_lifecycle_private.account_states','account_user_id'),
 ('account_lifecycle_private.account_states','state'),('account_lifecycle_private.account_states','revision'),
 ('public.profiles','id'),('public.profiles','active_identity_id'),
 ('public.identities','id'),('public.identities','type'),('public.identities','status'),
 ('public.identities','user_id'),('public.identities','business_account_id'),
 ('public.business_accounts','id'),('public.business_accounts','owner_user_id'),('public.business_accounts','status'),
 ('public.business_members','business_account_id'),('public.business_members','user_id'),('public.business_members','status'),
 ('storage.objects','bucket_id'),('storage.objects','name'),('storage.buckets','id'),
 ('storage.buckets','public'),('storage.buckets','file_size_limit'),('storage.buckets','allowed_mime_types')
), canonical_relations AS (
 SELECT c.* FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='discovery_private' AND c.relname IN ('countries','centers')
)
SELECT jsonb_build_object(
 'functions',(SELECT jsonb_agg(jsonb_build_object('signature',w.signature,
  'owner',pg_get_userbyid(p.proowner),
  'definition_sha256',CASE WHEN p.prokind='f' THEN encode(sha256(convert_to(pg_get_functiondef(p.oid),'UTF8')),'hex') END,
  'private_acl',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
     'privilege',a.privilege_type,'grantable',a.is_grantable)
    ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
    FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a) END,
  'private_api_execute',CASE WHEN w.signature<>'auth.role()' THEN
   (SELECT jsonb_agg(jsonb_build_object('role',r.rolname,'execute',has_function_privilege(r.oid,p.oid,'EXECUTE'))
    ORDER BY r.rolname) FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')) END)
  ORDER BY w.signature COLLATE "C") FROM wanted w LEFT JOIN pg_proc p ON p.oid=to_regprocedure(w.signature)),
 'columns',(SELECT jsonb_agg(jsonb_build_object('relation',w.relation,'name',w.name,
  'type',format_type(a.atttypid,a.atttypmod)) ORDER BY w.relation COLLATE "C",w.name COLLATE "C")
  FROM required_columns w LEFT JOIN pg_attribute a ON a.attrelid=to_regclass(w.relation)
   AND a.attname=w.name AND a.attnum>0 AND NOT a.attisdropped),
 'unexpected_overloads',(SELECT coalesce(jsonb_agg(n.nspname||'.'||p.proname||'('||oidvectortypes(p.proargtypes)||')'
  ORDER BY n.nspname COLLATE "C",p.proname COLLATE "C",oidvectortypes(p.proargtypes) COLLATE "C"),'[]'::jsonb)
  FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE EXISTS(SELECT 1 FROM wanted w WHERE split_part(w.signature,'(',1)=n.nspname||'.'||p.proname)
   AND NOT EXISTS(SELECT 1 FROM wanted w WHERE p.oid=to_regprocedure(w.signature))),
 'canonical_relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,
  'owner',pg_get_userbyid(relowner),'rls',relrowsecurity,'force_rls',relforcerowsecurity,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
    'privilege',a.privilege_type,'grantable',a.is_grantable)
   ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault('r',relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),
    'not_null',a.attnotnull,'default',pg_get_expr(d.adbin,d.adrelid),'acl',a.attacl::text) ORDER BY a.attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
   WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),
    'validated',convalidated,'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname)
   FROM pg_constraint WHERE conrelid=c.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
    ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=c.oid),
  'policies',(SELECT count(*) FROM pg_policy WHERE polrelid=c.oid),
  'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',r.rolname,
    'schema',has_schema_privilege(r.oid,c.relnamespace,'USAGE,CREATE'),
    'table',has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN'),
    'columns',has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')) ORDER BY r.rolname)
   FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role')))
  ORDER BY relname),'[]'::jsonb) FROM canonical_relations c),
 'private_bucket',(SELECT jsonb_build_object('id',id,'public',public,'file_size_limit',file_size_limit,
  'allowed_mime_types',(SELECT jsonb_agg(m ORDER BY m COLLATE "C") FROM unnest(allowed_mime_types) m))
  FROM storage.buckets WHERE id='listing-publication-private'),
 'storage_rls',(SELECT jsonb_build_object('rls',relrowsecurity,'force_rls',relforcerowsecurity)
  FROM pg_class WHERE oid=to_regclass('storage.objects')),
 'browser_roles',(SELECT jsonb_agg(jsonb_build_object('name',rolname,'superuser',rolsuper,'bypass_rls',rolbypassrls)
  ORDER BY rolname) FROM pg_roles WHERE rolname IN ('anon','authenticated'))
) AS result
), advertising AS (
-- Entire additive namespace, matching public RPC names and Storage policy.
-- Empty means exact absence; any unexpected overload, ACL, policy or object drifts.
WITH ns AS (SELECT * FROM pg_namespace WHERE nspname='advertising_drafts_private'),
 funcs AS (SELECT p.*,n.nspname,l.lanname FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  JOIN pg_language l ON l.oid=p.prolang WHERE n.nspname='advertising_drafts_private' OR
  (n.nspname='public' AND p.proname LIKE '%advertising_draft%')),
 rels AS (SELECT c.* FROM pg_class c JOIN ns ON ns.oid=c.relnamespace WHERE c.relkind IN ('r','p','v','m','S','f'))
SELECT jsonb_build_object(
 'schema',(SELECT jsonb_build_object('owner',pg_get_userbyid(nspowner),'acl',
  (SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
  'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(nspacl,acldefault('n',nspowner))) a)) FROM ns),
 'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',oid::regprocedure::text,'owner',pg_get_userbyid(proowner),
  'kind',prokind::text,'language',lanname,'definer',prosecdef,'volatility',provolatile::text,
  'strict',proisstrict,'parallel',proparallel::text,'leakproof',proleakproof,
  'definition_sha256',CASE WHEN prokind IN ('f','p') THEN encode(sha256(convert_to(pg_get_functiondef(oid),'UTF8')),'hex') END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(proacl,acldefault('f',proowner))) a)) ORDER BY oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs),
 'relations',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',relname,'kind',relkind::text,'owner',pg_get_userbyid(relowner),
  'rls',relrowsecurity,'force_rls',relforcerowsecurity,'options',reloptions,
  'view',CASE WHEN relkind IN ('v','m') THEN pg_get_viewdef(r.oid,true) END,
  'acl',(SELECT jsonb_agg(jsonb_build_object('grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
   'privilege',a.privilege_type,'grantable',a.is_grantable) ORDER BY CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END COLLATE "C",a.privilege_type)
   FROM aclexplode(coalesce(relacl,acldefault(CASE WHEN relkind='S' THEN 'S'::"char" ELSE 'r'::"char" END,relowner))) a),
  'columns',(SELECT jsonb_agg(jsonb_build_object('name',attname,'type',format_type(atttypid,atttypmod),'not_null',attnotnull,
   'identity',attidentity::text,'generated',attgenerated::text,'acl',attacl::text,
   'default',pg_get_expr(d.adbin,d.adrelid)) ORDER BY attnum)
   FROM pg_attribute a LEFT JOIN pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum WHERE a.attrelid=r.oid AND attnum>0 AND NOT attisdropped),
  'constraints',(SELECT jsonb_agg(jsonb_build_object('name',conname,'definition',pg_get_constraintdef(oid),'validated',convalidated,
   'deferrable',condeferrable,'deferred',condeferred) ORDER BY conname) FROM pg_constraint WHERE conrelid=r.oid),
  'indexes',(SELECT jsonb_agg(jsonb_build_object('definition',pg_get_indexdef(indexrelid),'valid',indisvalid,'ready',indisready)
   ORDER BY indexrelid::regclass::text) FROM pg_index WHERE indrelid=r.oid),
  'policies',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',polname,'permissive',polpermissive,'command',polcmd::text,
   'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(polroles) x),
   'qual',pg_get_expr(polqual,polrelid),'check',pg_get_expr(polwithcheck,polrelid)) ORDER BY polname),'[]'::jsonb)
   FROM pg_policy WHERE polrelid=r.oid),
  'triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',tgname,'enabled',tgenabled::text,
   'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(oid),'UTF8')),'hex')) ORDER BY tgname),'[]'::jsonb)
   FROM pg_trigger WHERE tgrelid=r.oid AND NOT tgisinternal),
  'rules',(SELECT coalesce(jsonb_agg(pg_get_ruledef(oid) ORDER BY rulename),'[]'::jsonb) FROM pg_rewrite WHERE ev_class=r.oid))
   ORDER BY relname),'[]'::jsonb) FROM rels r),
 'api_permissions',(SELECT jsonb_agg(jsonb_build_object('role',rolname,
  'private_schema',coalesce(has_schema_privilege(oid,(SELECT oid FROM ns),'USAGE,CREATE'),false),
  'tables',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',r.relname,
   'table',CASE WHEN r.relkind<>'S' THEN has_table_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,DELETE,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN')
    ELSE has_sequence_privilege(roles.oid,r.oid,'USAGE,SELECT,UPDATE') END,
   'columns',CASE WHEN r.relkind<>'S' THEN has_any_column_privilege(roles.oid,r.oid,'SELECT,INSERT,UPDATE,REFERENCES') ELSE false END)
   ORDER BY r.relname),'[]'::jsonb) FROM rels r),
  'functions',(SELECT coalesce(jsonb_agg(jsonb_build_object('signature',f.oid::regprocedure::text,
   'execute',has_function_privilege(roles.oid,f.oid,'EXECUTE')) ORDER BY f.oid::regprocedure::text COLLATE "C"),'[]'::jsonb) FROM funcs f)) ORDER BY rolname)
  FROM pg_roles roles WHERE rolname IN ('anon','authenticated','service_role')),
 'storage_policy',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',p.polname,
  'permissive',p.polpermissive,'command',p.polcmd::text,
  'roles',(SELECT jsonb_agg(CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END ORDER BY CASE WHEN x=0 THEN 'PUBLIC' ELSE pg_get_userbyid(x) END COLLATE "C") FROM unnest(p.polroles) x),
  'qual',pg_get_expr(p.polqual,p.polrelid),'check',pg_get_expr(p.polwithcheck,p.polrelid)) ORDER BY n.nspname,c.relname,p.polname),'[]'::jsonb)
  FROM pg_policy p JOIN pg_class c ON c.oid=p.polrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE p.polname LIKE 'advertising_drafts_%'),
 'outside_triggers',(SELECT coalesce(jsonb_agg(jsonb_build_object('relation',n.nspname||'.'||c.relname,'name',t.tgname,'enabled',t.tgenabled::text,
  'definition_sha256',encode(sha256(convert_to(pg_get_triggerdef(t.oid),'UTF8')),'hex')) ORDER BY n.nspname,c.relname,t.tgname),'[]'::jsonb)
  FROM pg_trigger t JOIN pg_class c ON c.oid=t.tgrelid JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE NOT t.tgisinternal AND n.nspname<>'advertising_drafts_private'
   AND (t.tgname LIKE '%advertising_draft%' OR t.tgfoid IN (SELECT oid FROM funcs))),
 'extra_types',(SELECT coalesce(jsonb_agg(jsonb_build_object('name',t.typname,'kind',t.typtype::text,
  'base',format_type(t.typbasetype,t.typtypmod),'default',t.typdefault) ORDER BY t.typname),'[]'::jsonb)
  FROM pg_type t JOIN ns ON ns.oid=t.typnamespace WHERE t.typrelid=0 AND t.typelem=0),
 'default_acls',(SELECT coalesce(jsonb_agg(jsonb_build_object('owner',pg_get_userbyid(d.defaclrole),
  'kind',d.defaclobjtype::text,'acl',d.defaclacl::text) ORDER BY pg_get_userbyid(d.defaclrole),d.defaclobjtype),'[]'::jsonb)
  FROM pg_default_acl d JOIN ns ON ns.oid=d.defaclnamespace),
 'extra_objects',jsonb_build_object(
  'operators',(SELECT count(*) FROM pg_operator o JOIN ns ON ns.oid=o.oprnamespace),
  'operator_classes',(SELECT count(*) FROM pg_opclass o JOIN ns ON ns.oid=o.opcnamespace),
  'operator_families',(SELECT count(*) FROM pg_opfamily o JOIN ns ON ns.oid=o.opfnamespace),
  'collations',(SELECT count(*) FROM pg_collation o JOIN ns ON ns.oid=o.collnamespace),
  'conversions',(SELECT count(*) FROM pg_conversion o JOIN ns ON ns.oid=o.connamespace),
  'text_search',(SELECT count(*) FROM pg_ts_config o JOIN ns ON ns.oid=o.cfgnamespace)+
   (SELECT count(*) FROM pg_ts_dict o JOIN ns ON ns.oid=o.dictnamespace)+
   (SELECT count(*) FROM pg_ts_parser o JOIN ns ON ns.oid=o.prsnamespace)+
   (SELECT count(*) FROM pg_ts_template o JOIN ns ON ns.oid=o.tmplnamespace))
) AS result
) SELECT jsonb_build_object('dependencies',dependencies.result,'advertising',advertising.result) AS result FROM dependencies,advertising
) SELECT encode(sha256(convert_to(result::text,'UTF8')),'hex') AS digest FROM catalog
), state AS (SELECT digest,CASE WHEN digest='29b9df7b69c3eeb83bd17e8a7d2ed53fc24fcf983979524e8f8da46a570c607c' THEN 'before' WHEN digest='ef1e8cc4d7f1fc44ae188985713bc5502fecd269ade9e2ca07ef2bfce467bc10' THEN 'after' ELSE 'unknown' END AS state FROM observed)
SELECT jsonb_build_object('format','selqiro-profile-news-release-v1',
 'run_nonce','__RUN_NONCE__','stage','apply','state',state,
 'recognized',state IN('before','after'),'news_verified',state='after','authority_verified',state='after',
 'read_only',false,'baseline_sha256','29b9df7b69c3eeb83bd17e8a7d2ed53fc24fcf983979524e8f8da46a570c607c',
 'installed_sha256',CASE WHEN state='before' THEN NULL ELSE digest END) AS result FROM state;
ROLLBACK;

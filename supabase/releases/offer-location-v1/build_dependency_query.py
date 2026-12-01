"""Generate the bounded retained listing/service catalog query from reviewed sources.

No live data or credentials. Only exact functions, directly used columns,
required unique keys and existing publication/revision triggers are inspected.
The existing profile/address and job contracts have separate accepted pins.
"""
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sources = json.loads((HERE / 'dependency-sources.json').read_text())
for item in sources['functions']:
    assert hashlib.sha256((ROOT / item['source']).read_bytes()).hexdigest() == item['source_sha256']
names = [x['signature'] for x in sources['functions']]
assert len(names) == len(set(names)) and 1 <= len(names) <= 64
quote = lambda value: "'" + value.replace("'", "''") + "'"
functions = ',\n'.join('(' + quote(name) + ')' for name in names)
columns = {
 'listing_publication_private.attempts': 'id actor_user_id identity_id request_key intent_sha256 payload state',
 'listing_publication_private.publications': 'attempt_id listing_id state',
 'public.listings': 'id identity_id created_by_user_id country city listing_lat listing_lng',
 'public.services': 'id identity_id country city service_lat service_lng edit_revision',
 'service_publication_private.commands': 'attempt_id actor_user_id identity_id request_key service_id state published_revision',
 'service_publication_private.events': 'id service_id submission_key content_snapshot content_hash',
}
column_values = ',\n'.join('(' + quote(relation) + ',' + quote(name) + ')' for relation, values in columns.items() for name in values.split())
keys = [
 ('listing_publication_private.attempts', ['id']),
 ('listing_publication_private.attempts', ['actor_user_id', 'request_key']),
 ('listing_publication_private.publications', ['attempt_id']),
 ('listing_publication_private.publications', ['listing_id']),
 ('public.listings', ['id']), ('public.services', ['id']),
 ('service_publication_private.commands', ['attempt_id']),
 ('service_publication_private.commands', ['actor_user_id', 'request_key']),
 ('service_publication_private.events', ['id']),
 ('service_publication_private.events', ['submission_key']),
]
key_values = ',\n'.join('(' + quote(relation) + ',ARRAY[' + ','.join(quote(n) for n in fields) + ']::text[])' for relation, fields in keys)
query = r'''-- Bounded metadata only. No application, Auth or Storage rows are read.
WITH requested_functions(signature) AS (VALUES
@FUNCTIONS@
), requested_columns(relation,name) AS (VALUES
@COLUMNS@
), requested_keys(relation,names) AS (VALUES
@KEYS@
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
'''
query = query.replace('@FUNCTIONS@', functions).replace('@COLUMNS@', column_values).replace('@KEYS@', key_values)
(HERE / 'dependency-query.sql').write_text(query)
print(json.dumps({'functions':len(names),'columns':sum(len(x.split()) for x in columns.values()),'keys':len(keys),'query_sha256':hashlib.sha256(query.encode()).hexdigest()}))

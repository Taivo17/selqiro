"""Offline synthetic fixture from the already accepted catalogue, never live data."""
import hashlib,json,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]
report=Path(sys.argv[1]); raw=report.read_bytes()
assert hashlib.sha256(raw).hexdigest()=='2a2da7dc59dfb6c58a1ca326b7d8bde663e8d045a054194f6247d65b9ab2592d'
c=json.loads(raw)['catalog']; lines=['-- Synthetic structure only; contains no real accounts or application rows.','SET check_function_bodies=off;','SET search_path=pg_catalog;']
def qi(s):return '"'+s.replace('"','""')+'"'
def acl(kind,obj,items,owner):
 lines.append(f'REVOKE ALL ON {kind} {obj} FROM PUBLIC;')
 # Owners have implicit authority; preserve exactly the expanded observed ACL.
 for a in items:
  role='PUBLIC' if a['grantee']=='PUBLIC' else qi(a['grantee'])
  lines.append(f'SET ROLE {qi(a["grantor"])};')
  lines.append(f'GRANT {a["privilege"]} ON {kind} {obj} TO {role}'+(' WITH GRANT OPTION' if a['grantable'] else '')+';')
  lines.append('RESET ROLE;')
for r in c['roles']:
 if r['name'] in ('postgres','pg_database_owner'):continue
 flags=('SUPERUSER' if r['superuser'] else 'NOSUPERUSER')+' '+('BYPASSRLS' if r['bypass_rls'] else 'NOBYPASSRLS')+' '+('LOGIN' if r['login'] else 'NOLOGIN')+' '+('INHERIT' if r['inherit'] else 'NOINHERIT')
 lines.append(f'CREATE ROLE {qi(r["name"])} {flags};')
for s in c['schemas']:
 if s['name']!='public': lines.append(f'CREATE SCHEMA {qi(s["name"])} AUTHORIZATION {qi(s["owner"])};')
 acl('SCHEMA',qi(s['name']),s['acl'],s['owner'])
defaults={hashlib.sha256(s.encode()).hexdigest():s for s in ['gen_random_uuid()','now()',"'owner'::text","'active'::text",'true','1']}
for r in c['relations']:
 cols={x['number']:x for x in r['columns']}; defs=[]
 for n in range(1,max(cols)+1):
  if n not in cols:defs.append(f'fixture_unused_{n} text');continue
  a=cols[n];d=qi(a['name'])+' '+a['type']+(' NOT NULL' if a['not_null'] else '')
  if a['default_sha256'] is not None:d+=' DEFAULT '+defaults[a['default_sha256']]
  defs.append(d)
 lines.append('CREATE TABLE '+r['name']+'('+','.join(defs)+');')
 lines.append(f'ALTER TABLE {r["name"]} OWNER TO {qi(r["owner"])};')
 if r['rls']:lines.append(f'ALTER TABLE {r["name"]} ENABLE ROW LEVEL SECURITY;')
 acl('TABLE',r['name'],r['acl'],r['owner'])
 for col in r['columns']:
  for a in col['acl']:
   role='PUBLIC' if a['grantee']=='PUBLIC' else qi(a['grantee'])
   lines.append(f'SET ROLE {qi(a["grantor"])};')
   lines.append(f'GRANT {a["privilege"]} ({qi(col["name"])}) ON TABLE {r["name"]} TO {role}'+(' WITH GRANT OPTION' if a['grantable'] else '')+';')
   lines.append('RESET ROLE;')
for r in c['relations']:
 for k in r['keys']:
  if k['type'] in ('p','u'):lines.append(f'ALTER TABLE {r["name"]} ADD CONSTRAINT {qi(k["name"])} {k["definition"]};')
for r in c['relations']:
 for k in r['keys']:
  if k['type']=='f':lines.append(f'ALTER TABLE {r["name"]} ADD CONSTRAINT {qi(k["name"])} {k["definition"]};')
 for ix in r['unique_indexes']:
  if ix['name'] not in {k['name'] for k in r['keys']}:lines.append(ix['definition']+';')
for k in c['store_follows']['constraints']:
 if k['type']=='c':lines.append('ALTER TABLE public.store_follows ADD CONSTRAINT '+qi(k['name'])+' '+k['definition']+';')
for ix in c['store_follows']['indexes']:
 if not ix['unique']:lines.append(ix['definition']+';')
for f in c['functions']:
 lines.append(f['definition'].rstrip()+';')
 lines.append(f'ALTER FUNCTION {f["signature"]} OWNER TO {qi(f["owner"])};')
 acl('FUNCTION',f['signature'],f['acl'],f['owner'])
for p in c['store_follows']['policies']:
 cmd={'a':'INSERT','r':'SELECT','d':'DELETE','w':'UPDATE','*':'ALL'}[p['command']]
 roles=','.join('PUBLIC' if r=='PUBLIC' else qi(r) for r in p['roles'])
 s='CREATE POLICY '+qi(p['name'])+' ON public.store_follows AS '+('PERMISSIVE' if p['permissive'] else 'RESTRICTIVE')+' FOR '+cmd+' TO '+roles
 if p['using']:s+=' USING ('+p['using']+')'
 if p['check']:s+=' WITH CHECK ('+p['check']+')'
 lines.append(s+';')
for t in c['triggers']:lines.append(t['definition']+';')
lines.append('SET check_function_bodies=on;')
(ROOT/'tests/profile-following-v1/sql-fixture.sql').write_text('\n'.join(lines)+'\n')

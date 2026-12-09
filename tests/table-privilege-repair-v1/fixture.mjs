import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const testRoot = path.dirname(fileURLToPath(import.meta.url));
export const root = fs.existsSync(path.join(testRoot,'contract.json')) ? testRoot :
 path.resolve(testRoot,'../../supabase/releases/table-privilege-repair-v1');
export const read = name => fs.readFileSync(path.join(root,name),'utf8');
export const readTest = name => fs.readFileSync(path.join(testRoot,name),'utf8');
export const contract = JSON.parse(read('contract.json'));
const fixture = JSON.parse(readTest('test-fixture.json'));
const quote = value => '"'+value.replaceAll('"','""')+'"';
const literal = value => "'"+value.replaceAll("'","''")+"'";
const ident = value => value === 'PUBLIC' ? 'PUBLIC' : quote(value);
export const removed = g => ['anon','authenticated'].includes(g.grantee) && ['TRUNCATE','TRIGGER','REFERENCES','MAINTAIN'].includes(g.privilege);

export async function setupFixture(db) {
 // Minimal synthetic schema uses real PostgreSQL grants, RLS policy expression
 // parsing and catalog functions. No production rows, credentials or requests.
 const roles = new Set(['anon','authenticated','service_role','supabase_admin']);
 for(const row of [...contract.schemas,...contract.relations,...contract.defaults]) {
  for(const a of row.acl || row.before_acl)for(const r of [a.grantee,a.grantor])roles.add(r);
 }
 for(const r of roles)if(!['PUBLIC','postgres','pg_database_owner'].includes(r))
  await db.exec(`CREATE ROLE ${quote(r)} NOLOGIN INHERIT ${r==='service_role'?'BYPASSRLS':'NOBYPASSRLS'}`);
 await db.exec(`CREATE SCHEMA extensions; CREATE SCHEMA auth; CREATE SCHEMA provider_controls_private;
 CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('fixture.actor',true),'')::uuid$$;
 CREATE FUNCTION public.current_user_has_identity_access(uuid) RETURNS boolean LANGUAGE sql STABLE AS $$SELECT true$$;
 CREATE FUNCTION provider_controls_private.current_block_actor_v1() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT auth.uid()$$;
 GRANT USAGE ON SCHEMA auth,provider_controls_private TO authenticated;
 SET search_path=pg_catalog,public,extensions,pg_temp;`);
 for(const row of fixture) {
  await db.exec(`CREATE TABLE public.${quote(row.name)} (${row.columns.map(c=>quote(c.name)+' '+c.type).join(',')});
    ALTER TABLE public.${quote(row.name)} ENABLE ROW LEVEL SECURITY;`);
 }
 for(const row of contract.relations)for(const a of row.before_acl)
  await db.exec(`GRANT ${a.privilege} ON TABLE ${row.name} TO ${ident(a.grantee)}${a.grantable?' WITH GRANT OPTION':''}`);
 await db.exec(`GRANT UPDATE(price_amount,price_kind,currency) ON public.listings TO selqiro_listing_price_writer_v1;
 GRANT INSERT(blocker_id,blocked_id) ON public.user_blocks TO authenticated;`);
 const commands = {r:'SELECT',a:'INSERT',w:'UPDATE',d:'DELETE','*':'ALL'};
 for(const row of fixture)for(const p of row.policies) {
  await db.exec(`CREATE POLICY ${quote(p.name)} ON public.${quote(row.name)} AS ${p.permissive?'PERMISSIVE':'RESTRICTIVE'}
   FOR ${commands[p.command]} TO ${p.roles.map(ident).join(',')}
   ${p.using===null?'':'USING ('+p.using+')'} ${p.check===null?'':'WITH CHECK ('+p.check+')'}`);
 }
 // The fixture uses superuser setup solely to reproduce a hosted provider's
 // existing default record. The release never alters that reserved role.
 for(const row of contract.defaults)for(const a of row.before_acl)
  await db.exec(`ALTER DEFAULT PRIVILEGES FOR ROLE ${quote(row.owner)} IN SCHEMA public
    GRANT ${a.privilege} ON TABLES TO ${ident(a.grantee)}${a.grantable?' WITH GRANT OPTION':''}`);
 for(const row of contract.schemas)for(const a of row.acl) {
  await db.exec(`SET ROLE ${quote(a.grantor)};
    GRANT ${a.privilege} ON SCHEMA ${quote(row.name)} TO ${ident(a.grantee)}${a.grantable?' WITH GRANT OPTION':''};
    RESET ROLE;`);
 }
 await db.exec(`INSERT INTO public.listings(id,title,status,identity_id,user_id,price_amount,price_kind,currency)
   VALUES (1,'Synthetic listing','active','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001',10,'fixed','EUR');
 INSERT INTO public.listing_images(id,listing_id,user_id)
   VALUES ('00000000-0000-4000-8000-000000000011',1,'00000000-0000-4000-8000-000000000001');
 INSERT INTO public.user_blocks(id,blocker_id,blocked_id)
   VALUES (1,'00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002');`);
}

export async function rowsSnapshot(db) {
 const rows = [];
 for(const name of ['public.listings','public.listing_images','public.user_blocks'])
  rows.push({name,...(await db.query(`SELECT count(*)::text count,
   encode(sha256(convert_to(coalesce(jsonb_agg(to_jsonb(r) ORDER BY to_jsonb(r)::text)::text,''),'UTF8')),'hex') hash FROM ${name} r`)).rows[0]});
 return rows;
}

export async function directGrants(db) {
 const q = `SELECT c.relname,CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END grantee,
  pg_get_userbyid(a.grantor) grantor,a.privilege_type privilege,a.is_grantable grantable
  FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  CROSS JOIN LATERAL aclexplode(coalesce(c.relacl,acldefault('r',c.relowner))) a
  WHERE n.nspname='public' AND c.relname IN ('listings','listing_images','user_blocks')
  ORDER BY c.relname,grantee,grantor,privilege`;
 return (await db.query(q)).rows;
}

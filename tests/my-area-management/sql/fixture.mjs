// Exact accepted declarations, synthetic users/provider metadata, native PG.
// This imports fixture builders only; no previous test suite executes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
export const inputs = new Map();
export const sha = value => createHash('sha256').update(value).digest('hex');
export function read(name) {
  const value = fs.readFileSync(path.join(root, name)); inputs.set(name, sha(value)); return value.toString('utf8');
}
export async function buildFixture() {
  const base = await import('../../../supabase/repairs/20261121_job_image_read/tests/fixture.mjs');
  const {db, actors, setIdentity} = base;
  for (const input of base.provenance) {
    assert.equal(sha(fs.readFileSync(path.join(root, input.path))), input.sha256, input.path);
    inputs.set(input.path, input.sha256);
  }
  await db.exec(base.changes());
  // Restore the retained Supabase role reader under fixture bootstrap authority,
  // then return to the non-superuser installer. This is setup, never release SQL.
  const authSource = read('tests/profile-following-v1/sql-fixture.sql');
  await db.exec("SET SESSION AUTHORIZATION supabase_admin; DO $fixture$ BEGIN IF NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='dashboard_user') THEN CREATE ROLE dashboard_user NOSUPERUSER NOBYPASSRLS NOLOGIN INHERIT; END IF; END $fixture$; SET SESSION AUTHORIZATION postgres;");
  for (const name of ['role', 'uid']) {
    const authStart = authSource.indexOf('CREATE OR REPLACE FUNCTION auth.' + name + '()');
    const authEnd = authSource.indexOf('$function$;', authStart) + '$function$;'.length;
    assert(authStart >= 0 && authEnd > authStart);
    await db.exec('SET SESSION AUTHORIZATION supabase_admin;\n' + authSource.slice(authStart, authEnd)
      + '\nALTER FUNCTION auth.' + name + '() OWNER TO supabase_auth_admin; REVOKE ALL ON FUNCTION auth.'
      + name + '() FROM PUBLIC,postgres; GRANT EXECUTE ON FUNCTION auth.' + name
      + '() TO PUBLIC,supabase_auth_admin,dashboard_user; SET SESSION AUTHORIZATION postgres;');
  }
  // Native fixture Auth has synthetic rows and the same columns used by the
  // retained account/owner locks. No Auth response or availability is stubbed.
  await db.exec('ALTER TABLE auth.users ADD COLUMN IF NOT EXISTS created_at timestamptz, ADD COLUMN IF NOT EXISTS deleted_at timestamptz, ADD COLUMN IF NOT EXISTS banned_until timestamptz;');
  await db.exec(read('supabase/releases/account-state-foundation-v1/foundation.sql')
    .replace('-- @FUNCTIONS@', read('supabase/releases/account-state-foundation-v1/functions.sql')));
  await db.exec(read('supabase/releases/account-public-profile-fence-v1/account-availability.sql'));
  await db.exec(read('supabase/releases/account-job-write-fence-v1/account-availability.sql'));
  await db.exec(read('supabase/releases/account-job-write-fence-v1/mutate.sql'));
  // The November fixture precedes the accepted December logical-cleanup proof.
  // Install its exact declarations and authority so the removal receipt counts
  // consult the current proof reader, including the terminal-upload alternative.
  for (const name of ['01_terminal_proof.sql', '02_terminal_worker.sql', '03_authority.sql'])
    await db.exec(read('supabase/repairs/20261204_terminal_upload_cleanup/' + name));
  await db.exec(read('supabase/repairs/20261122_job_owner_read_lock/01_owner_read.sql'));
  await db.exec(read('supabase/repairs/20261207_job_policy_read_lock/01_policy_read.sql'));
  await db.exec(read('supabase/releases/account-service-read-fence-v1/visible-to-viewer.sql'));
  await db.exec(read('supabase/releases/account-job-read-fence-v1/visible-to-viewer.sql'));
  const profile = read('supabase/releases/profile-location-v1/changes.sql');
  const boundary = 'CREATE FUNCTION public.get_my_profile_editor_v2(';
  assert.equal(profile.split(boundary).length, 2);
  await db.exec(profile.split(boundary)[0]);
  for (const name of ['01_common.sql', '03_service.sql', '04_job.sql'])
    await db.exec(read('supabase/releases/offer-location-v1/' + name));
  await db.exec(read('supabase/releases/discovery-location-v1/02_horse_location.sql'));
  if (!(await db.query("SELECT to_regclass('public.marketplace_item_projection_v1') value")).rows[0].value) {
    const {retainedFunction} = await import('../../../supabase/repairs/20261108_service_publication/tests/fixture.mjs');
    const original = read('supabase/migrations/20260722173530_baseline_20260722.sql');
    await db.exec(retainedFunction(original, 'public.get_store_category_scope_ids'));
    for (const statement of original.matchAll(/^(?:ALTER FUNCTION|REVOKE ALL ON FUNCTION|GRANT ALL ON FUNCTION) "public"\."get_store_category_scope_ids"[^;]+;/gm)) await db.exec(statement[0]);
    await db.exec(read('supabase/migrations/20260911203000_add_marketplace_item_projection_foundation.sql'));
    await db.exec(read('supabase/migrations/20260911220000_add_owner_marketplace_item_read_rpc.sql'));
  }
  const {legacyFoundation} = await import('./legacy-foundation.mjs'); await legacyFoundation(db);
  await db.exec("SET search_path=pg_catalog,pg_temp; SET timezone='UTC';");
  // A fresh role-bound call gets its own transaction so expected refusals never
  // poison subsequent cases and SET LOCAL cannot leak into another actor.
  async function callAs(user, name, args = [], role = 'authenticated', connection = db) {
    assert(['authenticated', 'anon', 'service_role'].includes(role));
    assert(/^[a-z_][a-z_0-9]*(\.[a-z_][a-z_0-9]*)?$/.test(name));
    await connection.query('BEGIN');
    try {
      await connection.query('SET LOCAL ROLE ' + role);
      await connection.query("SELECT set_config('request.jwt.claim.sub',$1,true),set_config('request.jwt.claim.role',$2,true)", [user ?? '', role]);
      const result = await connection.query('SELECT ' + (name.includes('.') ? name : 'public.' + name)
        + '(' + args.map((_, n) => '$' + (n + 1)).join(',') + ') value', args);
      await connection.query('COMMIT'); return result.rows[0].value;
    } catch (error) {await connection.query('ROLLBACK'); throw error;}
  }
  return {db, base, actors, setIdentity, callAs};
}

export const modules = ['01-state.sql', '02-service.sql', '03-horse.sql', '04-job.sql', '05-rpc.sql', '06-legacy.sql'];
export function releaseChanges() {return modules.map(name => read('supabase/releases/owner-content-removal-v1/' + name)).join('\n');}
export function changedNames(changes) {
  return [...new Set([...changes.matchAll(/CREATE(?: OR REPLACE)? FUNCTION\s+([a-z_][a-z_0-9]*\.[a-z_][a-z_0-9]*)\s*\(/gi)].map(match => match[1]))];
}
export async function functionCatalog(db, names) {
  return (await db.query(`SELECT p.oid::regprocedure::text AS signature,
    n.nspname||'.'||p.proname AS name, pg_get_functiondef(p.oid) AS definition,
    encode(sha256(convert_to(p.prosrc,'UTF8')),'hex') AS body_sha256,
    pg_get_userbyid(p.proowner) AS owner,l.lanname AS language,p.prosecdef AS definer,
    p.provolatile AS volatility,p.proisstrict AS strict,p.proleakproof AS leakproof,p.proparallel AS parallel,
    p.proconfig AS config,pg_get_function_result(p.oid) AS result,p.proargnames AS arguments,
    pg_get_expr(p.proargdefaults,0) AS defaults,
    (SELECT coalesce(jsonb_agg(jsonb_build_object('grantor',pg_get_userbyid(a.grantor),
      'grantee',CASE WHEN a.grantee=0 THEN 'PUBLIC' ELSE pg_get_userbyid(a.grantee) END,
      'privilege',a.privilege_type,'grantable',a.is_grantable)
      ORDER BY a.grantee,a.privilege_type),'[]'::jsonb)
      FROM aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a) AS acl
    FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace JOIN pg_language l ON l.oid=p.prolang
    WHERE n.nspname||'.'||p.proname=ANY($1::text[]) ORDER BY (p.oid::regprocedure::text) COLLATE "C"`, [names])).rows;
}

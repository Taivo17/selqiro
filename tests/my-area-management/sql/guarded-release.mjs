import assert from 'node:assert/strict';
import crypto from 'node:crypto';

export async function installGuarded(ctx) {
  const {db, read, test} = ctx, nonce = crypto.randomUUID();
  const source = name => read('supabase/releases/owner-content-removal-v1/' + name).replaceAll('__RUN_NONCE__', nonce);
  const preflight = source('preflight.sql'), apply = source('apply.sql'), verify = source('verify.sql');
  const receipt = results => {
    const values = results.flatMap(result => result.rows ?? []).map(row => row.result).filter(Boolean);
    assert.equal(values.length, 1, 'one exact release receipt required');
    assert.equal(values[0].run_nonce, nonce); return values[0];
  };
  async function refused(code, message) {
    try {await assert.rejects(() => db.exec(apply), error => error.code === code && error.message === message);}
    finally {await db.query('ROLLBACK');}
  }
  async function empty() {
    assert.equal((await db.query("SELECT to_regnamespace('owner_content_removal_private') value")).rows[0].value, null);
  }
  await test('generated read-only preflight recognizes the accepted baseline without creating removal objects', async () => {
    const value = receipt(await db.exec(preflight));
    assert.equal(value.state, 'before'); assert.equal(value.read_only,true); assert.equal(value.removal_verified,false); await empty();
  });
  await test('generated installer refuses a non-installer role before any release write', async () => {
    await db.query('SET ROLE authenticated');
    try {await refused('42501','OWNER_REMOVAL_INSTALLER_AUTHORITY_REQUIRED');} finally {await db.query('RESET ROLE');}
    await empty();
  });
  await test('generated installer rejects exact retained-function drift and rolls back before creating removal objects', async () => {
    const original = (await db.query("SELECT pg_get_functiondef('public.get_my_jobs_v1(uuid,uuid,integer,jsonb)'::regprocedure) value")).rows[0].value;
    await db.exec("ALTER FUNCTION public.get_my_jobs_v1(uuid,uuid,integer,jsonb) SET lock_timeout='9s'");
    try {await refused('55000','OWNER_REMOVAL_CATALOG_CHANGED'); await empty();}
    finally {await db.exec(original);}
  });
  await test('generated installer rejects a changed required canonical column before release writes', async () => {
    await db.exec('ALTER TABLE public.services ALTER COLUMN edit_revision DROP NOT NULL');
    try {await refused('55000','OWNER_REMOVAL_CATALOG_CHANGED'); await empty();}
    finally {await db.exec('ALTER TABLE public.services ALTER COLUMN edit_revision SET NOT NULL');}
  });
  await test('generated installer refuses an occupied new namespace instead of adopting unknown objects', async () => {
    await db.exec('CREATE SCHEMA owner_content_removal_private');
    try {await refused('55000','OWNER_REMOVAL_CATALOG_CHANGED');}
    finally {await db.exec('DROP SCHEMA owner_content_removal_private');}
  });
  await test('generated installer rejects an inbound listing reference whose delete action changed', async () => {
    const name = 'reports_listing_id_fkey';
    const original = (await db.query("SELECT pg_get_constraintdef(oid) value FROM pg_constraint WHERE conrelid='public.reports'::regclass AND conname=$1",[name])).rows[0].value;
    assert(original.includes('ON DELETE SET NULL'));
    await db.exec('ALTER TABLE public.reports DROP CONSTRAINT ' + name + '; ALTER TABLE public.reports ADD CONSTRAINT ' + name + ' FOREIGN KEY(listing_id) REFERENCES public.listings(id) ON DELETE CASCADE;');
    try {await refused('55000','OWNER_REMOVAL_CATALOG_CHANGED'); await empty();}
    finally {await db.exec('ALTER TABLE public.reports DROP CONSTRAINT ' + name + '; ALTER TABLE public.reports ADD CONSTRAINT ' + name + ' ' + original);}
  });
  await test('generated installer commits the reviewed modules and separate read-only verification matches the exact installed catalog', async () => {
    const applied = receipt(await db.exec(apply)), verified = receipt(await db.exec(verify));
    assert.equal(applied.stage,'apply'); assert.equal(applied.state,'after'); assert.equal(applied.removal_verified,true);
    assert.equal(verified.stage,'verify'); assert.equal(verified.state,'after'); assert.equal(verified.read_only,true);
    assert.equal(verified.authority_verified,true); assert.equal(applied.installed_sha256,verified.installed_sha256);
  });
  await test('a second write attempt is refused while the installed state remains recoverable through read-only verification', async () => {
    await refused('55000','OWNER_REMOVAL_CATALOG_CHANGED');
    assert.equal(receipt(await db.exec(verify)).state,'after');
  });
}

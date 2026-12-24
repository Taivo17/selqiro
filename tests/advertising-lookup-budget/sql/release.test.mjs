// Exercise the actual nonce-bound installer SQL in fresh disposable PostgreSQL.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createNativeDatabase, setup, source, digest, read, pgHash, readyDraft, submitV2, claimLink}
  from '../../advertising-review-hardening/sql/fixture.mjs';

const path = 'supabase/releases/advertising-lookup-budget-v1/';
const text = name => source(path + name);
const contract = JSON.parse(text('expected-contract.json'));
const budget = 'advertising_link_safety_private.lookup_budget';
const state = 'advertising_link_safety_private.provider_state';
const sql = (stage, nonce) => text(stage + '.sql').replace('__RUN_NONCE__', nonce);
const nonce = () => randomBytes(16).toString('hex');
const one = async (client, command) => (await client.query(command)).rows[0];
const observed = async db => (await one(db, read('catalog-query.sql'))).result;
const digestNow = async db => pgHash(db, await observed(db));
function native(name, run) {
  test(name, {timeout: 30000}, async () => {
    const db = await createNativeDatabase();
    try {await setup(db); await run(db);} finally {await db.close();}
  });
}
async function receipt(client, stage, expected) {
  const request = nonce();
  const statements = await client.query(sql(stage, request));
  assert.equal(statements.at(-1).command, 'ROLLBACK');
  const results = statements.flatMap(statement => statement.rows);
  assert.equal(results.length, 1);
  assert.deepEqual(Object.keys(results[0]), ['result']);
  const {result} = results[0];
  assert.deepEqual(Object.keys(result).sort(), [...contract.receipt_keys].sort());
  assert.deepEqual(result, {
    format: 'selqiro-profile-news-release-v1', run_nonce: request, stage, state: expected,
    recognized: expected !== 'unknown', news_verified: expected === 'after',
    authority_verified: expected === 'after', read_only: stage !== 'apply',
    baseline_sha256: contract.baseline_sha256,
    installed_sha256: expected === 'before' ? null :
      expected === 'after' ? contract.installed_sha256 : result.installed_sha256,
  });
  if (expected === 'unknown') {
    assert.match(result.installed_sha256, /^[0-9a-f]{64}$/);
    assert.ok(![contract.baseline_sha256, contract.installed_sha256].includes(result.installed_sha256));
  }
}
async function stopped(client, command, message) {
  await assert.rejects(client.query(command), {code: '55000', message});
  await client.query('ROLLBACK');
}

test('retained input and SQL hashes, CLI identity, one nonce, read-only probes and a single write', () => {
  assert.equal(contract.format, 'selqiro-profile-news-release-contract-v1');
  assert.equal(contract.source_base_commit, '33703174114fd1538df1f6568942acddc037e697');
  assert.equal(contract.baseline_sha256, JSON.parse(read('expected-contract.json')).installed_sha256);
  assert.equal(contract.installed_sha256, '73ab925de5054add0fa1eaaef926bf7cb66153845d3d7b09069d350c9200e1bf');
  assert.equal(text('cli-pin.json'), read('cli-pin.json'));
  for (const [file, pin] of Object.entries(contract.retained_source_sha256)) assert.equal(digest(source(file)), pin, file);
  for (const [file, pin] of Object.entries(contract.source_sha256)) assert.equal(digest(text(file)), pin, file);
  assert.deepEqual(Object.keys(contract.sql_sha256).sort(), ['apply.sql', 'preflight.sql', 'verify.sql']);
  for (const [file, pin] of Object.entries(contract.sql_sha256)) {
    const body = text(file);
    assert.equal(digest(body), pin, file);
    assert.equal(body.split('__RUN_NONCE__').length, 2);
    assert.equal(body.split(text('changes.sql')).length, file === 'apply.sql' ? 2 : 1);
    assert.ok(body.includes(read('execution-prerequisite.sql')));
    assert.equal(body.match(/^COMMIT;$/gm)?.length ?? 0, file === 'apply.sql' ? 1 : 0);
    if (file !== 'apply.sql') assert.match(body, /^BEGIN ISOLATION LEVEL READ COMMITTED READ ONLY;/);
    assert.ok(body.endsWith('ROLLBACK;\n'));
  }
});

native('migration plus independent readback retain historic jobs and reject reapplication', async db => {
  const r = (await submitV2(db, await readyDraft(db))).review;
  const j = (await claimLink(db, r)).job;
  const [probe, writer, reader] = await Promise.all([db.connect(), db.connect(), db.connect()]);
  assert.notEqual(writer.processID, reader.processID);
  assert.deepEqual(await observed(db), JSON.parse(read('after-catalog.json')));
  assert.equal(await digestNow(db), contract.baseline_sha256);
  await receipt(probe, 'preflight', 'before');
  await receipt(writer, 'apply', 'after');
  await receipt(reader, 'verify', 'after');
  await receipt(probe, 'preflight', 'after');
  assert.equal(await digestNow(db), contract.installed_sha256);
  assert.equal((await claimLink(db, r)).job.id, j.id);
  assert.equal((await one(db, 'SELECT reservations FROM ' + budget)).reservations, 1);
  await stopped(writer, sql('apply', nonce()), 'LOOKUP_BUDGET_BASELINE_CHANGED');
  await db.query('DELETE FROM advertising_review_private.reviews WHERE id=$1', [r.id]);
  assert.equal((await one(db, 'SELECT reservations FROM ' + budget)).reservations, 1);
  await receipt(reader, 'verify', 'after');
});

native('mutable accounting must be present, monotone and consistent on each independent read', async db => {
  const reader = await db.connect();
  await receipt(db, 'apply', 'after');
  const r = (await submitV2(db, await readyDraft(db))).review;
  assert.equal((await claimLink(db, r)).outcome, 'claimed');
  await db.exec('UPDATE ' + budget + ' SET reservations=0');
  await stopped(reader, sql('verify', nonce()), 'LOOKUP_BUDGET_STATE_INVALID');
  await db.exec('UPDATE ' + budget + ' SET reservations=1,utc_day=utc_day-1');
  await stopped(reader, sql('preflight', nonce()), 'LOOKUP_BUDGET_STATE_INVALID');
  await db.exec('UPDATE ' + budget + ' SET utc_day=utc_day+2');
  await stopped(reader, sql('verify', nonce()), 'LOOKUP_BUDGET_STATE_INVALID');
  await db.exec('DELETE FROM ' + budget);
  for (const stage of ['preflight', 'verify']) {
    await stopped(reader, sql(stage, nonce()), 'LOOKUP_BUDGET_STATE_INVALID');
  }
  assert.equal(await digestNow(db), contract.installed_sha256);
});

native('initial overcount or unexpected new grants roll back all changes before ACK', async db => {
  const writer = await db.connect(), reader = await db.connect();
  const inject = extra => sql('apply', nonce()).replace(text('changes.sql'), text('changes.sql') + extra + ';\n');
  await stopped(writer, inject('UPDATE ' + budget + ' SET reservations=1'), 'LOOKUP_BUDGET_STATE_INVALID');
  await receipt(reader, 'preflight', 'before');
  await stopped(writer, inject('GRANT SELECT ON ' + budget + ' TO authenticated'), 'LOOKUP_BUDGET_VERIFICATION_FAILED');
  await receipt(reader, 'preflight', 'before');
  assert.equal((await one(db, "SELECT to_regclass('" + budget + "') AS found")).found, null);
  assert.equal(await digestNow(db), contract.baseline_sha256);
});

native('unknown schema before or after and absent shared provider state fail closed', async db => {
  const reader = await db.connect(), writer = await db.connect();
  await db.exec('DELETE FROM ' + state);
  await stopped(reader, sql('preflight', nonce()), 'LOOKUP_BUDGET_PROVIDER_STATE_MISSING');
  await stopped(writer, sql('apply', nonce()), 'LOOKUP_BUDGET_PROVIDER_STATE_MISSING');
  await db.exec('INSERT INTO ' + state + '(singleton) VALUES(true)');
  await db.exec('CREATE TABLE advertising_link_safety_private.unexpected (id int)');
  await receipt(reader, 'preflight', 'unknown');
  await stopped(writer, sql('apply', nonce()), 'LOOKUP_BUDGET_BASELINE_CHANGED');
  await db.exec('DROP TABLE advertising_link_safety_private.unexpected');
  await receipt(writer, 'apply', 'after');
  await db.exec('ALTER TABLE advertising_link_safety_private.jobs DISABLE TRIGGER advertising_lookup_budget');
  await receipt(reader, 'verify', 'unknown');
  await receipt(reader, 'preflight', 'unknown');
});

// Disposable PostgreSQL, synthetic drafts and the real claim/read/finish RPCs.
// The application and Google are never contacted by this test module.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID as uuid} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {
  createNativeDatabase, setup, source, fields, readyDraft, submitV2, claimLink,
  finishLink, readLink, noMatch, ids,
} from '../../advertising-review-hardening/sql/fixture.mjs';

const changes = source('supabase/releases/advertising-lookup-budget-v1/changes.sql');
const budget = 'advertising_link_safety_private.lookup_budget';
const jobs = 'advertising_link_safety_private.jobs';
const today = "(clock_timestamp() AT TIME ZONE 'UTC')::date";
const start = "((" + today + " - DATE '1970-01-01')::bigint * 86400000)";
const one = async (db, sql, args = []) => (await db.query(sql, args)).rows[0];
const count = async db => (await one(db, 'SELECT reservations FROM ' + budget)).reservations;
const stored = async db => (await one(db, 'SELECT count(*)::int AS n FROM ' + jobs)).n;
const apply = db => db.exec('BEGIN ISOLATION LEVEL READ COMMITTED;\n' + changes + '\nCOMMIT;');
const before = async name => {
  const db = await createNativeDatabase();
  try {
    await setup(db);
    if (name === 'installed') await apply(db);
    return db;
  } catch (error) {await db.close(); throw error;}
};
function check(name, run, stage = 'installed') {
  test(name, {timeout: 30000}, async () => {
    const db = await before(stage);
    try {await run(db);} finally {await db.close();}
  });
}
async function ad(db, actor = {}) {
  const d = await readyDraft(db, {...actor, creative: fields({destinationUrl: 'https://example.com/' + uuid()})});
  return (await submitV2(db, d)).review;
}
async function extraOwner(db) {
  const user = uuid(), identity = uuid();
  await db.query('INSERT INTO auth.users(id,created_at) VALUES($1,clock_timestamp())', [user]);
  await db.query("INSERT INTO account_lifecycle_private.account_states VALUES($1,'active',1)", [user]);
  await db.query('INSERT INTO public.profiles VALUES($1,$2)', [user, identity]);
  await db.query("INSERT INTO public.identities VALUES($1,'private',$2,NULL,'Test','active')", [identity, user]);
  return {user, identity};
}
const extra = async db => {
  const actor = await extraOwner(db);
  return {actor, review: await ad(db, actor)};
};
const reserve = (db, offer, client = db) => claimLink(db, offer.review, {...offer.actor, client});
async function manualClaim(client, review) {
  await client.query('BEGIN');
  await client.query('SET LOCAL ROLE service_role');
  await client.query("SELECT set_config('request.jwt.claim.role','service_role',true)");
  const row = await one(client, "SELECT public.claim_advertising_link_safety_v1($1,$2,'owner',$3,$4,$5,'web-risk-lookup-v1') AS reply",
    [ids.user, ids.identity, review.id, review.version, uuid()]);
  await client.query('RESET ROLE');
  return row.reply;
}
async function waitForLock(db, holder, waiter) {
  let blocked = false;
  for (let i=0; i<100 && !blocked; i++) {
    const row = await one(db, 'SELECT $1::integer=ANY(pg_blocking_pids($2::integer)) AS blocked',
      [holder.processID, waiter.processID]);
    blocked = row.blocked;
    if (!blocked) await delay(10);
  }
  assert.equal(blocked, true);
}
const unavailable = {code: '55000', message: 'AD_LINK_SAFETY_UNAVAILABLE'};

check('upgrade counts only today’s actual reservations, including unfinished and failed work', async db => {
  await db.exec("SET TIME ZONE 'Pacific/Kiritimati'");
  const r = await ad(db), broken = await extra(db), pending = await extra(db), prior = await extra(db);
  const old = await reserve(db, prior);
  await db.query('UPDATE ' + jobs + ' SET created_at=' + start + '-1 WHERE id=$1', [old.job.id]);
  const j = (await claimLink(db, r)).job;
  await finishLink(db, r, j, {result: noMatch()});
  assert.equal((await claimLink(db, r)).job.source, 'cache');
  const failed = (await reserve(db, broken)).job;
  await finishLink(db, broken.review, failed, {...broken.actor, error: 'invalid_url', result: null});
  const running = (await reserve(db, pending)).job;
  assert.equal(await stored(db), 5);
  await apply(db);
  assert.equal(await count(db), 3);
  assert.equal((await one(db, 'SELECT utc_day=' + today + ' AS ok FROM ' + budget)).ok, true);
  assert.equal((await reserve(db, pending)).job.id, running.id);
  assert.equal((await claimLink(db, r)).job.source, 'cache');
  assert.equal(await count(db), 3);
  await assert.rejects(apply(db), {code: '42P07'});
  await db.exec('ROLLBACK');
  assert.equal(await count(db), 3);
}, 'baseline');

check('migration waits for an uncommitted reservation and includes its commit exactly once', async db => {
  const r = await ad(db), writer = await db.connect(), installer = await db.connect();
  const inserted = await manualClaim(writer, r);
  assert.equal(inserted.outcome, 'claimed');
  const waiting = installer.query('BEGIN;\n' + changes + '\nCOMMIT;');
  try {
    await waitForLock(db, writer, installer);
  } finally {await writer.query('COMMIT'); await waiting;}
  assert.equal(await count(db), 1);
  assert.equal((await claimLink(db, r)).job.id, inserted.job.id);
  assert.equal(await count(db), 1);
}, 'baseline');

check('one new job per request ID, read, replay, cache and provider failure accounting', async db => {
  const r = await ad(db), requestId = uuid(), failed = await extra(db);
  const responses = await Promise.all(Array.from({length: 8}, async () =>
    claimLink(db, r, {requestId, client: await db.connect()})));
  assert.equal(responses.filter(x => x.outcome === 'claimed').length, 1);
  assert.equal(responses.filter(x => x.outcome === 'existing').length, 7);
  assert.equal(await count(db), 1);
  const j = responses[0].job;
  await finishLink(db, r, j, {result: noMatch()});
  assert.equal((await readLink(db, r)).check.id, j.id);
  assert.equal((await claimLink(db, r, {requestId})).job.id, j.id);
  assert.equal((await claimLink(db, r, {mode: 'admin'})).job.source, 'cache');
  assert.equal(await count(db), 1);
  const bad = await reserve(db, failed);
  await finishLink(db, failed.review, bad.job, {...failed.actor, error: 'provider_failed', result: null});
  assert.equal(await count(db), 2);
  assert.equal((await reserve(db, await extra(db))).outcome, 'limited');
  assert.equal(await count(db), 2);
});

check('rolling back a reservation releases its charge, a physical cascade does not', async db => {
  const r = await ad(db);
  const writer = await db.connect();
  assert.equal((await manualClaim(writer, r)).outcome, 'claimed');
  assert.equal(await count(writer), 1);
  assert.equal(await count(db), 0);
  await writer.query('ROLLBACK');
  assert.equal(await count(db), 0);
  assert.equal(await stored(db), 0);
  assert.equal((await claimLink(db, r)).outcome, 'claimed');
  await db.query('DELETE FROM advertising_review_private.reviews WHERE id=$1', [r.id]);
  assert.equal(await stored(db), 0);
  assert.equal(await count(db), 1);
  for (const [table, key] of [['auth.users', 'user'], ['public.identities', 'identity']]) {
    const a = await extra(db);
    assert.equal((await reserve(db, a)).outcome, 'claimed');
    const beforeDelete = await count(db);
    await db.query('DELETE FROM ' + table + ' WHERE id=$1', [a.actor[key]]);
    assert.equal(await stored(db), 0);
    assert.equal(await count(db), beforeDelete);
  }
  assert.equal(await count(db), 3);
});

check('12 concurrent contenders for the last slot, then removal of the winning review', async db => {
  const offers = [];
  for (let i=0; i<12; i++) offers.push(await extra(db));
  // Simulate 499 previously consumed reservations whose parent records are gone.
  await db.exec('UPDATE ' + budget + ' SET reservations=499');
  const clients = await Promise.all(offers.map(() => db.connect()));
  const replies = await Promise.all(offers.map((a, i) => reserve(db, a, clients[i])));
  assert.equal(replies.filter(x => x.outcome === 'claimed').length, 1);
  assert.equal(replies.filter(x => x.outcome === 'limited').length, 11);
  const winner = replies.findIndex(x => x.outcome === 'claimed');
  const {review, actor} = offers[winner];
  await finishLink(db, review, replies[winner].job, {...actor, result: noMatch()});
  assert.equal((await reserve(db, offers[winner])).job.source, 'cache');
  assert.equal(await count(db), 500);
  await db.query('DELETE FROM advertising_review_private.reviews WHERE id=$1', [review.id]);
  assert.equal(await stored(db), 0);
  assert.equal((await reserve(db, offers[(winner+1)%12])).outcome, 'limited');
  assert.equal(await count(db), 500);
});

check('per-user 20 limit remains independent of the global counter', async db => {
  const r = await ad(db), j = (await claimLink(db, r)).job;
  await finishLink(db, r, j, {error: 'interrupted'});
  await db.query(`INSERT INTO ${jobs}(id,actor_user_id,actor_identity_id,actor_mode,review_id,claim_review_version,
    draft_revision,snapshot_sha256,destination_sha256,policy_version,command_sha256,source,state,created_at,
    finished_at,error,finish_sha256)
    SELECT gen_random_uuid(),actor_user_id,actor_identity_id,actor_mode,review_id,claim_review_version,
    draft_revision,snapshot_sha256,repeat('0',64),policy_version,command_sha256,source,state,created_at,
    finished_at,error,finish_sha256 FROM ${jobs},generate_series(1,19) WHERE id=$1`, [j.id]);
  await db.query("UPDATE " + jobs + " SET destination_sha256=repeat('0',64) WHERE id=$1", [j.id]);
  assert.equal(await count(db), 20);
  assert.equal((await claimLink(db, r)).outcome, 'limited');
  assert.equal((await claimLink(db, r, {mode: 'admin'})).outcome, 'claimed');
  assert.equal(await count(db), 21);
});

check('UTC rollover is lazy, does not rewind and is insensitive to the session time zone', async db => {
  await db.exec("SET TIME ZONE 'Pacific/Pago_Pago'");
  await db.exec('UPDATE ' + budget + ' SET utc_day=' + today + '-1, reservations=500');
  const r = await ad(db);
  await readLink(db, r);
  assert.equal(await count(db), 500);
  assert.equal((await claimLink(db, r)).outcome, 'claimed');
  assert.equal(await count(db), 1);
  assert.equal((await one(db, 'SELECT utc_day=' + today + ' AS ok FROM ' + budget)).ok, true);
  const other = await extra(db);
  await db.exec('UPDATE ' + budget + ' SET utc_day=' + today + '+1');
  await assert.rejects(reserve(db, other), unavailable);
  assert.equal(await count(db), 1);
});

check('a missing counter, undercount, disabled trigger or application writes fail closed', async db => {
  const r = await ad(db);
  for (const role of ['anon', 'authenticated', 'service_role']) {
    await db.exec('BEGIN; SET LOCAL ROLE ' + role);
    await assert.rejects(db.exec('UPDATE ' + budget + ' SET reservations=0'), {code: '42501'});
    await db.exec('ROLLBACK');
  }
  await db.exec('ALTER TABLE ' + jobs + ' DISABLE TRIGGER advertising_lookup_budget');
  await assert.rejects(claimLink(db, r), unavailable);
  assert.equal(await stored(db), 0);
  await db.exec('ALTER TABLE ' + jobs + ' ENABLE TRIGGER advertising_lookup_budget');
  assert.equal((await claimLink(db, r)).outcome, 'claimed');
  const other = await extra(db);
  await db.exec('UPDATE ' + budget + ' SET reservations=0');
  await assert.rejects(reserve(db, other), unavailable);
  await db.exec('DELETE FROM ' + budget);
  await assert.rejects(reserve(db, other), unavailable);
  assert.equal(await stored(db), 1);
});

check('an old RPC waiting behind the migration write lock spends exactly one slot at commit', async db => {
  const r = await ad(db), writer = await db.connect(), installer = await db.connect();
  await installer.query('BEGIN; LOCK TABLE ' + jobs + ' IN SHARE ROW EXCLUSIVE MODE;');
  const previous = claimLink(db, r, {client: writer});
  try {
    await waitForLock(db, installer, writer);
    await installer.query(changes);
    assert.equal(await count(installer), 0);
    await installer.query('COMMIT');
  } catch (error) {
    await installer.query('ROLLBACK');
    await Promise.allSettled([previous]);
    throw error;
  }
  const reply = await previous;
  assert.equal(reply.outcome, 'claimed');
  assert.equal(await count(db), 1);
  assert.equal((await claimLink(db, r)).job.id, reply.job.id);
  assert.equal(await count(db), 1);
}, 'baseline');

check('a late prior-day lookup row cannot rewind the UTC meter', async db => {
  const r = await ad(db);
  const j = (await claimLink(db, r)).job;
  await finishLink(db, r, j, {error: 'interrupted'});
  await assert.rejects(db.exec(`INSERT INTO ${jobs}(id,actor_user_id,actor_identity_id,actor_mode,review_id,claim_review_version,
    draft_revision,snapshot_sha256,destination_sha256,policy_version,command_sha256,source,state,created_at,
    finished_at,error,finish_sha256)
    SELECT gen_random_uuid(),actor_user_id,actor_identity_id,actor_mode,review_id,claim_review_version,
    draft_revision,snapshot_sha256,repeat('0',64),policy_version,command_sha256,source,state,${start}-1,
    finished_at,error,finish_sha256 FROM ${jobs}`), unavailable);
  assert.equal(await stored(db), 1);
  assert.equal(await count(db), 1);
});

check('concurrent first claims on an empty new day do not erase each other', async db => {
  const offers = [];
  for (let i=0; i<12; i++) offers.push(await extra(db));
  await db.exec('UPDATE ' + budget + ' SET utc_day=' + today + '-1,reservations=500');
  const clients = await Promise.all(offers.map(() => db.connect()));
  const replies = await Promise.all(offers.map((offer, i) => reserve(db, offer, clients[i])));
  assert.equal(replies.filter(x => x.outcome === 'claimed').length, 12);
  assert.equal(await count(db), 12);
});

check('1,000 requests for the same running review and 1,000 reads spend one slot', async db => {
  const review = await ad(db);
  const clients = await Promise.all(Array.from({length: 8}, () => db.connect()));
  const claims = await Promise.all(clients.map(async client => {
    const outcomes = [];
    for (let i = 0; i < 125; i++) outcomes.push(await claimLink(db, review, {client}));
    return outcomes;
  }));
  const jobs = claims.flat();
  assert.equal(jobs.filter(j => j.outcome === 'claimed').length, 1);
  assert.equal(jobs.filter(j => j.outcome === 'existing').length, 999);
  assert.equal(new Set(jobs.map(j => j.job.id)).size, 1);
  await finishLink(db, review, jobs[0].job, {result: noMatch()});
  await Promise.all(clients.map(async client => {
    for (let i = 0; i < 125; i++)
      assert.equal((await readLink(db, review, {client})).check.id, jobs[0].job.id);
  }));
  assert.equal(await stored(db), 1);
  assert.equal(await count(db), 1);
});

// Disposable PostgreSQL only. Use real approvals and synthetic Lookup verdicts.
// Move fixture timestamps instead of waiting or changing the production clock.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ids, invoke} from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation, observationDatabase} from './fixture.mjs';

const schema = 'advertising_observation_private';
const events = schema + '.usage_events';
const clock = schema + '.clock_state';
const one = async (db,sql,args=[]) => (await db.query(sql,args)).rows[0];
const take = (db,args) => invoke(db,'observation_take',args);
const other = {user:ids.businessUser,identity:ids.businessIdentity};

async function prepare(db,scope) {
  // Retain the real owner/host keys, with no live reservation or reusable job.
  const first = await approvedObservation(db,'https://shop.example.com/one');
  assert.ok((await take(db,first))?.reservationId);
  await db.query('DELETE FROM advertising_review_private.reviews WHERE id=$1',[first[2]]);
  if (scope === 'owner') {
    // Change both the host and the administrator. The advertiser is unchanged.
    const next = await approvedObservation(db,'https://other.example.com/two',{prior:first[4]});
    await db.query('INSERT INTO public.admin_users VALUES($1,true)',[other.user]);
    return [other.user,other.identity,...next.slice(2)];
  }
  // Another advertiser with the same administrator. Only the host test keeps
  // the original hostname, and even there the URL and evidence are different.
  return approvedObservation(db,scope === 'host' ? 'https://shop.example.com/two' : 'https://other.example.com/two',other);
}

async function syncHistory(db) {
  await db.exec(`UPDATE ${clock} SET last_issued_at=(SELECT max(issued_at) FROM ${events}),
    event_count=(SELECT count(*) FROM ${events}) WHERE singleton`);
}

async function seed(db,scope,limit,seconds,spacing) {
  // Oldest event just inside the rolling window. Stagger the rest so a
  // synthetic daily history would also have met the short-window limits.
  const age = seconds - (seconds === 86400 ? 90 : 15);
  await db.query(`UPDATE ${events} SET issued_at=date_trunc('milliseconds',clock_timestamp())
    - $1::integer * interval '1 second'`,[age]);
  await db.query(`INSERT INTO ${events}(issued_at,owner_key,host_key,check_key)
    SELECT issued_at + n * $1::integer * interval '1 second',
      CASE WHEN $2='owner' THEN owner_key ELSE sha256(uuid_send(gen_random_uuid())) END,
      CASE WHEN $2='host' THEN host_key ELSE sha256(uuid_send(gen_random_uuid())) END,
      sha256(uuid_send(gen_random_uuid()))
    FROM ${events} CROSS JOIN generate_series(1,$3::integer - 1) n`,[spacing,scope,limit]);
  await syncHistory(db);
}

const snapshot = db => one(db,`SELECT to_jsonb(c) AS state,
  (SELECT jsonb_agg(to_jsonb(e) ORDER BY issued_at) FROM ${events} e) AS history,
  (SELECT count(*)::int FROM ${schema}.reservations) AS grants,
  (SELECT reservations FROM advertising_link_safety_private.lookup_budget) AS lookups
  FROM ${clock} c WHERE singleton`);

function windowTest(scope,limit,seconds,spacing) {
  test(`${scope} allows ${limit} per rolling ${seconds}s, denial consumes nothing and ageing one event frees a slot`,
    {timeout:30000}, async () => {
      const db = await observationDatabase();
      try {
        const args = await prepare(db,scope);
        await seed(db,scope,limit,seconds,spacing);
        const before = await snapshot(db);
        assert.equal(before.history.length,limit);
        assert.equal(before.state.event_count,limit);
        assert.equal(before.grants,0);
        assert.equal(before.lookups,2);
        assert.equal(await take(db,args),null);
        assert.equal(await take(db,args),null);
        assert.deepEqual(await snapshot(db),before);

        await db.query(`UPDATE ${events} SET issued_at=date_trunc('milliseconds',clock_timestamp())
          - $1::integer * interval '1 second' WHERE issued_at=(SELECT min(issued_at) FROM ${events})`,[seconds+5]);
        await syncHistory(db);
        assert.ok((await take(db,args))?.reservationId);
        const after = await snapshot(db);
        assert.equal(after.grants,1);
        assert.equal(after.lookups,before.lookups);
        // A short cooldown must leave the daily receipt intact. An event
        // outside 24 hours is removed on the successful grant only.
        assert.equal(after.history.length,seconds === 86400 ? limit : limit+1);
        assert.equal(after.state.event_count,after.history.length);
        assert.equal(after.state.last_issued_at,after.history.at(-1).issued_at);
        const oldest = before.history[0], newest = after.history.at(-1);
        assert.equal(oldest.owner_key === newest.owner_key,scope === 'owner');
        assert.equal(oldest.host_key === newest.host_key,scope === 'host');
        assert.notEqual(oldest.check_key,newest.check_key);
        const active = await one(db,`SELECT count(*)::int AS n FROM ${events}
          WHERE issued_at > clock_timestamp() - $1::integer * interval '1 second'`,[seconds]);
        assert.equal(active.n,limit);
      } finally {await db.close();}
    });
}

windowTest('owner',1,60,0);
windowTest('host',1,300,0);
windowTest('portal',10,60,3);
windowTest('owner',10,86400,61);
windowTest('host',20,86400,301);
windowTest('portal',200,86400,10);

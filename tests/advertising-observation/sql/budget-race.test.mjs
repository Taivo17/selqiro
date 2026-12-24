// Disposable PostgreSQL. Real draft, approval and Lookup RPCs, synthetic
// identities and verdicts. No connection to Google or to an advertising site.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID as uuid} from 'node:crypto';
import {ids, invoke} from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation, observationDatabase} from './fixture.mjs';

const schema = 'advertising_observation_private';
const take = (db, ad) => invoke(db,'observation_take',ad.args,{client:ad.client});
const read = (db, ad) => invoke(db,'observation_read',[...ad.args,ad.grant.reservationId],{client:ad.client});

async function advertiser(db, destinationUrl) {
  const user = uuid(), identity = uuid();
  await db.query('INSERT INTO auth.users(id,created_at) VALUES($1,clock_timestamp())',[user]);
  await db.query("INSERT INTO account_lifecycle_private.account_states VALUES($1,'active',1)",[user]);
  await db.query('INSERT INTO public.profiles VALUES($1,$2)',[user,identity]);
  await db.query("INSERT INTO public.identities VALUES($1,'private',$2,NULL,'Test','active')",[identity,user]);
  // The same administrator handles every job.
  const args = await approvedObservation(db,destinationUrl,{user,identity});
  return {destinationUrl, client:await db.connect(), args};
}

async function proveEligible({client,args,destinationUrl}) {
  // A denial during the race must be attributable to contention, not invalid
  // evidence or an unsupported URL variant. Roll back each isolated trial.
  await client.query('BEGIN');
  try {
    await client.query('SET LOCAL ROLE service_role');
    await client.query("SELECT set_config('request.jwt.claim.role','service_role',true)");
    const {rows} = await client.query('SELECT public.observation_take($1,$2,$3,$4,$5,$6) AS grant_result',args);
    assert.equal(rows[0].grant_result?.checkedDestinationUrl,destinationUrl);
  } finally {await client.query('ROLLBACK');}
}

async function assertUsage(db, lookups, used, removed = 0) {
  const {rows} = await db.query(`SELECT
    (SELECT reservations FROM advertising_link_safety_private.lookup_budget) AS lookups,
    (SELECT count(*)::int FROM advertising_link_safety_private.jobs) AS jobs,
    (SELECT count(*)::int FROM ${schema}.reservations) AS grants,
    (SELECT event_count FROM ${schema}.clock_state WHERE singleton) AS recorded,
    count(*)::int AS events, count(DISTINCT owner_key)::int AS owners,
    count(DISTINCT host_key)::int AS hosts FROM ${schema}.usage_events`);
  assert.deepEqual(rows,[{lookups, jobs:lookups-removed, grants:used-removed,
    recorded:used, events:used, owners:used, hosts:used}]);
}

function race(name, urls, limit) {
  test(name, {timeout:30000}, async () => {
    const db = await observationDatabase();
    try {
      const ads = [];
      for (const url of urls) ads.push(await advertiser(db,url));
      for (const ad of ads) await proveEligible(ad);
      await assertUsage(db,ads.length,0);

      await Promise.all(ads.map(async ad => {ad.grant = await take(db,ad);}));
      const winners = ads.filter(ad => ad.grant !== null);
      const losers = ads.filter(ad => ad.grant === null);
      assert.equal(winners.length,limit);
      assert.equal(losers.length,ads.length-limit);
      for (const ad of winners) assert.equal(ad.grant.checkedDestinationUrl,ad.destinationUrl);
      await assertUsage(db,ads.length,limit);

      const replay = await Promise.all(ads.map(ad => take(db,ad)));
      assert.deepEqual(replay,ads.map(() => null));
      const reads = await Promise.all(winners.map(ad => read(db,ad)));
      assert.deepEqual(reads,winners.map(ad => ad.grant));
      await assertUsage(db,ads.length,limit);

      // A real cascade removes the job and reservation. Neither budget refunds.
      const removed = winners[0];
      await db.query('DELETE FROM advertising_review_private.reviews WHERE id=$1',[removed.args[2]]);
      assert.equal(await read(db,removed),null);
      for (const ad of losers) assert.equal(await take(db,ad),null);
      await assertUsage(db,ads.length,limit,1);
    } finally {await db.close();}
  });
}

race('12 independent hosts and advertisers share ten portal slots in 60 seconds',
  Array.from({length:12},(_,i) => 'https://store' + i + '.example.com/offer'),10);

race('independent advertisers share one host slot despite path, case and default port variations',[
  'https://shop.example.com/first',
  'https://SHOP.example.com/second',
  'https://shop.example.com:443/third',
  'https://Shop.Example.COM:443/fourth?view=full',
],1);

test('private and business profiles of one advertiser share a single minute slot', {timeout:30000}, async ()=>{
  const db = await observationDatabase();
  try {
    const user = ids.businessUser, identity = uuid();
    const make = async (profile,destinationUrl) => ({
      args:await approvedObservation(db,destinationUrl,{user,identity:profile}),
      client:await db.connect(),destinationUrl,
    });
    const business = await make(ids.businessIdentity,'https://company.example.com/first');
    await db.query("INSERT INTO public.identities VALUES($1,'private',$2,NULL,'Test','active')",[identity,user]);
    await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[identity,user]);
    const personal = await make(identity,'https://personal.example.com/second');
    await proveEligible(business);
    await proveEligible(personal);
    const answers = await Promise.all([take(db,business),take(db,personal)]);
    assert.equal(answers.filter(Boolean).length,1);
    await assertUsage(db,2,1);
  } finally {await db.close();}
});

// Disposable PostgreSQL only. Real workflow RPCs, synthetic identities and
// evidence. The test bridge is installed separately from the private candidate.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID as uuid} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {
  createNativeDatabase, setup, source, fields, readyDraft, save, submitV2, decideV2,
  claimLink, finishLink, readLink, noMatch, match, ids, admin, invoke,
} from '../../advertising-review-hardening/sql/fixture.mjs';
import {installTestBridge} from './fixture.mjs';

const schema = 'advertising_observation_private';
const reservations = schema + '.reservations';
const jobs = 'advertising_link_safety_private.jobs';
const budget = 'advertising_link_safety_private.lookup_budget';
const url = 'https://shop.example.com/offer?id=5';
const one = async (client, sql, args = []) => (await client.query(sql,args)).rows[0];
const count = async db => (await one(db,'SELECT count(*)::int AS n FROM ' + reservations)).n;
const activity = db => one(db, 'SELECT reservations AS charges, (SELECT count(*)::int FROM ' + jobs + ') AS jobs FROM ' + budget);
const take = (db, args, client = db) => invoke(db,'observation_take',args,{client});
const read = (db, args, reservationId, client = db) => invoke(db,'observation_read',[...args,reservationId],{client});

function native(name, run, bridge = true) {
  test(name, {timeout:30000}, async () => {
    const db = await createNativeDatabase();
    try {
      await setup(db);
      for (const file of ['advertising-lookup-budget-v1/changes.sql','advertising-observation-v1/candidate.sql'])
        await db.exec('BEGIN ISOLATION LEVEL READ COMMITTED;\n' + source('supabase/releases/' + file) + '\nCOMMIT;');
      if (bridge) await installTestBridge(db);
      await run(db);
    } finally {await db.close();}
  });
}
async function ad(db, {approve = true, complete = true, mode = 'admin', result} = {}) {
  const draft = await readyDraft(db, {creative:fields({destinationUrl:url})});
  const pending = (await submitV2(db,draft)).review;
  const review = approve ? (await decideV2(db,pending)).review : pending;
  const claimed = await claimLink(db,review,{mode});
  assert.equal(claimed.outcome,'claimed');
  const job = claimed.job;
  if (complete) await finishLink(db,review,job,{mode,result:result ?? noMatch()});
  const args = [admin.user,admin.identity,review.id,review.version,draft.revision,job.id];
  return {draft,pending,review,job,args};
}

native('no runtime role can access the private table or functions, including with a service JWT', async db => {
  const definitions = await db.query(`SELECT p.proname AS name, p.pronargs AS arity
    FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
    WHERE n.nspname=$1 AND p.proname IN ('take','read') ORDER BY p.proname`,[schema]);
  assert.deepEqual(definitions.rows,[{name:'read',arity:8},{name:'take',arity:7}]);
  assert.equal((await one(db,'SELECT relrowsecurity FROM pg_class WHERE oid=$1::regclass',[reservations])).relrowsecurity,true);
  for (const role of ['anon','authenticated','service_role']) {
    const grants = await one(db,`SELECT has_schema_privilege($1::name,$2::text,'USAGE,CREATE') AS access,
      has_table_privilege($1::name,$3::text,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AS table_access,
      EXISTS(SELECT FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
        WHERE n.nspname=$2 AND has_function_privilege($1::name,p.oid,'EXECUTE')) AS can_call`,[role,schema,reservations]);
    assert.deepEqual(grants,{access:false,table_access:false,can_call:false});
    for (const command of ['SELECT * FROM ' + reservations, 'SELECT ' + schema + '.take(NULL,NULL,NULL,NULL,NULL,NULL,true)',
      'SELECT ' + schema + '.read(NULL,NULL,NULL,NULL,NULL,NULL,NULL,true)']) {
      await db.exec(`BEGIN; SET LOCAL ROLE ${role}; SELECT set_config('request.jwt.claim.role','service_role',true)`);
      try {await assert.rejects(db.query(command), {code:'42501'});}
      finally {await db.exec('ROLLBACK');}
    }
  }
},false);

native('12 simultaneous requests issue one bound lease, reads and replays never create a new Lookup', async db => {
  const {args,review,job} = await ad(db);
  const lookup = await readLink(db,review,{mode:'admin'});
  assert.deepEqual(await activity(db),{charges:1,jobs:1});
  const clients = await Promise.all(Array.from({length:12}, () => db.connect()));
  const results = await Promise.all(clients.map(client => take(db,args,client)));
  assert.equal(results.filter(x => x === null).length,11);
  const lease = results.find(Boolean);
  assert.match(lease.reservationId,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.ok(Number.isSafeInteger(lease.issuedAt) && lease.issuedAt >= lookup.check.finishedAt);
  assert.equal(lease.expiresAt - lease.issuedAt,60000);
  assert.deepEqual(lease,{
    policy:'ad-destination-v1',reservationId:lease.reservationId,issuedAt:lease.issuedAt,expiresAt:lease.expiresAt,
    saved:{reviewId:review.id,reviewVersion:review.version,draftRevision:review.draftRevision,destinationUrl:url},
    checkedDestinationUrl:url,lookup:{...lookup,configured:true},redirects:[],
  });
  assert.equal(await take(db,args),null);
  const reads = await Promise.all(clients.map(client => read(db,args,lease.reservationId,client)));
  for (const value of reads) assert.deepEqual(value,lease);
  assert.equal(await count(db),1);
  const row = await one(db,'SELECT check_id,reservation_id FROM ' + reservations);
  assert.deepEqual(row,{check_id:job.id,reservation_id:lease.reservationId});
  assert.deepEqual(await readLink(db,review,{mode:'admin'}),lookup);
  assert.deepEqual(await activity(db),{charges:1,jobs:1});
});

native('a pending review, wrong actor or swapped version, revision or check cannot issue or recover a lease', async db => {
  const {args,pending} = await ad(db,{approve:false,mode:'owner'});
  assert.equal(await take(db,args),null);
  const review = (await decideV2(db,pending)).review;
  const current = args.with(3,review.version);
  const denied = [args,[ids.user,ids.identity,...current.slice(2)],current.with(1,ids.identity),
    ...current.flatMap((_,i) => [current.with(i,uuid()),current.with(i,null)])];
  for (const invalid of denied) assert.equal(await take(db,invalid),null);
  assert.equal(await count(db),0);
  const lease = await take(db,current);
  assert.ok(lease);
  for (const invalid of denied) assert.equal(await read(db,invalid,lease.reservationId),null);
  for (const id of [null,uuid(),current[5]]) assert.equal(await read(db,current,id),null);
  assert.deepEqual(await read(db,current,lease.reservationId),lease);
  assert.equal(await count(db),1);
});

native('the selected admin profile and both accounts must remain available', async db => {
  const {args} = await ad(db);
  const switchProfile = identity => db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[identity,admin.user]);
  const active = value => db.query('UPDATE public.admin_users SET is_active=$1 WHERE user_id=$2',[value,admin.user]);
  await active(false);
  assert.equal(await take(db,args),null);
  await active(true);
  await switchProfile(null);
  assert.equal(await take(db,args),null);
  await switchProfile(admin.identity);
  const {reservationId} = await take(db,args);
  await switchProfile(null);
  assert.equal(await read(db,args,reservationId),null);
  await switchProfile(admin.identity);
  for (const id of [ids.user,admin.user]) {
    await db.query("UPDATE auth.users SET banned_until=clock_timestamp()+interval '1 hour' WHERE id=$1",[id]);
    assert.equal(await read(db,args,reservationId),null);
    await db.query('UPDATE auth.users SET banned_until=NULL WHERE id=$1',[id]);
    assert.ok(await read(db,args,reservationId));
  }
  assert.equal(await count(db),1);
});

native('admin revocation already in progress wins against a waiting lease read', async db => {
  const {args} = await ad(db);
  const {reservationId} = await take(db,args);
  const writer = await db.connect(), reader = await db.connect();
  await writer.query('BEGIN');
  await writer.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[admin.user]);
  const pending = read(db,args,reservationId,reader);
  let waited = false;
  try {
    for (let i=0; i<100 && !waited; i++) {
      waited = (await one(db,'SELECT $1::integer=ANY(pg_blocking_pids($2::integer)) AS blocked',
        [writer.processID,reader.processID])).blocked;
      if (!waited) await delay(10);
    }
  } finally {await writer.query('COMMIT');}
  assert.equal(await pending,null);
  assert.equal(waited,true);
  assert.equal(await read(db,args,reservationId),null);
});

native('a subsequent real draft save invalidates the previously approved content and lease', async db => {
  const {draft,args} = await ad(db);
  const {reservationId} = await take(db,args);
  const changed = await save(db,draft.revision,uuid(),{...draft.draft,contentRevision:uuid(),
    fields:fields({destinationUrl:'https://shop.example.com/changed'})});
  assert.equal(changed.outcome,'applied');
  assert.equal(await read(db,args,reservationId),null);
  assert.equal(await take(db,args),null);
  assert.deepEqual(await activity(db),{charges:1,jobs:1});
});

native('running, threat and cached threat results cannot open observations', async db => {
  const {args,review,job} = await ad(db,{complete:false});
  assert.equal(await take(db,args),null);
  await finishLink(db,review,job,{mode:'admin',result:match()});
  assert.equal(await take(db,args),null);
  await delay(3); // Ensure the cached lookup sorts strictly later at millisecond resolution.
  const cached = await claimLink(db,review,{mode:'admin'});
  assert.equal(cached.job.source,'cache');
  assert.equal(await take(db,args.with(5,cached.job.id)),null);
  assert.equal(await take(db,args),null);
  assert.equal(await count(db),0);
  assert.deepEqual(await activity(db),{charges:1,jobs:2});
});

native('uncertain provider outcomes never grant an observation or consume another Lookup', async db => {
  const {args,review,job} = await ad(db,{complete:false});
  await finishLink(db,review,job,{mode:'admin',error:'provider_failed'});
  assert.equal(await take(db,args),null);
  assert.equal(await count(db),0);
  assert.deepEqual(await activity(db),{charges:1,jobs:1});
});

native('a cached no-match cannot stand in for direct evidence', async db => {
  const {args,review} = await ad(db);
  await delay(3); // Ensure the cached lookup sorts strictly later at millisecond resolution.
  const cached = await claimLink(db,review,{mode:'admin'});
  assert.equal(cached.job.source,'cache');
  assert.equal(await take(db,args.with(5,cached.job.id)),null);
  assert.equal(await take(db,args),null);
  assert.equal(await count(db),0);
  assert.deepEqual(await activity(db),{charges:1,jobs:2});
});

native('a stale or mismatched direct result is never usable and newer work invalidates a prior lease', async db => {
  const {args,job,review} = await ad(db);
  const snapshot = await one(db,'SELECT destination_sha256,created_at,finished_at,result FROM '+jobs+' WHERE id=$1',[job.id]);
  await db.query("UPDATE "+jobs+" SET destination_sha256=repeat('0',64) WHERE id=$1",[job.id]);
  assert.equal(await take(db,args),null);
  const old = noMatch(Date.now()-7200000);
  await db.query('UPDATE '+jobs+' SET destination_sha256=$2,created_at=$3,finished_at=$3,result=$4 WHERE id=$1',
    [job.id,snapshot.destination_sha256,old.checkedAt,old]);
  assert.equal(await take(db,args),null);
  await db.query('UPDATE '+jobs+' SET created_at=$2,finished_at=$3,result=$4 WHERE id=$1',
    [job.id,snapshot.created_at,snapshot.finished_at,snapshot.result]);
  const {reservationId} = await take(db,args);
  await db.query('UPDATE '+jobs+' SET created_at=$2,finished_at=$2,result=$3 WHERE id=$1',[job.id,old.checkedAt,old]);
  assert.equal(await read(db,args,reservationId),null);
  const fresh = await claimLink(db,review,{mode:'admin'});
  assert.equal(fresh.outcome,'claimed');
  await db.query('UPDATE '+jobs+' SET created_at=$2,finished_at=$3,result=$4 WHERE id=$1',
    [job.id,snapshot.created_at,snapshot.finished_at,snapshot.result]);
  assert.equal(await read(db,args,reservationId),null);
  assert.equal(await take(db,args.with(5,fresh.job.id)),null);
  assert.equal(await count(db),1);
  assert.deepEqual(await activity(db),{charges:2,jobs:2});
});

native('the remaining Lookup TTL caps a grant, and expiry cannot permit a replay', async db => {
  const {args,job} = await ad(db);
  const short = noMatch(Date.now()-3600000+30000);
  await db.query('UPDATE '+jobs+' SET created_at=$2,finished_at=$2,result=$3 WHERE id=$1',[job.id,short.checkedAt,short]);
  const lease = await take(db,args);
  assert.equal(lease.expiresAt,short.expiresAt);
  assert.ok(lease.issuedAt < lease.expiresAt);
  assert.ok(await read(db,args,lease.reservationId));
  await db.query(`UPDATE ${reservations} SET issued_at=issued_at-interval '2 minutes',
    expires_at=expires_at-interval '2 minutes' WHERE reservation_id=$1`,[lease.reservationId]);
  assert.equal(await read(db,args,lease.reservationId),null);
  assert.equal(await take(db,args),null);
  assert.equal(await count(db),1);
  assert.deepEqual(await activity(db),{charges:1,jobs:1});
});

native('another active admin with review access cannot borrow or reissue the first admin’s grant', async db => {
  const {args,job,review} = await ad(db);
  const {reservationId} = await take(db,args);
  const other = {user:ids.businessUser, identity:ids.businessIdentity};
  await db.query('INSERT INTO public.admin_users VALUES($1,true)',[other.user]);
  assert.equal((await readLink(db,review,{mode:'admin',...other})).check.id,job.id);
  const alternate = [other.user,other.identity,...args.slice(2)];
  assert.equal(await read(db,alternate,reservationId),null);
  assert.equal(await take(db,alternate),null);
  assert.ok(await read(db,args,reservationId));
  assert.equal(await count(db),1);
  assert.deepEqual(await activity(db),{charges:1,jobs:1});
});

native('a timestamp tie with a cached result never relies on UUID order for admission', async db => {
  const {args,review,job} = await ad(db);
  const requestId = '00000000-0000-4000-8000-000000000001';
  const cached = await claimLink(db,review,{mode:'admin',requestId});
  assert.equal(cached.job.source,'cache');
  await db.query('UPDATE '+jobs+' SET created_at=$2 WHERE id=$1',[cached.job.id,job.createdAt]);
  assert.equal((await readLink(db,review)).check.id,job.id);
  assert.equal(await take(db,args),null);
  assert.equal(await count(db),0);
  assert.deepEqual(await activity(db),{charges:1,jobs:2});
});

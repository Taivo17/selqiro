import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {admin,ids,invoke,claimLink,finishLink,noMatch,match,fields,readyDraft,submitV2,decideV2}
  from '../../advertising-review-hardening/sql/fixture.mjs';
import {observationDatabase,approvedObservation} from '../sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {redirectBudget,resumeRedirectBudget} from './redirectBudget.mjs';
import {targetHash} from './redirectProvider.mjs';
import {observe,elapse,verify,policyVersion} from './redirectRecoveryFixture.mjs';

const bounded = {timeout:30000};
const business = {user:ids.businessUser,identity:ids.businessIdentity};
const limited = {outcome:'limited',job:null};

async function directAd(db,owner) {
  const draft = await readyDraft(db,{...owner,creative:fields({destinationUrl:fixture.next})});
  const pending = (await submitV2(db,draft)).review;
  const {review} = await decideV2(db,pending);
  assert.equal(review.status,'approved');
  const args = id => [admin.user,admin.identity,review.id,review.version,id];
  return {review,
    recheck:(id=randomUUID(),client=db) => invoke(db,'observation_recheck',args(id),{client}),
    confirm:id => invoke(db,'observation_confirm',args(id)),
  };
}

async function hold(db) {
  const {rows} = await db.query(`
    SELECT h.*,h.xmin::text AS written FROM advertising_observation_private.destination_hold h
    WHERE h.destination_sha256=$1
  `,[targetHash]);
  assert.equal(rows.length,1);
  return rows[0];
}

function provider() {
  const calls = [];
  return {calls,async check(request) {
    calls.push(request);
    return {...request,policyVersion,result:fixture.clear(Date.now())};
  }};
}

test('a direct ad cannot claim a witnessed redirect before or after a clean check',bounded,async t => {
  const {db,gateway,command} = await observe(t,false);
  const b = await directAd(db,business);
  await elapse(db);
  const slots = await resumeRedirectBudget(db);
  const a = await slots.reviewRedirectCase(admin);
  const before = await hold(db);
  assert.equal(a.action.kind,'recheck');
  assert.deepEqual(await claimLink(db,b.review,business),limited);
  assert.deepEqual(await b.recheck(),limited);
  assert.deepEqual(await hold(db),before);
  await verify(db,gateway,command,2,true);

  const fake = provider();
  assert.equal(await slots.recheckCase(admin,a.action,fake),true);
  const clean = await slots.reviewRedirectCase(admin);
  assert.equal(clean.action.kind,'confirm');
  await elapse(db); // Neither a cooldown nor an active URL window can hide an ownership bug.
  const held = await hold(db);
  const late = await resumeRedirectBudget(db);
  assert.deepEqual(await b.recheck(),limited);
  assert.equal(await b.confirm(fake.calls[0].checkId),false);
  assert.deepEqual(await hold(db),held);
  await verify(db,gateway,command,3,true);

  const current = await late.reviewRedirectCase(admin);
  assert.equal(current.record.reference,a.record.reference);
  const operationId = randomUUID();
  assert.equal(await late.confirmCase(admin,current.action,undefined,operationId),true);
  assert.equal((await late.confirmationResult(admin,{operationId})).outcome,'removed');
  assert.equal(fake.calls.length,1);
  await verify(db,gateway,command,3,false);
});

test('a second ad with the identical starting URL cannot borrow the first witness or retry a partial binding',
  bounded,async t => {
    const {db,command} = await observe(t,false);
    await elapse(db);
    await db.query('UPDATE advertising_link_safety_private.jobs SET created_at=created_at-61000 WHERE id=$1',
      [command.checkId]);
    await db.query('DELETE FROM advertising_observation_private.lookup_window WHERE destination_sha256<>$1',[targetHash]);
    const [, ,reviewId,reviewVersion,draftRevision,checkId] = await approvedObservation(db,fixture.first,business);
    const slots = await resumeRedirectBudget(db);
    const fake = provider();
    const before = await hold(db);
    const other = {...command,reviewId,reviewVersion,draftRevision,checkId,requestId:randomUUID()};
    assert.equal(await slots.recheckRedirect(other,fake),false);
    assert.deepEqual(await hold(db),before);
    const damaged = await removeCasePointers(db,command);
    assert.equal(await slots.recheckRedirect(command,fake),false);
    assert.equal(await slots.reviewRedirectCase(admin),null);
    assert.deepEqual(await hold(db),damaged);
    assert.equal(fake.calls.length,0);
  });

async function removeCasePointers(db,command) {
  const edit = await db.query(`
    UPDATE advertising_observation_private.destination_hold SET case_source=NULL,case_hop=NULL
    WHERE case_source=$1 AND case_hop=$2 AND witness IS NOT NULL
  `,[command.checkId,command.redirectId]);
  assert.equal(edit.rowCount,1);
  return hold(db);
}

test('the delete guard rejects a completed direct check if the hold now carries a redirect witness',
  bounded,async t => {
    const {db} = await observe(t,false);
    const b = await directAd(db,business);
    await elapse(db);
    const original = await hold(db);
    // Reproduce a mixed record from before the isolation fix using a real
    // approved direct job. The earlier guard normally prevents this state.
    await db.exec(`UPDATE advertising_observation_private.destination_hold
      SET case_source=NULL,case_hop=NULL,witness=NULL,observed_at=NULL,response_status=NULL`);
    const {job} = await b.recheck();
    assert.ok(job);
    await finishLink(db,b.review,job,{mode:'admin',result:noMatch()});
    const bind = async (pointers,witness) => {
      await db.query(`UPDATE advertising_observation_private.destination_hold
        SET case_source=$1,case_hop=$2,witness=$3,observed_at=$4,response_status=$5`,
      [pointers ? original.case_source : null,pointers ? original.case_hop : null,
        witness ? original.witness : null,witness ? original.observed_at : null,witness ? 302 : null]);
    };
    for (const flags of [[true,true],[false,true],[true,false]]) {
      await bind(...flags);
      const before = await hold(db);
      assert.equal(await b.confirm(job.id),false);
      assert.deepEqual(await b.recheck(),limited);
      assert.deepEqual(await hold(db),before);
    }
    await bind(false,false);
    assert.equal(await b.confirm(job.id),true);
  });

test('two direct ads can start just one recovery and the sibling cannot take over after cooldown',
  bounded,async t => {
    const db = await observationDatabase();
    t.after(() => db.close());
    await redirectBudget(db);
    const ads = [await directAd(db,{}),await directAd(db,business)];
    await db.query(`INSERT INTO advertising_observation_private.destination_hold(destination_sha256,ticket,recover_after)
      VALUES($1,sha256(uuid_send(gen_random_uuid())),1)`,[targetHash]);
    const replies = await Promise.all(ads.map(async ad => {
      const client = await db.connect();
      try {return await ad.recheck(randomUUID(),client);}
      finally {await client.end();}
    }));
    const i = replies.findIndex(r => r.outcome==='claimed');
    assert.notEqual(i,-1);
    const winner = ads[i],other = ads[1-i];
    assert.deepEqual(replies[1-i],limited);
    const {job} = replies[i];
    await finishLink(db,winner.review,job,{mode:'admin',result:noMatch()});
    await elapse(db);
    await db.query('UPDATE advertising_link_safety_private.jobs SET created_at=created_at-61000 WHERE id=$1',[job.id]);
    const before = await hold(db);
    assert.equal(await other.confirm(job.id),false);
    assert.deepEqual(await other.recheck(),limited);
    assert.deepEqual(await hold(db),before);
    assert.equal(await winner.confirm(job.id),true);
    const budget = await db.query('SELECT reservations FROM advertising_link_safety_private.lookup_budget');
    assert.deepEqual(budget.rows,[{reservations:1}]);
  });

// Seed an overlapping provider warning directly in the disposable database.
// A normal second claim would already be rejected before reaching the provider.
async function warning(db,review,result=match()) {
  const added = await db.query(`
    INSERT INTO advertising_link_safety_private.jobs
      (id,actor_user_id,actor_identity_id,actor_mode,review_id,claim_review_version,draft_revision,
       snapshot_sha256,destination_sha256,policy_version,command_sha256,source,state,created_at,
       finished_at,result,finish_sha256)
    SELECT gen_random_uuid(),$1,$2,'admin',r.id,r.version,r.draft_revision,r.snapshot_sha256,
      advertising_link_safety_private.destination(r),'web-risk-lookup-v1',repeat('1',64),'cache',
      'completed',$3,$3,$4,repeat('2',64)
    FROM advertising_review_private.reviews r WHERE r.id=$5 RETURNING id,destination_sha256
  `,[admin.user,admin.identity,result.checkedAt,result,review.id]);
  assert.equal(added.rows[0].destination_sha256,targetHash);
  return added.rows[0].id;
}

test('an overlapping warning supersedes a clear result even after the warning expires',bounded,async t => {
  const {db,command} = await observe(t,true);
  const b = await directAd(db,business);
  await elapse(db);
  const slots = await resumeRedirectBudget(db);
  const fake = provider();
  assert.equal(await slots.recheckRedirect(command,fake),true);
  const clean = await slots.reviewRedirectCase(admin);
  assert.equal(clean.action.kind,'confirm');
  const id = await warning(db,b.review);
  const before = await hold(db);
  const status = await slots.reviewRedirectCase(admin);
  assert.equal(status.record.status.reason,'threat');
  assert.equal(status.record.status.next,'wait');
  assert.equal(status.action,null);
  assert.equal(await slots.confirmCase(admin,clean.action),false);
  assert.equal(await slots.confirmRedirect(command),false);
  assert.deepEqual(await hold(db),before);

  // Deletion must not restore the old confirmation. A shorter warning
  // received later must not shorten the original hold either.
  const shorter = await warning(db,b.review,match(Date.now(),60000));
  assert.deepEqual(await hold(db),before);
  const removed = await db.query('DELETE FROM advertising_link_safety_private.jobs WHERE id IN ($1,$2)',[id,shorter]);
  assert.equal(removed.rowCount,2);
  const restarted = await resumeRedirectBudget(db);
  assert.equal((await restarted.reviewRedirectCase(admin)).record.status.next,'wait');
  assert.equal(await restarted.confirmRedirect(command),false);
  assert.deepEqual(await hold(db),before);

  // Age the test records while preserving the order clear -> warning -> expiry.
  await elapse(db);
  await db.exec(`UPDATE advertising_observation_private.fixture_recheck SET
    created_at=created_at-61000,started_at=started_at-61000,finished_at=finished_at-61000,expires_at=expires_at-61000`);
  await db.query('UPDATE advertising_observation_private.destination_hold SET warning_until=$1',[Date.now()-30000]);
  const fresh = await resumeRedirectBudget(db);
  const next = await fresh.reviewRedirectCase(admin);
  assert.equal(next.action.kind,'recheck');
  assert.equal(await fresh.confirmRedirect(command),false);
  assert.equal(await fresh.confirmCase(admin,clean.action),false);
  assert.equal(fake.calls.length,1);
  assert.equal(await fresh.recheckCase(admin,next.action,fake),true);
  assert.equal(fake.calls.length,2);
  assert.equal((await hold(db)).case_hop,command.redirectId);
  assert.equal(await fresh.confirmCase(admin,(await fresh.reviewRedirectCase(admin)).action),true);
  assert.equal((await db.query('SELECT * FROM advertising_observation_private.destination_hold')).rowCount,0);
});

test('a late clean reply cannot consume a temporary ticket after a sibling warning',bounded,async t => {
  const db = await observationDatabase();
  t.after(() => db.close());
  const slots = await redirectBudget(db);
  const a = await approvedObservation(db,fixture.first);
  const b = await directAd(db,business);
  const parent = (await invoke(db,'observation_take',a)).reservationId;
  const check = await slots.reserve(parent);
  assert.equal(await slots.begin(parent,check),true);
  const pending = await hold(db);
  const id = await warning(db,b.review);
  const blocked = await hold(db);
  assert.notDeepEqual(blocked.ticket,pending.ticket);
  await db.query('DELETE FROM advertising_link_safety_private.jobs WHERE id=$1',[id]);
  assert.equal(await slots.finish(parent,check,'clear'),false);
  assert.equal(await slots.claim(parent,check),null);
  assert.deepEqual(await b.recheck(),limited);
  assert.deepEqual(await hold(db),blocked);
});

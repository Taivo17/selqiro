import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {admin,ids,U,fields,readyDraft,save,submitV2,decideV2,invoke,claimLink,finishLink,noMatch}
  from '../../advertising-review-hardening/sql/fixture.mjs';
import {setTimeout as delay} from 'node:timers/promises';
import {approvedObservation,observationDatabase} from '../sql/fixture.mjs';
import {redirectBudget} from './redirectBudget.mjs';
import {openFixtureGateway} from './gateway.mjs';

// Each profile retains its own draft and photo. Vary only the saved content
// to obtain distinct, currently authorized reviews and uncached destinations.
async function profiles(db) {
  const user = ids.businessUser;
  const business = {user,identity:ids.businessIdentity};
  const personal = {user,identity:randomUUID()};
  await db.query("INSERT INTO public.identities VALUES($1,'private',$2,NULL,'Test owner','active')",
    [personal.identity,user]);
  const drafts = new Map();
  async function next(actor) {
    await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[actor.identity,user]);
    const creative = fields({destinationUrl:'https://shop.example.com/'+randomUUID()});
    const previous = drafts.get(actor.identity);
    let ready;
    if (previous) {
      const revision = randomUUID();
      const draft = {...previous.draft,contentRevision:randomUUID(),fields:creative};
      const saved = await save(db,previous.revision,revision,draft,actor);
      assert.equal(saved.outcome,'applied');
      ready = {...previous,revision,draft};
    } else ready = await readyDraft(db,{...actor,creative});
    drafts.set(actor.identity,ready);
    const {review} = await submitV2(db,ready);
    assert.equal(review.status,'pending');
    return review;
  }
  return {business,personal,next};
}

async function used(db) {
  const {rows} = await db.query('SELECT reservations FROM advertising_link_safety_private.lookup_budget');
  return rows[0].reservations;
}

async function fill(t,count,mode='owner') {
  const db = await observationDatabase();
  t.after(() => db.close());
  const slots = await redirectBudget(db);
  const {business,personal,next} = await profiles(db);
  let oldest,latest;
  for (let i=1; i<=count; i++) {
    const owner = i%2 ? business : personal;
    const review = await next(owner);
    const actor = mode === 'admin' ? {mode:'admin'} : owner;
    const requestId = randomUUID();
    const claim = await claimLink(db,review,{...actor,requestId});
    assert.equal(claim.outcome,'claimed');
    assert.equal(claim.job.source,'lookup');
    oldest ??= claim.job.id;
    latest = {review,checkId:claim.job.id};
    await finishLink(db,review,claim.job,{...actor,result:noMatch()});
    if (i===1 || i===20) {
      const replay = await claimLink(db,review,{...actor,requestId});
      assert.equal(replay.outcome,'existing');
      assert.equal(replay.job.id,claim.job.id);
      const cached = await claimLink(db,review,actor);
      assert.equal(cached.outcome,'existing');
      assert.equal(cached.job.source,'cache');
    }
    assert.equal(await used(db),i);
  }
  return {db,slots,business,personal,next,oldest,latest};
}

const limited = {outcome:'limited',job:null};

test('two active profiles share 20 direct slots even after job deletion, while a second account can claim',async t => {
  const {db,business,personal,next,oldest} = await fill(t,20);
  const distribution = await db.query(`
    SELECT actor_identity_id, count(*)::int AS uses FROM advertising_link_safety_private.jobs
    WHERE actor_user_id=$1 AND source='lookup' GROUP BY actor_identity_id
  `,[business.user]);
  assert.deepEqual(Object.fromEntries(distribution.rows.map(row => [row.actor_identity_id,row.uses])),
    {[business.identity]:10,[personal.identity]:10});
  assert.deepEqual(await claimLink(db,await next(personal),personal),limited);
  const review = await next(business);
  assert.deepEqual(await claimLink(db,review,business),limited);
  const removed = await db.query('DELETE FROM advertising_link_safety_private.jobs WHERE id=$1',[oldest]);
  assert.equal(removed.rowCount,1);
  assert.deepEqual(await claimLink(db,review,business),limited);
  assert.equal(await used(db),20);
  // Same review and destination, but a separate authorized acting account.
  const other = await claimLink(db,review,{mode:'admin'});
  assert.equal(other.outcome,'claimed');
  assert.equal(other.job.source,'lookup');
  assert.equal(await used(db),21);
});

// The observer is always the admin. Only the original job determines which
// account spends the extra slot. Switching owners' profiles does not reset it.
for (const mode of ['owner','admin']) {
  test('redirect after 19 lookups charges the initiating '+mode+' account only',async t => {
    const {db,slots,personal,next,latest} = await fill(t,19,mode);
    const approved = (await decideV2(db,latest.review)).review;
    const root = await invoke(db,'observation_take',[
      admin.user,admin.identity,approved.id,approved.version,approved.draftRevision,latest.checkId,
    ]);
    assert.equal(root.lookup.check.id,latest.checkId);
    const check = await slots.reserve(root.reservationId);
    assert.ok(check);
    assert.equal(await slots.reserve(root.reservationId),null);
    assert.equal(await used(db),20);
    const review = await next(personal);
    const [exhausted,independent] = mode === 'owner'
      ? [personal,{mode:'admin'}] : [{mode:'admin'},personal];
    assert.deepEqual(await claimLink(db,review,exhausted),limited);
    // Removing the extra check via its parent must not refund either limit.
    await db.query('DELETE FROM advertising_observation_private.reservations WHERE reservation_id=$1',[root.reservationId]);
    assert.equal((await db.query('SELECT 1 FROM advertising_observation_private.fixture_redirect')).rowCount,0);
    assert.deepEqual(await claimLink(db,review,exhausted),limited);
    assert.equal(await used(db),20);
    const other = await claimLink(db,review,independent);
    assert.equal(other.outcome,'claimed');
    assert.equal(other.job.source,'lookup');
    assert.equal(await used(db),21);
  });
}

// Hold the shared row until the contenders have actually joined the lock
// queue. Competing connections use distinct URLs, reviews and reservations.
async function waitForLock(db,count) {
  const end = performance.now()+1500;
  do {
    const {rows} = await db.query(`
      SELECT count(*)::int AS waiting FROM pg_stat_activity
      WHERE datname=current_database() AND state='active' AND wait_event_type='Lock'
        AND pid<>pg_backend_pid()
    `);
    if (rows[0].waiting >= count) return;
    await delay(5);
  } while (performance.now()<end);
  assert.fail('workers did not reach the shared lock');
}

for (const priority of ['direct','redirect']) {
  test('last account slot under three competing claims, first in line: '+priority,async t => {
    const {db,slots,next,personal} = await fill(t,17,'admin');
    const start = async (target,options) => {
      const args = await approvedObservation(db,target,options);
      const root = await invoke(db,'observation_take',args);
      assert.ok(root?.reservationId);
      return root.reservationId;
    };
    const a = await start('https://first.example.com/one');
    const b = await start('https://second.example.com/two',{user:ids.memberUser,identity:U(104)});
    const review = await next(personal);
    assert.equal(await used(db),19);
    const gate = await db.connect();
    const client = await db.connect();
    const launch = {
      direct:() => claimLink(db,review,{mode:'admin',client}),
      redirect:() => slots.reserve(a),
      other:() => slots.reserve(b),
    };
    const attempts = {};
    await gate.query('BEGIN');
    try {
      await gate.query('SELECT 1 FROM advertising_link_safety_private.lookup_budget FOR UPDATE');
      attempts[priority] = launch[priority]();
      await waitForLock(db,1);
      for (const [name,call] of Object.entries(launch)) if (name !== priority) attempts[name]=call();
      await waitForLock(db,3);
    } finally {
      await gate.query('ROLLBACK');
      await gate.end();
    }
    const [direct,redirect,other] = await Promise.all([attempts.direct,attempts.redirect,attempts.other]);
    await client.end();
    // Vary the queue order without assuming a scheduling guarantee.
    assert.ok(['claimed','limited'].includes(direct.outcome));
    const redirects = [redirect,other].filter(Boolean).length;
    assert.equal(Number(direct.outcome==='claimed') + redirects,1);
    assert.equal(await used(db),20);
    const stored = await db.query(`
      SELECT used,(SELECT count(*)::int FROM advertising_observation_private.fixture_redirect) AS redirects
      FROM advertising_observation_private.account_usage
    `);
    assert.deepEqual(stored.rows,[{used:20,redirects}]);
    if (redirects) assert.deepEqual(direct,limited);
    assert.equal(await slots.reserve(a),null);
    assert.equal(await slots.reserve(b),null);
    assert.equal(await used(db),20);
  });
}

test('a full account cannot consume the last global slot, another account can',async t => {
  const {db,slots,next,personal} = await fill(t,19,'admin');
  const args = await approvedObservation(db,'https://shop.example.com/last');
  const root = await invoke(db,'observation_take',args);
  assert.ok(root.reservationId);
  assert.equal(await used(db),20);
  // 479 charges by unrelated accounts leave one global slot.
  await db.exec(`
    INSERT INTO advertising_observation_private.account_usage(bucket,used)
    SELECT advertising_observation_private.usage_key(salt,'other-accounts',n::text),
      CASE WHEN n=24 THEN 19 ELSE 20 END
    FROM advertising_observation_private.account_day CROSS JOIN generate_series(1,24) n;
    UPDATE advertising_link_safety_private.lookup_budget SET reservations=499;
  `);
  assert.equal(await slots.reserve(root.reservationId),null);
  assert.equal(await used(db),499);
  assert.equal((await claimLink(db,await next(personal),personal)).outcome,'claimed');
  assert.equal(await used(db),500);
  assert.deepEqual(await claimLink(db,await next(personal),personal),limited);
  assert.equal(await used(db),500);
});

test('the 20th direct check leaves no slot for a provider call or a second local connection', {timeout:30000}, async t => {
  const {db,slots} = await fill(t,19,'admin');
  const gateway = await openFixtureGateway();
  t.after(() => gateway.close());
  gateway.serve('sameOrigin');
  const args = await approvedObservation(db,'https://shop.example.com/offer');
  const [, , reviewId,reviewVersion,draftRevision,checkId] = args;
  const binding = {reviewId,reviewVersion,draftRevision,checkId};
  let reserves = 0, checks = 0;
  const budget = {...slots, reserve:parent => {reserves++;return slots.reserve(parent);}};
  const reply = await gateway.observeRedirect(binding,{
    take:() => invoke(db,'observation_take',args),
    read:key => invoke(db,'observation_read',[...args,key]),
  },{budget,provider:{check() {checks++;return null;}}});
  assert.deepEqual(reply,{reason:'redirect_checks_required',redirectCount:1,publishable:false,canNavigate:false});
  assert.equal(reserves,1);
  assert.equal(checks,0);
  assert.equal(gateway.connections,1);
  assert.deepEqual(gateway.received.map(x => x.url),['/offer']);
  assert.equal((await db.query('SELECT 1 FROM advertising_observation_private.fixture_redirect')).rowCount,0);
  assert.equal(await used(db),20);
});

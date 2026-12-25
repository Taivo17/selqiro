import test from 'node:test';
import assert from 'node:assert/strict';
import {admin,invoke,ids,readLink} from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation,observationDatabase} from '../sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {openFixtureGateway} from './gateway.mjs';
import {targetHash} from './redirectProvider.mjs';
import {redirectBudget} from './redirectBudget.mjs';

const {first,next,clear,threat} = fixture;
const verdict = (reason,redirectCount=1) => ({reason,redirectCount,canNavigate:false,publishable:false});

async function setup(t,mode) {
  const db = await observationDatabase();
  t.after(() => db.close());
  const gateway = await openFixtureGateway();
  t.after(() => gateway.close());
  const failedHold = ['holdMissing','readHoldMissing'].includes(mode);
  const failedWarning = ['warningRollback','lateRollback'].includes(mode);
  const withPrior = failedHold || failedWarning || ['threat','changed','wrongTarget','foreignWarning','cancel'].includes(mode);
  const business = {user:ids.businessUser,identity:ids.businessIdentity};
  const prior = withPrior ? await approvedObservation(db,next,business) : null;
  const args = await approvedObservation(db,first);
  const [, , reviewId,reviewVersion,draftRevision,checkId] = args;
  const binding = {reviewId,reviewVersion,draftRevision,checkId};
  const slots = await redirectBudget(db);
  if (prior) {
    // Let the synthetic minute pass while the direct evidence is still current.
    const moved = await db.query(
      'UPDATE advertising_observation_private.lookup_window SET retry_at=1 WHERE destination_sha256=$1',
      [targetHash]);
    assert.equal(moved.rowCount,1);
  }
  if (failedHold || failedWarning) {
    // Drop exactly one required write, without disconnecting the issuer.
    const relation = failedHold ? 'advertising_observation_private.destination_hold' :
      'advertising_link_safety_private.jobs';
    const action = failedHold ? 'INSERT' : 'UPDATE';
    const arm = mode==='readHoldMissing' ? 'CREATE SEQUENCE advertising_observation_private.arms;' : '';
    const condition = mode==='readHoldMissing' ?
      "IF nextval('advertising_observation_private.arms')=1 THEN RETURN NEW; END IF;" : '';
    await db.exec(`
      ${arm}
      CREATE FUNCTION advertising_observation_private.suppress() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN ${condition} RETURN NULL; END $$;
      CREATE TRIGGER suppress BEFORE ${action} ON ${relation} FOR EACH ROW
        EXECUTE FUNCTION advertising_observation_private.suppress();
    `);
  }
  const controller = new AbortController();
  const events = [];
  let proof, reads = 0, cancellationSettled = false;
  const provider = {
    async check(request) {
      events.push({request,connections:gateway.connections,requests:gateway.received.length});
      if (mode === 'cancel') controller.abort();
      if (mode === 'lostLookup') throw Error('lookup_reply_missing');
      if (mode === 'unavailable') throw Object.assign(Error('unavailable'),{retryAfterMs:180000});
      if (mode === 'timeout') return new Promise(() => {});
      proof = {...request,policyVersion:'web-risk-lookup-v1',
        result:['threat','wrongTarget','warningRollback'].includes(mode) ? threat(Date.now()) : clear(Date.now())};
      if (mode === 'wrongTarget') proof.destinationUrl += '?changed';
      if (mode === 'copied') proof.checkId = checkId;
      return proof;
    },
    async read(key) {
      if (key !== proof?.checkId) return null;
      reads++;
      if (mode === 'foreignWarning' && reads === 4)
        return {...proof,checkId:fixture.id(909),result:threat(Date.now())};
      if (['changed','lateRollback'].includes(mode) && reads === 4) return {...proof,result:threat(Date.now())};
      if (mode === 'revoked' && reads === 4)
        await db.exec('UPDATE advertising_observation_private.fixture_redirect SET revoked=true');
      if (mode === 'parentRevoked' && reads === 4)
        await db.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[admin.user]);
      if (mode === 'after' && gateway.received.length === 2)
        return null;
      return proof;
    },
  };
  const budget = {...slots,async begin(parent,key) {
    const started = await slots.begin(parent,key);
    if (started && mode==='lostAuthority')
      await db.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[admin.user]);
    if (started && mode==='latePause') await db.exec(`SELECT advertising_link_safety_private.backoff(
      floor(extract(epoch FROM clock_timestamp())*1000)::bigint,60000)`);
    return started;
  },async finish(...args) {
    const recorded = await slots.finish(...args);
    if (args[2]==='interrupted' && recorded) cancellationSettled = true;
    return recorded;
  },async claim(parent,key) {
    const grant = await slots.claim(parent,key);
    if (mode === 'lostGrant') throw Error('grant_reply_missing');
    return grant;
  }};
  gateway.serve('sameOrigin',['third','back','active','meta'].includes(mode) ? mode : 'plain');
  if (mode === 'paused') await db.exec(`SELECT advertising_link_safety_private.backoff(
    floor(extract(epoch FROM clock_timestamp())*1000)::bigint,60000)`);
  if (mode === 'full') await db.exec('UPDATE advertising_link_safety_private.lookup_budget SET reservations=500');
  const run = async () => {
    const client = await db.connect();
    try {
      return await gateway.observeRedirect(binding,{
        take:() => invoke(db,'observation_take',args,{client}),
        async read(key) {
          const root = await invoke(db,'observation_read',[...args,key],{client});
          // Revoke while the direct read is outstanding, immediately before
          // the broker makes its final decision to open the second socket.
          if (mode === 'lateRevocation' && reads === 4)
            await db.exec('UPDATE advertising_observation_private.fixture_redirect SET revoked=true');
          return root;
        },
      },{budget,provider},controller.signal);
    } finally {await client.end();}
  };
  async function verify({requests,lookups,grants}) {
    assert.equal(gateway.connections,requests);
    assert.deepEqual(gateway.received.map(r => [r.method,r.url,r.sni]),
      ['/offer','/final'].slice(0,requests).map(url => ['GET',url,'shop.example.com']));
    for (const {headers} of gateway.received) {
      assert.deepEqual(Object.keys(headers).sort(),['accept','accept-encoding','connection','host','user-agent']);
      assert.equal(headers.host,'shop.example.com');
      assert.equal(headers.connection,'close');
    }
    assert.equal(events.length,lookups);
    if (failedHold) assert.equal(reads,0);
    if (failedHold || failedWarning) {
      const holds = await db.query('SELECT 1 FROM advertising_observation_private.destination_hold WHERE destination_sha256=$1',[targetHash]);
      assert.equal(holds.rowCount,Number(failedWarning));
      const original = await db.query('SELECT state FROM advertising_link_safety_private.jobs WHERE id=$1',[prior[5]]);
      assert.equal(original.rows[0].state,'completed');
    }
    assert.equal(cancellationSettled,['cancel','lostAuthority','latePause'].includes(mode));
    const paused = ['wrongTarget','copied','paused','latePause','lostLookup','timeout','unavailable'].includes(mode);
    const state = await db.query(`
      SELECT failures,(blocked_until-last_failure_at)::int AS delay
      FROM advertising_link_safety_private.provider_state
    `);
    assert.deepEqual(state.rows,[{failures:Number(paused),delay:mode==='unavailable'?180000:paused?60000:0}]);
    const {rows} = await db.query(`
      SELECT reservations AS used, f.check_id, f.grant_id, f.parent_id
      FROM advertising_link_safety_private.lookup_budget
      LEFT JOIN advertising_observation_private.fixture_redirect f ON true
    `);
    assert.equal(rows.length,1);
    const deniedAfterStart = ['lostAuthority','latePause'].includes(mode);
    assert.equal(rows[0].used,mode === 'full' ? 500 : 1 + lookups + Number(deniedAfterStart || mode==='holdMissing') + Number(withPrior));
    if (prior) {
      const expected = mode==='threat' || mode==='changed' || failedWarning;
      const review = {id:prior[2],version:prior[3]};
      const {check} = await readLink(db,review,business);
      assert.equal(check.state,expected ? 'stale' : 'completed');
      if (expected) {
        assert.equal(check.result,null);
        const row = rows[0];
        assert.equal(await slots.claim(row.parent_id,row.check_id),null);
        assert.equal(await slots.active(row.parent_id,row.check_id,row.grant_id),false);
      } else assert.equal(check.result.verdict,'no_known_threats');
    }
    if (deniedAfterStart) {
      assert.ok(rows[0].check_id);
      assert.equal(await slots.ready(rows[0].parent_id,rows[0].check_id),false);
      assert.equal(await slots.finish(rows[0].parent_id,rows[0].check_id,'clear'),false);
    }
    assert.equal(Number(Boolean(rows[0].grant_id)),grants);
    if (lookups) {
      const {request,connections,requests:sent} = events[0];
      assert.deepEqual([connections,sent],[1,1]);
      assert.equal(request.fromCheckId,checkId);
      assert.equal(request.destinationUrl,next);
      assert.notEqual(request.checkId,checkId);
      assert.equal(request.checkId,rows[0].check_id);
      if (mode === 'revoked' || mode === 'lateRevocation') {
        assert.equal(await slots.reserve(rows[0].parent_id),null);
        assert.equal(await slots.claim(rows[0].parent_id,request.checkId),null);
        assert.equal(await slots.active(rows[0].parent_id,request.checkId,rows[0].grant_id),false);
      }
    }
  }
  return {run,verify};
}

test('one SQL winner, one independent lookup, one new socket, no cookies or repeated GET', {timeout:30000}, async t => {
  const {run,verify} = await setup(t,'ok');
  const replies = await Promise.all([run(),run()]);
  assert.deepEqual(replies.sort((a,b) => a.reason.localeCompare(b.reason)),
    [verdict('manual_review_required'),verdict('reservation_required',0)]);
  assert.deepEqual(await run(),verdict('reservation_required',0));
  await verify({requests:2,lookups:1,grants:1});
});

for (const [mode,reason,requests,lookups,grants,count=1] of [
  ['threat','threat_reported',1,1,0],
  ['holdMissing','redirect_checks_required',1,0,0],
  ['readHoldMissing','reservation_required',1,1,0],
  ['warningRollback','redirect_checks_required',1,1,0],
  ['lateRollback','authority_changed',1,1,1],
  ['wrongTarget','redirect_checks_required',1,1,0],
  ['copied','redirect_checks_required',1,1,0],
  ['full','redirect_checks_required',1,0,0],
  ['paused','redirect_checks_required',1,0,0],
  ['latePause','redirect_checks_required',1,0,0],
  ['lostAuthority','redirect_checks_required',1,0,0],
  ['unavailable','redirect_checks_required',1,1,0],
  ['timeout','redirect_checks_required',1,1,0],
  ['lostLookup','redirect_checks_required',1,1,0],
  ['cancel','interrupted',1,1,0],
  ['lostGrant','reservation_required',1,1,1],
  ['changed','authority_changed',1,1,1],
  ['foreignWarning','authority_changed',1,1,1],
  ['revoked','authority_changed',1,1,1],
  ['lateRevocation','authority_changed',1,1,1],
  ['parentRevoked','authority_changed',1,1,1],
  ['active','active_content',2,1,1],
  ['meta','html_redirect',2,1,1],
  ['after','authority_changed',2,1,1],
  ['third','redirect_checks_required',2,1,1,2],
  ['back','redirect_loop',2,1,1],
]) {
  test('bounded local redirect with independent authorization: '+mode, {timeout:30000}, async t => {
    const {run,verify} = await setup(t,mode);
    assert.deepEqual(await run(),verdict(reason,count));
    await verify({requests,lookups,grants});
  });
}

test('only the exact witnessed route can request a synthetic lookup', {timeout:30000}, async t => {
  const gateway = await openFixtureGateway();
  t.after(() => gateway.close());
  const {id,lease} = fixture;
  const binding = {reviewId:id(1),reviewVersion:id(2),draftRevision:id(3),checkId:id(4)};
  let reservations = 0;
  for (const [name,reason,count] of [
    ['otherPath','redirect_checks_required',1], ['query','redirect_checks_required',1],
    ['loop','redirect_loop',0], ['crossOrigin','origin_changed',0],
    ['sensitive','invalid_location',0], ['ambiguous','response_rejected',0],
    ['plain','manual_review_required',0],
  ]) {
    gateway.serve(name);
    const root = lease();
    const previous = gateway.connections;
    const result = await gateway.observeRedirect(binding,{take:async () => root,read:async () => root},
      {budget:{reserve() {reservations++;return null;}}});
    assert.deepEqual(result,verdict(reason,count));
    assert.equal(gateway.connections,previous+1);
    assert.equal(reservations,0);
  }
});

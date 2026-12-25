import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {targetHash} from './redirectProvider.mjs';
import {observe,verify,elapse,policyVersion} from './redirectRecoveryFixture.mjs';

const bounded = {timeout:30000};
const clear = request => ({...request,policyVersion,result:fixture.clear(Date.now())});

async function setup(t,late=false) {
  const held = await observe(t,late);
  await elapse(held.db);
  const slots = await resumeRedirectBudget(held.db);
  return {...held,slots};
}

test('concurrent redirect recoveries spend one slot and only the winning request can confirm',bounded,async t => {
  const {db,gateway,command} = await setup(t,true);
  const issuers = await Promise.all(Array.from({length:4},() => resumeRedirectBudget(db)));
  const commands = issuers.map(() => ({...command,requestId:randomUUID()}));
  const calls = [];
  const results = await Promise.all(issuers.map((issuer,i) => issuer.recheckRedirect(commands[i],{
    async check(request) {
      calls.push(i);
      return clear(request);
    },
  })));
  assert.equal(calls.length,1);
  const [winner] = calls;
  assert.deepEqual(results,issuers.map((_,i) => i===winner));
  for (const [i,issuer] of issuers.entries()) {
    if (i!==winner) assert.equal(await issuer.confirmRedirect(commands[i]),false);
  }
  await verify(db,gateway,command,3,true);
  assert.equal(await issuers[winner].confirmRedirect(commands[winner]),true);
  await verify(db,gateway,command,3,false);
});

for (const mode of ['wrong destination','wrong check','wrong source','stale','threat','cancelled','invalid hint','timeout']) {
  test('redirect recovery stays held after a '+mode+' response',bounded,async t => {
    const {db,gateway,command,slots} = await setup(t);
    const controller = new AbortController();
    let calls = 0;
    const provider = {
      async check(request) {
        calls++;
        const reply = clear(request);
        if (mode==='wrong destination') reply.destinationUrl += '?changed';
        if (mode==='wrong check') reply.checkId = command.redirectId;
        if (mode==='wrong source') reply.fromCheckId = randomUUID();
        if (mode==='stale') reply.result = fixture.clear(Date.now()-10000);
        if (mode==='threat') reply.result = fixture.threat(Date.now());
        if (mode==='invalid hint') throw Object.defineProperty(Error('provider'),'retryAfterMs',{
          get() {throw Error('invalid_hint');},
        });
        if (mode==='timeout') return new Promise(() => {});
        // A cancelled adapter may still hand back an apparently clean reply.
        if (mode==='cancelled') controller.abort();
        return reply;
      },
    };
    assert.equal(await slots.recheckRedirect(command,provider,controller.signal),false);
    assert.equal(calls,1);
    const {rows} = await db.query(`
      SELECT a.state,p.failures,p.blocked_until>0 AS paused,a.actor_user_id IS NULL AS private
      FROM advertising_observation_private.fixture_recheck a
      CROSS JOIN advertising_link_safety_private.provider_state p WHERE p.singleton
    `);
    const state = mode==='threat' ? 'threat' : mode==='cancelled' ? 'interrupted' : 'failed';
    assert.deepEqual(rows,[{state,failures:Number(state==='failed'),paused:state==='failed',private:true}]);
    const verifier = await resumeRedirectBudget(db);
    assert.equal(await verifier.confirmRedirect(command),false);
    assert.equal(await verifier.recheckRedirect(command,provider),false);
    assert.equal(calls,1);
    await verify(db,gateway,command,3,true);
  });
}

for (const mode of ['missing','expired']) {
  test('a '+mode+' redirect witness cannot authorize even the first recovery lookup',bounded,async t => {
    const {db,gateway,command,slots,sourceBinding} = await setup(t);
    // Keep the aged witness internally consistent. A binding mismatch
    // alone must not be the reason this time check succeeds.
    const result = mode==='missing'
      ? await db.query(`
          UPDATE advertising_observation_private.destination_hold
          SET observed_at=NULL,response_status=NULL,witness=NULL WHERE destination_sha256=$1
        `,[targetHash])
      : await db.query(`
          UPDATE advertising_observation_private.destination_hold
          SET observed_at=observed_at-$4::bigint,
              witness=advertising_observation_private.route_seal(
                $2,$3,observed_at-$4::bigint,response_status,destination_sha256)
          WHERE destination_sha256=$1
        `,[targetHash,sourceBinding,command.redirectId,fixture.MAX_TRACE_AGE_MS+1000]);
    assert.equal(result.rowCount,1);
    let calls = 0;
    const provider = {async check(request) {calls++;return clear(request);}};
    assert.equal(await slots.recheckRedirect(command,provider),false);
    assert.equal(calls,0);
    assert.equal(await slots.confirmRedirect(command),false);
    await verify(db,gateway,command,2,true);
  });
}

test('losing administrator authority after a fresh clean reply prevents confirmation',bounded,async t => {
  const {db,gateway,command,slots} = await setup(t,true);
  let calls = 0;
  const provider = {async check(request) {calls++;return clear(request);}};
  assert.equal(await slots.recheckRedirect(command,provider),true);
  const changed = await db.query(
    'UPDATE public.admin_users SET is_active=false WHERE user_id=$1 AND is_active',[command.user]);
  assert.equal(changed.rowCount,1);
  const verifier = await resumeRedirectBudget(db);
  assert.equal(await verifier.confirmRedirect(command),false);
  assert.equal(calls,1);
  await verify(db,gateway,command,3,true);
});

test('after expiry of the admission gates only a fresh request can recover from a failed check',
  bounded,async t => {
    const {db,gateway,command,slots} = await setup(t);
    let calls = 0;
    const provider = {async check(request) {calls++;return calls===1 ? null : clear(request);}};
    assert.equal(await slots.recheckRedirect(command,provider),false);
    await elapse(db);
    await db.exec('UPDATE advertising_link_safety_private.provider_state SET blocked_until=0');
    const next = await resumeRedirectBudget(db);
    assert.equal(await next.recheckRedirect(command,provider),false);
    assert.equal(calls,1);
    const fresh = {...command,requestId:randomUUID()};
    assert.equal(await next.recheckRedirect(fresh,provider),true);
    assert.equal(calls,2);
    assert.equal(await next.confirmRedirect(command),false);
    await verify(db,gateway,command,4,true);
    assert.equal(await next.confirmRedirect(fresh),true);
    await verify(db,gateway,command,4,false);
  });

test('a provider pause between the start commit and dispatch keeps the charge without a call',
  bounded,async t => {
    const {db,gateway,command} = await setup(t);
    let commits = 0, calls = 0, paused = false;
    const slots = await resumeRedirectBudget({...db,async connect() {
      const client = await db.connect();
      return {
        end:() => client.end(),
        async query(sql,...params) {
          const result = await client.query(sql,...params);
          if (sql==='COMMIT' && ++commits===2) {
            await db.exec(`SELECT advertising_link_safety_private.backoff(
              floor(extract(epoch FROM clock_timestamp())*1000)::bigint,60000)`);
            paused = true;
          }
          return result;
        },
      };
    }});
    const provider = {async check(request) {calls++;return clear(request);}};
    assert.equal(await slots.recheckRedirect(command,provider),false);
    assert.equal(paused,true);
    assert.equal(calls,0);
    const {rows} = await db.query(`
      SELECT a.state,p.failures FROM advertising_observation_private.fixture_recheck a
      CROSS JOIN advertising_link_safety_private.provider_state p WHERE p.singleton
    `);
    assert.deepEqual(rows,[{state:'interrupted',failures:1}]);
    assert.equal(await slots.confirmRedirect(command),false);
    await verify(db,gateway,command,3,true);
  });

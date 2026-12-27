import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {Socket} from 'node:net';
import {dirname} from 'node:path';

const require = createRequire(import.meta.url);

// This mode runs in a fresh JS process with no original issuer, observation
// handle or request. Only the local disposable database survives the restart.
async function serveOnce() {
  const {port,user,identity,operation,action,operationId} = JSON.parse(readFileSync(0,'utf8'));
  assert.ok(Number.isInteger(port) && port>0 && port<=65535);
  const connectSocket = Socket.prototype.connect;
  let unexpected = 0;
  Socket.prototype.connect = function(...args) {
    if (Number(args[0])!==port || args[1]!=='127.0.0.1') {
      unexpected++;
      throw Error('unexpected_connection');
    }
    return connectSocket.apply(this,args);
  };
  const {Client} = require('pg');
  const {resumeRedirectBudget} = await import('./redirectBudget.mjs');
  async function connect() {
    const client = new Client({host:'127.0.0.1',port,user:'postgres',database:'postgres',
      connectionTimeoutMillis:3000,query_timeout:5000});
    await client.connect();
    return client;
  }
  const session = await connect();
  try {
    const issuer = await resumeRedirectBudget({port,connect,query:(...args) => session.query(...args)});
    const actor = {user,identity};
    let result;
    if (operation==='find') result = await issuer.findRedirectCase(actor);
    else if (operation==='review') result = await issuer.reviewRedirectCase(actor);
    else if (operation==='confirm') result = await issuer.confirmCase(actor,action,undefined,operationId);
    else if (operation==='result') {
      assert.equal(action,undefined);
      result = await issuer.confirmationResult(actor,{operationId});
    }
    else {
      assert.equal(operation,'recheck');
      const fixture = require('../../advertising-destination/lease-fixture.cjs');
      let calls = 0;
      const ok = await issuer.recheckCase(actor,action,{async check(request) {
        calls++;
        assert.equal(request.destinationUrl,fixture.next);
        return {...request,policyVersion:'web-risk-lookup-v1',result:fixture.clear(Date.now())};
      }});
      result = {ok,calls};
    }
    assert.equal(unexpected,0);
    process.stdout.write(JSON.stringify(result));
  } finally {await session.end();}
}

// Resolve the driver loaded by createNativeDatabase without duplicating its
// environment-specific install path. Never inherit credentials or app state.
function restarted(port,{user,identity},operation='find',action,operationId) {
  const drivers = Object.keys(require.cache).filter(path => path.endsWith('/pg/lib/index.js'));
  assert.equal(drivers.length,1);
  const modules = dirname(dirname(dirname(drivers[0])));
  const output = execFileSync(process.execPath,[import.meta.filename,'--fresh-reader'],{
    env:{NODE_PATH:modules},input:JSON.stringify({port,user,identity,operation,action,operationId}),
    encoding:'utf8',timeout:12000,maxBuffer:16384,
  });
  return JSON.parse(output);
}

async function persisted(db) {
  const {rows} = await db.query(`
    SELECT h.xmin::text,sha256(convert_to(to_jsonb(h)::text,'UTF8')) AS digest,
      (SELECT count(*)::int FROM advertising_observation_private.reservations) AS leases,
      (SELECT count(*)::int FROM advertising_observation_private.fixture_redirect) AS redirects,
      (SELECT count(*)::int FROM advertising_observation_private.fixture_recheck) AS rechecks,
      (SELECT count(*)::int FROM advertising_observation_private.usage_events) AS observations
    FROM advertising_observation_private.destination_hold h
  `);
  assert.equal(rows.length,1);
  const {leases,redirects,rechecks,observations} = rows[0];
  assert.deepEqual([leases,redirects,rechecks,observations],[0,0,0,1]);
  return rows;
}

if (process.argv[2]==='--fresh-reader') {
  await serveOnce();
} else {
  const {test} = await import('node:test');
  const {observe,elapse,verify,policyVersion} = await import('./redirectRecoveryFixture.mjs');
  const {admin} = await import('../../advertising-review-hardening/sql/fixture.mjs');

  test('a restarted service rediscovers the same hold with only the active reviewer session',
    {timeout:45000},async t => {
      const {db,gateway,command} = await observe(t,false);
      const before = await persisted(db);
      const first = restarted(db.port,admin);
      assert.match(first.reference,/^[0-9A-F]{12}$/);
      assert.equal(first.status.blocked,true);
      assert.equal(first.status.canNavigate,false);
      assert.equal(first.status.publishable,false);
      assert.deepEqual(await persisted(db),before);
      await verify(db,gateway,command,2,true);

      // execFileSync waits for exit before starting the next issuer.
      const second = restarted(db.port,admin);
      assert.ok(second.status.asOf>first.status.asOf);
      assert.deepEqual(second,{reference:first.reference,status:{...first.status,asOf:second.status.asOf}});
      assert.deepEqual(await persisted(db),before);
      await verify(db,gateway,command,2,true);

      await db.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[admin.user]);
      assert.equal(restarted(db.port,admin),null);
      assert.deepEqual(await persisted(db),before);
      await verify(db,gateway,command,2,true);
    });

  for (const [scenario,late,saveWarning] of [
    ['failed warning write',false,false],
    ['saved immediate warning',false,true],
    ['saved late warning',true,true],
  ]) test(scenario+': restart, independent recheck, separate confirmation and receipt',
    {timeout:75000},async t => {
      const {db,gateway,command,warningUntil} = await observe(t,late,{saveWarning});
      const before = await persisted(db);
      const found = restarted(db.port,admin);
      assert.equal(found.status.blocked,true);
      assert.equal(found.status.canNavigate,false);
      assert.equal(found.status.publishable,false);
      assert.equal(found.status.next,'wait');
      assert.equal(restarted(db.port,{...admin,identity:randomUUID()}),null);
      assert.deepEqual(await persisted(db),before);
      await elapse(db);
      if (saveWarning) {
        // Even removing the whole lookup window must not erase a longer warning.
        const waiting = restarted(db.port,admin,'review');
        assert.equal(waiting.record.reference,found.reference);
        assert.equal(waiting.record.status.reason,'threat');
        assert.equal(waiting.record.status.retryAt,warningUntil);
        assert.equal(waiting.record.status.next,'wait');
        assert.equal(waiting.action,null);
        const expired = await db.query(
          'UPDATE advertising_observation_private.destination_hold SET warning_until=1 WHERE warning_until=$1',
          [warningUntil]);
        assert.equal(expired.rowCount,1);
      }
      // Each child exits before the next step. A receipt reader gets only
      // the trusted session and the client's operation ID, never a proof.
      const run = (operation,action,id) => restarted(db.port,admin,operation,action,id);
      const receipt = id => run('result',undefined,id);
      const operationId = randomUUID();
      const other = randomUUID();
      const start = run('review');
      assert.equal(start.record.reference,found.reference);
      assert.equal(start.record.status.blocked,true);
      assert.equal(start.record.status.canNavigate,false);
      assert.equal(start.record.status.publishable,false);
      assert.equal(run('confirm',start.action,other),false);
      assert.equal(start.record.status.reason,saveWarning ? 'threat' : 'unverified');
      assert.equal(start.action.kind,'recheck');
      await verify(db,gateway,command,2,true);

      assert.deepEqual(run('recheck',start.action),{ok:true,calls:1});
      await verify(db,gateway,command,3,true);
      const pending = run('review');
      assert.equal(pending.record.reference,start.record.reference);
      assert.equal(pending.record.status.blocked,true);
      assert.equal(pending.record.status.canNavigate,false);
      assert.equal(pending.record.status.publishable,false);
      assert.equal(pending.action.kind,'confirm');
      assert.deepEqual(run('recheck',start.action),{ok:false,calls:0});
      assert.equal(run('confirm',start.action,other),false);
      assert.equal(receipt(operationId),null);
      await verify(db,gateway,command,3,true);

      assert.equal(run('confirm',pending.action,operationId),true);
      await verify(db,gateway,command,3,false);
      const recorded = receipt(operationId);
      assert.ok(Number.isSafeInteger(recorded.confirmedAt) && recorded.confirmedAt>=pending.action.issuedAt);
      assert.ok(Number.isSafeInteger(recorded.asOf) && recorded.asOf>=recorded.confirmedAt);
      assert.deepEqual(recorded,{operationId,outcome:'removed',confirmedAt:recorded.confirmedAt,asOf:recorded.asOf});
      // An attempted replay with a different operation ID cannot claim
      // success based on a case disappearing or consume the real receipt.
      assert.equal(run('confirm',pending.action,other),false);
      assert.equal(run('review'),null);
      assert.equal(receipt(other),null);
      const again = receipt(operationId);
      assert.ok(again.asOf>recorded.asOf);
      assert.deepEqual(again,{...recorded,asOf:again.asOf});
      await verify(db,gateway,command,3,false);
    });

  for (const result of ['threat','failed']) {
    test('a saved warning stays blocked after restart and independent '+result+' result',
      {timeout:45000},async t => {
        const {resumeRedirectBudget} = await import('./redirectBudget.mjs');
        const fixture = require('../../advertising-destination/lease-fixture.cjs');
        const {db,gateway,command,warningUntil} = await observe(t,true,{saveWarning:true});
        await elapse(db);
        const expired = await db.query(
          'UPDATE advertising_observation_private.destination_hold SET warning_until=1 WHERE warning_until=$1',
          [warningUntil]);
        assert.equal(expired.rowCount,1);
        const start = restarted(db.port,admin,'review');
        assert.equal(start.action.kind,'recheck');
        const issuer = await resumeRedirectBudget(db);
        let calls = 0;
        assert.equal(await issuer.recheckCase(admin,start.action,{async check(request) {
          calls++;
          if (result==='failed') throw Error('provider_unavailable');
          return {...request,policyVersion,result:fixture.threat(Date.now())};
        }}),false);
        assert.equal(calls,1);
        const pending = restarted(db.port,admin,'review');
        assert.equal(pending.record.reference,start.record.reference);
        assert.equal(pending.record.status.reason,result);
        assert.equal(pending.record.status.blocked,true);
        assert.equal(pending.record.status.canNavigate,false);
        assert.equal(pending.record.status.publishable,false);
        assert.equal(pending.action,null);
        assert.equal(restarted(db.port,admin,'confirm',start.action,randomUUID()),false);
        await verify(db,gateway,command,3,true);
      });
  }
}

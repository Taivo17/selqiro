import test from 'node:test';
import assert from 'node:assert/strict';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {targetHash} from './redirectProvider.mjs';
import {prepareRenewal} from './renewalFixture.mjs';

// Let all admission and lease transactions complete normally. Disconnect
// only at the commit boundary of the actual witness replacement.
function disconnect(db,when) {
  const events = {writes:0,attempts:0,committed:0,reconnects:0};
  async function connect(...args) {
    if (events.attempts) events.reconnects++;
    const client = await db.connect(...args);
    let replacing = false,closed = false;
    return {
      end:async () => {if (!closed) await client.end();},
      async query(sql,...values) {
        if (closed) throw Error('fixture_connection_closed');
        if (sql.includes('UPDATE advertising_observation_private.destination_hold h')) {
          replacing = true;
          events.writes++;
        }
        if (!replacing || sql!=='COMMIT') return client.query(sql,...values);
        events.attempts++;
        if (when==='after' && (await client.query(sql)).command==='COMMIT') events.committed++;
        await client.end();
        closed = true;
        throw Error('fixture_connection_lost');
      },
    };
  }
  return {events,source:{...db,connect}};
}

async function persisted(db,renewal) {
  const {rows} = await db.query(`
    SELECT h.*,EXISTS (
      SELECT 1 FROM advertising_observation_private.reservations r
      WHERE r.check_id=$2 AND h.witness=advertising_observation_private.route_seal(
        r.binding,$3,h.observed_at,h.response_status,h.destination_sha256)
    ) AS refreshed
    FROM advertising_observation_private.destination_hold h WHERE h.destination_sha256=$1
  `,[targetHash,renewal.checkId,renewal.redirectId]);
  assert.equal(rows.length,1);
  return rows[0];
}

for (const when of ['before','after']) {
  test('lost connection '+when+' the renewal commit keeps the hold and spends one admission',
    {timeout:30000},async t => {
      const {db,gateway,renewal,command,next} = await prepareRenewal(t);
      const old = await persisted(db,renewal);
      assert.equal(old.refreshed,false);
      const {source,events} = disconnect(db,when);
      const issuer = await resumeRedirectBudget(source);
      assert.equal(await gateway.renewRedirect(renewal,issuer),false);
      assert.deepEqual(events,{writes:1,attempts:1,committed:Number(when==='after'),reconnects:0});
      const saved = await persisted(db,renewal);
      if (when==='before') assert.deepEqual(saved,old);
      else {
        assert.equal(saved.refreshed,true);
        assert.notDeepEqual(saved.witness,old.witness);
        assert.ok(Number(saved.observed_at)>Number(old.observed_at));
        assert.equal(saved.recover_after,old.recover_after);
        assert.equal(saved.written_in,null);
        assert.equal(saved.ticket,null);
      }

      // A fresh issuer may neither infer a clean result from the replacement
      // nor use the lost reply to perform a second observation.
      const verifier = await resumeRedirectBudget(db);
      assert.equal(await verifier.confirmRedirect(command),false);
      assert.equal(await verifier.confirmRedirect(next),false);
      assert.equal(await gateway.renewRedirect(renewal,verifier),false);
      assert.deepEqual(await persisted(db,renewal),saved);
      assert.equal(gateway.connections,2);
      assert.deepEqual(gateway.received.map(r => [r.method,r.url]),[['GET','/offer'],['GET','/offer']]);
      const {rows} = await db.query(`
        SELECT reservations AS used,
          (SELECT sum(used)::int FROM advertising_observation_private.account_usage) AS attributed,
          (SELECT count(*)::int FROM advertising_observation_private.usage_events) AS observations,
          (SELECT count(*)::int FROM advertising_observation_private.fixture_recheck) AS rechecks,
          (SELECT count(*)::int FROM advertising_link_safety_private.jobs WHERE destination_sha256=$1) AS direct
        FROM advertising_link_safety_private.lookup_budget WHERE singleton
      `,[targetHash]);
      assert.deepEqual(rows,[{used:3,attributed:3,observations:2,rechecks:0,direct:0}]);
    });
}

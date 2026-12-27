import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {admin,invoke,readLink} from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation,observationDatabase} from '../sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {openFixtureGateway} from './gateway.mjs';
import {redirectBudget} from './redirectBudget.mjs';
import {targetHash} from './redirectProvider.mjs';

export const policyVersion = 'web-risk-lookup-v1';

export async function observe(t,late,{saveWarning=false}={}) {
  const db = await observationDatabase();
  t.after(() => db.close());
  const gateway = await openFixtureGateway();
  t.after(() => gateway.close());
  gateway.serve('sameOrigin');
  // The only saved destination is /offer. The local HTTPS origin must
  // witness /final on that exact connection before recovery is possible.
  const args = await approvedObservation(db,fixture.first);
  const [, ,reviewId,reviewVersion,draftRevision,checkId] = args;
  const binding = {reviewId,reviewVersion,draftRevision,checkId};
  const budget = await redirectBudget(db);

  // A sequence proves that the failed write was actually reached even
  // though the transaction rolls back. There is no /final job to update.
  if (!saveWarning) await db.exec(`
    CREATE SEQUENCE advertising_observation_private.skipped_warning;
    CREATE FUNCTION advertising_observation_private.skip_warning() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF NEW.revoked THEN
          PERFORM nextval('advertising_observation_private.skipped_warning');
          RETURN NULL;
        END IF;
        RETURN NEW;
      END $$;
    CREATE TRIGGER skip_warning BEFORE UPDATE ON advertising_observation_private.fixture_redirect
      FOR EACH ROW EXECUTE FUNCTION advertising_observation_private.skip_warning();
  `);
  const lookups = [];
  let proof, reads = 0, warningUntil;
  function warning() {
    const result = fixture.threat(Date.now());
    if (saveWarning) result.expiresAt = result.checkedAt+180000;
    warningUntil = result.expiresAt;
    return result;
  }
  const provider = {
    async check(request) {
      lookups.push({...request});
      proof = {...request,policyVersion,result:late ? fixture.clear(Date.now()) : warning()};
      return proof;
    },
    async read(key) {
      if (key!==proof?.checkId) return null;
      return ++reads===4 ? {...proof,result:warning()} : proof;
    },
  };
  const client = await db.connect();
  try {
    const result = await gateway.observeRedirect(binding,{
      take:() => invoke(db,'observation_take',args,{client}),
      read:key => invoke(db,'observation_read',[...args,key],{client}),
    },{budget,provider});
    const reason = saveWarning ? 'threat_reported' : 'redirect_checks_required';
    assert.deepEqual(result,{reason:late ? 'authority_changed' : reason,
      redirectCount:1,publishable:false,canNavigate:false});
  } finally {await client.end();}
  assert.equal(lookups.length,1);
  assert.equal(reads,late ? 4 : 0);
  const redirectId = lookups[0].checkId;
  assert.deepEqual(lookups[0],{checkId:redirectId,fromCheckId:checkId,destinationUrl:fixture.next});
  const {rows} = await db.query(`
    SELECT parent_id,grant_id,revoked FROM advertising_observation_private.fixture_redirect WHERE check_id=$1
  `,[redirectId]);
  assert.equal(rows.length,1);
  const {parent_id:parent,grant_id:grant,revoked} = rows[0];
  assert.equal(revoked,saveWarning);
  assert.equal(Boolean(grant),late);
  if (late) assert.equal(await budget.active(parent,redirectId,grant),false);
  if (!saveWarning) {
    const attempts = await db.query(
      'SELECT is_called,last_value::int AS skipped FROM advertising_observation_private.skipped_warning');
    assert.deepEqual(attempts.rows,[{is_called:true,skipped:1}]);
    await db.exec('DROP TRIGGER skip_warning ON advertising_observation_private.fixture_redirect');
  }
  const deleted = await db.query(
    'DELETE FROM advertising_observation_private.reservations WHERE reservation_id=$1 RETURNING binding',[parent]);
  assert.equal(deleted.rowCount,1);
  const command = {...admin,...binding,redirectId,requestId:randomUUID()};
  return {db,gateway,command,parent,grant,args,warningUntil,sourceBinding:deleted.rows[0].binding};
}

export async function verify(db,gateway,command,used,held) {
  assert.equal(gateway.connections,1);
  assert.deepEqual(gateway.received.map(r => [r.method,r.url]),[['GET','/offer']]);
  const {rows} = await db.query(`
    SELECT reservations AS used,
      (SELECT sum(used)::int FROM advertising_observation_private.account_usage) AS attributed,
      (SELECT count(*)::int FROM advertising_link_safety_private.jobs WHERE destination_sha256=$1) AS direct,
      (SELECT count(*)::int FROM advertising_observation_private.destination_hold WHERE destination_sha256=$1) AS held
    FROM advertising_link_safety_private.lookup_budget WHERE singleton
  `,[targetHash]);
  assert.deepEqual(rows,[{used,attributed:used,direct:0,held:Number(held)}]);
  const review = {id:command.reviewId,version:command.reviewVersion};
  const {check} = await readLink(db,review);
  assert.equal(check.id,command.checkId);
  assert.equal(check.result.verdict,'no_known_threats');
}

export async function elapse(db) {
  // Simulate only expiry of the admission gates, without touching the
  // trusted witness, the source check, or the database/system clocks.
  const window = await db.query(
    'DELETE FROM advertising_observation_private.lookup_window WHERE destination_sha256=$1',[targetHash]);
  assert.equal(window.rowCount,1);
  const hold = await db.query(
    'UPDATE advertising_observation_private.destination_hold SET recover_after=1 WHERE destination_sha256=$1',
    [targetHash]);
  assert.equal(hold.rowCount,1);
}

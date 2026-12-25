import test from 'node:test';
import assert from 'node:assert/strict';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {targetHash} from './redirectProvider.mjs';
import {observe,verify,elapse,policyVersion} from './redirectRecoveryFixture.mjs';

test('a witnessed redirect recheck shares both budgets and provider pause, and requires a durable result',
  {timeout:30000},async t => {
    const {db,gateway,command} = await observe(t,false);
    await elapse(db);
    const slots = await resumeRedirectBudget(db);
    const calls = [];
    const provider = {
      async check(request) {
        calls.push(request);
        return {...request,policyVersion,result:fixture.clear(Date.now())};
      },
    };

    // Keep the witness, administrator and request fixed. Each rejected
    // admission must leave all three available for the final positive control.
    async function denied(reason,used) {
      assert.equal(await slots.recheckRedirect(command,provider),false,reason);
      assert.equal(calls.length,0,reason);
      assert.equal(await slots.confirmRedirect(command),false,reason);
      await verify(db,gateway,command,used,true);
      const {rows} = await db.query(`
        SELECT (SELECT count(*)::int FROM advertising_observation_private.fixture_recheck) AS checks,
          (SELECT count(*)::int FROM advertising_observation_private.lookup_window
           WHERE destination_sha256=$1) AS windows
      `,[targetHash]);
      assert.deepEqual(rows,[{checks:0,windows:0}],reason);
    }

    // The source check and original hop both belong to this administrator.
    await db.exec(`
      UPDATE advertising_observation_private.account_usage SET used=20;
      UPDATE advertising_link_safety_private.lookup_budget SET reservations=20;
    `);
    await denied('administrator at daily limit',20);

    // Leave room for the actor, but fill all other global capacity.
    await db.exec(`
      UPDATE advertising_observation_private.account_usage SET used=2;
      INSERT INTO advertising_observation_private.account_usage(bucket,used)
        SELECT advertising_observation_private.usage_key(salt,'other-accounts',n::text),
          CASE WHEN n=25 THEN 18 ELSE 20 END
        FROM advertising_observation_private.account_day CROSS JOIN generate_series(1,25) n;
      UPDATE advertising_link_safety_private.lookup_budget SET reservations=500;
    `);
    await denied('global daily limit',500);
    await db.exec(`
      DELETE FROM advertising_observation_private.account_usage WHERE used IN (18,20);
      UPDATE advertising_link_safety_private.lookup_budget SET reservations=2;
    `);

    for (const hook of ['fixture_recheck_charge','z_account_charge']) {
      const alter = 'ALTER TABLE advertising_observation_private.fixture_recheck ';
      await db.exec(alter+'DISABLE TRIGGER '+hook);
      await denied('disabled '+hook,2);
      await db.exec(alter+'ENABLE TRIGGER '+hook);
    }

    await db.exec(`SELECT advertising_link_safety_private.backoff(
      floor(extract(epoch FROM clock_timestamp())*1000)::bigint,60000)`);
    await denied('shared provider pause',2);
    await db.exec('UPDATE advertising_link_safety_private.provider_state SET blocked_until=0');

    // A non-transactional sequence proves the provider's clear write was
    // actually attempted, even when the settlement itself rolls back.
    await db.exec(`
      CREATE SEQUENCE advertising_observation_private.skipped_clear;
      CREATE FUNCTION advertising_observation_private.skip_clear() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
          PERFORM nextval('advertising_observation_private.skipped_clear');
          RETURN NULL;
        END $$;
      CREATE TRIGGER skip_clear BEFORE UPDATE ON advertising_observation_private.fixture_recheck
        FOR EACH ROW WHEN (NEW.state='clear')
        EXECUTE FUNCTION advertising_observation_private.skip_clear();
    `);
    assert.equal(await slots.recheckRedirect(command,provider),false);
    assert.equal(calls.length,1);
    assert.equal(calls[0].destinationUrl,fixture.next);
    const skipped = await db.query(`
      SELECT is_called,last_value::int AS attempts FROM advertising_observation_private.skipped_clear
    `);
    assert.deepEqual(skipped.rows,[{is_called:true,attempts:1}]);
    const verifier = await resumeRedirectBudget(db);
    assert.equal(await verifier.confirmRedirect(command),false);
    await verify(db,gateway,command,3,true);
  });

// Private admission and failure boundaries. Real local PostgreSQL only.
// No resolvers, websites, hosted services or permanent roles are used.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ids, invoke} from '../../advertising-review-hardening/sql/fixture.mjs';
import {approvedObservation, observationDatabase} from './fixture.mjs';

const schema = 'advertising_observation_private';
const usage = schema + '.usage_events';
const clock = schema + '.clock_state';
const first = async (db,sql,args=[]) => (await db.query(sql,args)).rows[0];
const take = (db,args) => invoke(db,'observation_take',args);
const counts = db => first(db,`SELECT
  (SELECT count(*)::int FROM ${schema}.reservations) AS grants,
  (SELECT count(*)::int FROM ${usage}) AS receipts,
  (SELECT event_count FROM ${clock}) AS tracked,
  (SELECT reservations FROM advertising_link_safety_private.lookup_budget) AS lookups`);
const clean = {grants:0,receipts:0,tracked:0,lookups:1};
function check(name, run) {
  test(name,{timeout:30000},async () => {
    const db = await observationDatabase();
    try {await run(db);} finally {await db.close();}
  });
}
const ad = (db,url='https://shop.example.com/one?product=blue') => approvedObservation(db,url);

check('only a canonical DNS host contributes to a bucket, independently of the original path', async db=>{
  const host = async value => (await first(db,'SELECT '+schema+'.quota_host($1) AS host',[value])).host;
  for (const value of ['HTTPS://Shop.Example.com','https://shop.example.com:443/a?b=1#c',
    'https://shop.example.com?campaign=two','https://shop.example.com#new',
    'https://shop.example.com/õun']) assert.equal(await host(value),'shop.example.com');
  assert.equal(await host('https://XN--BCHER-KVA.example.com/'),'xn--bcher-kva.example.com');
  assert.equal(await host('https://other.example.com/'),'other.example.com');
  for (const value of [null,'','https://','https://.example.com','https://a..example.com',
    'https://shop.example.com.','https://shop.example.com:0443','https://shop.example.com:8443/',
    'https://a@example.com','https://local.test','http://shop.example.com','https://127.0.0.1',
    'https://bücher.example.com','https://shop。example.com','https://%73hop.example.com',
    'https://shop.example.com\\other','https://'+ 'a'.repeat(64)+'.example.com'])
    assert.equal(await host(value),null);
  const args = await ad(db,'https://bücher.example.com/');
  assert.equal(await take(db,args),null);
  assert.deepEqual(await counts(db),clean);
});

check('receipts store only bounded binary keys and time, with no cascade or client grants',async db=>{
  const args = await ad(db);
  assert.ok(await take(db,args));
  const row = await first(db,'SELECT * FROM '+usage);
  assert.deepEqual(Object.keys(row).sort(),['check_key','host_key','issued_at','owner_key']);
  for (const key of [row.check_key,row.owner_key,row.host_key]) {
    assert.ok(Buffer.isBuffer(key));
    assert.equal(key.length,32);
  }
  const owner = await first(db,`SELECT ${schema}.usage_key(salt,'owner',$1) AS key FROM ${clock}`,[ids.user]);
  assert.deepEqual(row.owner_key,owner.key);
  for (const table of [usage,clock]) {
    assert.deepEqual(await first(db,`SELECT relrowsecurity AS rls,
      EXISTS(SELECT FROM pg_constraint WHERE conrelid=c.oid AND contype='f') AS fk
      FROM pg_class c WHERE oid=$1::regclass`,[table]),{rls:true,fk:false});
    for (const role of ['anon','authenticated','service_role']) {
      const flags = await first(db,`SELECT has_table_privilege($1::name,$2::text,
        'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AS granted`,[role,table]);
      assert.equal(flags.granted,false);
    }
  }
});

check('suppressed event or clock writes roll back the entire grant, with no half-charged result',async db=>{
  const args = await ad(db);
  await db.exec(`CREATE FUNCTION ${schema}.skip_fixture() RETURNS trigger LANGUAGE plpgsql
    AS $test$ BEGIN RETURN NULL; END; $test$;`);
  for (const [table,action] of [[usage,'INSERT'],[clock,'UPDATE']]) {
    await db.exec(`CREATE TRIGGER skip_write BEFORE ${action} ON ${table}
      FOR EACH ROW EXECUTE FUNCTION ${schema}.skip_fixture()`);
    await assert.rejects(take(db,args),{code:'55000',message:'AD_OBSERVATION_UNAVAILABLE'});
    assert.deepEqual(await counts(db),clean);
    await db.exec('DROP TRIGGER skip_write ON '+table);
  }
  assert.ok(await take(db,args));
  assert.deepEqual(await counts(db),{grants:1,receipts:1,tracked:1,lookups:1});
});

check('a missing gate, lost history, mismatched watermark or future time cannot grant',async db=>{
  const args = await ad(db);
  await db.exec(`INSERT INTO ${usage}(check_key,owner_key,host_key,issued_at) VALUES
    (sha256(uuid_send(gen_random_uuid())),sha256(uuid_send(gen_random_uuid())),
     sha256(uuid_send(gen_random_uuid())),clock_timestamp()+interval '1 hour');
    UPDATE ${clock} SET last_issued_at=(SELECT issued_at FROM ${usage}),event_count=1`);
  assert.equal(await take(db,args),null);
  await db.exec(`UPDATE ${clock} SET last_issued_at=clock_timestamp()-interval '2 hours';
    UPDATE ${usage} SET issued_at=clock_timestamp()-interval '1 hour'`);
  assert.equal(await take(db,args),null);
  await db.exec('DELETE FROM '+usage);
  assert.equal(await take(db,args),null);
  await db.exec('DELETE FROM '+clock);
  assert.equal(await take(db,args),null);
  assert.deepEqual(await counts(db),{...clean,tracked:null});
});

check('a read requires its receipt, and removing a reservation cannot replay a charged job',async db=>{
  const args = await ad(db);
  const grant = await take(db,args);
  const read = () => invoke(db,'observation_read',[...args,grant.reservationId]);
  assert.deepEqual(await read(),grant);
  await db.exec(`CREATE TEMP TABLE saved AS TABLE ${usage}; DELETE FROM ${usage}`);
  assert.equal(await read(),null);
  await db.exec(`INSERT INTO ${usage} SELECT * FROM pg_temp.saved;
    DELETE FROM ${schema}.reservations;
    UPDATE ${usage} SET issued_at=clock_timestamp()-interval '6 minutes';
    UPDATE ${clock} SET last_issued_at=(SELECT issued_at FROM ${usage})`);
  assert.equal(await take(db,args),null);
  assert.deepEqual(await counts(db),{grants:0,receipts:1,tracked:1,lookups:1});
});

check('a lease already expired at the final projection rolls back its usage event',async db=>{
  const args = await ad(db);
  // Move only the fixture lease into the past at insert time. This simulates
  // the final projection detecting expiry, without wall-clock sleeps.
  await db.exec(`CREATE FUNCTION ${schema}.expire_fixture() RETURNS trigger LANGUAGE plpgsql
    AS $test$ BEGIN
      NEW.issued_at := NEW.issued_at - interval '90 seconds';
      NEW.expires_at := NEW.expires_at - interval '90 seconds';
      RETURN NEW;
    END; $test$;
    CREATE TRIGGER expire_grant BEFORE INSERT ON ${schema}.reservations
    FOR EACH ROW EXECUTE FUNCTION ${schema}.expire_fixture()`);
  await assert.rejects(take(db,args),{code:'55000',message:'AD_OBSERVATION_UNAVAILABLE'});
  assert.deepEqual(await counts(db),clean);
});

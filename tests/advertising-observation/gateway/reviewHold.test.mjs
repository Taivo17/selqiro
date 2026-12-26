import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import {admin,ids,U,fields,readyDraft,submitV2,decideV2} from '../../advertising-review-hardening/sql/fixture.mjs';
import {pairedFixture} from './pairedFixture.mjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';

const bounded = {timeout:30000};
const query = 'SELECT public.observation_read_review_hold($1,$2,$3,$4,$5) AS result';

// Use a fresh backend each time. Losing a reply cannot leave a session,
// an operation or a write behind. No JS filtering of the raw SQL result.
async function read(db,args,{jwt='service_role',enabled='on',isolation='READ COMMITTED READ ONLY'}={}) {
  assert.ok(['READ COMMITTED READ ONLY','REPEATABLE READ READ ONLY','READ COMMITTED READ WRITE'].includes(isolation));
  const client = await db.connect();
  try {
    await client.query('BEGIN ISOLATION LEVEL '+isolation);
    await client.query('SET LOCAL ROLE service_role');
    await client.query("SELECT set_config('request.jwt.claim.role',$1,true),set_config('fixture.lookup_enabled',$2,true)",
      [jwt,enabled]);
    const {rows} = await client.query(query,args);
    return rows[0].result;
  } finally {await client.end();}
}

function check(result,reference) {
  assert.deepEqual(Object.keys(result).sort(),['reference','status']);
  assert.equal(result.reference,reference);
  assert.deepEqual(result.status,{blocked:true,canNavigate:false,publishable:false,
    reason:'unverified',next:'recheck',gate:null,retryAt:null,asOf:result.status.asOf});
  assert.ok(Number.isSafeInteger(result.status.asOf));
}

async function evidence(db) {
  return (await db.query(`
    SELECT reservations AS used,
      ARRAY(SELECT destination_sha256||':'||xmin::text FROM advertising_observation_private.destination_hold
            ORDER BY destination_sha256) AS held,
      (SELECT count(*)::int FROM advertising_observation_private.fixture_recheck) AS rechecks,
      (SELECT count(*)::int FROM advertising_observation_private.confirmation_receipt) AS receipts
    FROM advertising_link_safety_private.lookup_budget WHERE singleton
  `)).rows[0];
}

test('review-scoped status survives a lost reply and never falls back to another ad',bounded,async t => {
  const {db,first,second} = await pairedFixture(t);
  const a = first.args.slice(0,5), b = second.args.slice(0,5);
  const before = await evidence(db);
  assert.equal(before.held.length,2);
  assert.equal(before.used,2);
  await read(db,a); // Discard the first result before it reaches the view.
  await resumeRedirectBudget(db);
  check(await read(db,b),second.reference);
  check(await read(db,a),first.reference);
  for (const index of [2,3,4]) {
    assert.equal(await read(db,a.with(index,b[index])),null);
    assert.equal(await read(db,a.with(index,null)),null);
  }
  assert.deepEqual(await evidence(db),before);
  await db.query('DELETE FROM advertising_link_safety_private.jobs WHERE id=$1',[first.command.checkId]);
  assert.equal(await read(db,a),null);
  check(await read(db,b),second.reference);
  assert.deepEqual(await evidence(db),before);
});

test('another approved review at the exact same initial URL cannot see the witnessed case',bounded,async t => {
  const {db,first} = await pairedFixture(t);
  const draft = await readyDraft(db,{user:ids.memberUser,identity:U(104),
    creative:fields({destinationUrl:first.sourceUrl})});
  const pending = (await submitV2(db,draft)).review;
  const {review} = await decideV2(db,pending);
  assert.equal(review.status,'approved');
  const before = await evidence(db);
  assert.equal(await read(db,[admin.user,admin.identity,review.id,review.version,draft.revision]),null);
  check(await read(db,first.args.slice(0,5)),first.reference);
  assert.deepEqual(await evidence(db),before);
});

test('every read revalidates the service, active reviewer, approved version and read-only snapshot',bounded,async t => {
  const {db,first} = await pairedFixture(t);
  const args = first.args.slice(0,5);
  const {rows} = await db.query(`
    SELECT provolatile,prosecdef,proargnames,
      has_function_privilege('service_role',oid,'execute') AS service,
      has_function_privilege('authenticated',oid,'execute') AS authenticated,
      has_function_privilege('anon',oid,'execute') AS anon
    FROM pg_proc WHERE oid='public.observation_read_review_hold(uuid,uuid,uuid,uuid,uuid)'::regprocedure
  `);
  assert.deepEqual(rows,[{provolatile:'s',prosecdef:true,proargnames:['actor','ident','review','expected','revision'],
    service:true,authenticated:false,anon:false}]);
  check(await read(db,args),first.reference);
  await assert.rejects(read(db,args,{jwt:'authenticated'}),{code:'42501'});
  for (const options of [{enabled:'off'},{isolation:'READ COMMITTED READ WRITE'},{isolation:'REPEATABLE READ READ ONLY'}])
    assert.equal(await read(db,args,options),null);
  await db.query('INSERT INTO public.admin_users VALUES($1,true)',[ids.businessUser]);
  assert.equal(await read(db,[ids.businessUser,ids.businessIdentity,...args.slice(2)]),null);
  assert.equal(await read(db,args.with(1,ids.identity)),null);
  await db.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[admin.user]);
  assert.equal(await read(db,args),null);
  await db.query('UPDATE public.admin_users SET is_active=true WHERE user_id=$1',[admin.user]);
  check(await read(db,args),first.reference);
  const changed = randomUUID();
  await db.query('UPDATE advertising_review_private.reviews SET version=$1 WHERE id=$2',[changed,args[2]]);
  assert.equal(await read(db,args),null);
  assert.equal(await read(db,args.with(3,changed)),null);
});

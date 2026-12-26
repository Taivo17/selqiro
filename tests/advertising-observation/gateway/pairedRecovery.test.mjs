import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import helpers from '../../helpers/jobs-public-loader.cjs';
import {admin} from '../../advertising-review-hardening/sql/fixture.mjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {policyVersion} from './redirectRecoveryFixture.mjs';
import {pairedFixture} from './pairedFixture.mjs';

const load = helpers.loader();
const {createPairedReview,isCasePair,pairedLookup} =
  load('src/features/advertising-observation/model/pairedRecovery.ts');
const bounded = {timeout:40000};

function sessionTab() {
  const values = new Map();
  return {values,getItem:key => values.get(key) ?? null,
    setItem:(key,value) => values.set(key,value),removeItem:key => values.delete(key)};
}

async function setup(t,verdict=() => fixture.clear(Date.now())) {
  const {db,first,second} = await pairedFixture(t);
  const calls = [];
  const provider = {async check(request) {
    calls.push(request);
    return {...request,policyVersion,result:verdict(request)};
  }};
  const resume = async () => {
    const issuer = await resumeRedirectBudget(db);
    const cases = await issuer.recoveryCases(() => admin,provider);
    assert.ok(isCasePair(cases));
    return [first,second].map(({reference}) => cases.find(item => item.reference===reference));
  };
  const [a,b] = await resume();
  return {a,b,first,second,db,calls,resume};
}

async function evidence(db) {
  const {rows} = await db.query(`
    SELECT reservations AS used,
      (SELECT sum(used)::int FROM advertising_observation_private.account_usage) AS attributed,
      ARRAY(SELECT destination_sha256||':'||xmin::text FROM advertising_observation_private.destination_hold
        ORDER BY destination_sha256) AS held,
      ARRAY(SELECT scope_key||':'||xmin::text FROM advertising_observation_private.confirmation_receipt
        ORDER BY scope_key) AS receipts
    FROM advertising_link_safety_private.lookup_budget WHERE singleton
  `);
  assert.equal(rows.length,1);
  return rows[0];
}

function panel(store) {return {store,state:store.snapshot()};}

function watch(store,kind) {
  const notice = Promise.withResolvers();
  const close = store.subscribe(() => {
    if (store.snapshot().kind===kind) {
      close();
      notice.resolve(store.snapshot());
    }
  });
  return notice.promise;
}

async function recheck(stores) {
  await Promise.all(stores.map(store => store.refresh()));
  for (const store of stores) {
    assert.equal(store.snapshot().action,'recheck');
    store.ask();
  }
  await Promise.all(stores.map(store => store.submit()));
}

// Both confirmations actually commit in the same PG instance. Simulate
// dropping the two replies outside the transactions, then replace both
// the issuer and the UI. No proof or selector is reconstructed from order.
test('two lost replies restore independently in reverse order with a new block on B',bounded,async t => {
  const {db,a,b,first,second,resume,calls} = await setup(t);
  const tab = sessionTab();
  const commits = new Map();
  const stores = [a,b].map(item => createPairedReview({...item,async run(...args) {
    const response = await item.run(...args);
    if (!response.operationId) return response;
    commits.set(item.caseKey,response);
    throw Error('reply_lost');
  }},tab));
  const stop = stores.map(store => store.mount());
  t.after(() => stop.forEach(close => close()));
  await recheck(stores);
  assert.deepEqual(calls.map(c => c.destinationUrl).sort(),[first.redirectUrl,second.redirectUrl].sort());
  assert.equal((await evidence(db)).held.length,2);
  for (const store of stores) {
    assert.equal(store.snapshot().action,'confirm');
    assert.equal(store.snapshot().snapshot.status.blocked,true);
    store.ask();
  }
  await Promise.all(stores.map(store => store.submit()));
  for (const store of stores) assert.equal(store.snapshot().kind,'uncertain');
  assert.equal(commits.size,2);
  assert.equal(tab.values.size,2);
  for (const {caseKey} of [a,b]) {
    const {value,operationId} = commits.get(caseKey);
    assert.equal(value,true);
    assert.equal(JSON.parse(tab.getItem('selqiro:confirmation:v1:'+caseKey)).operationId,operationId);
  }
  stop.splice(0).forEach(close => close());
  assert.deepEqual((await evidence(db)).held,[]);
  await db.query(`
    INSERT INTO advertising_observation_private.destination_hold(destination_sha256,ticket,recover_after)
    VALUES($1,sha256(uuid_send(gen_random_uuid())),1)
  `,[second.targetHash]);
  const before = await evidence(db);
  assert.equal(before.held.length,1);
  assert.equal(before.receipts.length,2);
  assert.equal(before.used,4);
  assert.equal(before.attributed,4);

  const resumed = await resume();
  const id = commits.get(a.caseKey).operationId;
  for (const bad of [id,null,{},[id],{operationId:id,caseKey:b.caseKey},{operationId:id,action:'confirm'}]) {
    const reply = await resumed[0].check(bad,new AbortController().signal);
    assert.deepEqual(reply,{caseKey:a.caseKey,value:null});
  }
  assert.deepEqual(resumed.map(item => item.caseKey),[a.caseKey,b.caseKey]);
  const heldA = Promise.withResolvers(),releaseA = Promise.withResolvers();
  const reads = [];
  const [slow,fast] = resumed.map(item => {
    const store = createPairedReview({...item,async check(input,signal) {
      reads.push([item.caseKey,input.operationId]);
      const result = await item.check(input,signal);
      if (item.caseKey===a.caseKey) {
        heldA.resolve();
        await releaseA.promise;
      }
      return result;
    }},tab);
    t.after(store.mount());
    return store;
  });
  assert.deepEqual(reads,[]);
  const gotA = watch(slow,'receipt'),gotB = watch(fast,'receipt');
  const lookup = pairedLookup(panel(slow),panel(fast));
  lookup();
  lookup(); // a repeated click on the same render cannot start another read
  assert.deepEqual(reads,[a,b].map(item => [item.caseKey,commits.get(item.caseKey).operationId]));
  await heldA.promise;
  const blocked = await gotB;
  assert.equal(blocked.outcome,'reblocked');
  assert.equal(slow.snapshot().kind,'checkingResult');
  assert.equal(tab.values.size,1);
  assert.ok(tab.getItem('selqiro:confirmation:v1:'+a.caseKey));
  assert.deepEqual(await evidence(db),before);
  releaseA.resolve();
  assert.equal((await gotA).outcome,'removed');
  assert.equal(fast.snapshot(),blocked);
  assert.equal(tab.values.size,0);
  assert.equal(calls.length,2);
  assert.deepEqual(await evidence(db),before);
});

test('a late successful confirmation cannot change a different threat or its row version',bounded,async t => {
  const {db,a,b,second,calls} = await setup(t,request =>
    request.destinationUrl.includes('store.example.com') ? fixture.threat(Date.now()) : fixture.clear(Date.now()));
  const tab = sessionTab();
  const committed = Promise.withResolvers(),release = Promise.withResolvers();
  const firstView = createPairedReview({...a,async run(...args) {
    const result = await a.run(...args);
    if (result.operationId) {
      committed.resolve(result.value);
      await release.promise;
    }
    return result;
  }},tab);
  const secondView = createPairedReview(b,tab);
  t.after(firstView.mount());
  t.after(secondView.mount());
  await recheck([firstView,secondView]);
  assert.equal(firstView.snapshot().action,'confirm');
  assert.equal(secondView.snapshot().action,null);
  assert.equal(secondView.snapshot().snapshot.status.reason,'threat');
  const rowB = (await evidence(db)).held.filter(row => row.startsWith(second.targetHash+':'));
  assert.equal(rowB.length,1);
  firstView.ask();
  const pending = firstView.submit();
  assert.equal(await committed.promise,true);
  await secondView.refresh();
  const hazard = secondView.snapshot();
  assert.equal(hazard.snapshot.status.blocked,true);
  assert.equal(hazard.action,null);
  assert.equal(hazard.snapshot.reference,second.reference);
  assert.deepEqual((await evidence(db)).held,rowB);
  release.resolve();
  await pending;
  assert.equal(firstView.snapshot().kind,'confirmed');
  assert.equal(secondView.snapshot(),hazard);
  assert.deepEqual((await evidence(db)).held,rowB);
  assert.equal(calls.length,2);
});

test('concurrent use of one operation ID commits for exactly one case and rolls back its sibling',bounded,async t => {
  const {db,a,b,calls} = await setup(t);
  const signal = new AbortController().signal;
  const cases = [a,b];
  const operationId = randomUUID();
  const requests = await Promise.all(cases.map(async item => {
    const start = await item.read(signal);
    assert.equal((await item.run(start.value.action,signal)).value,true);
    return (await item.read(signal)).value.action;
  }));
  const before = await evidence(db);
  const replies = await Promise.all(cases.map((item,i) => item.run(requests[i],signal,operationId)));
  assert.equal(replies.filter(result => result.value).length,1);
  const after = await evidence(db);
  assert.equal(after.held.length,1);
  assert.ok(before.held.includes(after.held[0]));
  assert.equal(after.receipts.length,1);
  for (const [i,item] of cases.entries()) {
    const result = await item.check({operationId},signal);
    const review = await item.read(signal);
    if (replies[i].value) {
      assert.equal(result.value.outcome,'removed');
      assert.equal(review.value,null);
    } else {
      assert.equal(result.value,null);
      assert.equal(review.value.record.status.blocked,true);
    }
  }
  assert.deepEqual(await evidence(db),after);
  assert.equal(calls.length,2);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import helpers from '../../helpers/jobs-public-loader.cjs';
import runtime from '../../publication-followup-v1/client-render-runtime.cjs';

const load = helpers.loader();
const root = 'src/features/advertising-observation/';
const {React,renderToStaticMarkup} = runtime;
const {RedirectCaseReview,RedirectReviewView} = load(root+'components/RedirectCaseReview.tsx');
const {createReviewStore} = load(root+'model/reviewStore.ts');
const recheck = {kind:'recheck',issuedAt:Date.now(),proof:'a'.repeat(64)};
const confirm = {kind:'confirm',issuedAt:recheck.issuedAt+500,proof:'b'.repeat(64)};
const reference = 'FE327ACED904';
const flush = () => new Promise(resolve => setImmediate(resolve));

function response(action,extra={}) {
  const status = {asOf:action.issuedAt,blocked:true,canNavigate:false,publishable:false,
    reason:action.kind==='confirm' ? 'clear_recorded' : 'unverified',next:action.kind,gate:null,retryAt:null,...extra};
  return {record:{reference,status},action};
}

function render(store,language='et') {
  const state = store.snapshot();
  const view = renderToStaticMarkup(React.createElement(RedirectReviewView,
    {state,onFind:store.refresh,onAsk:store.ask,onCancel:store.cancel,onSubmit:store.submit,onCheck:store.checkResult,language}));
  for (const secret of [recheck.proof,confirm.proof,'proof','private-error','private-profile']) {
    assert.ok(!JSON.stringify(state).includes(secret));
    assert.ok(!view.includes(secret));
  }
  assert.doesNotMatch(view,/<a |<form|<input|href=|https?:|example\.com/i);
  if (!['ready','prompt'].includes(state.kind)) assert.ok(!view.includes(reference));
  return view;
}

test('recheck and release each require a deliberate and separate confirmation',async t => {
  const replies = [response(recheck),response(confirm)];
  const calls = [];
  const read = async () => {calls.push('read');return replies.shift();};
  const run = async (action,signal) => {
    assert.equal(signal.aborted,false);
    calls.push(action);
    return true;
  };
  const store = createReviewStore(read,run);
  const initial = renderToStaticMarkup(React.createElement(RedirectCaseReview,
    {scopeKey:'private-profile',read,run}));
  assert.equal(initial,render(store));
  assert.match(initial,/Leia blokeeritud juhtum/);
  t.after(store.mount());
  assert.deepEqual(calls,[]);
  await store.refresh();
  assert.match(render(store),/Alusta järelkontrolli/);
  assert.match(render(store,'en'),/Start follow-up check/);
  await store.submit();
  store.ask();
  assert.match(render(store),/Kas alustada sõltumatut järelkontrolli/);
  const cancelled = store.snapshot();
  store.cancel();
  store.ask();
  await store.submit(cancelled);
  assert.deepEqual(calls,['read']);
  const prompt = store.snapshot();
  const first = store.submit(prompt);
  assert.match(render(store),/järelkontroll on pooleli/);
  await Promise.all([store.refresh(),store.submit(),first]);
  assert.deepEqual(calls,['read',recheck,'read']);
  assert.match(render(store),/Blokeeritud/);
  assert.match(render(store),/Salvestatud tulemus ootab kinnitamist/);
  assert.match(render(store),/Kinnita tulemus/);
  assert.doesNotMatch(render(store),/Kinnita ja eemalda/);
  await store.submit();
  store.ask();
  assert.match(render(store,'en'),/Confirm and remove block/);
  assert.match(render(store),/Kinnita ja eemalda blokeering/);
  await store.submit(prompt);
  assert.deepEqual(calls,['read',recheck,'read']);
  await Promise.all([store.submit(),store.submit()]);
  assert.deepEqual(calls,['read',recheck,'read',confirm]);
  assert.equal(store.snapshot().kind,'confirmed');
  assert.match(render(store),/Linki ei avatud ega reklaami avaldatud/);
  assert.doesNotMatch(render(store),/<button/);
});

test('a failed or uncertain recheck only reads back the server result and never releases the case',async () => {
  for (const throws of [false,true]) {
    const held = response(recheck,{reason:'threat',next:'wait',gate:'window',retryAt:recheck.issuedAt+30000});
    held.action = null;
    let reads = 0,runs = 0;
    const store = createReviewStore(async () => ++reads===1 ? response(recheck) : held,async () => {
      runs++;
      if (throws) throw Error('private-error');
      return false;
    });
    const close = store.mount();
    try {
      await store.refresh();
      store.ask();
      await store.submit();
      assert.match(render(store),/Järelkontroll tuvastas sihtaadressil ohu/);
      assert.match(render(store),/Blokeeritud/);
      assert.doesNotMatch(render(store),/Alusta järelkontrolli|Kinnita tulemus/);
      store.ask();
      await store.submit();
      assert.deepEqual([reads,runs],[2,1]);
    } finally {close();}
  }
});

test('failed confirmation needs an explicit refresh and cannot use the old prompt',async () => {
  for (const throws of [false,true]) {
    let reads = 0,runs = 0;
    const store = createReviewStore(async () => ++reads===1 ? response(confirm) : null,async () => {
      runs++;
      if (throws) throw Error('private-error');
      return false;
    });
    const close = store.mount();
    try {
      await store.refresh();
      store.ask();
      await store.submit();
      assert.equal(store.snapshot().kind,'uncertain');
      assert.match(render(store),/Kinnituse tulemus jäi ebaselgeks/);
      store.ask();
      await store.submit();
      assert.deepEqual([reads,runs],[1,1]);
      await store.refresh();
      assert.equal(store.snapshot().kind,'unavailable');
      assert.deepEqual([reads,runs],[2,1]);
    } finally {close();}
  }
});

test('mismatched commands and a different case on readback never enable a write',async () => {
  const original = response(recheck);
  const waiting = response(recheck,{reason:'expired',next:'wait',gate:'source',retryAt:recheck.issuedAt+10000});
  for (const invalid of [waiting,{...original,action:{...confirm,issuedAt:recheck.issuedAt}},
    {...original,action:{...recheck,issuedAt:confirm.issuedAt}},{...original,action:{...recheck,proof:'broken'}}]) {
    let runs = 0;
    const store = createReviewStore(async () => invalid,async () => {runs++;return true;});
    const close = store.mount();
    await store.refresh();
    store.ask();
    await store.submit();
    assert.equal(runs,0);
    assert.doesNotMatch(render(store),/Alusta järelkontrolli|Kinnita tulemus/);
    close();
  }
  let reads = 0;
  const swapped = response(confirm);
  swapped.record.reference = '112233AABBCC';
  const store = createReviewStore(async () => ++reads===1 ? original : swapped,async () => true);
  const close = store.mount();
  await store.refresh();
  store.ask();
  await store.submit();
  assert.equal(store.snapshot().kind,'unavailable');
  assert.ok(!render(store).includes(swapped.record.reference));
  close();
});

test('expiry withdraws the prompt and profile changes abort active work without carrying over the result',async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  let reads = 0,runs = 0,signal;
  const late = helpers.deferred();
  const store = createReviewStore(async () => {reads++;return response(recheck);},async (_,s) => {
    signal = s;
    runs++;
    return late.promise;
  });
  const close = store.mount();
  await store.refresh();
  store.ask();
  t.mock.timers.tick(60000);
  assert.equal(store.snapshot().kind,'stale');
  await store.submit();
  assert.equal(runs,0);
  await store.refresh();
  store.ask();
  const submitted = store.submit();
  close();
  assert.equal(signal.aborted,true);
  t.after(store.mount());
  late.resolve(true);
  await submitted;
  assert.equal(store.snapshot().kind,'idle');
  assert.deepEqual([reads,runs],[2,1]);
});

test('a wait that expires before the response arrives needs an explicit refresh',async t => {
  const held = response(recheck,{reason:'threat',next:'wait',gate:'window',retryAt:recheck.issuedAt+500});
  held.action = null;
  let elapsed = 0;
  t.mock.method(performance,'now',() => elapsed);
  const store = createReviewStore(async () => { elapsed += 1000; return held; },async () => false);
  t.after(store.mount());
  await store.refresh();
  assert.equal(store.snapshot().kind,'stale');
  assert.match(render(store),/Värskenda olekut/);
});

test('timeout ignores a late write reply and never resends',async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  for (const action of [recheck,confirm]) {
    const late = helpers.deferred();
    let reads = 0,runs = 0,signal;
    const store = createReviewStore(async () => ++reads===1 ? response(action) : null,async (_,s) => {
      signal = s;
      runs++;
      return late.promise;
    });
    const close = store.mount();
    await store.refresh();
    store.ask();
    const submitted = store.submit();
    t.mock.timers.tick(12000);
    await submitted;
    assert.equal(signal.aborted,true);
    late.resolve(true);
    await flush();
    assert.equal(store.snapshot().kind,action===confirm ? 'uncertain' : 'unavailable');
    assert.equal(runs,1);
    assert.equal(reads,action===confirm ? 1 : 2);
    close();
  }
});

const {createConfirmationJournal} = load(root+'model/confirmationJournal.ts');
const scope = 'c'.repeat(64);

function tabStorage() {
  const values = new Map();
  return {values,getItem:key => values.get(key) ?? null,
    setItem:(key,value) => values.set(key,value),removeItem:key => values.delete(key)};
}

function receipt(operationId,outcome='removed') {
  const asOf = Date.now();
  return {operationId,outcome,confirmedAt:asOf-1000,asOf};
}

async function submitAndLose(store) {
  await store.refresh();
  store.ask();
  await store.submit();
  assert.equal(store.snapshot().kind,'uncertain');
  assert.match(render(store),/Kontrolli kinnituse tulemust/);
}

test('a lost confirmation remembers just its operation, then an explicit read proves a past removal',async t => {
  const tab = tabStorage();
  const calls = [];
  let key;
  const store = createReviewStore(async () => {calls.push('read');return response(confirm);},
    async (action,signal,id) => {
      calls.push(action.kind);
      key = id;
      // The pending operation is already in the tab when the write starts.
      const saved = JSON.parse([...tab.values.values()][0]);
      assert.equal(saved.operationId,key);
      assert.equal(signal.aborted,false);
      throw Error('reply_lost');
    },
    async (input,signal) => {
      calls.push('result');
      assert.deepEqual(input,{operationId:key});
      assert.equal(signal.aborted,false);
      return receipt(input.operationId);
    },createConfirmationJournal(scope,tab));
  t.after(store.mount());
  await submitAndLose(store);
  assert.match(key,/^[a-f0-9-]{36}$/);
  assert.deepEqual(calls,['read','confirm']);
  assert.equal(tab.values.size,1);
  const entry = JSON.parse([...tab.values.values()][0]);
  assert.deepEqual(Object.keys(entry).sort(),['expiresAt','operationId']);
  assert.equal(entry.operationId,key);
  assert.ok(entry.expiresAt>Date.now() && entry.expiresAt<=Date.now()+86400000);
  assert.doesNotMatch(JSON.stringify([...tab.values]),/private-profile|FE327ACED904|\bproof\b|b{64}/);
  const prompt = store.snapshot();
  const first = store.checkResult(prompt);
  assert.equal(store.snapshot().kind,'checkingResult');
  assert.doesNotMatch(render(store),/<button/);
  await Promise.all([store.checkResult(),store.submit(),store.refresh(),first]);
  assert.equal(store.snapshot().kind,'receipt');
  assert.equal(store.snapshot().outcome,'removed');
  assert.match(render(store),/toonane blokeering eemaldati/);
  assert.match(render(store,'en'),/original block was removed/);
  assert.equal((render(store).match(/<time /g) ?? []).length,2);
  assert.ok(!render(store).includes(key) && !JSON.stringify(store.snapshot()).includes(key));
  assert.equal(tab.values.size,0);
  await store.checkResult(prompt);
  assert.deepEqual(calls,['read','confirm','result']);
});

test('unknown or mismatched confirmation can only be checked manually, even after an ordinary refresh',async t => {
  const calls = [];
  const ids = [];
  const store = createReviewStore(async () => {
    calls.push('read');
    return calls.length===1 ? response(confirm) : null;
  },async (_,signal,id) => {
    ids.push(id);
    calls.push('write');
    return false;
  },async ({operationId}) => {
    calls.push('lookup');
    ids.push(operationId);
    if (ids.length===2) throw Error('private-error');
    if (ids.length===3) return receipt(crypto.randomUUID());
    if (ids.length===4) return {...receipt(operationId),unexpected:true};
    return receipt(operationId,'reblocked');
  });
  t.after(store.mount());
  await submitAndLose(store);
  const stale = store.snapshot();
  for (let i=0;i<3;i++) {
    await store.checkResult();
    assert.equal(store.snapshot().kind,'unknown');
    assert.match(render(store),/ei õnnestunud tõendada/);
    assert.doesNotMatch(render(store),/blokeering eemaldati|Kinnita ja eemalda/);
    await store.checkResult(stale);
    await store.submit();
  }
  await store.refresh();
  assert.equal(store.snapshot().kind,'unavailable');
  assert.match(render(store),/Kontrolli kinnituse tulemust/);
  await store.checkResult();
  assert.equal(store.snapshot().outcome,'reblocked');
  assert.match(render(store),/uus blokeering, mis jääb kehtima/);
  assert.match(render(store,'en'),/new block is in force/);
  assert.doesNotMatch(render(store),/Kinnita ja eemalda|blokeering eemaldati/);
  assert.deepEqual(calls,['read','write','lookup','lookup','lookup','read','lookup']);
  assert.equal(new Set(ids).size,1);
});

test('the tab restores only the same scope and a late reply cannot erase a newer pending confirmation',async () => {
  const tab = tabStorage();
  const late = helpers.deferred();
  const calls = [];
  const create = (key,check) => createReviewStore(async () => response(confirm),async (_,signal,id) => {
    calls.push(id);
    return false;
  },check,createConfirmationJournal(key,tab));
  let signal;
  const before = create(scope,async (input,abort) => {signal=abort;return late.promise;});
  const close = before.mount();
  await submitAndLose(before);
  const outstanding = before.checkResult();
  close();
  assert.equal(signal.aborted,true);
  const different = create('d'.repeat(64),assert.fail);
  const unmount = different.mount();
  assert.equal(different.snapshot().kind,'idle');
  unmount();
  const lookups = [];
  const restored = create(scope,async ({operationId}) => {
    lookups.push(operationId);
    return receipt(operationId);
  });
  const clean = restored.mount();
  try {
    assert.equal(restored.snapshot().kind,'uncertain');
    assert.match(render(restored),/Kontrolli kinnituse tulemust/);
    assert.deepEqual(lookups,[]);
    assert.equal(calls.length,1);
    // A replacement requires a fresh read, prompt and deliberate submit.
    await submitAndLose(restored);
    assert.equal(calls.length,2);
    assert.notEqual(calls[0],calls[1]);
    late.resolve(receipt(calls[0]));
    await outstanding;
    assert.equal(JSON.parse([...tab.values.values()][0]).operationId,calls[1]);
    await restored.checkResult();
    assert.deepEqual(lookups,[calls[1]]);
    assert.equal(tab.values.size,0);
  } finally {clean();}
});

test('a timed-out result read never retries or accepts a late success and never repeats removal',async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  let id, signal, reads=0, writes=0;
  const reply = helpers.deferred();
  const store = createReviewStore(async () => response(confirm),async () => {writes++;return false;},
    async (input,s) => {reads++;signal=s;id=input.operationId;return reply.promise;});
  t.after(store.mount());
  await submitAndLose(store);
  const pending = store.checkResult();
  t.mock.timers.tick(8000);
  await pending;
  assert.equal(signal.aborted,true);
  reply.resolve(receipt(id));
  await flush();
  t.mock.timers.tick(60000);
  assert.equal(store.snapshot().kind,'unknown');
  assert.match(render(store),/Kontrolli kinnituse tulemust/);
  assert.deepEqual([reads,writes],[1,1]);
});

test('corrupt and expired journals never trigger a read and denied storage still permits in-memory checks',async t => {
  const tab = tabStorage();
  const journal = createConfirmationJournal(scope,tab);
  const operationId = journal.begin();
  const [key] = tab.values.keys();
  for (const raw of ['broken',JSON.stringify({operationId,expiresAt:Date.now()-1}),
    JSON.stringify({operationId,expiresAt:Date.now()+1e9}),JSON.stringify({operationId,expiresAt:Date.now()+1000,proof:1})]) {
    tab.values.set(key,raw);
    journal.restore();
    assert.equal(journal.current(),null);
    assert.equal(tab.values.size,0);
  }
  createConfirmationJournal('private-profile',tab).begin();
  assert.equal(tab.values.size,0);
  const denied = new Proxy({},{get() {throw Error('private-error');}});
  const store = createReviewStore(async () => response(confirm),async () => false,
    async input => receipt(input.operationId),createConfirmationJournal(scope,denied));
  t.after(store.mount());
  await submitAndLose(store);
  await store.checkResult();
  assert.equal(store.snapshot().kind,'receipt');
});

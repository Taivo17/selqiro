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
    {state,onFind:store.refresh,onAsk:store.ask,onCancel:store.cancel,onSubmit:store.submit,language}));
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

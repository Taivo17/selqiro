import test from 'node:test';
import assert from 'node:assert/strict';
import helpers from '../../helpers/jobs-public-loader.cjs';
import runtime from '../../publication-followup-v1/client-render-runtime.cjs';

const load = helpers.loader();
const {React,renderToStaticMarkup} = runtime;
const root = 'src/features/advertising-observation/';
const {RedirectCaseFinder,RedirectCaseView} = load(root+'components/RedirectCaseFinder.tsx');
const {createCaseStore} = load(root+'model/statusStore.ts');
const status = {blocked:true,canNavigate:false,publishable:false,asOf:Date.now(),
  reason:'renewed',next:'recheck',gate:null,retryAt:null};
const found = {reference:'CD10A0F45E07',status};
const privateScope = 'current-account-and-profile';
const flush = () => new Promise(resolve => setImmediate(resolve));

function render(store,language='et') {
  const view = React.createElement(RedirectCaseView,{state:store.snapshot(),onFind:store.refresh,language});
  const html = renderToStaticMarkup(view);
  assert.equal(html.match(/<button /g)?.length,1);
  assert.doesNotMatch(html,/<a |<input|<form|href=|https?:|example\.com|private-reason|current-account-and-profile/i);
  if (store.snapshot().kind!=='ready') {
    assert.ok(!html.includes(found.reference));
    assert.doesNotMatch(html,/<time |<bdi>|Blokeeritud<|Järgmine samm|Next step/);
  }
  return html;
}

test('the finder renders idle and mounts without reading, including a strict-mode remount',async t => {
  let reads = 0;
  const read = async () => {reads++;return found;};
  const store = createCaseStore(read);
  for (const language of ['et','en']) {
    const html = renderToStaticMarkup(React.createElement(RedirectCaseFinder,{scopeKey:privateScope,read,language}));
    assert.equal(html,render(store,language));
    assert.match(html,language==='et' ? /Leia blokeeritud juhtum/ : /Find blocked case/);
  }
  store.mount()();
  t.after(store.mount());
  await flush();
  assert.equal(store.snapshot().kind,'idle');
  assert.equal(reads,0);
});

test('one explicit read shows a reference, never passes it back and hides it on denied refresh',async t => {
  const replies = [helpers.deferred(),helpers.deferred()];
  const calls = [];
  const store = createCaseStore((...args) => {
    calls.push(args);
    return replies[calls.length-1].promise;
  });
  t.after(store.mount());
  const first = store.refresh();
  await store.refresh();
  assert.match(render(store),/disabled=/);
  assert.equal(calls.length,1);
  replies[0].resolve(found);
  await first;
  const displayed = render(store);
  assert.ok(displayed.includes(found.reference));
  assert.match(displayed,/Juhtum · /);
  assert.match(displayed,/Blokeeritud</);
  assert.match(displayed,/Värskenda olekut/);
  assert.match(render(store,'en'),/Case · /);
  const second = store.refresh();
  assert.match(render(store),/Loen salvestatud olekut/);
  replies[1].resolve(null);
  await second;
  assert.match(render(store),/Olekut ei saa kinnitada/);
  assert.deepEqual(store.snapshot(),{kind:'unavailable'});
  assert.equal(calls.length,2);
  assert.ok(calls.every(args => args.length===1 && args[0] instanceof AbortSignal));
});

test('an old profile, a timeout and an expired snapshot cannot trigger or restore a search',async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const replies = [helpers.deferred(),helpers.deferred()];
  const signals = [];
  const read = signal => {
    signals.push(signal);
    return signals.length===3 ? Promise.resolve(found) : replies[signals.length-1].promise;
  };
  const old = createCaseStore(read);
  const unmount = old.mount();
  const first = old.refresh();
  unmount();
  const current = createCaseStore(read);
  t.after(current.mount());
  replies[0].resolve(found);
  await first;
  assert.equal(signals[0].aborted,true);
  assert.equal(old.snapshot().kind,'idle');
  assert.equal(current.snapshot().kind,'idle');
  const second = current.refresh();
  t.mock.timers.tick(8000);
  assert.equal(signals[1].aborted,true);
  replies[1].resolve(found);
  await second;
  assert.match(render(current),/Olekut ei saa kinnitada/);
  await current.refresh();
  assert.ok(render(current).includes(found.reference));
  t.mock.timers.tick(60000);
  assert.match(render(current),/Olek võib olla muutunud/);
  t.mock.timers.tick(600000);
  assert.equal(signals.length,3);
});

test('missing, malformed and inaccessible cases have identical generic output',async () => {
  let generic;
  for (const response of [null,{...found,id:privateScope},{...found,reference:'<unsafe>'},
    {...found,status:{...status,canNavigate:true}},{...found,status:{...status,url:'https://example.com'}},
    new Error('private-reason')]) {
    const store = createCaseStore(async () => {
      if (response instanceof Error) throw response;
      return response;
    });
    const close = store.mount();
    try {
      await store.refresh();
      const html = render(store);
      assert.match(html,/Olekut ei saa kinnitada/);
      generic ??= html;
      assert.equal(html,generic);
    } finally {close();}
  }
});

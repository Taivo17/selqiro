import test from 'node:test';
import assert from 'node:assert/strict';
import helpers from '../../helpers/jobs-public-loader.cjs';
import runtime from '../../publication-followup-v1/client-render-runtime.cjs';
import fixture from '../../advertising-destination/lease-fixture.cjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';
import {observe,elapse,policyVersion,verify} from './redirectRecoveryFixture.mjs';

const load = helpers.loader();
const {React,renderToStaticMarkup} = runtime;
const root = 'src/features/advertising-observation/';
const {RedirectStatusView,RedirectStatusPanel} = load(root+'components/RedirectStatusPanel.tsx');
const {createStatusStore} = load(root+'model/statusStore.ts');
const {readRedirectStatus} = load('src/entities/advertising-observation/model/redirectStatus.ts');
const ready = {blocked:true,canNavigate:false,publishable:false,asOf:Date.now(),
  reason:'renewed',next:'recheck',gate:null,retryAt:null};
const flush = () => new Promise(resolve => setImmediate(resolve));

function render(state,language='et') {
  const out = renderToStaticMarkup(React.createElement(RedirectStatusView,
    {state,language,zone:'Europe/Tallinn',onRefresh:assert.fail}));
  assert.match(out,/role="status"/);
  assert.match(out,/aria-live="polite"/);
  assert.equal(out.match(/<button /g)?.length,1);
  assert.doesNotMatch(out,/<a |<form|href=|https?:|example\.com|\/offer|\/final|[a-f0-9]{8}-[a-f0-9]{4}-|[a-f0-9]{64}/iu);
  return out;
}

test('PostgreSQL to reviewer panel shows what to do without initiating or confirming it',
  {timeout:30000},async t => {
    const {db,gateway,command} = await observe(t,false);
    const slots = await resumeRedirectBudget(db);
    const context = {...command};
    delete context.requestId;
    let reads = 0,calls = 0;
    const store = createStatusStore(async signal => {
      reads++;
      assert.equal(signal.aborted,false);
      return slots.redirectStatus(context);
    });
    const first = helpers.deferred();
    t.after(store.subscribe(() => {
      if (store.snapshot().kind!=='loading') first.resolve();
    }));
    t.after(store.mount());
    await first.promise;
    const waiting = render(store.snapshot());
    assert.match(waiting,/Blokeeritud/);
    assert.match(waiting,/Ooteaja lõpp/);
    assert.match(waiting,/Värskenda olekut/);
    assert.equal(waiting.match(/<time /g)?.length,2);
    assert.ok(waiting.includes(new Date(store.snapshot().snapshot.retryAt).toISOString()));
    await elapse(db);
    await store.refresh();
    assert.match(render(store.snapshot()),/sõltumatu järelkontroll/);
    assert.doesNotMatch(render(store.snapshot()),/Ooteaja lõpp/);
    await verify(db,gateway,command,2,true);
    assert.equal(await slots.recheckRedirect(command,{async check(request) {
      calls++;
      return {...request,policyVersion,result:fixture.clear(Date.now())};
    }}),true);
    await store.refresh();
    assert.match(render(store.snapshot()),/Salvestatud tulemus ootab kinnitamist/);
    assert.match(render(store.snapshot(),'en'),/Until then the link remains blocked/);
    assert.equal(reads,3);
    assert.equal(calls,1);
    await verify(db,gateway,command,3,true);
    assert.equal(await slots.confirmRedirect(command),true);
    await store.refresh();
    assert.match(render(store.snapshot()),/Olekut ei saa kinnitada/);
    await verify(db,gateway,command,3,false);
  });

test('server rendering reads nothing and discloses neither a scope nor stale details',() => {
  let reads = 0;
  const out = renderToStaticMarkup(React.createElement(RedirectStatusPanel,
    {scopeKey:'private-scope',read:async () => {reads++;return ready;}}));
  assert.equal(reads,0);
  assert.match(out,/Loen salvestatud olekut/);
  assert.match(out,/disabled=/);
  assert.doesNotMatch(out,/private-scope|Blokeeritud|<time /);
  for (const kind of ['stale','unavailable']) {
    assert.doesNotMatch(render({kind}),/disabled=|<time |Järgmine samm/);
    assert.match(render({kind},'en'),/Refresh status/);
  }
});

test('rejects unsafe, extra, inconsistent and malformed fields instead of advising a next step',() => {
  const wait = {...ready,reason:'expired',next:'wait',gate:'source',retryAt:ready.asOf+1000};
  assert.ok(Object.isFrozen(readRedirectStatus(wait)));
  assert.deepEqual(readRedirectStatus(ready),ready);
  for (const invalid of [null,{},[],{...ready,blocked:false},{...ready,canNavigate:true},{...ready,publishable:true},
    {...ready,asOf:NaN},{...ready,asOf:1e16},{...ready,url:'hidden'},{...ready,next:'confirm'},
    {...ready,reason:'source_blocked'},{...ready,next:'open'},{...ready,gate:'window'},
    {...wait,reason:'spent'},{...wait,gate:null},{...wait,gate:'unknown'},{...wait,next:'renew'},
    {...wait,retryAt:ready.asOf},{...wait,retryAt:0},{...wait,reason:'clear_recorded'},
    {...wait,reason:'threat'},{...ready,next:'review',reason:'clear_recorded'}]) {
    assert.equal(readRedirectStatus(invalid),null);
  }
});

test('refresh is single flight and discards a good result immediately on a new read',async t => {
  const pending = helpers.deferred();
  let calls = 0;
  const store = createStatusStore(async () => ++calls===1 ? ready : pending.promise);
  t.after(store.mount());
  await flush();
  assert.equal(store.snapshot().kind,'ready');
  const first = store.refresh();
  await store.refresh();
  assert.equal(store.snapshot().kind,'loading');
  pending.reject(Error('private reason'));
  await first;
  assert.equal(calls,2);
  assert.deepEqual(store.snapshot(),{kind:'unavailable'});
  assert.doesNotMatch(render(store.snapshot()),/private reason/);
});

test('late responses after profile switch and timeout cannot restore withdrawn advice',async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const old = helpers.deferred(),late = helpers.deferred();
  const signals = [];
  const previous = createStatusStore(signal => {signals.push(signal);return old.promise;});
  const close = previous.mount();
  close();
  const active = createStatusStore(signal => {signals.push(signal);return late.promise;});
  t.after(active.mount());
  assert.equal(signals[0].aborted,true);
  old.resolve(ready);
  await flush();
  assert.equal(previous.snapshot().kind,'loading');
  assert.equal(active.snapshot().kind,'loading');
  t.mock.timers.tick(8000);
  assert.equal(signals[1].aborted,true);
  late.resolve(ready);
  await flush();
  assert.equal(active.snapshot().kind,'unavailable');
  assert.equal(signals.length,2);
});

test('earlier of the stated wait and one minute hides advice and never polls',async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  let calls = 0;
  const store = createStatusStore(async () => ++calls===1
    ? {...ready,reason:'threat',next:'wait',gate:'window',retryAt:ready.asOf+2000} : ready);
  t.after(store.mount());
  await flush();
  assert.equal(store.snapshot().kind,'ready');
  t.mock.timers.tick(2000);
  assert.equal(store.snapshot().kind,'stale');
  await store.refresh();
  assert.equal(store.snapshot().kind,'ready');
  t.mock.timers.tick(60000);
  assert.equal(store.snapshot().kind,'stale');
  t.mock.timers.tick(300000);
  assert.equal(calls,2);
});

test('only the localized time zone is kept together, including summer and fractional offsets',()=>{
  const {ReviewTime}=load(root+'components/ReviewTime.tsx');
  for(const language of ['et','en'])for(const zone of ['Europe/Tallinn','Asia/Kathmandu','UTC']){
    for(const value of [Date.UTC(2026,0,9,22),Date.UTC(2026,6,9,21)]){
      const parts=new Intl.DateTimeFormat(language==='et'?'et-EE':'en-GB',{
        day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',
        timeZone:zone,timeZoneName:'short',
      }).formatToParts(value);
      const html=renderToStaticMarkup(React.createElement(ReviewTime,{value,language,zone}));
      assert.ok(html.includes(new Date(value).toISOString()));
      assert.equal(html.replace(/<[^>]+>/g,''),parts.map(p=>p.value).join(''));
      assert.deepEqual([...html.matchAll(/<span[^>]*>([^<]*)<\/span>/g)].map(m=>m[1]),
        [parts.find(p=>p.type==='timeZoneName').value]);
    }
  }
});

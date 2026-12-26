import test from 'node:test';
import assert from 'node:assert/strict';
import helpers from '../../helpers/jobs-public-loader.cjs';
import runtime from '../../publication-followup-v1/client-render-runtime.cjs';

const root = 'src/features/advertising-observation/';
const model = root+'model/pairedRecovery.ts';
const component = root+'components/RedirectCasePair.tsx';
const load = helpers.loader();
const {React,renderToStaticMarkup} = runtime;
const {createPairedReview,isCasePair,pairedLookup} = load(model);
const {RedirectCasePair} = load(component);
const A = {caseKey:'a'.repeat(64),reference:'AF9078CC2554'};
const B = {caseKey:'b'.repeat(64),reference:'26B0AE904DC2'};
const flush = () => new Promise(resolve => setImmediate(resolve));
const panel = store => ({store,state:store.snapshot()});
const lookup = (a,b) => pairedLookup(panel(a),panel(b));

function tabStorage() {
  const values = new Map();
  return {values,getItem:key => values.get(key) ?? null,
    setItem:(key,value) => values.set(key,value),removeItem:key => values.delete(key)};
}

function review({caseKey,reference},held=false) {
  const asOf = Date.now();
  const status = {asOf,blocked:true,canNavigate:false,publishable:false,
    reason:held ? 'threat' : 'clear_recorded',next:held ? 'wait' : 'confirm',
    gate:held ? 'window' : null,retryAt:held ? asOf+30000 : null};
  const action = held ? null : {kind:'confirm',issuedAt:asOf,proof:caseKey};
  return {caseKey,value:{record:{reference,status},action}};
}

function receipt({caseKey},operationId,outcome='removed') {
  const asOf = Date.now();
  return {caseKey,operationId,value:{operationId,confirmedAt:asOf-1200,asOf,outcome}};
}

function binding(item) {
  const calls = {reads:[],writes:[],checks:[]};
  const queue = (list,signal,details={}) => {
    const reply = helpers.deferred();
    list.push({signal,...details,...reply});
    return reply.promise;
  };
  const entry = {...item,
    read:signal => queue(calls.reads,signal),
    run:(action,signal,operationId) => queue(calls.writes,signal,{action,operationId}),
    check:({operationId},signal) => queue(calls.checks,signal,{operationId}),
  };
  return {...calls,entry};
}

function mount(t,server,tab) {
  const store = createPairedReview(server.entry,tab);
  const close = store.mount();
  t.after(close);
  return store;
}

function view(cases,language='et',component=RedirectCasePair) {
  const html = renderToStaticMarkup(React.createElement(component,{cases,language}));
  assert.doesNotMatch(html,/[a-f0-9]{64}|<a |<input|<form|https?:|operationId|caseKey|proof/);
  return html;
}

async function submit(store,server) {
  const read = store.refresh();
  server.reads.at(-1).resolve(review(server.entry));
  await read;
  store.ask();
  assert.equal(store.snapshot().kind,'prompt');
  return store.submit();
}

test('two labeled cases, stable presentation order and no activity on render or ambiguous bindings',() => {
  const a = binding(A),b = binding(B);
  const cases = [a.entry,b.entry];
  const html = view(cases);
  assert.equal((html.match(/Leia blokeeritud juhtum/g) ?? []).length,2);
  assert.match(html,/aria-label="Juhtum AF9078CC2554"/);
  assert.ok(html.indexOf(A.reference)<html.indexOf(B.reference));
  const reversed = view([b.entry,a.entry],'en');
  assert.match(reversed,/aria-label="Case 26B0AE904DC2"/);
  assert.ok(reversed.indexOf(B.reference)<reversed.indexOf(A.reference));
  for (const invalid of [[],[a.entry],[...cases,a.entry],[a.entry,a.entry],
    [a.entry,{...b.entry,reference:A.reference}],[a.entry,{...b.entry,caseKey:'profile'}],
    [a.entry,{...b.entry,check:null}]]) {
    assert.equal(isCasePair(invalid),false);
    assert.doesNotMatch(view(invalid),/<button|AF9078CC2554|26B0AE904DC2/);
  }
  for (const server of [a,b]) assert.deepEqual([server.reads,server.writes,server.checks],[[],[],[]]);
});

test('the first case can be confirmed after a faster threat reply without disturbing the blocked case',async t => {
  const tab = tabStorage(),x = binding(A),y = binding(B);
  const a = mount(t,x,tab),b = mount(t,y,tab);
  const slow = a.refresh(),fast = b.refresh();
  y.reads[0].resolve(review(B,true));
  await fast;
  const blocked = b.snapshot();
  assert.equal(blocked.action,null);
  assert.equal(blocked.snapshot.status.blocked,true);
  assert.equal(a.snapshot().kind,'loading');
  x.reads[0].resolve(review(A));
  await slow;
  a.ask();
  await b.submit(a.snapshot());
  const pending = a.submit();
  const {operationId} = x.writes[0];
  x.writes[0].resolve({caseKey:A.caseKey,operationId,value:true});
  await pending;
  assert.equal(a.snapshot().kind,'confirmed');
  assert.equal(b.snapshot(),blocked);
  assert.equal(tab.values.size,0);
  assert.equal(y.writes.length,0);
  assert.equal(lookup(a,b),null);
});

test('reverse acknowledgements clear only the matching entry and a swapped success is uncertain',async t => {
  const tab = tabStorage(),x = binding(A),y = binding(B);
  const a = mount(t,x,tab),b = mount(t,y,tab);
  const slow = submit(a,x),fast = submit(b,y);
  await flush();
  const first = x.writes[0].operationId,second = y.writes[0].operationId;
  assert.notEqual(first,second);
  assert.equal(tab.values.size,2);
  const success = {caseKey:B.caseKey,operationId:second,value:true};
  y.writes[0].resolve(success);
  await fast;
  assert.equal(b.snapshot().kind,'confirmed');
  assert.equal(a.snapshot().kind,'running');
  assert.equal(tab.values.size,1);
  assert.equal(JSON.parse([...tab.values.values()][0]).operationId,first);
  x.writes[0].resolve({...success,operationId:first});
  await slow;
  assert.deepEqual(a.snapshot(),{kind:'uncertain',canCheck:true});
  assert.equal(b.snapshot().kind,'confirmed');
  assert.equal(tab.values.size,1);
  assert.deepEqual([x.writes.length,y.writes.length,x.checks.length,y.checks.length],[1,1,0,0]);
});

test('two lost replies restore in reverse order, read explicitly in parallel and settle separately',async t => {
  const tab = tabStorage(),x = binding(A),y = binding(B);
  const original = [x,y].map(server => createPairedReview(server.entry,tab));
  const cleanup = original.map(store => store.mount());
  const pending = [submit(original[0],x),submit(original[1],y)];
  await flush();
  const first = x.writes[0].operationId,second = y.writes[0].operationId;
  x.writes[0].reject(Error('lost'));
  y.writes[0].resolve({caseKey:B.caseKey,operationId:first,value:true});
  await Promise.all(pending);
  assert.deepEqual(original.map(store => store.snapshot().kind),['uncertain','uncertain']);
  cleanup.forEach(close => close());
  const b = mount(t,y,tab),a = mount(t,x,tab);
  for (const raw of tab.values.values()) assert.deepEqual(Object.keys(JSON.parse(raw)).sort(),['expiresAt','operationId']);
  assert.equal(tab.values.size,2);
  // Render the live snapshots as the server snapshot without running any effects.
  const componentLoad = helpers.loader({[model]:{...load(model),createPairedReview:({caseKey}) => {
    const store = caseKey===A.caseKey ? a : b;
    return {...store,initial:store.snapshot};
  }}});
  const Pair = componentLoad(component).RedirectCasePair;
  const display = () => view([y.entry,x.entry],'et',Pair);
  assert.match(display(),/Kontrolli mõlemat kinnitust/);
  assert.deepEqual([x.checks.length,y.checks.length],[0,0]);
  const start = lookup(a,b);
  start();
  start();
  assert.equal(lookup(b,a),null);
  assert.equal(x.checks[0].operationId,first);
  assert.equal(y.checks[0].operationId,second);
  y.checks[0].resolve(receipt(B,second,'reblocked'));
  await flush();
  const blocked = b.snapshot();
  assert.equal(blocked.outcome,'reblocked');
  assert.equal(a.snapshot().kind,'checkingResult');
  assert.equal(tab.values.size,1);
  assert.equal(JSON.parse([...tab.values.values()][0]).operationId,first);
  x.checks[0].resolve(receipt(A,first));
  await flush();
  assert.equal(a.snapshot().outcome,'removed');
  assert.equal(b.snapshot(),blocked);
  assert.equal(tab.values.size,0);
  const html = display();
  assert.match(html,/26B0AE904DC2.*uus blokeering.*AF9078CC2554.*toonane blokeering eemaldati/);
  assert.doesNotMatch(html,/Kontrolli mõlemat kinnitust|Kinnita ja eemalda/);
  assert.ok(!html.includes(first) && !html.includes(second));
  start();
  for (const server of [x,y]) assert.deepEqual([server.reads.length,server.writes.length,server.checks.length],[1,1,1]);
});

test('foreign keys, labels, operation IDs, and extra fields never authorize a prompt or prove removal',async t => {
  const tab = tabStorage(),x = binding(A);
  const a = mount(t,x,tab);
  for (const reply of [review(B),{...review(B),caseKey:A.caseKey},{...review(A),caseKey:B.caseKey},
    {...review(A),other:true},review(A).value]) {
    const pending = a.refresh();
    x.reads.at(-1).resolve(reply);
    await pending;
    a.ask();
    await a.submit();
    assert.equal(a.snapshot().kind,'unavailable');
    assert.equal(x.writes.length,0);
  }
  const write = submit(a,x);
  await flush();
  const id = x.writes[0].operationId,other = crypto.randomUUID();
  x.writes[0].resolve(true);
  await write;
  assert.equal(a.snapshot().kind,'uncertain');
  for (const reply of [receipt(B,id),{...receipt(A,id),operationId:other},
    {...receipt(A,other),operationId:id},{...receipt(A,id),extra:true},receipt(A,id).value]) {
    const pending = a.checkResult();
    x.checks.at(-1).resolve(reply);
    await pending;
    assert.deepEqual(a.snapshot(),{kind:'unknown',canCheck:true});
    assert.equal(tab.values.size,1);
  }
  assert.equal(x.writes.length,1);
});

test('switching profile aborts both reads and late replies cannot clear the original journals',async t => {
  const tab = tabStorage(),x = binding(A),y = binding(B);
  const a = createPairedReview(x.entry,tab),b = createPairedReview(y.entry,tab);
  const closeA = a.mount(),closeB = b.mount();
  const pending = [submit(a,x),submit(b,y)];
  await flush();
  for (const server of [x,y]) server.writes[0].reject(Error('lost'));
  await Promise.all(pending);
  lookup(a,b)();
  closeA();
  closeB();
  for (const server of [y,x]) {
    const {operationId,signal,resolve} = server.checks[0];
    assert.equal(signal.aborted,true);
    resolve(receipt(server.entry,operationId));
  }
  const replacement = [A,B].map((item,i) => mount(t,binding({...item,caseKey:'cd'[i].repeat(64)}),tab));
  await flush();
  assert.equal(tab.values.size,2);
  assert.equal(lookup(...replacement),null);
  for (const store of [a,b,...replacement]) assert.equal(store.snapshot().kind,'idle');
});

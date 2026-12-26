import test from 'node:test';
import assert from 'node:assert/strict';
import helpers from '../../helpers/jobs-public-loader.cjs';
import runtime from '../../publication-followup-v1/client-render-runtime.cjs';
import {admin,detailV2} from '../../advertising-review-hardening/sql/fixture.mjs';
import {pairedFixture} from './pairedFixture.mjs';
import {resumeRedirectBudget} from './redirectBudget.mjs';

const root = 'src/features/advertising-observation/';
const {React,renderToStaticMarkup} = runtime;
const h = React.createElement;
const load = helpers.loader({'src/shared/i18n/V2LanguageProvider.tsx':helpers.language('et')});
const {createReviewHoldStore} = load(root+'model/reviewHold.ts');
const {RedirectStatusView} = load(root+'components/RedirectStatusPanel.tsx');
const {AdvertisingDraftOwnerLease} = load('src/features/advertising-draft/model/ownerLease.ts');
const {AdDraftError} = load('src/entities/advertising-draft/model/protocol.ts');
const {parseAdReviewDetail} = load('src/entities/advertising-review/model/readers.ts');
const flush = () => new Promise(resolve => setImmediate(resolve));

function bind(read,detail={review:{id:helpers.J,version:helpers.P,status:'approved',draftRevision:'d',
  draftId:'draft',contentRevision:'c'},record:{revision:'d',draft:{draftId:'draft',contentRevision:'c'}}}) {
  const life = new AbortController();
  const actor = {expectedUserId:admin.user,expectedIdentityId:admin.identity,signal:life.signal};
  const lease = new AdvertisingDraftOwnerLease(), owner = lease.bind(actor), rejected = [];
  const props = {detail,lease,owner,read,onInvalidated:failure => rejected.push(failure)};
  return {props,actor,life,rejected,store:createReviewHoldStore(props,actor)};
}

const status = {asOf:Date.now(),blocked:true,publishable:false,canNavigate:false,
  reason:'unverified',next:'recheck',gate:null,retryAt:null};
function html(store) {
  const markup = renderToStaticMarkup(h(RedirectStatusView,{state:store.snapshot(),onRefresh:store.refresh}));
  assert.equal(markup.match(/<button /g)?.length,1);
  assert.match(markup,/Värskenda olekut/);
  assert.doesNotMatch(markup,/Kontrolli uuesti|<a |href=|<form|https?:|example\.com|private-failure|[a-f0-9]{8}-[a-f0-9]{4}-/i);
  return markup;
}

test('approved detail reads its exact PostgreSQL hold, loses a reply and recovers by manual refresh',
  {timeout:30000},async t => {
    const {db,first} = await pairedFixture(t);
    const detail = parseAdReviewDetail(await detailV2(db,first.command.reviewId));
    const slots = await resumeRedirectBudget(db);
    const initial = helpers.deferred(), calls = [];
    const {props,store,actor} = bind(async (who,selection,signal) => {
      assert.equal(who,actor);
      assert.equal(signal.aborted,false);
      calls.push(selection);
      const value = await slots.readReviewHold(admin,selection);
      if (calls.length===2) throw Error('private-failure'); // response lost after the read
      return value;
    },detail);
    const evidence = async () => (await db.query(`
      SELECT reservations,ARRAY(SELECT xmin::text FROM advertising_observation_private.destination_hold
        ORDER BY destination_sha256) AS versions FROM advertising_link_safety_private.lookup_budget
    `)).rows;
    const before = await evidence();
    assert.equal(before[0].versions.length,2);
    t.after(store.subscribe(() => {if (store.snapshot().kind!=='loading') initial.resolve();}));
    t.after(store.mount());
    await initial.promise;
    assert.equal(store.snapshot().kind,'ready');
    assert.match(html(store),/Blokeeritud/);
    const second = store.refresh();
    assert.doesNotMatch(html(store),/Järgmine samm|Blokeeritud/);
    await second;
    assert.match(html(store),/Kontrolli ühendust/);
    assert.doesNotMatch(html(store),/Järgmine samm|<time |disabled=/);
    await flush();
    assert.equal(calls.length,2);
    await store.refresh();
    assert.match(html(store),/Blokeeritud/);
    assert.equal(calls.length,3);
    const {reviewId,reviewVersion,draftRevision} = first.command;
    for (const input of calls) assert.deepEqual(input,{reviewId,reviewVersion,draftRevision});
    for (const extra of [{actor:admin.user},{url:first.sourceUrl},{action:'confirm'},{proof:'x'}])
      assert.equal(await slots.readReviewHold(admin,{...calls[0],...extra}),null);
    const reply = await slots.readReviewHold(admin,calls[0]);
    assert.deepEqual(Object.keys(reply).sort(),['draftRevision','reviewId','reviewVersion','status']);
    assert.ok(!JSON.stringify(reply).includes(first.reference));
    assert.deepEqual(await evidence(),before);

    // Check where the page places this reader. Server rendering never dispatches it.
    const Detail = load('src/features/advertising-review/components/AdvertisingAdminDetail.tsx').default;
    const detailProps = {...props,readHold:props.read,ready:true,phase:'ready',client:{},session:{invalidate:props.onInvalidated}};
    const trial = renderToStaticMarkup(h(Detail,detailProps));
    const ordinary = renderToStaticMarkup(h(Detail,{...detailProps,readHold:undefined}));
    assert.match(trial,/Sisu heaks kiidetud/);
    assert.doesNotMatch(trial,/Kontrolli uuesti|Värskenda tulemust/);
    assert.match(ordinary,/Värskenda tulemust/);
    assert.equal(calls.length,3);
  });

test('offline cancels the pending read, ignores late replies and allows only one manual retry',async t => {
  const one = helpers.deferred(), two = helpers.deferred(), calls = [];
  const {store} = bind(async (_,selection,signal) => {
    calls.push(signal);
    return {...selection,status:await (calls.length===1 ? one : two).promise};
  });
  t.after(store.mount());
  store.disconnect();
  assert.equal(calls[0].aborted,true);
  assert.match(html(store),/Olekut ei saa kinnitada/);
  const retry = store.refresh();
  await store.refresh();
  one.resolve(status);
  await flush();
  assert.equal(store.snapshot().kind,'loading');
  two.resolve({...status,reason:'threat'});
  await retry;
  assert.equal(store.snapshot().snapshot.reason,'threat');
  store.disconnect();
  assert.doesNotMatch(html(store),/Järgmine samm|<time |tuvastas/);
  assert.equal(calls.length,2);
});

test('the eight second deadline cannot be reversed by a late result or a background retry',async t => {
  t.mock.timers.enable({apis:['setTimeout']});
  let calls = 0;
  const late = helpers.deferred();
  const {store} = bind(async (_,selection) => {calls++;return {...selection,status:await late.promise};});
  t.after(store.mount());
  t.mock.timers.tick(8000);
  assert.equal(store.snapshot().kind,'unavailable');
  late.resolve(status);
  await flush();
  t.mock.timers.tick(120000);
  assert.equal(calls,1);
  assert.doesNotMatch(html(store),/Järgmine samm|<time |disabled=/);
});

test('account changes and an explicit denial remove the previous status',async () => {
  for (const change of ['suspend','revoke','replace','abort','deny']) {
    let calls = 0;
    const {store,actor,props,life,rejected} = bind(async (_,selection) => {
      if (++calls>1) throw new AdDraftError('refused');
      return {...selection,status};
    });
    const close = store.mount();
    try {
      await flush();
      assert.equal(store.snapshot().kind,'ready');
      if (change==='abort') life.abort();
      else if (change==='replace') props.lease.bind({...actor});
      else if (change==='deny') await store.refresh();
      else props.lease[change]();
      assert.equal(store.snapshot().kind,'unavailable');
      assert.equal(calls,change==='deny' ? 2 : 1);
      assert.equal(rejected.length,change==='deny' ? 1 : 0);
      if (rejected.length) assert.equal(rejected[0].actor,actor);
    } finally {close();}
  }
});

test('missing, foreign, malformed or permissive replies never become a valid status',async () => {
  for (const extra of [null,{reviewId:'other'},{reviewVersion:'other'},{draftRevision:'other'},
    {extra:'other'},{status:{...status,publishable:true}},{status:{...status,canNavigate:true}}]) {
    const {store} = bind(async (_,selection) => extra ? {...selection,status,...extra} : null);
    const close = store.mount();
    try {
      await flush();
      assert.equal(store.snapshot().kind,'unavailable');
      assert.doesNotMatch(html(store),/Järgmine samm|Blokeeritud/);
    } finally {close();}
  }
});

// In-memory event host for react-dom/client. No browser engine or network.
class Element extends EventTarget {
  constructor(name,type=1) {
    super();
    this.nodeType=type;
    this.tagName=this.nodeName=name.toUpperCase();
    this.ownerDocument=globalThis.document;
    this.style={setProperty(k,v){this[k]=v;}};
    this.namespaceURI='http://www.w3.org/1999/xhtml';
    this.attrs={};this.childNodes=[];this.nodeValue='';
    this.listeners={};
  }
  setAttribute(k,v){this.attrs[k]=String(v);}
  setAttributeNS(_,k,v){this.setAttribute(k,v);}
  getAttribute(k){return this.attrs[k]??null;}
  removeAttribute(k){delete this.attrs[k];}
  get firstChild(){return this.childNodes[0]??null;}
  get lastChild(){return this.childNodes.at(-1)??null;}
  get nextSibling(){return this.parentNode?.childNodes[this.parentNode.childNodes.indexOf(this)+1]??null;}
  get textContent(){return this.nodeValue+this.childNodes.map(n=>n.textContent).join('');}
  set textContent(value){this.nodeValue=String(value);this.childNodes=[];}
  appendChild(el){el.parentNode=this;this.childNodes.push(el);}
  insertBefore(el,before){el.parentNode=this;this.childNodes.splice(this.childNodes.indexOf(before),0,el);}
  removeChild(el){el.parentNode=null;this.childNodes.splice(this.childNodes.indexOf(el),1);}
  addEventListener(name,fn,capture){(this.listeners[name]??=[]).push([fn,!!capture]);super.addEventListener(name,fn,capture);}
  click(){
    if(Object.hasOwn(this.attrs,'disabled'))return;
    const lineage=[this];
    for(let n=this.parentNode;n;n=n.parentNode)lineage.push(n);
    const ev={type:'click',target:this,button:0,bubbles:true};
    for(const capture of [true,false])for(const n of capture?[...lineage].reverse():lineage)
      for(const [fn,c] of n.listeners.click??[])if(c===capture)fn(ev);
  }
  all(){return [this,...this.childNodes.flatMap(el=>el.all())];}
}
function dom(){
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const w=globalThis.window=new EventTarget();
  w.HTMLIFrameElement=class {};w.Node=Element;
  const d=globalThis.document=w.document=new Element('#document',9);
  d.defaultView=w;d.visibilityState='visible';
  d.createElement=n=>new Element(n);
  d.createElementNS=(_,n)=>new Element(n);
  d.createTextNode=v=>{const el=new Element('#text',3);el.nodeValue=v;return el;};
  d.documentElement=d.createElement('html');
  d.body=d.createElement('body');
  d.documentElement.appendChild(d.body);d.activeElement=d.body;
  return d.body;
}

test('mounted admin workspace, selected review and real SQL status in a memory DOM',{timeout:35000},async t=>{
  const {db,first}=await pairedFixture(t);
  const api=await resumeRedirectBudget(db);
  const saved = ['IS_REACT_ACT_ENVIRONMENT','document','window'].map(k => [k,Object.getOwnPropertyDescriptor(globalThis,k)]);
  const body=dom();
  const {createRoot}=await import('react-dom/client');
  const {act}=React;
  let context,detail;
  const operations=[];
  const pageLoader=helpers.loader({
    'src/shared/i18n/V2LanguageProvider.tsx':helpers.language('et'),
    'src/features/advertising-draft/model/useAdvertisingOwner.ts':{useAdvertisingOwner:()=>context},
    'src/features/advertising-review/model/client.ts':{createAdvertisingReviewClient:()=>({
      list:async()=>({items:[{review:{...detail.review,status:'pending'},countryCode:'EE',advertiserName:'Demo',surface:'services',scope:'country'}],nextCursor:null}),
      detail:async()=>detail,
      photo:async()=>{throw Error('offline');},
    })},
  });
  const {AdvertisingDraftOwnerLease:Lease}=pageLoader('src/features/advertising-draft/model/ownerLease.ts');
  const {parseAdReviewDetail:parse}=pageLoader('src/entities/advertising-review/model/readers.ts');
  const Page=pageLoader('src/features/advertising-review/components/AdvertisingAdminPage.tsx').default;
  const lease=new Lease();
  const life=new AbortController();
  const actor={expectedUserId:admin.user,expectedIdentityId:admin.identity,signal:life.signal};
  context={lease,owner:lease.bind(actor),ready:true};
  detail=parse(await detailV2(db,first.command.reviewId));
  const root=createRoot(body);
  t.after(async()=>{
    try {await act(async()=>root.unmount());}
    finally {
      for (const [k,v] of saved) {
        if (v) Object.defineProperty(globalThis,k,v);
        else delete globalThis[k];
      }
    }
  });

  const readHold=async(who,selection,signal)=>{
    assert.equal(who,actor);
    const job=helpers.deferred();
    operations.push({signal,job,result:api.readReviewHold(admin,selection)});
    return await job.promise;
  };
  const button=text=>{
    const matches=body.all().filter(v=>v.tagName==='BUTTON'&&v.textContent===text);
    assert.equal(matches.length,1,text);
    return matches[0];
  };
  const submit=async index=>{
    const {result,job}=operations[index];
    const value=await result;
    assert.equal(value.status.blocked,true);
    await act(async()=>{job.resolve(value);await flush();});
  };
  const check=async()=>act(async()=>{button('Värskenda olekut').click();});
  const proof=async()=> (await db.query(`
    SELECT reservations,ARRAY(SELECT xmin::text FROM advertising_observation_private.destination_hold
      ORDER BY destination_sha256) AS versions FROM advertising_link_safety_private.lookup_budget
  `)).rows;
  const before=await proof();
  await act(async()=>root.render(h(Page,{readHold})));
  assert.equal(operations.length,0);
  await act(async()=>button('Vaata reklaam üle').click());
  assert.equal(operations.length,1);
  await submit(0);
  assert.match(body.textContent,/Blokeeritud/);
  assert.doesNotMatch(body.textContent,/Kontrolli uuesti|Värskenda tulemust/);
  await check();
  assert.match(body.textContent,/Loen salvestatud olekut/);
  assert.equal((await operations[1].result).status.blocked,true); // drop the connection after SQL returned
  await act(async()=>window.dispatchEvent(new Event('offline')));
  assert.equal(operations[1].signal.aborted,true);
  assert.match(body.textContent,/Kontrolli ühendust/);
  assert.doesNotMatch(body.textContent,/Järgmine samm/);
  await act(async()=>window.dispatchEvent(new Event('online')));
  assert.equal(operations.length,2);
  await check();
  await submit(1);
  assert.match(body.textContent,/Loen salvestatud olekut/);
  await submit(2);
  assert.match(body.textContent,/Blokeeritud/);
  assert.equal(operations.length,3);
  assert.deepEqual(await proof(),before);
  await act(async()=>lease.suspend());
  assert.doesNotMatch(body.textContent,/Blokeeritud|Värskenda olekut/);
});

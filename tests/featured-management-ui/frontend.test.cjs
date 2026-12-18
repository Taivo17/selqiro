'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict');
const {loader, deferred} = require('../helpers/jobs-public-loader.cjs');
const load = loader();
const {FeaturedManagementSession} = load('src/features/featured-management/model/featuredManagementSession.ts');
const {FeaturedRequestError} = load('src/features/featured-management/model/featuredManagementClient.ts');
const {parseFeaturedCommand, featuredOfferKey} = load('src/entities/featured-management/model/protocol.ts');
const U='11111111-1111-4111-8111-111111111111', I='22222222-2222-4222-8222-222222222222';
const J='33333333-3333-4333-8333-333333333333', O='44444444-4444-4444-8444-444444444444';
const E='55555555-5555-4555-8555-555555555555', OTHER='66666666-6666-4666-8666-666666666666';
const START='2026-12-18T12:00:00.000Z', END='2026-12-21T12:00:00.000Z';
const offer=(extra={})=>({kind:'listing',offerId:'9007199254740993',identityId:I,title:'Punane traktor',...extra});
const fresh=(ref, extra={})=>({...ref,eligible:true,canActivate:true,canRevoke:false,status:'none',
 entitlementId:null,startsAt:null,endsAt:null,otherEntitlementCount:0,...extra});
const live=(ref,extra={})=>fresh(ref,{canActivate:false,canRevoke:true,status:'active',entitlementId:E,startsAt:START,endsAt:END,...extra});
const command=(extra={})=>parseFeaturedCommand({expectedUserId:U,expectedIdentityId:I,action:'grant',operationId:O,
 kind:'listing',offerId:'9007199254740993',startsAt:START,endsAt:END,...extra});
const receipt=(cmd, extra={})=>({schemaVersion:1,actorUserId:cmd.expectedUserId,identityId:cmd.expectedIdentityId,
 action:cmd.action,operationId:cmd.operationId,kind:cmd.kind,offerId:cmd.offerId,outcome:'applied',readAt:START,
 receipt:{entitlementId:cmd.entitlementId??E,startsAt:cmd.startsAt??START,endsAt:cmd.endsAt??END,
 state:cmd.action==='grant'?'active':'revoked'},...extra});
function journal() {let stored=null;return {read:()=>stored,write:value=>{stored=value;},clear:value=>{
 if(stored?.operationId===value.operationId)stored=null;},get stored(){return stored;}};}
function fixture(t, options={}) {
 let now=Date.parse(START), admin=options.admin??true, actor;
 const persisted=options.journal??journal(), writes=[], reads=[], checks=[], statuses=new Map();
 const makeActor=(identity=I)=>{const abort=new AbortController();return {expectedUserId:U,expectedIdentityId:identity,
 accessToken:'synthetic-public-user-token',generation:1,signal:abort.signal,abort};};
 const deps={journal:persisted,now:()=>now,uuid:()=>O,
  status:async (scope,request)=>{reads.push(request);if(options.status)return options.status(scope,request);
   return {schemaVersion:1,actorUserId:scope.expectedUserId,identityId:scope.expectedIdentityId,canManage:admin,mode:'test',readAt:new Date(now).toISOString(),
    items:admin?request.offers.map(ref=>statuses.get(featuredOfferKey(ref))??fresh(ref)):[]};},
  mutate:async (scope,cmd)=>{writes.push(cmd);if(options.mutate)return options.mutate(scope,cmd);
   const result=receipt(cmd);statuses.set(featuredOfferKey(cmd),cmd.action==='grant'?live({kind:cmd.kind,offerId:cmd.offerId},
    {startsAt:cmd.startsAt,endsAt:cmd.endsAt}):fresh({kind:cmd.kind,offerId:cmd.offerId}));return result;},
  operation:async (scope,cmd)=>{checks.push(cmd);return options.operation?options.operation(scope,cmd):receipt(cmd,{outcome:'observed'});}};
 const session=new FeaturedManagementSession(deps);
 const bind=(identity=I)=>{actor=makeActor(identity);session.bind(actor,value=>value===actor&&!actor.signal.aborted);return actor;};
 bind();t.after(()=>session.bind(null,()=>false));
 return {session,writes,reads,checks,persisted,statuses,bind,get actor(){return actor;},setAdmin:value=>{admin=value;},
  advance:milliseconds=>{now+=milliseconds;},ready:async (value=offer())=>{session.register(value);await session.refresh();return value;}};
}

test('one identity batches every offer kind with at most 60 exact refs, retaining large listing ids',async t=>{
 const f=fixture(t), refs=Array.from({length:64},(_,i)=>offer({offerId:String(i+1)}));
 refs.push(offer(),offer({kind:'horse_offer',offerId:J}),offer({kind:'service',offerId:E}),offer({kind:'job',offerId:OTHER}));
 refs.forEach(value=>f.session.register(value));await f.session.refresh();
 assert.deepEqual(f.reads.map(value=>value.offers.length),[60,8]);
 assert.equal(f.reads[1].offers[4].offerId,'9007199254740993');assert.equal(Object.keys(f.session.getSnapshot().items).length,68);
 assert.ok(f.reads.every(value=>value.expectedUserId===U&&value.expectedIdentityId===I));
});

test('non-admin capability response exposes no action and cannot send a locally forged confirmation',async t=>{
 const f=fixture(t,{admin:false});await f.ready();f.session.open('listing:9007199254740993','grant');f.session.choosePeriod(3);await f.session.confirm();
 assert.equal(f.session.getSnapshot().canManage,false);assert.equal(f.session.getSnapshot().dialog,null);assert.equal(f.writes.length,0);
});

test('foreign identity and locally unpublished offers cannot be activated',async t=>{
 const f=fixture(t);const foreign=offer({offerId:'5',identityId:OTHER}), draft=offer({eligible:false});
 f.session.register(foreign);await f.ready(draft);
 assert.ok(f.reads.flatMap(value=>value.offers).every(ref=>ref.offerId!=='5'));
 f.session.open('listing:5','grant');f.session.open('listing:9007199254740993','grant');
 assert.equal(f.session.getSnapshot().dialog,null);assert.equal(f.writes.length,0);
});

test('opening a grant never selects a period or writes; explicit confirmation without a choice does nothing',async t=>{
 const f=fixture(t);await f.ready();f.session.open('listing:9007199254740993','grant');
 assert.equal(f.session.getSnapshot().dialog.period,null);await f.session.confirm();
 assert.equal(f.writes.length,0);assert.equal(f.persisted.stored,null);
});

test('free 1, 3 and 7-day choices show and send the same explicit period only after confirmation',async t=>{
 for(const days of [1,3,7]) {
  const f=fixture(t);await f.ready();f.session.open('listing:9007199254740993','grant');f.session.choosePeriod(days);
  const before=f.session.getSnapshot().dialog.period;assert.equal(before.days,days);
  assert.equal(Date.parse(before.endsAt)-Date.parse(before.startsAt),days*86400000);assert.equal(f.writes.length,0);
  await f.session.confirm();assert.equal(f.writes.length,1);assert.equal(f.writes[0].startsAt,before.startsAt);assert.equal(f.writes[0].endsAt,before.endsAt);
  assert.equal(f.writes[0].expectedIdentityId,I);assert.equal(f.writes[0].offerId,'9007199254740993');
  assert.equal(f.session.getSnapshot().dialog.phase,'success');assert.equal(f.persisted.stored,null);
 }
});

test('double confirmation sends one command and stores it before the network call',async t=>{
 const pending=deferred();let observed;
 const f=fixture(t,{mutate:async (_actor,cmd)=>{observed=f.persisted.stored;return pending.promise;}});
 await f.ready();f.session.open('listing:9007199254740993','grant');f.session.choosePeriod(3);
 const first=f.session.confirm(),second=f.session.confirm();assert.equal(f.writes.length,1);assert.equal(observed.operationId,O);
 assert.equal(f.session.getSnapshot().dialog.phase,'saving');f.session.close();assert.notEqual(f.session.getSnapshot().dialog,null);
 pending.resolve(receipt(f.writes[0]));await Promise.all([first,second]);assert.equal(f.writes.length,1);
});

test('a stale start time requires a fresh explicit duration selection',async t=>{
 const f=fixture(t);await f.ready();f.session.open('listing:9007199254740993','grant');f.session.choosePeriod(3);f.advance(121000);await f.session.confirm();
 assert.equal(f.writes.length,0);assert.equal(f.session.getSnapshot().dialog.period,null);assert.equal(f.session.getSnapshot().dialog.notice,'stalePeriod');
 f.session.choosePeriod(3);await f.session.confirm();assert.equal(f.writes[0].startsAt,'2026-12-18T12:02:01.000Z');
});

test('lost mutation reply triggers read-only recovery, with no second write or new operation id',async t=>{
 const f=fixture(t,{mutate:async ()=>{throw Error('connection lost');}});await f.ready();
 f.session.open('listing:9007199254740993','grant');f.session.choosePeriod(3);await f.session.confirm();
 assert.equal(f.writes.length,1);assert.equal(f.checks.length,1);assert.deepEqual(f.checks[0],f.writes[0]);
 assert.equal(f.session.getSnapshot().dialog.phase,'success');assert.equal(f.persisted.stored,null);
});

test('an uncertain read keeps the command durable and only Check result is allowed',async t=>{
 const f=fixture(t,{mutate:async ()=>{throw Error('lost');},operation:async ()=>{throw Error('offline');}});
 await f.ready();f.session.open('listing:9007199254740993','grant');f.session.choosePeriod(1);await f.session.confirm();
 assert.equal(f.session.getSnapshot().dialog.phase,'unknown');assert.ok(f.persisted.stored);
 await f.session.confirm();await f.session.check();assert.equal(f.writes.length,1);assert.equal(f.checks.length,2);
 f.session.close();f.session.open('listing:9007199254740993','grant');assert.equal(f.session.getSnapshot().dialog.phase,'unknown');
});

test('not_found is not proof of rollback and never unlocks a second mutation',async t=>{
 const f=fixture(t,{mutate:async ()=>{throw Error('lost');},operation:async (_actor,cmd)=>receipt(cmd,{outcome:'not_found',receipt:null})});
 await f.ready();f.session.open('listing:9007199254740993','grant');f.session.choosePeriod(7);await f.session.confirm();
 assert.equal(f.session.getSnapshot().dialog.notice,'notFound');assert.equal(f.session.getSnapshot().dialog.phase,'unknown');
 await f.session.confirm();assert.equal(f.writes.length,1);assert.ok(f.session.getSnapshot().pending);
});

test('reloading a tab restores its pending command and checks it without any mutation',async t=>{
 const store=journal(), pending=command();store.write(pending);
 const f=fixture(t,{journal:store});await f.ready();assert.equal(f.session.getSnapshot().pending.operationId,O);
 f.session.open('listing:9007199254740993','grant');await f.session.check();
 assert.equal(f.writes.length,0);assert.deepEqual(f.checks,[pending]);assert.equal(f.session.getSnapshot().dialog.phase,'success');
});

test('an identity abort closes the dialog immediately and discards a late successful write reply',async t=>{
 const pending=deferred(), f=fixture(t,{mutate:()=>pending.promise});await f.ready();
 f.session.open('listing:9007199254740993','grant');f.session.choosePeriod(1);const promise=f.session.confirm();
 f.actor.abort.abort();assert.equal(f.session.getSnapshot().dialog,null);assert.equal(f.session.getSnapshot().canManage,null);
 pending.resolve(receipt(f.writes[0]));await promise;
 assert.equal(f.session.getSnapshot().dialog,null);assert.ok(f.persisted.stored);assert.equal(f.checks.length,0);
});

test('switching identity during a status read cannot adopt old capability or offers',async t=>{
 const deferredStatus=deferred(), f=fixture(t,{status:()=>deferredStatus.promise});f.session.register(offer());
 const reading=f.session.refresh();f.bind(OTHER);
 deferredStatus.resolve({schemaVersion:1,actorUserId:U,identityId:I,canManage:true,mode:'test',readAt:START,items:[fresh({kind:'listing',offerId:'9007199254740993'})]});
 await reading;assert.equal(f.session.getSnapshot().canManage,null);assert.deepEqual(f.session.getSnapshot().items,{});
});

test('existing featuring can be ended after the offer is unpublished, with a separate confirmation',async t=>{
 const f=fixture(t), ref={kind:'listing',offerId:'9007199254740993'};
 f.statuses.set(featuredOfferKey(ref),live(ref,{eligible:false}));await f.ready(offer({eligible:false}));
 f.session.open(featuredOfferKey(ref),'grant');assert.equal(f.session.getSnapshot().dialog,null);
 f.session.open(featuredOfferKey(ref),'revoke');assert.equal(f.writes.length,0);assert.equal(f.session.getSnapshot().dialog.phase,'choose');
 await f.session.confirm();assert.equal(f.writes[0].action,'revoke');assert.equal(f.writes[0].entitlementId,E);
 assert.equal(f.session.getSnapshot().dialog.phase,'success');
});

test('a newly changed entitlement cannot be stopped through an old confirmation',async t=>{
 const f=fixture(t), ref={kind:'listing',offerId:'9007199254740993'};
 f.statuses.set(featuredOfferKey(ref),live(ref));await f.ready();f.session.open(featuredOfferKey(ref),'revoke');
 f.statuses.set(featuredOfferKey(ref),live(ref,{entitlementId:OTHER}));await f.session.refresh();await f.session.confirm();
 assert.equal(f.writes.length,0);assert.equal(f.session.getSnapshot().dialog.notice,'unavailable');
});

test('a disabled owner row cannot be opened or confirmed while another row action is pending',async t=>{
 const f=fixture(t);await f.ready(offer({disabled:true}));f.session.open('listing:9007199254740993','grant');assert.equal(f.session.getSnapshot().dialog,null);
 f.session.register(offer());f.session.open('listing:9007199254740993','grant');f.session.choosePeriod(1);
 f.session.register(offer({disabled:true}));await f.session.confirm();assert.equal(f.writes.length,0);
});

test('failure to persist a pending operation prevents the write',async t=>{
 const f=fixture(t,{journal:{read:()=>null,write:()=>{throw Error('quota');},clear:()=>{}}});await f.ready();
 f.session.open('listing:9007199254740993','grant');f.session.choosePeriod(3);await f.session.confirm();
 assert.equal(f.writes.length,0);assert.equal(f.session.getSnapshot().dialog.notice,'storageError');
});

test('a definite server rejection clears the pending command and never reports success',async t=>{
 const f=fixture(t,{mutate:async ()=>{throw new FeaturedRequestError('refused');}});await f.ready();
 f.session.open('listing:9007199254740993','grant');f.session.choosePeriod(3);await f.session.confirm();
 assert.equal(f.checks.length,0);assert.equal(f.session.getSnapshot().dialog.phase,'error');assert.equal(f.persisted.stored,null);
});

test('a failed journal clear keeps the operation locked even after a definite rejection',async t=>{
 const persisted=journal(), broken={read:persisted.read,write:persisted.write,clear:()=>{throw Error('storage unavailable');}};
 const f=fixture(t,{journal:broken,mutate:async ()=>{throw new FeaturedRequestError('refused');}});await f.ready();
 f.session.open('listing:9007199254740993','grant');f.session.choosePeriod(3);await f.session.confirm();
 assert.equal(f.session.getSnapshot().pending.operationId,O);assert.equal(f.session.getSnapshot().storageError,true);
 assert.equal(f.session.getSnapshot().dialog.phase,'unknown');await f.session.confirm();assert.equal(f.writes.length,1);
});

test('a scheduled receipt keeps its exact future window; unchanged revoke is terminal success',async t=>{
 const store=journal(), cmd=command({startsAt:'2026-12-19T12:00:00.000Z'});store.write(cmd);
 const f=fixture(t,{journal:store,operation:async (_actor,value)=>receipt(value,{outcome:'observed',receipt:{entitlementId:E,startsAt:value.startsAt,endsAt:value.endsAt,state:'scheduled'}})});
 await f.ready();f.session.openPending();await f.session.check();
 assert.equal(f.session.getSnapshot().dialog.result.receipt.state,'scheduled');assert.equal(f.session.getSnapshot().dialog.result.receipt.startsAt,cmd.startsAt);
 const g=fixture(t,{mutate:async (_actor,value)=>receipt(value,{outcome:'unchanged'})});g.statuses.set('listing:9007199254740993',live({kind:'listing',offerId:'9007199254740993'}));
 await g.ready();g.session.open('listing:9007199254740993','revoke');await g.session.confirm();assert.equal(g.session.getSnapshot().dialog.phase,'success');
});

test('old readback completion cannot unlock or replace a new identity’s pending result',async t=>{
 const waiting=deferred(), store=journal();store.write(command());
 const f=fixture(t,{journal:store,operation:()=>waiting.promise});await f.ready();f.session.openPending();const old=f.session.check();
 f.actor.abort.abort();f.bind(OTHER);waiting.resolve(receipt(command(),{outcome:'observed'}));await old;
 assert.equal(f.session.getSnapshot().dialog,null);assert.ok(store.stored);assert.equal(f.writes.length,0);
});

test('browser API uses only same-origin bearer transport and exact actor-bound public command',async t=>{
 const previous=global.window;t.after(()=>{global.window=previous;});global.window={location:{origin:'https://selqiro.vercel.app'}};
 const calls=[], cmd=command(), actor={expectedUserId:U,expectedIdentityId:I,accessToken:'synthetic-user-jwt',generation:1,signal:new AbortController().signal};
 const clientLoad=loader({'src/entities/listing/api/privateUploadHttp.ts':{privateUploadHttp:async (_fetch,url,init,options)=>{
  calls.push({url,init,options});return {status:200,json:receipt(cmd)};}}});
 const client=clientLoad('src/features/featured-management/model/featuredManagementClient.ts');
 await client.mutateFeaturedManagement(actor,cmd);await client.readFeaturedManagementOperation(actor,cmd);
 assert.deepEqual(calls.map(call=>call.url),['https://selqiro.vercel.app/api/v2/featured-management/grant','https://selqiro.vercel.app/api/v2/featured-management/operation']);
 assert.equal(calls[0].init.headers.authorization,'Bearer synthetic-user-jwt');assert.deepEqual(JSON.parse(calls[0].init.body),cmd);
 assert.equal(calls[0].options.timeoutMs,20000);assert.equal(calls[0].options.responseBytes,65536);
 await assert.rejects(client.mutateFeaturedManagement(actor,{...cmd,expectedIdentityId:OTHER}));assert.equal(calls.length,2);
});

test('browser API rejects wrong-actor or malformed success envelopes instead of painting success',async t=>{
 const previous=global.window;t.after(()=>{global.window=previous;});global.window={location:{origin:'https://selqiro.vercel.app'}};
 const cmd=command(), actor={expectedUserId:U,expectedIdentityId:I,accessToken:'synthetic-user-jwt',generation:1,signal:new AbortController().signal};
 for(const bad of [{...receipt(cmd),identityId:OTHER},{...receipt(cmd),receipt:null},{...receipt(cmd),operationId:OTHER}]) {
  let count=0;const api=loader({'src/entities/listing/api/privateUploadHttp.ts':{privateUploadHttp:async ()=>{count++;return {status:200,json:bad};}}})('src/features/featured-management/model/featuredManagementClient.ts');
  await assert.rejects(api.mutateFeaturedManagement(actor,cmd));assert.equal(count,1);
 }
});

test('browser journal stores no token, keeps commands scoped, and refuses malformed pending data',t=>{
 const previous=global.window;t.after(()=>{global.window=previous;});const data=new Map();global.window={sessionStorage:{getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key)}};
 const {browserFeaturedPendingJournal}=load('src/features/featured-management/model/featuredPendingJournal.ts');
 const store=browserFeaturedPendingJournal(), cmd=command();store.write(cmd);assert.deepEqual(store.read(U,I),cmd);assert.equal(store.read(U,OTHER),null);
 assert.ok([...data.values()].every(value=>!value.includes('token')));const name=[...data.keys()][0];data.set(name,'{"action":"grant"}');assert.throws(()=>store.read(U,I));
 data.set(name,JSON.stringify(cmd));store.clear(cmd);assert.equal(store.read(U,I),null);
});

test('modal Tab wraps both ways, treats checked radio groups as one stop, and skips unavailable controls',()=>{
 const {trapFeaturedDialogTab}=load('src/features/featured-management/model/featuredDialogFocus.ts');
 let focused=null, prevented=0;
 const control=(name,extra={})=>({tagName:'BUTTON',tabIndex:0,matches:()=>false,closest:()=>null,getClientRects:()=>[{}],
  focus(){focused=name;},...extra});
 const radios=[1,3,7].map(value=>control('radio'+value,{tagName:'INPUT',type:'radio',name:'period',form:null,checked:value===3}));
 const cancel=control('cancel'),confirm=control('confirm'),disabled=control('disabled',{matches:()=>true});
 const document={activeElement:confirm},node={ownerDocument:document,querySelectorAll:()=>[...radios,cancel,confirm,disabled],focus(){focused='dialog';}};
 const event=(shiftKey=false,key='Tab')=>({key,shiftKey,preventDefault(){prevented++;}});
 trapFeaturedDialogTab(node,event());assert.equal(focused,'radio3');
 document.activeElement=radios[1];trapFeaturedDialogTab(node,event(true));assert.equal(focused,'confirm');
 document.activeElement=radios[1];trapFeaturedDialogTab(node,event());assert.equal(focused,'cancel');
 trapFeaturedDialogTab(node,event(false,'ArrowRight'));assert.equal(prevented,3);
 node.querySelectorAll=()=>[disabled];trapFeaturedDialogTab(node,event());assert.equal(focused,'dialog');
});

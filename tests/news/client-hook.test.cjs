const test=require('node:test'),assert=require('node:assert/strict');
const {clientHookHarness}=require('./client-hook-harness.cjs');
const {actor,parseNewsResponse,groups,collection,check,deferred,P,OTHER,S}=require('./client-fixtures.cjs');
async function fixture(work){
  const before=Object.getOwnPropertyDescriptor(globalThis,'document'),events=new Set(),providerListeners=new Set(),followListeners=new Set();
  const doc={visibilityState:'visible',addEventListener(type,fn){events.add(fn);},removeEventListener(type,fn){events.delete(fn);}};
  Object.defineProperty(globalThis,'document',{configurable:true,value:doc});
  let generation=1,controller=new AbortController(),who=actor({generation,signal:controller.signal}),revision=0,followRevision=0,held=null;
  const calls=[];let responder=async(query,who)=>parseNewsResponse(query.mode==='publisher'?collection():query.mode==='refresh-check'?check():groups({actorIdentityId:who.expectedIdentityId}));
  function changeActor(patch={}){controller.abort();controller=new AbortController();who=actor({...who,...patch,generation:++generation,signal:controller.signal});}
  const isCurrent=value=>value===who&&!value.signal.aborted,refresh=()=>changeActor();
  const h=clientHookHarness({
    'src/features/listing-conversation/model/useConversationActor.ts':{useConversationActor:()=>({actor:who,isCurrent,refresh,loading:false,anonymous:!who,error:null})},
    'src/shared/provider-controls/useViewerReadScope.ts':{useProviderControlRevision:()=>revision},
    'src/shared/provider-controls/providerControlEvents.ts':{providerControlRevision:()=>revision,subscribeProviderControlChanges(fn){providerListeners.add(fn);return()=>providerListeners.delete(fn);}},
    'src/features/profile-following/model/profileFollowingEvents.ts':{profileFollowingRevision:()=>followRevision,subscribeProfileFollowingChanges(fn){followListeners.add(fn);return()=>followListeners.delete(fn);}},
    'src/features/news/api/newsClient.ts':{newsClient:{read:async(who,query,signal)=>{calls.push({who,query,signal});return responder(query,who,signal);}}},
    'src/features/news/model/newsReturnContext.ts':{readNewsSourceReturn:()=>null,clearNewsReturn(){held=null;},restoreNewsAnchor(){},saveNewsReturn(value){held=value;}},
  });
  const {useNews}=h.load('src/features/news/model/useNews.ts');
  try{await work({h,calls,mount:()=>h.mount(useNews),changeActor,reply(fn){responder=fn;},beforeEffects:()=>h.renderWithoutEffects(useNews),
    provider(){revision++;for(const fn of [...providerListeners])fn();},following(){followRevision++;for(const fn of [...followListeners])fn();},
    document(value){doc.visibilityState=value;for(const fn of [...events])fn();}});}finally{h.close();assert.equal(providerListeners.size,0);assert.equal(followListeners.size,0);assert.equal(events.size,0);if(before)Object.defineProperty(globalThis,'document',before);else delete globalThis.document;}
}
test('new identity render cannot display previous identity content before effect cleanup',async()=>fixture(async f=>{
  f.mount();await f.h.flush();assert.equal(f.h.current.view.phase,'ready');f.changeActor({expectedIdentityId:OTHER});
  const rendered=f.beforeEffects();assert.equal(rendered.view.page,null);const count=f.calls.length;await rendered.next();assert.equal(f.calls.length,count);
}));
test('late publisher response after identity switch never enters the next identity view',async()=>fixture(async f=>{
  const late=deferred();f.reply((query,who)=>query.mode==='publisher'?late.promise:Promise.resolve(parseNewsResponse(query.mode==='refresh-check'?check({actorIdentityId:who.expectedIdentityId}):groups({actorIdentityId:who.expectedIdentityId}))));
  f.mount();await f.h.flush();const pending=f.h.current.openCollection(P,'listings',{getBoundingClientRect:()=>({top:200})});
  const old=f.calls.at(-1);f.changeActor({expectedIdentityId:OTHER});await f.h.flush();assert.equal(old.signal.aborted,true);
  late.resolve(parseNewsResponse(collection()));await pending;await f.h.flush();assert.equal(f.h.current.view.page.actorIdentityId,OTHER);assert.equal(f.h.current.view.collection,null);
}));
test('provider change clears old content and rereads same snapshot; follow changes create a fresh author scope',async()=>fixture(async f=>{
  f.mount();await f.h.flush();f.provider();await f.h.flush();
  const restored=f.calls.filter(call=>call.query.mode==='groups').at(-1);assert.equal(restored.query.snapshot,S);
  f.following();await f.h.flush();const fresh=f.calls.filter(call=>call.query.mode==='groups').at(-1);assert.equal(fresh.query.snapshot,undefined);
}));
test('hidden document retires current view and visible reentry rechecks under fresh actor lifetime',async()=>fixture(async f=>{
  f.mount();await f.h.flush();const captured=f.h.current;f.document('hidden');await captured.checkNew();await f.h.flush();assert.equal(f.h.current.view.page,null);
  const before=f.calls.length;f.document('visible');await f.h.flush();assert.ok(f.calls.length>before);assert.equal(f.h.current.view.phase,'ready');
}));

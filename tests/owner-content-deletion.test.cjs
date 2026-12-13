/* Real source; isolated transports and controller/JSX behavior only. Native SQL
 * authorization and cleanup tests live in my-area-management/sql. No live data. */
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ts=require('typescript'),root=path.resolve(__dirname,'..');
const U='11111111-1111-4111-8111-111111111111',I='22222222-2222-4222-8222-222222222222';
const H='33333333-3333-4333-8333-333333333333',K='44444444-4444-4444-8444-444444444444',J='55555555-5555-4555-8555-555555555555';
const actor={userId:U,identityId:I},plain=x=>JSON.parse(JSON.stringify(x));
const wait=()=>new Promise(r=>setImmediate(r));
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
function realm(overrides={}) {
 const cache=new Map();
 function load(rel) {
  const file=path.resolve(root,rel),name=path.relative(root,file).split(path.sep).join('/');assert(file.startsWith(root+path.sep));
  if(Object.hasOwn(overrides,name))return overrides[name];
  if(cache.has(file))return cache.get(file).exports;
  if(name==='src/shared/i18n/V2LanguageProvider.tsx')return {useV2Translation:catalog=>({language:'et',t:(key,params)=>load('lib/i18n/useTranslation.ts').getCatalogTranslation('et',catalog,key,params)})};
  const module={exports:{}};cache.set(file,module);
  const source=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,reportDiagnostics:true,
   compilerOptions:{target:ts.ScriptTarget.ES2017,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}});
  assert.deepEqual(source.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error),[]);
  function localRequire(name) {
   if(name==='react/jsx-runtime')return {jsx:(type,props,key)=>({type,props,key}),jsxs:(type,props,key)=>({type,props,key}),Fragment:'fragment'};
   if(name==='next/link')return {__esModule:true,default:props=>({type:'a',props})};
   if(name==='react')return overrides.react??{useState:x=>[typeof x==='function'?x():x,()=>{}],useRef:x=>({current:x}),useEffect(){},useMemo:f=>f(),useCallback:f=>f};
   assert(name.startsWith('.')||name.startsWith('@/'),'external dependency '+name);
   const target=name.startsWith('@/')?path.join(root,name.slice(2)):path.resolve(path.dirname(file),name);
   return load(fs.existsSync(target+'.ts')?target+'.ts':target+'.tsx');
  }
  const bindings={module,exports:module.exports,require:localRequire,Date,JSON,Object,Array,Set,Map,Promise,Error,
   Number,String,BigInt,Intl,AbortController,AbortSignal,URL,TextEncoder,setTimeout,clearTimeout,fetch:overrides.fetch,
   crypto:{randomUUID:()=>K},window:overrides.window??{location:{origin:'https://test.invalid'}},process:{env:{}}};
  // Modules share the normal JavaScript object realm, as they do in a browser.
  // Per-module lexical bindings still isolate transports and avoid live globals.
  vm.runInThisContext('(function('+Object.keys(bindings).join(',')+'){'+source.outputText+'\n})',
   {filename:file,timeout:2000})(...Object.values(bindings));
  return module.exports;
 }
 return load;
}
const Session=realm()('src/features/my-area-management/model/ownerContentDeletionSession.ts').OwnerContentDeletionSession;
const candidate={key:'horse_offer:'+H,title:'Test horse'};
function harness(overrides={}) {
 let context=actor,observed=actor;
 const calls={prepare:0,remove:0,read:0,removed:[],refresh:0};
 const deps={context:()=>context,actor:async()=>observed,prepare:async(c,a)=>{calls.prepare++;return {...c,actor:a,command:K};},
  remove:async()=>{calls.remove++;return {deleted:true,filesRemaining:2};},read:async()=>{calls.read++;return {deleted:true,filesRemaining:2};},
  removed:(...args)=>calls.removed.push(plain(args)),refresh:async()=>{calls.refresh++;},...overrides};
 const session=new Session(deps);session.activate();return {session,calls,deps,setContext:a=>{context=a;session.syncContext();},setObserved:a=>{observed=a;}};
}
test('preparing and cancelling a single immutable confirmation sends no mutation',async()=>{
 const h=harness();await h.session.request(candidate);assert.equal(h.calls.prepare,1);assert.equal(h.calls.remove,0);
 const captured=h.session.getSnapshot().confirmation;assert(Object.isFrozen(captured));assert(Object.isFrozen(captured.actor));
 h.session.cancel();await h.session.confirm(captured);assert.equal(h.calls.remove,0);assert.equal(h.session.getSnapshot().confirmation,null);
});
test('double confirmation dispatches one write and one authoritative read before removing the row',async()=>{
 const q=deferred(),h=harness({remove:async()=>{h.calls.remove++;await q.promise;return {deleted:true,filesRemaining:1};}});
 await h.session.request(candidate);const target=h.session.getSnapshot().confirmation;
 const one=h.session.confirm(target),two=h.session.confirm(target);await wait();assert.equal(h.calls.remove,1);assert.equal(h.calls.removed.length,0);
 q.resolve();await Promise.all([one,two]);assert.equal(h.calls.read,1);assert.equal(h.calls.removed.length,1);
 assert.equal(h.session.getSnapshot().feedback,'cleanupPending');assert.equal(h.session.isBlocking(),false);
});
test('lost write response retains exact target through reload and recovery never repeats the write',async()=>{
 const h=harness({remove:async()=>{h.calls.remove++;throw Error('response lost');}});await h.session.request(candidate);await h.session.confirm();
 const target=h.session.getSnapshot().recovery;assert(target);assert.equal(h.calls.read,0);assert.equal(h.calls.removed.length,0);
 h.session.invalidate();h.session.syncContext();assert.equal(h.session.getSnapshot().recovery,target);
 await h.session.request(candidate);await h.session.confirm();assert.equal(h.calls.remove,1);
 await h.session.check(target);assert.equal(h.calls.remove,1);assert.equal(h.calls.read,1);assert.equal(h.calls.removed.length,1);
});
test('acknowledged write with unavailable read remains uncertain until explicit recovery',async()=>{
 const h=harness({read:async()=>{h.calls.read++;throw Error('read unavailable');}});await h.session.request(candidate);await h.session.confirm();
 assert.equal(h.calls.remove,1);assert.equal(h.calls.removed.length,0);assert(h.session.getSnapshot().recovery);
 h.deps.read=async()=>{h.calls.read++;return {deleted:true,filesRemaining:0};};await h.session.check();
 assert.equal(h.calls.remove,1);assert.equal(h.calls.removed.length,1);assert.equal(h.session.getSnapshot().feedback,'deleted');
});
test('present result refreshes the list and requires a new confirmation before another write',async()=>{
 const h=harness({remove:async()=>{h.calls.remove++;throw Error('unknown');}});await h.session.request(candidate);await h.session.confirm();
 const old=h.session.getSnapshot().recovery;h.deps.read=async()=>{h.calls.read++;return {deleted:false,filesRemaining:0};};await h.session.check();
 assert.equal(h.calls.refresh,1);assert.equal(h.session.getSnapshot().feedback,'present');assert.equal(h.calls.removed.length,0);
 await h.session.confirm(old);assert.equal(h.calls.remove,1);await h.session.request(candidate);assert.notEqual(h.session.getSnapshot().confirmation,old);
});
test('identity change while preparing cannot restore an old confirmation',async()=>{
 const q=deferred(),h=harness({prepare:async(c,a)=>{await q.promise;return {...c,actor:a};}});
 const pending=h.session.request(candidate);await wait();h.setContext({...actor,identityId:J});h.setObserved({...actor,identityId:J});q.resolve();await pending;
 assert.equal(h.session.getSnapshot().confirmation,null);assert.equal(h.calls.remove,0);
});
test('A-B-A during awaited dispatch precheck cannot revive a previous confirmation',async()=>{
 const q=deferred(),h=harness();await h.session.request(candidate);h.deps.actor=()=>q.promise;
 const pending=h.session.confirm();h.setContext({...actor,identityId:J});h.setContext(actor);q.resolve(actor);await pending;
 assert.equal(h.calls.remove,0);assert.equal(h.session.getSnapshot().confirmation,null);
});
test('A-B-A during final actor read cannot remove a new context row or show stale success',async()=>{
 const q=deferred(),h=harness();await h.session.request(candidate);let reads=0;
 h.deps.actor=async()=>++reads===2?q.promise:actor;
 const pending=h.session.confirm();await wait();h.setContext({...actor,identityId:J});h.setContext(actor);q.resolve(actor);await pending;
 assert.equal(h.calls.remove,1);assert.equal(h.calls.removed.length,0);assert.equal(h.session.getSnapshot().feedback,null);
});
test('unknown operation stays scoped when changing to another identity and back',async()=>{
 const h=harness({remove:async()=>{h.calls.remove++;throw Error('lost');}});await h.session.request(candidate);await h.session.confirm();
 const target=h.session.getSnapshot().recovery;h.setContext({...actor,identityId:J});assert.equal(h.session.getSnapshot().recovery,null);
 h.setContext(actor);assert.equal(h.session.getSnapshot().recovery,target);await h.session.check();assert.equal(h.calls.remove,1);
});
test('wrong fresh actor clears confirmation and triggers owner refresh before any write',async()=>{
 const h=harness();await h.session.request(candidate);h.setObserved({...actor,identityId:J});await h.session.confirm();
 assert.equal(h.calls.remove,0);assert.equal(h.calls.refresh,1);assert.equal(h.session.getSnapshot().confirmation,null);
});
for(const result of [{deleted:false,filesRemaining:0},{deleted:true,filesRemaining:-1},{deleted:'yes',filesRemaining:0}])
 test('unsafe acknowledgement never removes row '+JSON.stringify(result),async()=>{
  const h=harness({remove:async()=>{h.calls.remove++;return result;}});await h.session.request(candidate);await h.session.confirm();
  assert.equal(h.calls.removed.length,0);assert(h.session.getSnapshot().recovery);assert.equal(h.calls.remove,1);
 });
const contract=realm()('src/entities/owner-content-removal/model/contract.ts');
const input={actor,contentType:'horse_offer',contentId:H,expectedRevision:'9007199254740993',requestKey:K};
const wire=()=>({schema_version:1,actor_user_id:U,identity_id:I,content_type:'horse_offer',content_id:H,
 expected_revision:input.expectedRevision,request_key:K,state:'removed',files_remaining:2,removed_at:'2026-12-13T12:00:00.123456Z'});
test('receipt preserves bigint revision and immutable exact actor/content/request lineage',()=>{
 const result=contract.parseOwnerContentRemovalReceipt(wire(),input);assert.equal(result.expectedRevision,input.expectedRevision);assert(Object.isFrozen(result));
 assert.deepEqual(plain(result.actor),actor);assert.equal(result.filesRemaining,2);
 const flat={expectedUserId:U,expectedIdentityId:I,contentType:'horse_offer',contentId:H,expectedRevision:input.expectedRevision,requestKey:K};
 assert.deepEqual(plain(contract.copyOwnerContentRemovalCommand(flat)),flat);assert.equal(contract.parseOwnerContentRemovalReceipt(wire(),flat).state,'removed');
});
for(const [field,value] of [['actor_user_id',J],['identity_id',J],['content_id',J],['content_type','service'],['request_key',J],
 ['expected_revision','9007199254740992'],['expected_revision',9007199254740993],['state','archived'],['files_remaining',-1],
 ['files_remaining','0'],['removed_at',null],['removed_at','invalid'],['extra','leak']])
 test('receipt rejects wrong lineage or malformed finality '+field,()=>assert.throws(()=>contract.parseOwnerContentRemovalReceipt({...wire(),[field]:value},input),e=>e.code==='unknown'));
test('not_found is a read of an owned object, never a successful deletion',()=>{
 assert.equal(contract.parseOwnerContentRemovalReceipt({...wire(),state:'not_found',files_remaining:0,removed_at:null},input).state,'not_found');
 assert.throws(()=>contract.parseOwnerContentRemovalReceipt({...wire(),state:'not_found'},input));
});
const final=(over={})=>({schema_version:1,attempt_id:H,request_key:K,actor_user_id:U,identity_id:I,listing_id:'9007199254740993',
 state:'published',published_at:'2026-12-13T12:00:00.123456Z',content_deleted:false,files_remaining:0,...over});
const listing={key:'listing:9007199254740993',contentType:'listing',contentId:'9007199254740993',identityId:I,title:'Listing'};
function adapter(overrides={}) {
 const calls=[];
 const load=realm({
  'src/entities/listing/api/publicationJourneyClient.ts':{publicationJourneyRequest:async(a,action,body,signal)=>{
   calls.push({a:plain(a),action,body:plain(body)});assert(signal instanceof AbortSignal);return overrides.ordinary?.(action,calls.length);}},
  'src/entities/horse-offer/api/horsePublicationClient.ts':{horsePublicationRequest:async(a,action,body)=>{calls.push({action,body});return overrides.horse?.(action);}},
  'src/entities/owner-content-removal/api/client.ts':{removeOwnerContent:async input=>{calls.push({action:'generic-remove',input:plain(input)});return {state:'removed',filesRemaining:1};},
   readOwnerContentRemoval:async input=>{calls.push({action:'generic-read',input:plain(input)});return {state:'removed',filesRemaining:1};}},
  'src/entities/legacy-listing-removal/api/client.ts':{
   prepareLegacyListingRemoval:async input=>{calls.push({action:'legacy-prepare',input:plain(input)});
    return overrides.legacyPrepare?overrides.legacyPrepare(input):{...input,title:'Current canonical listing title',revisionHash:'a'.repeat(64)};},
   removeLegacyListing:async input=>{calls.push({action:'legacy-remove',input:plain(input)});
    return overrides.legacyRemove?overrides.legacyRemove(input):{state:'removed',filesRemaining:1};},
   readLegacyListingRemoval:async input=>{calls.push({action:'legacy-read',input:plain(input)});return {state:'removed',filesRemaining:1};}},
 });return {api:load('src/features/my-area/model/ownerListingDeletionClient.ts'),calls,
  Session:load('src/features/my-area-management/model/ownerContentDeletionSession.ts').OwnerContentDeletionSession};
}
test('ordinary adapter keeps numeric IDs as text and uses existing final removal plus separate outcome read',async()=>{
 const deleted=final({state:'deleted',content_deleted:true});
 const h=adapter({ordinary:(action,n)=>action==='remove'?deleted:{receipt:n===1?final():deleted,activity:n===1?{}:null,images:[]}});
 const target=await h.api.prepareOwnerListingDeletion(listing,actor);
 assert.equal((await h.api.removeOwnerListing(target)).deleted,true);assert.equal((await h.api.readOwnerListingDeletion(target)).deleted,true);
 assert.deepEqual(h.calls.map(x=>x.action),['owner-status','remove','owner-status']);assert.equal(h.calls[1].body.listingId,listing.contentId);
});
test('unmanaged ordinary listing prepares the canonical title and snapshot before a separate legacy confirmation',async()=>{
 const h=adapter({ordinary:()=>({receipt:null,activity:null,images:[]})});
 const s=new h.Session({context:()=>actor,actor:async()=>actor,prepare:h.api.prepareOwnerListingDeletion,
  remove:h.api.removeOwnerListing,read:h.api.readOwnerListingDeletion,removed:()=>{}});s.activate();
 await s.request(listing);const target=s.getSnapshot().confirmation;assert(target);
 assert.equal(target.title,'Current canonical listing title');assert.equal(target.ordinaryReceipt,null);
 assert.deepEqual(plain(target.legacyRemoval),{expectedUserId:U,expectedIdentityId:I,listingId:listing.contentId,expectedRevision:'a'.repeat(64),requestKey:K});
 assert.deepEqual(h.calls.map(x=>x.action),['owner-status','legacy-prepare']);
 await s.confirm(target);assert.deepEqual(h.calls.map(x=>x.action),['owner-status','legacy-prepare','legacy-remove','legacy-read']);
 assert.equal(s.getSnapshot().feedback,'cleanupPending');
});
test('legacy preparation failure has no confirmation, direct write or deletion',async()=>{
 const h=adapter({ordinary:()=>({receipt:null,activity:null,images:[]}),legacyPrepare:()=>{throw Error('conflict');}});
 const s=new h.Session({context:()=>actor,actor:async()=>actor,prepare:h.api.prepareOwnerListingDeletion,
  remove:h.api.removeOwnerListing,read:h.api.readOwnerListingDeletion,removed:()=>assert.fail('unconfirmed row removed')});s.activate();
 await s.request(listing);assert.equal(s.getSnapshot().confirmation,null);assert.equal(s.getSnapshot().feedback,'prepareFailed');await s.confirm();
 assert.deepEqual(h.calls.map(x=>x.action),['owner-status','legacy-prepare']);
});
test('failed managed deletion never falls back to the legacy write path',async()=>{
 const h=adapter({ordinary:action=>{if(action==='remove')throw Error('response lost');return {receipt:final(),activity:{},images:[]};}});
 const target=await h.api.prepareOwnerListingDeletion(listing,actor);await assert.rejects(h.api.removeOwnerListing(target));
 await h.api.readOwnerListingDeletion(target);assert.deepEqual(h.calls.map(x=>x.action),['owner-status','remove','owner-status']);
});
test('unknown legacy deletion recovers only with its original hash and request key read',async()=>{
 const h=adapter({ordinary:()=>({receipt:null,activity:null,images:[]}),legacyRemove:()=>{throw Error('response lost');}});
 const s=new h.Session({context:()=>actor,actor:async()=>actor,prepare:h.api.prepareOwnerListingDeletion,
  remove:h.api.removeOwnerListing,read:h.api.readOwnerListingDeletion,removed:()=>{}});s.activate();
 await s.request(listing);await s.confirm();const target=s.getSnapshot().recovery;assert(target);await s.check(target);
 assert.deepEqual(h.calls.map(x=>x.action),['owner-status','legacy-prepare','legacy-remove','legacy-read']);
 assert.deepEqual(h.calls[2].input,h.calls[3].input);assert.equal(s.getSnapshot().feedback,'cleanupPending');
});
test('horse deletion prepares exact current revision and uses separate UUID removal endpoint',async()=>{
 const row={...listing,key:'horse_offer:'+H,contentId:H,contentType:'horse_offer',sourceStatus:'draft',activeUntil:null};
 const h=adapter({horse:()=>({schema_version:1,content_type:'horse_offer',content_id:H,actor_user_id:U,identity_id:I,
  source_status:'draft',status:null,active_until:null,edit_revision:'9',changed:false})});
 const target=await h.api.prepareOwnerListingDeletion(row,actor);assert.equal(target.removal.expectedRevision,'9');assert.equal(target.removal.requestKey,K);
 assert((await h.api.removeOwnerListing(target)).deleted);assert((await h.api.readOwnerListingDeletion(target)).deleted);
 assert.deepEqual(h.calls.map(x=>x.action),['owner-activity','generic-remove','generic-read']);
});
test('stale horse row fails before a command or confirmation is made',async()=>{
 const row={...listing,key:'horse_offer:'+H,contentId:H,contentType:'horse_offer',sourceStatus:'published',activeUntil:'2026-12-13T12:00:00.000000Z'};
 const h=adapter({horse:()=>({schema_version:1,content_type:'horse_offer',content_id:H,actor_user_id:U,identity_id:I,
  source_status:'draft',status:null,active_until:null,edit_revision:'9',changed:false})});
 await assert.rejects(h.api.prepareOwnerListingDeletion(row,actor));assert.deepEqual(h.calls.map(x=>x.action),['owner-activity']);
});
function nodes(node) {if(!node||typeof node!=='object')return [];if(Array.isArray(node))return node.flatMap(nodes);
 if(typeof node.type==='function')return nodes(node.type(node.props));return [node,...nodes(node.props?.children)];}
test('same status select exposes Delete as a distinct action without dispatching a status mutation',()=>{
 let removed=0;const statuses=[];const component=realm()('src/features/my-area/components/OwnerListingActions.tsx').default;
 const tree=nodes(component({itemKey:listing.key,title:'Listing',status:'active',activity:{state:'active',label:'Aktiivne'},
  canRenew:false,busy:false,disabled:false,editHref:'/edit',onRenew(){},onStatus:value=>statuses.push(value),onDelete:()=>removed++}));
 const select=tree.find(x=>x.type==='select');assert.equal(select.props.value,'active');
 assert(tree.some(x=>x.type==='option'&&x.props.value==='delete'&&x.props.children==='Kustuta'));
 select.props.onChange({target:{value:'delete'}});assert.equal(removed,1);assert.deepEqual(statuses,[]);
 select.props.onChange({target:{value:'paused'}});assert.deepEqual(statuses,['paused']);
 select.props.onChange({target:{value:'unexpected'}});assert.deepEqual(statuses,['paused']);
});
test('impossible removal calendar dates are rejected rather than normalized',()=>{
 assert.throws(()=>contract.parseOwnerContentRemovalReceipt({...wire(),removed_at:'2026-02-31T12:00:00.123456Z'},input),e=>e.code==='unknown');
});
function clientHarness(overrides={}) {
 const calls=[];
 const load=realm({
  'src/shared/supabase/browserClient.ts':{supabaseBrowserClient:{auth:{getSession:overrides.auth??(async()=>({data:{session:{user:{id:U},access_token:'fixture-token'}},error:null}))}}},
  'src/shared/config/v2Integration.ts':{v2IntegrationEnabled:()=>true},
  'src/features/v2-shell/model/identityEvents.ts':{identityChangePending:overrides.identityPending??(()=>false)},
  'src/entities/listing/api/privateUploadHttp.ts':{privateUploadHttp:async(_fetch,url,init,options)=>{
   calls.push({url,init,options});return overrides.http?overrides.http():overrides.response??{status:200,json:wire()};}},
 });return {calls,api:load('src/entities/owner-content-removal/api/client.ts')};
}
test('browser removal uses one authenticated same-origin v2 request with a closed immutable command',async()=>{
 const h=clientHarness();const result=await h.api.removeOwnerContent(input);assert.equal(result.state,'removed');assert.equal(h.calls.length,1);
 assert.equal(h.calls[0].url,'https://test.invalid/api/v2/owner-content-removal/remove');
 assert.equal(h.calls[0].init.headers.authorization,'Bearer fixture-token');
 assert.deepEqual(JSON.parse(h.calls[0].init.body),{expectedUserId:U,expectedIdentityId:I,contentType:'horse_offer',contentId:H,
  expectedRevision:input.expectedRevision,requestKey:K});
});
test('browser outcome check uses only the read endpoint and unknown results do not retry',async()=>{
 const h=clientHarness({response:{status:503,json:{error:'unknown'}}});await assert.rejects(h.api.readOwnerContentRemoval(input),e=>e.code==='unknown');
 assert.equal(h.calls.length,1);assert(h.calls[0].url.endsWith('/read'));
});
test('aborted authentication cannot dispatch late deletion after the caller has invalidated',async()=>{
 const q=deferred(),h=clientHarness({auth:()=>q.promise}),control=new AbortController();
 const pending=h.api.removeOwnerContent(input,control.signal);control.abort();await assert.rejects(pending);
 q.resolve({data:{session:{user:{id:U},access_token:'fixture-token'}},error:null});await wait();assert.equal(h.calls.length,0);
});
test('a late transport result after abort cannot become successful removal',async()=>{
 const q=deferred(),h=clientHarness({http:()=>q.promise}),control=new AbortController();
 const pending=h.api.removeOwnerContent(input,control.signal);await wait();assert.equal(h.calls.length,1);
 control.abort();q.resolve({status:200,json:wire()});await assert.rejects(pending,e=>e.code==='unknown');assert.equal(h.calls.length,1);
});
test('an identity switch during transport prevents adopting the previous actor result',async()=>{
 const q=deferred();let changing=false;const h=clientHarness({http:()=>q.promise,identityPending:()=>changing});
 const pending=h.api.readOwnerContentRemoval(input);await wait();changing=true;q.resolve({status:200,json:wire()});
 await assert.rejects(pending,e=>e.code==='forbidden');assert.equal(h.calls.length,1);
});

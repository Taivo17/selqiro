'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{
 fileName:filename,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS}}).outputText,filename);
const {ServicePublicationSession:Session}=require('../../src/entities/service/model/servicePublicationSession.ts');
const {bindServicePrepare}=require('../../src/entities/service/model/servicePublication.ts');
const {bindServicePrepareWithLocation,bindServiceOwnerLocationEnvelope}=require('../../src/entities/service/model/serviceOfferLocation.ts');
const U='11111111-1111-4111-8111-111111111111',I='22222222-2222-4222-8222-222222222222';
const S='33333333-3333-4333-8333-333333333333',A='44444444-4444-4444-8444-444444444444';
const E='55555555-5555-4555-8555-555555555555',P='66666666-6666-4666-8666-666666666666';
const actor={userId:U,identityId:I},copy=v=>JSON.parse(JSON.stringify(v)),time='2026-11-30T12:00:00Z';
const location={country_code:'EE',country_name:'Estonia',place_name:'Tartu',region_name:'Tartumaa',latitude:58.38,longitude:26.72,
 precision:'locality',source:'geoapify',source_id:'fixture:tartu',source_kind:'city'};
const suggestion={location,proof:'synthetic.fixture',expires_at:1890738000};
const input=()=>({content:{serviceId:null,title:'Synthetic service',description:null,category:'transport_roadside',subcategory:null,
 priceAmount:null,priceType:'contact',currency:'EUR',country:'Estonia',city:'Tartu',location:null},expectedRevision:null,gallery:[],
 policySnapshot:[{documentId:P,version:'1',contentHash:'a'.repeat(64),accepted:true}],location:{action:'select',selection:copy(suggestion)},expectedLocation:copy(location)});
function owner(command,revision='2'){
 return {schema_version:1,content_type:'service',actor_user_id:U,identity_id:I,service_id:S,edit_revision:revision,status:'published',
 content:{...copy(command.content),serviceId:S},images:[],policy_snapshot:[{document_id:P,version:'1',content_hash:'a'.repeat(64)}],
 created_at:time,updated_at:time,published_at:time,sort_order:0};
}
function fixture(edit=false){
 let journal=null,command=null,receipt=null,point=null,serial=0;
 const calls=[],hooks={},state={get journal(){return journal},set journal(v){journal=v},get point(){return point},set point(v){point=v}};
 const result=state=>({schema_version:1,content_type:'service',actor_user_id:U,identity_id:I,request_key:journal.requestKey,state,
  attempt_id:state==='not_found'?null:A,service_id:state==='not_found'?null:S,edit_revision:state==='not_found'?null:state==='published'?'2':'1',
  publication_event_id:state==='published'?E:null,slots:[]});
 const deps={actor,serviceId:edit?S:null,projectOrigin:'https://abcdefghijklmnopqrst.supabase.co',readJournal:()=>journal&&copy(journal),
  writeJournal:value=>{journal=copy(value)},clearJournal:()=>{journal=null},withLock:async fn=>fn(),canAct:()=>true,
  uuid:()=>`aaaaaaaa-aaaa-4aaa-8aaa-${String(++serial).padStart(12,'0')}`,digest:async()=>assert.fail('No photos'),putPart:async()=>assert.fail('No uploads'),
  request:async(action,body)=>{calls.push({action,body:copy(body)});if(hooks[action]){const value=await hooks[action](body);if(value!==undefined)return value;}
   if(action==='prepare'||action==='prepare-with-location'){
    assert.deepEqual(body,journal.command,'journal is durable before remote mutation');command=copy(body);receipt=result('prepared');return copy(receipt);
   }
   if(action==='status')return receipt?copy(receipt):result('not_found');
   if(action==='publish'){receipt=result('published');point=command.location?.action==='select'?copy(command.location.selection.location):command.location?.action==='clear'?null:point;return copy(receipt);}
   if(action==='owner-read')return owner(command);
   if(action==='owner-read-with-location')return {snapshot:owner(command),location:point};
   if(action==='cancel'){receipt=result('cancelled');return copy(receipt);}
   throw Error('Unexpected action '+action);
  }};
 return {session:new Session(deps),deps,state,calls,hooks};
}
test('new service publishes its captured location without waiting for a separate owner display read',async()=>{
 const f=fixture(),value=input();await f.session.start(value);const view=f.session.getSnapshot();
 assert.equal(view.phase,'published');assert.equal(view.confirmed,null);assert.deepEqual(f.state.point,location);
 assert.deepEqual(f.calls.map(x=>x.action),['prepare-with-location','publish']);
 assert.deepEqual(f.state.journal.command.content,value.content);assert.deepEqual(f.state.journal.expectedLocation,location);
 assert.throws(()=>bindServicePrepare(f.state.journal.command,actor,null),'legacy prepare refuses an attached location');
 assert.deepEqual(bindServicePrepareWithLocation(f.state.journal.command,actor,null),f.state.journal.command);
});
test('legacy journal remains v1 and sends exactly its original prepare branch',async()=>{
 const f=fixture(),value=input();delete value.location;delete value.expectedLocation;
 f.hooks.prepare=()=>{throw Error('outcome_unknown')};await f.session.start(value);
 const original=copy(f.state.journal);delete f.hooks.prepare;
 const resumed=new Session(f.deps);await resumed.resume();assert.equal(resumed.getSnapshot().phase,'published');
 assert.deepEqual(f.calls.map(x=>x.action),['prepare','status','prepare','publish']);
 assert.deepEqual(f.calls[0].body,original.command);assert.deepEqual(f.calls[2].body,original.command);
 assert.equal(Object.hasOwn(f.state.journal,'expectedLocation'),false);assert.equal(Object.hasOwn(f.state.journal.command,'location'),false);
});
test('lost prepare retries the exact new command and frozen point, without a profile read',async()=>{
 const f=fixture(),value=input();f.hooks['prepare-with-location']=()=>{throw Error('outcome_unknown')};
 await f.session.start(value);const before=copy(f.state.journal);value.location.selection.location.place_name='Paide';
 delete f.hooks['prepare-with-location'];const resumed=new Session(f.deps);await resumed.resume();
 assert.equal(resumed.getSnapshot().phase,'published');assert.deepEqual(f.calls[2].body,before.command);
 assert.equal(resumed.getSnapshot().confirmed,null);assert.deepEqual(f.state.point,location);
 assert.deepEqual(f.calls.map(x=>x.action),['prepare-with-location','status','prepare-with-location','publish']);
});
test('a prepared operation resumes after proof expiry without a second prepare',async()=>{
 const f=fixture();f.hooks.publish=()=>{throw Error('outcome_unknown')};await f.session.start(input());
 assert.equal(f.session.getSnapshot().phase,'unknown');f.hooks['prepare-with-location']=()=>assert.fail('Already prepared');
 delete f.hooks.publish;const resumed=new Session(f.deps);await resumed.resume();assert.equal(resumed.getSnapshot().phase,'published');
 assert.equal(f.calls.filter(x=>x.action==='prepare-with-location').length,1);
});
test('known expiry before prepare preserves the exact journal until explicit cancellation',async()=>{
 const f=fixture();f.hooks['prepare-with-location']=()=>{throw Error('location_expired')};await f.session.start(input());
 assert.equal(f.session.getSnapshot().phase,'needs_attention');assert.equal(f.session.getSnapshot().message,'locationExpired');
 assert.deepEqual(f.state.journal.command.location.selection,suggestion);assert.deepEqual(f.state.journal.expectedLocation,location);
 await f.session.cancel();assert.equal(f.session.getSnapshot().phase,'closed');assert.ok(f.state.journal);
 await f.session.reset();assert.equal(f.state.journal,null);
});
test('same-text different coordinates and a missing envelope never become editable owner data',async()=>{
 for(const bad of ['point','envelope']){
  const f=fixture(true),value=input();value.content.serviceId=S;value.expectedRevision='1';f.hooks['owner-read-with-location']=()=>bad==='point'
   ?{snapshot:owner(f.state.journal.command),location:{...location,latitude:59}}
   :owner(f.state.journal.command);
  await f.session.start(value);assert.equal(f.session.getSnapshot().phase,'published');assert.equal(f.session.getSnapshot().confirmed,null);assert.equal(f.session.getSnapshot().message,'publishedReadUnavailable');assert.ok(f.state.journal);
 }
});
test('saved point keep and explicit clear require their captured readback point',async()=>{
 const keep=fixture(true);keep.state.point=copy(location);const kept=input();kept.content.serviceId=S;kept.expectedRevision='1';kept.location={action:'keep'};
 await keep.session.start(kept);assert.equal(keep.session.getSnapshot().phase,'published');assert.deepEqual(keep.session.getSnapshot().confirmed.location,location);
 const clear=fixture(true);clear.state.point=copy(location);const cleared=input();cleared.content.serviceId=S;cleared.expectedRevision='1';cleared.location={action:'clear'};cleared.expectedLocation=null;
 cleared.content.country=null;cleared.content.city=null;await clear.session.start(cleared);
 assert.equal(clear.session.getSnapshot().phase,'published');assert.equal(clear.session.getSnapshot().confirmed.location,null);
});
test('malformed journal bindings and an expected point differing from select fail before any remote write',async()=>{
 const f=fixture(),bad=input();bad.expectedLocation={...location,latitude:59};await f.session.start(bad);
 assert.equal(f.calls.length,0);assert.equal(f.state.journal,null);
 const retained=fixture();retained.hooks['prepare-with-location']=()=>{throw Error('outcome_unknown')};await retained.session.start(input());
 retained.state.journal.expectedLocation={...location,longitude:25};retained.calls.length=0;
 await new Session(retained.deps).resume();assert.equal(retained.calls.length,0);assert.ok(retained.state.journal);
});
test('owner envelope validates coarse point and country/place projection independently of legacy snapshot',()=>{
 const command={...input(),expectedUserId:U,expectedIdentityId:I,requestKey:E,serviceId:null};
 assert.deepEqual(bindServiceOwnerLocationEnvelope({snapshot:owner(command),location},actor,S).location,location);
 for(const bad of [{snapshot:owner(command),location:{...location,precision:'address'}},
  {snapshot:owner(command),location:{...location,place_name:'Paide'}},{snapshot:owner(command),location,extra:'not allowed'},
  {snapshot:null,location}])assert.throws(()=>bindServiceOwnerLocationEnvelope(bad,actor,S));
 assert.equal(bindServiceOwnerLocationEnvelope({snapshot:null,location:null},actor,S),null);
});

test('expired first prepare is durable across remount and explicit reselect fences the old key before a fresh intent',async()=>{
 const f=fixture();f.hooks['prepare-with-location']=()=>{throw Error('location_expired')};await f.session.start(input());
 const original=copy(f.state.journal);assert.equal(original.locationRecovery,'rejected');
 const resumed=new Session(f.deps);await resumed.inspect();assert.equal(resumed.getSnapshot().phase,'needs_attention');
 assert.equal(resumed.getSnapshot().message,'locationExpired');assert.equal(f.calls.filter(x=>x.action==='prepare-with-location').length,1);
 await resumed.reselectLocation();assert.equal(resumed.getSnapshot().phase,'editing');assert.equal(resumed.getSnapshot().recoveryDraft,true);
 assert.equal(f.state.journal.locationRecovery,'editing');assert.deepEqual(f.state.journal.command,original.command);
 const reopened=new Session(f.deps);await reopened.inspect();assert.equal(reopened.getSnapshot().phase,'editing');
 assert.deepEqual(reopened.getSnapshot().intent.content,original.command.content);
 delete f.hooks['prepare-with-location'];const revised=input();revised.content.title='Reviewed retained service';
 revised.location.selection.proof='fresh.fixture';await reopened.start(revised);assert.equal(reopened.getSnapshot().phase,'published');
 assert.notEqual(f.state.journal.requestKey,original.requestKey);assert.equal(f.state.journal.locationRecovery,undefined);
 const commands=f.calls.filter(x=>x.action==='prepare-with-location');assert.equal(commands.length,2);
 assert.equal(commands[1].body.location.selection.proof,'fresh.fixture');
});
test('uncertain cancellation never clears or converts the rejected intent into a fresh editable request',async()=>{
 const f=fixture();f.hooks['prepare-with-location']=()=>{throw Error('location_expired')};await f.session.start(input());
 const before=copy(f.state.journal);f.hooks.cancel=()=>{throw Error('outcome_unknown')};await f.session.reselectLocation();
 assert.equal(f.session.getSnapshot().phase,'unknown');assert.deepEqual(f.state.journal,before);
 assert.notEqual(f.session.getSnapshot().recoveryDraft,true);
 const unknown=fixture();unknown.hooks['prepare-with-location']=()=>{throw Error('outcome_unknown')};await unknown.session.start(input());
 await unknown.session.reselectLocation();assert.equal(unknown.calls.filter(x=>x.action==='cancel').length,0);
 assert.equal(unknown.state.journal.locationRecovery,undefined);
});

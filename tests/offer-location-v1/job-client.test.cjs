'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {loader,U,I,J,P,job:publicJob}=require('../helpers/jobs-public-loader.cjs');
const load=loader({'src/shared/supabase/browserClient.ts':{supabaseBrowserClient:{}}});
const {JobSession}=load('src/features/jobs/model/jobSession.ts');
const {parseJobIntent}=load('src/entities/job/model/jobIntent.ts');
const {parseJobPending}=load('src/features/jobs/model/jobPending.ts');
const old=load('src/entities/job/model/jobParsers.ts'), current=load('src/entities/job/model/jobLocation.ts');
const {JobError}=load('src/entities/job/model/types.ts');
const location=load('src/entities/location/model/offerLocation.ts');
const {restoreJobLocationDraft,jobFormWithLocation}=load('src/features/jobs/model/jobLocationDraft.ts');
const {jobToForm,jobFormContent}=load('src/features/jobs/model/jobForm.ts');
const actor={userId:U,identityId:I},K='55555555-5555-4555-8555-555555555555',stamp='2026-11-30T10:00:00Z';
const point=(extra={})=>({country_code:'EE',country_name:'Eesti',place_name:'Paide',region_name:'Järvamaa',latitude:58.885,longitude:25.558,
 precision:'locality',source:'geoapify',source_id:'synthetic-paide',source_kind:'city',...extra});
const choice=(extra={})=>({location:point(),proof:'synthetic.proof',expires_at:2000000000,...extra});
const content=publicJob().content,policy={documentId:P,version:'1',contentHash:'a'.repeat(64),accepted:true};
const owner=(extra={})=>({schema_version:1,content_type:'job',actor_user_id:U,identity_id:I,job_id:J,edit_revision:'1',status:'draft',
 content,created_at:stamp,updated_at:stamp,published_at:null,active_until:null,last_confirmed_at:null,...extra});
const request=(command)=>parseJobIntent({actor,requestKey:K,operation:'save',input:{job_id:null,expected_revision:null,content,policy_snapshot:[],
 ...(command===undefined?{}:{location:command})}},actor);
const result=(intent,job=owner(),selected=point())=>({schema_version:intent.input.location?2:1,actor_user_id:U,identity_id:I,
 request_key:intent.requestKey,operation:intent.operation,job,changed:true,...(intent.input.location?{location:selected}:{})});
const receipt=(intent,value)=>({schema_version:1,actor_user_id:U,identity_id:I,request_key:intent.requestKey,found:!!value,
 operation:value?intent.operation:null,request:value?intent.input:null,result:value??null});
const pending=(intent,version=2)=>({version,actor,scope:'new',jobId:null,intent,publishNext:{requestKey:P,policies:[policy]}});

test('legacy 13-key content and V1 pending bytes survive exactly; V2 is explicit and actor-bound',()=>{
 const before=pending(request(),1),text=JSON.stringify(before);
 assert.equal(JSON.stringify(parseJobPending(JSON.parse(text),actor,'new')),text);
 const v2=pending(request({action:'select',selection:choice()}));
 assert.deepEqual(parseJobPending(v2,actor,'new'),v2);
 assert.throws(()=>parseJobPending({...v2,version:1},actor,'new'));
 assert.throws(()=>parseJobPending({...before,version:2},actor,'new'));
 assert.throws(()=>parseJobPending(v2,{...actor,identityId:P},'new'));
 assert.throws(()=>parseJobIntent({...v2.intent,input:{...v2.intent.input,content:{...content,latitude:58}}},actor));
 assert.equal(Object.keys(v2.intent.input.content).length,13);
});
test('restored commands and manual choices outrank profile defaults, including empty legacy drafts',()=>{
 const restored=restoreJobLocationDraft(null,undefined,request());
 assert.strictEqual(location.prefillOfferLocation(restored,choice({location:point({place_name:'Tartu'})})),restored);
 const pendingPlace=restoreJobLocationDraft(point(),content,request({action:'select',selection:choice({location:point({place_name:'Tartu'})})}));
 assert.equal(pendingPlace.placeQuery,'Tartu');
 assert.equal(location.prefillOfferLocation(pendingPlace,choice()).placeQuery,'Tartu');
 const typed=location.changeOfferLocationPlace(location.newOfferLocationDraft(),'Helsinki');
 assert.strictEqual(location.prefillOfferLocation(typed,choice()),typed);
 const empty=restoreJobLocationDraft(null,{...content,countryCode:null,city:null,locationLabel:null},null);
 assert.strictEqual(location.prefillOfferLocation(empty,choice()),empty);
 const selected=location.prefillOfferLocation(location.newOfferLocationDraft(),choice());
 const form=jobFormWithLocation({...jobToForm(content),countryCode:'FI',city:'Old',locationLabel:'Old street 35'},selected);
 assert.equal(form.city,'Paide');assert.equal(form.countryCode,'EE');assert.equal(form.locationLabel,'');
 assert.deepEqual(jobFormContent(form),content);
 assert.throws(()=>jobFormWithLocation(form,typed));
});
test('owner and V2 receipt parsers reject wrong points, changed intent and old/new schema mixing',()=>{
 const intent=request({action:'select',selection:choice()}),mutation=result(intent);
 assert.deepEqual(current.parseOwnerJobWithLocation({job:owner(),location:point()},actor,J),{job:owner(),location:point()});
 assert.deepEqual(current.parseJobLocationMutation(mutation,intent),mutation);
 assert.deepEqual(current.parseJobLocationReceipt(receipt(intent,mutation),intent).result,mutation);
 assert.throws(()=>old.parseJobMutation(mutation,intent));
 assert.throws(()=>current.parseJobLocationMutation({...mutation,location:point({place_name:'Tartu'})},intent));
 assert.throws(()=>current.parseJobLocationMutation({...mutation,schema_version:1},intent));
 assert.throws(()=>current.parseJobLocationReceipt({...receipt(intent,mutation),request:{...intent.input,location:{action:'clear'}}},intent));
 assert.throws(()=>current.parseOwnerJobWithLocation({job:owner({identity_id:P}),location:point()},actor,J));
 assert.throws(()=>current.parseOwnerJobWithLocation({job:owner(),location:{...point(),address:'Street 3'}},actor,J));
});
function sessionFixture(options={}) {
 let saved=options.saved??null,key=0;const calls=[],controller=new AbortController();
 const state={job:options.initial??null,location:options.initialLocation??null,write:options.write??null,allowed:true};
 const store={read:()=>saved,write:value=>{saved=JSON.parse(JSON.stringify(value));},clear:()=>{saved=null;}};
 const client={write:async(intent,signal,token)=>{calls.push({kind:'write',intent,token});assert.deepEqual(saved.intent,intent);
  if(state.write)return state.write(intent);
  if(intent.operation==='save') {
   state.job=owner({...state.job,content:intent.input.content,edit_revision:state.job?String(+state.job.edit_revision+1):'1'});
   if(intent.input.location?.action==='select')state.location=intent.input.location.selection.location;
   if(intent.input.location?.action==='clear')state.location=null;
  } else if(intent.operation==='publish')state.job=owner({...state.job,status:'published',published_at:stamp,active_until:'2026-12-30T10:00:00Z',edit_revision:'2'});
  return result(intent,state.job,state.location);},
 owner:async()=>{throw Error('location owner envelope required');},
 ownerLocation:async()=>{calls.push({kind:'owner'});return {job:state.job,location:state.location};},
 receipt:async(intent)=>{calls.push({kind:'receipt'});return receipt(intent,state.job?result(intent,state.job,state.location):null);}};
 const session=new JobSession({actor,scope:options.initial?J:'new',initial:options.initial,initialLocation:options.initialLocation,store,client,
  canAct:()=>state.allowed,signal:()=>controller.signal,token:()=> 'actor-token',uuid:()=>`${String(++key).padStart(8,'0')}-1111-4111-8111-111111111111`});
 return {session,state,calls,saved:()=>saved};
}
test('new save persists V2 location intent before dispatch and publishes with the old separate command',async()=>{
 const f=sessionFixture();assert.equal(f.session.canPrefillLocation(),true);
 await f.session.submit(content,[policy],{action:'select',selection:choice()});
 assert.deepEqual(f.calls.map(x=>x.kind),['write','write']);
 assert.equal(f.calls[0].intent.input.location.selection.location.place_name,'Paide');
 assert.equal(f.calls[0].token,'actor-token');assert.equal(f.calls[1].intent.operation,'publish');
 assert.equal(Object.hasOwn(f.calls[1].intent.input,'location'),false);
 assert.equal(f.session.getSnapshot().location.place_name,'Paide');assert.equal(f.session.getSnapshot().message,'published');
 assert.equal(f.saved().confirmedPublication.operation,'publish');assert.equal(f.session.canPrefillLocation(),false);f.session.retire();
});
test('lost V2 save restores the frozen point, checks receipt without publishing, and retains old publish key',async()=>{
 const f=sessionFixture({write:async()=>{throw new JobError('unknown');}});
 await f.session.submit(content,[policy],{action:'select',selection:choice()});
 const stored=f.saved();assert.equal(stored.version,2);assert.equal(f.session.getSnapshot().phase,'uncertain');f.session.retire();
 const next=sessionFixture({saved:stored});next.state.job=owner();next.state.location=point();
 assert.equal(next.session.canPrefillLocation(),false);await next.session.check();
 assert.deepEqual(next.calls.map(x=>x.kind),['receipt']);assert.equal(next.session.getSnapshot().phase,'continue');
 assert.equal(next.session.getSnapshot().pending.requestKey,stored.publishNext.requestKey);
 assert.deepEqual(next.session.getSnapshot().location,point());
 await next.session.retrySame();assert.equal(next.calls[1].intent.operation,'publish');assert.equal(next.saved().confirmedPublication.operation,'publish');next.session.retire();
});
test('first-save expired proof retains frozen draft across reload and demands explicit reselection',async()=>{
 const f=sessionFixture({write:async()=>{throw new JobError('selectionExpired');}}),command={action:'select',selection:choice({expires_at:1})};
 await f.session.submit(content,[policy],command);
 assert.equal(f.session.getSnapshot().phase,'editing');assert.equal(f.session.getSnapshot().message,'selectionExpired');
 assert.equal(f.session.getSnapshot().completion,0);assert.equal(f.saved().reselectionRequired,true);
 assert.equal(f.calls[0].intent.input.location.selection.expires_at,1);
 const stored=f.saved();f.session.retire();
 const resumed=sessionFixture({saved:stored});assert.equal(resumed.session.getSnapshot().phase,'editing');
 assert.equal(resumed.session.canPrefillLocation(),false);
 assert.equal(resumed.session.needsLocationReselection(),true);assert.equal(resumed.session.needsLocationReselection(command),true);
 assert.equal(resumed.session.needsLocationReselection({action:'select',selection:choice({proof:'new.confirmed.proof'})}),false);
 assert.equal(resumed.session.needsLocationReselection({action:'clear'}),false);
 const retained=restoreJobLocationDraft(null,undefined,resumed.session.getSnapshot().pending);
 assert.equal(retained.selection.proof,command.selection.proof);assert.equal(retained.placeQuery,'Paide');
 await resumed.session.check();await resumed.session.retrySame();await resumed.session.submit(content,[policy],command);
 assert.equal(resumed.calls.length,0);
 await resumed.session.submit(content,[policy],{action:'select',selection:choice({proof:'new.confirmed.proof'})});
 assert.equal(resumed.calls[0].intent.input.location.selection.proof,'new.confirmed.proof');assert.equal(resumed.saved().confirmedPublication.operation,'publish');resumed.session.retire();
});
test('existing saved point edits use keep, then authoritative owner envelope supplies its independent point',async()=>{
 const initial=owner({status:'published',published_at:stamp,active_until:'2026-12-30T10:00:00Z'}),f=sessionFixture({initial,initialLocation:point()});
 await f.session.submit({...content,title:'A new title'},[policy],{action:'keep'});
 assert.equal(f.calls[0].intent.input.location.action,'keep');assert.equal(Object.hasOwn(f.calls[0].intent.input.location,'selection'),false);
 assert.deepEqual(f.session.getSnapshot().location,point());assert.equal(f.session.getSnapshot().completion,1);f.session.retire();
});
test('legacy recovered save is retried without adding location or changing its immutable request bytes',async()=>{
 const legacy=pending(request(),1),f=sessionFixture({saved:legacy});
 await f.session.check();assert.equal(f.session.getSnapshot().phase,'retryable');
 await f.session.retrySame();assert.deepEqual(f.calls[1].intent,legacy.intent);
 assert.equal(Object.hasOwn(f.calls[1].intent.input,'location'),false);f.session.retire();
});

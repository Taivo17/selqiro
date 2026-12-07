'use strict';
// Actual domain/session/draft modules; synthetic transport, storage and clock.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {loader,U,I,J,P,job:publicJob,deferred}=require('./helpers/jobs-public-loader.cjs');
const F='src/features/jobs/model/',M='src/entities/job/model/';
const load=loader({'src/shared/supabase/browserClient.ts':{supabaseBrowserClient:{}}});
const {JobSession}=load(F+'jobSession.ts'),{parseJobPending}=load(F+'jobPending.ts');
const {JobEditableDraft,captureJobEditableDraft,restoreJobEditableDraft}=load(F+'jobEditableDraft.ts');
const {emptyJobForm}=load(F+'jobForm.ts');
const locationModel=load('src/entities/location/model/offerLocation.ts');
const {parseJobIntent}=load(M+'jobIntent.ts'),{JobError}=load(M+'types.ts');
const actor={userId:U,identityId:I},content=publicJob().content,T='2026-12-06T15:00:00Z',E='2027-01-06T15:00:00Z';
const policy={documentId:P,version:'v1',contentHash:'a'.repeat(64),accepted:true};
const ids=()=>{let n=0;return()=>`${String(++n).padStart(8,'0')}-aaaa-4aaa-8aaa-aaaaaaaaaaaa`;};
const B={draftId:'11111111-aaaa-4aaa-8aaa-aaaaaaaaaaaa',contentRevision:'22222222-aaaa-4aaa-8aaa-aaaaaaaaaaaa'};
const owner=(published=false)=>({schema_version:1,content_type:'job',actor_user_id:U,identity_id:I,job_id:J,
 edit_revision:published?'2':'1',status:published?'published':'draft',content,created_at:T,updated_at:T,
 published_at:published?T:null,active_until:published?E:null,last_confirmed_at:published?T:null});
const mutation=(intent,published=intent.operation==='publish')=>({schema_version:1,actor_user_id:U,identity_id:I,
 request_key:intent.requestKey,operation:intent.operation,changed:true,job:owner(published)});
function sessionFixture(initial=null){
 let saved=structuredClone(initial),live=true,failRead=false,failWrite=false;const calls=[];
 const state={write:null,receipt:null};
 const store={read(){if(failRead)throw Error('storage');return saved;},write(v){if(failWrite)throw Error('storage');saved=structuredClone(v);},clear(){if(failWrite)throw Error('storage');saved=null;}};
 const client={async write(intent){calls.push({kind:'write',intent});return state.write?state.write(intent):mutation(intent);},
  async receipt(intent){calls.push({kind:'receipt',intent});return state.receipt?state.receipt(intent):{found:false,result:null};},
  async owner(){calls.push({kind:'owner'});throw Error('owner refresh unavailable');}};
 const abort=new AbortController();const session=new JobSession({actor,scope:'new',store,client,canAct:()=>live,signal:()=>abort.signal,uuid:ids()});
 return{session,store,state,calls,get saved(){return saved;},setSaved:v=>{saved=v;},setLive:v=>{live=v;},failRead:v=>{failRead=v;},failWrite:v=>{failWrite=v;}};
}
const editable=(title='Unfinished')=>({form:{...emptyJobForm(true),title,salaryMin:'12,',salaryCurrency:'EUR',salaryPeriod:'task'},location:locationModel.newOfferLocationDraft()});
function draftFixture(initial=null){
 let record=initial,allowed=true,fail=false,sequence=0;const marks=new Set(),writes=[];
 const key=b=>`${b.draftId}/${b.contentRevision}`;
 const markers={has:b=>marks.has(key(b)),put:b=>{marks.add(key(b));return true;},remove:b=>marks.delete(key(b))};
 const store={async read(){if(fail)throw Error('offline');return structuredClone(record);},async compareAndWrite(revision,draft){
  if(fail)throw Error('offline');if((record?.revision??null)!==revision)throw Error('editable_draft_conflict');
  record={revision:`${String(++sequence).padStart(8,'0')}-bbbb-4bbb-8bbb-bbbbbbbbbbbb`,savedAt:1,draft:structuredClone(draft)};writes.push(record);return structuredClone(record);}};
 const make=()=>new JobEditableDraft({actor,store,markers,canAct:()=>allowed,uuid:ids()});
 return {store,markers,make,writes,marks,get record(){return record;},setRecord:r=>{record=r;},setAllowed:v=>{allowed=v;},setFail:v=>{fail=v;}};
}

test('confirmed first publication survives failing owner refresh and remount without another request',async()=>{
 const f=sessionFixture();await f.session.submit(content,[policy],undefined,B);
 assert.deepEqual(f.calls.map(x=>x.kind),['write','write']);assert.equal(f.session.getSnapshot().phase,'published');
 assert.deepEqual(f.saved.editorBinding,B);assert.equal(f.saved.confirmedPublication.operation,'publish');
 const restored=sessionFixture(f.saved);await restored.session.restore();await restored.session.check();await restored.session.reload();
 assert.equal(restored.session.getSnapshot().phase,'published');assert.equal(restored.session.getSnapshot().message,'publicationRecorded');
 assert.equal(restored.calls.length,0);assert.equal(restored.session.canEditContent(),false);
});
for(const failure of ['read','write'])test(`verified publication stays confirmed when local ${failure} fails after dispatch`,async()=>{
 const f=sessionFixture();f.state.write=async intent=>{if(intent.operation==='publish')f[failure==='read'?'failRead':'failWrite'](true);return mutation(intent);};
 await f.session.submit(content,[policy]);assert.equal(f.session.getSnapshot().phase,'published');
 assert.equal(f.calls.length,2);assert.equal(f.session.canEditContent(),false);
});
test('save receipt restoration is read-only and retains the original explicit publish key and policies',async()=>{
 const f=sessionFixture();f.state.write=async()=>{throw new JobError('unknown');};await f.session.submit(content,[policy],undefined,B);
 const stored=f.saved;assert.equal(stored.confirmedPublication,undefined);
 const r=sessionFixture(stored);r.state.receipt=async intent=>({found:true,result:mutation(intent,false)});
 await r.session.restore();await r.session.restore();assert.deepEqual(r.calls.map(x=>x.kind),['receipt']);
 assert.equal(r.session.getSnapshot().phase,'continue');assert.equal(r.saved.confirmedPublication,undefined);
 assert.equal(r.saved.intent.requestKey,stored.publishNext.requestKey);assert.deepEqual(r.saved.editorBinding,B);
 assert.deepEqual(r.saved.intent.input.policy_snapshot,stored.publishNext.policies);
 await r.session.retrySame();assert.equal(r.session.getSnapshot().phase,'published');assert.equal(r.calls[1].intent.requestKey,stored.publishNext.requestKey);
});
test('an unavailable automatic receipt stops once, preserves exact key and never opens a new publish',async()=>{
 const f=sessionFixture();f.state.write=async()=>{throw new JobError('unknown');};await f.session.submit(content,[policy]);
 const r=sessionFixture(f.saved);r.state.receipt=async()=>{throw new JobError('unknown');};
 await r.session.restore();await r.session.restore();assert.equal(r.calls.length,1);assert.equal(r.calls[0].kind,'receipt');
 assert.equal(r.saved.intent.requestKey,f.saved.intent.requestKey);assert.equal(r.session.getSnapshot().phase,'uncertain');
 assert.equal(await r.session.next(async()=>assert.fail('unresolved action must not retire draft')),false);
});
test('cached publication rejects a successful save, mismatched actor, request or job',async()=>{
 const f=sessionFixture();await f.session.submit(content,[policy],undefined,B);const confirmed=f.saved;
 for(const change of [
  {confirmedPublication:{...confirmed.confirmedPublication,request_key:P}},
  {confirmedPublication:{...confirmed.confirmedPublication,identity_id:P}},
  {confirmedPublication:{...confirmed.confirmedPublication,job:{...confirmed.confirmedPublication.job,job_id:P}}},
  {intent:parseJobIntent({actor,requestKey:confirmed.intent.requestKey,operation:'save',input:{job_id:J,expected_revision:'1',content,policy_snapshot:[]}},actor)},
 ])assert.throws(()=>parseJobPending({...confirmed,...change},actor,'new'));
 assert.throws(()=>parseJobPending(confirmed,{userId:U,identityId:P},'new'));
});
test('Next retires the captured draft before clearing, then starts with no job or request',async()=>{
 const f=sessionFixture();await f.session.submit(content,[policy],undefined,B);const gate=deferred();let retired;
 const next=f.session.next(async binding=>{retired=binding;await gate.promise;});
 assert.deepEqual(retired,B);assert.ok(f.saved.intent);assert.equal(f.session.getSnapshot().resetting,true);
 gate.resolve();assert.equal(await next,true);assert.equal(f.saved,null);assert.equal(f.session.getSnapshot().job,null);
 assert.equal(f.session.getSnapshot().phase,'editing');assert.equal(f.session.getSnapshot().createGeneration,1);
 assert.equal(f.session.canPrefillLocation(),true);assert.equal(f.calls.length,2);
});
test('new pending work arriving during Next is never cleared',async()=>{
 const f=sessionFixture();await f.session.submit(content,[policy],undefined,B);const gate=deferred();
 const next=f.session.next(async()=>gate.promise);const newer={...f.saved,intent:{...f.saved.intent,requestKey:P}};delete newer.confirmedPublication;
 f.setSaved(newer);gate.resolve();assert.equal(await next,false);assert.equal(f.saved.intent.requestKey,P);
 assert.equal(f.session.getSnapshot().phase,'published');assert.equal(f.session.getSnapshot().message,'nextDraftError');
});
test('a same-identity suspension during Next releases the obsolete busy flag and permits a later local reset',async()=>{
 const f=sessionFixture();await f.session.submit(content,[policy],undefined,B);const gate=deferred();
 const first=f.session.next(async()=>gate.promise);f.setLive(false);f.session.suspend();gate.resolve();
 assert.equal(await first,false);assert.equal(f.session.getSnapshot().phase,'published');assert.equal(f.session.getSnapshot().resetting,false);
 f.setLive(true);assert.equal(await f.session.next(async()=>{}),true);assert.equal(f.saved,null);
});
test('actor invalidation during reset or publish does not clear local work or show a late success',async()=>{
 const f=sessionFixture();const gate=deferred();f.state.write=intent=>intent.operation==='publish'?gate.promise:mutation(intent);
 const task=f.session.submit(content,[policy],undefined,B);await new Promise(setImmediate);const original=f.saved;
 f.setLive(false);f.session.suspend();gate.resolve(mutation(original.intent));await task;
 assert.equal(f.saved.confirmedPublication,undefined);assert.equal(f.session.getSnapshot().phase,'uncertain');
 const r=sessionFixture();await r.session.submit(content,[policy],undefined,B);const waiting=deferred();
 const resetting=r.session.next(async()=>waiting.promise);r.setLive(false);r.session.suspend();waiting.resolve();
 assert.equal(await resetting,false);assert.ok(r.saved.confirmedPublication);
});
test('known publish refusal retains the original draft binding for the next explicit attempt',async()=>{
 const f=sessionFixture();f.state.write=async intent=>{if(intent.operation==='publish')throw new JobError('profile');return mutation(intent);};
 await f.session.submit(content,[policy],undefined,B);assert.equal(f.saved.intent,null);assert.deepEqual(f.saved.editorBinding,B);
 f.state.write=null;await f.session.submit(content,[policy]);assert.equal(f.session.getSnapshot().phase,'published');assert.deepEqual(f.saved.editorBinding,B);
});
test('editable data keeps all raw fields and the original location proof without accepting photos',()=>{
 const selection={location:{country_code:'EE',country_name:'Eesti',place_name:'Paide',region_name:'',latitude:58.89,longitude:25.56,precision:'locality',source:'geoapify',source_id:'test',source_kind:'city'},proof:'original.proof',expires_at:1};
 const value={...editable(),location:locationModel.selectOfferLocation(locationModel.newOfferLocationDraft(),selection)};
 const saved=captureJobEditableDraft(value,B),restored=restoreJobEditableDraft(saved);
 assert.equal(Object.keys(restored.form).length,13);assert.equal(restored.form.salaryMin,'12,');
 assert.equal(restored.location.selection.proof,'original.proof');assert.equal(restored.location.selection.expires_at,1);
 assert.throws(()=>restoreJobEditableDraft({...saved,photos:[{}]}));
 assert.throws(()=>restoreJobEditableDraft({...saved,fields:JSON.stringify({version:1,form:{...value.form,extra:'x'},location:value.location})}));
});
test('unsent draft restores after reload with no session request and refuses a late conflicting tab save',async()=>{
 const f=draftFixture(),first=f.make();await first.load();const binding=first.update(editable());await first.flush();
 assert.equal(first.getSnapshot().status,'saved');const second=f.make();await second.load();
 assert.equal(second.getSnapshot().initial.form.salaryMin,'12,');assert.deepEqual(f.record.draft.draftId,binding.draftId);
 first.update(editable('First tab newer'));await first.flush();second.update(editable('Second tab stale'));await second.flush();
 assert.equal(second.getSnapshot().status,'conflict');assert.equal(restoreJobEditableDraft(f.record.draft).form.title,'First tab newer');
 first.close();second.close();
});
test('exact retirement leaves a tombstone; a newer draft survives a different revision retirement',async()=>{
 const f=draftFixture(),draft=f.make();await draft.load();const first=draft.update(editable());await draft.flush();
 const second=draft.update(editable('Newer text'));await draft.flush();await draft.retire(first);
 assert.equal(f.record.draft.contentRevision,second.contentRevision);
 await draft.retire(second);assert.equal(f.record.draft,null);draft.close();
 const reopened=f.make();await reopened.load();assert.equal(reopened.getSnapshot().initial,null);reopened.close();
});
test('an exact retirement marker prevents revival after unavailable IndexedDB and does not erase another revision',async()=>{
 const f=draftFixture(),draft=f.make();await draft.load();const binding=draft.update(editable());await draft.flush();
 f.setFail(true);await draft.retire(binding);assert.equal(f.marks.size,1);draft.close();
 f.setFail(false);const reopened=f.make();await reopened.load();assert.equal(reopened.getSnapshot().initial,null);assert.equal(f.record.draft,null);reopened.close();
});
test('storage failure keeps raw content in memory and never reports saved or overwrites an unknown record',async()=>{
 const f=draftFixture();f.setFail(true);const draft=f.make();await draft.load();
 const binding=draft.update(editable('Unsaved but retained'));await draft.flush();assert.ok(binding);
 assert.equal(draft.getSnapshot().status,'unavailable');assert.equal(f.writes.length,0);draft.close();
});
test('closed or invalidated controller cannot save old actor data',async()=>{
 const f=draftFixture(),draft=f.make();await draft.load();draft.update(editable());f.setAllowed(false);await draft.flush();
 assert.equal(f.writes.length,0);draft.close();assert.equal(draft.update(editable('late')),undefined);
});
test('restoring an older pending action cannot adopt and overwrite a newer tab draft after known refusal',async()=>{
 const f=draftFixture(),writer=f.make();await writer.load();const oldBinding=writer.update(editable('Old pending fields'));await writer.flush();
 writer.update(editable('Newer unrelated form'));await writer.flush();const newer=structuredClone(f.record);
 const restored=new JobEditableDraft({actor,store:f.store,markers:f.markers,canAct:()=>true,uuid:ids(),recoveryBinding:oldBinding});
 await restored.load();assert.equal(restored.getSnapshot().initial,null);assert.equal(restored.getSnapshot().status,'conflict');
 assert.equal(restored.update(editable('Old pending fields')),undefined);await restored.flush();assert.deepEqual(f.record,newer);
 await restored.retire(oldBinding);assert.deepEqual(f.record,newer);writer.close();restored.close();
});

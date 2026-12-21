'use strict';
// Services run with synthetic transport only; no provider, user account or hosted DB.
const test=require('node:test'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {loader}=require('../helpers/jobs-public-loader.cjs'),f=require('../advertising-review/fixtures.cjs');
const load=loader(),{createAdDraftService}=load('src/server/advertising-drafts/service.ts');
const {createAdReviewService}=load('src/server/advertising-review/service.ts');
const {AdDraftError,adDraftObjectPath}=load('src/entities/advertising-draft/model/protocol.ts');
const M='88888888-8888-4888-8888-888888888888',OTHER='99999999-9999-4999-8999-999999999999';
const config={projectOrigin:'https://exampleproject.supabase.co',appOrigin:'https://app.example.test',publicKey:'synthetic-public',serviceKey:'synthetic-service'};
const web=Buffer.from('phone image'),hash=b=>createHash('sha256').update(b).digest('hex');
const mobile=f.photo({id:M,name:'phone.webp',sha256:hash(web),byteLength:web.length});
const command=(mobilePhotoId=M)=>({...f.actor,expectedRevision:null,nextRevision:f.N,draft:{draftId:f.J,contentRevision:f.P,fields:f.fields(),photoId:f.P,mobilePhotoId}});
const record=mobilePhoto=>f.record({draft:{...f.record().draft,mobilePhoto}});
const asset=()=>({draftId:f.J,userId:f.U,identityId:f.I,photoId:M,objectPath:adDraftObjectPath(f.I,M),name:'phone.webp',lastModified:0,
 sourceSha256:'b'.repeat(64),sourceBytes:100,sourceMime:'image/png',status:'ready',sha256:hash(web),bytes:web.length,width:20,height:10});
const binding=()=>({reviewId:f.R,version:f.R,identityId:f.I,photo:mobile,objectPath:adDraftObjectPath(f.I,M)});
function fixture(rpc,options={}){
 const events=[];
 const transport={authenticate:async()=>{events.push('auth');return f.U;},rpc:async(name,args)=>{events.push([name,args]);return rpc(name,args,events);},
  readObject:async(bucket,path)=>{events.push(['object',bucket,path]);return options.read?options.read():{status:200,bytes:web};},
  readDraft:async()=>{events.push('draft');return {record:record(mobile)};}};
 return {events,drafts:createAdDraftService(config,{transport}),review:createAdReviewService(config,{transport})};
}
test('two-image save forwards both IDs and acknowledges only that complete desired role selection',async()=>{
 const x=fixture((name,args)=>{assert.equal(name,'save_my_advertising_draft_v1');assert.equal(args.p_draft.mobilePhotoId,M);return {outcome:'applied',record:record(mobile)};});
 assert.equal((await x.drafts.save('captured',command())).record.draft.mobilePhoto.id,M);
 assert.equal(x.events.filter(v=>Array.isArray(v)).length,1);
});
test('missing, replaced or unexpectedly retained phone acknowledgements stay unknown without redispatch',async()=>{
 for(const [request,reply]of [[command(),f.record()],[command(),record(f.photo({id:OTHER}))],[command(null),record(mobile)]]){
  const x=fixture(()=>({outcome:'applied',record:reply}));
  await assert.rejects(x.drafts.save('captured',request),e=>e.code==='outcome_unknown');
  assert.equal(x.events.filter(v=>Array.isArray(v)&&v[0]==='save_my_advertising_draft_v1').length,1);
 }
 const x=fixture(()=>{throw Error('ack lost after write');});
 await assert.rejects(x.drafts.save('captured',command()),e=>e.code==='outcome_unknown');
 assert.equal(x.events.filter(v=>Array.isArray(v)).length,1);
});
test('legacy omitted role preserves the server phone and explicit null acknowledges removal',async()=>{
 const old=command();delete old.draft.mobilePhotoId;
 const x=fixture(()=>({outcome:'applied',record:record(mobile)}));
 assert.equal((await x.drafts.save('captured',old)).record.draft.mobilePhoto.id,M);
 const y=fixture(()=>({outcome:'applied',record:f.record()}));
 assert.equal((await y.drafts.save('captured',command(null))).record.draft.mobilePhoto,undefined);
});
test('owner and administrator phone bytes use exact asset/version bindings both before and after the read',async()=>{
 for(const mode of ['owner','admin']){
  const rpcName=mode==='owner'?'get_my_advertising_draft_media_v1':'get_advertising_review_photo_v1';
  const x=fixture((name,args)=>{
   assert.equal(name,rpcName);assert.equal(args.p_photo_id,M);
   assert.equal(mode==='owner'?args.p_revision:args.p_expected_version,mode==='owner'?f.N:f.R);
   return mode==='owner'?asset():binding();
  });
  const result=mode==='owner'?await x.drafts.ownerPhoto('captured',{...f.actor,revision:f.N,photoId:M})
   :await x.review.adminPhoto('captured',{...f.actor,reviewId:f.R,expectedVersion:f.R,photoId:M});
  assert.deepEqual(result,web);assert.deepEqual(x.events.map(v=>Array.isArray(v)?v[0]:v),['auth',rpcName,'object',rpcName]);
  assert.deepEqual(x.events[2],['object','listing-publication-private',adDraftObjectPath(f.I,M)]);
  let count=0;const changed=fixture(()=>{if(++count===1)return mode==='owner'?asset():binding();throw new AdDraftError('conflict');});
  const rejected=mode==='owner'?changed.drafts.ownerPhoto('captured',{...f.actor,revision:f.N,photoId:M})
   :changed.review.adminPhoto('captured',{...f.actor,reviewId:f.R,expectedVersion:f.R,photoId:M});
  await assert.rejects(rejected,e=>e.code==='conflict');
 }
});
test('foreign phone bindings fail before storage and corrupted phone bytes never leave the service',async()=>{
 const owner=fixture(()=>({...asset(),identityId:f.J}));
 await assert.rejects(owner.drafts.ownerPhoto('captured',{...f.actor,revision:f.N,photoId:M}),e=>e.code==='outcome_unknown');
 assert.ok(!owner.events.some(v=>Array.isArray(v)&&v[0]==='object'));
 const admin=fixture(()=>({...binding(),photo:{...mobile,id:OTHER}}));
 await assert.rejects(admin.review.adminPhoto('captured',{...f.actor,reviewId:f.R,expectedVersion:f.R,photoId:M}),e=>e.code==='outcome_unknown');
 assert.ok(!admin.events.some(v=>Array.isArray(v)&&v[0]==='object'));
 const corrupt=fixture(()=>binding(),{read:()=>({status:200,bytes:Buffer.from('other bytes')})});
 await assert.rejects(corrupt.review.adminPhoto('captured',{...f.actor,reviewId:f.R,expectedVersion:f.R,photoId:M}),e=>e.code==='outcome_unknown');
});

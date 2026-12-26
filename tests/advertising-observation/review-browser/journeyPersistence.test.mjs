// Disposable PostgreSQL. Real draft store, review client, parser and SQL functions.
// Local adapters replace browser photo preparation, HTTP middleware, Auth, and object storage.
import assert from 'node:assert/strict';
import {randomUUID, createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import {admin,ids,invoke,createNativeDatabase,setup,source} from '../../advertising-review-hardening/sql/fixture.mjs';
import helpers from '../../helpers/jobs-public-loader.cjs';
const require=createRequire(import.meta.url);
const sharp=require('sharp');
const load=helpers.loader();
const draftProtocol=load('src/entities/advertising-draft/model/protocol.ts');
const reviewProtocol=load('src/entities/advertising-review/model/protocol.ts');
const {createAdvertisingReviewClient}=load('src/features/advertising-review/model/client.ts');
const {createAdvertisingLinkSafetyClient}=load('src/features/advertising-link-safety/model/client.ts');
const {createServerAdvertisingDraftStore}=load('src/features/advertising-draft/model/serverDraftStore.ts');
const {createAdDraftTransport}=load('src/features/advertising-draft/model/serverDraftTransport.ts');
const {AdvertisingDraftOwnerLease}=load('src/features/advertising-draft/model/ownerLease.ts');
const {EMPTY_ADVERTISING_DRAFT_FIELDS,serializeAdvertisingDraftFields,parseAdvertisingDraftFields,validateAdvertisingDraftFields}=load('src/features/advertising-draft/model/creative.ts');
const digest=b=>createHash('sha256').update(b).digest('hex');
const actor=(identity,name)=>({expectedUserId:identity.user,expectedIdentityId:identity.identity,accessToken:'synthetic-'+name,signal:new AbortController().signal});
const own=actor(ids,'owner'),moderator=actor(admin,'admin');
const format={format:'card',desktop:{mode:'cover',focus_x:330,focus_y:480,zoom:1150},mobile:{mode:'cover',focus_x:610,focus_y:650,zoom:1320}};
const creative={...EMPTY_ADVERTISING_DRAFT_FIELDS,presentation:format,advertiserName:'Näidistöökoda',headline:'Jalgrataste talvine hooldus',description:'Broneeri sobiv hooldusaeg.',countryCode:'EE',surface:'services',destinationUrl:'https://example.com/hooldus/'};
const details=d=>({revision:d.revision,draftId:d.draft.draftId,contentRevision:d.draft.contentRevision,communicationLanguage:'et',requestId:randomUUID()});
const bind=r=>({reviewId:r.id,expectedVersion:r.version,draftRevision:r.draftRevision});
const testInput=async (name,width,height,color)=>{
 const data=await sharp({create:{width,height,channels:3,background:color}}).webp().toBuffer();
 return {id:randomUUID(),name,type:'image/webp',lastModified:100,bytes:new Blob([data],{type:'image/webp'})};
};
const bytes=async b=>Buffer.from(await b.arrayBuffer());

function localBridge(db) {
 const images=new Map(), actions=[], errors=[];
 let lostSave=true;
 async function run(url,init){
   assert.equal(init.method,'POST');
   assert(url.startsWith('/api/v2/advertising-'));
   const route=url.slice('/api/v2/advertising-'.length),r=JSON.parse(init.body);
   const actor=[own,moderator].find(a=>new Headers(init.headers).get('authorization')==='Bearer '+a.accessToken);
   assert(actor);
   assert.equal(r.expectedUserId,actor.expectedUserId);
   assert.equal(r.expectedIdentityId,actor.expectedIdentityId);
   const actorPair=[actor.expectedUserId,actor.expectedIdentityId];
   const rpc=(name,...args)=>invoke(db,name,[...actorPair,...args]);
   const json=async(name,...args)=>Response.json(await rpc(name,...args));
   const photo=path=>{assert(images.has(path));return new Response(images.get(path),{headers:{'content-type':'image/webp'}});};
   actions.push(route);
   switch(route){
    case 'drafts/owner-read':
      draftProtocol.copyAdDraftRead(r);
      return json('get_my_advertising_draft_v1');
    case 'drafts/save':{
      const payload=draftProtocol.copyAdDraftSave(r);
      const response=await json('save_my_advertising_draft_v1',payload.expectedRevision,payload.nextRevision,payload.draft);
      if(lostSave){lostSave=false;return new Response(null,{status:503});}
      return response;
    }
    case 'drafts/upload':{
      draftProtocol.copyAdDraftUpload(r);
      const data=Buffer.from(r.imageBase64,'base64');
      assert.equal(data.length,r.sourceBytes);
      assert.equal(digest(data),r.sourceSha256);
      const {width,height}=await sharp(data).metadata();
      const p=[r.draftId,r.photoId];
      const reserved=await rpc('begin_my_advertising_draft_photo_v1',...p,r.expectedRevision,r.name,r.lastModified,r.sourceSha256,r.sourceBytes,r.sourceMime);
      assert.equal(reserved.status,'reserved');
      const stored=[digest(data),data.length,width,height];
      const prep=await rpc('prepare_advertising_draft_photo_v1',...p,r.sourceSha256,r.sourceBytes,...stored,randomUUID());
      assert(prep.writeAllowed); images.set(prep.objectPath,data);
      const asset=await rpc('finish_advertising_draft_photo_v1',...p,...stored);
      assert.equal(asset.status,'ready');
      return Response.json({photo:{id:asset.photoId,type:'image/webp',width:asset.width,height:asset.height,sha256:asset.sha256,byteLength:asset.bytes,lastModified:asset.lastModified,name:asset.name}});
    }
    case 'drafts/owner-photo':
      draftProtocol.copyAdDraftPhotoRead(r);
      return photo((await rpc('get_my_advertising_draft_media_v1',r.revision,r.photoId)).objectPath);
    case 'review/owner-read':reviewProtocol.copyAdReviewRead(r);return json('get_my_advertising_review_v2');
    case 'review/submit':
      reviewProtocol.copyAdReviewSubmit(r);
      return json('submit_my_advertising_review_v2',r.revision,r.draftId,r.contentRevision,r.requestId,r.communicationLanguage);
    case 'review/admin-list':
      reviewProtocol.copyAdReviewList(r);
      return json('get_advertising_review_queue_v2',r.cursor?.submittedAt??null,r.cursor?.id??null);
    case 'review/admin-detail':
      reviewProtocol.copyAdReviewDetail(r);
      return json('get_advertising_review_detail_v2',r.reviewId);
    case 'review/admin-photo':
      reviewProtocol.copyAdReviewPhoto(r);
      return photo((await rpc('get_advertising_review_photo_v1',r.reviewId,r.expectedVersion,r.photoId)).objectPath);
    case 'review/admin-decide':
      reviewProtocol.copyAdReviewDecision(r);
      return json('decide_advertising_review_v2',r.reviewId,r.expectedVersion,r.decision,r.reason,r.requestId,r.reasonBundle??null);
    case 'link-safety/owner-read':
    case 'link-safety/admin-read':{
      const stored=await rpc('read_advertising_link_safety_v1',route.includes('owner-')?'owner':'admin',r.reviewId,r.expectedVersion);
      return Response.json({...stored,configured:false});
    }
    default:assert.fail('unexpected request '+route);
   }
 }
 const fetcher=async (...args)=>{try{return await run(...args);}catch(e){errors.push(e);console.error(e.message);throw e;}};
 const makeStore=()=>{
   const lease=new AdvertisingDraftOwnerLease();
   return createServerAdvertisingDraftStore(lease.bind(own),lease,{transport:createAdDraftTransport(fetcher),preparePhoto:async blob=>blob});
 };
 return {makeStore,review:createAdvertisingReviewClient(fetcher),safety:mode=>createAdvertisingLinkSafetyClient(mode,fetcher),actions,errors};
}

test('one private ad, two real WebP payloads, change request and approval through PostgreSQL', {timeout:30000}, async t=>{
 const db=await createNativeDatabase();
 t.after(()=>db.close());
 await setup(db);
 await db.exec('BEGIN ISOLATION LEVEL READ COMMITTED;\n'+source('supabase/releases/advertising-lookup-budget-v1/changes.sql')+'\nCOMMIT;');
 const {makeStore,review,safety,actions,errors}=localBridge(db);
 const marks=async()=> (await db.query('select reservations, (select count(*)::int from advertising_link_safety_private.jobs) as jobs from advertising_link_safety_private.lookup_budget where singleton')).rows[0];
 assert.deepEqual(await marks(),{reservations:0,jobs:0});
 assert.deepEqual(validateAdvertisingDraftFields(creative),{});
 const sourceDraft={draftId:randomUUID(),contentRevision:randomUUID(),fields:serializeAdvertisingDraftFields(creative),photos:[await testInput('desktop.webp',800,160,'#498e82'),await testInput('mobile.webp',300,200,'#8e3380')]};
 const originalStore=makeStore();assert.equal(await originalStore.read(),null);
 const saved=await originalStore.compareAndWrite(null,sourceDraft); // reply intentionally lost
 assert.equal(actions.filter(a=>a==='drafts/save').length,1);
 assert.equal(actions.at(-1),'drafts/owner-read');
 const reopened=makeStore(), fresh=await reopened.read();
 assert.equal(fresh.revision,saved.revision);
 assert.deepEqual(parseAdvertisingDraftFields(fresh.draft.fields),creative);
 for(const [index,p] of fresh.draft.photos.entries())assert.deepEqual(await bytes(p.bytes),await bytes(sourceDraft.photos[index].bytes));
 t.diagnostic('Private draft read back after a lost save response without repeating the write. Both WebP payloads and both fit settings survived reopening.');
 async function round(save,approve=false){
   const command=details(save), receipt=await review.submit(own,command);
   assert.equal(receipt.outcome,'applied');
   const pending=receipt.review;
   assert.equal(pending.status,'pending');
   assert.equal((await review.submit(own,command)).outcome,'replayed');
   assert.equal((await review.ownerRead(own)).review.id,pending.id);
   const queue=await review.list(moderator,null);
   assert.equal(queue.items.length,1);assert.deepEqual(queue.items[0].review,pending);
   assert.equal(queue.items[0].identityId,ids.identity);
   const view=await review.detail(moderator,pending.id);
   assert.deepEqual(view.review,pending);assert.equal(view.record.draft.fields,save.draft.fields);
   for(const [i,descriptor] of [view.record.draft.photo,view.record.draft.mobilePhoto].entries()){
      const image=await review.photo(moderator,pending.id,pending.version,descriptor);
      assert.deepEqual(await bytes(image),await bytes(sourceDraft.photos[i].bytes));
   }
   assert.equal((await safety('admin').read(moderator,bind(pending))).check,null);
   const d={reviewId:pending.id,expectedVersion:pending.version,decision:approve?'approved':'needs_changes',reason:approve?null:'Palun täpsusta töö kestust.',requestId:randomUUID(),reasonBundle:null};
   const decision=await review.decide(moderator,d);
   assert.equal(decision.outcome,'applied');assert.equal(decision.review.status,d.decision);
   assert.equal(decision.review.publishable,false);
   const readback=await review.ownerRead(own);
   assert.deepEqual(readback.review,decision.review);
   assert.equal(readback.currentRevision,save.revision);
   assert.equal(readback.review.reason,d.reason);
   assert.equal((await review.list(moderator,null)).items.length,0);
   const duplicate=await review.decide(moderator,d);
   assert.equal(duplicate.outcome,'replayed');assert.deepEqual(duplicate.review,decision.review);
   assert.deepEqual((await review.ownerRead(moderator)),{currentRevision:null,review:null});
   t.diagnostic('Owner submit → admin queue, private photos, status read → '+d.decision+' → empty queue → owner readback. Command replays did not duplicate the review or decision.');
   return decision.review;
 }
 const rejected=await round(fresh);
 const fix={...creative,description:'Hooldus kestab 60 minutit.'};
 const changed=await reopened.compareAndWrite(fresh.revision,{...fresh.draft,contentRevision:randomUUID(),fields:serializeAdvertisingDraftFields(fix)});
 assert.equal((await review.ownerRead(own)).review.status,'stale');
 assert.equal((await review.detail(moderator,rejected.id)).record,null);
 const accepted=await round(changed,true);
 assert.notEqual(accepted.id,rejected.id);
 assert.equal((await safety('owner').read(own,bind(accepted))).check,null);
 assert.equal((await safety('admin').read(moderator,bind(accepted))).publishable,false);
 assert.equal((await makeStore().read()).revision,accepted.draftRevision);
 assert.deepEqual(await marks(),{reservations:0,jobs:0});
 const counts=(await db.query('select (select count(*)::int from advertising_review_private.commands) as commands,(select count(*)::int from advertising_review_private.reviews) as versions')).rows[0];
 assert.deepEqual(counts,{commands:4,versions:2});
 assert.deepEqual(errors,[]);
 t.diagnostic('Two versions, four commands, zero lookup jobs/reservations. Content approval did not grant publication.');
});

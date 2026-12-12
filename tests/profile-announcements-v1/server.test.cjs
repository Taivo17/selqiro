'use strict';
// Real TS services/HTTP/native processing, synthetic transport authority. No
// deployed account, Storage bucket, provider, or production request is used.
const test=require('node:test'), assert=require('node:assert/strict');
const f=require('./server-fixture.cjs');
const {load,deferred,model,validation,parsers,U,I,P,A,R,N,TOKEN,TIME,config,actor,hash,objectPath,output,source,canonical,upload,post,save,fixture}=f;
const {createAnnouncementMediaService}=load('src/server/profile-announcements/media.ts');
const {createAnnouncementImageCache}=load('src/server/profile-announcements/imageCache.ts');
const {createAnnouncementHandler}=load('src/server/profile-announcements/handler.ts');
const {createAnnouncementPublicMediaHandler}=load('src/server/profile-announcements/publicMediaHandler.ts');
const {runAnnouncementMaintenance}=load('src/server/profile-announcements/maintenance.ts');
const {createAnnouncementTransport}=load('src/server/profile-announcements/transport.ts');
const {canonicalAnnouncementPhoto}=load('src/server/profile-announcements/imageCodec.ts');
const names=fixture=>fixture.calls.map(row=>row[0]);
const mediaBinding=()=>({announcementId:P,assetId:A,identityId:I,objectPath,sha256:hash(output),bytes:output.length,width:40,height:30});

test('commands bind one canonical actor, stable request IDs, bounded text and unique ordered photos',()=>{
 assert.deepEqual(validation.copyAnnouncementSave(save({text:'  Värske info  '})).text,'Värske info');
 for(const patch of [{expectedUserId:'bad'},{extra:true},{text:' '},{text:'a'.repeat(2001)},{text:'bad\0text'},
   {state:'public'},{assetIds:[A,A]},{assetIds:Array(11).fill(A)},{nextRevision:R}])
   assert.throws(()=>validation.copyAnnouncementSave(save(patch)),e=>e.code==='input');
 const maximum=Buffer.alloc(model.ANNOUNCEMENT_LIMITS.uploadBytes,11);
 assert.ok(validation.copyAnnouncementUpload(upload({sourceBytes:maximum.length,sourceSha256:hash(maximum),imageBase64:maximum.toString('base64')})));
 for(const patch of [{sourceBytes:0},{sourceBytes:model.ANNOUNCEMENT_LIMITS.uploadBytes+1},{sourceMime:'image/gif'},
   {sourceSha256:'not-a-hash'},{imageBase64:'bad'},{expectedRevision:null}])
   assert.throws(()=>validation.copyAnnouncementUpload(upload(patch)),e=>e.code==='input');
});
test('public projection rejects private/draft fields and cursors bound to another last row',()=>{
 const publicPost={id:P,identityId:I,text:'Uus info',firstPublishedAt:TIME,updatedAt:TIME,photos:[{id:A,width:40,height:30}]};
 assert.ok(parsers.parsePublicAnnouncementPage({items:[publicPost],nextCursor:{at:TIME,id:P}},I));
 for(const patch of [{userId:U},{revision:R},{state:'draft'},{firstPublishedAt:null},{identityId:U},
   {photos:[{id:A,width:40,height:30,url:'https://private.example'}]}])
   assert.throws(()=>parsers.parsePublicAnnouncementPage({items:[{...publicPost,...patch}],nextCursor:null},I));
 assert.throws(()=>parsers.parsePublicAnnouncementPage({items:[publicPost],nextCursor:{at:TIME,id:A}},I));
 assert.throws(()=>parsers.parseOwnerAnnouncementRead({userId:U,identityId:U,post:post()},actor,P));
});
test('invalid input, failed authentication and mismatched binding cannot reach Storage',async()=>{
 const invalid=fixture();await assert.rejects(invalid.service.upload(TOKEN,upload({sourceSha256:'a'.repeat(64)})),e=>e.code==='input');
 assert.deepEqual(invalid.calls,[]);
 for(const options of [{authFail:true},{badScope:true}]){
   const state=fixture(options);await assert.rejects(state.service.upload(TOKEN,upload()));assert.equal(names(state).includes('write'),false);
 }
});
test('one upload writes only a reserved private immutable path and verifies exact bytes before ready',async()=>{
 const state=fixture({writeLost:true});const ready=await state.service.upload(TOKEN,upload());
 assert.deepEqual(ready,{assetId:A,status:'ready',width:40,height:30});assert.deepEqual(state.current(),post());
 assert.deepEqual(state.calls.find(c=>c[0]==='write'),['write','listing-publication-private',objectPath]);
 assert.ok(names(state).indexOf('prepare_profile_announcement_photo_v1')<names(state).indexOf('write'));
 assert.ok(names(state).indexOf('read')<names(state).indexOf('finish_profile_announcement_photo_v1'));
 assert.equal(names(state).includes('save_my_profile_announcement_v1'),false);
 await state.service.upload(TOKEN,upload());assert.equal(names(state).filter(n=>n==='write').length,1);
});
test('an ambiguous prepare acknowledgement never starts Storage or replays its write',async()=>{
 const state=fixture({prepareLost:true});await assert.rejects(state.service.upload(TOKEN,upload()),e=>e.code==='outcome_unknown');
 await assert.rejects(state.service.verifyPhoto(TOKEN,{...actor,announcementId:P,assetId:A}),e=>e.code==='outcome_unknown');
 await assert.rejects(state.service.upload(TOKEN,upload()),e=>e.code==='outcome_unknown');
 assert.equal(names(state).filter(n=>n==='prepare_profile_announcement_photo_v1').length,1);
 assert.equal(names(state).includes('write'),false);
});
test('missing/corrupt bytes and mismatched ready metadata never produce publication evidence',async()=>{
 for(const options of [{noWrite:true},{badReady:true}]){
   const state=fixture(options);await assert.rejects(state.service.upload(TOKEN,upload()));
   assert.equal(names(state).includes('save_my_profile_announcement_v1'),false);
 }
 const changed=fixture();changed.objects.set(objectPath,new Uint8Array([1,2,3]));
 await assert.rejects(changed.service.upload(TOKEN,upload()),e=>e.code==='outcome_unknown');
 assert.deepEqual([...changed.objects.get(objectPath)],[1,2,3]);
 assert.equal(names(changed).includes('finish_profile_announcement_photo_v1'),false);
});
test('unknown ready acknowledgement is reconciled with an independent read and no second upload',async()=>{
 const state=fixture({finishLost:true});await assert.rejects(state.service.upload(TOKEN,upload()),e=>e.code==='outcome_unknown');
 await assert.rejects(state.service.verifyPhoto(TOKEN,{...actor,announcementId:P,assetId:A}),e=>e.code==='outcome_unknown');
 assert.equal(names(state).filter(n=>n==='write').length,1);
 assert.equal(names(state).filter(n=>n==='read').length,2);
});
test('late native completion after cancellation cannot reserve a write or touch Storage',async()=>{
 const pending=deferred(), state=fixture({canonicalize:()=>pending.promise}), controller=new AbortController();
 const operation=state.service.upload(TOKEN,upload(),controller.signal);
 while(!names(state).includes('begin_my_profile_announcement_photo_v1'))await new Promise(r=>setImmediate(r));
 controller.abort();pending.resolve(canonical);
 await assert.rejects(operation,e=>e.code==='aborted');
 assert.equal(names(state).includes('prepare_profile_announcement_photo_v1'),false);assert.equal(names(state).includes('write'),false);
});
test('a save is one authenticated CAS; an unknown result is read without a duplicate save',async()=>{
 const state=fixture({saveLost:true});await assert.rejects(state.service.save(TOKEN,save()),e=>e.code==='outcome_unknown');
 const read=await state.service.ownerRead(TOKEN,{...actor,announcementId:P});assert.equal(read.post.revision,N);assert.equal(read.post.state,'published');
 assert.equal(names(state).filter(n=>n==='save_my_profile_announcement_v1').length,1);
 const call=state.calls.find(c=>c[0]==='save_my_profile_announcement_v1');assert.equal(call[2],TOKEN);
 assert.equal(call[1].p_expected_identity_id,I);assert.equal(call[1].p_expected_revision,R);
});
test('post save rejects a different acknowledgement instead of claiming publication succeeded',async()=>{
 const state=fixture({rpc:(name)=>{assert.equal(name,'save_my_profile_announcement_v1');return {userId:U,identityId:I,outcome:'applied',post:post({revision:N,state:'published',firstPublishedAt:TIME,text:'different'})};}});
 await assert.rejects(state.service.save(TOKEN,save()),e=>e.code==='outcome_unknown');
 assert.equal(names(state).filter(n=>n==='save_my_profile_announcement_v1').length,1);
});
test('cached public bytes are copies, and every response rechecks current visibility before return',async()=>{
 const calls=[],cache=createAnnouncementImageCache();let binding=mediaBinding(), revokeAfterRead=false;
 const transport={...fixture().transport,rpc:async(name,args,token)=>{calls.push(['rpc',name,args,token]);return binding;},
   readObject:async()=>{calls.push(['object']);if(revokeAfterRead)binding=null;return {status:200,bytes:output};}};
 const media=createAnnouncementMediaService(config,{transport,cache});
 const first=await media.publicPhoto(P,A,null);first[0]=0;
 const second=await media.publicPhoto(P,A,null);assert.deepEqual(Buffer.from(second),output);
 assert.equal(calls.filter(c=>c[0]==='object').length,1);assert.equal(calls.filter(c=>c[0]==='rpc').length,4);
 assert.equal(calls[0][2].p_viewer_user_id,null);assert.equal(calls[0][3],null);
 binding=null;await assert.rejects(media.publicPhoto(P,A,null),e=>e.code==='refused');
 binding=mediaBinding();revokeAfterRead=true;
 const uncached=createAnnouncementMediaService(config,{transport,cache:createAnnouncementImageCache()});
 await assert.rejects(uncached.publicPhoto(P,A,null),e=>e.code==='refused');
});
test('private owner media checks captured actor and refuses cross-identity or foreign object bindings',async()=>{
 const base=fixture().transport,calls=[];
 for(const bad of [{...mediaBinding(),identityId:U},{...mediaBinding(),objectPath:'identity-media/secret'},null]){
   const media=createAnnouncementMediaService(config,{transport:{...base,rpc:async(name,args,token)=>{calls.push([name,args,token]);return bad;},
     readObject:async()=>{throw Error('must not fetch foreign bytes');}}});
   await assert.rejects(media.ownerPhoto(TOKEN,{...actor,announcementId:P,assetId:A}));
 }
 assert.ok(calls.every(call=>call[0]==='get_my_profile_announcement_media_v1'&&call[2]===TOKEN&&call[1].p_expected_identity_id===I));
});
test('public optional viewer identity is Auth-verified and never trusted from an arbitrary request parameter',async()=>{
 const calls=[],transport={...fixture().transport,rpc:async(name,args)=>{calls.push(args);return mediaBinding();},
   readObject:async()=>({status:200,bytes:output})};
 const media=createAnnouncementMediaService(config,{transport,fetcher:async(url,init)=>{
   assert.equal(url,config.projectOrigin+'/auth/v1/user');assert.equal(init.headers.authorization,'Bearer '+TOKEN);return Response.json({id:U});}});
 await media.publicPhoto(P,A,TOKEN);assert.ok(calls.every(c=>c.p_viewer_user_id===U));
 const denied=createAnnouncementMediaService(config,{transport,fetcher:async()=>Response.json({error:'expired'},{status:401})});
 const before=calls.length;await assert.rejects(denied.publicPhoto(P,A,TOKEN),e=>e.code==='unauthorized');assert.equal(calls.length,before);
});
test('announcement transport accepts a bounded full Unicode page without widening unrelated media budgets',async()=>{
 const item=post({text:'界'.repeat(2000),photos:Array.from({length:10},(_,i)=>({id:`44444444-4444-4444-8444-${String(i).padStart(12,'0')}`,width:2048,height:2048}))});
 const page={userId:U,identityId:I,items:Array.from({length:10},()=>item),nextCursor:null};
 assert.ok(Buffer.byteLength(JSON.stringify(page))>65536);
 const transport=createAnnouncementTransport(config,async(_url,init)=>{
   assert.equal(init.redirect,'error');assert.equal(init.cache,'no-store');return Response.json(page);});
 assert.deepEqual(await transport.rpc('get_my_profile_announcements_v1',{},TOKEN),page);
 await assert.rejects(transport.rpc('get_my_profile_announcement_v1',{},TOKEN));
 await assert.rejects(transport.rpc('arbitrary_rpc',{},TOKEN),e=>e.code==='configuration');
});
test('cleanup completion needs independent exact absence; an acknowledged delete alone is insufficient',async()=>{
 for(const absent of [false,true]){
   const calls=[];let claimId;
   const transport={...fixture().transport,rpc:async(name,args)=>{calls.push(name);
     if(name==='claim_profile_announcement_cleanup_v1'){claimId=args.p_claim_id;return [{assetId:A,identityId:I,objectPath,claimId}];}
     assert.equal(args.p_claim_id,claimId);return {assetId:A,claimId,status:'deleted'};},
     deleteObject:async(bucket,path)=>{calls.push('delete');assert.equal(bucket,'listing-publication-private');assert.equal(path,objectPath);return {status:200,bytes:new Uint8Array()};},
     readObject:async()=>{calls.push('read');return absent?{status:404,bytes:new Uint8Array()}:{status:200,bytes:output};}};
   await runAnnouncementMaintenance(config,undefined,undefined,transport);
   assert.equal(calls.includes('finish_profile_announcement_cleanup_v1'),absent);
   assert.ok(calls.indexOf('delete')<calls.indexOf('read'));
 }
});
test('cleanup rejects a forged path or overlarge claim batch before deleting any object',async()=>{
 for(const oversized of [false,true]){
  let deleted=0;
  const transport={...fixture().transport,rpc:async(_name,args)=>Array(oversized?3:1).fill({assetId:A,identityId:I,
    objectPath:oversized?objectPath:'v1/foreign/listing.webp',claimId:args.p_claim_id}),deleteObject:async()=>{deleted++;}};
  await runAnnouncementMaintenance(config,undefined,undefined,transport);assert.equal(deleted,0);
 }
});
test('HTTP rejects malformed origin/body before IO, uses private response policy and hides exception details',async()=>{
 let operations=0,guards=0;
 const service={ownerRead:async()=>{operations++;return {userId:U,identityId:I,post:post()};}};
 const handler=createAnnouncementHandler(config,{service,environmentGuard:async()=>{guards++;}});
 const request=(body=JSON.stringify({...actor,announcementId:P}),headers={})=>new Request(config.appOrigin+'/api/v2/announcements/owner-read',{
  method:'POST',headers:{host:new URL(config.appOrigin).host,origin:config.appOrigin,authorization:'Bearer '+TOKEN,'content-type':'application/json',...headers},body});
 assert.equal((await handler(request(undefined,{origin:'https://foreign.example'}),'owner-read')).status,403);
 assert.equal((await handler(request(),'toString')).status,404);
 assert.equal((await handler(request(JSON.stringify({...actor,announcementId:P,extra:true})),'owner-read')).status,400);
 assert.equal((await handler(request(' '.repeat(16385)),'owner-read')).status,400);assert.equal(guards,0);assert.equal(operations,0);
 const response=await handler(request(),'owner-read');assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');
 const broken=createAnnouncementHandler(config,{service:{ownerRead:async()=>{throw Error('secret private SQL data');}},environmentGuard:async()=>{}});
 assert.deepEqual(await (await broken(request(),'owner-read')).json(),{error:'outcome_unknown'});
});
test('stalled request-body and guard have a wall-clock bound and cannot dispatch after cancellation',async()=>{
 let operations=0;const slow=deferred();
 const handler=createAnnouncementHandler(config,{service:{ownerRead:async()=>{operations++;}},environmentGuard:()=>slow.promise,deadlineMs:15});
 const headers={host:new URL(config.appOrigin).host,origin:config.appOrigin,authorization:'Bearer '+TOKEN,'content-type':'application/json'};
 const body=JSON.stringify({...actor,announcementId:P});
 const response=await handler(new Request(config.appOrigin+'/x',{method:'POST',headers,body}),'owner-read');
 assert.equal(response.status,503);slow.resolve();await new Promise(r=>setImmediate(r));assert.equal(operations,0);
 const stalled=new ReadableStream({start(){},cancel(){}});
 const start=Date.now();assert.equal((await handler(new Request(config.appOrigin+'/x',{method:'POST',headers,body:stalled,duplex:'half'}),'owner-read')).status,503);
 assert.ok(Date.now()-start<1000);assert.equal(operations,0);
});
test('opening drafts and photo previews does not schedule database cleanup work',async()=>{
 let maintenance=0;
 const handler=createAnnouncementHandler(config,{service:{ownerRead:async()=>({userId:U,identityId:I,post:post()}),
   save:async()=>({userId:U,identityId:I,post:post(),outcome:'applied'})},media:{ownerPhoto:async()=>output},
   environmentGuard:async()=>{},maintenance:()=>{maintenance++;}});
 const request=body=>new Request(config.appOrigin+'/api/v2/announcements/owner-read',{method:'POST',
   headers:{host:new URL(config.appOrigin).host,origin:config.appOrigin,authorization:'Bearer '+TOKEN,'content-type':'application/json'},
   body:JSON.stringify(body)});
 assert.equal((await handler(request({...actor,announcementId:P}),'owner-read')).status,200);
 assert.equal((await handler(request({...actor,announcementId:P,assetId:A}),'owner-photo')).status,200);
 assert.equal(maintenance,0);
 assert.equal((await handler(request(save()),'save')).status,200);assert.equal(maintenance,1);
});
test('public media rejects arbitrary transforms and credentials before loading bytes',async()=>{
 let calls=0;const handler=createAnnouncementPublicMediaHandler(config,{service:{publicPhoto:async()=>{calls++;return output;}},environmentGuard:async()=>{}});
 const request=url=>new Request(config.appOrigin+url,{headers:{host:new URL(config.appOrigin).host}});
 for(const query of ['?width=9999','?variant=card&variant=card','?variant=foreign'])
   assert.equal((await handler(request('/image'+query),P,A)).status,404);
 assert.equal(calls,0);const result=await handler(request('/image?variant=thumbnail'),P,A);
 assert.equal(result.status,200);assert.equal(result.headers.get('cache-control'),'private, no-store');assert.equal(calls,1);
});
test('real isolated image processing orients, strips metadata, and binds source format/hash',async()=>{
 const sharp=require('sharp');
 const input=await sharp({create:{width:100,height:60,channels:3,background:'#369966'}}).jpeg().withMetadata({orientation:6}).toBuffer();
 const result=await canonicalAnnouncementPhoto(input,'image/jpeg'), metadata=await sharp(result.buffer).metadata();
 assert.equal(metadata.format,'webp');assert.equal(metadata.width,60);assert.equal(metadata.height,100);
 for(const field of ['orientation','exif','icc','iptc','xmp'])assert.equal(metadata[field],undefined);
 assert.equal(result.sourceSha256,hash(input));assert.equal(result.sha256,hash(result.buffer));
 await assert.rejects(canonicalAnnouncementPhoto(input,'image/png'),e=>e.code==='image_rejected');
 await assert.rejects(canonicalAnnouncementPhoto(Buffer.from('not an image'),'image/webp'),e=>e.code==='image_rejected');
});

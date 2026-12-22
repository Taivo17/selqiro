'use strict';
// Real TS services/HTTP/native worker with synthetic Auth, RPC and Storage.
// No live project, provider or owner data is read or changed.
const test=require('node:test'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {loader,U,I,J,P,deferred}=require('../helpers/jobs-public-loader.cjs');
const load=loader(),{AdDraftError,adDraftObjectPath}=load('src/entities/advertising-draft/model/protocol.ts');
const {createAdDraftService}=load('src/server/advertising-drafts/service.ts');
const {createAdDraftTransport}=load('src/server/advertising-drafts/transport.ts');
const {createAdDraftHandler}=load('src/server/advertising-drafts/handler.ts');
const {runAdDraftMaintenance}=load('src/server/advertising-drafts/maintenance.ts');
const {canonicalAdDraftPhoto}=load('src/server/advertising-drafts/imageCodec.ts');
const N='55555555-5555-4555-8555-555555555555',X='66666666-6666-4666-8666-666666666666';
const config={projectOrigin:'https://exampleproject.supabase.co',appOrigin:'https://app.example.test',publicKey:'synthetic-public',serviceKey:'synthetic-service'};
const actor={expectedUserId:U,expectedIdentityId:I},hash=b=>createHash('sha256').update(b).digest('hex');
const source=Buffer.from('synthetic image source'),web=Buffer.from('synthetic canonical webp bytes');
const fields=JSON.stringify({version:2,fields:{advertiserName:'Klubi',headline:'Tule trenni',description:'',destinationUrl:'',countryCode:'EE',surface:'jobs',scope:'country',centerId:'',radiusKm:'25'}});
const command=changes=>({...actor,expectedRevision:null,nextRevision:N,draft:{draftId:J,contentRevision:X,fields,photoId:null},...changes});
const upload=changes=>({...actor,expectedRevision:null,draftId:J,photoId:P,name:'Foto.png',lastModified:0,
  sourceSha256:hash(source),sourceBytes:source.length,sourceMime:'image/png',imageBase64:source.toString('base64'),...changes});
const asset=changes=>({draftId:J,userId:U,identityId:I,photoId:P,objectPath:adDraftObjectPath(I,P),name:'Foto.png',lastModified:0,
  sourceSha256:hash(source),sourceBytes:source.length,sourceMime:'image/png',status:'reserved',sha256:null,bytes:null,width:null,height:null,...changes});
const readyAsset=()=>asset({status:'ready',sha256:hash(web),bytes:web.length,width:20,height:10});
const descriptor=a=>({id:a.photoId,name:a.name,type:'image/webp',lastModified:a.lastModified,byteLength:a.bytes,width:a.width,height:a.height,sha256:a.sha256});
const record=c=>({revision:c.nextRevision,savedAt:1800000000000,draft:c.draft===null?null:{draftId:c.draft.draftId,contentRevision:c.draft.contentRevision,fields:c.draft.fields,
  photo:c.draft.photoId?descriptor(readyAsset()):null}});
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
function fixture(options={}) {
  const events=[];let current=options.asset??asset(),stored=options.stored??null;
  const transport={
    authenticate:async(token,user)=>{events.push(['auth',token,user]);if(options.authError)throw options.authError;return U;},
    rpc:async(name,args)=>{
      events.push([name,args]);if(options.rpc)return options.rpc(name,args,{current,setCurrent:v=>{current=v;}});
      if(name==='get_my_advertising_draft_v1')return {record:options.record??null};
      if(name==='save_my_advertising_draft_v1')return {outcome:'applied',record:record({...command(),nextRevision:args.p_next_revision,draft:args.p_draft})};
      if(name==='begin_my_advertising_draft_photo_v1'||name==='get_my_advertising_draft_photo_v1'||name==='get_my_advertising_draft_media_v1')return {...current};
      if(name==='prepare_advertising_draft_photo_v1'){
        current={...current,status:'writing',sha256:args.p_sha256,bytes:args.p_bytes,width:args.p_width,height:args.p_height};
        if(options.prepareError)throw options.prepareError;return {...current,writeAllowed:true};
      }
      if(name==='finish_advertising_draft_photo_v1'){current={...current,status:'ready'};return {...current};}
      throw Error('unexpected RPC '+name);
    },
    writeObject:async(bucket,path,bytes)=>{events.push(['write',bucket,path]);stored=bytes.slice();if(options.writeError)throw options.writeError;return {status:200,bytes:Buffer.from('{}')};},
    readObject:async(bucket,path)=>{events.push(['read',bucket,path]);return options.read?options.read(events):{status:stored?200:404,bytes:stored??new Uint8Array()};},
    deleteObject:async()=>{throw Error('unexpected delete');},
  };
  const canonicalize=options.canonicalize??(async()=>{events.push(['canonicalize']);return {buffer:web,byteLength:web.length,sha256:hash(web),width:20,height:10};});
  return {events,transport,service:createAdDraftService(config,{transport,canonicalize}),current:()=>current};
}
const names=f=>f.events.map(e=>e[0]);

test('owner read and CAS save authenticate before the narrow service RPC with no public activation',async()=>{
  const f=fixture();assert.deepEqual(await f.service.ownerRead('captured',actor),{record:null});
  const result=await f.service.save('captured',command());assert.equal(result.record.revision,N);
  assert.deepEqual(names(f),['auth','get_my_advertising_draft_v1','auth','save_my_advertising_draft_v1']);
  assert.deepEqual(f.events[3][1],{p_actor_user_id:U,p_identity_id:I,p_expected_revision:null,p_next_revision:N,p_draft:command().draft});
  assert.ok(!JSON.stringify(result).includes(config.serviceKey));
});
test('bad owner context and malformed save inputs never reach a mutation',async()=>{
  const f=fixture({authError:new AdDraftError('context_changed')});
  await assert.rejects(f.service.save('captured',command()),e=>e.code==='context_changed');assert.deepEqual(names(f),['auth']);
  const g=fixture();await assert.rejects(g.service.save('captured',command({published:true})),e=>e.code==='input');assert.equal(g.events.length,0);
});
test('unknown save acknowledgements never trigger retry and cannot report another revision as saved',async()=>{
  for(const reply of [()=>{throw Error('lost acknowledgement with secret');},()=>({outcome:'applied',record:{...record(command()),revision:X}}),
    ()=>({outcome:'applied',record:{...record(command()),draft:{...record(command()).draft,fields:fields+' '}}})]){
    const f=fixture({rpc:(name)=>{assert.equal(name,'save_my_advertising_draft_v1');return reply();}});
    await assert.rejects(f.service.save('captured',command()),e=>e.code==='outcome_unknown');
    assert.equal(names(f).filter(n=>n==='save_my_advertising_draft_v1').length,1);
  }
});
test('a CAS conflict returns the observed record without converting it into acknowledgement',async()=>{
  const observed={...record(command()),revision:X};const f=fixture({rpc:()=>({outcome:'conflict',record:observed})});
  const result=await f.service.save('captured',command());assert.equal(result.outcome,'conflict');assert.equal(result.record.revision,X);
});
test('upload uses one immutable private write, verified readback, then ready acknowledgement',async()=>{
  const f=fixture();const result=await f.service.upload('captured',upload());
  assert.deepEqual(names(f),['auth','begin_my_advertising_draft_photo_v1','canonicalize','prepare_advertising_draft_photo_v1','write','read','finish_advertising_draft_photo_v1']);
  assert.deepEqual(result,{photo:descriptor(readyAsset())});
  assert.equal(f.events.find(e=>e[0]==='write')[1],'listing-publication-private');
  assert.equal(f.events.find(e=>e[0]==='write')[2],adDraftObjectPath(I,P));
});
test('lost Storage acknowledgement is reconciled by bytes and never redispatched',async()=>{
  const f=fixture({writeError:Error('connection lost')});assert.equal((await f.service.upload('captured',upload())).photo.id,P);
  assert.equal(names(f).filter(n=>n==='write').length,1);assert.equal(names(f).filter(n=>n==='read').length,1);
});
test('mismatched source bytes and wrong-owner asset bindings fail before storage access',async()=>{
  const f=fixture();await assert.rejects(f.service.upload('captured',upload({sourceSha256:'b'.repeat(64)})),e=>e.code==='input');assert.equal(f.events.length,0);
  const g=fixture({asset:asset({identityId:J})});await assert.rejects(g.service.upload('captured',upload()),e=>e.code==='outcome_unknown');
  assert.ok(!names(g).includes('write'));assert.ok(!names(g).includes('canonicalize'));
});
test('missing or corrupt stored bytes never become ready and ready retries do not upload again',async()=>{
  const f=fixture({read:()=>({status:200,bytes:Buffer.from('corrupt')})});
  await assert.rejects(f.service.upload('captured',upload()),e=>e.code==='outcome_unknown');assert.ok(!names(f).includes('finish_advertising_draft_photo_v1'));
  const g=fixture({asset:readyAsset(),stored:web});await g.service.upload('captured',upload());
  assert.ok(!names(g).includes('write'));assert.ok(!names(g).includes('canonicalize'));
});
test('ambiguous preparation cannot cause a second write and verification checks the expected source',async()=>{
  const f=fixture({prepareError:Error('prepared but acknowledgement lost')});
  await assert.rejects(f.service.upload('captured',upload()),e=>e.code==='outcome_unknown');assert.ok(!names(f).includes('write'));
  await assert.rejects(f.service.verifyPhoto('captured',{...actor,draftId:J,photoId:P,sourceSha256:hash(source)}),e=>e.code==='outcome_unknown');
  assert.ok(!names(f).includes('write'));
  const g=fixture({asset:readyAsset(),stored:web});
  await assert.rejects(g.service.verifyPhoto('captured',{...actor,draftId:J,photoId:P,sourceSha256:'f'.repeat(64)}),e=>e.code==='refused');
  assert.ok(!names(g).includes('read'));
});
test('abort during canonicalization stops preparation and the private Storage write',async()=>{
  const controller=new AbortController();const f=fixture({canonicalize:async()=>{controller.abort();return {buffer:web,byteLength:web.length,sha256:hash(web),width:20,height:10};}});
  await assert.rejects(f.service.upload('captured',upload(),controller.signal),e=>e.code==='outcome_unknown');
  assert.ok(!names(f).includes('prepare_advertising_draft_photo_v1'));assert.ok(!names(f).includes('write'));
});
test('owner image response rechecks the exact draft revision after reading private bytes',async()=>{
  const f=fixture({asset:readyAsset(),stored:web});const result=await f.service.ownerPhoto('captured',{...actor,revision:N,photoId:P});assert.deepEqual(result,web);
  assert.deepEqual(names(f),['auth','get_my_advertising_draft_media_v1','read','get_my_advertising_draft_media_v1']);
  const checks=f.events.filter(e=>e[0]==='get_my_advertising_draft_media_v1');assert.equal(checks[0][1].p_revision,N);
  let reads=0;const g=fixture({stored:web,rpc:()=>{if(++reads===1)return readyAsset();throw new AdDraftError('refused');}});
  await assert.rejects(g.service.ownerPhoto('captured',{...actor,revision:N,photoId:P}),e=>e.code==='refused');
});
test('transport verifies Auth user, pins service credentials and redacts unrecognized database errors',async()=>{
  const calls=[];const t=createAdDraftTransport(config,async(url,init)=>{calls.push({url,init});return json(url.endsWith('/auth/v1/user')?{id:U}:{record:null});});
  assert.equal(await t.authenticate('captured',U),U);await t.rpc('get_my_advertising_draft_v1',{p_actor_user_id:U,p_identity_id:I});
  assert.equal(calls[0].init.headers.authorization,'Bearer captured');assert.equal(calls[1].init.headers.authorization,'Bearer '+config.serviceKey);
  assert.equal(calls[1].init.redirect,'error');assert.equal(calls[1].init.cache,'no-store');
  await assert.rejects(t.authenticate('captured',J),e=>e.code==='context_changed');
  const e=createAdDraftTransport(config,async()=>json({code:'42501',message:'secret details'},403));
  await assert.rejects(e.rpc('get_my_advertising_draft_v1',{}),v=>v.code==='outcome_unknown'&&!v.message.includes('secret'));
  const known=createAdDraftTransport(config,async()=>json({code:'PT409',message:'AD_DRAFT_CONFLICT'},409));
  await assert.rejects(known.rpc('save_my_advertising_draft_v1',{}),v=>v.code==='conflict');
  await assert.rejects(t.rpc('publish_campaign',{}),v=>v.code==='unavailable');
});
function request(value,headers={}) {return new Request(config.appOrigin+'/api/v2/advertising-drafts/save',{method:'POST',headers:{origin:config.appOrigin,
  host:new URL(config.appOrigin).host,authorization:'Bearer captured','content-type':'application/json',...headers},body:JSON.stringify(value)});}
function handler(options={}) {
  const calls=[];const service={ownerRead:async()=>({record:null}),save:async(...a)=>{calls.push(a);return {outcome:'applied',record:record(command())};},
    upload:async()=>({photo:descriptor(readyAsset())}),verifyPhoto:async()=>({photo:descriptor(readyAsset())}),ownerPhoto:async()=>web,...options.service};
  return {calls,run:createAdDraftHandler(config,{service,environmentGuard:async()=>{},...options})};
}
test('HTTP rejects cross-origin, unknown actions, forged fields and oversized streamed bodies',async()=>{
  const h=handler();assert.equal((await h.run(request(command(),{origin:'https://elsewhere.test'}),'save')).status,403);
  assert.equal((await h.run(request(command()),'publish')).status,404);
  assert.equal((await h.run(request({...command(),approved:true}),'save')).status,400);
  assert.equal((await h.run(request({value:'x'.repeat(100000)}),'save')).status,400);assert.equal(h.calls.length,0);
});
test('HTTP success is private, no-store and maintenance only follows explicit writes',async()=>{
  let maintenance=0;const h=handler({maintenance:()=>{maintenance++;}});
  const r=await h.run(request(command()),'save');assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'private, no-store');
  assert.equal(h.calls[0][0],'captured');assert.equal(maintenance,1);
  await h.run(request(actor),'owner-read');assert.equal(maintenance,1);
  const image=await h.run(request({...actor,revision:N,photoId:P}),'owner-photo');assert.equal(image.headers.get('content-type'),'image/webp');
  assert.equal(image.headers.get('cross-origin-resource-policy'),'same-origin');assert.equal(maintenance,1);
});
test('HTTP deadline covers a stalled service and redacts failure without acknowledging save',async()=>{
  const pending=deferred(),h=handler({deadlineMs:10,service:{save:()=>pending.promise}});
  const r=await h.run(request(command()),'save');assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:'outcome_unknown'});
  pending.resolve({outcome:'applied',record:record(command())});
});
test('cleanup only accepts bound namespace claims and requires independent exact absence',async()=>{
  for(const gone of [false,true]){
    const calls=[];let claimId;
    const transport={rpc:async(name,args)=>{calls.push(name);if(name==='claim_advertising_draft_cleanup_v1'){claimId=args.p_claim_id;return [{photoId:P,identityId:I,objectPath:adDraftObjectPath(I,P),claimId}];}
      return {photoId:P,claimId,status:'deleted'};},deleteObject:async()=>{calls.push('delete');throw Error('unknown delete');},
      readObject:async()=>({status:gone?404:500,bytes:new Uint8Array()})};
    await runAdDraftMaintenance(config,undefined,undefined,transport);
    assert.equal(calls.includes('finish_advertising_draft_cleanup_v1'),gone);assert.equal(calls.filter(n=>n==='delete').length,1);
  }
  let deleted=false;await runAdDraftMaintenance(config,undefined,undefined,{rpc:async(_name,args)=>[{photoId:P,identityId:I,objectPath:'other-private/path',claimId:args.p_claim_id}],
    deleteObject:async()=>{deleted=true;},readObject:async()=>({status:404,bytes:new Uint8Array()})});assert.equal(deleted,false);
});
test('real isolated image worker canonicalizes a valid PNG and rejects mismatched format',async()=>{
  const png=await require('sharp')({create:{width:24,height:16,channels:3,background:'#345678'}}).png().toBuffer();
  const image=await canonicalAdDraftPhoto(png,'image/png');assert.equal(image.width,24);assert.equal(image.height,16);
  assert.equal(hash(image.buffer),image.sha256);assert.equal(image.sourceSha256,hash(png));
  assert.equal((await require('sharp')(image.buffer).metadata()).format,'webp');
  await assert.rejects(canonicalAdDraftPhoto(png,'image/jpeg'),e=>e.code==='image_rejected');
});

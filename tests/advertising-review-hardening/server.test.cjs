'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const {loader,config:base,origin,jwt}=require('../helpers/jobs-public-loader.cjs');
const f=require('../advertising-review/fixtures.cjs'),load=loader();
const {createAdDraftTransport}=load('src/server/advertising-drafts/transport.ts');
const {createAdReviewTransport}=load('src/server/advertising-review/transport.ts');
const {createAdReviewAiTransport}=load('src/server/advertising-review-ai/transport.ts');
const {createAdLinkSafetyTransport}=load('src/server/advertising-link-safety/transport.ts');
const {createAdReviewService}=load('src/server/advertising-review/service.ts');
const {createAdReviewHandler}=load('src/server/advertising-review/handler.ts');
const {adDraftObjectPath}=load('src/entities/advertising-draft/model/protocol.ts');
const config={...base,appOrigin:origin,serviceKey:jwt('service_role')};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});
const boundaries=[
  ['draft',createAdDraftTransport,'save_my_advertising_draft_v1','AD_DRAFT_CONFLICT'],
  ['review',createAdReviewTransport,'get_advertising_review_photo_v1','AD_REVIEW_CONFLICT'],
  ['AI',createAdReviewAiTransport,'claim_advertising_review_ai_v1','AD_REVIEW_CONFLICT'],
  ['link',createAdLinkSafetyTransport,'claim_advertising_link_safety_v1','AD_REVIEW_CONFLICT'],
];

for(const [name,create,rpc,message]of boundaries){
  test(name+' terminal application conflict makes one RPC request and remains a conflict',async()=>{
    const calls=[],transport=create(config,async(url)=>{calls.push(url);return json({code:'PT409',message},409);});
    await assert.rejects(transport.rpc(rpc,{}),error=>error.code==='conflict');
    assert.deepEqual(calls,[config.projectOrigin+'/rest/v1/rpc/'+rpc]);
  });
  test(name+' does not relabel serialization failures or unrelated PT409 messages as a stale review',async()=>{
    for(const error of [{code:'40001',message},{code:'40001',message:'could not serialize access'},
      {code:'PT409',message:'PRIVATE_DATABASE_ERROR'},{code:'P0001',message}]){
      let calls=0;const transport=create(config,async()=>{calls++;return json(error,409);});
      await assert.rejects(transport.rpc(rpc,{}),value=>value.code==='outcome_unknown'&&!value.message.includes('PRIVATE_DATABASE_ERROR'));
      assert.equal(calls,1);
    }
  });
}

for(const photoId of [f.P,f.V])for(const staleAfterRead of [false,true]){
  test('private '+(photoId===f.P?'main':'phone')+' photo conflict '+(staleAfterRead?'after':'before')+' byte retrieval returns no media and schedules no further RPC',async()=>{
    const bytes=Buffer.from('private synthetic image'),events=[];
    const photo=f.photo({id:photoId,sha256:createHash('sha256').update(bytes).digest('hex'),byteLength:bytes.length});
    const binding={reviewId:f.R,version:f.R,identityId:f.I,photo,objectPath:adDraftObjectPath(f.I,photoId)};
    let bindings=0;
    const transport=createAdReviewTransport(config,async(url)=>{
      if(url.endsWith('/auth/v1/user')){events.push('auth');return json({id:f.U});}
      if(url.endsWith('/rest/v1/rpc/get_advertising_review_photo_v1')){
        events.push('binding');bindings++;
        return staleAfterRead&&bindings===1?json(binding):json({code:'PT409',message:'AD_REVIEW_CONFLICT'},409);
      }
      if(url.includes('/storage/v1/object/')){events.push('object');return new Response(bytes,{headers:{'content-type':'image/webp'}});}
      throw Error('unexpected network request');
    });
    const service=createAdReviewService(config,{transport});
    const handler=createAdReviewHandler(config,{service,environmentGuard:async()=>{}});
    const request=new Request(origin+'/api/v2/advertising-review/admin-photo',{method:'POST',headers:{origin,host:new URL(origin).host,
      authorization:'Bearer captured','content-type':'application/json'},
      body:JSON.stringify({...f.actor,reviewId:f.R,expectedVersion:f.R,photoId})});
    const response=await handler(request,'admin-photo');
    assert.equal(response.status,409);assert.deepEqual(await response.json(),{error:'conflict'});
    assert.equal(response.headers.get('cache-control'),'private, no-store');
    assert.deepEqual(events,staleAfterRead?['auth','binding','object','binding']:['auth','binding']);
  });
}

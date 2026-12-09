'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {loader,U,I,J,P}=require('../../helpers/jobs-public-loader.cjs');
const load=loader(),{createHorsePublicationRequestHandler}=load('src/server/horse-publication/createHorsePublicationHandler.ts');
const {createOfferLocationProofs}=load('src/server/offer-location/proof.ts');
const APP='http://127.0.0.1:3100',API='https://abcdefghijklmnopqrst.supabase.co';
const config={appOrigin:APP,projectOrigin:API,publicKey:'public-key',serviceKey:'service-key',runId:J};
const point={country_code:'EE',country_name:'Eesti',place_name:'Türi',region_name:'Järvamaa',latitude:58.808,longitude:25.429,
 precision:'locality',source:'geoapify',source_id:'synthetic-turi',source_kind:'city'};
const proof=()=>createOfferLocationProofs(config.serviceKey,API,APP).issue(point,{userId:U,identityId:I},'horse_offer');
const cmd={expectedUserId:U,expectedIdentityId:I,requestKey:J,offerId:null,expectedRevision:null,
 content:{offerType:'sale',city:'Türi',region:'Järvamaa'},gallery:[],confirmations:{},policySnapshot:[{accepted:true},{accepted:true}]};
const receipt={schema_version:1,content_type:'horse_offer',state:'prepared',actor_user_id:U,identity_id:I,
 request_key:J,attempt_id:P,horse_offer_id:P,edit_revision:'1',publication_event_id:null,slots:[]};
const request=body=>new Request(APP+'/api/v2/horse-publication/prepare',{method:'POST',
 headers:{host:new URL(APP).host,origin:APP,authorization:'Bearer user-token','content-type':'application/json'},body:JSON.stringify(body)});
function setup(existing={found:false,location:null},owner={location:point}){
 const calls=[];
 const fetcher=async(url,init)=>{
  const name=url.split('/').pop(),args=init.body?JSON.parse(init.body):null;calls.push({name,args,authorization:new Headers(init.headers).get('authorization')});
  if(name==='assert_selqiro_disposable_v2')return Response.json({scope:'disposable-v2',run_id:J});
  if(name==='get_my_offer_location_binding_v1')return Response.json(existing);
  if(name==='prepare_profile_location_v1')return Response.json({selection_id:P});
  if(name==='get_my_horse_offer_location_v1')return Response.json(owner);
  if(name==='prepare_my_horse_publication_with_location_v1'||name==='prepare_my_horse_publication_v1')return Response.json(receipt);
  throw Error('unexpected network boundary');
 };
 return {calls,handle:createHorsePublicationRequestHandler(config,{prepare:async()=>{throw Error('image');},verify:async()=>{throw Error('image');}},fetcher)};
}
test('horse selection verifies actor-bound proof and passes only server selection ID into canonical wrapper',async()=>{
 const f=setup(),result=await f.handle(request({...cmd,location:{action:'select',selection:proof()}}),'prepare');
 assert.equal(result.status,200);assert.deepEqual(await result.json(),receipt);
 assert.deepEqual(f.calls.map(x=>x.name),['assert_selqiro_disposable_v2','get_my_offer_location_binding_v1','prepare_profile_location_v1','prepare_my_horse_publication_with_location_v1']);
 assert.equal(f.calls[1].args.p_offer_kind,'horse_offer');assert.equal(f.calls[2].authorization,'Bearer service-key');
 assert.deepEqual(f.calls[2].args.p_location,point);assert.deepEqual(f.calls[3].args.p_location_command,{action:'select',selection_id:P});
 assert.equal(f.calls[3].authorization,'Bearer user-token');assert(!Object.hasOwn(f.calls[3].args,'latitude'));
});
test('known horse location retry reuses immutable binding after proof expiry without issuing another selection',async()=>{
 const f=setup({found:true,location:point}),selection={location:point,proof:'expired.synthetic',expires_at:1};
 const result=await f.handle(request({...cmd,location:{action:'select',selection}}),'prepare');
 assert.equal(result.status,200);assert.deepEqual(f.calls.at(-1).args.p_location_command,{action:'replay'});
 assert(!f.calls.some(c=>c.name==='prepare_profile_location_v1'));
});
test('forged or cross-domain horse location proofs never reach a prepare write',async()=>{
 for(const selection of [{...proof(),location:{...point,latitude:0}},
  createOfferLocationProofs(config.serviceKey,API,APP).issue(point,{userId:U,identityId:I},'listing')]){
  const f=setup(),res=await f.handle(request({...cmd,location:{action:'select',selection}}),'prepare');
  assert.equal(res.status,409);assert(!f.calls.some(c=>c.name.startsWith('prepare_')));
 }
});
test('malformed location command is refused before authentication/network instead of outcome unknown',async()=>{
 for(const location of [{action:'select',latitude:58},null,{action:'clear',selection_id:P}]){
  const f=setup(),res=await f.handle(request({...cmd,location}),'prepare');assert.equal(res.status,409);assert.equal(f.calls.length,0);
 }
});
test('legacy horse journal and status formats keep the existing prepare authority',async()=>{
 const f=setup(),res=await f.handle(request(cmd),'prepare');assert.equal(res.status,200);
 assert.equal(f.calls.at(-1).name,'prepare_my_horse_publication_v1');assert.equal(f.calls.length,2);
});
test('owner location accepts only the strict coarse EE envelope',async()=>{
 for(const [owner,status] of [[{location:point},200],[{location:null},200],[{location:{...point,country_code:'LV'}},503],
  [{location:{...point,street:'private'}},503],[{location:point,extra:1},503]]){
  const f=setup(undefined,owner),res=await f.handle(request({expectedUserId:U,expectedIdentityId:I,offerId:P}),'owner-location');
  assert.equal(res.status,status);assert.equal(f.calls.at(-1).name,'get_my_horse_offer_location_v1');
 }
});

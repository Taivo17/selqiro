const test=require('node:test'),assert=require('node:assert/strict');
const f=require('./server-fixture.cjs');
const {parseNewsRequest,parseNewsResponse}=f.load('src/entities/news/model/protocol.ts');
const {parsePublicService}=f.load('src/entities/service/model/publicService.ts');
const {listing}=require('./client-fixtures.cjs');
const page=(extra={})=>f.page({groups:[f.serviceGroup()],...extra});
const id=n=>`77777777-7777-4777-8777-${String(n).padStart(12,'0')}`;

test('published products and services coexist in one publisher group without suppressing either',()=>{
 const parsed=parseNewsResponse(page({groups:[f.serviceGroup({previews:[listing('42')]})]}));
 assert.equal(parsed.contract,'profile-news-v3');
 assert.equal(parsed.groups[0].previews[0].contentType,'listing');
 assert.equal(parsed.groups[0].previews[0].id,'42');
 assert.equal(parsed.groups[0].services[0].id,f.service().content_id);
 assert.equal(parsed.groups[0].services[0].priceType,'hourly');
 assert.equal(parsed.groups[0].services[0].images[0].url,f.service().images[0].url);
 assert.ok(Object.isFrozen(parsed.groups[0].services));
});
test('a publisher with services only is valid; a truly empty group is not',()=>{
 const p=parseNewsResponse(page());assert.equal(p.groups[0].previews.length,0);assert.equal(p.groups[0].services.length,1);
 assert.throws(()=>parseNewsResponse(page({groups:[f.serviceGroup({services:[]})]})));
});
test('service preview count is bounded and has-more requires four returned cards',()=>{
 const items=Array.from({length:4},(_,n)=>f.service({content_id:id(n+1),images:[]}));
 assert.equal(parseNewsResponse(page({groups:[f.serviceGroup({services:items,hasMoreServices:true})]})).groups[0].services.length,4);
 for(const extra of [{services:[...items,f.service({content_id:id(5),images:[]})]},
  {services:items.slice(0,3),hasMoreServices:true},{services:[],hasMoreServices:true}])
  assert.throws(()=>parseNewsResponse(page({groups:[f.serviceGroup(extra)]})));
});
test('service cards cannot cross the displayed publisher identity or carry hidden fields',()=>{
 for(const extra of [{identity_id:f.I},{owner_user_id:f.U},{storage_path:'private/path'},{access_token:'private'},
  {content_type:'listing'}, {images:[{id:id(2),url:'/api/v2/my-services/private-image'}]}])
  assert.throws(()=>parseNewsResponse(page({groups:[f.serviceGroup({services:[f.service(extra)]})]})));
});
test('compact service wire allows 280 Unicode characters and one public image, not full descriptions or galleries',()=>{
 const description='😀'.repeat(280),valid=f.service({description});
 assert.equal(parseNewsResponse(page({groups:[f.serviceGroup({services:[valid]})]})).groups[0].services[0].description,description);
 for(const extra of [{description:description+'a'},
  {images:[...valid.images,{id:id(2),url:'/api/v2/service-media/77777777-7777-4777-8777-777777777777/1'}]}]){
  const item=f.service(extra);
  assert.ok(parsePublicService(item),'the complete public service schema remains valid');
  assert.throws(()=>parseNewsResponse(page({groups:[f.serviceGroup({services:[item]})]})));
  assert.throws(()=>parseNewsResponse(f.collection({kind:'services',items:[item]})));
 }
});
test('wrong arrays, duplicate service ids and normalized cards cannot cross the response boundary',()=>{
 for(const items of [null,{},[null],[f.service(),f.service()],[parsePublicService(f.service())],[listing('1')]])
  assert.throws(()=>parseNewsResponse(page({groups:[f.serviceGroup({services:items})]})));
});
test('service price modes and exact currency survive the News envelope',()=>{
 for(const [price_type,price_amount]of [['fixed','0'],['from','125.50'],['hourly','25'],['contact',null]]){
  const item=parseNewsResponse(page({groups:[f.serviceGroup({services:[f.service({price_type,price_amount,currency:'USD'})]})]})).groups[0].services[0];
  assert.equal(item.priceType,price_type);assert.equal(item.priceAmount,price_amount);assert.equal(item.currency,'USD');
 }
 for(const extra of [{price_type:'paid'},{price_amount:'-1'},{currency:'usd'}])
  assert.throws(()=>parseNewsResponse(page({groups:[f.serviceGroup({services:[f.service(extra)]})]})));
});
test('service collection permits at most 24 unique services owned by its publisher',()=>{
 const items=Array.from({length:24},(_,n)=>f.service({content_id:id(n+1),images:[]}));
 const output=f.collection({kind:'services',items,nextCursor:'Y3Vyc29y'});
 assert.equal(parseNewsResponse(output).items.length,24);
 for(const patch of [{items:items.slice(0,23)},{items:[...items,f.service({content_id:id(25),images:[]})]},
  {items:items.map((s,n)=>n===23?items[0]:s)},{items:items.map((s,n)=>n===23?{...s,identity_id:f.I}:s)}])
  assert.throws(()=>parseNewsResponse({...output,...patch}));
 assert.deepEqual(parseNewsResponse(f.collection({kind:'services',items:[],nextCursor:null})).items,[]);
});
test('collection kinds cannot substitute product cards for service cards or the reverse',()=>{
 for(const value of [f.collection({kind:'services',items:[listing('1')]}),f.collection({kind:'listings',items:[f.service()]}),
  f.collection({kind:'announcements',items:[f.service()]}),f.collection({kind:'unknown',items:[]})])
  assert.throws(()=>parseNewsResponse(value));
});
test('only publisher requests may select the services collection and all authority stays captured',()=>{
 const valid={...f.actor,mode:'publisher',snapshot:f.V,publisherIdentityId:f.A,kind:'services'};
 assert.equal(parseNewsRequest(valid).kind,'services');
 for(const value of [{...valid,kind:'unknown'},{...valid,limit:999},{...valid,following:[f.A]},
  {...f.command(),kind:'services'},{...valid,expectedIdentityId:'invalid'}])assert.throws(()=>parseNewsRequest(value));
});
test('old response contract is not silently interpreted as the service-enabled contract',()=>{
 for(const value of [page(),f.collection({kind:'services',items:[f.service()]}),f.refresh()])
  assert.throws(()=>parseNewsResponse({...value,contract:'profile-news-v1'}));
 const group=f.serviceGroup();delete group.services;delete group.hasMoreServices;
 assert.throws(()=>parseNewsResponse(page({groups:[group]})));
});

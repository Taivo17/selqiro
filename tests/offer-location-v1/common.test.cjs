'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {loader, language} = require('../helpers/jobs-public-loader.cjs');
const React = require('react'), {renderToStaticMarkup} = require('react-dom/server');
const load = loader(), model = load('src/entities/location/model/offerLocation.ts');
const {createOfferLocationProofs} = load('src/server/offer-location/proof.ts');
const {createOfferLocationService} = load('src/server/offer-location/service.ts');
const {prepareOfferLocationCommand} = load('src/server/offer-location/selection.ts');
const {createOfferLocationHandler} = load('src/server/offer-location/handler.ts');
const U='11111111-1111-4111-8111-111111111111',I='22222222-2222-4222-8222-222222222222',K='33333333-3333-4333-8333-333333333333';
const T='44444444-4444-4444-8444-444444444444', actor={userId:U,identityId:I};
const config={projectOrigin:'https://example.invalid',appOrigin:'https://app.invalid',publicKey:'synthetic-public',serviceKey:'synthetic-service'};
const place=extra=>({country_code:'EE',country_name:'Eesti',place_name:'Paide',region_name:'Järvamaa',latitude:58.885,longitude:25.558,
 precision:'locality',source:'geoapify',source_id:'synthetic-paide',source_kind:'city',...extra});
const choice=extra=>({location:place(),proof:'synthetic.offer.selection',expires_at:2000000000,...extra});
const signal=()=>new AbortController().signal;
const response=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json'}});

test('default is a once-only independent copy; manual clear and restored empty drafts win',()=>{
 const fresh=model.newOfferLocationDraft(), first=model.prefillOfferLocation(fresh,choice());
 assert.equal(first.selection.location.place_name,'Paide');
 assert.strictEqual(model.prefillOfferLocation(first,choice({location:place({place_name:'Tartu'})})),first);
 const manual=model.changeOfferLocationPlace(fresh,'Tartu');
 assert.strictEqual(model.prefillOfferLocation(manual,choice()),manual);
 const cleared=model.clearOfferLocation(fresh);
 assert.strictEqual(model.prefillOfferLocation(cleared,choice()),cleared);
 const restored=model.restoredOfferLocationDraft(null,{country:'',city:''});
 assert.strictEqual(model.prefillOfferLocation(restored,choice()),restored);
 assert.equal(model.prefillOfferLocation(model.newOfferLocationDraft(),choice()).selection.location.place_name,'Paide');
});
test('country and place edits invalidate previous selected point; zero and Unicode stay valid',()=>{
 const initial=model.prefillOfferLocation(model.newOfferLocationDraft(),choice());
 const fi=model.changeOfferLocationCountry(initial,'Soome','FI');
 assert.equal(fi.selection,null); assert.equal(fi.placeQuery,''); assert.throws(()=>model.offerLocationCommand(fi));
 const selected=model.selectOfferLocation(fi,choice({location:place({country_code:'FI',country_name:'Suomi',place_name:'Helsinki',latitude:0,longitude:0})}));
 assert.equal(model.selectedOfferLocation(selected).latitude,0);
 const changed=model.changeOfferLocationPlace(selected,'東京');
 assert.equal(changed.placeQuery,'東京'); assert.equal(model.selectedOfferLocation(changed),null);
});
test('keep/clear restore the saved independent point and reject extra exact-address data',()=>{
 const restored=model.restoredOfferLocationDraft(place());
 assert.deepEqual(model.offerLocationCommand(restored),{action:'keep'}); assert.equal(model.offerLocationDirty(restored),false);
 const clear=model.clearOfferLocation(restored); assert.equal(model.offerLocationDirty(clear),true);
 assert.deepEqual(model.offerLocationCommand(clear),{action:'clear'});
 assert.deepEqual(model.selectedOfferLocation(model.restoreOfferLocation(clear)),place());
 for(const value of [{action:'select',selection:choice({location:place({street:'secret'})})},{action:'clear',extra:true},
  {action:'select',selection:choice({location:place({source_kind:'building',precision:'exact'})})}])assert.throws(()=>model.parseOfferLocationCommand(value));
});
test('offer proofs bind actor, kind, app and project, reject tampering and expire for first writes',()=>{
 let now=1800000000000;
 const proofs=createOfferLocationProofs('key',config.projectOrigin,config.appOrigin,()=>now), selected=proofs.issue(place(),actor,'listing');
 assert.deepEqual(proofs.verify(selected.proof,actor,'listing'),place());
 for(const [a,k] of [[{...actor,identityId:K},'listing'],[actor,'job']])assert.throws(()=>proofs.verify(selected.proof,a,k));
 assert.throws(()=>createOfferLocationProofs('key',config.projectOrigin,'https://other.invalid',()=>now).verify(selected.proof,actor,'listing'));
 assert.throws(()=>proofs.verify(selected.proof.slice(0,-1)+'!',actor,'listing'));
 now+=1800000; assert.throws(()=>proofs.verify(selected.proof,actor,'listing'),e=>e.code==='selectionExpired');
});
test('default reads only the coarse location envelope and does not spend lookup budget',async()=>{
 const calls=[], service=createOfferLocationService(config,null,{now:()=>1800000000000,transport:{
  authenticate:async(...args)=>calls.push(['auth',args[1]]), rpc:async(name,args,token)=>{calls.push([name,args,token]); return {location:place()};}},
  provider:{configured:false,suggest:async()=>{throw Error('provider_must_not_run');}}});
 const result=await service.initial('synthetic-token',{user_id:U,identity_id:I,offer_kind:'service'},signal());
 assert.deepEqual(result.selection.location,place());
 assert.deepEqual(calls.map(x=>x[0]),['auth','get_my_offer_location_default_v1']);
 assert.equal(Object.keys(result).join(','),'selection');
});
test('offer lookup reuses shared budget and only signs provider coarse results',async()=>{
 const calls=[];
 const service=createOfferLocationService(config,'key',{transport:{authenticate:async()=>{},rpc:async(name)=>{
  calls.push(name);return name==='get_my_offer_location_default_v1'?{location:null}:{allowed:true,retry_after_seconds:0};}},
  provider:{configured:true,suggest:async(country,query,lang)=>{calls.push([country,query,lang]);return [place()];}}});
 const result=await service.suggest('token',{user_id:U,identity_id:I,offer_kind:'job',country_code:'EE',query:'Pa',language:'et'},signal());
 assert.equal(result.suggestions.length,1);
 assert.deepEqual(calls,['get_my_offer_location_default_v1','reserve_profile_location_lookup_v1',['EE','Pa','et']]);
});
test('an expired pending command replays its immutable binding before any proof or ticket write',async()=>{
 const calls=[], fetcher=async(url,init)=>{calls.push({url,args:JSON.parse(init.body)});return response({found:true,location:place()});};
 const result=await prepareOfferLocationCommand(config,'token',actor,'listing',K,
  {action:'select',selection:choice({expires_at:1})},signal(),{fetcher,now:()=>1800000000000});
 assert.deepEqual(result,{action:'replay'}); assert.equal(calls.length,1);
 await assert.rejects(prepareOfferLocationCommand(config,'token',actor,'listing',K,
  {action:'select',selection:choice({location:place({place_name:'Tartu'})})},signal(),{fetcher}),e=>e.code==='conflict');
});
test('fresh selection verifies signed point before using existing service-only one-use registration',async()=>{
 const now=1800000000000,proofs=createOfferLocationProofs(config.serviceKey,config.projectOrigin,config.appOrigin,()=>now);
 const selected=proofs.issue(place(),actor,'service'), calls=[];
 const fetcher=async(url,init)=>{calls.push({url,init,args:JSON.parse(init.body)});
  return response(url.endsWith('get_my_offer_location_binding_v1')?{found:false,location:null}:{selection_id:T});};
 assert.deepEqual(await prepareOfferLocationCommand(config,'user-token',actor,'service',K,{action:'select',selection:selected},signal(),{fetcher,now:()=>now}),
  {action:'select',selection_id:T});
 assert.equal(calls.length,2); assert.equal(calls[0].init.headers.authorization,'Bearer user-token');
 assert.equal(calls[1].init.headers.authorization,'Bearer synthetic-service');
 assert.deepEqual(calls[1].args.p_location,place());
 calls.length=0;
 await assert.rejects(prepareOfferLocationCommand(config,'user-token',actor,'service',K,{action:'select',selection:selected},signal(),
  {fetcher,now:()=>now+1800000}),e=>e.code==='selectionExpired');
 assert.equal(calls.length,1);
});
test('handler enforces same-origin, bounded request and exact permitted actions before work',async()=>{
 let calls=0;const handler=createOfferLocationHandler(config,null,{environmentGuard:async()=>{},service:{initial:async()=>{calls++;return {selection:null};},suggest:async()=>({suggestions:[]})}});
 const req=(value,extra={})=>new Request('https://app.invalid/api/v2/offer-location/initial',{method:'POST',headers:{origin:'https://app.invalid',host:'app.invalid',authorization:'Bearer token','content-type':'application/json',...extra},body:JSON.stringify(value)});
 assert.equal((await handler(req({}), 'initial')).status,200);
 assert.equal((await handler(req({}, {origin:'https://evil.invalid'}),'initial')).status,403);
 assert.equal((await handler(req({x:'a'.repeat(33000)}),'initial')).status,400);
 assert.equal((await handler(req({}),'arbitrary')).status,404); assert.equal(calls,1);
});
test('shared selector gives offer-specific help while profile help remains unchanged',()=>{
 const ui=loader({'src/shared/i18n/V2LanguageProvider.tsx':language('et'),
  'src/shared/location/offerLocationClient.ts':{suggestOfferLocation:async()=>[]}});
 const Component=ui('src/shared/location/OfferLocationFields.tsx').default;
 const html=renderToStaticMarkup(React.createElement(Component,{actor,kind:'job',draft:model.newOfferLocationDraft(),disabled:false,onChange:()=>{}}));
 assert.match(html,/selle pakkumise asukoht/); assert.doesNotMatch(html,/Salvesta selle profiili riik/);
});

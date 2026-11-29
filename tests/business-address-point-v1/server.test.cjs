'use strict';
// Actual TypeScript modules with bounded synthetic transports; no external requests.
const test=require('node:test'),assert=require('node:assert/strict');
const {load,U,I,J,P,R,NEXT,config,owner,signal,loc,point,patch,snapshot,suggest,save,raw,json,names,fixture}=require('./server-fixture.cjs');
const model=load('src/entities/location/model/businessAddress.ts');
const coarse=load('src/entities/location/model/location.ts');
const {createBusinessAddressProofs}=load('src/server/profile-location/addressProof.ts');
const {createLocationProofs}=load('src/server/profile-location/proof.ts');
const {createBusinessAddressProvider,normalizeBusinessAddressSuggestions}=load('src/server/profile-location/addressProvider.ts');
const {parseAddressProfileSnapshot}=load('src/server/profile-location/addressSnapshot.ts');
const {LocationError}=load('src/server/profile-location/errors.ts');
const context=(extra={})=>({expected_revision:R,location:loc(),address_text:point().address_text,...extra});
const signer=(changes={})=>createBusinessAddressProofs(changes.key??config.serviceKey,changes.project??config.projectOrigin,
  changes.origin??config.appOrigin,()=>changes.now??1800000000000);
const signed=(changes={})=>signer().issue(changes.point??point(),changes.actor??owner,changes.context??context());

test('exact business domain preserves original text, rejects extra fields and does not widen the coarse domain',()=>{
  assert.deepEqual(model.parseBusinessAddressPoint(point()),point());
  assert.equal(model.normalizeBusinessAddressText('  Pärnu mnt 35 Paide  '),'Pärnu mnt 35 Paide');
  assert.equal(model.parseBusinessAddressPoint(point({latitude:0,longitude:0})).latitude,0);
  for(const p of [{country_code:'ee'},{country_code:'ZZ'},{address_text:' secret '},{address_text:'x'.repeat(241)},
    {formatted_address:''},{formatted_address:'x'.repeat(401)},{latitude:null},{latitude:NaN},{longitude:181},
    {source_kind:'street'},{source:'other'},{street:'extra'},{source_id:'bad\nsource'}])assert.equal(model.parseBusinessAddressPoint(point(p)),null);
  assert.equal(coarse.parseSelectedLocation({...loc(),precision:'exact',source_kind:'building'}),null);
  assert.equal(model.sameBusinessAddressPoint(point(),point()),true);
  assert.equal(model.sameBusinessAddressPoint(point(),point({longitude:0})),false);
});
test('provider normalizes only addressed buildings or amenities in the selected country',()=>{
  assert.deepEqual(normalizeBusinessAddressSuggestions({results:[raw(),raw(),raw({result_type:'amenity',place_id:'other-house'})]},loc(),point().address_text),
    [point(),point({source_kind:'amenity',source_id:'other-house'})]);
  for(const change of [{result_type:'street'},{result_type:'city'},{country_code:'fi'},{street:undefined},{housenumber:undefined},
    {housenumber:''},{lat:undefined},{lon:Infinity},{formatted:undefined},{place_id:''}])
    assert.deepEqual(normalizeBusinessAddressSuggestions({results:[raw(change)]},loc(),point().address_text),[]);
  assert.throws(()=>normalizeBusinessAddressSuggestions({results:Array(6).fill(raw())},loc(),point().address_text),e=>e.code==='unavailable');
});
test('provider request uses country AND selected-place filters without IP bias or fallback and keeps typed text',async()=>{
  let captured;const provider=createBusinessAddressProvider('synthetic-geoapify-api-key',async(url,init)=>{captured={url:new URL(url),init};return json({results:[raw()]});});
  assert.deepEqual(await provider.suggest(loc(),point().address_text,'et',signal()),[point()]);
  assert.equal(captured.url.pathname,'/v1/geocode/search');
  assert.equal(captured.url.searchParams.get('text'),point().address_text);
  assert.equal(captured.url.searchParams.get('filter'),'countrycode:ee|place:synthetic-paide-place');
  assert.equal(captured.url.searchParams.get('bias'),'countrycode:none');
  assert.equal(captured.url.searchParams.get('type'),null);assert.equal(captured.url.searchParams.get('limit'),'5');
  assert.equal(captured.init.redirect,'error');assert.equal(captured.init.cache,'no-store');assert.equal(captured.init.credentials,'omit');
});
test('provider failures and attempted place-filter injection stay bounded and redacted',async()=>{
  let calls=0;const provider=createBusinessAddressProvider('synthetic-geoapify-api-key',async()=>{calls++;throw Error('secret-api-key');});
  await assert.rejects(provider.suggest(loc(),point().address_text,'et',signal()),e=>e.code==='unavailable'&&!e.message.includes('secret'));
  assert.equal(calls,1);
  await assert.rejects(provider.suggest(loc({source_id:'place|countrycode:fi'}),point().address_text,'et',signal()),e=>e.code==='unavailable');
  assert.equal(calls,1);assert.equal(createBusinessAddressProvider(null).configured,false);
});
test('address proof binds actor, revision, full locality, original text and deployment and expires',()=>{
  const candidate=signed();assert.deepEqual(signer().verify(candidate.proof,owner,context()),point());
  for(const changed of [{expected_revision:NEXT},{address_text:'Pärnu mnt 36 Paide'},{location:loc({place_name:'Tartu'})},
    {location:loc({source_id:'other-paide'})},{location:loc({latitude:0})}])
    assert.throws(()=>signer().verify(candidate.proof,owner,context(changed)),e=>e.code==='invalid');
  assert.throws(()=>signer().verify(candidate.proof,{...owner,identity_id:J},context()),e=>e.code==='invalid');
  assert.throws(()=>signer().verify(candidate.proof,{...owner,user_id:J},context()),e=>e.code==='invalid');
  for(const changed of [{key:'other-key'},{origin:'https://other.test'},{project:'https://other.supabase.co'}])
    assert.throws(()=>signer(changed).verify(candidate.proof,owner,context()),e=>e.code==='invalid');
  assert.throws(()=>signer({now:1800001800000}).verify(candidate.proof,owner,context()),e=>e.code==='selectionExpired');
});
test('proof domains are not interchangeable and any changed coordinate invalidates a signature',()=>{
  const candidate=signed(),[encoded,signature]=candidate.proof.split('.'),body=JSON.parse(Buffer.from(encoded,'base64url'));
  body.point.latitude=1;
  assert.throws(()=>signer().verify(Buffer.from(JSON.stringify(body)).toString('base64url')+'.'+signature,owner,context()),e=>e.code==='invalid');
  const locality=createLocationProofs(config.serviceKey,config.projectOrigin,config.appOrigin,()=>1800000000000);
  assert.throws(()=>signer().verify(locality.issue(loc(),owner).proof,owner,context()),e=>e.code==='invalid');
  assert.throws(()=>locality.verify(candidate.proof,owner),e=>e.code==='invalid');
});
test('strict owner snapshot rejects misplaced points and preserves hidden business points for the owner',()=>{
  assert.deepEqual(parseAddressProfileSnapshot(snapshot({location_visibility:'hidden'},loc(),point()),{userId:U,identityId:I}).address_point,point());
  for(const body of [{...snapshot(),extra:true},snapshot({},null,point()),snapshot({},loc(),point({address_text:'Other 1'})),
    snapshot({identity_type:'private',address_text:'',location_visibility:'city'},loc(),point()),
    snapshot({},loc(),point({country_code:'FI'})),{profile:snapshot().profile,location:loc()}])
    assert.throws(()=>parseAddressProfileSnapshot(body,{userId:U,identityId:I}),e=>e.code==='unknown');
});
test('lookup authenticates current business and revision before consuming the shared quota',async()=>{
  const f=fixture();const result=await f.service.suggest('captured-user-token',suggest(),signal());
  assert.deepEqual(names(f.calls),['auth','get_my_profile_editor_v3','reserve_profile_location_lookup_v1']);
  assert.equal(f.calls[1][2],'captured-user-token');assert.equal(f.calls[2][2],null);
  assert.deepEqual(f.providers[0].slice(0,3),[loc(),point().address_text,'et']);
  assert.deepEqual(signer().verify(result.suggestions[0].proof,owner,context()),point());
});
test('private, unavailable and stale accounts never reach geocoding or shared quota',async()=>{
  for(const [options,kind] of [[{before:snapshot({identity_type:'private',address_text:'',location_visibility:'city'})},'forbidden'],
    [{before:snapshot({revision:NEXT})},'conflict'],[{authError:new LocationError('authChanged')},'authChanged']]){
    const f=fixture(options);await assert.rejects(f.service.suggest('token',suggest(),signal()),e=>e.code===kind);
    assert.equal(f.providers.length,0);assert.ok(!names(f.calls).includes('reserve_profile_location_lookup_v1'));
  }
});
test('lookup needs a valid selected locality and refuses malformed input without any requests',async()=>{
  const f=fixture();
  for(const change of [{user_id:'bad'},{expected_revision:'bad'},{address_text:''},{address_text:'x'.repeat(241)},
    {address_text:'Street\n1'},{language:'auto'},{latitude:1}])
    await assert.rejects(f.service.suggest('token',suggest(change),signal()),e=>e.code==='invalid');
  assert.equal(f.calls.length,0);
  const empty=fixture({before:snapshot({},null)});await assert.rejects(empty.service.suggest('token',suggest(),signal()),e=>e.code==='invalid');
  assert.equal(empty.providers.length,0);
  for(const command of [{action:'clear'},{action:'select',proof:'forged'},{action:'keep',latitude:1}])
    await assert.rejects(f.service.suggest('token',suggest({location:command}),signal()),e=>e.code==='invalid');
  assert.ok(!names(f.calls).includes('reserve_profile_location_lookup_v1'));
});
test('lookup handles quota and unconfigured provider before requesting a third party',async()=>{
  for(const [options,kind] of [[{configured:false},'unavailable'],[{budget:{allowed:false,retry_after_seconds:30}},'rateLimited'],
    [{budget:{allowed:true,retry_after_seconds:-1}},'unknown']]){
    const f=fixture(options);await assert.rejects(f.service.suggest('token',suggest(),signal()),e=>e.code===kind);assert.equal(f.providers.length,0);
  }
});
test('one save prepares an actor/revision/locality-bound capability then calls only the user-token v3 mutation',async()=>{
  const f=fixture(),selection=signed();
  const saved=await f.service.save('captured-token',save({address_point:{action:'select',proof:selection.proof}}),signal());
  assert.deepEqual(names(f.calls),['auth','get_my_profile_editor_v3','prepare_profile_address_point_v1','save_my_profile_editor_v3']);
  assert.deepEqual(f.calls[2][1],{p_expected_user_id:U,p_expected_identity_id:I,p_expected_revision:R,p_location:loc(),p_point:point()});
  assert.equal(f.calls[2][2],null);assert.equal(f.calls[3][2],'captured-token');
  assert.deepEqual(f.calls[3][1].p_address_command,{action:'select',selection_id:P});
  assert.deepEqual(saved.address_point,point());assert.equal(saved.profile.revision,NEXT);
});
test('new locality and address may be selected and saved together without an intermediate profile save',async()=>{
  const target=loc({place_name:'Tartu',region_name:'Tartu maakond',source_id:'synthetic-tartu',latitude:58.38,longitude:26.72});
  const address=point({address_text:'Tartu tänav 1',formatted_address:'Tartu tänav 1, Tartu, Eesti'});
  const locality=createLocationProofs(config.serviceKey,config.projectOrigin,config.appOrigin,()=>1800000000000).issue(target,owner);
  const f=fixture({points:[address]});
  const result=await f.service.suggest('token',suggest({address_text:address.address_text,location:{action:'select',proof:locality.proof}}),signal());
  f.calls.length=0;
  const saved=await f.service.save('token',save({patch:patch({city:'Tartu',address_text:address.address_text}),
    location:{action:'select',proof:locality.proof},address_point:{action:'select',proof:result.suggestions[0].proof}}),signal());
  assert.deepEqual(names(f.calls),['auth','get_my_profile_editor_v3','prepare_profile_location_v1','prepare_profile_address_point_v1','save_my_profile_editor_v3']);
  assert.deepEqual(saved.location,target);assert.deepEqual(saved.address_point,address);
});
test('invalid or mismatched address selections are rejected before either capability is prepared',async()=>{
  const f=fixture(),selection=signed();
  for(const change of [{address_point:{action:'select',proof:'forged'}},
    {address_point:{action:'select',proof:selection.proof,latitude:1}},
    {patch:patch({address_text:'Other 1'}),address_point:{action:'select',proof:selection.proof}},
    {patch:patch({location_visibility:'city'}),address_point:{action:'select',proof:selection.proof}},
    {location:{action:'clear'},patch:patch({country:'',city:'',location_visibility:'hidden'}),address_point:{action:'select',proof:selection.proof}}])
    await assert.rejects(f.service.save('token',save(change),signal()),e=>e.code==='invalid');
  assert.ok(!names(f.calls).some(name=>name.startsWith('prepare_')||name.startsWith('save_')));
});
test('saved point can be retained while hiding it, but changing its text or locality requires clear or a fresh selection',async()=>{
  const f=fixture({before:snapshot({},loc(),point()),configured:false});
  const saved=await f.service.save('token',save({patch:patch({location_visibility:'hidden',bio:'Updated'})}),signal());
  assert.deepEqual(saved.address_point,point());assert.equal(f.providers.length,0);
  const g=fixture({before:snapshot({},loc(),point())});
  await assert.rejects(g.service.save('token',save({patch:patch({address_text:'Other 1'})}),signal()),e=>e.code==='invalid');
  const moved=createLocationProofs(config.serviceKey,config.projectOrigin,config.appOrigin,()=>1800000000000).issue(loc({source_id:'different-paide'}),owner);
  await assert.rejects(g.service.save('token',save({location:{action:'select',proof:moved.proof}}),signal()),e=>e.code==='invalid');
  assert.ok(!names(g.calls).some(name=>name.startsWith('prepare_')||name.startsWith('save_')));
});
test('clear removes the point in the same profile save without a geocoder or capability',async()=>{
  const f=fixture({before:snapshot({},loc(),point()),configured:false});
  const saved=await f.service.save('token',save({patch:patch({address_text:'Changed address'}),address_point:{action:'clear'}}),signal());
  assert.equal(saved.address_point,null);assert.deepEqual(names(f.calls),['auth','get_my_profile_editor_v3','save_my_profile_editor_v3']);
});
test('stale revision and forbidden private patch fail before preparing or mutating',async()=>{
  const stale=fixture({before:snapshot({revision:NEXT})});
  await assert.rejects(stale.service.save('token',save({address_point:{action:'select',proof:signed().proof}}),signal()),e=>e.code==='conflict');
  const privateAccount=fixture({before:snapshot({identity_type:'private',address_text:'',location_visibility:'city'})});
  await assert.rejects(privateAccount.service.save('token',save(),signal()),e=>e.code==='invalid');
  for(const f of [stale,privateAccount])assert.ok(!names(f.calls).some(name=>name.startsWith('prepare_')||name.startsWith('save_')));
});
test('an unknown save outcome is not retried and a mismatching point acknowledgement is never accepted',async()=>{
  const f=fixture({rpc:name=>{if(name==='get_my_profile_editor_v3')return snapshot();throw Error('lost reply');}});
  await assert.rejects(f.service.save('token',save(),signal()));
  assert.equal(names(f.calls).filter(name=>name==='save_my_profile_editor_v3').length,1);
  const g=fixture({before:snapshot({},loc(),point()),after:snapshot({revision:NEXT},loc(),point({longitude:0}))});
  await assert.rejects(g.service.save('token',save(),signal()),e=>e.code==='unknown');
  assert.equal(names(g.calls).filter(name=>name==='save_my_profile_editor_v3').length,1);
});
test('already-aborted requests perform no authentication, quota, provider or save work',async()=>{
  const c=new AbortController();c.abort();const f=fixture();
  await assert.rejects(f.service.suggest('token',suggest(),c.signal),e=>e.code==='unknown');
  await assert.rejects(f.service.save('token',save(),c.signal),e=>e.code==='unknown');
  assert.equal(f.calls.length,0);assert.equal(f.providers.length,0);
});

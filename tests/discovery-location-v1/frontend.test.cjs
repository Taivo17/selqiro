'use strict';
const {test} = require('node:test'), assert = require('node:assert/strict');
const {loader, job} = require('../helpers/jobs-public-loader.cjs');
const {service} = require('../account-service-read-v1/fixtures.cjs');
const load = loader(), locations = load('src/shared/discovery/discoveryLocation.ts'), filters = load('src/shared/discovery/discoveryFilters.ts');
const response = load('src/shared/discovery/locationSearchResponse.ts');
const CENTER = '11111111-1111-4111-8111-111111111111', OTHER = '22222222-2222-4222-8222-222222222222';
const place = (extra = {}) => ({country_code: 'EE', country_name: 'Eesti', place_name: 'Türi', region_name: 'Järva maakond', latitude: 58.808,
  longitude: 25.431, precision: 'locality', source: 'geoapify', source_id: 'synthetic-turi', source_kind: 'city', ...extra});
const listing = (id = '1') => ({content_type: 'listing', content_id: id, offer_type: null, terms: null, title: 'Pakkumine ' + id,
  description_preview: 'Kirjeldus', price: {version: 1, kind: 'fixed', amount: '100', currency: 'EUR', legacy_text: null, legacy_amount: null},
  category: 'vehicles', subcategory: 'cars', detail_category: 'passenger_cars', condition: 'used', country: 'Eesti', city: 'Türi',
  image_url: null, seller_name: 'Pak.kuja', seller_slug: 'pakkuja', seller_avatar_url: null, seller_type: 'private', created_at: '2026-12-01T10:00:00Z'});
const context = extra => ({scope: 'marketplace', location: {countryCode: 'EE', centerId: CENTER}, view: 'local', limit: 30, ...extra});
const page = extra => ({schema_version: 1, scope: 'marketplace', country_code: 'EE', center_id: CENTER, sort: 'nearest', view: 'local',
  items: [{card: listing(), distance_m: 0, location_precision: 'locality'}], result_limit: 30, has_more: false, next_cursor: null, read_at: '2026-12-09T12:00:00+00:00', ...extra});
const parse = value => response.parseLocationSearchPage(value, context(), load('src/entities/listing/model/publicRead/publicMarketplace.ts').parsePublicMarketplaceCard, card => card.contentType + ':' + card.id);

test('country and opaque center survive all three tabs with Unicode query and no domain filter leakage', () => {
  const params = new URLSearchParams({country: 'EE', center: CENTER, q: 'Türi õmblus', category: 'vehicles', condition: 'used'});
  for (const tab of ['products', 'services', 'jobs']) {
    const url = new URL(locations.discoveryTabUrl(tab, params), 'https://test.invalid');
    assert.equal(url.pathname, '/v2/' + tab); assert.equal(url.searchParams.get('center'), CENTER); assert.equal(url.searchParams.get('country'), 'EE');
    assert.equal(url.searchParams.get('q'), 'Türi õmblus'); assert.equal(url.searchParams.has('category'), false);
    assert.equal(locations.readDiscoveryLocation(url.searchParams).error, null);
  }
  assert.deepEqual(locations.readDiscoveryLocation(new URLSearchParams()).value, {countryCode: 'EE', centerId: null});
});
test('invalid, duplicate, raw-coordinate or legacy location context cannot become a trusted center by switching tabs', () => {
  const values = ['country=XX', 'country=EE&country=LV', 'center=' + CENTER, 'country=EE&center=anything', 'country=EE&lat=58', 'country=EE&radius=20', 'country=EE&location=T%C3%BCri', 'country=EE&city=T%C3%BCri'];
  for (const value of values) {
    const params = new URLSearchParams(value); assert.ok(locations.readDiscoveryLocation(params).error, value);
    const switched = new URL(locations.discoveryTabUrl('services', params), 'https://test.invalid');
    assert.ok(locations.readDiscoveryLocation(switched.searchParams).error, value);
    assert.ok(locations.readDiscoveryLocation(locations.clearDiscoveryFilters(params)).error, value);
  }
});
test('global navigation retains common search only between exact discovery routes and preserves invalid context', () => {
  const params = new URLSearchParams({country:'EE',center:CENTER,q:'Türi õmblus',category:'vehicles',cursor:'old'});
  for (const from of ['products','services','jobs']) for (const to of ['products','services','jobs']) {
    const url = new URL(locations.discoveryNavigationUrl('/v2/'+from,'/v2/'+to,params),'https://test.invalid');
    assert.deepEqual([...url.searchParams.entries()],[['country','EE'],['center',CENTER],['q','Türi õmblus']]);
    assert.equal(url.pathname,'/v2/'+to);
  }
  for (const from of [null,'/v2','/v2/job/one','/v2/services/new','/v2/profile/one','/v2/my-area'])
    assert.equal(locations.discoveryNavigationUrl(from,'/v2/products',params),'/v2/products');
  for (const to of ['/v2','/v2/messages','/v2/sell','/v2/products?category=vehicles','https://other.invalid'])
    assert.equal(locations.discoveryNavigationUrl('/v2/jobs',to,params),to);
  const invalid = new URL(locations.discoveryNavigationUrl('/v2/products','/v2/jobs',new URLSearchParams('center='+CENTER)),'https://test.invalid');
  assert.equal(locations.readDiscoveryLocation(invalid.searchParams).error,'invalid');
});
test('deliberate country or place selection removes prior coordinates, legacy city and paging while keeping query/category', () => {
  const old = new URLSearchParams('country=EE&center=' + CENTER + '&q=Test&category=vehicles&city=Valga&lat=58&radius=20&cursor=old&offset=60');
  const next = locations.writeDiscoveryLocation(old, {countryCode: 'FI', centerId: OTHER});
  assert.deepEqual([...next.entries()], [['q','Test'],['category','vehicles'],['country','FI'],['center',OTHER]]);
  assert.deepEqual(locations.readDiscoveryLocation(next).value, {countryCode: 'FI', centerId: OTHER});
});
test('resolved center must match both selected country and shared center ID, with no unexpected payload', () => {
  assert.equal(locations.parseDiscoveryCenter({center: {id: CENTER, location: place()}}, 'EE', CENTER).location.place_name, 'Türi');
  for (const value of [{center: {id: OTHER, location: place()}}, {center: {id: CENTER, location: place({country_code:'LV'})}},
    {center: {id: CENTER, location: place()}, extra: true}, {center: {id:CENTER, location: place({street:'Private street'})}}])
    assert.throws(() => locations.parseDiscoveryCenter(value, 'EE', CENTER));
});
test('domain URL filters reject duplicates, unsupported values, old offset and contradictory remote view', () => {
  for (const query of ['q=a&q=b', 'category=not-real', 'offset=30', 'sort=nearest', 'condition=not-real'])
    assert.equal(filters.readMarketplaceDiscoveryFilters(new URLSearchParams(query)).error, true, query);
  for (const query of ['q=a&q=b','subcategory=missing-root','cursor=old']) assert.equal(filters.readServiceDiscoveryFilters(new URLSearchParams(query)).error, true, query);
  for (const query of ['view=wrong','view=local&workplace=remote','view=remote&workplace=hybrid','employment=task&hours=full_time','category=wrong','q=a&q=b'])
    assert.equal(filters.readJobDiscoveryFilters(new URLSearchParams(query)).error, true, query);
  assert.equal(filters.readJobDiscoveryFilters(new URLSearchParams('workplace=remote')).view, 'remote');
});
test('nearest response preserves zero distance without coercion and existing public card parsing', () => {
  const parsed = parse(page()); assert.equal(parsed.items[0].distanceM, 0); assert.equal(parsed.items[0].card.id, '1');
  assert.equal(parsed.items[0].precision, 'locality'); assert.equal(parsed.sort, 'nearest');
});
test('nearest response fails closed on context, private fields, order, duplicate cards, bad cursor and scalar drift', () => {
  const changes = [{schema_version:2},{scope:'services'},{country_code:'LV'},{center_id:OTHER},{sort:'newest'},{view:'remote'},{result_limit:20},
    {read_at:'not a date'},{private_rows:[]},{has_more:true},{next_cursor:{}},
    {items:[{card:listing(),distance_m:null,location_precision:'locality'}]},
    {items:[{card:listing(),distance_m:'12',location_precision:'locality'}]},
    {items:[{card:listing(),distance_m:NaN,location_precision:'locality'}]},
    {items:[{card:listing(),distance_m:-1,location_precision:'locality'}]},
    {items:[{card:listing(),distance_m:12,location_precision:null}]},
    {items:[{card:listing(),distance_m:12,location_precision:'exact'}]},
    {items:[{card:{...listing(),owner_email:'private'},distance_m:12,location_precision:'locality'}]},
    {items:[{card:listing(),distance_m:12,location_precision:'locality'},{card:listing('2'),distance_m:11,location_precision:'locality'}]},
    {items:[{card:listing(),distance_m:12,location_precision:'locality'},{card:listing(),distance_m:13,location_precision:'locality'}]}];
  for (const change of changes) assert.throws(() => parse(page(change)), JSON.stringify(change));
});
test('country-only response includes unknown precision without inventing distance and keeps verified precision when known', () => {
  const countryContext = context({location:{countryCode:'EE',centerId:null}}), parseCard = value => value;
  for (const precision of [null,'locality','region']) {
    const wire = page({center_id:null, sort:'newest',items:[{card:{id:'one'},distance_m:null,location_precision:precision}]});
    const parsed = response.parseLocationSearchPage(wire,countryContext,parseCard,card=>card.id);
    assert.equal(parsed.items[0].distanceM,null); assert.equal(parsed.items[0].precision,precision);
    assert.throws(()=>response.parseLocationSearchPage({...wire,items:[{...wire.items[0],distance_m:0}]},countryContext,parseCard,card=>card.id));
  }
});
test('cursor accepts only bounded opaque JSON objects and page cardinality remains bounded', () => {
  const cursor = {version:1,context:'opaque-hash',chord:0.01,sort_at:'2026-12-01T12:00:00Z',kind:'listing',id:'30'};
  assert.deepEqual(response.parseDiscoveryCursor(cursor),cursor);
  for (const value of [[], 'cursor', {x:Infinity},{x:'a'.repeat(16385)},{x:[]},Object.create({x:1}),JSON.parse('{"__proto__":{}}')]) assert.throws(()=>response.parseDiscoveryCursor(value));
  const getter={};Object.defineProperty(getter,'x',{enumerable:true,get(){throw Error('must not run');}});assert.throws(()=>response.parseDiscoveryCursor(getter));
  const wire=page({items:Array.from({length:30},(_,i)=>({card:listing(String(i+1)),distance_m:i,location_precision:'locality'})),has_more:true,next_cursor:cursor});
  assert.equal(parse(wire).items.length,30);assert.throws(()=>parse({...wire,items:[...wire.items,wire.items[0]]}));
});
test('overlapping pages append each public offer once and retain ordinary card eligibility order', () => {
  const first=parse(page()),next=parse(page({items:[{card:listing(),distance_m:0,location_precision:'locality'},{card:listing('2'),distance_m:10,location_precision:'region'}]}));
  const merged=response.mergeLocationSearchPages(first,next,card=>card.contentType+':'+card.id); assert.deepEqual(merged.items.map(item=>item.card.id),['1','2']);
});
function transport(reply) {
  const calls=[];const current=loader({'src/shared/supabase/browserClient.ts':{supabaseBrowserClient:{rpc(name,args){return {abortSignal:async signal=>{calls.push({name,args,signal});return {data:reply(name,args),error:null};}};}}}});
  return {calls,api:current('src/shared/discovery/locationSearchClient.ts'),current};
}
function envelope(name,args,cards) {return page({scope:name.includes('marketplace')?'marketplace':name.includes('services')?'services':'jobs',country_code:args.p_country_code,
  center_id:args.p_center_id,sort:args.p_center_id?'nearest':'newest',view:args.p_filters.view??'local',items:cards.map(card=>({card,distance_m:args.p_center_id?100:null,location_precision:'locality'}))});}
test('marketplace and service adapters bind country, opaque center, keyword/category and cursor at every read', async()=>{
  const fixture=transport((name,args)=>envelope(name,args,name.includes('marketplace')?[listing()]:[service({images:[]})]));
  const source=fixture.current('src/entities/listing/model/publicSearch.ts').EMPTY_PUBLIC_SEARCH, signal=new AbortController().signal;
  const location={countryCode:'EE',centerId:CENTER},cursor={context:'second-page',id:'30'};
  await fixture.api.searchMarketplaceByLocation({...source,query:' Audi ',category:'vehicles',subcategory:'cars',detailCategory:'passenger_cars'},location,cursor,signal);
  await fixture.api.searchServicesByLocation({query:' repair ',category:'vehicle_machinery',subcategory:''},location,cursor,signal);
  assert.equal(fixture.calls.length,2);for(const call of fixture.calls){assert.equal(call.args.p_country_code,'EE');assert.equal(call.args.p_center_id,CENTER);assert.deepEqual(call.args.p_cursor,cursor);assert.equal(call.args.p_result_limit,30);assert.equal(call.args.p_identity_id,undefined);}
  assert.deepEqual(fixture.calls[0].args.p_filters,{query:'Audi',category:'vehicles',subcategory:'cars',detail_category:'passenger_cars',condition:null,transaction_kind:null});
  assert.deepEqual(fixture.calls[1].args.p_filters,{query:'repair',category:'vehicle_machinery',subcategory:null});
});
test('remote adapter sends no center or distance while country scope remains mandatory', async()=>{
  const fixture=transport((name,args)=>envelope(name,args,[job({content:{...job().content,workplaceType:'remote'}})]));
  const search=fixture.current('src/entities/job/model/types.ts').EMPTY_JOB_SEARCH;
  const result=await fixture.api.searchJobsByLocation({...search,query:' Remote '},{countryCode:'EE',centerId:CENTER},'remote',null,new AbortController().signal);
  assert.equal(fixture.calls[0].args.p_center_id,null);assert.equal(fixture.calls[0].args.p_country_code,'EE');
  assert.equal(fixture.calls[0].args.p_filters.view,'remote');assert.equal(fixture.calls[0].args.p_filters.workplace_type,'remote');assert.equal(result.items[0].distanceM,null);
});
test('job response rejects wrong remote/local view and expiry at read boundary', async()=>{
  const fixture=transport((name,args)=>envelope(name,args,[job()]));const search=fixture.current('src/entities/job/model/types.ts').EMPTY_JOB_SEARCH;
  await assert.rejects(fixture.api.searchJobsByLocation(search,{countryCode:'EE',centerId:CENTER},'remote',null,new AbortController().signal));
  const expired=transport((name,args)=>envelope(name,args,[job({active_until:'2026-12-09T12:00:00.000000Z'})]));
  await assert.rejects(expired.api.searchJobsByLocation(search,{countryCode:'EE',centerId:CENTER},'local',null,new AbortController().signal));
});
test('public center transport has bounded anonymous requests and selection must return the clicked canonical place', async t=>{
  const calls=[];t.mock.method(global,'fetch',async(path,options)=>{calls.push({path,options});const body=options.body?JSON.parse(options.body):null;
    return new Response(JSON.stringify(body?.action==='suggest'?{suggestions:[{location:place(),proof:'signed.synthetic',expires_at:4102444800}]}:{center:{id:CENTER,location:place()}}),{status:200});});
  const api=load('src/shared/discovery/discoveryLocationClient.ts'),signal=new AbortController().signal;
  const [suggestion]=await api.suggestDiscoveryLocations({countryCode:'EE',query:'Türi',language:'et',signal});
  await api.selectDiscoveryCenter('EE',suggestion,signal);await api.resolveDiscoveryCenter('EE',CENTER,signal);
  assert.deepEqual(calls.map(call=>call.options.method),['POST','POST','GET']);
  assert.deepEqual(JSON.parse(calls[1].options.body),{action:'select',country_code:'EE',proof:'signed.synthetic'});
  for(const call of calls){assert.equal(call.options.redirect,'error');assert.equal(call.options.cache,'no-store');assert.equal(call.options.credentials,'same-origin');assert.equal(call.options.headers.Authorization,undefined);}
  t.mock.method(global,'fetch',async()=>new Response(JSON.stringify({center:{id:CENTER,location:place({place_name:'Valga',source_id:'other'})}})));
  await assert.rejects(api.selectDiscoveryCenter('EE',suggestion,signal));
});
test('center errors and oversized replies are surfaced without an automatic retry', async t=>{
  const api=load('src/shared/discovery/discoveryLocationClient.ts');let calls=0;
  for(const status of [400,404,429,503]){t.mock.method(global,'fetch',async()=>{calls++;return new Response('{"error":"test"}',{status});});
    const before=calls;await assert.rejects(api.resolveDiscoveryCenter('EE',CENTER,new AbortController().signal));assert.equal(calls,before+1);}
  t.mock.method(global,'fetch',async()=>new Response('x'.repeat(262145)));await assert.rejects(api.resolveDiscoveryCenter('EE',CENTER,new AbortController().signal));
});
test('clicked-page metadata is bound to the exact URL, audience/filter signature, card and age',()=>{
  const nav=load('src/shared/discovery/locationSearchReturn.ts'),now=Date.now(),key=JSON.stringify(['services','public',{countryCode:'EE',centerId:CENTER},{query:'repair'}]);
  const entry={version:1,token:'one',tab:'services',url:'/v2/services?country=EE&center='+CENTER,key,cardId:CENTER,cursor:{context:'page-two',id:CENTER},top:120,createdAt:now,witness:null};
  assert.ok(nav.normalizeLocationReturn(entry,'services',key,entry.url,now));
  for(const [tab,k,url]of[['products',key,entry.url],['services',key+'x',entry.url],['services',key,entry.url+'&q=other']])assert.equal(nav.normalizeLocationReturn(entry,tab,k,url,now),null);
  assert.equal(nav.normalizeLocationReturn({...entry,createdAt:now-7200001},'services',key,entry.url,now),null);
  assert.equal(nav.normalizeLocationReturn({...entry,rows:[]},'services',key,entry.url,now),null);
});

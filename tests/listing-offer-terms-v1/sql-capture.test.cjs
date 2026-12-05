/* SQL-produced receipts, read by the actual current TypeScript contracts. No live service calls. */
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{
  fileName:filename,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true},
}).outputText,filename);
const source=process.env.SELQIRO_TERMS_SQL_CAPTURE || path.join(__dirname,'../fixtures/listing-offer-terms-v1/sql-response-captures.json');
const capture=JSON.parse(fs.readFileSync(source,'utf8'));
const data=Object.fromEntries(capture.cases.map(item=>[item.kind,item.value]));
assert.equal(capture.cases.length,Object.keys(data).length);
const E='../../src/entities/listing/model/';
const edit=require(E+'listingEditSnapshot.ts'),command=require(E+'listingEditCommand.ts'),journey=require(E+'publicationJourney.ts');
const search=require(E+'publicRead/publicMarketplace.ts'),detail=require(E+'publicRead/publicDetailV1.ts');
const profile=require(E+'publicRead/publicProfileMarketplaceV2.ts');
const owner=require('../../src/entities/marketplace-item/model/ownerRead/ownerMarketplaceV3.ts');
const key=value=>({userId:value.actor_id,identityId:value.snapshot.identity_id,listingId:value.snapshot.listing_id});
for(const name of ['owner_unknown','owner_free','owner_wanted']) test('native SQL current owner receipt '+name,()=>{
  const parsed=edit.parseListingEditRead(data[name],key(data[name]));assert.deepEqual(parsed.terms,data[name].snapshot.terms);
});
test('native SQL coupled free-to-rent edit acknowledgement',()=>{
  const before=data.owner_free,after=data.save_rent,price=after.snapshot.price;
  const input={key:key(before),baseline:edit.parseListingEditRead(before,key(before)),basics:after.snapshot.basics,
    termsChange:after.snapshot.terms,priceChange:{kind:price.kind,amount:price.amount,currency:price.currency}};
  const sent=command.listingEditRpcArguments(input),parsed=command.parseListingEditSaved(after,input);
  assert.equal(sent.p_expected_terms_revision,before.snapshot.terms_revision);
  assert.equal(parsed.termsChanged,true);assert.equal(parsed.priceChanged,true);assert.equal(parsed.basicsChanged,false);
});
for(const name of ['prepare_free','prepare_wanted']) test('native SQL prepared current terms '+name,()=>{
  const value=data[name],actor={userId:value.actor_user_id,identityId:value.identity_id};
  const parsed=journey.publicationSnapshot(value,actor,value.request_key);assert.deepEqual(parsed.terms,value.terms);
});
for(const name of ['journey_free_published','cancelled']) test('native SQL immutable journey '+name,()=>{
  const value=data[name],bound=value.snapshot||value.receipt,actor={userId:bound.actor_user_id,identityId:bound.identity_id};
  const parsed=journey.publicationJourney(value,actor,bound.request_key);assert.equal(parsed.intentClosed,value.intent_closed);
});
test('native SQL filter page current strict read',()=>{
  const parsed=search.parsePublicMarketplace(data.search_rent,0,1);
  assert.equal(parsed.items.length,data.search_rent.items.length);assert.equal(parsed.items[0].terms.transaction_kind,'rent');
});
test('native SQL detail current strict read',()=>{
  const parsed=detail.parsePublicDetailV1(data.detail_rent,data.detail_rent.requested_id);
  assert.equal(parsed.item.terms.transaction_kind,'rent');
});
test('native SQL public profile current strict read',()=>{
  const value=data.profile,parsed=profile.parsePublicProfileMarketplaceV2(value,{sellerSlug:value.seller_slug,
    storeCategoryId:value.store_category_id,offset:value.result_offset,limit:value.result_limit});
  assert.equal(parsed.items.length,value.items.length);
});
test('native SQL My Area current strict read',()=>{
  const value=data.my_area,actor={actorId:value.actor_id,identityId:value.identity_id};
  const request=owner.ownerReadRequest({...actor,limit:value.result_limit,offset:value.result_offset});
  const parsed=owner.parseOwnerReadPage(value,actor,request);assert.equal(parsed.items.length,value.items.length);
});

test('native SQL current 24-result rent request',()=>{
 const parsed=search.parsePublicMarketplace(data.search_rent_client,0);
 assert.equal(parsed.items.length,data.search_rent_client.items.length);assert.ok(parsed.items.every(item=>item.terms.transaction_kind==='rent'));
});
test('native SQL all five horses retain separate terms semantics',()=>{
 const parsed=search.parsePublicMarketplace(data.search_horses,0,60);
 const horses=parsed.items.filter(item=>item.contentType==='horse_offer');assert.equal(horses.length,5);assert.ok(horses.every(item=>item.terms===null));
 assert.deepEqual(horses.map(item=>item.offerType).sort(),['co_rider','free_transfer','lease','sale','wanted']);
});
test('native SQL My Area retains all five horse variants',()=>{
 const value=data.my_area_horses,actor={actorId:value.actor_id,identityId:value.identity_id};
 const request=owner.ownerReadRequest({...actor,limit:value.result_limit,offset:value.result_offset});
 const parsed=owner.parseOwnerReadPage(value,actor,request);const horses=parsed.items.filter(item=>item.content_type==='horse_offer');assert.equal(horses.length,5);assert.ok(horses.every(item=>item.terms===null));
 assert.deepEqual(horses.map(item=>item.content_variant).sort(),['co_rider','free_transfer','lease','sale','wanted']);
});

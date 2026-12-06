// Actual entity modules and retained wire fixtures; no database, browser or network calls.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{
  fileName:filename,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS,esModuleInterop:true},
}).outputText,filename);
const condition=require('../../src/entities/listing/model/listingCondition.ts');
const edit=require('../../src/entities/listing/model/listingEditCommand.ts');
const snapshots=require('../../src/entities/listing/model/listingEditSnapshot.ts');
const search=require('../../src/entities/listing/model/publicSearch.ts');
const capture=JSON.parse(fs.readFileSync(require.resolve('../fixtures/listing-offer-terms-v1/sql-response-captures.json'),'utf8'));
const copy=value=>structuredClone(value);
function owner(){
  const row=copy(capture.cases.find(v=>v.kind==='owner_wanted').value);
  const key={listingId:row.snapshot.listing_id,identityId:row.snapshot.identity_id,userId:row.actor_id};
  return {row,key};
}
test('category ancestry controls new choices while historical generic payloads retain exact meaning',()=>{
  for(const leaf of ['apartments','houses','commercial_property','garages','vacation_property']){
    const path=['real_estate',leaf];
    for(const value of condition.PROPERTY_CONDITIONS){assert.equal(condition.isSelectableListingCondition(value,path),true);assert.equal(condition.isListingCreationCondition(value,path),true);}
    for(const value of condition.ITEM_CONDITIONS){assert.equal(condition.isSelectableListingCondition(value,path),false);assert.equal(condition.isListingCreationCondition(value,path),true);}
  }
  for(const path of [['electronics','computers'],['electronics','apartments'],['real_estate','apartments','bad'],['real_estate','land']])
    assert.equal(condition.isListingConditionCompatible('property_renovated',path),false);
  assert.equal(condition.isListingCreationCondition(null,['real_estate','land']),true);
  assert.equal(condition.isListingCreationCondition(null,['real_estate','houses']),false);
  assert.equal(condition.isListingCreationCondition(null,['vehicles','cars','passenger_cars']),false);
  assert.equal(condition.isListingCreationCondition('used',['real_estate','land']),true);
  assert.equal(condition.isListingCondition('property_unknown'),false);
});
test('owner command keeps raw legacy basics, rejects wrong property category, and carries exact new code',()=>{
  const {row,key}=owner();row.snapshot.category_path=['real_estate','apartments'];row.snapshot.basics.condition='used';
  const baseline=snapshots.parseListingEditRead(row,key);
  const original=copy(baseline.basics);
  const unchanged=edit.listingEditRpcArguments({key,baseline,basics:original});assert.deepEqual(unchanged.p_basics,original);
  const args=edit.listingEditRpcArguments({key,baseline,basics:{...original,condition:'property_renovated'}});
  assert.equal(args.p_basics.condition,'property_renovated');assert.deepEqual(args.p_expected_basics,original);
  const item={...baseline,category_path:['electronics','computers']};
  assert.throws(()=>edit.listingEditRpcArguments({key,baseline:item,basics:{...original,condition:'property_renovated'}}),/invalid/);
  assert.deepEqual(baseline.basics,original);
  assert.throws(()=>edit.normalizeListingEditableBasics({...original,condition:'Renoveeritud'}),/invalid/);
});
test('search URL keeps canonical and historical tokens; explicit category change clears only incompatible condition',()=>{
  for(const value of condition.LISTING_CONDITIONS){
    const initial={...search.EMPTY_PUBLIC_SEARCH,condition:value};
    const parsed=search.parsePublicSearch(new URLSearchParams(search.publicSearchUrl(initial).split('?')[1]));
    assert.equal(parsed.error,null);assert.equal(parsed.input.condition,value);
  }
  const historic={...search.EMPTY_PUBLIC_SEARCH,category:'real_estate',subcategory:'apartments',condition:'used'};
  assert.equal(search.changePublicSearch(historic,{query:'Paide'}).condition,'used');
  assert.equal(search.changePublicSearch(historic,{subcategory:'houses'}).condition,'');
  const property={...historic,condition:'property_good'};
  assert.equal(search.changePublicSearch(property,{category:'',subcategory:''}).condition,'property_good');
  assert.equal(search.changePublicSearch(property,{subcategory:'land'}).condition,'');
  assert.equal(search.changePublicSearch(property,{category:'electronics',subcategory:'computers'}).condition,'');
  assert.equal(search.searchConditionLabel('property_renovated','et'),'Renoveeritud');
  assert.equal(search.searchConditionLabel('old-unknown','et'),'old-unknown');
});

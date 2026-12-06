// Actual browser journey boundary with a controlled session and HTTP response.
// No live Auth, network, Storage or database calls are made.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const USER='71000000-0000-0000-0000-000000000001',IDENTITY='72000000-0000-0000-0000-000000000002';
const root=path.resolve(__dirname,'..'),modelCache=new Map();
const pureFiles=new Set([
  'src/entities/listing/model/publicationCapacity.ts','src/entities/listing/model/photoPerformance.ts',
  'src/entities/listing/model/publicationRecovery.ts',
  'src/entities/listing/model/uploadCleanupReport.ts',
  'src/entities/listing/model/listingOfferLocationCommand.ts','src/entities/listing/model/privatePublicationUpload.ts',
  'src/entities/listing/model/listingPriceInput.ts','src/entities/location/model/offerLocation.ts',
  'src/entities/location/model/location.ts','src/entities/location/model/countries.ts',
  'src/entities/location/model/countries.generated.ts','src/server/listing-publication/attempts/prepareInput.ts',
  'src/features/listing-create/model/imageSelection.ts','src/shared/currency/listingCurrencies.generated.ts',
]);
const build=filename=>ts.transpileModule(fs.readFileSync(filename,'utf8'),{fileName:filename,
  compilerOptions:{target:ts.ScriptTarget.ES2017,module:ts.ModuleKind.CommonJS}}).outputText;
function loadPure(file){
  const rel=path.relative(root,file).split(path.sep).join('/');
  if(rel==='src/shared/config/v2Integration.ts')return {localPublicationOrigin:()=>false};
  assert.ok(pureFiles.has(rel),'Only retained pure source dependencies: '+rel);
  if(modelCache.has(file))return modelCache.get(file).exports;
  const module={exports:{}};modelCache.set(file,module);
  vm.runInNewContext(build(file),{module,exports:module.exports,Object,Array,Error,Reflect,JSON,Number,TextEncoder,Set,Map,Date,
    require:spec=>{assert.ok(spec.startsWith('.'),'No runtime service allowed: '+spec);
      return loadPure(path.resolve(path.dirname(file),spec+'.ts'));}}, {timeout:1000});
  return module.exports;
}
const loadModel=name=>loadPure(path.resolve(root,'src/entities/listing/model/'+name+'.ts'));
const capacity=loadModel('publicationCapacity'),timing=loadModel('photoPerformance');
const locationCommand=loadModel('listingOfferLocationCommand');
function client(response){
  const calls=[],api={exports:{}};
  const dependencies={
    '../../../shared/supabase/browserClient':{supabaseBrowserClient:{auth:{getSession:async()=>
      ({data:{session:{user:{id:USER},access_token:'synthetic-session'}},error:null})}}},
    '../../../shared/config/v2Integration':{v2IntegrationEnabled:()=>true},
    '../model/publicationCapacity':capacity,
    '../model/publicationRecovery':loadModel('publicationRecovery'),
    '../model/photoPerformance':timing,
    '../model/listingOfferLocationCommand':locationCommand,
    './privateUploadHttp':{privateUploadHttp:async(fetcher,url,init,options)=>{
      calls.push({url,init,options});return response;
    }},
  };
  vm.runInNewContext(build(path.resolve(__dirname,'../src/entities/listing/api/publicationJourneyClient.ts')),
    {module:api,exports:api.exports,require:name=>{assert.ok(Object.hasOwn(dependencies,name),name);return dependencies[name];},
      window:{location:{origin:'https://selqiro.example'}},fetch:()=>{throw Error('Live fetch forbidden');},Error,setTimeout,clearTimeout},
    {timeout:1000});
  return {calls,request:()=>api.exports.publicationJourneyRequest({userId:USER,identityId:IDENTITY},
    'owner-images-add-prepare',{synthetic:true},new AbortController().signal)};
}
for(const message of ['publication_open_attempt_limit','publication_daily_attempt_limit','publication_retained_bytes_limit'])
  test('journey preserves the exact known capacity class '+message,async()=>{
    const h=client({status:409,json:{error:'owner_contract',code:'54000',message}});
    await assert.rejects(h.request(),error=>error.code==='54000'&&error.message===message);
    assert.equal(h.calls.length,1);assert.equal(h.calls[0].init.headers.authorization,'Bearer synthetic-session');
  });
for(const message of ['publication_message_cleanup_limit','publication_open_attempt_limit\n','private_internal_failure'])
  test('journey keeps unrecognized capacity response unknown: '+JSON.stringify(message),async()=>{
    const h=client({status:409,json:{error:'owner_contract',code:'54000',message}});
    await assert.rejects(h.request(),error=>error instanceof Error&&error.message==='outcome_unknown');
    assert.equal(h.calls.length,1);
  });

for(const [message,reason] of [
  ['publication_open_attempt_limit','open_attempts'],
  ['publication_daily_attempt_limit','daily_attempts'],
  ['publication_retained_bytes_limit','retained_capacity'],
])test('capacity reason preserves the known SQL class '+message,()=>{
  const error={code:'54000',message};
  assert.equal(capacity.isPublicationCapacityError(error),true);
  assert.equal(capacity.publicationCapacityReason(error),reason);
});
test('capacity reasons reject unknown errors and malformed classes without broadening the existing guard',()=>{
  for(const value of [null,undefined,false,'publication_open_attempt_limit',[],
    {code:54000,message:'publication_open_attempt_limit'},
    {code:'40001',message:'publication_open_attempt_limit'},
    {code:'54000',message:'publication_open_attempt_limit\n'},
    {code:'54000',message:'private_internal_failure'},
    {code:'54000',message:'toString'},
    Object.assign([],{code:'54000',message:'publication_open_attempt_limit'}),
  ]){
    assert.equal(capacity.isPublicationCapacityError(value),false);
    assert.equal(capacity.publicationCapacityReason(value),null);
  }
});

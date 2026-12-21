'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../helpers/jobs-public-loader.cjs'),f=require('./fixtures.cjs');
const load=loader(),p=load('src/entities/advertising-review-ai/model/protocol.ts');
const review=load('src/entities/advertising-review/model/protocol.ts'),readers=load('src/entities/advertising-review/model/readers.ts');
const {adReviewAiConfig}=load('src/server/advertising-review-ai/config.ts');
const input=fn=>assert.throws(fn,e=>e.code==='input'),unknown=fn=>assert.throws(fn,e=>e.code==='outcome_unknown');
test('submission uses chosen communication language without inferring it from a country; legacy stays null',()=>{
  assert.equal(review.AD_REVIEW_LANGUAGES.length,12);
  for(const language of review.AD_REVIEW_LANGUAGES)assert.equal(review.copyAdReviewSubmit(f.submit({communicationLanguage:language})).communicationLanguage,language);
  for(const language of ['EE','Finnish','',{},['fi']])input(()=>review.copyAdReviewSubmit(f.submit({communicationLanguage:language})));
  const legacy=f.review();delete legacy.communicationLanguage;delete legacy.reasonBundle;
  assert.equal(readers.parseAdReview(legacy).communicationLanguage,null);
  assert.equal(readers.parseAdReview(legacy).reasonBundle,null);
  unknown(()=>readers.parseAdReview({...legacy,communicationLanguage:'fi'}));
});
test('human decision preserves exact source and outgoing text; approval never carries a translation bundle',()=>{
  const {reasonCode,...bundle}=f.composition();
  const command=f.decision({decision:'needs_changes',reason:bundle.translatedText,reasonBundle:bundle});
  assert.deepEqual(review.copyAdReviewDecision(command),command);
  input(()=>review.copyAdReviewDecision({...command,reason:'Another translated explanation.'}));
  input(()=>review.copyAdReviewDecision({...command,decision:'approved',reason:null}));
  const saved=f.review({version:f.V,status:'needs_changes',decidedAt:1800000000005,reason:bundle.translatedText,reasonBundle:bundle,communicationLanguage:'fi'});
  assert.deepEqual(readers.parseAdReview(saved).reasonBundle,bundle);
  unknown(()=>readers.parseAdReview({...saved,communicationLanguage:'de'}));
  unknown(()=>readers.parseAdReview({...saved,reasonBundle:{...bundle,provider:'ai'}}));
  assert.equal(review.copyAdReviewDecision(f.decision({reason:null,reasonBundle:null})).reasonBundle,null);
});
test('AI commands accept exact review version references and reject forged authority, paths and snapshots',()=>{
  assert.deepEqual(p.copyAdReviewAiRead(f.read()),f.read());assert.deepEqual(p.copyAdReviewAiAnalyze(f.analyze()),f.analyze());
  for(const extra of [{actorMode:'owner'},{isAdmin:true},{objectPath:'private/image'},{snapshot:'creative'},{expectedVersion:'bad'}])input(()=>p.copyAdReviewAiAnalyze(f.analyze(extra)));
  input(()=>p.copyAdReviewAiRead({...f.read(),requestId:f.requestId}));
  assert.deepEqual(p.copyAdReviewAiCompose(f.compose({sourceText:'  Palun selgita pakkumise tingimusi.  '})).sourceText,'Palun selgita pakkumise tingimusi.');
  for(const extra of [{reasonCode:'any'},{sourceLanguage:'fi'},{targetLanguage:'EE'},{sourceText:'short'},{sourceText:'x'.repeat(1001)},
    {reasonCode:'other',sourceText:''},{sourceText:'Bad\u0000data in an explanation'}])input(()=>p.copyAdReviewAiCompose(f.compose(extra)));
  assert.equal(p.copyAdReviewAiCompose(f.compose({sourceText:''})).sourceText,'');
  assert.ok(p.adReviewReasonTemplate('cropped_text','et').length>=10);
  assert.ok(p.adReviewReasonTemplate('cropped_text','en').length>=10);
});
test('strict analysis schema rejects extra authority, coercible enums and ungrounded empty findings',()=>{
  assert.deepEqual(p.parseAdReviewAiAnalysis(f.analysis()),f.analysis());
  for(const extra of [{approved:true},{verdict:['no_issues']},{languageCodes:[]},{languageCodes:['fi','fi']},{languageCodes:['finnish']},
    {extractedText:'x'.repeat(6001)},{summaryEt:''},{verdict:'attention'},{verdict:'incomplete'},{uncertaintiesEt:['x'.repeat(301)]}])
    unknown(()=>p.parseAdReviewAiAnalysis(f.analysis(extra)));
  const finding={code:'cropped_text',view:'mobile',evidence:'Sõna on osaliselt raamiväliselt.',explanationEt:'Sõna ei ole tervikuna näha.',suggestionEt:''};
  const value=f.analysis({verdict:'attention',findings:[finding]});assert.deepEqual(p.parseAdReviewAiAnalysis(value),value);
  const phone=f.analysis({verdict:'attention',findings:[{...finding,view:'mobile_original'}]});
  assert.deepEqual(p.parseAdReviewAiAnalysis(phone),phone);
  unknown(()=>p.parseAdReviewAiAnalysis({...value,findings:[{...finding,view:'other_original'}]}));
  unknown(()=>p.parseAdReviewAiAnalysis({...value,findings:[{...finding,view:['mobile']}]}));
  unknown(()=>p.parseAdReviewAiAnalysis({...value,verdict:'no_issues'}));
  unknown(()=>p.parseAdReviewAiAnalysis({...value,findings:Array(9).fill(finding)}));
  assert.equal(p.parseAdReviewAiAnalysis(f.analysis({verdict:'incomplete',uncertaintiesEt:['Tekst on liiga väike.']})).verdict,'incomplete');
});
test('provider and PostgreSQL JSON key order produce the same canonical analysis including findings',()=>{
  const finding={code:'cropped_text',view:'mobile',evidence:'pool sõna',explanationEt:'Kärbitud sõna.',suggestionEt:'Muuda sobitust.'};
  const value=f.analysis({verdict:'attention',findings:[finding]});
  const reverse=v=>Array.isArray(v)?v.map(reverse):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).reverse().map(([k,x])=>[k,reverse(x)])):v;
  assert.equal(JSON.stringify(p.parseAdReviewAiAnalysis(value)),JSON.stringify(p.parseAdReviewAiAnalysis(reverse(value))));
});
test('running, completed and projected interrupted states are distinct; forged finish fields are rejected',()=>{
  assert.equal(p.parseAdReviewAiJob(f.job()).state,'running');
  assert.equal(p.parseAdReviewAiJob(f.job({state:'failed',error:'interrupted',finishedAt:null})).finishedAt,null);
  assert.equal(p.parseAdReviewAiJob(f.job({state:'completed',result:f.analysis(),finishedAt:1800000000011})).result.summaryEt,f.analysis().summaryEt);
  for(const extra of [{state:['running']},{error:'timeout'},{state:'failed',error:'provider_failed'},
    {state:'completed',result:f.analysis()},{finishedAt:1800000000000},{state:'stale',error:'stale',finishedAt:null},{model:'model:unbounded'}])
    unknown(()=>p.parseAdReviewAiJob(f.job(extra)));
  unknown(()=>p.parseAdReviewAiRead({configured:true,...f.stored({analysis:f.job({reviewVersion:f.V})})}));
  unknown(()=>p.parseAdReviewAiClaim({outcome:['claimed'],job:f.job()}));
});
test('provider configuration requires explicit internal enable, credential, model and optional supported effort',()=>{
  const env={SELQIRO_AD_REVIEW_AI_ENABLED:'true',OPENAI_API_KEY:f.aiConfig.apiKey,SELQIRO_AD_REVIEW_AI_MODEL:f.aiConfig.model};
  assert.equal(adReviewAiConfig(env).model,f.aiConfig.model);
  assert.equal(adReviewAiConfig({...env,SELQIRO_AD_REVIEW_AI_REASONING_EFFORT:'low'}).reasoningEffort,'low');
  for(const extra of [{SELQIRO_AD_REVIEW_AI_ENABLED:'false'},{OPENAI_API_KEY:undefined},{OPENAI_API_KEY:'invalid key'},
    {SELQIRO_AD_REVIEW_AI_MODEL:undefined},{SELQIRO_AD_REVIEW_AI_MODEL:'https://proxy.invalid/model'},{SELQIRO_AD_REVIEW_AI_REASONING_EFFORT:'high'}])
    assert.equal(adReviewAiConfig({...env,...extra}),null);
  assert.equal(adReviewAiConfig({}),null);
});

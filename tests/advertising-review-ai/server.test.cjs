'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {loader,config:base,origin,jwt}=require('../helpers/jobs-public-loader.cjs'),f=require('./fixtures.cjs');
const load=loader(),{createAdReviewAiService}=load('src/server/advertising-review-ai/service.ts');
const {createAdReviewAiHandler}=load('src/server/advertising-review-ai/handler.ts');
const {createAdReviewAiTransport}=load('src/server/advertising-review-ai/transport.ts');
const {createAdReviewAutomatic}=load('src/server/advertising-review-ai/automatic.ts');
const {AdDraftError}=load('src/entities/advertising-draft/model/protocol.ts');
const {AdReviewAiProviderError}=load('src/server/advertising-review-ai/provider.ts');
const config={...base,appOrigin:origin,serviceKey:jwt('service_role')};
const reverse=value=>Array.isArray(value)?value.map(reverse):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).reverse().map(([k,v])=>[k,reverse(v)])):value;
function fixture(options={}){
  const events=[],state={analysis:null,composition:null,revoked:false},web=Buffer.from('verified-private-image'),phoneWeb=Buffer.from('verified-private-phone-image');
  const review=f.review({communicationLanguage:'fi'}),initial=f.record();
  if(options.fields)initial.draft.fields=options.fields;
  if(options.url)initial.draft.fields=f.fields({destinationUrl:options.url});
  let record=options.phoneImage?{...initial,draft:{...initial.draft,mobilePhoto:f.photo({id:f.V,name:'phone.webp'})}}:initial;
  const transport={authenticate:async(token,user)=>{events.push(['auth',token,user]);if(state.revoked)throw new AdDraftError('unauthorized');return options.wrongUser?f.I:f.U;},
    rpc:async(name,args)=>{
      events.push([name,args]);
      if(name==='claim_advertising_review_ai_v1'){
        if(options.claimFailure)throw Error('lost claim response');
        if(options.limited)return {outcome:'limited',job:null};
        const existing=state[args.p_kind];if(existing&&['running','completed'].includes(existing.state))return {outcome:'existing',job:existing};
        state[args.p_kind]=f.job({id:args.p_request_id,kind:args.p_kind,model:args.p_model,policyVersion:args.p_policy_version});
        return {outcome:'claimed',job:state[args.p_kind]};
      }
      if(name==='finish_advertising_review_ai_v1'){
        const key=state.analysis?.id===args.p_job_id?'analysis':'composition';
        state[key]={...state[key],state:options.staleFinish?'stale':args.p_error?'failed':'completed',finishedAt:1800000000011,
          result:options.staleFinish?null:reverse(args.p_result),error:options.staleFinish?'stale':args.p_error};
        if(options.lostFinish)throw Error('lost finish response');
        return state[key];
      }
      if(name==='read_advertising_review_ai_v1'){
        if(options.staleFinish&&state.analysis?.state==='stale')throw new AdDraftError('conflict');
        return f.stored({analysis:state.analysis,composition:state.composition});
      }
      throw Error('unexpected RPC '+name);
    }};
  const readImage=command=>{
    if(command.photoId===record.draft.photo.id)return web;
    if(command.photoId===record.draft.mobilePhoto?.id){if(options.missingPhone)throw new AdDraftError('unavailable');return phoneWeb;}
    throw new AdDraftError('conflict');
  };
  const reviews={adminDetail:async()=>{events.push(['detail']);return {review,record,identityId:f.I};},
    adminPhoto:async(token,command)=>{events.push(['photo',command]);return readImage(command);},
    ownerRead:async()=>{events.push(['ownerRead']);return {review,currentRevision:f.N};}};
  const drafts={ownerRead:async()=>{events.push(['draftRead']);return {record};},ownerPhoto:async(token,command)=>{events.push(['ownerPhoto',command]);return readImage(command);}};
  const provider={analyze:async(fields,images)=>{events.push(['provider-analysis',fields,images]);if(options.revokeDuringProvider)state.revoked=true;
    if(options.providerError)throw options.providerError;return {result:f.analysis(options.analysisResult),usage:f.usage()};},
    compose:async input=>{events.push(['provider-compose',input]);return {result:f.composition({...input}),usage:f.usage()};}};
  const renderImages=async(bytes,fields,photo,signal,mobile)=>{
    events.push(['render']);assert.deepEqual(bytes,web);assert.equal(photo.id,record.draft.photo.id);assert.equal(fields,record.draft.fields);
    if(options.phoneImage){assert.deepEqual(mobile.bytes,phoneWeb);assert.deepEqual(mobile.photo,record.draft.mobilePhoto);}
    else assert.equal(mobile,null);
    if(options.replaceInactiveTextAfterRender)record={...record,draft:{...record.draft,fields:f.fields({description:'changed'})}};
    if(options.replacePhoneAfterRender)record={...record,draft:{...record.draft,mobilePhoto:{...record.draft.mobilePhoto,id:f.requestId}}};
    return ['original',...(options.phoneImage?['mobile_original']:[]),...(options.originalOnly?[]:['desktop','mobile'])].map(f.image);
  };
  return {events,state,review,service:createAdReviewAiService(config,{transport,reviews,drafts,provider,renderImages,nextId:()=>f.requestId,
    aiConfig:options.disabled?null:f.aiConfig})};
}
const names=x=>x.events.map(e=>e[0]);
test('analysis reserves exact version and budget before media/provider work and canonicalizes SQL jsonb on finish',async()=>{
  const x=fixture();const result=await x.service.analyze('captured',f.analyze());
  assert.equal(result.analysis.state,'completed');assert.deepEqual(result.analysis.result,f.analysis());
  const claim=x.events.find(e=>e[0]==='claim_advertising_review_ai_v1')[1];
  assert.equal(claim.p_actor_mode,'admin');assert.equal(claim.p_expected_version,f.R);assert.equal(claim.p_request_id,f.requestId);assert.equal(claim.p_input,null);
  assert.ok(names(x).indexOf('claim_advertising_review_ai_v1')<names(x).indexOf('provider-analysis'));
  assert.ok(names(x).lastIndexOf('auth')>names(x).indexOf('provider-analysis'));
  const provider=x.events.find(e=>e[0]==='provider-analysis');
  assert.equal(provider[1].communicationLanguage,'fi');assert.equal(provider[1].destinationUrl,'https://example.com/pakkumine');
  for(const field of ['centerId','identityId','userId','objectPath','sha256','token','photo'])assert.equal(provider[1][field],undefined);
  assert.ok(!names(x).some(n=>/decide|publish|energy|activate/i.test(n)));
});
test('admin analysis reads both exact submitted assets before rendering and labels the distinct phone original',async()=>{
  const x=fixture({phoneImage:true});const result=await x.service.analyze('captured',f.analyze());
  assert.equal(result.analysis.state,'completed');
  const reads=x.events.filter(e=>e[0]==='photo').map(e=>e[1]);
  assert.deepEqual(reads.map(read=>read.photoId),[f.P,f.V]);
  for(const read of reads){assert.equal(read.reviewId,f.R);assert.equal(read.expectedVersion,f.R);assert.equal(read.expectedIdentityId,f.I);}
  assert.ok(names(x).lastIndexOf('photo')<names(x).indexOf('render'));
  assert.ok(names(x).lastIndexOf('detail')<names(x).indexOf('provider-analysis'));
  const [,fields,images]=x.events.find(e=>e[0]==='provider-analysis');
  assert.equal(fields.mobileUsesSeparateImage,true);
  assert.deepEqual(fields.imageViewsPresented,['original','mobile_original','desktop','mobile']);
  assert.deepEqual(images.map(image=>image.view),fields.imageViewsPresented);
  for(const field of ['photo','mobilePhoto','photoId','mobilePhotoId','objectPath','sha256','token','identityId'])assert.equal(fields[field],undefined);
  assert.equal(names(x).filter(name=>name==='provider-analysis').length,1);
});
test('a missing selected phone image or a phone replaced during rendering stops before the provider',async()=>{
  for(const [options,error] of [[{missingPhone:true},'provider_failed'],[{replacePhoneAfterRender:true},'interrupted']]){
    const x=fixture({phoneImage:true,...options});const result=await x.service.analyze('captured',f.analyze());
    assert.equal(result.analysis.state,'failed');assert.equal(result.analysis.error,error);assert.equal(result.analysis.result,null);
    assert.equal(names(x).includes('provider-analysis'),false);
    if(options.missingPhone)assert.equal(names(x).includes('render'),false);
    assert.ok(!names(x).some(name=>/decide|publish|energy|activate/i.test(name)));
  }
});
test('disabled provider preserves authenticated manual review without claims or private-image reads',async()=>{
  const x=fixture({disabled:true});const result=await x.service.analyze('captured',f.analyze());
  assert.equal(result.configured,false);assert.equal(result.analysis,null);
  assert.deepEqual(names(x),['auth','read_advertising_review_ai_v1']);
  assert.equal(await x.service.prepareAutomatic('captured',f.actor,x.review),null);
});
test('forged actor, admission cap or unknown claim never starts billable work',async()=>{
  const wrong=fixture({wrongUser:true});await assert.rejects(wrong.service.analyze('captured',f.analyze()),e=>e.code==='context_changed');assert.deepEqual(names(wrong),['auth']);
  for(const options of [{limited:true},{claimFailure:true}]){
    const x=fixture(options);await assert.rejects(x.service.analyze('captured',f.analyze()),e=>['unavailable','outcome_unknown'].includes(e.code));
    assert.ok(!names(x).includes('provider-analysis'));assert.ok(!names(x).includes('photo'));
  }
});
test('completed/existing analyses do not run again, even with a new command ID',async()=>{
  const x=fixture();await x.service.analyze('captured',f.analyze());await x.service.analyze('captured',f.analyze({requestId:f.V}));
  assert.equal(names(x).filter(n=>n==='provider-analysis').length,1);assert.equal(x.state.analysis.id,f.requestId);
});
test('uncertain provider outcomes retain running reservation and cannot cause an automatic retry',async()=>{
  const x=fixture({providerError:new AdReviewAiProviderError('timeout',true)});
  assert.equal((await x.service.analyze('captured',f.analyze())).analysis.state,'running');
  assert.ok(!names(x).includes('finish_advertising_review_ai_v1'));
  await x.service.analyze('captured',f.analyze({requestId:f.V}));
  assert.equal(names(x).filter(n=>n==='provider-analysis').length,1);
});
test('known terminal provider failure is stored as a bounded failure without exposing provider messages',async()=>{
  const x=fixture({providerError:new AdReviewAiProviderError('invalid_result')});
  const result=await x.service.analyze('captured',f.analyze());assert.equal(result.analysis.state,'failed');assert.equal(result.analysis.error,'invalid_result');
  assert.equal(result.analysis.result,null);assert.equal(names(x).filter(n=>n==='finish_advertising_review_ai_v1').length,1);
});
test('bearer revocation during successful or uncertain provider work stops both finish and result readback',async()=>{
  for(const providerError of [undefined,new AdReviewAiProviderError('timeout',true)]){
    const x=fixture({revokeDuringProvider:true,providerError});await assert.rejects(x.service.analyze('captured',f.analyze()),e=>e.code==='unauthorized');
    assert.equal(x.state.analysis.state,'running');assert.ok(!names(x).includes('finish_advertising_review_ai_v1'));assert.ok(!names(x).includes('read_advertising_review_ai_v1'));
  }
});
test('AI cannot claim it inspected a derived view that was not actually supplied',async()=>{
  const finding={code:'cropped_text',view:'mobile',evidence:'Rea lõpp puudub.',explanationEt:'Sõna on poolik.',suggestionEt:'Muuda sobitust.'};
  const x=fixture({originalOnly:true,analysisResult:{verdict:'attention',findings:[finding]}});
  const result=await x.service.analyze('captured',f.analyze());assert.equal(result.analysis.state,'failed');assert.equal(result.analysis.error,'invalid_result');
});
test('a phone-original finding is stored only when that original was actually supplied',async()=>{
  const finding={code:'claim_needs_clarification',view:'mobile_original',evidence:'Telefonipildil on teine hind.',explanationEt:'Hinnad erinevad.',suggestionEt:'Ühtlusta pakkumise hind.'};
  for(const phoneImage of [false,true]){
    const x=fixture({phoneImage,analysisResult:{verdict:'attention',findings:[finding]}}),result=await x.service.analyze('captured',f.analyze());
    assert.equal(result.analysis.state,phoneImage?'completed':'failed');
    if(phoneImage)assert.deepEqual(result.analysis.result.findings,[finding]);else assert.equal(result.analysis.error,'invalid_result');
  }
});
test('stale finish and lost acknowledgements never trigger another provider call',async()=>{
  const stale=fixture({staleFinish:true});await assert.rejects(stale.service.analyze('captured',f.analyze()),e=>e.code==='conflict');
  assert.equal(stale.state.analysis.result,null);assert.equal(stale.state.analysis.state,'stale');
  const lost=fixture({lostFinish:true});await assert.rejects(lost.service.analyze('captured',f.analyze()),e=>e.code==='outcome_unknown');
  const checked=await lost.service.read('captured',f.read());assert.equal(checked.analysis.state,'completed');
  await lost.service.analyze('captured',f.analyze());assert.equal(names(lost).filter(n=>n==='provider-analysis').length,1);
});
test('compose uses an editable deterministic template and stores exact source/target binding',async()=>{
  const x=fixture();const result=await x.service.compose('captured',f.compose({sourceText:''}));
  assert.equal(result.composition.state,'completed');assert.ok(result.composition.result.sourceText.length>=10);
  const claim=x.events.find(e=>e[0]==='claim_advertising_review_ai_v1')[1];
  assert.equal(claim.p_kind,'composition');assert.equal(claim.p_input.targetLanguage,'fi');
  assert.equal(result.composition.result.sourceText,claim.p_input.sourceText);
  assert.ok(!names(x).includes('photo'));assert.ok(!names(x).includes('provider-analysis'));
});
test('same-language source is preserved without a provider request',async()=>{
  const x=fixture();x.review.communicationLanguage='et';
  const result=await x.service.compose('captured',f.compose({targetLanguage:'et'}));
  assert.equal(result.composition.result.translatedText,result.composition.result.sourceText);
  assert.ok(!names(x).includes('provider-compose'));
});
test('automatic owner analysis is an internal claim followed by an explicit awaited task',async()=>{
  const x=fixture(),task=await x.service.prepareAutomatic('captured',f.actor,x.review);
  assert.ok(task);assert.ok(!names(x).includes('provider-analysis'));
  assert.equal(x.events.find(e=>e[0]==='claim_advertising_review_ai_v1')[1].p_actor_mode,'owner');
  await task.run();assert.equal(x.state.analysis.state,'completed');assert.ok(names(x).includes('ownerPhoto'));assert.ok(!names(x).includes('photo'));
});
test('automatic owner analysis reads the two selected photos from the same immutable draft revision',async()=>{
  const x=fixture({phoneImage:true}),task=await x.service.prepareAutomatic('captured',f.actor,x.review);
  await task.run();assert.equal(x.state.analysis.state,'completed');
  const reads=x.events.filter(e=>e[0]==='ownerPhoto').map(e=>e[1]);
  assert.deepEqual(reads.map(read=>read.photoId),[f.P,f.V]);
  for(const read of reads){assert.equal(read.revision,f.N);assert.equal(read.expectedIdentityId,f.I);}
  assert.equal(names(x).includes('photo'),false);assert.equal(names(x).filter(name=>name==='provider-analysis').length,1);
});
test('after lifecycle schedules only new submissions and never blocks on unavailable AI preparation',async()=>{
  const scheduled=[],calls=[];const service={prepareAutomatic:async()=>{calls.push('prepare');return {run:async signal=>{calls.push('run');assert.equal(signal.aborted,false);}};}};
  const automatic=createAdReviewAutomatic(service,work=>scheduled.push(work)),signal=new AbortController().signal;
  for(const outcome of ['replayed','existing'])await automatic('captured',f.submit(),{outcome,review:f.review()},signal,Date.now());
  assert.equal(calls.length,0);
  await automatic('captured',f.submit(),{outcome:'applied',review:f.review()},signal,Date.now()-20000);assert.equal(calls.length,0);
  await automatic('captured',f.submit(),{outcome:'applied',review:f.review()},signal,Date.now());
  assert.deepEqual(calls,['prepare']);assert.equal(scheduled.length,1);await scheduled[0]();assert.deepEqual(calls,['prepare','run']);
  const unavailable=createAdReviewAutomatic({prepareAutomatic:async()=>{throw new AdDraftError('unavailable');}},()=>{throw Error('must not schedule');});
  await unavailable('captured',f.submit(),{outcome:'applied',review:f.review()},signal,Date.now());
});
function request(value,headers={}){return new Request(origin+'/api/v2/advertising-review-ai/analyze',{method:'POST',headers:{origin,host:new URL(origin).host,
  authorization:'Bearer captured','content-type':'application/json',...headers},body:JSON.stringify(value)});}
test('AI HTTP API has only protected internal actions and no caller-selected owner mode',async()=>{
  const calls=[],service={read:async()=>({...f.stored(),configured:false}),analyze:async(...a)=>{calls.push(a);return {...f.stored(),configured:true};},compose:async()=>({...f.stored(),configured:true})};
  const handler=createAdReviewAiHandler(config,{service,environmentGuard:async()=>{}});
  for(const headers of [{origin:'https://attacker.com'},{host:'attacker.com'},{authorization:'Bearer invalid token'}])assert.ok((await handler(request(f.analyze(),headers),'analyze')).status>=400);
  assert.equal((await handler(request(f.analyze()),'publish')).status,404);
  assert.equal((await handler(request({...f.analyze(),actorMode:'owner'}),'analyze')).status,400);
  assert.equal((await handler(request({text:'x'.repeat(17000)}),'analyze')).status,400);assert.equal(calls.length,0);
  const response=await handler(request(f.analyze()),'analyze');assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');
  assert.equal(calls[0][0],'captured');
});
test('AI transport confines service credentials to allowlisted project RPCs and redacts errors',async()=>{
  const calls=[];const transport=createAdReviewAiTransport(config,async(url,init)=>{calls.push({url,init});return new Response(JSON.stringify(f.stored()),{headers:{'content-type':'application/json'}});});
  await transport.rpc('read_advertising_review_ai_v1',{p_actor_user_id:f.U,p_identity_id:f.I,p_review_id:f.R,p_expected_version:f.R});
  assert.ok(calls[0].url.startsWith(config.projectOrigin+'/rest/v1/rpc/'));assert.equal(calls[0].init.redirect,'error');assert.equal(calls[0].init.cache,'no-store');
  assert.equal(calls[0].init.headers.authorization,'Bearer '+config.serviceKey);
  await assert.rejects(transport.rpc('decide_advertising_review_v2',{}),e=>e.code==='unavailable');
  const hidden=createAdReviewAiTransport(config,async()=>new Response(JSON.stringify({message:'private table content',code:'42501'}),{status:403}));
  await assert.rejects(hidden.rpc('read_advertising_review_ai_v1',{}),e=>e.code==='outcome_unknown'&&!e.message.includes('private'));
});

test('an older saved private destination interrupts analysis before any image or provider read',async()=>{
  for(const mode of ['owner','admin']){
    const x=fixture({url:'https://example.com/?session_id=private'});
    if(mode==='admin')await x.service.analyze('captured',f.analyze());
    else await (await x.service.prepareAutomatic('captured',f.actor,x.review)).run();
    assert.equal(x.state.analysis.error,'interrupted');
    assert.ok(!names(x).some(name=>/photo|render|provider/i.test(name)));
  }
});

test('automatic and admin analysis use the selected creative only, regardless of targeting',async()=>{
  for(const mode of ['owner','admin'])for(const format of ['banner','card','legacy']){
    const payloads=[];
    for(const radiusKm of ['10','25','50',null]){
      const description='Transport within 37 km',headline='Transport';
      const target=radiusKm?{scope:'local',centerId:f.V,radiusKm}:{scope:'country',centerId:'',radiusKm:'25'};
      const saved=JSON.parse(f.fields({...target,headline,description}));
      if(format==='legacy'){saved.version=2;delete saved.presentation;}
      else saved.presentation.format=format;
      const x=fixture({fields:JSON.stringify(saved),originalOnly:format!=='banner'});
      if(mode==='admin')await x.service.analyze('captured',f.analyze());
      else await (await x.service.prepareAutomatic('captured',f.actor,x.review)).run();
      assert.equal(x.state.analysis.state,'completed');
      assert.notEqual(x.state.analysis.policyVersion,f.policy);
      const calls=x.events.filter(([name])=>name==='provider-analysis');
      assert.equal(calls.length,1);
      const [,fields,images]=calls[0];
      const text=format==='banner'?{format:'banner',imageDescription:headline}:{format:'card',headline,description};
      assert.deepEqual(fields,{...text,advertiserName:saved.fields.advertiserName,destinationUrl:saved.fields.destinationUrl,
        communicationLanguage:'fi',mobileUsesSeparateImage:false,imageViewsPresented:images.map(image=>image.view)});
      if(format==='banner')assert(!JSON.stringify(fields).includes(description));
      payloads.push(JSON.stringify(fields));
    }
    assert.equal(new Set(payloads).size,1);
  }
});
test('a change even to inactive draft text invalidates an in-flight full-snapshot comparison',async()=>{
  for(const mode of ['owner','admin']){
    const x=fixture({replaceInactiveTextAfterRender:true});
    if(mode==='admin')await x.service.analyze('captured',f.analyze());
    else await (await x.service.prepareAutomatic('captured',f.actor,x.review)).run();
    assert.equal(x.state.analysis.error,'interrupted');
    assert(!names(x).includes('provider-analysis'));
  }
});
test('obsolete completed analysis is withheld on read without affecting translations or reserving work',async()=>{
  const x=fixture();
  const translated=await x.service.compose('captured',f.compose({requestId:f.V}));
  assert.equal(translated.composition.policyVersion,f.policy);
  x.state.analysis=f.job({state:'completed',finishedAt:1800000000011,result:f.analysis({summaryEt:'Old private copy'})});
  x.events.length=0;
  const read=await x.service.read('captured',f.read());
  assert.equal(read.analysis,null);
  assert(!JSON.stringify(read).includes('Old private copy'));
  assert.deepEqual(read.composition,translated.composition);
  assert.deepEqual(names(x),['auth','read_advertising_review_ai_v1']);
});
test('a policy change never clears a running or interrupted reservation',async()=>{
  for(const changes of [{},{state:'failed',error:'interrupted'}]){
    const x=fixture();x.state.analysis=f.job(changes);
    const read=await x.service.read('captured',f.read());
    assert.deepEqual(read.analysis,x.state.analysis);
    assert.deepEqual(names(x),['auth','read_advertising_review_ai_v1']);
  }
});

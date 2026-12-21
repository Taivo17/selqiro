'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../helpers/jobs-public-loader.cjs'),f=require('./fixtures.cjs');
const load=loader(),p=load('src/entities/advertising-review/model/protocol.ts'),r=load('src/entities/advertising-review/model/readers.ts');
const {adReviewSubmissionReady:ready}=load('src/entities/advertising-review/model/completeness.ts');
const invalid=fn=>assert.throws(fn,e=>e.code==='input'),unknown=fn=>assert.throws(fn,e=>e.code==='outcome_unknown');

test('submission accepts only authenticated actor and exact saved version references',()=>{
  assert.deepEqual(p.copyAdReviewSubmit(f.submit()),f.submit());
  for(const change of [{role:'admin'},{approved:true},{fields:f.fields()},{revision:null},{requestId:'bad'},{photoId:f.P}])
    invalid(()=>p.copyAdReviewSubmit(f.submit(change)));
  invalid(()=>p.copyAdReviewRead({...f.actor,identityId:f.J}));
});
test('approval permits a null explanation; corrections require bounded text and both require distinct operation versions',()=>{
  assert.deepEqual(p.copyAdReviewDecision(f.decision()),f.decision());
  assert.deepEqual(p.copyAdReviewDecision(f.decision({reason:null})),f.decision({reason:null}));
  for(const change of [{decision:'published'},{decision:'pending'},{reason:''},{reason:'too short'},{reason:'x'.repeat(1001)},
    {reason:' leading space'},{reason:'Control\u0000message'},{requestId:f.R},{webRiskSafe:true},{decision:['approved']}]) invalid(()=>p.copyAdReviewDecision(f.decision(change)));
  assert.equal(p.copyAdReviewDecision(f.decision({decision:'needs_changes',reason:'Palun muuda\nreklaami sihtlinki.'})).decision,'needs_changes');
  for(const reason of [null,undefined,'','   ','too short','x'.repeat(1001),'Control\u0000message'])
    invalid(()=>p.copyAdReviewDecision(f.decision({decision:'needs_changes',reason})));
  invalid(()=>p.copyAdReviewDecision(f.decision({reason:undefined})));
  invalid(()=>p.copyAdReviewDecision(f.decision({decision:'published',reason:null})));
});
test('required photo, creative fields, country and local center are completeness checks independent of review approval',()=>{
  assert.equal(ready(f.record()),true);assert.equal(ready(null),false);
  for(const changes of [{photo:null},{fields:f.fields({headline:' '})},{fields:f.fields({advertiserName:''})},
    {fields:f.fields({countryCode:''})},{fields:f.fields({surface:''})},{fields:f.fields({scope:'local'})}])
    assert.equal(ready(f.record({draft:{...f.record().draft,...changes}})),false);
  const banner=JSON.parse(f.fields({description:''}));assert.equal(ready(f.record({draft:{...f.record().draft,fields:JSON.stringify(banner)}})),true);
  banner.presentation.format='card';assert.equal(ready(f.record({draft:{...f.record().draft,fields:JSON.stringify(banner)}})),false);
});
test('submission URL syntax rejects nonpublic literals, credentials, scripts and concealed hosts without fetching',()=>{
  for(const destinationUrl of ['http://example.com','https://127.0.0.1','https://[::1]','https://0x7f000001','https://localhost',
    'https://service.internal','https://example.com@attacker.com','javascript:alert(1)','https://example.com\\evil','https://exam\u202eple.com'])
    assert.equal(ready(f.record({draft:{...f.record().draft,fields:f.fields({destinationUrl})}})),false,destinationUrl);
});
test('read projections cannot confer publishing or a fabricated safety result',()=>{
  assert.deepEqual(r.parseAdReviewOwnerRead({review:f.review(),currentRevision:f.N}).review,f.review());
  for(const change of [{publishable:true},{linkCheck:'safe'},{status:'live'},{objectPath:'private/image'},
    {status:'approved'},{reason:'Reason supplied without a decision'},{status:['pending']},{version:f.V}]) unknown(()=>r.parseAdReview(f.review(change)));
  unknown(()=>r.parseAdReviewMutation({outcome:['applied'],review:f.review()}));
  unknown(()=>r.parseAdReviewOwnerRead({review:f.review(),currentRevision:f.V}));
  assert.equal(r.parseAdReviewOwnerRead({review:f.review({status:'stale'}),currentRevision:f.V}).review.status,'stale');
});
test('a reason-free approval retains its decision timestamp in owner, admin and stale projections',()=>{
  const approval=f.review({status:'approved',version:f.V,decidedAt:1800000000002,reason:null});
  assert.deepEqual(r.parseAdReview(approval),approval);
  assert.deepEqual(r.parseAdReviewOwnerRead({review:approval,currentRevision:f.N}).review,approval);
  assert.deepEqual(r.parseAdReviewDetail({review:approval,record:f.record(),identityId:f.I}).review,approval);
  assert.equal(r.parseAdReviewOwnerRead({review:{...approval,status:'stale'},currentRevision:f.P}).review.reason,null);
  assert.equal(r.parseAdReview({...approval,reason:f.decision().reason}).reason,f.decision().reason);
  for(const change of [{status:'needs_changes'},{status:'pending'},{decidedAt:null},{decidedAt:0},{version:f.R},{reason:''},{reason:'short'}])
    unknown(()=>r.parseAdReview({...approval,...change}));
  unknown(()=>r.parseAdReview({...approval,status:'stale',decidedAt:null}));
});
test('admin detail binds the complete draft and photo to the reviewed revision; stale creative is not returned',()=>{
  const detail={review:f.review(),record:f.record(),identityId:f.I};assert.deepEqual(r.parseAdReviewDetail(detail),detail);
  unknown(()=>r.parseAdReviewDetail({...detail,record:f.record({revision:f.V})}));
  unknown(()=>r.parseAdReviewDetail({...detail,record:f.record({draft:{...f.record().draft,contentRevision:f.N}})}));
  unknown(()=>r.parseAdReviewDetail({...detail,record:null}));
  unknown(()=>r.parseAdReviewDetail({...detail,review:f.review({status:'stale'})}));
  assert.equal(r.parseAdReviewDetail({...detail,review:f.review({status:'stale'}),record:null}).record,null);
});
test('bounded chronological pending queue rejects duplicate records and forged pagination',()=>{
  const item={review:f.review(),identityId:f.I,advertiserName:'Pood',countryCode:'EE',surface:'products',scope:'country'};
  assert.equal(r.parseAdReviewQueue({items:[item],nextCursor:{submittedAt:item.review.submittedAt,id:f.R}}).items.length,1);
  unknown(()=>r.parseAdReviewQueue({items:[item,item],nextCursor:null}));
  unknown(()=>r.parseAdReviewQueue({items:[],nextCursor:{submittedAt:item.review.submittedAt,id:f.R}}));
  unknown(()=>r.parseAdReviewQueue({items:[item],nextCursor:{submittedAt:item.review.submittedAt,id:f.V}}));
  unknown(()=>r.parseAdReviewQueue({items:[{...item,review:f.review({status:'stale'})}],nextCursor:null}));
  for(const change of [{surface:['products']},{scope:['country']}]) unknown(()=>r.parseAdReviewQueue({items:[{...item,...change}],nextCursor:null}));
  invalid(()=>p.copyAdReviewList({...f.actor,cursor:null,limit:10000}));
  invalid(()=>p.copyAdReviewPhoto({...f.actor,reviewId:f.R,expectedVersion:f.R,photoId:f.P,objectPath:'other/private'}));
});

'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../helpers/jobs-public-loader.cjs');
const p=loader()('src/entities/advertising-link-safety/model/protocol.ts');
const id=n=>'90000000-0000-4000-8000-'+String(n).padStart(12,'0'),t=1800000000000;
const actor={expectedUserId:id(1),expectedIdentityId:id(2)},read={...actor,reviewId:id(3),expectedVersion:id(4)};
const result=(extra={})=>({verdict:'no_known_threats',threatTypes:[],checkedAt:t,expiresAt:t+3600000,...extra});
const job=(extra={})=>({id:id(5),reviewId:id(3),draftRevision:id(6),policyVersion:p.AD_LINK_SAFETY_POLICY_VERSION,state:'running',createdAt:t,finishedAt:null,retryAt:t+60000,result:null,error:null,source:'lookup',...extra});
const stored=(extra={})=>({reviewId:id(3),reviewVersion:id(4),draftRevision:id(6),check:job(),scope:'submitted_url_only',publishable:false,...extra});
const bad=fn=>assert.throws(fn,e=>e.code==='outcome_unknown');
test('commands contain only selected actor and saved review references, never URL or privilege input',()=>{
 assert.deepEqual(p.copyAdLinkSafetyRead(read),read);assert.deepEqual(p.copyAdLinkSafetyCheck({...read,requestId:id(5)}),{...read,requestId:id(5)});
 for(const extra of [{url:'https://example.com'},{actorMode:'admin'},{isAdmin:true},{expectedVersion:'bad'},{snapshot:'text'}])
  assert.throws(()=>p.copyAdLinkSafetyRead({...read,...extra}),e=>e.code==='input');
 assert.throws(()=>p.copyAdLinkSafetyCheck({...read,requestId:id(5),policyVersion:'new'}),e=>e.code==='input');
});
test('result schema requires exact threat evidence, bounded integral epochs and explicit one-hour no-match freshness',()=>{
 assert.deepEqual(p.parseAdLinkSafetyResult(result()),result());
 const match=result({verdict:'threat_detected',threatTypes:['UNWANTED_SOFTWARE','MALWARE'],expiresAt:t+7});
 assert.deepEqual(p.parseAdLinkSafetyResult(match).threatTypes,['MALWARE','UNWANTED_SOFTWARE']);
 // A historic or far-future exact provider expiry is preserved; UI decides freshness.
 assert.equal(p.parseAdLinkSafetyResult({...match,checkedAt:1,expiresAt:2}).expiresAt,2);
 assert.equal(p.parseAdLinkSafetyResult({...match,expiresAt:8640000000000000}).expiresAt,8640000000000000);
 for(const extra of [{approved:true},{verdict:'safe'},{verdict:['no_known_threats']},{checkedAt:NaN},{checkedAt:1.5},{checkedAt:-1},
  {expiresAt:t},{expiresAt:t+100},{expiresAt:8640000000000001},{threatTypes:['MALWARE']},{verdict:'threat_detected'},
  {verdict:'threat_detected',threatTypes:['MALWARE','MALWARE']},{verdict:'threat_detected',threatTypes:['POTENTIALLY_HARMFUL_APPLICATION']}])bad(()=>p.parseAdLinkSafetyResult(result(extra)));
});
test('job states separate definite failure, uncertainty and history without permitting hidden success',()=>{
 assert.deepEqual(p.parseAdLinkSafetyJob(job()),job());
 for(const error of ['interrupted','provider_failed','timeout'])assert.equal(p.parseAdLinkSafetyJob(job({state:'unknown',error})).error,error);
 for(const error of ['provider_unavailable','invalid_result','invalid_url'])assert.equal(p.parseAdLinkSafetyJob(job({state:'failed',error,finishedAt:t})).error,error);
 const completed=job({state:'completed',result:result(),finishedAt:t,retryAt:null});
 assert.deepEqual(p.parseAdLinkSafetyJob(completed),completed);
 for(const extra of [{state:'failed',error:'timeout',finishedAt:t},{state:'unknown',error:'invalid_result'},{finishedAt:t},
  {state:'completed',finishedAt:t},{source:'cache'},{state:'stale',error:'stale',finishedAt:t},{retryAt:-1},
  {state:'running',result:result()},{state:'unknown',error:'timeout',result:result()},{policyVersion:'other'}])bad(()=>p.parseAdLinkSafetyJob(job(extra)));
 assert.equal(p.parseAdLinkSafetyJob(job({state:'stale',error:'stale',finishedAt:t,retryAt:null})).state,'stale');
});
test('cache may predate its binding; clock skew is bounded and cannot fabricate an arbitrarily early lookup',()=>{
 const base=job({state:'completed',result:result(),finishedAt:t,retryAt:null});
 assert.equal(p.parseAdLinkSafetyJob({...base,createdAt:t+30000,finishedAt:t+30000}).state,'completed');
 bad(()=>p.parseAdLinkSafetyJob({...base,createdAt:t+30001,finishedAt:t+30001}));
 assert.equal(p.parseAdLinkSafetyJob({...base,source:'cache',createdAt:t+90000,finishedAt:t+90000}).source,'cache');
 bad(()=>p.parseAdLinkSafetyJob({...base,result:result({checkedAt:t+30001,expiresAt:t+3630001})}));
});
test('read and claim reject authority escalation, cross-review jobs and forged claimed outcomes',()=>{
 assert.deepEqual(p.parseAdLinkSafetyStoredRead(stored()),stored());
 assert.deepEqual(p.parseAdLinkSafetyRead({...stored(),configured:false}),{...stored(),configured:false});
 for(const extra of [{publishable:true},{scope:'destination_contents'},{reviewVersion:'x'},{check:job({reviewId:id(8)})},{check:job({draftRevision:id(8)})}])bad(()=>p.parseAdLinkSafetyStoredRead(stored(extra)));
 bad(()=>p.parseAdLinkSafetyRead({...stored(),configured:'true'}));
 assert.deepEqual(p.parseAdLinkSafetyClaim({outcome:'limited',job:null}),{outcome:'limited',job:null});
 assert.equal(p.parseAdLinkSafetyClaim({outcome:'claimed',job:job()}).outcome,'claimed');
 bad(()=>p.parseAdLinkSafetyClaim({outcome:'claimed',job:job({state:'unknown',error:'interrupted'})}));
 bad(()=>p.parseAdLinkSafetyClaim({outcome:'limited',job:job()}));bad(()=>p.parseAdLinkSafetyClaim({outcome:'existing',job:null}));
});

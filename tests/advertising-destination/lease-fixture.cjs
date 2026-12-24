'use strict';
// A synthetic authority snapshot, never an actual provider result.
const {loader} = require('../helpers/jobs-public-loader.cjs');
const dir = 'src/server/advertising-destination/';
const load = loader();
const {AD_DESTINATION_POLICY,MAX_TRACE_AGE_MS} = load(dir+'policy.ts');
const {AD_LINK_SAFETY_POLICY_VERSION,AD_LINK_SAFETY_NO_MATCH_TTL_MS} =
  load('src/entities/advertising-link-safety/model/protocol.ts');
const id = n => '11111111-2222-4333-8444-' + String(n).padStart(12,'0');
const first = 'https://shop.example.com/offer';
const next = 'https://shop.example.com/final';
const clear = time => ({verdict:'no_known_threats',threatTypes:[],checkedAt:time,expiresAt:time+AD_LINK_SAFETY_NO_MATCH_TTL_MS});
const threat = time => ({verdict:'threat_detected',threatTypes:['MALWARE'],checkedAt:time,expiresAt:time+20000});
function lease(addresses=[]) {
  const now=Date.now()-4000;
  const saved={reviewId:id(1),reviewVersion:id(2),draftRevision:id(3),destinationUrl:first};
  const check={id:id(4),reviewId:id(1),draftRevision:id(3),source:'lookup',state:'completed',
    createdAt:now-1,finishedAt:now+1,result:clear(now),policyVersion:AD_LINK_SAFETY_POLICY_VERSION,retryAt:null,error:null};
  const lookup={reviewId:id(1),reviewVersion:id(2),draftRevision:id(3),check,configured:true,scope:'submitted_url_only',publishable:false};
  const redirects=addresses.map((destinationUrl,i)=>({destinationUrl,fromCheckId:id(4+i),checkId:id(5+i),
    policyVersion:AD_LINK_SAFETY_POLICY_VERSION,result:clear(now+2+i)}));
  return {policy:AD_DESTINATION_POLICY,reservationId:id(12),issuedAt:now+1000,expiresAt:now+50000,
    saved,checkedDestinationUrl:first,lookup,redirects};
}
module.exports={lease,id,first,next,clear,threat,MAX_TRACE_AGE_MS,AD_LINK_SAFETY_NO_MATCH_TTL_MS};

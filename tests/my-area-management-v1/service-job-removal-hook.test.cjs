'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const {hookHarness} = require('../discovery-location-v1/frontend-hook-harness.cjs');
const U='11111111-1111-4111-8111-111111111111', I='22222222-2222-4222-8222-222222222222', OTHER='33333333-3333-4333-8333-333333333333';
const ID='44444444-4444-4444-8444-444444444444', ID2='55555555-5555-4555-8555-555555555555';
const deferred = () => {let resolve,reject; const promise=new Promise((a,b)=>{resolve=a;reject=b;}); return {promise,resolve,reject};};
function fixture(kind) {
  let control=new AbortController(),actor={expectedUserId:U,expectedIdentityId:I,generation:1,signal:control.signal};
  let serverIds=[ID,ID2], reads=0, writes=0, statusWrites=0, freshReads=0, pendingWrite=null, readFailure=false;
  const context={get actor(){return actor;}, isCurrent:a=>a===actor&&!a.signal.aborted,loading:false,error:null,anonymous:false};
  const service=id=>({service:{id,title:'Service '+id,status:'published'},editRevision:'3',images:[]});
  const job=id=>({job_id:id,content:{title:'Job '+id},edit_revision:'3',identity_id:actor.expectedIdentityId,status:'published'});
  const overrides={
    'src/features/listing-conversation/model/useConversationActor.ts':{useConversationActor:()=>context},
    'src/entities/owner-content-removal/api/client.ts':{
      async removeOwnerContent(input){writes++; if(pendingWrite)return pendingWrite.promise;serverIds=serverIds.filter(id=>id!==input.contentId);return {...input,state:'removed',filesRemaining:0};},
      async readOwnerContentRemoval(input){reads++;if(readFailure)throw Error('offline');return {...input,state:serverIds.includes(input.contentId)?'not_found':'removed',filesRemaining:0};},
    },
    'src/entities/service/api/servicePublicationClient.ts':{async setServiceOwnerStatus(){statusWrites++;}},
    'src/entities/service/api/serviceActivityClient.ts':{
      async listServiceOwnerActivities(){return {items:serverIds.map(service),totalCount:String(serverIds.length),nextOffset:null};},
      async readServiceOwnerActivity(owner,id){freshReads++;return service(id);},
    },
    'src/entities/job/api/jobClient.ts':{async getOwnerJobWithLocation(owner,id){freshReads++;return {job:job(id),location:null};}},
    'src/features/jobs/model/ownerJobRead.ts':{async readOwnerJobsWithRecovery(){return {items:serverIds.map(job),has_more:false,next_cursor:null,read_at:'2026-12-13T10:00:00Z'};}},
  };
  const h=hookHarness(overrides);
  const useHook=h.load(kind==='service'?'src/features/service-editor/model/useMyServicePublications.ts':'src/features/jobs/model/useOwnerJobs.ts')[kind==='service'?'useMyServicePublications':'useOwnerJobs'];
  h.mount(()=>kind==='service'?useHook():useHook({userId:U,identityId:actor.expectedIdentityId},true));
  return {h,kind, service, get writes(){return writes;},get reads(){return reads;},get statusWrites(){return statusWrites;},get freshReads(){return freshReads;},
    candidate:()=>({key:kind+':'+ID,title:(kind==='service'?'Service ':'Job ')+ID,contentType:kind,contentId:ID,expectedRevision:'3'}),
    items:()=>kind==='service'?h.current.state.items:h.current.page?.items,
    holdWrite(){pendingWrite=deferred();return pendingWrite;},removeServer(){serverIds=serverIds.filter(id=>id!==ID);},
    failRead(value){readFailure=value;}, switch(){control.abort();control=new AbortController();actor={...actor,expectedIdentityId:OTHER,generation:2,signal:control.signal};h.rerender();},
  };
}
for(const kind of ['service','job']) {
  test(kind+': confirmation alone does not write; double confirmation emits one command and only verified receipt removes the row',async()=>{
    const f=fixture(kind);try {
      await f.h.flush();const initial=f.items();assert.equal(initial.length,2);
      f.h.current.removal.request(f.candidate());await f.h.flush();
      assert.ok(f.h.current.removal.state.confirmation);assert.equal(f.freshReads,1);assert.equal(f.writes,0);
      if(kind==='service'){await f.h.current.changeStatus(initial[0],'archived');assert.equal(f.statusWrites,0,'status writes are blocked during delete confirmation');}
      const target=f.h.current.removal.state.confirmation,pending=f.holdWrite(),confirm=f.h.current.removal.confirm;
      confirm();confirm();await f.h.flush();assert.equal(f.writes,1);assert.equal(f.items().length,2);
      f.removeServer();pending.resolve({...target,state:'removed',filesRemaining:0});await f.h.flush();
      assert.equal(f.writes,1);assert.equal(f.reads,1);assert.equal(f.items().length,1);assert.equal(f.h.current.removal.state.recovery,null);
    }finally{f.h.close();}
  });
  test(kind+': a lost write reply retains the same key and explicit recovery only reads',async()=>{
    const f=fixture(kind);try {
      await f.h.flush();f.h.current.removal.request(f.candidate());await f.h.flush();
      const target=f.h.current.removal.state.confirmation,pending=f.holdWrite();f.h.current.removal.confirm();await f.h.flush();
      f.removeServer();pending.reject(Error('reply lost'));await f.h.flush();
      assert.equal(f.h.current.removal.state.recovery.requestKey,target.requestKey);assert.equal(f.items().length,2);assert.equal(f.reads,0);
      f.h.current.removal.request(f.candidate());await f.h.flush();assert.equal(f.writes,1,'unknown removal blocks replacement commands');
      f.failRead(true);f.h.current.removal.check();await f.h.flush();assert.ok(f.h.current.removal.state.recovery);assert.equal(f.writes,1);
      f.failRead(false);f.h.current.removal.check();await f.h.flush();assert.equal(f.writes,1);assert.equal(f.reads,2);assert.equal(f.items().length,1);
    }finally{f.h.close();}
  });
  test(kind+': active profile change invalidates an already captured confirmation callback before any write',async()=>{
    const f=fixture(kind);try{
      await f.h.flush();f.h.current.removal.request(f.candidate());await f.h.flush();
      const confirm=f.h.current.removal.confirm;assert.ok(f.h.current.removal.state.confirmation);
      f.switch();confirm();await f.h.flush();
      assert.equal(f.writes,0);assert.equal(f.h.current.removal.state.confirmation,null);assert.equal(f.h.current.removal.state.recovery,null);
    }finally{f.h.close();}
  });
}

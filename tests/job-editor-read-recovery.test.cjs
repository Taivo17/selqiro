'use strict';
// Real API + parsers + installed Supabase HTTP adapter; synthetic HTTP only.
const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,reply,lock,owner,actor,U,I,J,P}=require('./helpers/job-owner-read-loader.cjs');
const policies=()=>({schema_version:1,actor_user_id:U,identity_id:I,documents:[
 {documentId:P,version:'1',contentHash:'a'.repeat(64),title:'Terms',body:'Synthetic terms',locale:'et-EE'}]});
const cases=[
 {name:'new-job policies',method:(api,signal)=>api.getJobPolicies(actor,signal),wire:policies,rpc:'get_my_job_policies_v1'},
 {name:'owner edit and point',method:(api,signal)=>api.getOwnerJobWithLocation(actor,J,signal),wire:()=>({job:owner(),location:null}),rpc:'get_my_job_with_location_v2'},
];
for(const c of cases){
 test(c.name+': first navigation recovers from one row-lock timeout without refresh',async()=>{
  const f=fixture([lock(),reply(c.wire())]);await c.method(f.api,new AbortController().signal);
  assert.equal(f.calls.length,2);assert.ok(f.calls.every(call=>call.name===c.rpc));assert.deepEqual(f.calls[1].args,f.calls[0].args);
 });
 test(c.name+': two lock failures stop; a manual retry can succeed',async()=>{
  const f=fixture([lock(),lock(),reply(c.wire())]);await assert.rejects(c.method(f.api,new AbortController().signal));assert.equal(f.calls.length,2);
  await c.method(f.api,new AbortController().signal);assert.equal(f.calls.length,3);
 });
 test(c.name+': authoritative and malformed responses never retry',async()=>{
  for(const step of [reply({code:'42501',message:'actor changed'},503),reply({code:'55000',message:'invalid policy'},400),
   reply({...c.wire(),unexpected:'field'}),reply(c.name==='new-job policies'?{...policies(),identity_id:P}:{job:owner({identity_id:P}),location:null})]){
   const f=fixture([step]);await assert.rejects(c.method(f.api,new AbortController().signal));assert.equal(f.calls.length,1);
  }
 });
 test(c.name+': route or identity cancellation cancels the second attempt',async()=>{
  const abort=new AbortController(),f=fixture([lock()]),read=c.method(f.api,abort.signal),checked=assert.rejects(read);
  await new Promise(resolve=>setImmediate(resolve));abort.abort();await checked;assert.equal(f.calls.length,1);
 });
}

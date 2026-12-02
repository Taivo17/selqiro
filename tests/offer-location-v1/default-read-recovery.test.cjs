'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(module,filename)=>module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{
 fileName:filename,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,filename);
const {createOfferLocationTransport}=require('../../src/server/offer-location/transport.ts');
const config={projectOrigin:'https://abcdefghijklmnopqrst.supabase.co',publicKey:'synthetic-public',serviceKey:'synthetic-service'};
const args={p_expected_user_id:'11111111-1111-4111-8111-111111111111',p_expected_identity_id:'22222222-2222-4222-8222-222222222222'};
const lock=()=>Response.json({code:'55P03',message:'temporary lock'},{status:500});
function fixture(steps){const calls=[];return{calls,transport:createOfferLocationTransport(config,async(url,init)=>{
 const next=steps[calls.length];calls.push({url,body:init.body,authorization:new Headers(init.headers).get('authorization')});
 assert.ok(next,'Only the planned read attempts are allowed');return typeof next==='function'?next():next;
})};}
test('profile default read recovers once with identical owner and user credential',async()=>{
 const f=fixture([lock(),Response.json({location:null})]);
 assert.deepEqual(await f.transport.rpc('get_my_offer_location_default_v1',args,'user-token',new AbortController().signal),{location:null});
 assert.equal(f.calls.length,2);assert.deepEqual(f.calls[0],f.calls[1]);assert.equal(f.calls[0].authorization,'Bearer user-token');
});
test('second default failure is returned and no unbounded retry is started',async()=>{
 const f=fixture([lock(),lock()]);await assert.rejects(f.transport.rpc('get_my_offer_location_default_v1',args,'user-token',new AbortController().signal));assert.equal(f.calls.length,2);
});
test('default context refusals and malformed bodies are not retried',async()=>{
 for(const response of [Response.json({code:'42501',message:'forbidden'},{status:403}),new Response('invalid json',{status:500})]){
  const f=fixture([response]);await assert.rejects(f.transport.rpc('get_my_offer_location_default_v1',args,'user-token',new AbortController().signal));assert.equal(f.calls.length,1);
 }
});
test('selection preparation, provider budget and other contracts remain single dispatch',async()=>{
 for(const name of ['prepare_profile_location_v1','reserve_profile_location_lookup_v1','get_my_offer_location_binding_v1']){
  const f=fixture([lock()]);await assert.rejects(f.transport.rpc(name,args,name.startsWith('get_')?'user-token':null,new AbortController().signal));assert.equal(f.calls.length,1);
 }
});
test('aborting the page cancels the retry pause before another default read',async()=>{
 const f=fixture([lock()]),abort=new AbortController();const read=f.transport.rpc('get_my_offer_location_default_v1',args,'user-token',abort.signal),checked=assert.rejects(read);
 await new Promise(resolve=>setImmediate(resolve));abort.abort();await checked;assert.equal(f.calls.length,1);
});

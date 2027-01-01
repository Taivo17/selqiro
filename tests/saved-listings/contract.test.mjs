import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const assert = require("node:assert/strict");
const test = require("node:test");
const {loader, U, I, J, project, jwt} = require("../helpers/jobs-public-loader.cjs");
const model = loader()("src/features/saved-listings/model/contract.ts");
const deadline = "2027-04-01T10:00:00+00:00";
const ok = {action:"save",saved:true,expires_at:deadline};
const list = {action:"list",items:[],cursor:null};

test("a save needs a valid expiry, removal must clear it",()=>{
  assert.deepEqual(model.parseStatus(ok,"save"),{saved:true,expiresAt:deadline});
  assert.deepEqual(model.parseStatus({action:"remove",saved:false,expires_at:null},"remove"),{saved:false,expiresAt:null});
  for (const data of [null,{},[],{...ok,saved:false},{...ok,action:"status"},{...ok,expires_at:null},
    {...ok,expires_at:"tomorrow"},{...ok,uid:"extra"},{...ok,saved:1}]) {
    assert.throws(()=>model.parseStatus(data,"save"));
  }
  assert.throws(()=>model.parseStatus({...ok,action:"remove"},"remove"));
});
test("reject malformed results, repeated cursors, invalid or mismatched cards",()=>{
  assert.deepEqual(model.parseList(list,null),{items:[],cursor:null});
  const bad={listing_id:"20",expires_at:deadline,detail:{schema_version:2,
    content_scope:"public_ordinary_listing_detail",requested_id:"20",item:null}};
  for (const data of [null,[],{...list,cursor:"same"},{...list,cursor:""},{...list,cursor:13},{...list,items:Array(13).fill(bad)},
    {...list,items:[bad]},{...list,items:[{...bad,listing_id:"22"}]},{...list,other:true}]){
    assert.throws(()=>model.parseList(data,"same"));
  }
});
function client(owner=U) {
  return loader({
    "src/shared/supabase/browserClient.ts": {supabaseBrowserClient:{auth:{getSession:async()=>({
      data:{session:{user:{id:owner},access_token:jwt("authenticated")}},error:null})}}},
    "src/shared/config/v2Integration.ts":{v2IntegrationEnabled:()=>true},
  })("src/features/saved-listings/api/savedListings.ts");
}
test("a save pins both IDs, omits cookies, denies redirects and never retries a write",async t=>{
  process.env.NEXT_PUBLIC_SUPABASE_URL=project;
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY=jwt("anon");
  const calls=[];
  t.mock.method(globalThis,"fetch",async (url,options)=>{
    calls.push({url,options});
    return new Response(JSON.stringify(ok),{status:calls.length===1?200:503,headers:{"content-type":"application/json"}});
  });
  const api=client();
  await api.setSaved(I,"23",true,U);
  assert.equal(calls[0].url,project+"/rest/v1/rpc/saved_listings_v1");
  const request=calls[0].options;
  assert.equal(request.credentials,"omit");
  assert.equal(request.redirect,"error");
  assert.equal(request.cache,"no-store");
  assert.equal(request.method,"POST");
  assert.deepEqual(JSON.parse(request.body),{p_user_id:U,p_identity_id:I,p_action:"save",p_listing_id:"23",p_cursor:null});
  await assert.rejects(api.setSaved(I,"23",true,U));
  await assert.rejects(client(J).setSaved(I,"23",true,U));
  await assert.rejects(api.setSaved(I,"023",true,U));
  await assert.rejects(api.listSaved(I,null,AbortSignal.abort(),U));
  assert.equal(calls.length,2);
});

function readClient(t, reply) {
  process.env.NEXT_PUBLIC_SUPABASE_URL=project;
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY=jwt("anon");
  const calls=[];
  const state={owner:U,pending:false};
  const api=loader({
    "src/shared/supabase/browserClient.ts": {supabaseBrowserClient:{auth:{getSession:async()=>({
      data:{session:{user:{id:state.owner},access_token:jwt("authenticated")}},error:null})}}},
    "src/shared/config/v2Integration.ts":{v2IntegrationEnabled:()=>true},
    "src/features/v2-shell/model/identityEvents.ts":{identityChangePending:()=>state.pending},
  })("src/features/saved-listings/api/savedListings.ts");
  t.mock.method(globalThis,"fetch",async (_,init)=>{
    calls.push(JSON.parse(init.body));
    return reply(calls.length,state);
  });
  return {api,calls};
}

test("a second failed read stops, preserving the original profile and page cursor",async t=>{
  const {api,calls}=readClient(t,()=>new Response(null,{status:503}));
  await assert.rejects(api.listSaved(I,"cursor",undefined,U));
  assert.equal(calls.length,2);
  assert.deepEqual(calls[0],calls[1]);
  assert.equal(calls[1].p_action,"list");
  assert.equal(calls[1].p_cursor,"cursor");
});

test("permissions, bad input, rate limits and invalid responses never retry",async t=>{
  const queue=[400,401,403,404,429,200,200];
  const {api,calls}=readClient(t,n=>new Response(n===6?"{":"{}",{status:queue[n-1]}));
  for (const [i] of queue.entries()) {
    await assert.rejects(api.savedStatus(I,"206",U));
    assert.equal(calls.length,i+1);
  }
});

test("no request for the previous profile or user after the first connection failure",async t=>{
  const {api,calls}=readClient(t,(n,state)=>{
    if (n===1) state.pending=true;
    throw new TypeError("disconnected");
  });
  await assert.rejects(api.listSaved(I,null,undefined,U));
  assert.equal(calls.length,1);
});

test("a second attempt revalidates the signed-in user",async t=>{
  const {api,calls}=readClient(t,(_,state)=>{
    state.owner=J;
    return new Response(null,{status:502});
  });
  await assert.rejects(api.savedStatus(I,"206",U));
  assert.equal(calls.length,1);
});

test("leaving the panel cancels the scheduled read",async t=>{
  const controller=new AbortController();
  const {api,calls}=readClient(t,()=>{
    setTimeout(()=>controller.abort(),30);
    return new Response(null,{status:503});
  });
  await assert.rejects(api.listSaved(I,null,controller.signal,U));
  assert.equal(calls.length,1);
});

test("lost save and remove responses do not replay writes",async t=>{
  const {api,calls}=readClient(t,()=>{throw new TypeError("disconnected")});
  for (const value of [true,false]) await assert.rejects(api.setSaved(I,"206",value,U));
  assert.deepEqual(calls.map(x=>x.p_action),["save","remove"]);
});

test("encoded CORS reads keep byte and schema limits, other consumers stay strict",async t=>{
  const cors=(data,length)=>Object.defineProperty(new Response(data,{headers:{"content-length":String(length)}}),"type",{value:"cors"});
  const json=JSON.stringify({...ok,action:"status"});
  const {api,calls}=readClient(t,n=>[
    cors(json,33),cors(json,1025),cors(json+" ".repeat(1100),33),cors("{}",21),
    new Response(json,{headers:{"content-length":"33"}})
  ][n-1]);
  assert.equal((await api.savedStatus(I,"206",U)).saved,true);
  for (let i=0;i<4;i++) await assert.rejects(api.savedStatus(I,"206",U));
  assert.equal(calls.length,5);
  const {serviceOwnerPageHttp}=loader()("src/entities/service/api/serviceOwnerPageHttp.ts");
  await assert.rejects(serviceOwnerPageHttp(async()=>cors(json,33),project,{}));
});

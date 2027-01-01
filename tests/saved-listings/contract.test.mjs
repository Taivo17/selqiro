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

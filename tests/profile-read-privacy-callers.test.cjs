"use strict";
// Actual TypeScript listing reader with synthetic RPC replies.
// The unused V1 header and its callback tests were removed with the retired feed client.
// The six V1 My Area callback contracts were retired with that page body; the
// replacement server boundary below and legacy-retirement-routes cover its closure.
// No network, live database rows, account writes, image uploads or browser session.
const {test,after}=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),ts=require("typescript"),{createHash}=require("node:crypto");
const root=path.resolve(__dirname,".."),sources=new Map(),sha=b=>createHash("sha256").update(b).digest("hex");
function source(relative){const file=path.join(root,relative),bytes=fs.readFileSync(file),hash=sha(bytes);if(sources.has(relative))assert.equal(sources.get(relative),hash);sources.set(relative,hash);return bytes.toString();}
function compile(text,file){return ts.transpileModule(text,{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;}
function loader(client,ready=true){const cache=new Map();function load(relative){
 const file=path.resolve(root,relative),rel=path.relative(root,file).split(path.sep).join("/");assert.ok(file.startsWith(root+path.sep));
 if(rel==="src/shared/supabase/browserClient.ts")return{supabaseBrowserClient:client};
 if(rel==="src/shared/config/v2Integration.ts")return{v2IntegrationEnabled:()=>ready};
 if(cache.has(rel))return cache.get(rel).exports;
 if(rel.endsWith(".json"))return JSON.parse(source(rel));
 const code=compile(source(rel),file),module={exports:{}};cache.set(rel,module);
 function local(name){if(!name.startsWith(".")&&!name.startsWith("@/"))return require(name);const stem=name.startsWith("@/")?path.join(root,name.slice(2)):path.resolve(path.dirname(file),name);const found=[stem,stem+".ts",stem+".tsx"].find(p=>fs.existsSync(p)&&fs.statSync(p).isFile());assert.ok(found,"Missing dependency "+name);return load(path.relative(root,found));}
 vm.runInThisContext("(function(module,exports,require){"+code+"\n})",{filename:file})(module,module.exports,local);return module.exports;
}return load;}
function publicListing(extra={}) {
 return {content_type:"listing",content_id:"7",title:"A public listing",description:"Description",
  title_truncated:false,description_truncated:false,
  price:{version:1,kind:"fixed",amount:"25.5",currency:"EUR",legacy_text:null,legacy_amount:null},terms:null,
  category:null,subcategory:null,detail_category:null,condition:null,country:"EE",city:"Türi",
  image_url:null,images:[],images_has_more:false,details:[],details_truncated:false,
  seller_name:"Public seller",seller_slug:"public-seller",seller_avatar_url:"https://example.invalid/public.webp",
  seller_type:"private",created_at:"2026-12-10T08:00:00Z",active_until:null,...extra};
}
function listingFixture({item=publicListing(),error=null,ready=true,envelope={}}={}) {
 const calls=[];
 const denied=name=>{calls.push({name});assert.fail("Public detail must not access "+name);};
 const client={from:table=>denied("from."+table),
  auth:new Proxy({}, {get:(_target,name)=>()=>denied("auth."+String(name))}),
  async rpc(name,args){
   calls.push({name,args});assert.equal(name,"get_public_listing_detail_v1");
   assert.equal(calls.length,1,"No per-seller lookup, retry or legacy fallback");
   return {data:{schema_version:2,content_scope:"public_ordinary_listing_detail",requested_id:"7",item,...envelope},error};
  }};
 return {calls,load:()=>loader(client,ready)("src/entities/listing/api/getListingById.ts").getListingById("7")};
}
const assertPublicRead=f=>assert.deepEqual(f.calls,[{name:"get_public_listing_detail_v1",args:{p_listing_id:"7"}}]);
const proof={format:"selqiro-profile-read-privacy-client-tests-v1",started_at:new Date().toISOString(),cases:[],boundary:"Actual current V2 detail reader, parser and mapper; synthetic read-only Supabase replies. Removed V1 table readers and header callbacks are not part of this suite. The removed V1 My Area callback cases are replaced by its inert server-redirect boundary. No live database or browser/React rendering."};
function scenario(name,body){test(name,async()=>{try{await body();proof.cases.push({name,status:"PASS"});}catch(error){proof.cases.push({name,status:"FAIL",error:error.message});throw error;}});}
scenario("public detail preserves private and business seller presentation through one bounded RPC",async()=>{
 for(const seller_type of ["private","business"]){
  const f=listingFixture({item:publicListing({seller_type})}),result=await f.load();
  assert.equal(result.sellerName,"Public seller");assert.equal(result.sellerSlug,"public-seller");
  assert.equal(result.sellerAvatarUrl,"https://example.invalid/public.webp");assert.equal(result.sellerType,seller_type);
  assert.equal(result.href,"/v2/listing/7");assertPublicRead(f);
 }
});
scenario("absent public seller presentation never falls back to private profile tables",async()=>{
 const f=listingFixture({item:publicListing({seller_name:null,seller_slug:null,seller_avatar_url:null})}),result=await f.load();
 assert.equal(result.id,"7");assert.equal(result.sellerName,"");assert.equal(result.sellerSlug,null);
 assert.equal(result.sellerAvatarUrl,null);assertPublicRead(f);
});
scenario("unavailable public item returns null without owner or profile fallback",async()=>{
 const f=listingFixture({item:null});assert.equal(await f.load(),null);assertPublicRead(f);
});
scenario("public detail transport denial exposes a safe error without private profile retry",async()=>{
 const f=listingFixture({error:{code:"42501",message:"private@example.invalid private database detail"}});
 await assert.rejects(f.load(),error=>error.message==="Kuulutust ei saanud laadida.");assertPublicRead(f);
});
scenario("public detail keeps exact money while exposing no private owner identity or coordinates",async()=>{
 const item=publicListing();item.price.amount="90071992547409.13";
 const f=listingFixture({item}),result=await f.load();assert.equal(result.priceAmount,"90071992547409.13");
 assert.equal(result.currency,"EUR");
 for(const key of ["userId","identityId","rawLocation","listingLat","listingLng"])assert.equal(result[key],null,key);
 for(const key of ["email","owner_email","home_lat","home_lng","active_identity_id","account_state"])assert.equal(Object.hasOwn(result,key),false,key);
 assertPublicRead(f);
});
scenario("private fields in a public response are rejected before reaching presentation",async()=>{
 for(const field of ["email","owner_email","home_lat","home_lng","active_identity_id","account_state"]){
  const f=listingFixture({item:publicListing({[field]:"private value"})});await assert.rejects(f.load());assertPublicRead(f);
 }
});
scenario("another listing or extra envelope fields cannot select a fallback reader",async()=>{
 for(const options of [{envelope:{requested_id:"8"}},{item:publicListing({content_id:"8"})},
  {envelope:{owner_email:"private@example.invalid"}}]){
  const f=listingFixture(options);await assert.rejects(f.load());assertPublicRead(f);
 }
});
scenario("an obsolete public-detail response does not revive V1 table or profile reads",async()=>{
 const f=listingFixture({envelope:{schema_version:1}});await assert.rejects(f.load());assertPublicRead(f);
});
scenario("missing V2 readiness cannot select the retired private-table reader",async()=>{
 const f=listingFixture({ready:false});await assert.rejects(f.load(),/Kuulutuse lugemine pole hetkel saadaval/);
 assert.deepEqual(f.calls,[]);
});
scenario("retired My Area does not load a private-profile callback or a legacy writer",()=>{
 const file="app/my-page/page.tsx",text=source(file);
 assert.doesNotMatch(text,/use client|fetchProfile|supabase|identity_profiles|saveEdit/);
 const calls=[],load=loader({from(){calls.push("table");assert.fail("Retired page accessed a table");},rpc(){calls.push("rpc");assert.fail("Retired page called an RPC");}});
 assert.throws(()=>load(file).default(),error=>error.digest==="NEXT_REDIRECT;replace;/v2/my-area;307;");
 assert.deepEqual(calls,[]);
});

after(()=>{
 const drift=[...sources].filter(([relative,hash])=>sha(fs.readFileSync(path.join(root,relative)))!==hash).map(([relative])=>relative);assert.deepEqual(drift,[]);
 proof.finished_at=new Date().toISOString();proof.status=proof.cases.some(c=>c.status!=="PASS")||drift.length?"FAIL":"PASS";proof.source_drift=drift;proof.sources=Object.fromEntries([...sources].sort());proof.runtime={node:process.version,typescript:ts.version};proof.test_source={path:"tests/profile-read-privacy-callers.test.cjs",sha256:sha(fs.readFileSync(__filename))};
 if(process.env.SELQIRO_PROFILE_READ_CLIENT_PROOF)fs.writeFileSync(process.env.SELQIRO_PROFILE_READ_CLIENT_PROOF,JSON.stringify(proof,null,2)+"\n");
});

"use strict";
/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test harness */
const {test} = require("node:test");
const assert = require("node:assert/strict");
const sharp = require("sharp");
const {loader, project, origin, J, P, I, config, job, jsonResponse} = require("./helpers/jobs-public-loader.cjs");
/* eslint-enable @typescript-eslint/no-require-imports */
const load = loader();
const {GET} = load("app/api/v2/share-image/[kind]/[id]/route.ts");
const {generateShopMetadata, generateOfferMetadata} = load("src/server/sharing/offerMetadata.ts");
const {cardPhotoUrl, readCardPhoto} = load("src/server/sharing/sharePhoto.ts");
const {renderShareCard} = load("src/server/sharing/renderShareCard.ts");
const path = (kind,id) => "/api/v2/share-image/"+kind+"/"+id;
const query = (kind,id,suffix="") => GET(new Request(origin+path(kind,id)+suffix,
  {headers:{cookie:"private=never",authorization:"Bearer login",host:"other.invalid"}}),
  {params:Promise.resolve({kind,id})});
const environment = ["NODE_ENV","NEXT_PUBLIC_SELQIRO_V2_HOSTED_PORTAL","NEXT_PUBLIC_SELQIRO_V2_HOSTED_PREVIEW",
  "NEXT_PUBLIC_SELQIRO_V2_LOCAL_INTEGRATION","NEXT_PUBLIC_SUPABASE_URL","NEXT_PUBLIC_SUPABASE_ANON_KEY"];
function hosted(t,transport) {
  const values = environment.map(key=>process.env[key]);
  t.after(()=>environment.forEach((key,i)=>values[i]===undefined?delete process.env[key]:process.env[key]=values[i]));
  environment.forEach(key=>delete process.env[key]);
  Object.assign(process.env,{NODE_ENV:"production",NEXT_PUBLIC_SELQIRO_V2_HOSTED_PORTAL:"v1",
    NEXT_PUBLIC_SUPABASE_URL:project,NEXT_PUBLIC_SUPABASE_ANON_KEY:config.publicKey});
  return t.mock.method(global,"fetch",transport);
}
const photoResponse = (bytes,type="image/webp")=> new Response(bytes,{headers:{"content-type":type}});
const offer = {title:"Kodu & aed", description:"Näidis", country:"EE", city:"Türi", images:[],
  seller_name:"Avalik pood",seller_slug:"kodu",seller_type:"business"};
const start="2026-10-25T10:00:00Z";
const price={version:1,kind:"fixed",amount:"125000",currency:"EUR",legacy_text:null,legacy_amount:null};
const listing={...offer,content_type:"listing",content_id:"193",price,terms:null,category:null,
  subcategory:null,detail_category:null,condition:null,image_url:"/api/v2/listing-media/"+P+"/0",
  seller_avatar_url:null,created_at:start};
const logo=project+"/storage/v1/object/public/avatars/store.png";
const fixtures = [
  ["listing","193","get_public_listing_detail_v1", {schema_version:2,content_scope:"public_ordinary_listing_detail",
    requested_id:"193",item:{...listing,title_truncated:false,description_truncated:false,images_has_more:false,
      details:[],details_truncated:false,active_until:"2099-12-01T00:00:00Z"}},origin+listing.image_url+"?variant=card"],
  ["service",J,"get_public_service_v1",{...offer,schema_version:1,content_type:"service",
    content_id:J,identity_id:I,category:null,subcategory:null,price_type:"hourly",price_amount:"25.50",currency:"EUR",
    location_label:"Täpne aadress 123",published_at:start,updated_at:start,
    images:[{id:P,url:"/api/v2/service-media/"+P+"/0"}]},origin+"/api/v2/service-media/"+P+"/0?variant=card"],
  ["job",J,"get_public_job_v1",job({employer:{name:"Avalik pood",slug:"kodu",logo_url:logo}}),logo],
  ["shop","kodu","get_public_profile_marketplace_v2",{schema_version:3,content_scope:"public_profile_marketplace",
    seller_slug:"kodu",profile_available:true,store_category_id:null,sort:"newest",
    items:[{...Object.fromEntries(Object.entries(listing).filter(([name])=>!["images","description"].includes(name))),
      offer_type:null,description_preview:"Sisu"}],
    total_count:"1",result_limit:1,result_offset:0,has_more:false,next_offset:null,window_limit_reached:false},
    origin+listing.image_url+"?variant=card"],
];
for (const [kind,id,method,data,image] of fixtures) test(kind+" public RPC → metadata → real 1200×630 PNG with photo → revalidation",async t=>{
  const events=[];
  const imageBytes=await sharp({create:{width:560,height:420,channels:3,background:"#ef0837"}})
    .withMetadata({orientation:1}).toFormat(kind==="job"?"png":"webp").toBuffer();
  const rpc=project+"/rest/v1/rpc/"+method;
  hosted(t,async (url,init)=>{
    const headers=new Headers(init.headers);
    events.push({url,redirect:init.redirect,credentials:init.credentials,cache:init.cache,
      cookie:headers.get("cookie"),authorization:headers.get("authorization")});
    if (url===rpc) return jsonResponse(data);
    return photoResponse(imageBytes,kind==="job"?"image/png":"image/webp");
  });
  const meta=await (kind==="shop"?generateShopMetadata(id):generateOfferMetadata(kind,id));
  const card=origin+path(kind,id);
  assert.equal(meta.openGraph?.images[0].url,card);
  assert.equal(meta.twitter.images[0],card);
  assert.doesNotMatch(JSON.stringify(meta),/other.invalid|never|Täpne aadress|storage\/v1|variant=card/);
  const out=await query(kind,id);
  assert.equal(out.status,200);
  assert.match(out.headers.get("cache-control"),/no-store/);
  assert.equal(out.headers.get("content-type"),"image/png");
  assert.equal(out.headers.get("set-cookie"),null);
  const png=Buffer.from(await out.arrayBuffer());
  assert.equal(png.byteLength,Number(out.headers.get("content-length")));
  const info=await sharp(png).metadata();
  assert.deepEqual([info.width,info.height,info.format,info.exif],[1200,630,"png",undefined]);
  const pixel=await sharp(png).extract({left:880,top:314,width:1,height:1}).removeAlpha().raw().toBuffer();
  assert.ok(pixel[0]>225&&pixel[1]<20&&pixel[2]<70,"photo/logo pixel must reach the final image");
  assert.deepEqual(events.map(e=>e.url),[rpc,rpc,image,rpc]);
  for(const event of events) {
    assert.equal(event.cookie,null); assert.equal(event.credentials,"omit"); assert.equal(event.cache,"no-store");
    assert.equal(event.redirect,"error");
    assert.equal(event.authorization,event.url===image?null:"Bearer "+config.publicKey);
  }
});

test("no work for invalid paths, owner input, custom URL or non-hosted installation",async t=>{
  const fn=hosted(t,async()=>jsonResponse(job()));
  for(const [kind,id,suffix] of [["user",J],["listing","01"],["shop","x/y"],["job",J,"?image=https://other.invalid"],["job","not-an-id"]])
    assert.equal((await query(kind,id,suffix)).status,404);
  delete process.env.NEXT_PUBLIC_SELQIRO_V2_HOSTED_PORTAL;
  assert.equal((await query("job",J)).status,404);
  assert.equal(fn.mock.callCount(),0);
});
for (const next of [null,job({status:"closed"}),job({content:{...job().content,title:"Changed job"}})])
  test("withhold PNG on second read after "+(next?.content.title==="Changed job"?"edit":next?"closure":"disappearance"),async t=>{
    let n=0;
    hosted(t,async()=>jsonResponse(n++?next:job()));
    const out=await query("job",J);assert.equal(n,2);assert.equal(out.status,404);
    assert.equal((await out.arrayBuffer()).byteLength,0);
  });
test("missing profile keeps defaults and cannot expose an image",async t=>{
  hosted(t,async()=>jsonResponse(null));
  assert.deepEqual(await generateShopMetadata("test-shop"),{});
  assert.equal((await query("shop","test-shop")).status,404);
});
test("photo unavailable gives a complete, decodable fallback with no old bytes",async t=>{
  hosted(t,async url=>url===logo?new Response(null,{status:403}):jsonResponse(fixtures[2][3]));
  const out=await query("job",J);
  assert.equal(out.status,200);
  assert.equal((await sharp(Buffer.from(await out.arrayBuffer())).metadata()).width,1200);
});
test("allow only fixed media of matching kinds and unambiguous public object paths",()=>{
  for (const input of ["https://unrelated.invalid/x.png",origin+"/api/v2/listing-owner-media/"+J+"/0",
      logo+"?token=private",logo+"#x",logo+"/../x",logo+"%2fother",logo.replace("/public/","/sign/"),
      origin+"/api/v2/service-media/"+P+"/0",origin+listing.image_url+"?variant=card",null])
    assert.equal(cardPhotoUrl("listing",input),null);
  assert.equal(cardPhotoUrl("shop",origin+"/api/v2/horse-media/"+P+"/0"),origin+"/api/v2/horse-media/"+P+"/0?variant=card");
});
test("redirects, huge images, fake formats, invalid pixels and SVG yield no photo",async()=>{
  for(const reply of [new Response(null,{status:302,headers:{location:"https://other.invalid"}}),
      photoResponse(Buffer.alloc(2*1024*1024+1)),photoResponse(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>'),"image/png"),
      photoResponse(Buffer.from("RIFF1234WEBPinvalid bytes")),photoResponse(Buffer.alloc(32),"image/svg+xml")])
    assert.equal(await readCardPhoto("job",logo,new AbortController().signal,async()=>reply),null);
});
test("long public titles, markup and accented characters stay inside a fixed-size card",async()=>{
  for(const title of ["Pärnu äärelinnas & õunapuuaed","<span size='999999'>Töö</span>","M".repeat(160)]){
    const png=await renderShareCard("listing",{title,price:"9".repeat(155),description:"unused"},null);
    const info=await sharp(png).metadata();assert.deepEqual([info.width,info.height],[1200,630]);
  }
});

// An edge crop can remove the item being sold even though the centre pixel looks right.
for (const [kind,w,h,orientation] of [
  ["listing",768,576,1], ["service",440,820,1], ["shop",1200,400,1],
  ["horse",700,700,1], ["listing",800,440,6], ["listing",600,800,8],
]) test(kind+" preserves all four corners at "+w+"×"+h+" orientation "+orientation,async()=>{
  const flags=["#e00000","#00cf00","#0000db","#e0cd00"];
  const marks=await Promise.all(flags.map(async(color,i)=>({
    input:await sharp({create:{width:64,height:64,channels:3,background:color}}).png().toBuffer(),
    top:i<2 ? 0:h-64,left:i%2 ? w-64:0,
  })));
  const input=await sharp({create:{width:w,height:h,channels:3,background:"#636363"}})
    .composite(marks).withMetadata({orientation}).png().toBuffer();
  const photo=await readCardPhoto(kind,logo,new AbortController().signal,async()=>photoResponse(input,"image/png"));
  assert.ok(photo);
  const {width,height}=await sharp(photo).metadata();
  const aspect=orientation===1?w/h:h/w;
  assert.ok(Math.abs(width/height/aspect-1)<0.01);
  if(kind==="listing") assert.equal(Math.max(width,height),630);
  else assert.ok(width<=700&&height<=566);
  const bytes=await renderShareCard(kind,{title:"Näidispakkumine",region:"Eesti",price:"8 900 €"},photo);
  const area=await sharp(bytes).removeAlpha().raw().toBuffer();
  const left=kind==="listing" ? Math.floor((1200-width)/2)
    : 1168-Math.max(width,478)+Math.floor((Math.max(width,478)-width)/2);
  const top=Math.floor((630-height)/2);
  const corners=orientation===1 ? [0,1,2,3] : orientation===6 ? [2,0,3,1] : [1,3,0,2];
  for(let i=0;i<4;i++){
    const x=left+(i%2?width-7:6),y=top+(i<2?6:height-7);
    const offset=3*(y*1200+x);
    assert.equal("#"+area.subarray(offset,offset+3).toString("hex"),flags[corners[i]]);
  }
  const meta=await sharp(bytes).metadata();
  assert.equal(meta.exif,undefined);assert.equal(meta.orientation,undefined);
});

// Check every pixel, including the edges and any padding behind a non-square photo.
for (const [width,height] of [[960,540],[540,960],[720,720]]) {
  test("listing "+width+"×"+height+" fills the centred square with just the photo",async()=>{
    const input=await sharp({create:{width,height,channels:3,background:"#00ff00"}}).png().toBuffer();
    const photo=await readCardPhoto("listing",logo,new AbortController().signal,async()=>photoResponse(input,"image/png"));
    assert.ok(photo);
    const expected=Buffer.alloc(630*630*3,Buffer.from([0,255,0]));
    const details={title:"Jalgratas",price:"250 €",region:"Eesti"};
    for (const preview of [details,{title:"Õunapuu & õunad ".repeat(10),price:"1 250 € kuus",region:"Pärnu piirkond"}]) {
      const card=await renderShareCard("listing",preview,photo);
      const square=await sharp(card).extract({left:285,top:0,width:630,height:630}).removeAlpha().raw().toBuffer();
      assert.ok(square.equals(expected),"the centre crop must contain only the supplied photo colour");
    }
  });
}

test("the wide listing card still shows the title on the left and price on the right",async()=>{
  const photo=await sharp({create:{width:630,height:630,channels:3,background:"#426371"}}).png().toBuffer();
  const preview={title:"Jalgratas",price:"250 €",region:"Eesti"};
  const panel=(card,left)=>sharp(card).extract({left,top:0,width:285,height:630}).raw().toBuffer();
  const original=await renderShareCard("listing",preview,photo);
  const renamed=await renderShareCard("listing",{...preview,title:"Paat"},photo);
  const repriced=await renderShareCard("listing",{...preview,price:"375 €"},photo);
  assert.ok(!(await panel(original,0)).equals(await panel(renamed,0)),"missing title");
  assert.ok(!(await panel(original,915)).equals(await panel(repriced,915)),"missing price");
});

// An inconsistent old cover field must never override the first public gallery photo.
const gallery = [
  {id:I, medium_url:"/api/v2/listing-media/"+I+"/2", original_url:null, thumb_url:null, is_primary:false, sort_order:2},
  {id:J, medium_url:"/api/v2/listing-media/"+J+"/0", original_url:null, thumb_url:null, is_primary:true, sort_order:0},
];
const publicListing = images => ({...fixtures[0][3],item:{...fixtures[0][3].item,images}});
test("the listing URL points to a card with the first gallery photo and follows a later reorder",async t=>{
  const data=publicListing([...gallery]);
  const seen=[];
  const samples=await Promise.all(["#d20a0a","#0a0ad2"].map(background=>
    sharp({create:{width:640,height:480,channels:3,background}}).png().toBuffer()));
  hosted(t,async url=>{
    if(url===project+"/rest/v1/rpc/get_public_listing_detail_v1") return jsonResponse(data);
    seen.push(url);
    const index=gallery.findIndex(row=>url===origin+row.medium_url+"?variant=card");
    return photoResponse(samples[index],"image/png");
  });
  const meta=await generateOfferMetadata("listing","193");
  assert.equal(meta.openGraph.url,origin+"/v2/listing/193");
  assert.equal(meta.openGraph.images[0].url,origin+path("listing","193"));
  assert.equal(meta.twitter.images[0],meta.openGraph.images[0].url);
  for(const color of [[210,10,10],[10,10,210]]) {
    const out=await query("listing","193");
    assert.equal(out.status,200);
    const rgb=await sharp(Buffer.from(await out.arrayBuffer())).extract({left:880,top:314,width:1,height:1})
      .removeAlpha().raw().toBuffer();
    assert.deepEqual([...rgb],color);
    data.item.images.reverse();
  }
  assert.deepEqual(seen,gallery.map(row=>origin+row.medium_url+"?variant=card"));
});

test("reordering photos during card generation withholds the stale image",async t=>{
  let reads=0;
  hosted(t,async url=>{
    if(url===project+"/rest/v1/rpc/get_public_listing_detail_v1")
      return jsonResponse(publicListing(++reads===1?gallery:[...gallery].reverse()));
    return photoResponse(await sharp({create:{width:100,height:100,channels:3,background:"#987654"}}).png().toBuffer(),"image/png");
  });
  const out=await query("listing","193");
  assert.equal(reads,2);
  assert.equal(out.status,404);
  assert.equal(out.body,null);
});

test("a price change while the preview renders withholds the previous amount",async t=>{
  let reads=0;
  hosted(t,async url=>{
    if(url===project+"/rest/v1/rpc/get_public_listing_detail_v1") {
      const row=publicListing([]);
      row.item.price={...price,amount:++reads===1?"850":"950"};
      return jsonResponse(row);
    }
    return new Response(null,{status:404});
  });
  const result=await query("listing","193");
  assert.equal(reads,2);
  assert.equal(result.status,404);
  assert.equal(result.body,null);
});

test("wrapping a listing budget preserves the last digit of every group and the full rental unit",async()=>{
  const photo=await sharp({create:{width:630,height:630,channels:3,background:"#fefefe"}}).png().toBuffer();
  const panel=async price=>{
    const bytes=await renderShareCard("listing",{title:"Näide",price},photo);
    return sharp(bytes).extract({left:915,top:140,width:285,height:350}).removeAlpha().raw().toBuffer();
  };
  const expected=await panel("Eelarve kuni 290 000 €");
  for (const price of ["Eelarve kuni 291 000 €","Eelarve kuni 290 001 €","Eelarve kuni 290 000 USD"]) {
    assert.ok(!expected.equals(await panel(price)),"a digit or currency disappeared from "+price);
  }
  assert.ok(!(await panel("400 000 € nädalas")).equals(await panel("400 000 € aastas")));
});

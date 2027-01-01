import { createRequire } from "node:module";
import assert from "node:assert/strict";
import { narrow } from "./narrow.mjs";
import { readFileSync } from "node:fs";
import { withDatabase, fixture, seed, asUser, ids } from "../saved-listings-db/fixture.mjs";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const { origin, project, jwt } = require("../helpers/jobs-public-loader.cjs");
const media = "/api/v2/listing-media/" + ids.otherIdentity + "/0";
const image = process.env.LOCAL_SAVE_PHOTO ? readFileSync(process.env.LOCAL_SAVE_PHOTO) : null;
const shot = process.env.SAVED_QA;
const listing = "/v2/listing/206", area = "/v2/my-area";
import setup from "./app.mjs";
const account = {id:ids.user,role:"authenticated",aud:"authenticated"};
const token = jwt("authenticated");
const session = {access_token:token,refresh_token:"synthetic",expires_in:3600,expires_at:4102444800,token_type:"bearer",user:account};
const key = "sb-"+new URL(project).hostname.split(".")[0]+"-auth-token";

await withDatabase(async ({db,connect})=>{
  await fixture(db);
  await seed(db);
  const viewer = await connect();
  await asUser(viewer,ids.user);
  await db.query("INSERT INTO public.listing_images(id,listing_id,medium_url,thumb_url,original_url,is_primary,sort_order) VALUES ($1,206,$2,$2,$2,true,0)",[ids.thirdIdentity,media]);
  const detail = async () => (await viewer.query("SELECT public.get_public_listing_detail_v1('206') AS detail")).rows[0].detail;
  const record=await detail();
  const hosted = await setup(record);
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,chromiumSandbox:true,headless:true});
  const errors = [], writes = [];
  let active = ids.identity, loseReply = false, failRead = false;
  const rpc = async (params) => {
    const {p_user_id:user,p_identity_id:identity,p_action:action,p_listing_id:id,p_cursor:cursor} = params;
    if (["save","remove"].includes(action)) writes.push(action);
    return (await viewer.query("SELECT public.saved_listings_v1($1,$2,$3,$4,$5) AS result",[user,identity,action,id,cursor])).rows[0].result;
  };
  async function device(width,guest=false) {
    const mobile=width<700;
    const reads={status:0,list:0};
    const context=await browser.newContext({hasTouch:mobile,isMobile:mobile,locale:"et-EE",serviceWorkers:"block",
      viewport:{width,height:mobile?844:920},storageState:{cookies:[],origins:guest?[]:[{origin,localStorage:[{name:key,value:JSON.stringify(session)}]}]}});
    const page=await context.newPage();
    page.setDefaultTimeout(7500);
    page.on("pageerror",err=>errors.push(err.message.slice(0,140)));
    await context.route("**/*",async route=>{
      const req=route.request(), url=new URL(req.url()), path=url.pathname;
      const cors={"access-control-allow-origin":origin,"access-control-allow-headers":"*","access-control-allow-methods":"GET,POST,OPTIONS"};
      const respond=(json,status=200)=>route.fulfill({json,status,headers:cors});
      if(req.method()==="OPTIONS") return route.fulfill({status:204,headers:cors});
      if(url.origin===origin && path===media) return route.fulfill(image?{contentType:"image/webp",body:image}:
        {contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480"><rect width="640" height="480" fill="#08755c"/></svg>'});
      if(url.origin===origin && req.method()==="GET" && ([listing,area].includes(path)||path.startsWith("/_next/static/"))){
        const headers = Object.fromEntries(Object.entries(req.headers()).filter(([k])=>k==="rsc"||k.startsWith("next-")));
        const result=await hosted.fetch(hosted.url+path+url.search,{headers,redirect:"error"});
        return route.fulfill({status:result.status,contentType:result.headers.get("content-type")||"text/plain",body:Buffer.from(await result.arrayBuffer())});
      }
      if(url.origin!==project) return respond({},404);
      if(path==="/auth/v1/user") return respond(account);
      if(path==="/rest/v1/profiles") return respond([{id:ids.user,language:"et",active_identity_id:active}]);
      const name=path.split("/").at(-1);
      const identities=[{id:ids.identity,type:"private",display_name:"Test A",slug:"buyer"},
        {id:ids.business,type:"business",display_name:"Test B",slug:"company"}];
      if(name==="get_my_identities") return respond(identities);
      if(name==="get_my_active_identity_profile") return respond([{identity_id:active,...identities.find(i=>i.id===active)}]);
      if(name==="get_public_listing_detail_v1") return respond(await detail());
      if(name==="saved_listings_v1"){
        if(guest || req.method()!=="POST" || req.headers().authorization!=="Bearer "+token) {
          errors.push("session mismatch"); return respond({},403);
        }
        const body = req.postDataJSON();
        if(body.p_action==="status" && ++reads.status===1 && width===1366) return route.abort("failed");
        if(body.p_action==="list" && ++reads.list===1 && width===390) return respond({},503);
        if(failRead && body.p_action==="list"){return respond({},503);}
        try {
          const result = await rpc(body);
          if(loseReply && body.p_action==="save"){loseReply=false;return route.abort("failed");}
          return respond(result);
        }catch(e){errors.push(e.message);return respond({},400);}
      }
      return respond([],200);
    });
    const go=async path=>page.goto(origin+path,{waitUntil:"domcontentloaded"});
    const press=async loc=>mobile?loc.tap():loc.click();
    return {page,go,press,context,reads};
  }
  const both = (page,state) => page.waitForFunction(value=>document.querySelectorAll('button[aria-pressed="'+value+'"][aria-label="'+
    (value==="true"?"Eemalda salvestatutest":"Salvesta kuulutus")+'"]:enabled').length===2,String(state));
  const panel = p=>p.locator("#my-area-saved");
  const row=p=>panel(p).locator('li a[href="'+listing+'"]');
  const empty = p=>panel(p).getByText(/Siin pole veel salvestatud/).waitFor();
  const imageReady=async p=>{
    await row(p).waitFor();
    await row(p).scrollIntoViewIfNeeded();
    await p.waitForFunction(()=>document.querySelector("#my-area-saved li img")?.naturalWidth>0);
    assert.ok((await row(p).innerText()).includes(record.item.title));
    assert.match(await row(p).innerText(),/8\s?900\s*€/);
    assert.ok(await panel(p).locator("time").getAttribute("datetime"));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  };
  const capture=async (p,name)=>{
    if(!shot)return;
    const loc=panel(p);
    await loc.screenshot({path:shot+"/"+name+".png"});
  };
  let target;
  try {
    const desk=await device(1366), phone=await device(390);
    target=desk.page;
    await desk.go(listing);
    await both(desk.page,false);
    assert.equal(desk.reads.status,2);
    assert.deepEqual(writes,[]);
    console.log("PASS first desktop status network error, automatic recovery in two reads, no write");
    console.log("PASS desktop initial status");
    await desk.press(desk.page.getByRole("button",{name:"Salvesta kuulutus",exact:true}).nth(1));
    await both(desk.page,true);
    assert.deepEqual(writes,["save"]);
    console.log("PASS save and synchronized controls");
    target=phone.page;
    await phone.go(area);
    await phone.press(phone.page.getByRole("link",{name:"Salvestatud",exact:true}).filter({visible:true}).first());
    await imageReady(phone.page);
    assert.equal(phone.reads.list,2);
    assert.deepEqual(writes,["save"]);
    assert.equal(await row(phone.page).count(),1);
    console.log("PASS first phone list HTTP 503, automatic recovery in two reads, no extra write");
    await capture(phone.page,"phone");
    console.log("PASS phone sees desktop save, date, photo and price");
    await phone.press(row(phone.page));
    await both(phone.page,true);
    await phone.press(phone.page.getByRole("button",{name:"Eemalda salvestatutest"}).first());
    await both(phone.page,false);
    target=desk.page;
    await desk.go(area+"#my-area-saved");
    await empty(desk.page);
    console.log("PASS mobile heart removes, desktop empty");
    target=phone.page;
    loseReply=true;
    await phone.press(phone.page.getByRole("button",{name:"Salvesta kuulutus"}).first());
    await both(phone.page,true);
    assert.deepEqual(writes,["save","remove","save"]);
    console.log("PASS lost write response read back, no double submit");
    await phone.press(phone.page.getByRole("link",{name:"Vaata salvestatud kuulutusi"}));
    await imageReady(phone.page);
    target=desk.page;
    await desk.go(area);
    await desk.press(desk.page.getByRole("link",{name:"Salvestatud",exact:true}).filter({visible:true}).first());
    await imageReady(desk.page);
    await capture(desk.page,"computer");
    console.log("PASS direct link and desktop navigation");
    // Reloading a deep link used to leave its fragment in the router cache.
    // Opening the item and returning must still expand the list only once.
    for (const screen of [desk, phone]) {
      target=screen.page;
      const before=writes.length;
      await screen.go(area+"#my-area-saved");
      await imageReady(target);
      await target.reload({waitUntil:"domcontentloaded"});
      await imageReady(target);
      for (let visit=0;visit<2;visit++) {
        await screen.press(row(target));
        await both(target,true);
        await screen.press(target.getByRole("link",{name:"Vaata salvestatud kuulutusi"}));
        await panel(target).waitFor();
        assert.equal(target.url(),origin+area+"#my-area-saved");
        await imageReady(target);
        assert.equal(await row(target).count(),1);
      }
      assert.equal(writes.length,before);
      console.log("PASS repeated saved link after reload, width",target.viewportSize().width);
    }
    target=desk.page;
    const switchProfile=async identity=>{
      await db.query("UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2",[identity,ids.user]);
      active=identity;
      await desk.page.evaluate(()=>window.dispatchEvent(new Event("selqiro:active-identity-changed")));
    };
    await switchProfile(ids.business);
    await empty(desk.page);
    await switchProfile(ids.identity);
    await imageReady(desk.page);
    console.log("PASS switch A → B → A");
    failRead=true;
    await desk.page.reload({waitUntil:"domcontentloaded"});
    await panel(desk.page).getByRole("alert").waitFor();
    failRead=false;
    await desk.press(panel(desk.page).getByRole("button",{name:"Proovi uuesti"}));
    await imageReady(desk.page);
    await desk.press(panel(desk.page).getByRole("button",{name:/^Eemalda /}));
    await empty(desk.page);
    console.log("PASS read failure, retry, remove in My Area");
    await desk.go(listing);
    await both(desk.page,false);
    await desk.press(desk.page.getByRole("button",{name:"Salvesta kuulutus"}).first());
    await both(desk.page,true);
    await db.query("UPDATE public.listings SET status='sold' WHERE id=206");
    target=phone.page;
    await phone.press(phone.page.getByRole("link",{name:"Salvestatud",exact:true}).filter({visible:true}).first());
    await empty(phone.page);
    await db.query("UPDATE public.listings SET status='active' WHERE id=206");
    await phone.go(listing);
    await both(phone.page,false);
    console.log("PASS sold listing disappears and does not return on renewal");
    const guest=await device(320,true);
    target=guest.page;
    await guest.go(listing);
    const login=guest.page.getByRole("link",{name:"Sign in to save"});
    await login.first().waitFor();
    assert.equal(await login.count(),2);
    assert.equal(await login.first().getAttribute("href"),"/auth?next=%2Fv2%2Flisting%2F206");
    assert.ok(await guest.page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
    console.log("PASS guest sign-in and return path at 320px");
    await narrow({db,device,ids,rpc,area,panel});
    assert.deepEqual(errors,[]);
  } catch(e) {
    if(target) console.error("Page",target.url(),(await target.locator("body").innerText()).slice(0,900),errors);
    throw e;
  } finally {await browser.close(); await hosted.close();}
  console.log("PASS browser workflow complete");
}).catch(error=>{console.error(error);process.exitCode=1;});

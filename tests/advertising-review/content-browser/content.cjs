/* eslint-disable @typescript-eslint/no-require-imports */
const assert=require('node:assert/strict');
const path=require('node:path');
const {createHash}=require('node:crypto');
const f=require('../fixtures.cjs');

const headline='Näidispakkumine', description='Kaardi lisakirjeldus 314159.';
const translations={
  et:{preview:'Eelvaade',open:'Vaata reklaam üle',alt:'Pildi kirjeldus ekraanilugejale',
    content:'Kontrolli saadetud tekst',radius:'Kuni 25 km',phone:'Telefon'},
  en:{preview:'Preview',open:'Review advertisement',alt:'Image description for screen readers',
    content:'Text submitted for review',radius:'Up to 25 km',phone:'Phone'},
};

// The owner loads a saved banner with its original private card text. Only
// legacy admin responses include that text when the banner is active.
function scenario(photoBytes,variant,errors){
  const review=f.review({communicationLanguage:'et'}),record=f.record();
  const data=JSON.parse(f.fields({headline,description:variant==='filtered'?'':description,scope:'local',centerId:f.V}));
  if(variant==='card')data.presentation.format='card';
  record.draft.fields=JSON.stringify(data);
  record.draft.photo=f.photo({width:800,height:160,byteLength:photoBytes.length,
    sha256:createHash('sha256').update(photoBytes).digest('hex')});
  const binding={reviewId:review.id,reviewVersion:review.version,configured:false};
  const item={review,identityId:f.I,advertiserName:data.fields.advertiserName,countryCode:'EE',surface:'services',scope:'local'};
  const center={id:f.V,location:{country_code:'EE',country_name:'Estonia',place_name:'Näidislinn',
    region_name:'',latitude:59,longitude:25,precision:'locality',source:'geoapify',source_id:'example',source_kind:'city'}};
  const replies=new Map([
    ['drafts/owner-read',{record}],['drafts/owner-photo',photoBytes],
    ['review/owner-read',{currentRevision:record.revision,review:null}],
    ['review/admin-list',{items:[item],nextCursor:null}],
    ['review/admin-detail',{review,identityId:item.identityId,record}],
    ['review/admin-photo',photoBytes],
    ['review-ai/read',{...binding,analysis:null,composition:null}],
    ['link-safety/admin-read',{...binding,draftRevision:record.revision,check:null,scope:'submitted_url_only',publishable:false}],
  ]);
  return {handle(req,res){
    req.resume();
    const key=req.url.replace(/^\/api\/v2\/advertising-/,'');
    const data=req.method==='GET' && req.url==='/api/discovery/locations?country=EE&center='+center.id
      ? {center}:req.method==='POST' && replies.get(key);
    if(!data){errors.push('Unexpected request '+key);return res.writeHead(400).end();}
    if(Buffer.isBuffer(data))return res.writeHead(200,{'Content-Type':'image/webp'}).end(data);
    return res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(data));
  }};
}

async function checkContent({browser,options,lang,assets,localServer,output}){
  const {width}=options.viewport,t=translations[lang],errors=[];
  const result={width,lang,scenarios:[]};
  for(const variant of ['owner','legacy','filtered','card']){
    const server=localServer(assets,scenario(assets.photo,variant,errors));
    await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
    const origin='http://127.0.0.1:'+server.address().port;
    const context=await browser.newContext({...options,serviceWorkers:'block',reducedMotion:'reduce'});
    try {
      const page=await context.newPage();
      page.setDefaultTimeout(9000);
      page.on('pageerror',error=>errors.push(error.message));
      page.on('request',req=>{
        const url=new URL(req.url());
        if(!['blob:','data:'].includes(url.protocol)&&url.origin!==origin)errors.push('Unexpected external request');
      });
      const owner=variant==='owner',card=variant==='card';
      const activate=el=>options.hasTouch?el.tap():el.click();
      const button=name=>page.getByRole('button',{name,exact:true});
      const preview=page.getByRole('region',{name:t.preview,exact:true});
      const text=(root,value)=>root.getByText(value,{exact:true}).waitFor();
      await page.goto(origin+(owner?'/owner':'/admin')+'#'+lang);
      if(!owner)await activate(button(t.open));
      await preview.locator('img[src^="blob:"]').evaluate(image=>image.decode());
      assert.equal(await preview.locator('a').count(),0);
      if(!owner){
        const detail=page.locator('section[aria-labelledby="advertising-review-detail"]');
        await text(detail,card?t.content:t.alt);
        await text(detail,'Näidislinn · '+t.radius);
        const info=detail.locator('section').filter({has:page.getByText(card?t.content:t.alt,{exact:true})});
        await text(info,headline);
        if(card)await text(info,description);
        else assert(!(await detail.textContent()).includes(description),'Private card description leaked to banner review');
      }
      for(const mobile of [false,true]){
        if(mobile){
          await activate(button(t.phone));
          assert.equal(await button(t.phone).getAttribute('aria-pressed'),'true');
        }
        if(card){
          await text(preview.locator('article'),description);
          await text(preview.locator('article'),headline);
        } else {
          const caption=preview.locator('figcaption .sr-only');
          await caption.waitFor({state:'attached'});
          assert.equal(await caption.textContent(),headline);
          assert.equal((await preview.textContent()).split(headline).length,2);
          assert(!(await preview.textContent()).includes(description));
        }
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      }
      if(owner){
        const radio=format=>page.locator('form input[type=radio][value="'+format+'"]');
        for(const format of ['card','banner','card']){
          await activate(radio(format));
          const field=page.locator('form textarea[name=description]');
          if(format==='card'){
            await text(preview.locator('article'),description);
            assert.equal(await field.inputValue(),description);
          } else {
            await preview.locator('figure').waitFor();
            assert.equal(await field.count(),0);
            assert(!(await preview.textContent()).includes(description));
          }
        }
      } else if(lang==='et' && variant!=='filtered'){
        await page.locator('section[aria-labelledby="advertising-review-detail"]').screenshot({
          path:path.join(output,width+'-'+variant+'.png'),animations:'disabled'});
      }
      result.scenarios.push(variant);
    } finally {
      await context.close();
      server.closeAllConnections();
      await new Promise(ok=>server.close(ok));
    }
  }
  assert.deepEqual(errors,[]);
  return result;
}
module.exports={checkContent,scenario};

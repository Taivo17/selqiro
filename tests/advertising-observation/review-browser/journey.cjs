/* eslint-disable @typescript-eslint/no-require-imports */
const assert=require('node:assert/strict');

async function compose(page,photo,activate) {
  const button=(root,name)=>root.getByRole('button',{name,exact:true});
  const form=page.locator('form');
  const review=form.locator('section[aria-labelledby="advertising-owner-review-heading"]');
  const submit=button(review,'Saada kontrolli');
  const preview=page.getByRole('region',{name:'Eelvaade',exact:true});
  const title='Jalgrataste talvine hooldus';
  await page.getByRole('heading',{name:'Reklaami koostamine',exact:true}).waitFor();
  await form.getByText('Mustandit ei ole veel salvestatud.',{exact:true}).waitFor();
  await activate(form.getByRole('radio',{name:/^Pilt ja tekst/}));
  await form.getByLabel('Reklaamija nimi',{exact:true}).fill('Näidistöökoda');
  await form.getByLabel('Pealkiri',{exact:true}).fill(title);
  await form.getByLabel('Lühikirjeldus',{exact:true}).fill('Broneeri sobiv hooldusaeg.');
  await form.getByLabel('Sihtlink',{exact:true}).fill('https://example.com/hooldus/');
  await form.getByLabel('Sihtriik',{exact:true}).selectOption('EE');
  await form.getByLabel('Näitamise leht',{exact:true}).selectOption('services');
  assert(await form.getByRole('radio',{name:'Kogu riik',exact:true}).isChecked());
  await form.locator('input[type="file"][aria-label="Vali pilt"]').setInputFiles(photo);
  await button(form,'Eemalda pilt').waitFor();
  await activate(button(form,'Vaata eelvaadet'));
  await preview.getByText('Mustandi eelvaade · avaldamata',{exact:true}).waitFor();
  await preview.getByRole('heading',{name:title,exact:true}).waitFor();
  assert.equal(await preview.locator('a').count(),0);
  for(const mode of ['Arvuti','Telefon']){
    const option=button(preview,mode);
    if(await option.getAttribute('aria-pressed')!=='true')await activate(option);
    assert.equal(await option.getAttribute('aria-pressed'),'true');
    const img=preview.locator('article img[src^="blob:"]');
    await img.waitFor();
    await img.evaluate(image=>image.decode());
  }
  assert(await submit.isDisabled(),'An unsaved draft must not be submitted');
  await activate(button(form,'Salvesta mustand'));
  await form.getByText(/^Salvestatud sinu kontole ·/).waitFor();
  await review.getByText('Kontrolli saatmata',{exact:true}).waitFor();
  await activate(submit);
  await review.getByText('Kontrollimisel',{exact:true}).waitFor();
  assert.equal(await submit.count(),0);
}

const path=require('node:path');
const {createScenario}=require('./journeyServer.cjs');

async function runJourney({browser,profile,assets,localServer,output}) {
  const {name,options}=profile;
  const {width}=options.viewport;
  const scenario=createScenario({drop:width===320?'body':width===390?'headers':null});
  const server=localServer(assets,scenario);
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const contexts=[],errors=[];
  async function visit(role){
    const context=await browser.newContext({...options,locale:'et-EE',timezoneId:'Europe/Tallinn',serviceWorkers:'block'});
    contexts.push(context);
    const page=await context.newPage();
    page.setDefaultTimeout(11000);
    page.on('pageerror',err=>errors.push(err.message));
    page.on('request',req=>{
      const url=new URL(req.url());
      if(!['blob:','data:'].includes(url.protocol) && url.origin!==origin)errors.push('unexpected external request');
    });
    if(role==='admin')await page.addInitScript(()=>{
      const send=window.fetch.bind(window);
      window.decisionAttempts=0;
      window.fetch=(input,init)=>{
        if(String(input).endsWith('/advertising-review/admin-decide'))window.decisionAttempts++;
        return send(input,init);
      };
    });
    await page.goto(origin+'/'+role);
    return page;
  }
  const button=(root,name)=>root.getByRole('button',{name,exact:true});
  const activate=control=>options.isMobile?control.tap():control.click();
  const text=(root,value)=>root.getByText(value,{exact:true}).waitFor();
  const shot=async(page,stage)=>{
    const size=await page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth}));
    await page.screenshot({fullPage:true,scale:'css',path:path.join(output,width+'-journey-'+stage+'.png')});
    assert(size.page<=width+1 && size.viewport===width,'horizontal overflow: '+stage+' '+JSON.stringify(size));
  };
  let current;
  try {
    const owner=current=await visit('owner');
    const review=owner.locator('section[aria-labelledby="advertising-owner-review-heading"]');
    await compose(owner,{name:'tookoda.webp',mimeType:'image/webp',buffer:assets.photo},activate);
    await text(review,'Sihtlingi turvakontroll pole praegu saadaval.');
    await shot(owner,'submitted');

    const admin=current=await visit('admin');
    await activate(button(admin,'Vaata reklaam üle'));
    await text(admin,'Kontrollimisel');
    await text(admin,'Sihtlingi turvakontroll pole praegu saadaval.');
    const preview=admin.getByRole('region',{name:'Eelvaade',exact:true});
    await text(preview,'Jalgrataste talvine hooldus');
    await text(preview,'Näidistöökoda');
    assert.equal(await preview.locator('a').count(),0);
    for(const mode of ['Telefon','Arvuti']){
      const option=button(preview,mode);
      if(await option.getAttribute('aria-pressed')!=='true')await activate(option);
      assert.equal(await option.getAttribute('aria-pressed'),'true');
      const img=preview.locator('article img[src^="blob:"]');
      await img.waitFor();
      await img.evaluate(image=>image.decode());
    }
    await shot(admin,'pending');
    await activate(button(admin,'Kiida sisu heaks'));
    await text(admin,'Sisu heaks kiidetud');
    await text(admin,'Sellel lehel ei ole kontrolli ootavaid reklaame.');
    assert.equal(await button(admin,'Kiida sisu heaks').count(),0);
    await text(admin,'Sihtlingi turvakontroll pole praegu saadaval.');
    await shot(admin,'approved');

    current=owner;
    await owner.bringToFront();
    await activate(button(review,'Värskenda olekut'));
    await text(review,'Sisu heaks kiidetud');
    await owner.reload();
    await text(review,'Sisu heaks kiidetud');
    await text(review,'Sihtlingi turvakontroll pole praegu saadaval.');
    await text(review,'Sisu heakskiit ja sihtlingi kontroll ei avalda reklaami.');
    await text(review,'Ülevaatus ei kuluta Energiat ega alusta tasulist reklaamiperioodi.');
    assert.equal(await button(review,'Saada kontrolli').count(),0);
    assert.equal(await owner.getByLabel('Pealkiri',{exact:true}).inputValue(),'Jalgrataste talvine hooldus');
    await owner.locator('article img[src^="blob:"]').evaluate(image=>image.decode());
    await shot(owner,'readback');
    assert.deepEqual(errors,[]);
    const attempts=await admin.evaluate(()=>window.decisionAttempts);
    assert.equal(attempts,1,'one decision fetch per approval');
    const result={attempts,...scenario.verify()};
    assert(result.approvedVersionMatches);
    console.log('JOURNEY PASS',name,JSON.stringify(result));
    return {name,width,...result};
  } catch(error) {
    console.error(name,scenario.calls,errors);
    if(current){
      await shot(current,'failure').catch(()=>{});
      console.error((await current.locator('body').innerText().catch(()=>'')).slice(-2000));
    }
    throw error;
  } finally {
    for(const context of contexts)await context.close();
    server.close();
    server.closeAllConnections();
  }
}
module.exports={runJourney};

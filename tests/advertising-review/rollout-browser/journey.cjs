/* eslint-disable @typescript-eslint/no-require-imports */
const assert=require('node:assert/strict');

async function compose(page,photo,activate) {
  const button=(root,name)=>root.getByRole('button',{name,exact:true});
  const form=page.locator('form');
  const review=form.locator('section[aria-labelledby="advertising-owner-review-heading"]');
  const submit=button(review,'Saada kontrolli');
  const preview=previewOf(page);
  const title='Jalgrataste talvine hooldus';
  await page.getByRole('heading',{name:'Reklaami koostamine',exact:true}).waitFor();
  await form.getByText('Mustandit ei ole veel salvestatud.',{exact:true}).waitFor();
  await activate(form.getByRole('radio',{name:/^Pilt ja tekst/}));
  await form.getByLabel('Reklaamija nimi',{exact:true}).fill('Näidistöökoda');
  await form.getByLabel('Pealkiri',{exact:true}).fill(title);
  await form.getByLabel('Lühikirjeldus',{exact:true}).fill(original);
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
    await decode(page);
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

const original='Broneeri sobiv hooldusaeg.';
const change={reason:'Palun täpsusta, kui kaua hooldus kestab.',description:'Hooldus kestab 60 minutit.'};
const previewOf=page=>page.getByRole('region',{name:'Eelvaade',exact:true});
const decode=async page=>{
  const image=previewOf(page).locator('article img[src^="blob:"]');
  await image.waitFor();
  await image.evaluate(img=>img.decode());
};

async function runJourney({browser,profile,assets,localServer,output,revise=false}) {
  const {name,options}=profile;
  const {width}=options.viewport;
  const scenario=createScenario({correction:revise?change:null,drop:width===320?'body':width===390?'headers':null});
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
    await page.screenshot({fullPage:true,scale:'css',path:path.join(output,width+(revise?'-correction-':'-journey-')+stage+'.png')});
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
    const queue=admin.getByRole('region',{name:'Ootavad ülevaatust',exact:true});
    const detail=admin.getByRole('region',{name:'Kontrolli saadetud versioon',exact:true});
    const preview=previewOf(admin);
    const reason=detail.getByLabel('Parandamiseks saatmise põhjus',{exact:true});
    const sendBack=button(detail,'Saada parandamiseks');
    const submit=button(review,'Saada kontrolli');
    const description=owner.getByLabel('Lühikirjeldus',{exact:true});
    const empty='Sellel lehel ei ole kontrolli ootavaid reklaame.';
    const absent=async(root,value)=>assert.equal(await root.getByText(value,{exact:true}).count(),0,value);
    async function openSubmission(expected){
      const open=button(queue,'Vaata reklaam üle');
      await open.waitFor();
      assert.equal(await open.count(),1);
      await activate(open);
      await text(detail,'Kontrollimisel');
      await text(detail,'Sihtlingi turvakontroll pole praegu saadaval.');
      await text(preview,'Jalgrataste talvine hooldus');
      await text(preview,'Näidistöökoda');
      assert.equal(await preview.locator('a').count(),0);
      assert.equal(await reason.inputValue(),'');
      assert(await sendBack.isDisabled());
      await absent(detail,change.reason);
      for(const mode of ['Telefon','Arvuti']){
        const option=button(preview,mode);
        if(await option.getAttribute('aria-pressed')!=='true')await activate(option);
        assert.equal(await option.getAttribute('aria-pressed'),'true');
        await text(preview,expected);
        await decode(admin);
      }
    }
    await openSubmission(original);
    await shot(admin,'pending');
    if(revise){
      await reason.fill('Täpsusta');
      assert(await sendBack.isDisabled(),'short reasons must not enable a decision');
      await reason.fill(change.reason);
      await activate(sendBack);
      await text(detail,'Vajab parandamist');
      await text(detail,change.reason);
      await text(queue,empty);
      assert.equal(await sendBack.count(),0);
      assert.equal(await button(detail,'Kiida sisu heaks').count(),0);
      await decode(admin);
      await shot(admin,'returned');

      current=owner;
      await owner.bringToFront();
      await activate(button(review,'Värskenda olekut'));
      await text(review,'Vajab parandamist');
      await text(review,change.reason);
      await owner.reload();
      await text(review,'Vajab parandamist');
      await text(review,'Ülevaataja põhjendus');
      await text(review,change.reason);
      assert.equal(await submit.count(),0);
      assert.equal(await description.inputValue(),original);
      await decode(owner);
      await shot(owner,'reason');

      // Keep another view of the same draft open while its owner saves a correction.
      const savedEt='Muudatused on salvestatud. Saada uus versioon kontrolli.';
      const savedEn='Your changes have been saved. Send the new version for review.';
      const english=current=await visit('owner#en');
      const enReview=english.getByRole('region',{name:'Advertisement review',exact:true});
      const enSubmit=button(enReview,'Send for review');
      await text(enReview,'Changes needed');
      await absent(enReview,savedEn);
      current=owner;
      await owner.bringToFront();
      await description.fill(change.description);
      await text(review,'Muudatused kontrolli saatmata');
      assert(await submit.isDisabled(),'unsaved changes cannot be submitted');
      await absent(review,savedEt);
      await text(previewOf(owner),change.description);
      await activate(button(owner,'Salvesta mustand'));
      await text(review,'Vajab uut kontrolli');
      await absent(review,change.reason);
      await text(review,savedEt);
      assert(await button(owner,'Salvesta mustand').isDisabled());
      assert(await submit.isEnabled());
      await shot(owner,'saved');

      current=english;
      await english.bringToFront();
      await activate(button(enReview,'Refresh status'));
      const reload=button(enReview,'Load saved draft');
      await reload.waitFor();
      await absent(enReview,savedEn);
      assert(await enSubmit.isDisabled());
      await activate(reload);
      await text(enReview,savedEn);
      assert(await button(english,'Save draft').isDisabled());
      assert(await enSubmit.isEnabled());
      const enDescription=english.getByLabel('Short description',{exact:true});
      assert.equal(await enDescription.inputValue(),change.description);
      await shot(english,'saved-en');
      await enDescription.fill(original);
      await text(enReview,'Changes not submitted');
      await absent(enReview,savedEn);
      assert(await enSubmit.isDisabled());
      await english.close();

      current=owner;
      await owner.bringToFront();
      await activate(submit);
      await text(review,'Kontrollimisel');
      await text(review,'Sihtlingi turvakontroll pole praegu saadaval.');
      await absent(review,change.reason);
      assert.equal(await submit.count(),0);
      await absent(review,savedEt);
      await shot(owner,'resubmitted');

      current=admin;
      await admin.bringToFront();
      await activate(button(queue,'Värskenda loendit'));
      await openSubmission(change.description);
      await absent(detail,original);
      await shot(admin,'revised');
    }
    await activate(button(admin,'Kiida sisu heaks'));
    await text(admin,'Sisu heaks kiidetud');
    await text(queue,empty);
    assert.equal(await button(admin,'Kiida sisu heaks').count(),0);
    await text(admin,'Sihtlingi turvakontroll pole praegu saadaval.');
    const expected=revise?change.description:original;
    await text(preview,expected);
    await absent(detail,change.reason);
    await decode(admin);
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
    assert.equal(await description.inputValue(),expected);
    await text(previewOf(owner),expected);
    await absent(review,change.reason);
    await decode(owner);
    await shot(owner,'readback');
    assert.deepEqual(errors,[]);
    const attempts=await admin.evaluate(()=>window.decisionAttempts);
    assert.equal(attempts,revise?2:1,'one fetch per deliberate decision');
    const result={attempts,...scenario.verify()};
    assert(result.approvedVersionMatches);
    console.log(revise?'CORRECTION PASS':'JOURNEY PASS',name,JSON.stringify(result));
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

import assert from 'node:assert/strict';
import path from 'node:path';

const hidden=async(page,value)=>page.waitForFunction(value=>document.querySelector('[data-v2-header]')?.getAttribute('data-header-hidden')===String(value),value);
const frames=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
const down=async(page)=>{
  // Separate wheel samples model a gesture; a first sample may rebase after
  // asynchronously loaded content changes the page's scroll range.
  await page.mouse.wheel(0,200);await frames(page);
  await page.mouse.wheel(0,200);await frames(page);
  await hidden(page,true);
};

export async function checkMobileLayout(page,origin,out,proof){
  await page.setViewportSize({width:390,height:844});
  await page.goto(origin+'/v2/news');
  await page.getByText('Own profile',{exact:true}).first().waitFor();
  await hidden(page,false);
  const header=page.locator('[data-v2-header]'),surface=page.locator('[data-v2-header-surface]');
  const originalHeight=await surface.evaluate(element=>element.getBoundingClientRect().height);
  assert.ok(originalHeight<=76,`mobile header is ${originalHeight}px high`);
  assert.equal(await page.getByRole('combobox',{name:'Keel',exact:true}).isVisible(),false);
  await page.locator('h1').hover();await down(page);
  await page.waitForFunction(()=>document.querySelector('[data-v2-header-surface]').getBoundingClientRect().bottom<=1);
  assert.equal(await page.evaluate(()=>!!document.elementFromPoint(innerWidth/2,20)?.closest('[data-v2-header]')),false);
  const before=await page.evaluate(()=>({y:scrollY,height:document.documentElement.scrollHeight}));
  await page.evaluate(()=>window.scrollBy(0,-50));await hidden(page,false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight),before.height);
  assert.equal(await page.evaluate(()=>scrollY),before.y-50);
  await page.screenshot({path:path.join(out,'mobile-header-revealed.png')});
  const options=page.locator('[data-v2-mobile-options]');
  await options.click();
  const language=page.getByRole('combobox',{name:'Keel',exact:true});
  await language.waitFor();
  await page.evaluate(()=>window.scrollBy(0,120));await frames(page);
  assert.equal(await header.getAttribute('data-header-hidden'),'false');
  await language.selectOption('en');
  await page.getByRole('combobox',{name:'Language',exact:true}).selectOption('et');
  await page.keyboard.press('Escape');
  assert.equal(await options.getAttribute('aria-expanded'),'false');
  await page.evaluate(()=>document.activeElement?.blur());
  await down(page);
  await header.getByRole('link',{name:'Selqiro',exact:true}).focus();await hidden(page,false);
  proof.cases.push('The 390px shared header is one compact row, hides down and returns up without changing document height; options/focus pin it visible, language changes and Escape work.');

  await page.setViewportSize({width:320,height:740});await page.evaluate(()=>window.scrollTo(0,0));await hidden(page,false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await options.click();await page.getByRole('combobox',{name:'Keel',exact:true}).waitFor();
  const optionBounds=await page.getByRole('combobox',{name:'Keel',exact:true}).evaluate(element=>{const box=element.getBoundingClientRect();return {left:box.left,right:box.right};});
  assert.ok(optionBounds.left>=0&&optionBounds.right<=320);
  await page.screenshot({path:path.join(out,'mobile-options-320.png')});
  await page.keyboard.press('Escape');
  const identity=header.getByRole('button',{name:/Fixture profile with a long name/});
  await identity.click();await page.getByRole('menu').waitFor();
  const menuBounds=await page.getByRole('menu').evaluate(element=>{const box=element.getBoundingClientRect();return {left:box.left,right:box.right};});
  assert.ok(menuBounds.left>=0&&menuBounds.right<=320,JSON.stringify(menuBounds));
  await page.keyboard.press('Escape');
  await options.click();await options.click();await down(page);
  await header.getByRole('link',{name:'Selqiro',exact:true}).focus();await hidden(page,false);
  proof.cases.push('320px width keeps the active identity and both options/identity menus inside the viewport without horizontal page overflow.');

  await page.setViewportSize({width:390,height:844});await page.goto(origin+'/v2/layout-checks');
  const sample=name=>page.locator(`[data-text-sample="${name}"]`);
  await sample('responsive').getByRole('button',{name:'Näita kogu teksti',exact:true}).waitFor();
  assert.equal(await sample('short').getByRole('button').count(),0);
  assert.equal(await sample('four').getByRole('button').count(),0);
  for(const name of ['five','responsive','word']){
    const box=await sample(name).locator('p').evaluate(element=>({height:element.clientHeight,line:parseFloat(getComputedStyle(element).lineHeight),text:element.textContent}));
    assert.ok(box.height<=box.line*4+1,`${name} has more than four preview lines`);
    const button=sample(name).getByRole('button');await button.focus();await page.keyboard.press('Enter');
    assert.equal(await button.getAttribute('aria-expanded'),'true');
    const expanded=await sample(name).locator('p').evaluate(element=>({height:element.clientHeight,text:element.textContent}));
    assert.ok(expanded.height>box.height);assert.equal(expanded.text,box.text);
    await page.keyboard.press('Enter');assert.equal(await button.getAttribute('aria-expanded'),'false');
    assert.equal(await button.evaluate(element=>document.activeElement===element),true);
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.setViewportSize({width:1280,height:1000});
  await sample('responsive').getByRole('button').waitFor({state:'detached'});
  await page.setViewportSize({width:390,height:844});
  await sample('responsive').getByRole('button').waitFor();
  proof.cases.push('Rendered announcement previews clamp to four lines, preserve full saved text, expand/collapse from the keyboard, omit short/four-line toggles and remeasure on resize, including hard breaks and long words.');

  await page.goto(origin+'/v2/messages/7');await hidden(page,false);
  const pane=page.locator('[data-conversation-history]'),thread=page.locator('[data-conversation-fixture]');
  await pane.hover();await down(page);
  await page.waitForFunction(()=>document.querySelector('[data-conversation-fixture]').getBoundingClientRect().top<=1);
  const hiddenHeight=await thread.evaluate(element=>element.clientHeight);
  assert.ok(hiddenHeight>=840);
  assert.ok(await page.getByRole('button',{name:'Fixture send'}).evaluate(element=>element.getBoundingClientRect().bottom<=innerHeight+1));
  // Reclaimed header space changes the pane's scroll range; the first sample
  // rebases that geometry before the continuing upward gesture reveals it.
  await pane.hover();await page.mouse.wheel(0,-45);await frames(page);
  await page.mouse.wheel(0,-45);await frames(page);await hidden(page,false);
  await page.waitForFunction(()=>document.querySelector('[data-conversation-fixture]').clientHeight<800);
  const textarea=page.getByRole('textbox',{name:'Fixture message'});await textarea.focus();
  await textarea.evaluate(element=>{element.scrollTop=element.scrollHeight;});await frames(page);
  assert.equal(await header.getAttribute('data-header-hidden'),'false');
  assert.ok(await page.getByRole('button',{name:'Fixture send'}).evaluate(element=>element.getBoundingClientRect().bottom<=innerHeight+1));
  await page.screenshot({path:path.join(out,'mobile-conversation-shell.png')});
  proof.cases.push('The actual conversation viewport hook follows nested history scrolling and the released header space; its composer remains visible and textarea scrolling does not hide the header. Native phone keyboards require user verification.');

  await page.goto(origin+'/v2/news');await page.emulateMedia({reducedMotion:'reduce'});
  await page.locator('h1').hover();await down(page);
  assert.ok(await surface.evaluate(element=>getComputedStyle(element).transitionDuration.split(',').every(value=>parseFloat(value)===0)));
  await page.setViewportSize({width:1280,height:1000});await hidden(page,false);
  await page.evaluate(()=>window.scrollBy(0,300));await frames(page);
  assert.equal(await header.getAttribute('data-header-hidden'),'false');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  proof.cases.push('Reduced-motion preference disables the mobile header animation; desktop retains the visible shared navigation after scrolling.');
}

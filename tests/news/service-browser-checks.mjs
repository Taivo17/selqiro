import assert from 'node:assert/strict';
import path from 'node:path';

/** Use the actual public News components, client/parser, image loader and detail back link. */
export async function checkNewsServices(page,origin,out,proof){
  const publisher=page.locator('section[data-news-anchor^="publisher:"]'),first=publisher.first();
  const section=first.locator('[data-news-content="services"]'),strip=section.locator('[data-news-offer-strip]');
  const cards=strip.locator('[data-news-anchor^="service:"]');
  assert.equal(await cards.count(),4);assert.equal(await publisher.nth(1).locator('[data-news-anchor^="listing:"]').count(),0);
  assert.equal(await publisher.nth(1).locator('[data-news-anchor^="service:"]').count(),1);
  assert.equal(await publisher.nth(2).locator('[data-news-anchor^="service:"]').count(),2);
  const serviceColor=await section.evaluate(element=>getComputedStyle(element).backgroundColor);
  assert.notEqual(serviceColor,await first.locator('[data-news-content="listings"]').evaluate(element=>getComputedStyle(element).backgroundColor));
  assert.notEqual(serviceColor,await first.evaluate(element=>getComputedStyle(element).backgroundColor));
  await section.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>[...document.querySelectorAll('[data-news-content="services"] img')].slice(0,3).every(img=>img.complete&&img.naturalWidth>0));
  assert.equal(await cards.first().locator('img').getAttribute('src'),'/api/v2/service-media/00005001-3333-4333-8333-333333333333/0?variant=card');
  for(const name of ['45 €','Alates 45 €','45 € / h','Hind kokkuleppel'])await section.getByText(name,{exact:true}).waitFor();
  proof.cases.push('Services render beside listings in their teal section with managed images and fixed, from, hourly and contact prices; publishers with only one or two services remain visible.');

  await section.getByRole('button',{name:'Vaata kõiki selle perioodi teenuseid'}).click();
  await page.locator('[data-news-collection="services"]').waitFor();assert.equal(await page.locator('[data-news-anchor^="service:"]').count(),24);
  await page.getByRole('button',{name:'Edasi',exact:true}).click();await page.getByText('News service 25',{exact:true}).waitFor();
  assert.equal(await page.locator('[data-news-anchor^="service:"]').count(),6);
  const expected=await page.evaluate(()=>window.__news.requests.filter(q=>q.mode==='publisher').at(-1));
  assert.equal(expected.kind,'services');assert.equal(expected.cursor,'c24');
  await page.getByText('News service 25',{exact:true}).click();await page.getByRole('link',{name:'Tagasi uudistesse',exact:true}).waitFor();
  await page.getByRole('link',{name:'Tagasi uudistesse',exact:true}).click();await page.getByText('News service 25',{exact:true}).waitFor();
  const restored=await page.evaluate(()=>window.__news.requests.filter(q=>q.mode==='publisher').at(-1));
  assert.equal(restored.snapshot,expected.snapshot);assert.equal(restored.kind,'services');assert.equal(restored.cursor,'c24');
  await page.getByRole('button',{name:'Tagasi profiilide juurde'}).click();await section.waitFor();
  proof.cases.push('The service collection paginates 24 then six cards; service detail back restores the exact service collection, cursor and frozen News snapshot.');

  await page.setViewportSize({width:390,height:844});await strip.scrollIntoViewIfNeeded();
  assert.equal(await strip.evaluate(element=>element.scrollWidth>element.clientWidth),true);
  const width=await cards.first().evaluate(element=>element.getBoundingClientRect().width);
  for(const index of [1,2]){
    const few=publisher.nth(index).locator('[data-news-anchor^="service:"]').first();
    assert.ok(Math.abs((await few.evaluate(element=>element.getBoundingClientRect().width))-width)<1,'card width stays stable with one, two or four services');
  }
  assert.equal(await cards.evaluateAll(nodes=>new Set(nodes.map(n=>Math.round(n.getBoundingClientRect().top))).size),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await strip.hover();const scrollY=await page.evaluate(()=>window.scrollY);await page.mouse.wheel(2000,0);
  await page.waitForFunction(()=>{const row=document.querySelector('[data-news-content="services"] [data-news-offer-strip]'),card=row.querySelector('li:last-child article').getBoundingClientRect(),bounds=row.getBoundingClientRect();return card.left>=bounds.left-1&&card.right<=bounds.right+1;});
  assert.equal(await page.evaluate(()=>window.scrollY),scrollY);
  await cards.last().getByRole('link').click();await page.getByRole('link',{name:'Tagasi uudistesse',exact:true}).waitFor();
  const saved=await page.evaluate(()=>history.state.__selqiroNewsReturnV2.context);
  await page.getByRole('link',{name:'Tagasi uudistesse',exact:true}).click();await cards.last().waitFor();
  await page.waitForFunction(context=>{const card=document.querySelector(`[data-news-anchor="${context.anchor}"]`),row=card?.closest('[data-news-offer-strip]');if(!row)return false;const bounds=row.getBoundingClientRect(),rect=card.getBoundingClientRect();return rect.left>=bounds.left-1&&rect.right<=bounds.right+1&&Math.abs(rect.top-context.anchorTop)<2;},saved);
  assert.equal(await page.evaluate(()=>window.__news.requests.filter(q=>q.mode==='groups').at(-1).snapshot),saved.resume.snapshot);
  await section.evaluate(element=>window.scrollBy(0,element.getBoundingClientRect().top-80));
  await strip.evaluate(element=>element.scrollTo({left:0,behavior:'instant'}));
  await page.screenshot({path:path.join(out,'news-services-mobile.png'),fullPage:false});
  proof.cases.push('At 390px, service cards keep the same non-shrinking width for one, two and four previews, scroll horizontally without moving the page and restore their horizontal/vertical position after detail return.');
  await page.setViewportSize({width:1280,height:1000});await section.scrollIntoViewIfNeeded();
  assert.equal(await strip.evaluate(element=>element.scrollWidth>element.clientWidth),false);
  await page.screenshot({path:path.join(out,'news-services-desktop.png'),fullPage:false});
  await page.goto(origin+'/v2/service/00005001-3333-4333-8333-333333333333');
  const fallback=page.getByRole('link',{name:'← Tagasi teenuste juurde',exact:true});await fallback.waitFor();
  assert.equal(await fallback.getAttribute('href'),'/v2/services');
  assert.equal(await page.getByRole('link',{name:'Tagasi uudistesse',exact:true}).count(),0);
  await page.goto(origin+'/v2/news');await first.waitFor();
  proof.cases.push('Direct service entry keeps the existing services return destination and does not invent a News return context.');
}

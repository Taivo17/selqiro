import assert from 'node:assert/strict';
import path from 'node:path';

const jobId=n=>String(7000+n).padStart(8,'0')+'-3333-4333-8333-333333333333';

/** Exercise the real News job components, parser, transport and detail return link. */
export async function checkNewsJobs(page,origin,out,proof){
  await page.setViewportSize({width:1280,height:1000});
  const publisher=page.locator('section[data-news-anchor^="publisher:"]'),first=publisher.first();
  const section=first.locator('[data-news-content="jobs"]'),strip=section.locator('[data-news-offer-strip]');
  const cards=strip.locator('[data-news-anchor^="job:"]');
  await cards.first().waitFor();
  assert.equal(await cards.count(),4);
  for(const [index,count] of [[3,1],[4,2]]){
    const onlyJobs=publisher.nth(index);
    assert.equal(await onlyJobs.locator('[data-news-anchor^="job:"]').count(),count);
    assert.equal(await onlyJobs.locator('[data-news-content="listings"], [data-news-content="services"], [data-news-content="announcements"]').count(),0);
  }
  const jobColor=await section.evaluate(element=>getComputedStyle(element).backgroundColor);
  for(const kind of ['listings','services'])
    assert.notEqual(jobColor,await first.locator(`[data-news-content="${kind}"]`).evaluate(element=>getComputedStyle(element).backgroundColor));
  assert.notEqual(jobColor,await first.evaluate(element=>getComputedStyle(element).backgroundColor));
  const tint=await section.evaluate(element=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
    const context=canvas.getContext('2d');context.fillStyle=getComputedStyle(element).backgroundColor;
    context.fillRect(0,0,1,1);return [...context.getImageData(0,0,1,1).data];
  });
  assert.ok(tint[2]>tint[1]&&tint[1]>tint[0]&&tint[3]===255,'the rendered job section has a blue tint');
  await cards.nth(0).getByText('Töökoht',{exact:true}).waitFor();
  await cards.nth(0).getByText('Kohapeal',{exact:true}).waitFor();
  await cards.nth(0).getByText('1250.51–2400 EUR / Kuu',{exact:true}).waitFor();
  await cards.nth(1).getByText('Kaugtöö',{exact:true}).waitFor();
  await cards.nth(2).getByText('Tööots',{exact:true}).waitFor();
  await cards.nth(2).getByText('Alates 125.51 USD kogu töö eest',{exact:true}).waitFor();
  assert.equal(await strip.evaluate(element=>element.scrollWidth>element.clientWidth),false);
  proof.cases.push('Desktop News renders jobs in a blue section beside listings, services and announcements; job-only publishers remain visible and exact salary ranges, task pay and remote/on-site labels are preserved.');

  await section.getByRole('button',{name:'Vaata kõiki selle perioodi tööpakkumisi',exact:true}).click();
  await page.locator('[data-news-collection="jobs"]').waitFor();
  assert.equal(await page.locator('[data-news-anchor^="job:"]').count(),24);
  await page.getByRole('button',{name:'Edasi',exact:true}).click();
  await page.getByText('News job 25',{exact:true}).waitFor();
  assert.equal(await page.locator('[data-news-anchor^="job:"]').count(),6);
  const expected=await page.evaluate(()=>window.__news.requests.filter(q=>q.mode==='publisher').at(-1));
  assert.equal(expected.kind,'jobs');assert.equal(expected.cursor,'c24');
  await page.getByText('News job 25',{exact:true}).click();
  await page.getByRole('link',{name:'Tagasi uudistesse',exact:true}).waitFor();
  assert.equal(new URL(page.url()).pathname,'/v2/job/'+jobId(25));
  const collectionReturn=await page.evaluate(()=>history.state.__selqiroNewsReturnV3.context);
  assert.equal(collectionReturn.version,3);assert.equal(collectionReturn.resume.collection.kind,'jobs');
  assert.equal(collectionReturn.resume.collection.cursor,'c24');
  assert.equal(collectionReturn.anchor,'job:'+jobId(25));
  await page.getByRole('link',{name:'Tagasi uudistesse',exact:true}).click();
  await page.getByText('News job 25',{exact:true}).waitFor();
  assert.equal(await page.locator('[data-news-anchor^="job:"]').count(),6);
  const restored=await page.evaluate(()=>window.__news.requests.filter(q=>q.mode==='publisher').at(-1));
  for(const field of ['snapshot','kind','cursor','publisherIdentityId','expectedUserId','expectedIdentityId'])
    assert.equal(restored[field],expected[field],'job detail return preserves '+field);
  await page.getByRole('button',{name:'Tagasi profiilide juurde',exact:true}).click();
  await section.waitFor();
  proof.cases.push('The jobs collection paginates 24 then six cards; the actual job detail back link restores the exact jobs collection, author, cursor, viewer identity and frozen News snapshot.');

  await page.setViewportSize({width:390,height:844});
  await strip.scrollIntoViewIfNeeded();
  assert.equal(await strip.evaluate(element=>element.scrollWidth>element.clientWidth),true);
  const width=await cards.first().evaluate(element=>element.getBoundingClientRect().width);
  for(const index of [3,4]){
    const few=publisher.nth(index).locator('[data-news-anchor^="job:"]').first();
    assert.ok(Math.abs((await few.evaluate(element=>element.getBoundingClientRect().width))-width)<1,'card width stays stable with one, two or four jobs');
  }
  assert.equal(await cards.evaluateAll(nodes=>new Set(nodes.map(n=>Math.round(n.getBoundingClientRect().top))).size),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await strip.hover();const scrollY=await page.evaluate(()=>window.scrollY);
  await page.mouse.wheel(2000,0);
  await page.waitForFunction(()=>{
    const row=document.querySelector('[data-news-content="jobs"] [data-news-offer-strip]');
    const card=row.querySelector('li:last-child article').getBoundingClientRect(),bounds=row.getBoundingClientRect();
    return card.left>=bounds.left-1&&card.right<=bounds.right+1;
  });
  assert.equal(await page.evaluate(()=>window.scrollY),scrollY);
  await cards.last().getByRole('link').click();
  await page.getByRole('link',{name:'Tagasi uudistesse',exact:true}).waitFor();
  const saved=await page.evaluate(()=>history.state.__selqiroNewsReturnV3.context);
  assert.equal(saved.anchor,'job:'+jobId(4));assert.equal(saved.resume.collection,null);
  await page.getByRole('link',{name:'Tagasi uudistesse',exact:true}).click();
  await cards.last().waitFor();
  await page.waitForFunction(context=>{
    const card=document.querySelector(`[data-news-anchor="${context.anchor}"]`),row=card?.closest('[data-news-offer-strip]');
    if(!row)return false;
    const bounds=row.getBoundingClientRect(),rect=card.getBoundingClientRect();
    return rect.left>=bounds.left-1&&rect.right<=bounds.right+1&&Math.abs(rect.top-context.anchorTop)<2;
  },saved);
  assert.equal(await page.evaluate(()=>window.__news.requests.filter(q=>q.mode==='groups').at(-1).snapshot),saved.resume.snapshot);
  await section.evaluate(element=>window.scrollBy(0,element.getBoundingClientRect().top-80));
  await strip.evaluate(element=>element.scrollTo({left:0,behavior:'instant'}));
  await page.screenshot({path:path.join(out,'news-jobs-mobile.png'),fullPage:false});
  proof.cases.push('At 390px, one, two and four job previews keep a stable width in one horizontal row; horizontal input leaves the page position unchanged and job detail return restores both the visible card and vertical anchor.');

  await page.setViewportSize({width:1280,height:1000});await section.scrollIntoViewIfNeeded();
  assert.equal(await strip.evaluate(element=>element.scrollWidth>element.clientWidth),false);
  await page.screenshot({path:path.join(out,'news-jobs-desktop.png'),fullPage:false});
  await page.goto(origin+'/v2/job/'+jobId(1));
  const fallback=page.getByRole('link',{name:'Vaata kõiki tööpakkumisi',exact:true});await fallback.waitFor();
  assert.equal(await fallback.getAttribute('href'),'/v2/jobs');
  assert.equal(await page.getByRole('link',{name:'Tagasi uudistesse',exact:true}).count(),0);
  await page.goto(origin+'/v2/news');await first.waitFor();
  proof.cases.push('Direct job detail entry returns to the existing jobs page and does not invent a News return context.');
}

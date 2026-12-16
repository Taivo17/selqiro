import assert from 'node:assert/strict';

/** Real ProfileAvatar rendering consumes the canonical projection without another profile read. */
export async function checkNewsAvatars(page,origin,out,proof){
  const first=page.locator('section[data-news-anchor^="publisher:"]').first();
  const logos=first.locator('header img');
  const current='https://profile-media.example.invalid/storage/v1/object/public/profile-media/managed-a.webp';
  const replacement=current.replace('managed-a','managed-b');
  await page.waitForFunction(()=>[...document.querySelectorAll('section[data-news-anchor^="publisher:"] > header img')].length>=2);
  assert.equal(await logos.count(),2,'publisher header and announcement both show the current logo');
  assert.deepEqual(await logos.evaluateAll(nodes=>nodes.map(img=>img.src)),[current,current]);
  const legacy=page.locator('section[data-news-anchor^="publisher:"]').nth(1).locator(':scope > header img');
  assert.match(await legacy.getAttribute('src'),/legacy\.webp$/);
  const before=await first.locator('[data-news-anchor]').evaluateAll(nodes=>nodes.map(n=>n.dataset.newsAnchor));
  const snapshot=await page.evaluate(()=>window.__news.requests.filter(q=>q.mode==='groups').at(-1).snapshot??null);
  await page.evaluate(url=>{window.__news.avatarUrl=url;window.__news.refresh();},replacement);
  await page.waitForFunction(url=>{const images=[...document.querySelector('section[data-news-anchor^="publisher:"]').querySelectorAll('header img')];return images.length===2&&images.every(img=>img.src===url&&img.complete&&img.naturalWidth>0);},replacement);
  assert.deepEqual(await first.locator('[data-news-anchor]').evaluateAll(nodes=>nodes.map(n=>n.dataset.newsAnchor)),before);
  if(snapshot)assert.equal(await page.evaluate(()=>window.__news.requests.filter(q=>q.mode==='groups').at(-1).snapshot),snapshot);
  proof.cases.push('The current publisher logo appears in both group and announcement headers; replacing the canonical URL updates both on identity refresh while an unchanged legacy logo remains visible and the feed order stays stable.');

  await page.evaluate(()=>{window.__news.avatarUrl=null;window.__news.refresh();});
  await page.waitForFunction(()=>document.querySelector('section[data-news-anchor^="publisher:"]')?.querySelectorAll('header img').length===0);
  assert.match(await first.locator(':scope > header').innerText(),/O/);
  assert.equal(await legacy.count(),1);
  await page.evaluate(url=>{window.__news.avatarUrl=url;window.__news.refresh();},replacement);
  await page.waitForFunction(url=>[...document.querySelector('section[data-news-anchor^="publisher:"]').querySelectorAll('header img')].every(img=>img.src===url),replacement);
  assert.equal(await logos.count(),2);
  proof.cases.push('Authoritative avatar removal returns both News headers to initials without reviving an old URL; a subsequent new URL renders again through the shared ProfileAvatar.');
}

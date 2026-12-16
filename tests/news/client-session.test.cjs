const test=require('node:test'),assert=require('node:assert/strict');
const {fixture,parseNewsResponse,groups,group,collection,check,listing,service,serviceId,job,jobId,NewsError,deferred,P,S,OTHER,load}=require('./client-fixtures.cjs');
const {newsResume}=load('src/features/news/model/newsState.ts');

test('publisher expansion uses exact frozen snapshot, period and publisher; notices remain separate from four previews',async()=>{
  const f=fixture();await f.session.start();
  assert.equal(f.session.getSnapshot().page.groups[0].previews.length,4);
  assert.ok(f.session.getSnapshot().page.groups[0].announcement);
  await f.session.openCollection(P,'listings');
  assert.deepEqual(f.calls[1].query,{mode:'publisher',snapshot:S,periodOffset:0,publisherIdentityId:P,kind:'listings',cursor:null});
  await f.session.closeCollection();assert.equal(f.calls[2].query.snapshot,S,'return rechecks current visibility in original snapshot');
  assert.equal(f.session.getSnapshot().collection,null);f.session.retire();
});
test('service-only publisher loads and paginates a service collection in the same frozen period',async()=>{
  const ownGroup=group({previews:[],hasMoreListings:false,announcement:null,services:[1,2,3,4].map(n=>service(n)),hasMoreServices:true});
  const f=fixture(query=>parseNewsResponse(query.mode==='publisher'?collection({kind:'services',items:Array.from({length:query.cursor?2:24},(_,n)=>service(n+(query.cursor?25:1))),nextCursor:query.cursor?null:'s24'}):groups({groups:[ownGroup]})));
  await f.session.start();assert.equal(f.session.getSnapshot().page.groups[0].services.length,4);
  await f.session.openCollection(P,'services');assert.deepEqual(f.calls[1].query,{mode:'publisher',snapshot:S,periodOffset:0,publisherIdentityId:P,kind:'services',cursor:null});
  await f.session.loadMore();assert.equal(f.session.getSnapshot().collection.items[0].id,serviceId(25));
  const saved=newsResume(f.session.getSnapshot());assert.equal(saved.collection.kind,'services');assert.equal(saved.collection.cursor,'s24');
  await f.session.previous();assert.equal(f.session.getSnapshot().collection.items[0].id,serviceId(1));
  await f.session.closeCollection();assert.equal(f.session.getSnapshot().page.groups[0].services.length,4);f.session.retire();
});
test('service collection resume rereads exact metadata and rejects a response for another content type',async()=>{
  const saved={snapshot:S,periodOffset:0,groupCursor:null,previousGroupCursors:[],collection:{publisherIdentityId:P,kind:'services',cursor:'s24',previousCursors:[null]}};
  const f=fixture(query=>parseNewsResponse(query.mode==='publisher'?collection({kind:'services',items:[service(25)]}):groups()));
  await f.session.start(saved);assert.deepEqual(newsResume(f.session.getSnapshot()),saved);assert.equal(f.calls[1].query.kind,'services');f.session.retire();
  const wrong=fixture();await wrong.session.start();await wrong.session.openCollection(P,'services');
  assert.equal(wrong.session.getSnapshot().collection,null);assert.equal(wrong.session.getSnapshot().error,true);wrong.session.retire();
});
test('job-only publisher pages use jobs cursor, preserve their period and restore without caching job content',async()=>{
  const ownGroup=group({previews:[],hasMoreListings:false,announcement:null,jobs:[1,2,3,4].map(n=>job(n)),hasMoreJobs:true});
  const f=fixture(query=>parseNewsResponse(query.mode==='publisher'?collection({kind:'jobs',items:Array.from({length:query.cursor?2:24},(_,n)=>job(n+(query.cursor?25:1))),nextCursor:query.cursor?null:'j24'}):groups({groups:[ownGroup]})));
  await f.session.start();await f.session.openCollection(P,'jobs');
  assert.deepEqual(f.calls[1].query,{mode:'publisher',snapshot:S,periodOffset:0,publisherIdentityId:P,kind:'jobs',cursor:null});
  await f.session.loadMore();assert.equal(f.session.getSnapshot().collection.items[0].content_id,jobId(25));
  const saved=newsResume(f.session.getSnapshot());assert.equal(saved.collection.kind,'jobs');assert.equal(saved.collection.cursor,'j24');
  assert.doesNotMatch(JSON.stringify(saved),/description|employer|salary|accessToken/);
  await f.session.previous();assert.equal(f.session.getSnapshot().collection.items[0].content_id,jobId(1));
  await f.session.closeCollection();assert.equal(f.session.getSnapshot().page.groups[0].jobs.length,4);f.session.retire();
});
test('new-post check only shows explicit refresh signal and never inserts unseen content',async()=>{
  const f=fixture(query=>parseNewsResponse(query.mode==='refresh-check'?check({hasNew:true}):groups()));
  await f.session.start();const before=f.session.getSnapshot().page;
  await f.session.checkNew();assert.equal(f.session.getSnapshot().hasNew,true);assert.equal(f.session.getSnapshot().page,before);
  assert.equal(f.calls.length,2);await f.session.checkNew();assert.equal(f.calls.length,2);
  await f.session.refresh();assert.equal(f.calls.at(-1).query.snapshot,undefined);f.session.retire();
});
test('late response after identity retirement is ignored and request aborts',async()=>{
  const reply=deferred(),f=fixture(()=>reply.promise),pending=f.session.start();f.invalidate();
  assert.equal(f.calls[0].signal.aborted,true);reply.resolve(parseNewsResponse(groups()));await pending;
  assert.equal(f.session.getSnapshot().page,null);assert.equal(f.session.getSnapshot().phase,'idle');
});
test('context changes and expired views discard all former content instead of presenting it as fresh',async()=>{
  for(const code of ['context_changed','view_expired','unauthorized']){
    let failed=false;const f=fixture(query=>{if(failed)throw new NewsError(code);return parseNewsResponse(query.mode==='publisher'?collection():groups());});
    await f.session.start();await f.session.openCollection(P,'listings');failed=true;await f.session.checkNew();
    assert.equal(f.session.getSnapshot().phase,'stale');assert.equal(f.session.getSnapshot().page,null);assert.equal(f.session.getSnapshot().collection,null);f.session.retire();
  }
});
test('page navigation has bounded current content and unlimited forward reachability beyond 20pages',async()=>{
  let page=0;const f=fixture(query=>{
    if(query.mode==='groups')return parseNewsResponse(groups());
    page=query.cursor?Number(query.cursor.slice(1)):0;
    return parseNewsResponse(collection({items:Array.from({length:24},(_,n)=>listing(String(page*24+n+1))),nextCursor:'c'+(page+1)}));
  });
  await f.session.start();await f.session.openCollection(P,'listings');
  for(let n=0;n<23;n++)await f.session.loadMore();
  const view=f.session.getSnapshot();assert.equal(view.collection.items.length,24);assert.equal(view.collection.items[0].id,'553');
  assert.equal(view.previousCollectionCursors.length,20);assert.equal(f.calls.length,25);
  await f.session.previous(true);assert.equal(f.session.getSnapshot().collection.items[0].id,'1');f.session.retire();
});
test('navigation metadata restores only the selected pages, using two reads and no content cache',async()=>{
  const saved={snapshot:S,periodOffset:0,groupCursor:'g1',previousGroupCursors:[null],collection:{publisherIdentityId:P,kind:'listings',cursor:'c3',previousCursors:[null,'c1','c2']}};
  const f=fixture();await f.session.start(saved);assert.equal(f.calls.length,2);
  assert.equal(f.calls[0].query.cursor,'g1');assert.equal(f.calls[1].query.cursor,'c3');
  assert.deepEqual(newsResume(f.session.getSnapshot()),saved);assert.doesNotMatch(JSON.stringify(saved),/Public description|accessToken|title|photos/);f.session.retire();
});
test('failed publisher load can retry the same requested collection while the existing group remains usable',async()=>{
  let fail=true;const f=fixture(query=>{if(query.mode==='publisher'&&fail){fail=false;throw new NewsError('unavailable');}return parseNewsResponse(query.mode==='publisher'?collection():groups());});
  await f.session.start();await f.session.openCollection(P,'listings');assert.equal(f.session.getSnapshot().error,true);
  await f.session.retry();assert.equal(f.session.getSnapshot().collection.publisher.identityId,P);
  assert.deepEqual(f.calls[1].query,f.calls[2].query);f.session.retire();
});
test('foreign author collection and changed snapshot cannot replace the original public group',async()=>{
  for(const patch of [{snapshot:OTHER},{publisher:{identityId:OTHER,slug:'other',displayName:'Other',avatarUrl:null}}]){
    const f=fixture(query=>parseNewsResponse(query.mode==='publisher'?collection(patch):groups()));
    await f.session.start();await f.session.openCollection(P,'listings');assert.equal(f.session.getSnapshot().collection,null);assert.equal(f.session.getSnapshot().error,true);f.session.retire();
  }
});
test('previous period starts its own snapshot and returning uses the saved period scope',async()=>{
  const f=fixture(query=>parseNewsResponse(groups({snapshot:query.periodOffset?OTHER:S,periodOffset:query.periodOffset??0})));
  await f.session.start();await f.session.changePeriod(1);assert.equal(f.calls.at(-1).query.snapshot,undefined);assert.equal(f.calls.at(-1).query.anchorSnapshot,S);
  await f.session.changePeriod(0);assert.equal(f.calls.at(-1).query.snapshot,S);f.session.retire();
});

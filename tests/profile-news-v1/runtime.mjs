import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),loadProtocol=require('../helpers/jobs-public-loader.cjs').loader();
const {parseNewsResponse}=loadProtocol('src/entities/news/model/protocol.ts');
export async function checks({db,connect}){
 const checks=[],performance={},U=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
 const ua=U(1),ub=U(2),uc=U(3),ia=U(101),ib=U(102),ic=U(103),own=U(104),business=U(201),bi=U(105);
 const now=Date.now(),at=n=>new Date(now-n*60000).toISOString();
 await db.query('INSERT INTO auth.users(id,created_at) VALUES($1,now()),($2,now()),($3,now());',[ua,ub,uc]);
 await db.query('INSERT INTO public.profiles(id) VALUES($1),($2),($3);',[ua,ub,uc]);
 await db.query('INSERT INTO account_lifecycle_private.account_states(account_user_id) VALUES($1),($2),($3);',[ua,ub,uc]);
 await db.query('INSERT INTO public.business_accounts(id,owner_user_id) VALUES($1,$2)',[business,ub]);
 await db.query('INSERT INTO public.business_members(business_account_id,user_id) VALUES($1,$2)',[business,ub]);
 await db.query("INSERT INTO public.identities(id,type,user_id,business_account_id,display_name) VALUES($1,'private',$2,NULL,'Author A'),($3,'private',$4,NULL,'Author B'),($5,'private',$6,NULL,'Author C'),($7,'private',$2,NULL,'Other own'),($8,'business',NULL,$9,'Business B')",[ia,ua,ib,ub,ic,uc,own,bi,business]);
 await db.query("INSERT INTO public.identity_profiles(identity_id,slug,display_name,created_by_user_id) VALUES($1,'a','Author A',$2),($3,'b','Author B',$4),($5,'c','Author C',$6),($7,'own','Other own',$2),($8,'business','Business B',$6)",[ia,ua,ib,ub,ic,uc,own,bi]);
 await db.query('UPDATE public.profiles SET active_identity_id=CASE id WHEN $1 THEN $2::uuid WHEN $3 THEN $4::uuid ELSE $5::uuid END',[ua,ia,ub,ib,ic]);
 const asUser=async(user,role='authenticated')=>{const c=await connect();await c.query('SET ROLE '+role);await c.query("SELECT set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claim.role',$2,false)",[user??'',role]);return c;};
 const a=await asUser(ua),b=await asUser(ub),anon=await asUser(null,'anon'),service=await asUser(null,'service_role');
 const call=async(c,fn,args)=>{const wire=(await c.query('SELECT public.'+fn+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') result',args)).rows[0].result;parseNewsResponse(wire);return wire;};
 const start=(c=a,user=ua,identity=ia,period=0,anchor=null)=>call(c,'start_my_profile_news_v1',[user,identity,period,anchor]);
 const page=(snapshot,cursor=null)=>call(a,'get_my_profile_news_v1',[ua,ia,snapshot,cursor]);
 const detail=(snapshot,author,kind='listings',cursor=null)=>call(a,'get_my_profile_news_author_v1',[ua,ia,snapshot,author,kind,cursor]);
 const fresh=snapshot=>call(a,'check_my_profile_news_v1',[ua,ia,snapshot]);
 const reject=async(promise,message)=>assert.rejects(promise,e=>e.message===message);
 const listing=async(id,identity=ib,user=ub,time=at(10),status='active',c=db)=>c.query(`INSERT INTO public.listings(id,identity_id,user_id,created_at,status,active_until,title,description,price_kind,price_amount,currency,price_revision,category,subcategory,details,condition,country,city)
 VALUES($1,$2,$3,$4,$5,now()+interval '30 days','Item '||$1::bigint::text,'Public text','fixed',20,'EUR',1,'vehicles','cars','{}','used','EE','Türi')`,[id,identity,user,time,status]);
 const horse=async(id,time=at(2),status='published',finality=true,c=db)=>c.query(`INSERT INTO public.horse_offers(id,identity_id,created_by_user_id,status,created_at,published_at,active_until,title,description,offer_type,price_type,price_amount,details,city,breed,discipline,finality_valid)
 VALUES($1,$2,$3,$4,$5,$6,now()+interval '30 days','Horse offer','Public horse text','sale','fixed',2000,'{}','Türi','Estonian','riding',$7)`,[id,ib,ub,status,at(100),time,finality]);
 const announcement=async(id,identity=ib,user=ub,time=at(5),state='published',c=db)=>c.query(`INSERT INTO profile_announcements_private.posts(id,user_id,identity_id,revision,text,state,first_published_at,created_at,updated_at)
 VALUES($1,$2,$3,$4,'Announcement public text',$5,$6,$6,$6)`,[id,user,identity,crypto.randomUUID(),state,time]);
 const follow=async(target=ib,owner=ub)=>db.query(`INSERT INTO profile_following_private.pairs VALUES($1,$2,$3,$4,true,$5,now())
 ON CONFLICT(follower_identity_id,target_identity_id) DO UPDATE SET is_following=true,revision=excluded.revision,target_user_id=excluded.target_user_id`,[ia,target,ua,owner,crypto.randomUUID()]);
 await listing(1,ia,ua,at(4));await listing(2,own,ua,at(2));await listing(3,ic,uc,at(1));
 let view=await start();assert.equal(view.groups.length,1);assert.equal(view.groups[0].publisher.identityId,ia);assert.equal(view.hasFollowedProfiles,false);
 for(const c of [anon,service])await assert.rejects(start(c));
 await reject(start(a,ua,own),'news_context_changed');await reject(start(a,ub,ib),'news_auth_changed');
 checks.push('authenticated active identity only; own public content without self-follow; other own identities excluded; anon/service refused');
 for(let n=100;n<130;n++)await listing(n,ib,ub,at(10));
 await announcement(U(1001));await announcement(U(1002),ib,ub,at(6));
 await announcement(U(1003),ib,ub,at(3),'draft');
 await follow();view=await start();let group=view.groups.find(g=>g.publisher.identityId===ib);
 assert.equal(view.groups.length,2);assert.equal(group.previews.length,4);assert(group.hasMoreListings);assert(group.hasMoreAnnouncements);assert.equal(group.announcement.id,U(1001));
 let collection=await detail(view.snapshot,ib);assert.equal(collection.items.length,24);assert(collection.nextCursor);
 const collection2=await detail(view.snapshot,ib,'listings',collection.nextCursor);assert.equal(collection2.items.length,6);assert.equal(collection2.nextCursor,null);
 assert.equal(new Set([...collection.items,...collection2.items].map(x=>x.content_type+':'+x.content_id)).size,30);
 await reject(detail(view.snapshot,ib,'announcements',collection.nextCursor),'news_snapshot_invalid');
 const cursorData=JSON.parse(Buffer.from(collection.nextCursor,'base64').toString('utf8'));
 for(const malformed of [[],null,1,{...cursorData,kind:null},{...cursorData,at:'tomorrow'},{...cursorData,extra:true}])
  await reject(detail(view.snapshot,ib,'listings',Buffer.from(JSON.stringify(malformed)).toString('base64')),'news_snapshot_invalid');
 const noticePage=await detail(view.snapshot,ib,'announcements');assert.equal(noticePage.items.length,2);
 checks.push('one prolific-author group; independent announcement slot; exact typed keyset; cross-kind cursor rejected; draft omitted');
 const oldAnchor=group.anchor;
 await db.query("UPDATE profile_announcements_private.posts SET state='removed',text='Removed source',asset_ids='{}' WHERE id=$1",[U(1001)]);
 const afterRemove=await page(view.snapshot);group=afterRemove.groups.find(g=>g.publisher.identityId===ib);
 assert.equal(group.anchor,oldAnchor);assert.equal(group.announcement.id,U(1002));
 await db.query("UPDATE public.listings SET title='Edited current title',created_at=created_at-interval '2 hours' WHERE id=100");
 assert.equal((await detail(view.snapshot,ib)).items.find(i=>i.content_id==='100').title,'Edited current title');
 const firstTime=(await db.query("SELECT first_published_at FROM profile_news_private.events WHERE kind='listing' AND content_id='100'")).rows[0].first_published_at;
 await db.query("UPDATE public.listings SET status='paused',active_until=now()+interval '60 days' WHERE id=100;UPDATE public.listings SET status='active' WHERE id=100");
 assert.deepEqual((await db.query("SELECT first_published_at FROM profile_news_private.events WHERE kind='listing' AND content_id='100'")).rows[0].first_published_at,firstTime);
 await reject(db.query("UPDATE profile_news_private.events SET first_published_at=now() WHERE kind='listing' AND content_id='100'"),'news_event_immutable');
 checks.push('removed newest event keeps author anchor; current title updates; edit/renew/reactivation do not create or move event');
 for(const [blocker,blocked] of [[ua,ub],[ub,ua]]){await db.query('INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES($1,$2)',[blocker,blocked]);assert(!(await page(view.snapshot)).groups.some(g=>g.publisher.identityId===ib));await reject(detail(view.snapshot,ib),'news_author_unavailable');await db.query('DELETE FROM public.user_blocks WHERE blocker_id=$1 AND blocked_id=$2',[blocker,blocked]);}
 await db.query("INSERT INTO provider_controls_private.hidden_providers VALUES($1,$2,now()+interval '1 hour')",[ua,ib]);assert(!(await page(view.snapshot)).groups.some(g=>g.publisher.identityId===ib));await db.query('DELETE FROM provider_controls_private.hidden_providers');
 await db.query("UPDATE auth.users SET banned_until=now()+interval '1 hour' WHERE id=$1",[ub]);assert(!(await page(view.snapshot)).groups.some(g=>g.publisher.identityId===ib));await db.query('UPDATE auth.users SET banned_until=NULL WHERE id=$1',[ub]);
 await db.query("UPDATE public.listings SET active_until=now()-interval '1 minute' WHERE identity_id=$1",[ib]);assert.equal((await detail(view.snapshot,ib)).items.length,0);await db.query("UPDATE public.listings SET active_until=now()+interval '30 days' WHERE identity_id=$1",[ib]);
 checks.push('both block directions, provider hiding, unavailable account and expired listings rechecked live before page limits');
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[own,ua]);await reject(page(view.snapshot),'news_context_changed');await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ia,ua]);
 await follow(ic,uc);await reject(page(view.snapshot),'news_context_changed');view=await start();
 await listing(400,bi,ub,at(8));await follow(bi,ub);view=await start();assert(view.groups.some(g=>g.publisher.identityId===bi));
 await db.query('UPDATE public.business_accounts SET owner_user_id=$1 WHERE id=$2',[uc,business]);assert(!(await page(view.snapshot)).groups.some(g=>g.publisher.identityId===bi));await db.query('UPDATE public.business_accounts SET owner_user_id=$1 WHERE id=$2',[ub,business]);
 checks.push('active identity changes reject saved views; follow revision invalidates; changed canonical business owner cannot adopt old follow/events');
 const late=await connect();await late.query('BEGIN;SAVEPOINT nested');await listing(900,ib,ub,at(1), 'active',late);
 const lateView=await start();await late.query('RELEASE SAVEPOINT nested;COMMIT');
 assert(!(await detail(lateView.snapshot,ib)).items.some(i=>i.content_id==='900'));assert.equal((await fresh(lateView.snapshot)).hasNew,true);
 assert((await detail((await start()).snapshot,ib)).items.some(i=>i.content_id==='900'));
 checks.push('publication inside subtransaction begun before view but committed after view excluded from old snapshot; refresh admits it');
 await listing(901,ib,ub,at(0.5));assert(!(await detail(lateView.snapshot,ib)).items.some(i=>i.content_id==='901'));
 await listing(902,ib,ub,at(8*24*60));const rootView=await start();assert.equal(rootView.hasOlder,true);
 const earlier=await start(a,ua,ia,1,rootView.snapshot);assert(earlier.groups.some(g=>g.publisher.identityId===ib));
 assert.equal(earlier.windowEnd,rootView.windowStart);assert.equal(earlier.expiresAt,rootView.expiresAt);
 const sameRoot=await start(a,ua,ia,0,earlier.snapshot);assert.equal(sameRoot.windowEnd,rootView.windowEnd);
 const snapshots=(await db.query('SELECT publication_snapshot::text FROM profile_news_private.views WHERE id=ANY($1::uuid[])',[[rootView.snapshot,earlier.snapshot,sameRoot.snapshot]])).rows;
 assert.equal(new Set(snapshots.map(x=>x.publication_snapshot)).size,1);
 const expired=await start();await db.query("UPDATE profile_news_private.views SET expires_at=expires_at-interval '1 hour',created_at=created_at-interval '1 hour' WHERE id=$1",[expired.snapshot]);
 await reject(page(expired.snapshot),'news_snapshot_expired');await reject(start(a,ua,ia,1,expired.snapshot),'news_snapshot_expired');
 await reject(call(b,'get_my_profile_news_v1',[ub,ib,view.snapshot,null]),'news_snapshot_expired');
 for(const name of ['events','scopes','views'])await assert.rejects(a.query('SELECT * FROM profile_news_private.'+name));
 checks.push('new events cannot enter old scope; anchored adjacent periods share exact frontier and expiry; expired/foreign views and private tables refused');
 await horse(U(2001));await horse(U(2002),at(2),'published',false);await horse(U(2003),at(2),'draft',true);
 let horseView=await start(),horseItems=(await detail(horseView.snapshot,ib)).items;
 assert(horseItems.some(i=>i.content_type==='horse_offer'&&i.content_id===U(2001)));
 assert(!horseItems.some(i=>i.content_id===U(2002)||i.content_id===U(2003)));
 assert.equal(new Date((await db.query("SELECT first_published_at FROM profile_news_private.events WHERE kind='horse_offer' AND content_id=$1",[U(2001)])).rows[0].first_published_at).toISOString(),at(2));
 await db.query("INSERT INTO owner_content_removal_private.fixture_removed VALUES('horse_offer',$1)",[U(2001)]);
 assert(!(await detail(horseView.snapshot,ib)).items.some(i=>i.content_id===U(2001)));
 await db.query('DELETE FROM owner_content_removal_private.fixture_removed');
 await db.query("UPDATE public.horse_offers SET status='paused' WHERE id=$1",[U(2001)]);assert(!(await detail(horseView.snapshot,ib)).items.some(i=>i.content_id===U(2001)));
 await db.query("UPDATE public.horse_offers SET status='published',active_until=now()+interval '60 days' WHERE id=$1",[U(2001)]);
 assert.equal((await db.query("SELECT count(*)::int n FROM profile_news_private.events WHERE kind='horse_offer' AND content_id=$1",[U(2001)])).rows[0].n,1);
 const publishing=await connect();await publishing.query('BEGIN');await horse(U(2004),at(1),'published',false,publishing);
 const beforeHorseCommit=await start();await publishing.query('UPDATE public.horse_offers SET finality_valid=true WHERE id=$1',[U(2004)]);await publishing.query('COMMIT');
 assert(!(await detail(beforeHorseCommit.snapshot,ib)).items.some(i=>i.content_id===U(2004)));
 assert((await detail((await start()).snapshot,ib)).items.some(i=>i.content_id===U(2004)));
 checks.push('horse source first-publication time; draft/unconfirmed/removed/paused horses omitted; reactivation keeps event; canonical insertion before final receipt in same transaction respects snapshot');
 await announcement(U(3001),ib,ub,at(1));await db.query('UPDATE profile_announcements_private.posts SET asset_ids=ARRAY[$1::uuid] WHERE id=$2',[U(3002),U(3001)]);
 const invalidPhoto=await start();assert(!(await detail(invalidPhoto.snapshot,ib,'announcements')).items.some(i=>i.id===U(3001)));
 await db.query(`INSERT INTO profile_announcements_private.assets(id,announcement_id,user_id,identity_id,object_path,source_sha256,source_bytes,status,created_at)
 VALUES($1,$2,$3,$4,'announcements-v1/'||$4::uuid::text||'/'||$1::uuid::text||'.webp',repeat('a',64),1,'reserved',now())`,[U(3002),U(3001),ub,ib]);
 assert(!(await detail(invalidPhoto.snapshot,ib,'announcements')).items.some(i=>i.id===U(3001)));
 await db.query(`UPDATE profile_announcements_private.assets SET status='ready',sha256=repeat('a',64),bytes=1,width=1,height=1,write_token=$1,write_started_at=now(),write_deadline=now()+interval '1 minute',ready_at=now() WHERE id=$2`,[U(3003),U(3002)]);
 const readyPost=(await detail(invalidPhoto.snapshot,ib,'announcements')).items.find(i=>i.id===U(3001));assert(readyPost);assert(!JSON.stringify(readyPost).includes('announcements-v1/'));assert(!JSON.stringify(readyPost).includes('object_path'));
 await db.query('UPDATE profile_announcements_private.assets SET user_id=$1 WHERE id=$2',[uc,U(3002)]);
 assert(!(await detail(invalidPhoto.snapshot,ib,'announcements')).items.some(i=>i.id===U(3001)));
 checks.push('announcement remains wholly absent for missing/reserved/wrong-owner assets; only ready exact lineage appears; private asset paths never returned');
 // The set-wise author gate must equal the pinned canonical owner function.
 for(const mutation of ["UPDATE auth.users SET deleted_at=now() WHERE id='"+ub+"'", "UPDATE account_lifecycle_private.account_states SET state='scheduled' WHERE account_user_id='"+ub+"'", "UPDATE public.identities SET status='inactive' WHERE id='"+ib+"'"]){
  await db.query('BEGIN');await db.query(mutation);const live=await db.query(`SELECT profile_announcements_private.public_owner($1,$2) canonical,EXISTS(SELECT 1 FROM profile_news_private.authors($2,$3) WHERE identity_id=$1) allowed`,[ib,ua,ia]);assert.equal(live.rows[0].canonical,null);assert.equal(live.rows[0].allowed,false);await db.query('ROLLBACK');
 }
 checks.push('set-wise author gate matches retained canonical account-deletion, account-state and identity-status fences');
 for(let n=0;n<26;n++)await listing(-300+n,ic,uc,at(10));
 const signedView=await start(),signedPage=await detail(signedView.snapshot,ic);
 assert.equal(signedPage.items.length,24);assert(signedPage.nextCursor);
 assert(JSON.parse(Buffer.from(signedPage.nextCursor,'base64').toString('utf8')).id.startsWith('-'));
 const signedNext=await detail(signedView.snapshot,ic,'listings',signedPage.nextCursor);
 assert.equal(signedNext.items.length,3);assert.equal(signedNext.nextCursor,null);
 assert.equal(new Set([...signedPage.items,...signedNext.items].map(i=>i.content_id)).size,27);
 checks.push('canonical signed-bigint listing IDs can be emitted at page boundary and continued without rejected cursor or duplicates');
 // Larger relational fan-in: no all-follow client list and one indexed anchor
 // seek per author. Measurements are fixture evidence, not a production SLA.
 await db.query(`INSERT INTO auth.users(id,created_at) SELECT ('10000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,now() FROM generate_series(1,1200)n;
 INSERT INTO account_lifecycle_private.account_states(account_user_id) SELECT id FROM auth.users WHERE id::text LIKE '10000000%';
 INSERT INTO public.identities(id,type,user_id,display_name) SELECT ('20000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'private',('10000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,'Synthetic author' FROM generate_series(1,1200)n;
 INSERT INTO public.identity_profiles(identity_id,slug,display_name,created_by_user_id) SELECT id,'synthetic-'||id::text,'Synthetic author',user_id FROM public.identities WHERE id::text LIKE '20000000%';
 INSERT INTO profile_following_private.pairs SELECT '${ia}',id,'${ua}',user_id,true,gen_random_uuid(),now() FROM public.identities WHERE id::text LIKE '20000000%';
 INSERT INTO public.listings(id,identity_id,user_id,created_at,status,active_until,title,description,price_kind,price_amount,currency,price_revision,category,subcategory,details,condition,country,city)
 SELECT 10000+n,('20000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,('10000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,now()-interval '2 hours','active',now()+interval '1 day','Synthetic item','text','fixed',20,'EUR',1,'vehicles','cars','{}','used','EE','Türi' FROM generate_series(1,1200)n;
 ANALYZE;`);
 const began=process.hrtime.bigint();const large=await start();performance.authors=1200;performance.first_page_ms=Number(process.hrtime.bigint()-began)/1e6;
 assert.equal(large.groups.length,10);assert(large.nextCursor);const next=await page(large.snapshot,large.nextCursor);
 assert(!next.groups.some(g=>large.groups.some(x=>x.publisher.identityId===g.publisher.identityId)));
 const plan=(await db.query(`EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) SELECT first_published_at FROM profile_news_private.events WHERE identity_id=$1 AND owner_user_id=$2
  AND first_published_at>=now()-interval '7 days' AND first_published_at<now() ORDER BY first_published_at DESC,kind,content_id LIMIT 1`,[ib,ub])).rows[0]['QUERY PLAN'];
 performance.author_seek_plan=plan;assert(JSON.stringify(plan).includes('profile_news_author_events'));
 assert(performance.first_page_ms<10000,'bounded fixture fan-in should finish below outer request budget');
 checks.push('1200-follow synthetic fan-in returns10groups; subsequent keyset has no duplicates; author event seek uses expected index');
 checks.push('every successful native RPC reply accepted by actual shared TypeScript protocol/card/announcement parsers');
 return {checks,performance};
}

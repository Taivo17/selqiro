import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {U,at,account,publish,source,finalize} from './helpers.mjs';
const require=createRequire(import.meta.url),load=require('../helpers/jobs-public-loader.cjs').loader();
const {parseNewsResponse}=load('src/entities/news/model/protocol.ts');
export async function checks({db,connect}){
 const checks=[],performance={},ua=U(1),ub=U(2),uc=U(3),ia=U(101),ib=U(102),ic=U(103),own=U(104);
 await account(db,ua,ia,'Reader');await account(db,ub,ib,'Followed provider');await account(db,uc,ic,'Unfollowed provider');
 await db.query("INSERT INTO public.identities(id,type,user_id,display_name) VALUES($1,'private',$2,'Other own')",[own,ua]);
 await db.query("INSERT INTO public.identity_profiles(identity_id,slug,display_name,created_by_user_id) VALUES($1,'other-own','Other own',$2)",[own,ua]);
 const asUser=async(user,role='authenticated')=>{const c=await connect();await c.query('SET ROLE '+role);await c.query("SELECT set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claim.role',$2,false)",[user??'',role]);return c;};
 const a=await asUser(ua),b=await asUser(ub),anon=await asUser(null,'anon'),service=await asUser(null,'service_role');
 const raw=async(c,fn,args)=>(await c.query('SELECT public.'+fn+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') result',args)).rows[0].result;
 const call=async(c,fn,args)=>{const wire=await raw(c,fn,args);parseNewsResponse(wire);return wire;};
 const start=(c=a,user=ua,identity=ia,period=0,anchor=null)=>call(c,'start_my_profile_news_v2',[user,identity,period,anchor]);
 const page=(snapshot,cursor=null)=>call(a,'get_my_profile_news_v2',[ua,ia,snapshot,cursor]);
 const detail=(snapshot,author,kind='services',cursor=null)=>call(a,'get_my_profile_news_author_v2',[ua,ia,snapshot,author,kind,cursor]);
 const fresh=snapshot=>call(a,'check_my_profile_news_v2',[ua,ia,snapshot]);
 const reject=async(promise,message)=>assert.rejects(promise,e=>e.message===message);
 const follow=(identity=ib,owner=ub)=>db.query(`INSERT INTO profile_following_private.pairs VALUES($1,$2,$3,$4,true,$5,now())
 ON CONFLICT(follower_identity_id,target_identity_id) DO UPDATE SET is_following=true,revision=excluded.revision,target_user_id=excluded.target_user_id`,[ia,identity,ua,owner,crypto.randomUUID()]);
 await publish(db,{id:U(1001),identity:ia,owner:ua});await publish(db,{id:U(1002),identity:own,owner:ua});await publish(db,{id:U(1003),identity:ic,owner:uc});
 let view=await start();assert.equal(view.groups.length,1);assert.equal(view.groups[0].publisher.identityId,ia);assert.equal(view.groups[0].previews.length,0);assert.equal(view.groups[0].services.length,1);
 for(const c of [anon,service])await assert.rejects(start(c));
 await reject(start(a,ua,own),'news_context_changed');await reject(start(a,ub,ib),'news_auth_changed');
 const old=await raw(a,'start_my_profile_news_v1',[ua,ia,0,null]);assert.equal(old.contract,'profile-news-v1');assert.equal(old.groups.length,0);
 await reject(page(old.snapshot),'news_snapshot_expired');
 await reject(raw(a,'get_my_profile_news_v1',[ua,ia,view.snapshot,null]),'news_snapshot_expired');
 await reject(start(a,ua,ia,1,old.snapshot),'news_snapshot_expired');
 checks.push('own service-only group without self-follow; other own identities and unfollowed profiles excluded; role/context fences retained; v1 shape and separate snapshot isolation preserved');
 const time=at(10);for(let n=1100;n<1130;n++)await publish(db,{id:U(n),identity:ib,owner:ub,time});
 await follow();view=await start();let group=view.groups.find(g=>g.publisher.identityId===ib);
 assert.equal(group.services.length,4);assert(group.hasMoreServices);assert.equal(group.previews.length,0);assert.equal(group.announcement,null);
 const collection=await detail(view.snapshot,ib),next=await detail(view.snapshot,ib,'services',collection.nextCursor);
 assert.equal(collection.items.length,24);assert(collection.nextCursor);assert.equal(next.items.length,6);assert.equal(next.nextCursor,null);
 assert.equal(new Set([...collection.items,...next.items].map(x=>x.content_id)).size,30);
 for(const kind of ['listings','announcements'])await reject(detail(view.snapshot,ib,kind,collection.nextCursor),'news_snapshot_invalid');
 const data=JSON.parse(Buffer.from(collection.nextCursor,'base64').toString('utf8'));
 for(const malformed of [[],null,1,{...data,v:1},{...data,kind:'horse_offer'},{...data,at:'tomorrow'},{...data,extra:true}])
  await reject(detail(view.snapshot,ib,'services',Buffer.from(JSON.stringify(malformed)).toString('base64')),'news_snapshot_invalid');
 await reject(detail(view.snapshot,ib,'jobs'),'news_input_invalid');
 checks.push('four service previews independent of listing slots; exact 24+6 service pagination and typed v2 cursor; cross-kind/v1/malformed cursor and unrequested jobs group refused');
 for(let n=1;n<7;n++)await db.query(`INSERT INTO public.listings(id,identity_id,user_id,created_at,status,active_until,title,description,price_kind,price_amount,currency,price_revision,category,subcategory,details,condition,country,city)
 VALUES($1,$2,$3,now()-interval '30 minutes','active',now()+interval '30 days','Product','Public text','fixed',20,'EUR',1,'vehicles','cars','{}','used','EE','Türi')`,[n,ib,ub]);
 await db.query(`INSERT INTO profile_announcements_private.posts(id,user_id,identity_id,revision,text,state,first_published_at,created_at,updated_at)
 VALUES($1,$2,$3,$4,'Public announcement','published',now()-interval '20 minutes',now()-interval '20 minutes',now()-interval '20 minutes')`,[U(1200),ub,ib,crypto.randomUUID()]);
 const mixed=await start(),mixedGroup=mixed.groups.find(g=>g.publisher.identityId===ib);
 assert.equal(mixedGroup.previews.length,4);assert.equal(mixedGroup.services.length,4);assert(mixedGroup.announcement);assert(mixedGroup.hasMoreListings);
 const oldMixed=await raw(a,'start_my_profile_news_v1',[ua,ia,0,null]);assert.equal(oldMixed.groups.length,1);assert.equal(oldMixed.groups[0].previews.length,4);assert(!('services' in oldMixed.groups[0]));
 checks.push('products and services coexist with independent four-card limits and announcement slot; old v1 still emits only its supported content');
 await db.query('BEGIN');await source(db,{id:U(1300),identity:ib,time:at(2)});const pending=await finalize(db,{id:U(1300),identity:ib,owner:ub,finish:false});
 assert.equal((await db.query('SELECT count(*)::int n FROM profile_news_private.service_events WHERE content_id=$1',[U(1300)])).rows[0].n,0);
 await db.query('COMMIT');const beforeFinal=await start();assert(!(await detail(beforeFinal.snapshot,ib)).items.some(i=>i.content_id===U(1300)));
 await db.query("UPDATE service_publication_private.commands SET state='published',publication_event_id=$1 WHERE attempt_id=$2",[pending.event,pending.attempt]);
 assert((await detail((await start()).snapshot,ib)).items.some(i=>i.content_id===U(1300)));assert.equal((await fresh(beforeFinal.snapshot)).hasNew,true);
 const eventBefore=(await db.query('SELECT * FROM profile_news_private.service_events WHERE content_id=$1',[U(1300)])).rows[0];
 const stable=await start(),anchor=stable.groups.find(g=>g.publisher.identityId===ib).anchor;
 await db.query("UPDATE public.services SET title='Edited service' WHERE id=$1",[U(1300)]);
 assert(!(await detail(stable.snapshot,ib)).items.some(i=>i.content_id===U(1300)));
 await finalize(db,{id:U(1300),identity:ib,owner:ub});
 await db.query("UPDATE public.services SET status='archived' WHERE id=$1",[U(1300)]);
 assert(!(await detail(stable.snapshot,ib)).items.some(i=>i.content_id===U(1300)));
 await db.query("UPDATE public.services SET status='published' WHERE id=$1",[U(1300)]);
 await db.query("UPDATE service_publication_private.activity SET active_until=active_until+interval '365 days',last_confirmed_at=now() WHERE service_id=$1",[U(1300)]);
 assert.deepEqual((await db.query('SELECT * FROM profile_news_private.service_events WHERE content_id=$1',[U(1300)])).rows[0],eventBefore);
 assert.equal((await detail(stable.snapshot,ib)).items.find(i=>i.content_id===U(1300)).title,'Edited service');
 assert.equal((await page(stable.snapshot)).groups.find(g=>g.publisher.identityId===ib).anchor,anchor);
 assert.equal((await fresh(stable.snapshot)).hasNew,false);
 await reject(db.query("UPDATE profile_news_private.service_events SET first_published_at=now() WHERE content_id=$1",[U(1300)]),'news_event_immutable');
 checks.push('only final command completion captures first publication; nonfinal edits disappear live; final edit, pause/resume and renewal preserve event/xid/order and do not signal a new publication');
 for(const [blocker,blocked] of [[ua,ub],[ub,ua]]){await db.query('INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES($1,$2)',[blocker,blocked]);assert(!(await page(stable.snapshot)).groups.some(g=>g.publisher.identityId===ib));await reject(detail(stable.snapshot,ib),'news_author_unavailable');await db.query('DELETE FROM public.user_blocks WHERE blocker_id=$1 AND blocked_id=$2',[blocker,blocked]);}
 await db.query("INSERT INTO provider_controls_private.hidden_providers VALUES($1,$2,now()+interval '1 hour')",[ua,ib]);assert(!(await page(stable.snapshot)).groups.some(g=>g.publisher.identityId===ib));await db.query('DELETE FROM provider_controls_private.hidden_providers');
 for(const [change,restore] of [
  ["UPDATE auth.users SET banned_until=now()+interval '1 hour' WHERE id=$1","UPDATE auth.users SET banned_until=NULL WHERE id=$1"],
  ["UPDATE auth.users SET deleted_at=now() WHERE id=$1","UPDATE auth.users SET deleted_at=NULL WHERE id=$1"],
  ["UPDATE account_lifecycle_private.account_states SET state='scheduled' WHERE account_user_id=$1","UPDATE account_lifecycle_private.account_states SET state='active' WHERE account_user_id=$1"]]){
  await db.query(change,[ub]);assert(!(await page(stable.snapshot)).groups.some(g=>g.publisher.identityId===ib));await db.query(restore,[ub]);
 }
 await db.query("UPDATE service_publication_private.activity SET active_until=now()-interval '1 second',started_at=now()-interval '1 day',last_confirmed_at=NULL WHERE service_id=$1",[U(1300)]);
 assert(!(await detail(stable.snapshot,ib)).items.some(i=>i.content_id===U(1300)));
 await db.query("UPDATE service_publication_private.activity SET active_until=now()+interval '1 day' WHERE service_id=$1",[U(1300)]);
 await db.query("INSERT INTO owner_content_removal_private.receipts VALUES('service',$1)",[U(1300)]);
 assert(!(await detail(stable.snapshot,ib)).items.some(i=>i.content_id===U(1300)));await db.query('DELETE FROM owner_content_removal_private.receipts WHERE content_id=$1',[U(1300)]);
 await db.query('UPDATE public.services SET identity_id=$1 WHERE id=$2',[ic,U(1300)]);assert(!(await detail(stable.snapshot,ib)).items.some(i=>i.content_id===U(1300)));await db.query('UPDATE public.services SET identity_id=$1 WHERE id=$2',[ib,U(1300)]);
 checks.push('live service visibility rechecks both block directions, provider hiding, unavailable/deleted account, expiry, deletion marker and source identity ownership');
 const compatibleId='60000000-0000-0000-0000-000000001399';
 await publish(db,{id:compatibleId,identity:ib,owner:ub,time:at(1.5)});
 const compatibleView=await start();assert((await detail(compatibleView.snapshot,ib)).items.some(i=>i.content_id===compatibleId));
 const compatibleCursor=Buffer.from(JSON.stringify({...data,view:compatibleView.snapshot,kind:'service',id:compatibleId})).toString('base64');
 await detail(compatibleView.snapshot,ib,'services',compatibleCursor);
 checks.push('service UUID acceptance matches canonical service contract without imposing stricter publication or cursor rules');
 const long='🌳'.repeat(5000);await publish(db,{id:U(1400),identity:ib,owner:ub,time:at(1),description:long,images:10});
 const bounded=(await detail((await start()).snapshot,ib)).items.find(i=>i.content_id===U(1400));
 assert.equal(Array.from(bounded.description).length,280);assert.equal(bounded.images.length,1);assert.equal(bounded.price_amount,'25.50');assert.equal(bounded.price_type,'hourly');assert.equal(bounded.identity_id,ib);
 assert.equal((await db.query('SELECT length(description) n FROM public.services WHERE id=$1',[U(1400)])).rows[0].n,5000);
 const image=bounded.images[0].id,slot=crypto.randomUUID(),attempt=crypto.randomUUID(),ready=crypto.randomUUID(),object=crypto.randomUUID();
 await db.query('INSERT INTO service_publication_private.gallery(image_id,service_id,slot_id,attempt_id,ready_id,object_id) VALUES($1,$2,$3,$4,$5,$6)',[image,U(1400),slot,attempt,ready,object]);
 await db.query("INSERT INTO listing_publication_private.web_images VALUES($1,$2,'ready',$3)",[slot,attempt,ready]);
 const mediaView=await start();assert((await detail(mediaView.snapshot,ib)).items.some(i=>i.content_id===U(1400)));
 await db.query("UPDATE listing_publication_private.web_images SET state='reserved' WHERE slot_id=$1",[slot]);assert(!(await detail(mediaView.snapshot,ib)).items.some(i=>i.content_id===U(1400)));
 await db.query("UPDATE listing_publication_private.web_images SET state='ready' WHERE slot_id=$1",[slot]);
 await db.query('INSERT INTO listing_publication_private.cleanup VALUES($1)',[object]);assert(!(await detail(mediaView.snapshot,ib)).items.some(i=>i.content_id===U(1400)));
 await db.query('DELETE FROM listing_publication_private.cleanup WHERE object_id=$1',[object]);
 checks.push('canonical service price/identity/media preserved; News description bounded to 280 Unicode characters and first image without source mutation; reserved/cleanup-bound managed images suppress service live');
 const late=await connect();await late.query('BEGIN;SAVEPOINT nested');await publish(late,{id:U(1500),identity:ib,owner:ub,time:at(0.5)},{transaction:false});
 const lateView=await start();await late.query('RELEASE SAVEPOINT nested;COMMIT');
 assert(!(await detail(lateView.snapshot,ib)).items.some(i=>i.content_id===U(1500)));assert.equal((await fresh(lateView.snapshot)).hasNew,true);
 assert((await detail((await start()).snapshot,ib)).items.some(i=>i.content_id===U(1500)));
 checks.push('native concurrent final publication inside subtransaction committed after view stays outside captured snapshot; refresh admits it');
 const business=U(1700),businessIdentity=U(1701);
 await db.query('INSERT INTO public.business_accounts(id,owner_user_id) VALUES($1,$2)',[business,ub]);
 await db.query('INSERT INTO public.business_members(business_account_id,user_id) VALUES($1,$2),($1,$3)',[business,ub,uc]);
 await db.query("INSERT INTO public.identities(id,type,business_account_id,display_name) VALUES($1,'business',$2,'Business provider')",[businessIdentity,business]);
 await db.query("INSERT INTO public.identity_profiles(identity_id,slug,display_name,created_by_user_id) VALUES($1,'business-provider','Business provider',$2)",[businessIdentity,uc]);
 const memberClient=await asUser(uc);
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[businessIdentity,uc]);
 assert.equal((await memberClient.query('SELECT public.current_user_has_identity_access($1) allowed',[businessIdentity])).rows[0].allowed,true);
 await publish(db,{id:U(1702),identity:businessIdentity,owner:ub});
 await publish(db,{id:U(1703),identity:businessIdentity,owner:ub,actor:uc});
 const businessEvents=(await db.query('SELECT * FROM profile_news_private.service_events WHERE identity_id=$1 ORDER BY content_id',[businessIdentity])).rows;
 assert.equal(businessEvents.length,2);assert(businessEvents.every(e=>e.owner_user_id===ub));
 await follow(businessIdentity,ub);const businessView=await start();
 assert.equal((await detail(businessView.snapshot,businessIdentity)).items.length,2);
 await db.query("UPDATE public.services SET title='Edited by business member' WHERE id=$1",[U(1702)]);
 await finalize(db,{id:U(1702),identity:businessIdentity,owner:ub,actor:uc});
 assert.equal((await detail(businessView.snapshot,businessIdentity)).items.find(i=>i.content_id===U(1702)).title,'Edited by business member');
 assert.deepEqual((await db.query('SELECT * FROM profile_news_private.service_events WHERE identity_id=$1 ORDER BY content_id',[businessIdentity])).rows,businessEvents);
 await db.query("UPDATE public.business_members SET status='inactive' WHERE business_account_id=$1 AND user_id=$2",[business,uc]);
 assert.equal((await memberClient.query('SELECT public.current_user_has_identity_access($1) allowed',[businessIdentity])).rows[0].allowed,false);
 await db.query("UPDATE account_lifecycle_private.account_states SET state='scheduled' WHERE account_user_id=$1",[uc]);
 assert.equal((await detail(businessView.snapshot,businessIdentity)).items.length,2,'business-owned content survives former member removal/account inactivity');
 await db.query("UPDATE account_lifecycle_private.account_states SET state='active' WHERE account_user_id=$1",[uc]);
 checks.push('authorized non-owner member publications bind the canonical owner; member edits preserve owner publications and ledger; member removal or account inactivity does not retract business-owned services');
 await db.query('UPDATE public.business_accounts SET owner_user_id=$1 WHERE id=$2',[uc,business]);
 assert(!(await page(businessView.snapshot)).groups.some(g=>g.publisher.identityId===businessIdentity));
 await follow(businessIdentity,uc);const transferred=await start();
 assert(!(await page(transferred.snapshot)).groups.some(g=>g.publisher.identityId===businessIdentity));
 assert.equal((await detail(transferred.snapshot,businessIdentity)).items.length,0,'re-following a new owner does not adopt old captured events');
 await publish(db,{id:U(1704),identity:businessIdentity,owner:uc,actor:ub,time:at(1)});
 const newOwnerView=await start(),newOwnerItems=(await detail(newOwnerView.snapshot,businessIdentity)).items;
 assert.deepEqual(newOwnerItems.map(i=>i.content_id),[U(1704)]);
 assert.equal((await db.query('SELECT owner_user_id FROM profile_news_private.service_events WHERE content_id=$1',[U(1704)])).rows[0].owner_user_id,uc);
 await db.query('UPDATE public.business_accounts SET owner_user_id=$1 WHERE id=$2',[ub,business]);
 await db.query('DELETE FROM profile_following_private.pairs WHERE follower_identity_id=$1 AND target_identity_id=$2',[ia,businessIdentity]);
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ic,uc]);
 checks.push('canonical owner transfer cannot adopt existing News events even after re-follow; a new member publication after transfer captures the new canonical owner');
 await publish(db,{id:U(1600),identity:ib,owner:ub,time:at(8*24*60)});const rootView=await start();assert(rootView.hasOlder);
 const earlier=await start(a,ua,ia,1,rootView.snapshot);assert.equal(earlier.windowEnd,rootView.windowStart);assert.equal(earlier.expiresAt,rootView.expiresAt);
 assert((await detail(earlier.snapshot,ib)).items.some(i=>i.content_id===U(1600)));
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[own,ua]);await reject(page(rootView.snapshot),'news_context_changed');await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ia,ua]);
 await follow(ic,uc);await reject(page(rootView.snapshot),'news_context_changed');
 const expiry=await start();await db.query("UPDATE profile_news_private.views_v2 SET expires_at=expires_at-interval '1 hour',created_at=created_at-interval '1 hour' WHERE id=$1",[expiry.snapshot]);await reject(page(expiry.snapshot),'news_snapshot_expired');
 await reject(call(b,'get_my_profile_news_v2',[ub,ib,rootView.snapshot,null]),'news_snapshot_expired');
 for(const relation of ['service_events','events_v2','views_v2'])await assert.rejects(a.query('SELECT * FROM profile_news_private.'+relation));
 checks.push('service history follows original 168-hour periods and snapshot expiry; active-profile/follow changes invalidate; foreign/expired views and all private storage denied');
 // More than one full group page with service-only authors and equal timestamps.
 const groupTime=at(3);for(let n=0;n<22;n++){const user=U(3000+n),identity=U(4000+n);await account(db,user,identity,'Provider '+n);await publish(db,{id:U(5000+n),identity,owner:user,time:groupTime});await follow(identity,user);}
 await db.query('ANALYZE');const began=process.hrtime.bigint(),many=await start();performance.first_page_ms=Number(process.hrtime.bigint()-began)/1e6;
 assert.equal(many.groups.length,10);assert(many.nextCursor);const groupIds=many.groups.map(g=>g.publisher.identityId);let cursor=many.nextCursor;
 while(cursor){const p=await page(many.snapshot,cursor);groupIds.push(...p.groups.map(g=>g.publisher.identityId));cursor=p.nextCursor;}
 assert.equal(new Set(groupIds).size,groupIds.length);assert.equal(groupIds.length,25);
 const plan=(await db.query(`EXPLAIN (ANALYZE,FORMAT JSON) SELECT first_published_at FROM profile_news_private.events_v2 WHERE identity_id=$1 AND owner_user_id=$2
 AND first_published_at>=now()-interval '7 days' AND first_published_at<now() ORDER BY first_published_at DESC,kind,content_id LIMIT 1`,[ib,ub])).rows[0]['QUERY PLAN'];
 performance.author_seek_plan=plan;assert(performance.first_page_ms<10000);
 checks.push('25 mixed and service-only authors paginate 10/10/5 with deterministic equal-time ordering, no duplicates and bounded latency');
 checks.push('all successful v2 SQL replies accepted by actual shared TypeScript News and canonical service parsers');
 return {checks,performance};
}

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {U,at,account,publish,source,finalize} from './helpers.mjs';
import {publish as publishService} from '../profile-news-services-v1/helpers.mjs';
import {avatarRegression} from './avatar-fixture.mjs';
const require=createRequire(import.meta.url),load=require('../helpers/jobs-public-loader.cjs').loader();
const {parseNewsResponse}=load('src/entities/news/model/protocol.ts');
const {parsePublicJob}=load('src/entities/job/model/jobParsers.ts');
export async function checks({db,connect}){
 const checks=[],performance={},ua=U(1),ub=U(2),uc=U(3),ia=U(101),ib=U(102),ic=U(103),own=U(104);
 await account(db,ua,ia,'Reader');await account(db,ub,ib,'Followed employer');await account(db,uc,ic,'Unfollowed employer');
 await db.query("INSERT INTO public.identities(id,type,user_id,display_name) VALUES($1,'private',$2,'Other own')",[own,ua]);
 await db.query("INSERT INTO public.identity_profiles(identity_id,slug,display_name,created_by_user_id) VALUES($1,'jobs-other-own','Other own',$2)",[own,ua]);
 const asUser=async(user,role='authenticated')=>{const c=await connect();await c.query('SET ROLE '+role);await c.query("SELECT set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claim.role',$2,false)",[user??'',role]);return c;};
 const a=await asUser(ua),b=await asUser(ub),anon=await asUser(null,'anon'),service=await asUser(null,'service_role');
 const raw=async(c,fn,args)=>(await c.query('SELECT public.'+fn+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') result',args)).rows[0].result;
 const call=async(c,fn,args)=>{const wire=await raw(c,fn,args);parseNewsResponse(wire);return wire;};
 const start=(c=a,user=ua,identity=ia,period=0,anchor=null)=>call(c,'start_my_profile_news_v3',[user,identity,period,anchor]);
 const page=(snapshot,cursor=null)=>call(a,'get_my_profile_news_v3',[ua,ia,snapshot,cursor]);
 const detail=(snapshot,author,kind='jobs',cursor=null)=>call(a,'get_my_profile_news_author_v3',[ua,ia,snapshot,author,kind,cursor]);
 const fresh=snapshot=>call(a,'check_my_profile_news_v3',[ua,ia,snapshot]);
 const reject=async(promise,message)=>assert.rejects(promise,e=>e.message===message);
 const follow=(identity=ib,owner=ub)=>db.query(`INSERT INTO profile_following_private.pairs VALUES($1,$2,$3,$4,true,$5,now())
 ON CONFLICT(follower_identity_id,target_identity_id) DO UPDATE SET is_following=true,revision=excluded.revision,target_user_id=excluded.target_user_id`,[ia,identity,ua,owner,crypto.randomUUID()]);
 await publish(db,{id:U(1001),identity:ia,owner:ua});await publish(db,{id:U(1002),identity:own,owner:ua});await publish(db,{id:U(1003),identity:ic,owner:uc});
 let view=await start();assert.equal(view.groups.length,1);assert.equal(view.groups[0].publisher.identityId,ia);assert.equal(view.groups[0].jobs.length,1);assert.equal(view.groups[0].services.length,0);
 for(const c of [anon,service])await assert.rejects(start(c));
 await reject(start(a,ua,own),'news_context_changed');await reject(start(a,ub,ib),'news_auth_changed');
 for(const version of [1,2]){
  const old=await raw(a,'start_my_profile_news_v'+version,[ua,ia,0,null]);assert.equal(old.contract,'profile-news-v'+version);assert.equal(old.groups.length,0);
  await reject(page(old.snapshot),'news_snapshot_expired');
  await reject(raw(a,'get_my_profile_news_v'+version,[ua,ia,view.snapshot,null]),'news_snapshot_expired');
  await reject(start(a,ua,ia,1,old.snapshot),'news_snapshot_expired');
 }
 checks.push('own job-only group without self-follow; other own identities and unfollowed profiles excluded; role/context fences retained; v1/v2 shape and separate snapshot isolation preserved');
 const time=at(10);for(let n=1100;n<1130;n++)await publish(db,{id:U(n),identity:ib,owner:ub,time,workplace:['on_site','remote','hybrid'][n%3],employment:n%2?'task':'permanent',salary:100});
 await follow();view=await start();let group=view.groups.find(g=>g.publisher.identityId===ib);
 assert.equal(group.jobs.length,4);assert(group.hasMoreJobs);assert.equal(group.previews.length,0);assert.equal(group.announcement,null);
 const collection=await detail(view.snapshot,ib),next=await detail(view.snapshot,ib,'jobs',collection.nextCursor);
 assert.equal(collection.items.length,24);assert(collection.nextCursor);assert.equal(next.items.length,6);assert.equal(next.nextCursor,null);
 const all=[...collection.items,...next.items];assert.equal(new Set(all.map(x=>x.content_id)).size,30);all.forEach(item=>parsePublicJob(item));
 assert.deepEqual(new Set(all.map(x=>x.content.workplaceType)),new Set(['on_site','remote','hybrid']));assert(all.some(x=>x.content.employmentType==='task'));
 for(const kind of ['listings','services','announcements'])await reject(detail(view.snapshot,ib,kind,collection.nextCursor),'news_snapshot_invalid');
 const data=JSON.parse(Buffer.from(collection.nextCursor,'base64').toString('utf8'));
 for(const malformed of [[],null,1,{...data,v:2},{...data,kind:'service'},{...data,at:'tomorrow'},{...data,extra:true}, {...data,id:'00000000-0000-0000-0000-000000000000'}])
  await reject(detail(view.snapshot,ib,'jobs',Buffer.from(JSON.stringify(malformed)).toString('base64')),'news_snapshot_invalid');
 checks.push('four independent job previews and exact 24+6 collection; all workplace modes including remote and tasks visible; deterministic ties and typed v3 cursor refuse cross-kind/v2/malformed values');
 for(let n=1;n<7;n++)await db.query(`INSERT INTO public.listings(id,identity_id,user_id,created_at,status,active_until,title,description,price_kind,price_amount,currency,price_revision,category,subcategory,details,condition,country,city)
 VALUES($1,$2,$3,now()-interval '30 minutes','active',now()+interval '30 days','Product','Public text','fixed',20,'EUR',1,'vehicles','cars','{}','used','EE','Türi')`,[n,ib,ub]);
 for(let n=1200;n<1206;n++)await publishService(db,{id:U(n),identity:ib,owner:ub,time:at(15)});
 await db.query(`INSERT INTO profile_announcements_private.posts(id,user_id,identity_id,revision,text,state,first_published_at,created_at,updated_at)
 VALUES($1,$2,$3,$4,'Public announcement','published',now()-interval '20 minutes',now()-interval '20 minutes',now()-interval '20 minutes')`,[U(1250),ub,ib,crypto.randomUUID()]);
 const mixed=await start(),mixedGroup=mixed.groups.find(g=>g.publisher.identityId===ib);
 assert.equal(mixedGroup.previews.length,4);assert.equal(mixedGroup.services.length,4);assert.equal(mixedGroup.jobs.length,4);assert(mixedGroup.announcement);assert(mixedGroup.hasMoreListings&&mixedGroup.hasMoreServices&&mixedGroup.hasMoreJobs);
 const oldMixed=await raw(a,'start_my_profile_news_v2',[ua,ia,0,null]);assert(!('jobs' in oldMixed.groups[0]));assert.equal(oldMixed.groups[0].services.length,4);
 checks.push('products, services, employment/tasks and announcement coexist with independent preview limits; retained v2 excludes jobs without losing its supported content');
 await source(db,{id:U(1300),identity:ib,owner:ub,time:at(2)});
 assert.equal((await db.query('SELECT count(*)::int n FROM profile_news_private.job_events WHERE content_id=$1',[U(1300)])).rows[0].n,0);
 const beforeFinal=await start();assert(!(await detail(beforeFinal.snapshot,ib)).items.some(i=>i.content_id===U(1300)));
 const receipt=await finalize(db,{id:U(1300),identity:ib,owner:ub});assert((await detail((await start()).snapshot,ib)).items.some(i=>i.content_id===U(1300)));assert.equal((await fresh(beforeFinal.snapshot)).hasNew,true);
 const eventBefore=(await db.query('SELECT * FROM profile_news_private.job_events WHERE content_id=$1',[U(1300)])).rows[0];
 const stable=await start(),anchor=stable.groups.find(g=>g.publisher.identityId===ib).anchor;
 await db.query("UPDATE public.jobs SET title='Edited job',edit_revision=edit_revision+1,updated_at=now() WHERE id=$1",[U(1300)]);
 assert.equal((await detail(stable.snapshot,ib)).items.find(i=>i.content_id===U(1300)).content.title,'Edited job');
 for(const status of ['paused','closed']){await db.query('UPDATE public.jobs SET status=$1 WHERE id=$2',[status,U(1300)]);assert(!(await detail(stable.snapshot,ib)).items.some(i=>i.content_id===U(1300)));}
 await db.query("UPDATE public.jobs SET status='published',active_until=active_until+interval '365 days',last_confirmed_at=now() WHERE id=$1",[U(1300)]);
 assert.deepEqual((await db.query('SELECT * FROM profile_news_private.job_events WHERE content_id=$1',[U(1300)])).rows[0],eventBefore);
 assert.equal((await page(stable.snapshot)).groups.find(g=>g.publisher.identityId===ib).anchor,anchor);assert.equal((await fresh(stable.snapshot)).hasNew,false);
 await reject(db.query("UPDATE profile_news_private.job_events SET first_published_at=now() WHERE content_id=$1",[U(1300)]),'news_event_immutable');
 await db.query("UPDATE jobs_private.requests SET result=jsonb_set(result,'{changed}','false') WHERE actor_user_id=$1 AND request_key=$2",[receipt.actor,receipt.key]);
 assert(!(await detail(stable.snapshot,ib)).items.some(i=>i.content_id===U(1300)));
 await db.query('UPDATE jobs_private.requests SET result=$1 WHERE actor_user_id=$2 AND request_key=$3',[JSON.stringify(receipt.result),receipt.actor,receipt.key]);
 assert((await detail(stable.snapshot,ib)).items.some(i=>i.content_id===U(1300)));
 await db.query('BEGIN');await publish(db,{id:U(1301),identity:ib,owner:ub},{transaction:false});await db.query('ROLLBACK');
 assert.equal((await db.query('SELECT count(*)::int n FROM profile_news_private.job_events WHERE content_id=$1',[U(1301)])).rows[0].n,0);
 checks.push('only completed publish receipt captures saved first publication; edits, close/pause/resume and renew retain time/xid/order; lost receipt finality hides job; publication rollback rolls back event; immutable ledger rejects updates');
 for(const [blocker,blocked] of [[ua,ub],[ub,ua]]){await db.query('INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES($1,$2)',[blocker,blocked]);assert(!(await page(stable.snapshot)).groups.some(g=>g.publisher.identityId===ib));await reject(detail(stable.snapshot,ib),'news_author_unavailable');await db.query('DELETE FROM public.user_blocks WHERE blocker_id=$1 AND blocked_id=$2',[blocker,blocked]);}
 await db.query("INSERT INTO provider_controls_private.hidden_providers VALUES($1,$2,now()+interval '1 hour')",[ua,ib]);assert(!(await page(stable.snapshot)).groups.some(g=>g.publisher.identityId===ib));await db.query('DELETE FROM provider_controls_private.hidden_providers');
 for(const [change,restore] of [
  ["UPDATE auth.users SET banned_until=now()+interval '1 hour' WHERE id=$1","UPDATE auth.users SET banned_until=NULL WHERE id=$1"],
  ["UPDATE auth.users SET deleted_at=now() WHERE id=$1","UPDATE auth.users SET deleted_at=NULL WHERE id=$1"],
  ["UPDATE account_lifecycle_private.account_states SET state='scheduled' WHERE account_user_id=$1","UPDATE account_lifecycle_private.account_states SET state='active' WHERE account_user_id=$1"]]){
  await db.query(change,[ub]);assert(!(await page(stable.snapshot)).groups.some(g=>g.publisher.identityId===ib));await db.query(restore,[ub]);
 }
 await db.query("UPDATE public.jobs SET active_until=now()-interval '1 second' WHERE id=$1",[U(1300)]);assert(!(await detail(stable.snapshot,ib)).items.some(i=>i.content_id===U(1300)));
 await db.query("UPDATE public.jobs SET active_until=now()+interval '1 day' WHERE id=$1",[U(1300)]);
 await db.query("INSERT INTO owner_content_removal_private.receipts VALUES('job',$1)",[U(1300)]);assert(!(await detail(stable.snapshot,ib)).items.some(i=>i.content_id===U(1300)));await db.query('DELETE FROM owner_content_removal_private.receipts WHERE content_id=$1',[U(1300)]);
 await db.query('UPDATE public.jobs SET identity_id=$1 WHERE id=$2',[ic,U(1300)]);assert(!(await detail(stable.snapshot,ib)).items.some(i=>i.content_id===U(1300)));await db.query('UPDATE public.jobs SET identity_id=$1 WHERE id=$2',[ib,U(1300)]);
 await db.query("UPDATE public.jobs SET published_at=published_at-interval '1 second' WHERE id=$1",[U(1300)]);assert(!(await detail(stable.snapshot,ib)).items.some(i=>i.content_id===U(1300)));await db.query("UPDATE public.jobs SET published_at=published_at+interval '1 second' WHERE id=$1",[U(1300)]);
 checks.push('live job visibility rechecks both block directions, provider hiding, unavailable/deleted account, expiry, permanent removal, source identity and saved publication-time integrity');
 const compatibleId='70000000-0000-0000-0000-000000001399';await publish(db,{id:compatibleId,identity:ib,owner:ub,time:at(1.5)});
 const compatibleView=await start();assert((await detail(compatibleView.snapshot,ib)).items.some(i=>i.content_id===compatibleId));
 await detail(compatibleView.snapshot,ib,'jobs',Buffer.from(JSON.stringify({...data,view:compatibleView.snapshot,kind:'job',id:compatibleId})).toString('base64'));
 for(const [offset,space] of ['\n','\t','\u00a0','\ufeff'].entries()){
  const id=U(1400+offset),long='x'.repeat(279)+space+'more';await publish(db,{id,identity:ib,owner:ub,time:at(1),description:long});
  const bounded=(await detail((await start()).snapshot,ib)).items.find(i=>i.content_id===id);assert.equal(bounded.content.description,'x'.repeat(279));parsePublicJob(bounded);
  assert.equal((await db.query('SELECT description FROM public.jobs WHERE id=$1',[id])).rows[0].description,long);
 }
 await publish(db,{id:U(1409),identity:ib,owner:ub,time:at(1),description:'🌳'.repeat(5000)});
 const bounded=(await detail((await start()).snapshot,ib)).items.find(i=>i.content_id===U(1409));assert.equal(Array.from(bounded.content.description).length,280);parsePublicJob(bounded);
 checks.push('canonical nonzero UUID/money/content schema preserved; preview bounded to 280 Unicode characters with JS-compatible trailing whitespace trim; full source content unchanged');
 const late=await connect();await late.query('BEGIN;SAVEPOINT nested');await publish(late,{id:U(1500),identity:ib,owner:ub,time:at(0.5)},{transaction:false});
 const lateView=await start();await late.query('RELEASE SAVEPOINT nested;COMMIT');assert(!(await detail(lateView.snapshot,ib)).items.some(i=>i.content_id===U(1500)));assert.equal((await fresh(lateView.snapshot)).hasNew,true);assert((await detail((await start()).snapshot,ib)).items.some(i=>i.content_id===U(1500)));
 checks.push('native concurrent publish receipt in subtransaction committed after view stays outside snapshot; refresh admits it');
 const avatarView=await start();checks.push(...await avatarRegression(db,{identity:ib,view:avatarView,page,detail}));
 const business=U(1700),businessIdentity=U(1701);
 await db.query('INSERT INTO public.business_accounts(id,owner_user_id) VALUES($1,$2)',[business,ub]);await db.query('INSERT INTO public.business_members(business_account_id,user_id) VALUES($1,$2),($1,$3)',[business,ub,uc]);
 await db.query("INSERT INTO public.identities(id,type,business_account_id,display_name) VALUES($1,'business',$2,'Business employer')",[businessIdentity,business]);
 await db.query("INSERT INTO public.identity_profiles(identity_id,slug,display_name,created_by_user_id) VALUES($1,'business-employer','Business employer',$2)",[businessIdentity,uc]);
 await publish(db,{id:U(1702),identity:businessIdentity,owner:ub});await publish(db,{id:U(1703),identity:businessIdentity,owner:ub,actor:uc});
 const businessEvents=(await db.query('SELECT * FROM profile_news_private.job_events WHERE identity_id=$1 ORDER BY content_id',[businessIdentity])).rows;assert(businessEvents.every(e=>e.owner_user_id===ub));
 await follow(businessIdentity,ub);const businessView=await start();assert.equal((await detail(businessView.snapshot,businessIdentity)).items.length,2);
 await db.query("UPDATE public.business_members SET status='inactive' WHERE business_account_id=$1 AND user_id=$2",[business,uc]);await db.query("UPDATE account_lifecycle_private.account_states SET state='scheduled' WHERE account_user_id=$1",[uc]);
 assert.equal((await detail(businessView.snapshot,businessIdentity)).items.length,2);await db.query("UPDATE account_lifecycle_private.account_states SET state='active' WHERE account_user_id=$1",[uc]);
 await db.query('UPDATE public.business_accounts SET owner_user_id=$1 WHERE id=$2',[uc,business]);assert(!(await page(businessView.snapshot)).groups.some(g=>g.publisher.identityId===businessIdentity));
 await follow(businessIdentity,uc);const transferred=await start();assert.equal((await detail(transferred.snapshot,businessIdentity)).items.length,0);
 await publish(db,{id:U(1704),identity:businessIdentity,owner:uc,actor:ub,time:at(1)});assert.deepEqual((await detail((await start()).snapshot,businessIdentity)).items.map(i=>i.content_id),[U(1704)]);
 assert.deepEqual((await db.query('SELECT * FROM profile_news_private.job_events WHERE content_id=ANY($1::text[]) ORDER BY content_id',[[U(1702),U(1703)]])).rows,businessEvents);
 await db.query('DELETE FROM profile_following_private.pairs WHERE follower_identity_id=$1 AND target_identity_id=$2',[ia,businessIdentity]);
 checks.push('member publish binds canonical business owner; former member inactivity does not retract owned content; transfer/re-follow cannot adopt old events; new publication captures new owner');
 await publish(db,{id:U(1600),identity:ib,owner:ub,time:at(8*24*60)});const rootView=await start();assert(rootView.hasOlder);
 const earlier=await start(a,ua,ia,1,rootView.snapshot);assert.equal(earlier.windowEnd,rootView.windowStart);assert.equal(earlier.expiresAt,rootView.expiresAt);assert((await detail(earlier.snapshot,ib)).items.some(i=>i.content_id===U(1600)));
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[own,ua]);await reject(page(rootView.snapshot),'news_context_changed');await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ia,ua]);
 await follow(ic,uc);await reject(page(rootView.snapshot),'news_context_changed');
 const expiry=await start();await db.query("UPDATE profile_news_private.views_v3 SET expires_at=expires_at-interval '1 hour',created_at=created_at-interval '1 hour' WHERE id=$1",[expiry.snapshot]);await reject(page(expiry.snapshot),'news_snapshot_expired');await reject(call(b,'get_my_profile_news_v3',[ub,ib,rootView.snapshot,null]),'news_snapshot_expired');
 for(const relation of ['job_events','events_v3','views_v3'])await assert.rejects(a.query('SELECT * FROM profile_news_private.'+relation));
 checks.push('original job history stays in 168-hour periods; profile/follow scope changes and expiry invalidate views; foreign views and all private tables denied');
 const groupTime=at(3);for(let n=0;n<22;n++){const user=U(3000+n),identity=U(4000+n);await account(db,user,identity,'Employer '+n);await publish(db,{id:U(5000+n),identity,owner:user,time:groupTime});await follow(identity,user);}
 await db.query('ANALYZE');const began=process.hrtime.bigint(),many=await start();performance.first_page_ms=Number(process.hrtime.bigint()-began)/1e6;
 assert.equal(many.groups.length,10);assert(many.nextCursor);const groupIds=many.groups.map(g=>g.publisher.identityId);let cursor=many.nextCursor;
 while(cursor){const p=await page(many.snapshot,cursor);groupIds.push(...p.groups.map(g=>g.publisher.identityId));cursor=p.nextCursor;}
 assert.equal(new Set(groupIds).size,25);assert.equal(groupIds.length,25);
 performance.author_seek_plan=(await db.query(`EXPLAIN (ANALYZE,FORMAT JSON) SELECT first_published_at FROM profile_news_private.events_v3 WHERE identity_id=$1 AND owner_user_id=$2
 AND first_published_at>=now()-interval '7 days' AND first_published_at<now() ORDER BY first_published_at DESC,kind,content_id LIMIT 1`,[ib,ub])).rows[0]['QUERY PLAN'];assert(performance.first_page_ms<10000);
 checks.push('25 mixed and job-only authors paginate 10/10/5 with deterministic equal-time ordering, no duplicates and bounded latency');
 checks.push('all successful v3 SQL replies accepted by actual shared TypeScript News and canonical job parsers');
 return {checks,performance};
}

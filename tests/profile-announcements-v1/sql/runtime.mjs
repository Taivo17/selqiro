import assert from 'node:assert/strict';
import crypto from 'node:crypto';
export async function runtimeChecks({db,connect,checks}) {
 const U=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
 const ua=U(1),ub=U(2),uc=U(3),ia=U(101),ib=U(102),ic=U(103),own=U(104),business=U(201),xi=U(301);
 const rev=()=>crypto.randomUUID(), sh='a'.repeat(64), wh='b'.repeat(64);
 await db.query('INSERT INTO auth.users(id,created_at) VALUES($1,now()),($2,now()),($3,now());',[ua,ub,uc]);
 await db.query('INSERT INTO public.profiles(id) VALUES($1),($2),($3)',[ua,ub,uc]);
 await db.query('INSERT INTO account_lifecycle_private.account_states(account_user_id) VALUES($1),($2),($3)',[ua,ub,uc]);
 await db.query('INSERT INTO public.business_accounts(id,owner_user_id) VALUES($1,$2)',[business,ua]);
 await db.query('INSERT INTO public.business_members(business_account_id,user_id) VALUES($1,$2)',[business,ua]);
 await db.query("INSERT INTO public.identities(id,type,user_id,business_account_id) VALUES($1,'private',$2,NULL),($3,'private',$4,NULL),($5,'private',$6,NULL),($7,'private',$2,NULL),($8,'business',NULL,$9)",[ia,ua,ib,ub,ic,uc,own,xi,business]);
 await db.query("INSERT INTO public.identity_profiles(identity_id,slug,created_by_user_id) VALUES($1,'author-a',$2),($3,'reader-b',$4),($5,'other-c',$6),($7,'own-other',$2),($8,'business-a',$6)",[ia,ua,ib,ub,ic,uc,own,xi]);
 await db.query('UPDATE public.profiles SET active_identity_id=CASE id WHEN $1 THEN $2::uuid WHEN $3 THEN $4::uuid ELSE $5::uuid END',[ua,ia,ub,ib,ic]);
 const asUser=async(user,role='authenticated')=>{const c=await connect();await c.query('SET ROLE '+role);await c.query("SELECT set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claim.role',$2,false)",[user??'',role]);return c;};
 const a=await asUser(ua),a2=await asUser(ua),b=await asUser(ub),anon=await asUser(null,'anon'),service=await asUser(null,'service_role');
 const call=async(c,sql,args=[])=>(await c.query('SELECT '+sql+' result',args)).rows[0].result;
 const reject=async(promise,code='42501',message)=>assert.rejects(promise,e=>e.code===code&&(!message||e.message===message));
 const save=async(c,id,expected,next,text='Tere uudis',state='draft',ids=[],user=ua,identity=ia)=>call(c,'public.save_my_profile_announcement_v1($1,$2,$3,$4,$5,$6,$7,$8)',[user,identity,id,expected,next,text,state,ids]);
 const get=async(c,id,user=ua,identity=ia)=>call(c,'public.get_my_profile_announcement_v1($1,$2,$3)',[user,identity,id]);
 const ownerPage=async(c,cursor=null,limit=10,user=ua,identity=ia)=>call(c,'public.get_my_profile_announcements_v1($1,$2,$3,$4)',[user,identity,cursor,limit]);
 const publicPage=async(c=anon,identity=ia,cursor=null,limit=3)=>call(c,'public.get_public_profile_announcements_v1($1,$2,$3)',[identity,cursor,limit]);
 const begin=async(id,revision,asset,hash=sh,bytes=100,c=a,user=ua,identity=ia)=>call(c,'public.begin_my_profile_announcement_photo_v1($1,$2,$3,$4,$5,$6,$7)',[user,identity,id,revision,asset,hash,bytes]);
 const prepare=async(id,asset,token=rev(),hash=wh,c=service,user=ua,identity=ia)=>call(c,'public.prepare_profile_announcement_photo_v1($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',[user,identity,id,asset,sh,100,hash,80,400,300,token]);
 const finish=async(id,asset,hash=wh,c=service,user=ua,identity=ia)=>call(c,'public.finish_profile_announcement_photo_v1($1,$2,$3,$4,$5,$6,$7,$8)',[user,identity,id,asset,hash,80,400,300]);
 const photo=async(id,asset,c=a,user=ua,identity=ia)=>call(c,'public.get_my_profile_announcement_photo_v1($1,$2,$3,$4)',[user,identity,id,asset]);
 const ownerMedia=async(id,asset,c=a,user=ua,identity=ia)=>call(c,'public.get_my_profile_announcement_media_v1($1,$2,$3,$4)',[user,identity,id,asset]);
 const media=async(id,asset,viewer=null,c=service)=>call(c,'public.get_public_profile_announcement_media_v1($1,$2,$3)',[id,asset,viewer]);
 const claim=async(id=rev(),c=service)=>call(c,'public.claim_profile_announcement_cleanup_v1($1)',[id]);
 const finishDelete=async(asset,id,c=service)=>call(c,'public.finish_profile_announcement_cleanup_v1($1,$2)',[asset,id]);
 const p1=U(1001),asset1=U(2001),r1=rev();
 const emptyClaim=rev();assert.deepEqual(await claim(emptyClaim),[]);assert.deepEqual(await claim(emptyClaim),[]);
 assert.equal((await db.query('SELECT count(*)::int count FROM profile_announcements_private.cleanup_batches')).rows[0].count,0);
 checks.push('empty cleanup maintenance creates no permanent batch rows');
 for(const c of [anon,service]){await reject(save(c,p1,null,r1));await reject(get(c,p1));await reject(ownerPage(c));}
 await reject(save(a,p1,null,r1,'Tere','draft',[],ub,ib));
 await reject(save(a,p1,null,r1,'Tere','draft',[],ua,own));
 checks.push('owner RPCs reject anonymous/service callers and mismatched account or active identity');
 let saved=await save(a,p1,null,r1);
 assert.equal(saved.outcome,'applied');assert.deepEqual(Object.keys(saved).sort(),['userId','identityId','outcome','post'].sort());
 assert.equal(saved.post.firstPublishedAt,null);assert.equal(saved.post.revision,r1);
 assert.deepEqual(Object.keys(saved.post).sort(),['id','identityId','userId','revision','text','state','firstPublishedAt','updatedAt','photos'].sort());
 assert.equal((await get(a,p1)).post.id,p1);assert.equal((await get(b,p1,ub,ib)).post,null);
 assert.deepEqual(await publicPage(),{items:[],nextCursor:null});
 checks.push('draft snapshot is owner-only and public discovery returns no draft');
 assert.equal((await save(a,p1,null,r1)).outcome,'replayed');
 assert.equal((await save(a,p1,null,rev(),'Conflict')).outcome,'conflict');
 await reject(save(b,p1,null,rev(),'Other','draft',[],ub,ib));
 for(const [text,ids] of [['',[]],['a'.repeat(2001),[]],[' trailing ',[]],['\n',[]],['text',[asset1,asset1]],['text',Array.from({length:11},(_,n)=>U(9000+n))]])await reject(save(a,p1,r1,rev(),text,'draft',ids),'22023');
 await reject(save(a,p1,r1,r1),'22023');
 await reject(save(a,p1,r1,rev(),'😀'.repeat(1001)),'22023');
 for(const boundary of ['\u00a0text','text\u202f','\ufefftext','text\u3000'])await reject(save(a,p1,r1,rev(),boundary),'22023');
 const unicodePost=U(1050);const unicodeSaved=await save(a,unicodePost,null,rev(),'😀'.repeat(1000));assert.equal(unicodeSaved.post.text.length,2000);
 checks.push('direct RPC validates UTF16 and ECMAScript trim boundaries including supplementary emoji');
 checks.push('create CAS, exact reconciliation, ownership collision, text length and unique bounded photos enforced');
 let binding=await begin(p1,r1,asset1);assert.equal(binding.status,'reserved');assert.equal(binding.objectPath,`announcements-v1/${ia}/${asset1}.webp`);
 assert.equal((await begin(p1,r1,asset1)).status,'reserved');
 await reject(begin(p1,r1,asset1,'c'.repeat(64)));
 await reject(begin(p1,r1,U(2002),sh,2097153),'22023');
 await reject(begin(p1,rev(),U(2002)),'40001');
 await reject(save(a,p1,r1,rev(),'Uudis','published',[asset1]));
 await reject(prepare(p1,asset1,rev(),wh,a));await reject(finish(p1,asset1,wh,a));
 assert.equal(await ownerMedia(p1,asset1),null);assert.equal(await media(p1,asset1),null);
 checks.push('immutable reservation binds source and revision; browser cannot prepare/finish or publish unverified photos');
 binding=await prepare(p1,asset1);assert.equal(binding.status,'writing');assert.equal(binding.writeAllowed,true);
 assert.equal((await prepare(p1,asset1)).writeAllowed,false);
 await reject(prepare(p1,asset1,rev(),'c'.repeat(64)));
 await reject(finish(p1,asset1,'c'.repeat(64)));
 assert.equal((await photo(p1,asset1)).status,'writing');
 binding=await finish(p1,asset1);assert.equal(binding.status,'ready');assert.equal((await finish(p1,asset1)).status,'ready');
 assert.equal((await prepare(p1,asset1)).writeAllowed,false);
 assert.equal((await ownerMedia(p1,asset1)).assetId,asset1);assert.equal(await media(p1,asset1),null);
 checks.push('one write grant only; unknown outcomes read/reconcile immutable bytes and exact descriptor finish is idempotent');
 const pubRevision=rev();saved=await save(a,p1,r1,pubRevision,'Piltidega uudis','published',[asset1]);
 const publishedAt=saved.post.firstPublishedAt;assert(publishedAt);assert.deepEqual(saved.post.photos,[{id:asset1,width:400,height:300}]);
 await db.query('UPDATE public.identity_profiles SET slug=NULL WHERE identity_id=$1',[ia]);
 assert.equal((await publicPage()).items.length,1);
 await db.query("UPDATE public.identity_profiles SET slug='author-a' WHERE identity_id=$1",[ia]);
 checks.push('public eligibility does not invent a slug or location-visibility privacy gate');
 const visible=(await publicPage()).items[0];assert.deepEqual(Object.keys(visible).sort(),['id','identityId','text','firstPublishedAt','updatedAt','photos'].sort());
 assert.equal((await media(p1,asset1)).assetId,asset1);
 assert(!JSON.stringify(visible).includes('objectPath'));assert(!JSON.stringify(visible).includes('revision'));assert(!JSON.stringify(visible).includes(ua));
 await reject(media(p1,asset1,null,a));
 checks.push('published public projection has verified ordered photos but no owner id, private path or revision');
 for(const [blocker,blocked] of [[ua,ub],[ub,ua]]){
  await db.query('INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES($1,$2)',[blocker,blocked]);
  assert.deepEqual(await publicPage(b),{items:[],nextCursor:null});assert.equal(await media(p1,asset1,ub),null);
  assert.equal((await publicPage()).items.length,1);
  await db.query('DELETE FROM public.user_blocks WHERE blocker_id=$1 AND blocked_id=$2',[blocker,blocked]);
 }
 checks.push('both block directions hide list and media from blocked viewer without hiding anonymous public content');
 for(const [name,change,undo] of [
  ['banned author',"UPDATE auth.users SET banned_until=now()+interval '1 hour' WHERE id='"+ua+"'","UPDATE auth.users SET banned_until=NULL WHERE id='"+ua+"'"],
  ['closed author',"UPDATE account_lifecycle_private.account_states SET state='closed' WHERE account_user_id='"+ua+"'","UPDATE account_lifecycle_private.account_states SET state='active' WHERE account_user_id='"+ua+"'"],
  ['inactive identity',"UPDATE public.identities SET status='inactive' WHERE id='"+ia+"'","UPDATE public.identities SET status='active' WHERE id='"+ia+"'"],
 ]){await db.query(change);assert.equal((await publicPage()).items.length,0);assert.equal(await media(p1,asset1),null);await reject(get(a,p1));await db.query(undo);assert.equal((await publicPage()).items.length,1);checks.push(name+' blocks owner operations and public visibility without deleting state');}
 let next=rev();saved=await save(a,p1,pubRevision,next,'Parandatud uudis','draft',[asset1]);assert.equal(saved.post.firstPublishedAt,publishedAt);assert.equal((await publicPage()).items.length,0);assert.equal(await media(p1,asset1),null);
 const republished=rev();saved=await save(a,p1,next,republished,'Parandatud uudis','published',[asset1]);assert.equal(saved.post.firstPublishedAt,publishedAt);
 checks.push('unpublish hides public card/media and republish preserves first publication timestamp');
 const race=await Promise.all([save(a,p1,republished,rev(),'Race A','published',[asset1]),save(a2,p1,republished,rev(),'Race B','published',[asset1])]);
 assert.equal(race.filter(x=>x.outcome==='applied').length,1);assert.equal(race.filter(x=>x.outcome==='conflict').length,1);assert.equal(race[0].post.revision,race[1].post.revision);
 const unknownRevision=rev();await save(a,p1,race[0].post.revision,unknownRevision,'Kadunud kinnitus','published',[asset1]);assert.equal((await get(a,p1)).post.revision,unknownRevision);
 checks.push('concurrent CAS has one winner and committed unknown response reconciles by read');
 for(let n=0;n<4;n++)await save(a,U(1010+n),null,rev(),'Uudis '+n,'published');
 let page=await publicPage(),seen=page.items.map(x=>x.id);assert.equal(page.items.length,3);assert(page.nextCursor);assert.equal(page.nextCursor.at,page.items.at(-1).firstPublishedAt);
 const page2=await publicPage(anon,ia,page.nextCursor);seen.push(...page2.items.map(x=>x.id));assert.equal(new Set(seen).size,5);assert.equal(page2.nextCursor,null);assert.equal(seen.at(-1),p1);
 const op=await ownerPage(a,null,3);assert(op.nextCursor);assert.equal(op.nextCursor.at,op.items.at(-1).updatedAt);
 for(const cursor of [{at:'infinity',id:p1},{at:new Date().toISOString(),id:p1,extra:true},{at:'2026-01-01',id:p1}])await reject(publicPage(anon,ia,cursor),'22023');
 await reject(publicPage(anon,ia,null,11),'22023');await reject(ownerPage(a,null,0),'22023');
 checks.push('bounded stable keyset pages preserve publication order and reject malformed cursors/limits');
 // Canonical business ownership, not legacy profile creator or membership only.
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[xi,ua]);
 const businessPost=U(1100);await save(a,businessPost,null,rev(),'Ettevõtte uudis','published',[],ua,xi);
 assert.equal((await publicPage(anon,xi)).items.length,1);
 await reject(get(a,p1));
 await db.query("UPDATE public.business_members SET status='inactive' WHERE business_account_id=$1 AND user_id=$2",[business,ua]);
 await reject(get(a,businessPost,ua,xi));
 await db.query("UPDATE public.business_members SET status='active' WHERE business_account_id=$1 AND user_id=$2",[business,ua]);
 await db.query('UPDATE public.business_accounts SET owner_user_id=$1 WHERE id=$2',[uc,business]);
 await reject(get(a,businessPost,ua,xi));assert.equal((await publicPage(anon,xi)).items.length,0);
 await db.query('UPDATE public.business_accounts SET owner_user_id=$1 WHERE id=$2',[ua,business]);
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ia,ua]);
 checks.push('business content follows canonical owner plus active membership and stays separate across active-profile changes');
 // The namespace fence is effective independently from the pre-existing source
 // gate. A deliberately broad permissive policy cannot grant announcement access.
 await db.query("INSERT INTO storage.objects(bucket_id,name) VALUES('listing-publication-private',$1),('listing-publication-private','v1/existing/source.upload')",[`announcements-v1/${ia}/${asset1}.webp`]);
 for(const c of [a,anon]){
  assert.equal((await c.query("SELECT * FROM storage.objects WHERE name LIKE 'announcements-v1/%'")).rows.length,0);
  await reject(c.query("INSERT INTO storage.objects(bucket_id,name) VALUES('listing-publication-private',$1)",[`announcements-v1/${ia}/${rev()}.webp`]));
  assert.equal((await c.query("DELETE FROM storage.objects WHERE name LIKE 'announcements-v1/%'")).rowCount,0);
 }
 await a.query("SELECT set_config('fixture.source_gate','allow',false)");
 await a.query("INSERT INTO storage.objects(bucket_id,name) VALUES('listing-publication-private','v1/new/source.upload')");
 assert.equal((await a.query("SELECT * FROM storage.objects WHERE name='v1/existing/source.upload'")).rows.length,1);
 checks.push('announcement browser Storage reads/writes/deletes denied while existing SOURCE policy continues working');
 // Attached photos are retained even when old, hidden, or temporarily unavailable.
 await db.query("UPDATE profile_announcements_private.assets SET created_at=now()-interval '3 days',write_started_at=now()-interval '3 days',write_deadline=now()-interval '3 days' WHERE id=$1",[asset1]);
 await db.query("UPDATE account_lifecycle_private.account_states SET state='closed' WHERE account_user_id=$1",[ua]);
 assert.deepEqual(await claim(),[]);assert.equal((await db.query('SELECT status FROM profile_announcements_private.assets WHERE id=$1',[asset1])).rows[0].status,'ready');
 await db.query("UPDATE account_lifecycle_private.account_states SET state='active' WHERE account_user_id=$1",[ua]);
 saved=await save(a,p1,unknownRevision,rev(),'Fotota','published',[]);assert.deepEqual(await claim(),[]);
 checks.push('temporary account closure never cleans attached media and explicit detach starts fresh 24h grace');
 await db.query("UPDATE profile_announcements_private.assets SET detached_at=now()-interval '25 hours',write_deadline=now() WHERE id=$1",[asset1]);
 assert.deepEqual(await claim(),[]);
 await db.query("UPDATE profile_announcements_private.assets SET write_deadline=now()-interval '11 minutes' WHERE id=$1",[asset1]);
 const claimId=rev();let batch=await claim(claimId);assert.equal(batch.length,1);assert.equal(batch[0].assetId,asset1);assert.deepEqual(await claim(claimId),batch);
 await reject(finishDelete(asset1,rev()));await reject(save(a,p1,saved.post.revision,rev(),'Taasta','published',[asset1]));
 await reject(begin(p1,saved.post.revision,asset1));
 assert.equal((await finishDelete(asset1,claimId)).status,'deleted');assert.equal((await finishDelete(asset1,claimId)).status,'deleted');assert.deepEqual(await claim(claimId),[]);
 assert.equal((await db.query('SELECT count(*)::int count FROM profile_announcements_private.assets WHERE id=$1',[asset1])).rows[0].count,1);
 checks.push('write drain, claim identity and retired immutable tombstones prevent late attach/reuse or duplicate deletion grants');
 const orphanPost=U(1200),orphanRevision=rev();await save(a,orphanPost,null,orphanRevision,'Ajutine');
 const orphanAssets=[U(2201),U(2202),U(2203)];for(const asset of orphanAssets)await begin(orphanPost,orphanRevision,asset);
 await db.query("UPDATE profile_announcements_private.assets SET created_at=now()-interval '2 days' WHERE announcement_id=$1",[orphanPost]);
 const batchA=await claim(),batchB=await claim();assert.equal(batchA.length,2);assert.equal(batchB.length,1);assert.equal(new Set([...batchA,...batchB].map(x=>x.assetId)).size,3);
 checks.push('abandoned reservations have durable bounded cleanup batches of at most two');
 const deletedPost=U(1300),deletedRev=rev(),deletedAsset=U(2300);await save(a,deletedPost,null,deletedRev,'Kustutatav');await begin(deletedPost,deletedRev,deletedAsset);
 await db.query("UPDATE profile_announcements_private.assets SET created_at=now()-interval '2 days' WHERE id=$1",[deletedAsset]);
 await db.query('DELETE FROM profile_announcements_private.posts WHERE id=$1',[deletedPost]);
 let remaining=(await db.query('SELECT announcement_id,detached_at,attached_at FROM profile_announcements_private.assets WHERE id=$1',[deletedAsset])).rows[0];assert(remaining.detached_at);assert.equal(remaining.attached_at,null);assert.equal(remaining.announcement_id,deletedPost);
 assert.deepEqual(await claim(),[]);
 checks.push('hard post deletion preserves immutable asset ledger and begins detachment grace');
 const removedRev=rev();saved=await save(a,p1,saved.post.revision,removedRev,'Eemaldatud','removed',[]);
 assert.equal(saved.outcome,'applied');assert.equal((await save(a,p1,removedRev,rev(),'Taasta','published',[])).outcome,'conflict');
 assert(!(await ownerPage(a)).items.some(x=>x.id===p1));assert(!(await publicPage()).items.some(x=>x.id===p1));
 checks.push('explicit removal is terminal and omitted from owner/public lists');
 // Long-lived published history must not consume the pending-upload budget.
 for(let n=0;n<21;n++){
  const historyId=U(5000+n),ids=Array.from({length:10},(_,k)=>U(7000+n*10+k));
  await db.query("INSERT INTO profile_announcements_private.posts(id,user_id,identity_id,revision,text,state,asset_ids,first_published_at,created_at,updated_at) VALUES($1,$2,$3,$4,'Ajalugu','published',$5,now(),now(),now())",[historyId,ua,ia,rev(),ids]);
  await db.query("INSERT INTO profile_announcements_private.assets(id,announcement_id,user_id,identity_id,object_path,source_sha256,source_bytes,status,sha256,bytes,width,height,write_token,write_started_at,write_deadline,ready_at,created_at,attached_at) SELECT asset,$1,$2,$3,'announcements-v1/'||$3::uuid::text||'/'||asset::text||'.webp',$4,100,'ready',$5,80,400,300,gen_random_uuid(),now(),now()+interval '2 minutes',now(),now(),now() FROM unnest($6::uuid[]) asset",[historyId,ua,ia,sh,wh,ids]);
 }
 const futurePost=U(6000),futureRevision=rev();await save(a,futurePost,null,futureRevision,'Järgmine teade');
 assert.equal((await begin(futurePost,futureRevision,U(9000))).status,'reserved');
 checks.push('210 attached historical photos do not consume pending upload cap or block a new announcement');
 for(const role of ['anon','authenticated','service_role']){
  for(const name of ['posts','assets','cleanup_batches']){
   const permissions=(await db.query("SELECT has_table_privilege($1,$2,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER,MAINTAIN') t,has_any_column_privilege($1,$2,'SELECT,INSERT,UPDATE,REFERENCES') c",[role,'profile_announcements_private.'+name])).rows[0];assert.deepEqual(permissions,{t:false,c:false});
  }
 }
 for(const c of [a,anon])await reject(claim(rev(),c));
 checks.push('private tables have no API table/column grants and cleanup remains service-only');
}

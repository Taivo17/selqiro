import assert from 'node:assert/strict';
import test from 'node:test';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {createNativeDatabase,setup,readyDraft,fields,submitV2,decideV2,claimLink,finishLink,readLink,
 noMatch,match,ids,admin,invoke,save} from './fixture.mjs';
const require=createRequire(import.meta.url),{loader}=require('../../helpers/jobs-public-loader.cjs');
const protocol=loader()('src/entities/advertising-link-safety/model/protocol.ts');
const uuid=()=>crypto.randomUUID();
const count=async db=>(await db.query('SELECT count(*)::int n FROM advertising_link_safety_private.jobs')).rows[0].n;
const state=async db=>(await db.query('SELECT * FROM advertising_link_safety_private.provider_state')).rows[0];
const review=async(db,options={})=>{const d=await readyDraft(db,options);return {d,r:(await submitV2(db,d)).review};};
const expiredClock=async(db,j)=>db.query('UPDATE advertising_link_safety_private.jobs SET created_at=created_at-61000 WHERE id=$1',[j.id]);
const seedReservations=(db,job,actor,total)=>db.query(`INSERT INTO advertising_link_safety_private.jobs(id,actor_user_id,actor_identity_id,actor_mode,review_id,claim_review_version,
 draft_revision,snapshot_sha256,destination_sha256,policy_version,command_sha256,source,state,created_at,finished_at,error,finish_sha256)
 SELECT gen_random_uuid(),$2::uuid,$3::uuid,'owner',review_id,claim_review_version,draft_revision,snapshot_sha256,
 encode(sha256(convert_to(gen_random_uuid()::text,'UTF8')),'hex'),policy_version,command_sha256,'lookup','unknown',
 floor(extract(epoch FROM statement_timestamp())*1000)::bigint,floor(extract(epoch FROM statement_timestamp())*1000)::bigint,'interrupted',finish_sha256
 FROM advertising_link_safety_private.jobs CROSS JOIN generate_series(1,$4::integer) WHERE id=$1`,[job.id,actor.user,actor.identity,total]);

test('native read, claim and completion stay private and require live selected owner or active administrator',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const {r}=await review(db);
 assert.equal((await readLink(db,r)).check,null);
 for(const role of ['anon','authenticated']){
  await assert.rejects(readLink(db,r,{role}),/permission denied/);await assert.rejects(claimLink(db,r,{role}),/permission denied/);
  await assert.rejects(db.exec('BEGIN; SET LOCAL ROLE '+role+'; SELECT * FROM advertising_link_safety_private.jobs'),/permission denied/);await db.exec('ROLLBACK');
 }
 await assert.rejects(db.exec('BEGIN; SET LOCAL ROLE service_role; SELECT * FROM advertising_link_safety_private.jobs'),/permission denied/);await db.exec('ROLLBACK');
 await assert.rejects(readLink(db,r,{user:ids.otherUser,identity:ids.otherIdentity}),/FORBIDDEN/);
 await assert.rejects(claimLink(db,r,{mode:'admin',user:ids.user,identity:ids.identity}),/FORBIDDEN/);
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ids.otherIdentity,ids.user]);
 await assert.rejects(claimLink(db,r),/ACTOR_CHANGED/);
 await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ids.identity,ids.user]);
 const c=await claimLink(db,r);assert.equal(c.outcome,'claimed');protocol.parseAdLinkSafetyClaim(c);
 assert.equal((await readLink(db,r,{mode:'admin'})).check.id,c.job.id);
 await db.query("UPDATE account_lifecycle_private.account_states SET state='deleting' WHERE account_user_id=$1",[ids.user]);
 await assert.rejects(finishLink(db,r,c.job,{result:noMatch()}),/ACCOUNT|FORBIDDEN/);
 await db.query("UPDATE account_lifecycle_private.account_states SET state='active' WHERE account_user_id=$1",[ids.user]);
 const done=await finishLink(db,r,c.job,{result:noMatch()});protocol.parseAdLinkSafetyJob(done);
 const read=await readLink(db,r);protocol.parseAdLinkSafetyStoredRead(read);assert.equal(read.publishable,false);
 assert.equal(read.check.result.verdict,'no_known_threats');assert.equal(JSON.stringify(read).includes('example.com'),false);
 await db.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[admin.user]);
 await assert.rejects(readLink(db,r,{mode:'admin'}),/FORBIDDEN/);
 }finally{await db.close();}
});

test('approval during lookup preserves snapshot evidence; changing saved content makes the old finish stale',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const {d,r}=await review(db),c=await claimLink(db,r);
 const approved=(await decideV2(db,r)).review;assert.notEqual(approved.version,r.version);assert.equal(approved.publishable,false);
 const completed=await finishLink(db,r,c.job,{result:noMatch()});assert.equal(completed.state,'completed');
 assert.equal((await readLink(db,approved)).check.id,c.job.id);
 await assert.rejects(readLink(db,r),/CONFLICT/);
 assert.equal((await claimLink(db,approved)).job.source,'cache');
 // Editing a content field creates a different saved review, even with the same destination.
 const next=uuid(),value={...d.draft,contentRevision:uuid(),fields:fields({headline:'A newly saved offer',destinationUrl:'https://example.com/menu'})};
 await save(db,d.revision,next,value);const newer=(await submitV2(db,{...d,revision:next,draft:value})).review;
 assert.equal((await readLink(db,newer)).check,null);
 // Same completed command may be read back as stale, but never attached to the new snapshot.
 const original=(await db.query('SELECT result FROM advertising_link_safety_private.jobs WHERE id=$1',[c.job.id])).rows[0].result;
 const stale=await finishLink(db,r,c.job,{result:original});assert.equal(stale.state,'stale');assert.equal(stale.result,null);protocol.parseAdLinkSafetyJob(stale);
 await assert.rejects(readLink(db,approved),/CONFLICT/);
 }finally{await db.close();}
});

test('a human needs-changes decision during work suppresses result without publishing or overriding the decision',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const {r}=await review(db),c=await claimLink(db,r);
 const decided=(await decideV2(db,r,{status:'needs_changes',reason:'Please clarify the offered service.'})).review;
 const done=await finishLink(db,r,c.job,{result:match()});assert.equal(done.state,'stale');assert.equal(done.result,null);
 assert.equal((await readLink(db,decided)).check,null);await assert.rejects(claimLink(db,decided),/CONFLICT/);
 assert.equal(decided.publishable,false);
 }finally{await db.close();}
});

test('a positive answer received after draft editing stays private and must be cached for a new authorized URL binding',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const {d,r}=await review(db),c=await claimLink(db,r),result=match();
 const next=uuid(),value={...d.draft,contentRevision:uuid(),fields:fields({headline:'A newly saved offer',destinationUrl:'https://example.com/menu'})};
 await save(db,d.revision,next,value);const newer=(await submitV2(db,{...d,revision:next,draft:value})).review;
 const stale=await finishLink(db,r,c.job,{result});assert.equal(stale.state,'stale');assert.equal(stale.result,null);
 assert.equal(Object.hasOwn(stale,'cached_threat'),false);protocol.parseAdLinkSafetyJob(stale);
 const current=await claimLink(db,newer);assert.equal(current.outcome,'existing');assert.equal(current.job.source,'cache');
 assert.equal(current.job.reviewId,newer.id);assert.deepEqual(current.job.result,result);
 assert.equal((await db.query("SELECT count(*)::int n FROM advertising_link_safety_private.jobs WHERE source='lookup'")).rows[0].n,1);
 }finally{await db.close();}
});

test('request and finish binding is idempotent across concurrent callers and rejects payload changes',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const {r}=await review(db),requestId=uuid(),a=await db.connect(),b=await db.connect();
 const claims=await Promise.all([claimLink(db,r,{requestId,client:a}),claimLink(db,r,{requestId,client:b})]);
 assert.deepEqual(claims.map(c=>c.outcome).sort(),['claimed','existing']);assert.equal(await count(db),1);
 assert.equal((await claimLink(db,r,{requestId:uuid()})).job.id,requestId);assert.equal(await count(db),1);
 await assert.rejects(claimLink(db,r,{requestId,mode:'admin'}),/CONFLICT/);
 const result=noMatch(),done=await finishLink(db,r,claims[0].job,{result});
 assert.deepEqual(await finishLink(db,r,claims[0].job,{result}),done);
 await assert.rejects(finishLink(db,r,claims[0].job,{result:match()}),/CONFLICT/);
 await assert.rejects(finishLink(db,r,claims[0].job,{result,retryAfterMs:60001}),/CONFLICT/);
 await assert.rejects(finishLink(db,{...r,version:uuid()},claims[0].job,{result}),/FORBIDDEN/);
 }finally{await db.close();}
});

test('positive cache is reused until exact expiry and rebound to another saved review without disclosing its source',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const first=await review(db),second=await review(db,{user:ids.otherUser,identity:ids.otherIdentity});
 const c=await claimLink(db,first.r),other={user:ids.otherUser,identity:ids.otherIdentity};
 assert.deepEqual(await claimLink(db,second.r,other),{outcome:'limited',job:null});
 const result=match(Date.now(),86400000);await finishLink(db,first.r,c.job,{result});
 const cached=await claimLink(db,second.r,other);assert.equal(cached.outcome,'existing');assert.equal(cached.job.source,'cache');
 assert.equal(cached.job.reviewId,second.r.id);assert.notEqual(cached.job.id,c.job.id);assert.deepEqual(cached.job.result,result);
 protocol.parseAdLinkSafetyJob(cached.job);assert.equal((await readLink(db,second.r,other)).check.id,cached.job.id);
 assert.equal((await db.query("SELECT count(*)::int n FROM advertising_link_safety_private.jobs WHERE source='lookup'")).rows[0].n,1);
 const expired=match(Date.now()-120000,1000);
 await db.query(`UPDATE advertising_link_safety_private.jobs SET created_at=$1,finished_at=$1,
  result=CASE WHEN result IS NULL THEN NULL ELSE $2::jsonb END,cached_threat=CASE WHEN cached_threat IS NULL THEN NULL ELSE $2::jsonb END`,[expired.checkedAt,expired]);
 assert((await readLink(db,second.r,other)).check.result.expiresAt<Date.now());
 const retry=await claimLink(db,second.r,other);assert.equal(retry.outcome,'claimed');assert.equal(retry.job.result,null);
 }finally{await db.close();}
});

test('fresh no-match cache is limited to the identical saved snapshot; expiry never creates a new request on read',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const first=await review(db),second=await review(db,{user:ids.otherUser,identity:ids.otherIdentity});
 const c=await claimLink(db,first.r);await finishLink(db,first.r,c.job,{result:noMatch()});
 assert.equal((await claimLink(db,first.r)).job.source,'cache');
 await expiredClock(db,c.job);
 const fresh=await claimLink(db,second.r,{user:ids.otherUser,identity:ids.otherIdentity});assert.equal(fresh.outcome,'claimed');assert.equal(fresh.job.source,'lookup');
 const past=Date.now()-7200000;
 await db.query("UPDATE advertising_link_safety_private.jobs SET created_at=$1,finished_at=$1,result=$2::jsonb WHERE review_id=$3 AND state='completed'",[past,noMatch(past),first.r.id]);
 const priorCount=await count(db),old=await readLink(db,first.r);assert(old.check.result.expiresAt<Date.now());assert.equal(await count(db),priorCount);
 protocol.parseAdLinkSafetyStoredRead(old);
 }finally{await db.close();}
});

test('an interrupted reservation remains counted and read-only; only a fresh explicit request recovers it after uncertainty',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const {r}=await review(db),c=await claimLink(db,r);
 await expiredClock(db,c.job);const read=await readLink(db,r);assert.equal(read.check.state,'unknown');assert.equal(read.check.error,'interrupted');
 assert.equal(read.check.finishedAt,null);protocol.parseAdLinkSafetyStoredRead(read);assert.equal(await count(db),1);
 assert.equal((await db.query('SELECT state FROM advertising_link_safety_private.jobs WHERE id=$1',[c.job.id])).rows[0].state,'running');
 assert.equal((await claimLink(db,r,{requestId:c.job.id})).job.state,'unknown');assert.equal(await count(db),1);
 const next=await claimLink(db,r);assert.equal(next.outcome,'claimed');assert.notEqual(next.job.id,c.job.id);assert.equal(await count(db),2);
 const old=(await db.query('SELECT state,error FROM advertising_link_safety_private.jobs WHERE id=$1',[c.job.id])).rows[0];assert.deepEqual(old,{state:'unknown',error:'interrupted'});
 await assert.rejects(finishLink(db,r,c.job,{result:noMatch()}),/CONFLICT/);
 }finally{await db.close();}
});

test('provider failures share persistent exponential backoff; uncertain and definite errors remain distinct',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const first=await review(db),second=await review(db,{user:ids.otherUser,identity:ids.otherIdentity,creative:fields({destinationUrl:'https://example.com/other'})});
 const c=await claimLink(db,first.r),failed=await finishLink(db,first.r,c.job,{error:'timeout',retryAfterMs:180000});
 assert.equal(failed.state,'unknown');assert.equal(failed.result,null);assert(failed.retryAt>=failed.finishedAt+180000);protocol.parseAdLinkSafetyJob(failed);
 assert.equal((await state(db)).failures,1);assert.equal((await claimLink(db,first.r)).outcome,'limited');
 assert.equal((await claimLink(db,second.r,{user:ids.otherUser,identity:ids.otherIdentity})).outcome,'limited');
 await db.query('UPDATE advertising_link_safety_private.provider_state SET blocked_until=0');
 const secondClaim=await claimLink(db,second.r,{user:ids.otherUser,identity:ids.otherIdentity});
 const secondFinish=await finishLink(db,second.r,secondClaim.job,{user:ids.otherUser,identity:ids.otherIdentity,error:'invalid_result'});
 assert.equal(secondFinish.state,'failed');assert.equal((await state(db)).failures,2);assert(secondFinish.retryAt>=secondFinish.finishedAt+120000);
 }finally{await db.close();}
});

test('invalid URL and context interruption never increase or reset unrelated provider backoff',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const first=await review(db),second=await review(db,{user:ids.otherUser,identity:ids.otherIdentity,creative:fields({destinationUrl:'https://example.com/other'})});
 const a=await claimLink(db,first.r),b=await claimLink(db,second.r,{user:ids.otherUser,identity:ids.otherIdentity});
 const before=await state(db),invalid=await finishLink(db,first.r,a.job,{error:'invalid_url'});
 assert.equal(invalid.state,'failed');assert.deepEqual(await state(db),before);
 await db.query('UPDATE advertising_link_safety_private.provider_state SET failures=3,blocked_until=$1,last_failure_at=$2',[Date.now()+240000,Date.now()]);
 const retained=await state(db),interrupted=await finishLink(db,second.r,b.job,{user:ids.otherUser,identity:ids.otherIdentity,error:'interrupted'});
 assert.equal(interrupted.state,'unknown');assert.deepEqual(await state(db),retained);
 }finally{await db.close();}
});

test('a concurrent success cannot clear a provider failure with the same millisecond timestamp as its claim',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const first=await review(db),other={user:ids.otherUser,identity:ids.otherIdentity};
 const second=await review(db,{...other,creative:fields({destinationUrl:'https://example.com/other'})});
 const a=await claimLink(db,first.r),b=await claimLink(db,second.r,other);
 await finishLink(db,first.r,a.job,{error:'provider_failed'});
 await db.query('UPDATE advertising_link_safety_private.provider_state SET last_failure_at=$1',[b.job.createdAt]);
 const retained=await state(db),completed=await finishLink(db,second.r,b.job,{...other,result:noMatch()});
 assert.equal(completed.state,'completed');assert.deepEqual(await state(db),retained);
 }finally{await db.close();}
});

test('malformed, expired or unbound provider evidence cannot finish a reservation',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const {r}=await review(db),c=await claimLink(db,r),now=Date.now();
 for(const result of [{...noMatch(),safe:true},{...noMatch(),expiresAt:now+5},{...match(),threatTypes:['OTHER']},
  {...match(),threatTypes:[]},{...match(),threatTypes:['MALWARE','MALWARE']},match(now-60000,1000),noMatch(now-120000),noMatch(now+60000),
  {...noMatch(),checkedAt:String(now)},{...noMatch(),expiresAt:8640000000000001}])
  await assert.rejects(finishLink(db,r,c.job,{result}),/INVALID/);
 await assert.rejects(finishLink(db,r,c.job,{result:noMatch(),error:'timeout'}),/INVALID/);
 await assert.rejects(finishLink(db,r,c.job,{error:'unsafe'}),/INVALID/);
 assert.equal((await readLink(db,r)).check.state,'running');assert.equal(await count(db),1);
 const skew=await finishLink(db,r,c.job,{result:noMatch(c.job.createdAt-30000)});assert.equal(skew.state,'completed');protocol.parseAdLinkSafetyJob(skew);
 }finally{await db.close();}
});

test('actor and global daily admission count failed, stale and unknown lookup reservations atomically',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const {r}=await review(db),c=await claimLink(db,r);
 await finishLink(db,r,c.job,{error:'invalid_url'});await expiredClock(db,c.job);
 await seedReservations(db,c.job,{user:ids.user,identity:ids.identity},19);assert.equal(await count(db),20);
 assert.equal((await claimLink(db,r)).outcome,'limited');assert.equal(await count(db),20);
 await db.query('DELETE FROM advertising_link_safety_private.jobs WHERE id<>$1',[c.job.id]);
 await seedReservations(db,c.job,{user:ids.otherUser,identity:ids.otherIdentity},499);assert.equal(await count(db),500);
 assert.equal((await claimLink(db,r)).outcome,'limited');assert.equal(await count(db),500);
 }finally{await db.close();}
});

test('parallel requests for different URLs cannot overrun the last global reservation',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const first=await review(db),business={user:ids.businessUser,identity:ids.businessIdentity};
 const second=await review(db,{...business,creative:fields({destinationUrl:'https://example.com/business'})});
 const c=await claimLink(db,first.r);await finishLink(db,first.r,c.job,{error:'invalid_url'});await expiredClock(db,c.job);
 await seedReservations(db,c.job,{user:ids.otherUser,identity:ids.otherIdentity},498);assert.equal(await count(db),499);
 const a=await db.connect(),b=await db.connect();
 const attempts=await Promise.all([claimLink(db,first.r,{client:a}),claimLink(db,second.r,{...business,client:b})]);
 assert.deepEqual(attempts.map(v=>v.outcome).sort(),['claimed','limited']);assert.equal(await count(db),500);
 }finally{await db.close();}
});

test('missing shared admission state fails closed without reserving or claiming any provider work',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const {r}=await review(db);
 await db.query('DELETE FROM advertising_link_safety_private.provider_state');
 await assert.rejects(claimLink(db,r),/UNAVAILABLE/);assert.equal(await count(db),0);
 }finally{await db.close();}
});

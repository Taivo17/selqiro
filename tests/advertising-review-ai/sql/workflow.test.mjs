import assert from 'node:assert/strict';
import test from 'node:test';
import crypto from 'node:crypto';
import {createNativeDatabase,setup,readyDraft,submitV2,ownerV2,detailV2,queueV2,decideV2,submit,owner,decision,claim,finish,readAi,analysis,usage,ids,admin,invoke,save,fields} from './fixture.mjs';
const rejected=(p,message)=>assert.rejects(p,e=>e.message===message);
const stripped=r=>{const v={...r};delete v.communicationLanguage;delete v.reasonBundle;return v;};
const bundle={sourceText:'Palun täpsusta reklaamis teenuse tingimusi.',sourceLanguage:'et',translatedText:'Please clarify the terms of the advertised service.',targetLanguage:'en'};
const input={reasonCode:'claim_needs_clarification',sourceText:bundle.sourceText,sourceLanguage:'et',targetLanguage:'en'};

test('v2 metadata binds first language and exact immutable correction while old JSON stays unchanged',async t=>{
 const db=await createNativeDatabase();try{await setup(db);const d=await readyDraft(db),id=crypto.randomUUID(),r=(await submitV2(db,d,{language:'en',requestId:id})).review;
 await t.test('owner, queue, detail and replay carry language without changing v1 projection',async()=>{
  assert.equal(r.communicationLanguage,'en');assert.equal(r.reasonBundle,null);assert.deepEqual((await owner(db)).review,stripped(r));
  assert.deepEqual((await ownerV2(db)).review,r);assert.deepEqual((await detailV2(db,r.id)).review,r);assert.deepEqual((await queueV2(db)).items[0].review,r);
  assert.equal((await submitV2(db,d,{language:'en',requestId:id})).outcome,'replayed');
  assert.equal((await submitV2(db,d,{language:'en'})).outcome,'existing');
  await rejected(submitV2(db,d,{language:'fi',requestId:id}),'AD_REVIEW_CONFLICT');await rejected(submitV2(db,d,{language:'fi'}),'AD_REVIEW_CONFLICT');
  await rejected(submitV2(db,d,{language:'xx'}),'AD_REVIEW_AI_INVALID');
 });
 await t.test('a translated correction is exact, atomic and idempotent',async()=>{
  await rejected(decideV2(db,r,{status:'needs_changes',reason:bundle.translatedText,bundle:{...bundle,targetLanguage:'fi'}}),'AD_REVIEW_AI_INVALID');
  await rejected(decideV2(db,r,{status:'needs_changes',reason:'Different recipient text.',bundle}),'AD_REVIEW_AI_INVALID');
  await rejected(decideV2(db,r,{status:'needs_changes',reason:bundle.translatedText,bundle:{...bundle,extra:'unknown'}}),'AD_REVIEW_AI_INVALID');
  assert.equal((await ownerV2(db)).review.status,'pending');
  const requestId=crypto.randomUUID(),v=(await decideV2(db,r,{status:'needs_changes',reason:bundle.translatedText,bundle,requestId})).review;
  assert.equal(v.reason,bundle.translatedText);assert.deepEqual(v.reasonBundle,bundle);assert.equal(v.publishable,false);
  assert.deepEqual((await owner(db)).review,stripped(v));assert.deepEqual((await ownerV2(db)).review,v);
  assert.equal((await decideV2(db,r,{status:'needs_changes',reason:bundle.translatedText,bundle,requestId})).outcome,'replayed');
  await rejected(decideV2(db,r,{status:'needs_changes',reason:bundle.translatedText,bundle:{...bundle,sourceText:'Another exact source reason.'},requestId}),'AD_REVIEW_CONFLICT');
  assert.deepEqual((await ownerV2(db)).review.reasonBundle,bundle);
 });
 }finally{await db.close();}
});

test('legacy submissions stay nullable and approval needs neither reason nor AI',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const d=await readyDraft(db),r=(await submit(db,d)).review;
 assert.equal((await ownerV2(db)).review.communicationLanguage,null);assert.equal((await ownerV2(db)).review.reasonBundle,null);
 await rejected(submitV2(db,d,{language:'en'}),'AD_REVIEW_CONFLICT');
 await rejected(decideV2(db,r,{reason:'An unnecessary approval note.'}),'AD_REVIEW_AI_INVALID');
 const v=(await decideV2(db,r)).review;assert.equal(v.reason,null);assert.equal(v.reasonBundle,null);assert.equal(v.status,'approved');assert.equal(v.publishable,false);
 assert.equal((await db.query('SELECT count(*)::int n FROM advertising_review_ai_private.jobs')).rows[0].n,0);
 }finally{await db.close();}
});

test('durable provider admission is serialized, replay-safe and never reclaims an unknown result',async t=>{
 const db=await createNativeDatabase();try{await setup(db);const d=await readyDraft(db),r=(await submitV2(db,d)).review;let j;
 await t.test('two concurrent requests reserve exactly one provider attempt',async()=>{
  const a=await db.connect(),b=await db.connect();const replies=await Promise.all([claim(db,r,{client:a}),claim(db,r,{client:b})]);
  assert.deepEqual(replies.map(v=>v.outcome).sort(),['claimed','existing']);assert.equal(replies[0].job.id,replies[1].job.id);j=replies[0].job;
  assert.equal((await db.query('SELECT count(*)::int n FROM advertising_review_ai_private.jobs')).rows[0].n,1);
 });
 await t.test('lost claim reply and elapsed display timeout do not admit another call',async()=>{
  assert.equal((await claim(db,r,{requestId:j.id})).outcome,'existing');
  await rejected(claim(db,r,{requestId:j.id,model:'other-model'}),'AD_REVIEW_CONFLICT');
  await db.query('UPDATE advertising_review_ai_private.jobs SET created_at=created_at-100000 WHERE id=$1',[j.id]);
  const view=(await readAi(db,r)).analysis;assert.equal(view.state,'failed');assert.equal(view.error,'interrupted');assert.equal(view.finishedAt,null);
  const retry=await claim(db,r);assert.equal(retry.outcome,'existing');assert.equal(retry.job.id,j.id);
  assert.equal((await db.query('SELECT state FROM advertising_review_ai_private.jobs WHERE id=$1',[j.id])).rows[0].state,'running');
 });
 await t.test('late exact completion can be replayed, never changed or used to approve',async()=>{
  const done=await finish(db,r,j);assert.equal(done.state,'completed');assert.deepEqual(done.result,analysis);
  assert.deepEqual(await finish(db,r,j),done);await rejected(finish(db,r,j,{result:{...analysis,summaryEt:'Muudetud järeldus.'}}),'AD_REVIEW_CONFLICT');
  assert.equal((await claim(db,r)).outcome,'existing');assert.equal((await ownerV2(db)).review.status,'pending');
 });
 }finally{await db.close();}
});

test('known failed analysis has two admitted attempts, and malformed output stays private and pending',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const d=await readyDraft(db),r=(await submitV2(db,d)).review,j=(await claim(db,r)).job;
 for(const result of [{...analysis,unknown:true},{...analysis,verdict:null},{...analysis,verdict:'incomplete'},{...analysis,verdict:'attention'},{...analysis,languageCodes:['en','en']},{...analysis,languageCodes:['ET!']},{...analysis,summaryEt:'x'.repeat(1201)},{...analysis,extractedText:'bad\u0001text'}])await rejected(finish(db,r,j,{result}),'AD_REVIEW_AI_INVALID');
 await rejected(finish(db,r,j,{tokens:{...usage,unknown:1}}),'AD_REVIEW_AI_INVALID');
 await finish(db,r,j,{result:null,error:'invalid_result'});
 const second=await claim(db,r);assert.equal(second.outcome,'claimed');await finish(db,r,second.job,{result:null,error:'provider_failed'});
 assert.deepEqual(await claim(db,r),{outcome:'limited',job:null});assert.equal((await ownerV2(db)).review.status,'pending');
 }finally{await db.close();}
});

test('composition cannot switch source or target and final decision retains reviewed wording',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const d=await readyDraft(db),r=(await submitV2(db,d,{language:'en'})).review,j=(await claim(db,r,{kind:'composition',input})).job;
 const result={...bundle,reasonCode:input.reasonCode};
 await rejected(finish(db,r,j,{result:{...result,sourceText:'A different reason invented later.'}}),'AD_REVIEW_AI_INVALID');
 await rejected(finish(db,r,j,{result:{...result,targetLanguage:'fi'}}),'AD_REVIEW_AI_INVALID');
 await finish(db,r,j,{result});assert.deepEqual((await readAi(db,r)).composition.result,result);
 const accepted=(await decideV2(db,r,{status:'needs_changes',reason:bundle.translatedText,bundle})).review;assert.deepEqual(accepted.reasonBundle,bundle);
 assert.equal(accepted.reason,bundle.translatedText);assert.equal(accepted.publishable,false);
 }finally{await db.close();}
});

test('permissions and saved revision are rechecked before admission, finish and read',async t=>{
 const db=await createNativeDatabase();try{await setup(db);const d=await readyDraft(db),r=(await submitV2(db,d)).review,j=(await claim(db,r)).job;
 await t.test('browser roles, forged service claims and another owner cannot use AI RPCs or tables',async()=>{
  for(const role of ['anon','authenticated'])await assert.rejects(claim(db,r,{role}),e=>e.code==='42501');
  await rejected(claim(db,r,{jwtRole:'authenticated'}),'AD_DRAFT_SERVICE_REQUIRED');
  await rejected(claim(db,r,{user:ids.user,identity:ids.identity}),'AD_REVIEW_FORBIDDEN');
  await rejected(claim(db,r,{mode:'owner'}),'AD_REVIEW_FORBIDDEN');
  await rejected(claim(db,r,{mode:'owner',user:ids.user,identity:ids.identity,kind:'composition',input}),'AD_REVIEW_AI_INVALID');
  const c=await db.connect();await c.query('SET ROLE service_role');
  await assert.rejects(c.query('SELECT * FROM advertising_review_ai_private.jobs'),e=>e.code==='42501');
  await assert.rejects(c.query("UPDATE advertising_review_ai_private.review_metadata SET reason_bundle='{}'"),e=>e.code==='42501');
 });
 await t.test('revoked administrator cannot attach a previously requested result',async()=>{
  await db.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[admin.user]);
  await rejected(finish(db,r,j),'AD_REVIEW_FORBIDDEN');await rejected(readAi(db,r),'AD_REVIEW_FORBIDDEN');
  assert.equal((await db.query('SELECT result FROM advertising_review_ai_private.jobs WHERE id=$1',[j.id])).rows[0].result,null);
  await db.query('UPDATE public.admin_users SET is_active=true WHERE user_id=$1',[admin.user]);
 });
 await t.test('changed radius/source snapshot discards a late provider result and hides old content',async()=>{
  const next=crypto.randomUUID(),v={...d.draft,contentRevision:crypto.randomUUID(),fields:fields({radiusKm:'50',destinationUrl:'https://example.com/menu'})};
  await save(db,d.revision,next,v);const stale=await finish(db,r,j);assert.equal(stale.state,'stale');assert.equal(stale.result,null);
  await rejected(readAi(db,r),'AD_REVIEW_CONFLICT');await rejected(claim(db,r),'AD_REVIEW_CONFLICT');
  assert.equal((await ownerV2(db)).review.status,'stale');
 });
 }finally{await db.close();}
});

test('SQL accepts the same bounded AI output as the shared parser, including empty suggestion',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const d=await readyDraft(db),r=(await submitV2(db,d)).review,j=(await claim(db,r)).job;
 const result={...analysis,summaryEt:' Reklaam vajab ülevaatust. ',verdict:'attention',findings:[{code:'unreadable_text',view:'mobile',evidence:' tiny text ',explanationEt:' Telefoni vaates ei saa teksti lugeda. ',suggestionEt:''}]};
 const value=await finish(db,r,j,{result});assert.equal(value.state,'completed');assert.deepEqual(value.result,result);
 }finally{await db.close();}
});

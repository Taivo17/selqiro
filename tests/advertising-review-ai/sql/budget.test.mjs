import assert from 'node:assert/strict';
import test from 'node:test';
import crypto from 'node:crypto';
import {createNativeDatabase,setup,readyDraft,submitV2,claim,finish,ids,admin} from './fixture.mjs';
const seedReservations=async(db,j,count,actor)=>{
 const raw=(await db.query('SELECT to_jsonb(j) AS row FROM advertising_review_ai_private.jobs j WHERE id=$1',[j.id])).rows[0].row;
 const rows=Array.from({length:count},()=>({...raw,id:crypto.randomUUID(),actor_user_id:actor,state:'failed',result:null,error:'provider_failed',finished_at:raw.created_at,finish_sha256:'1'.repeat(64),policy_version:'synthetic-fixture-policy'}));
 await db.query('INSERT INTO advertising_review_ai_private.jobs SELECT * FROM jsonb_populate_recordset(NULL::advertising_review_ai_private.jobs,$1::jsonb)',[JSON.stringify(rows)]);
};

test('account daily cap reserves20 before provider I/O and cannot be bypassed with another model',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const d=await readyDraft(db),r=(await submitV2(db,d)).review,j=(await claim(db,r)).job;
 await finish(db,r,j,{result:null,error:'provider_failed'});await seedReservations(db,j,18,admin.user);
 const twentieth=await claim(db,r,{policy:'fresh-policy'});assert.equal(twentieth.outcome,'claimed');await finish(db,r,twentieth.job,{result:null,error:'provider_failed'});
 assert.deepEqual(await claim(db,r,{policy:'next-policy',model:'other-model'}),{outcome:'limited',job:null});
 assert.equal((await db.query('SELECT count(*)::int n FROM advertising_review_ai_private.jobs WHERE actor_user_id=$1',[admin.user])).rows[0].n,20);
 }finally{await db.close();}
});

test('global daily cap serializes different administrator and owner reservations at100',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const d=await readyDraft(db),r=(await submitV2(db,d)).review,j=(await claim(db,r)).job;
 await finish(db,r,j,{result:null,error:'provider_failed'});await seedReservations(db,j,98,ids.businessUser);
 const hundredth=await claim(db,r,{mode:'owner',user:ids.user,identity:ids.identity,policy:'owner-policy'});assert.equal(hundredth.outcome,'claimed');
 await finish(db,r,hundredth.job,{mode:'owner',user:ids.user,identity:ids.identity,result:null,error:'provider_failed'});
 assert.deepEqual(await claim(db,r,{policy:'third-policy'}),{outcome:'limited',job:null});
 assert.equal((await db.query('SELECT count(*)::int n FROM advertising_review_ai_private.jobs')).rows[0].n,100);
 }finally{await db.close();}
});

test('ten composition admissions bind reviewer and review, including failures',async()=>{
 const db=await createNativeDatabase();try{await setup(db);const d=await readyDraft(db),r=(await submitV2(db,d,{language:'en'})).review;
 for(let n=0;n<10;n++){
  const input={reasonCode:'other',sourceText:'Palun täpsusta reklaami tingimust '+n+'.',sourceLanguage:'et',targetLanguage:'en'};
  const claimed=await claim(db,r,{kind:'composition',input});assert.equal(claimed.outcome,'claimed');await finish(db,r,claimed.job,{result:null,error:'provider_failed'});
 }
 assert.deepEqual(await claim(db,r,{kind:'composition',input:{reasonCode:'other',sourceText:'Palun täpsusta üht uut tingimust.',sourceLanguage:'et',targetLanguage:'en'}}),{outcome:'limited',job:null});
 }finally{await db.close();}
});

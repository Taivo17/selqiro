import assert from 'node:assert/strict';
import {read} from './fixture.mjs';
import {U,account,publish,source,finalize} from './helpers.mjs';
export async function seedBackfill(db){
 const owner=U(9001),identity=U(9002),time='2001-02-03T04:05:06.000Z';
 await account(db,owner,identity,'Historical job owner');
 for(const [id,status] of [[9101,'published'],[9102,'paused'],[9103,'closed']])await publish(db,{id:U(id),identity,owner,time,status});
 await source(db,{id:U(9104),identity,owner,time,status:'draft'});await finalize(db,{id:U(9104),identity,owner});
 await source(db,{id:U(9105),identity,owner,time});
 for(const [id,tamper] of [[9106,({result})=>result.job.published_at='2001-02-04T04:05:06.000Z'],[9107,({result})=>result.changed=false],
  [9108,({result})=>result.job.identity_id=U(9999)],[9109,({result})=>result.job.edit_revision='4'],[9111,({result})=>result.job.published_at='not-a-date']]){
  await source(db,{id:U(id),identity,owner,time});await finalize(db,{id:U(id),identity,owner,tamper});
 }
 await publish(db,{id:U(9110),identity,owner,time});await db.query("INSERT INTO owner_content_removal_private.receipts VALUES('job',$1)",[U(9110)]);
 const member=U(9003),memberIdentity=U(9004),business=U(9005),businessIdentity=U(9006);
 await account(db,member,memberIdentity,'Historical member');
 await db.query('INSERT INTO public.business_accounts(id,owner_user_id) VALUES($1,$2)',[business,owner]);
 await db.query('INSERT INTO public.business_members(business_account_id,user_id) VALUES($1,$2)',[business,member]);
 await db.query("INSERT INTO public.identities(id,type,business_account_id,display_name) VALUES($1,'business',$2,'Historical business')",[businessIdentity,business]);
 await db.query("INSERT INTO public.identity_profiles(identity_id,slug,display_name,created_by_user_id) VALUES($1,'historical-job-business','Historical business',$2)",[businessIdentity,member]);
 await publish(db,{id:U(9201),identity:businessIdentity,owner,actor:member,time});
 await db.query("UPDATE public.business_members SET status='inactive' WHERE user_id=$1",[member]);
}
export async function verifyBackfill(db){
 const rows=(await db.query('SELECT content_id,first_published_at,publication_xid::text FROM profile_news_private.job_events WHERE identity_id=$1 ORDER BY content_id',[U(9002)])).rows;
 assert.deepEqual(rows.map(x=>x.content_id),[U(9101),U(9102),U(9103)]);
 for(const row of rows)assert.equal(row.first_published_at.toISOString(),'2001-02-03T04:05:06.000Z');
 await db.query(read('supabase/releases/profile-news-jobs-v1/04-backfill.sql'));
 assert.deepEqual((await db.query('SELECT content_id,first_published_at,publication_xid::text FROM profile_news_private.job_events WHERE identity_id=$1 ORDER BY content_id',[U(9002)])).rows,rows);
 const businessRows=(await db.query('SELECT content_id,owner_user_id,first_published_at,publication_xid::text FROM profile_news_private.job_events WHERE identity_id=$1',[U(9006)])).rows;
 assert.equal(businessRows.length,1);assert.equal(businessRows[0].owner_user_id,U(9001));assert.equal(businessRows[0].first_published_at.toISOString(),'2001-02-03T04:05:06.000Z');
 await db.query('UPDATE public.business_accounts SET owner_user_id=$1 WHERE id=$2',[U(9003),U(9005)]);
 await db.query(read('supabase/releases/profile-news-jobs-v1/04-backfill.sql'));
 assert.deepEqual((await db.query('SELECT content_id,owner_user_id,first_published_at,publication_xid::text FROM profile_news_private.job_events WHERE identity_id=$1',[U(9006)])).rows,businessRows);
 return 'final managed published/paused/closed job history keeps saved 2001 timestamp and xid on replay; drafts, receiptless jobs, mismatching time/identity/revision, nonfinal result and removed jobs omitted; member receipt captures canonical owner and later backfill replay cannot adopt changed owner';
}

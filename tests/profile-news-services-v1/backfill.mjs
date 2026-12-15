import assert from 'node:assert/strict';
import {read} from './fixture.mjs';
import {U,account,publish,source,finalize} from './helpers.mjs';
export async function seedBackfill(db){
 const owner=U(9001),identity=U(9002),time='2001-02-03T04:05:06.000Z';
 await account(db,owner,identity,'Historical service owner');
 await publish(db,{id:U(9101),identity,owner,time});
 await publish(db,{id:U(9102),identity,owner,time,status:'archived'});
 await source(db,{id:U(9103),identity,time,status:'draft'});await finalize(db,{id:U(9103),identity,owner});
 await source(db,{id:U(9104),identity,time}); // legacy without a final receipt
 await publish(db,{id:U(9105),identity,owner,time});
 await db.query('UPDATE public.services SET published_at=NULL WHERE id=$1',[U(9105)]);
 await publish(db,{id:U(9106),identity,owner,time});
 await db.query("UPDATE public.services SET title='Unconfirmed edit' WHERE id=$1",[U(9106)]);
 await publish(db,{id:U(9107),identity,owner,time});
 await db.query("INSERT INTO owner_content_removal_private.receipts VALUES('service',$1)",[U(9107)]);
 await source(db,{id:U(9108),identity,time});await finalize(db,{id:U(9108),identity,owner,finish:false});
 const member=U(9003),memberIdentity=U(9004),business=U(9005),businessIdentity=U(9006);
 await account(db,member,memberIdentity,'Historical member');
 await db.query('INSERT INTO public.business_accounts(id,owner_user_id) VALUES($1,$2)',[business,owner]);
 await db.query('INSERT INTO public.business_members(business_account_id,user_id) VALUES($1,$2)',[business,member]);
 await db.query("INSERT INTO public.identities(id,type,business_account_id,display_name) VALUES($1,'business',$2,'Historical business')",[businessIdentity,business]);
 await db.query("INSERT INTO public.identity_profiles(identity_id,slug,display_name,created_by_user_id) VALUES($1,'historical-business','Historical business',$2)",[businessIdentity,member]);
 await publish(db,{id:U(9201),identity:businessIdentity,owner,actor:member,time});
 const newOwner=U(9007),newIdentity=U(9008),transferredBusiness=U(9010),transferredIdentity=U(9011);
 await account(db,newOwner,newIdentity,'Installation-time owner');
 await db.query('INSERT INTO public.business_accounts(id,owner_user_id) VALUES($1,$2)',[transferredBusiness,owner]);
 await db.query('INSERT INTO public.business_members(business_account_id,user_id) VALUES($1,$2)',[transferredBusiness,member]);
 await db.query("INSERT INTO public.identities(id,type,business_account_id,display_name) VALUES($1,'business',$2,'Transferred business')",[transferredIdentity,transferredBusiness]);
 await db.query("INSERT INTO public.identity_profiles(identity_id,slug,display_name,created_by_user_id) VALUES($1,'transferred-business','Transferred business',$2)",[transferredIdentity,member]);
 await publish(db,{id:U(9202),identity:transferredIdentity,owner,actor:member,time});
 // Historical receipts identify actors, not business ownership history. The
 // installation binds valid history to its current owner, with the true time.
 await db.query('UPDATE public.business_accounts SET owner_user_id=$1 WHERE id=$2',[newOwner,transferredBusiness]);
 await db.query("UPDATE public.business_members SET status='inactive' WHERE user_id=$1",[member]);
}
export async function verifyBackfill(db){
 const rows=(await db.query('SELECT content_id,first_published_at,publication_xid::text FROM profile_news_private.service_events WHERE identity_id=$1 ORDER BY content_id',[U(9002)])).rows;
 assert.deepEqual(rows.map(x=>x.content_id),[U(9101),U(9102)]);
 for(const row of rows)assert.equal(row.first_published_at.toISOString(),'2001-02-03T04:05:06.000Z');
 await db.query(read('supabase/releases/profile-news-services-v1/04-backfill.sql'));
 assert.deepEqual((await db.query('SELECT content_id,first_published_at,publication_xid::text FROM profile_news_private.service_events WHERE identity_id=$1 ORDER BY content_id',[U(9002)])).rows,rows);
 const businessRows=(await db.query('SELECT content_id,owner_user_id,first_published_at,publication_xid::text FROM profile_news_private.service_events WHERE identity_id=ANY($1::uuid[]) ORDER BY content_id',[[U(9006),U(9011)]])).rows;
 assert.equal(businessRows.length,2);assert.equal(businessRows[0].owner_user_id,U(9001));assert.equal(businessRows[1].owner_user_id,U(9007));
 for(const row of businessRows)assert.equal(row.first_published_at.toISOString(),'2001-02-03T04:05:06.000Z');
 await db.query('UPDATE public.business_accounts SET owner_user_id=$1 WHERE id=ANY($2::uuid[])',[U(9003),[U(9005),U(9010)]]);
 await db.query(read('supabase/releases/profile-news-services-v1/04-backfill.sql'));
 assert.deepEqual((await db.query('SELECT content_id,owner_user_id,first_published_at,publication_xid::text FROM profile_news_private.service_events WHERE identity_id=ANY($1::uuid[]) ORDER BY content_id',[[U(9006),U(9011)]])).rows,businessRows);
 return 'managed published/archived backfill preserves saved 2001 publication time and xid on replay; drafts, legacy receiptless rows, missing timestamps, nonfinal edits, removed content and unfinished commands omitted; member-written historical service binds the installation-time canonical owner and later backfill replay cannot adopt a changed owner';
}

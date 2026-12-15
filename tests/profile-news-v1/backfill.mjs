import assert from 'node:assert/strict';
import {read} from './fixture.mjs';
const user='30000000-0000-4000-8000-000000000001',identity='30000000-0000-4000-8000-000000000002';
/** Before-install canonical rows, including known past publication and no-publication cases. */
export async function seedBackfill(db){
 await db.query(`INSERT INTO auth.users(id,created_at) VALUES($1,'2000-01-01');
 `,[user]);
 await db.query('INSERT INTO account_lifecycle_private.account_states(account_user_id) VALUES($1)',[user]);
 await db.query("INSERT INTO public.identities(id,type,user_id,display_name) VALUES($1,'private',$2,'Backfill author')",[identity,user]);
 await db.query("INSERT INTO public.identity_profiles(identity_id,slug,display_name,created_by_user_id) VALUES($1,'backfill','Backfill author',$2)",[identity,user]);
 await db.query(`INSERT INTO public.listings(id,identity_id,user_id,created_at,status,active_until,title,description,price_kind,price_amount,currency,price_revision,category,subcategory,details,condition,country,city)
 SELECT 7000+n,CASE WHEN n=5 THEN NULL ELSE $1::uuid END,$2,'2001-02-03T04:05:06Z',status,'2001-05-04','Historical item','History','fixed',20,'EUR',1,'vehicles','cars','{}','used','EE','Türi'
 FROM (VALUES(1,'active'),(2,'paused'),(3,'sold'),(4,'draft'),(5,'active')) v(n,status)`,[identity,user]);
 await db.query(`INSERT INTO public.horse_offers(id,identity_id,created_by_user_id,status,created_at,published_at,active_until,title,description,offer_type,price_type,price_amount,details,city)
 SELECT ('40000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,$1,$2,status,'1999-01-01',CASE WHEN n=5 THEN NULL ELSE '2002-03-04T05:06:07Z'::timestamptz END,
 '2002-06-05','Historical horse','History','sale','fixed',2000,'{}','Türi' FROM (VALUES(1,'published'),(2,'paused'),(3,'closed'),(4,'archived'),(5,'draft'))v(n,status)`,[identity,user]);
 await db.query(`INSERT INTO profile_announcements_private.posts(id,user_id,identity_id,revision,text,state,first_published_at,created_at,updated_at)
 SELECT ('50000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid,$1,$2,gen_random_uuid(),'Historical announcement',state,
 CASE WHEN n=2 THEN NULL ELSE '2003-04-05T06:07:08Z'::timestamptz END,'1999-01-01','2004-01-01'
 FROM (VALUES(1,'published'),(2,'draft'),(3,'draft'),(4,'removed'))v(n,state)`,[user,identity]);
}
export async function verifyBackfill(db){
 const first=await db.query('SELECT kind,content_id,first_published_at,owner_user_id,publication_xid::text FROM profile_news_private.events WHERE identity_id=$1 ORDER BY kind,content_id',[identity]);
 assert.equal(first.rows.length,10);
 assert.equal(first.rows.filter(x=>x.kind==='listing').length,3);
 assert.equal(first.rows.filter(x=>x.kind==='horse_offer').length,4);
 assert.equal(first.rows.filter(x=>x.kind==='announcement').length,3);
 for(const row of first.rows){assert.equal(row.owner_user_id,user);assert(row.publication_xid);assert.equal(new Date(row.first_published_at).toISOString(),({listing:'2001-02-03T04:05:06.000Z',horse_offer:'2002-03-04T05:06:07.000Z',announcement:'2003-04-05T06:07:08.000Z'})[row.kind]);}
 assert(!first.rows.some(x=>x.content_id==='7004'||x.content_id==='7005'||x.content_id==='40000000-0000-4000-8000-000000000005'||x.content_id==='50000000-0000-4000-8000-000000000002'));
 await db.query(read('supabase/releases/profile-news-v1/04-backfill.sql'));
 assert.deepEqual((await db.query('SELECT kind,content_id,first_published_at,owner_user_id,publication_xid::text FROM profile_news_private.events WHERE identity_id=$1 ORDER BY kind,content_id',[identity])).rows,first.rows);
 return 'before-install backfill keeps original publication times for published/paused/closed/removed history; never-published drafts and identityless legacy excluded; replay changes neither event nor xid';
}

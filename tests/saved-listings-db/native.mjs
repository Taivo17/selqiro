// Disposable PostgreSQL only. No DATABASE_URL, hosted accounts or production rows.
import assert from "node:assert/strict";
import {test} from "node:test";
import {asUser,base,ids,release,seed,withDatabase} from "./fixture.mjs";

const {user,identity,business,otherUser,otherIdentity,thirdUser,thirdIdentity}=ids;
const sql="SELECT public.saved_listings_v1($1,$2,$3,$4,$5) AS result";
const entries="saved_listings_private.entries";
const call=async (client,action,id=action==="list"?null:"206",profile=identity,actor=user,cursor=null)=>
  (await client.query(sql,[actor,profile,action,id,cursor])).rows[0].result;
const rejects=(p,code)=>assert.rejects(p,e=>e.code===code);
const count=async db=>Number((await db.query("SELECT count(*) FROM "+entries)).rows[0].count);
const unsaved={action:"status",saved:false,expires_at:null};
const empty={action:"list",items:[],cursor:null};
const actor=async (connect,who=user)=>{const a=await connect();await asUser(a,who);return a;};
const phase=async (db,name,result,cleanup="on_access",prepare=s=>s)=>{
  const raw=release(name);
  assert.equal(raw.split("__RUN_NONCE__").length,2);
  const nonce="abcd1234".repeat(4);
  const response=await db.query(prepare(raw.replace("__RUN_NONCE__",nonce)));
  const receipt=(Array.isArray(response)?response.at(-1):response).rows;
  assert.deepEqual(receipt,[{stage:name,run_nonce:nonce,result,cleanup}]);
};

await test("native PostgreSQL with synthetic auth, active identity and public reader contracts", async t=>{
 await withDatabase(async ({db,connect})=>{
  await base(db);
  await seed(db);
  const owner=await actor(connect),phone=await actor(connect),third=await actor(connect,thirdUser);
  const usersBefore=(await db.query("SELECT user_id,id,title FROM public.listings ORDER BY id")).rows;
  await t.test("read-only baseline accepts only the expected owner lock and public reader", async ()=>{
    await db.query("BEGIN READ ONLY");
    await phase(db,"preflight","ready");
    await phase(db,"verify","stop");
    await db.query("ROLLBACK");
    await db.query("BEGIN; ALTER FUNCTION public.get_public_listing_detail_v1(text) SECURITY INVOKER");
    await phase(db,"preflight","stop");
    await db.query("ROLLBACK");
    await db.query("BEGIN; CREATE SCHEMA saved_listings_private");
    await phase(db,"preflight","stop");
    await db.query("ROLLBACK");
  });
  await t.test("collision aborts the transaction, retains original source",async()=>{
    await db.query("CREATE FUNCTION public.saved_listings_v1(integer) RETURNS integer LANGUAGE sql AS 'SELECT 1'");
    await phase(db,"preflight","stop");
    await assert.rejects(db.query(release("release")),/SAVED_BASELINE_UNRECOGNIZED/);
    await db.query("ROLLBACK");
    assert.equal((await db.query("SELECT to_regnamespace('saved_listings_private') AS ns")).rows[0].ns,null);
    await db.query("DROP FUNCTION public.saved_listings_v1(integer)");
  });
  await t.test("one install, independent readback, duplicate release stops before any change",async()=>{
    await phase(db,"release","applied");
    await db.query("BEGIN READ ONLY");
    await phase(db,"verify","applied");
    await phase(db,"preflight","applied");
    await db.query("ROLLBACK");
    await assert.rejects(db.query(release("release")),/SAVED_BASELINE_UNRECOGNIZED/);
    await db.query("ROLLBACK");
    assert.deepEqual((await db.query("SELECT user_id,id,title FROM public.listings ORDER BY id")).rows,usersBefore);
    assert.equal(await count(db),0);
  });
  for (const [description,change] of [
    ["RPC grant","GRANT EXECUTE ON FUNCTION public.saved_listings_v1(text,text,text,text,text) TO anon"],
    ["private schema","GRANT USAGE ON SCHEMA saved_listings_private TO authenticated"],
    ["table permission","GRANT SELECT ON "+entries+" TO authenticated"],
    ["RLS","ALTER TABLE "+entries+" DISABLE ROW LEVEL SECURITY"],
    ["expiry trigger","ALTER TABLE public.listings DISABLE TRIGGER saved_listings_invalidate_v1"],
    ["maintenance function","ALTER FUNCTION saved_listings_private.sweep(integer) SECURITY INVOKER"],
  ]) await t.test("readback detects altered "+description,async()=>{
    await db.query("BEGIN; "+change);
    await phase(db,"verify","stop"); await phase(db,"preflight","stop");
    await db.query("ROLLBACK");
  });
  for(const role of ["anon","service_role","authenticated"])await t.test(role+" has no direct access",async()=>{
    const c=await connect();
    await c.query("SET ROLE "+role);
    await rejects(c.query("SELECT * FROM "+entries),"42501");
    await rejects(c.query("DELETE FROM "+entries),"42501");
    await rejects(c.query("SELECT saved_listings_private.sweep(1)"),"42501");
    await rejects(call(c,"list"),role==="authenticated"?"PT403":"42501");
  });
  await t.test("forged account, profile, anonymous JWT and role mismatch are denied",async()=>{
    await rejects(call(owner,"save","206",otherIdentity,otherUser),"PT403");
    await rejects(call(owner,"save","206",otherIdentity),"PT403");
    await rejects(call(owner,"save","206",business),"PT403");
    await rejects(call(owner,"save","206","bad"),"PT403");
    const c=await actor(connect);
    await c.query("SELECT set_config('request.jwt.claim.role','service_role',false)");
    await rejects(call(c,"list"),"PT403");
    assert.equal(await count(db),0);
  });
  await t.test("malformed operations and BigInt overflow cannot create a save",async()=>{
    for(const id of [null,""," 206","00206","-0","-9223372036854775809","9223372036854775808","1.5","x".repeat(10000)])
      await rejects(call(owner,"save",id),"PT400");
    for(const action of ["list","toggle",null])await rejects(call(owner,action,"206"),"PT400");
    for(const cursor of ["","99999999999999999999:1","x".repeat(500),"20270101130000000000:0001"])
      await rejects(call(owner,"list",null,identity,user,cursor),"PT400");
    await rejects(call(owner,"save","206",identity,user,"cursor"),"PT400");
    await rejects(call(owner,"save","999"),"PT404");
    assert.equal(await count(db),0);
  });
  await t.test("two clients, simultaneous saves, same expiry and one entry",async()=>{
    assert.deepEqual(await call(owner,"status"),unsaved);
    const [a,b]=await Promise.all([call(owner,"save"),call(phone,"save")]);
    assert.deepEqual(a,b); assert.equal(a.saved,true); assert.equal(await count(db),1);
    const r=await db.query("SELECT expires_at-saved_at=interval '2160 hours' AS ok FROM "+entries);
    assert.equal(r.rows[0].ok,true);
    assert.deepEqual(await call(phone,"status"),{...a,action:"status"});
    const item=(await call(phone,"list")).items[0];
    assert.equal(item.listing_id,"206");
    assert.equal(item.expires_at,a.expires_at);
    assert.deepEqual(item.detail,(await db.query("SELECT public.get_public_listing_detail_v1('206') AS detail")).rows[0].detail);
    assert.equal(item.detail.item.price.amount,"8900");
    assert.deepEqual(await call(owner,"save"),a);
  });
  await t.test("updated listing title and price are current, no content copies",async()=>{
    await db.query("UPDATE public.listings SET title='New title', price_amount=8700 WHERE id=206");
    const item=(await call(phone,"list")).items[0].detail.item;
    assert.equal(item.title,"New title"); assert.equal(item.price.amount,"8700");
  });
  await t.test("neither another account nor a second profile can access this save",async()=>{
    assert.deepEqual(await call(third,"list",null,thirdIdentity,thirdUser),empty);
    await call(third,"remove","206",thirdIdentity,thirdUser);
    assert.equal(await count(db),1);
    await db.query("UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2",[business,user]);
    await rejects(call(phone,"remove"),"PT403");
    assert.deepEqual(await call(owner,"list",null,business),empty);
    await call(owner,"save","206",business);
    assert.equal(await count(db),2);
    await db.query("UPDATE public.business_members SET status='inactive'");
    await rejects(call(owner,"list",null,business),"PT403");
    await db.query("UPDATE public.business_members SET status='active'");
    await call(phone,"remove","206",business);
    await db.query("UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2",[identity,user]);
    assert.equal((await call(owner,"status")).saved,true);
  });
  for(const change of [
    "UPDATE auth.users SET banned_until=now()+interval '1 hour' WHERE id='"+user+"'",
    "UPDATE account_lifecycle_private.account_states SET state='closed' WHERE account_user_id='"+user+"'",
    "UPDATE public.identities SET status='inactive' WHERE id='"+identity+"'",
  ]) await t.test("closed or unavailable buyer access is denied",async()=>{
    await db.query(change);
    await rejects(call(owner,"list"),"PT403");
    await db.query("UPDATE auth.users SET banned_until=NULL; UPDATE account_lifecycle_private.account_states SET state='active'; UPDATE public.identities SET status='active'");
  });
  for(const [name,change] of [
    ["viewer blocks seller","INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES('"+user+"','"+otherUser+"')"],
    ["seller blocks viewer","INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES('"+otherUser+"','"+user+"')"],
    ["provider hidden","INSERT INTO provider_controls_private.hidden_providers VALUES('"+user+"','"+otherIdentity+"',now()+interval '1 hour')"],
    ["seller unavailable","UPDATE account_lifecycle_private.account_states SET state='closed' WHERE account_user_id='"+otherUser+"'"],
  ]) await t.test(name+" prevents listing disclosure and saving",async()=>{
    await db.query(change);
    assert.deepEqual(await call(owner,"list"),empty);
    assert.deepEqual(await call(owner,"status"),unsaved);
    await rejects(call(owner,"save"),"PT404");
    assert.equal(await count(db),1);
    await db.query("DELETE FROM public.user_blocks; DELETE FROM provider_controls_private.hidden_providers; UPDATE account_lifecycle_private.account_states SET state='active'");
  });
  await t.test("remove is idempotent and removes only the save",async()=>{
    for(const c of [owner,phone])assert.deepEqual(await call(c,"remove"),{...unsaved,action:"remove"});
    assert.equal(await count(db),0);
    assert.equal((await db.query("SELECT status FROM public.listings WHERE id=206")).rows[0].status,"active");
  });
  for(const status of ["paused","sold","deleted",null]) await t.test("status "+status+" invalidates every save; reactivation does not revive it",async()=>{
    await call(owner,"save");await call(third,"save","206",thirdIdentity,thirdUser);
    assert.equal(await count(db),2);
    await db.query("UPDATE public.listings SET status=$1 WHERE id=206",[status]);
    assert.equal(await count(db),0);
    await rejects(call(owner,"save"),"PT404");
    await db.query("UPDATE public.listings SET status='active' WHERE id=206");
    assert.deepEqual(await call(phone,"status"),unsaved);
  });
  await t.test("publication ending sooner clips expiry, renewal retains original 90-day cap",async()=>{
    const initial=await call(owner,"save");
    await db.query("UPDATE public.listings SET active_until=now()+interval '1 day' WHERE id=206");
    const clipped=await call(phone,"status");
    assert.ok(Date.parse(clipped.expires_at)<Date.parse(initial.expires_at));
    await db.query("UPDATE public.listings SET active_until=now()+interval '1 year' WHERE id=206");
    assert.equal((await call(owner,"status")).expires_at,initial.expires_at);
    await db.query("UPDATE public.listings SET active_until=now()-interval '1 minute' WHERE id=206");
    assert.equal(await count(db),0); await rejects(call(owner,"save"),"PT404");
    await db.query("UPDATE public.listings SET active_until=NULL WHERE id=206");
  });
  await t.test("clock expiry followed by renewal before sweep does not resurrect a save",async()=>{
    await call(owner,"save");
    await db.query("UPDATE public.listings SET active_until=clock_timestamp()+interval '200 ms' WHERE id=206");
    await db.query("SELECT pg_sleep(0.25)");
    await db.query("UPDATE public.listings SET active_until=now()+interval '1 year' WHERE id=206");
    assert.equal(await count(db),0);assert.deepEqual(await call(owner,"list"),empty);
  });
  await t.test("expired rows invisible even with cleanup locked; next access deletes",async()=>{
    await call(owner,"save");
    await db.query("UPDATE "+entries+" SET saved_at=now()-interval '90 days',expires_at=now()");
    await db.query("BEGIN; SELECT 1 FROM "+entries+" FOR UPDATE");
    try{assert.deepEqual(await call(owner,"list"),empty);}finally{await db.query("ROLLBACK");}
    assert.equal(await count(db),1);
    assert.deepEqual(await call(owner,"status"),unsaved);
    assert.equal(await count(db),0);
  });
  await t.test("concurrent pause waits for save and removes it when committed",async()=>{
    await owner.query("BEGIN");
    await call(owner,"save");
    const paused=db.query("UPDATE public.listings SET status='paused' WHERE id=206");
    await owner.query("COMMIT"); await paused;
    assert.equal(await count(db),0);
    await db.query("UPDATE public.listings SET status='active' WHERE id=206");
  });
  await t.test("seller pause wins first; concurrent save is denied",async()=>{
    await db.query("BEGIN; UPDATE public.listings SET status='paused' WHERE id=206");
    const pending=rejects(call(owner,"save"),"PT404");
    await db.query("COMMIT"); await pending;
    assert.equal(await count(db),0);
    await db.query("UPDATE public.listings SET status='active' WHERE id=206");
  });
  await t.test("listing deletion cascades without keeping personal records",async()=>{
    await call(owner,"save");
    await db.query("DELETE FROM public.listings WHERE id=206");
    assert.equal(await count(db),0);
    assert.deepEqual(await call(owner,"list"),empty);
  });
  await t.test("keyset pages handle ties, deleted cursor, hidden records and bounded cleanup",async()=>{
    await db.query(`INSERT INTO public.listings(id,identity_id,user_id,status,title)
       SELECT n,$1,$2,'active','Fixture' FROM generate_series(1,33) AS n`,[otherIdentity,otherUser]);
    for(let i=1;i<=33;i++)await call(owner,"save",String(i));
    await db.query("UPDATE "+entries+" SET saved_at=now()-interval '1 hour',expires_at=now()+interval '1 hour'");
    const page1=await call(owner,"list");
    assert.equal(page1.items.length,12);assert.equal(page1.items[11].listing_id,"22");
    await call(phone,"remove","22");
    const page2=await call(owner,"list",null,identity,user,page1.cursor);
    assert.equal(page2.items[0].listing_id,"21");
    const page3=await call(owner,"list",null,identity,user,page2.cursor);
    assert.equal(page3.items.length,9);assert.equal(page3.cursor,null);
    assert.equal(new Set([...page1.items,...page2.items,...page3.items].map(x=>x.listing_id)).size,33);
    await db.query("UPDATE "+entries+" SET saved_at=now()-interval '90 days',expires_at=now()");
    assert.deepEqual(await call(owner,"list"),empty);
    assert.equal(await count(db),16);
    assert.equal((await db.query("SELECT saved_listings_private.sweep(2000) AS n")).rows[0].n,"16");
  });
  await t.test("profile removal cascades its saves",async()=>{
    await call(owner,"save","1");
    await db.query("UPDATE public.profiles SET active_identity_id=NULL WHERE id=$1",[user]);
    await db.query("DELETE FROM public.identity_profiles WHERE identity_id=$1",[identity]);
    await db.query("DELETE FROM public.identities WHERE id=$1",[identity]);
    assert.equal(await count(db),0);
  });
 });
});

// pg_cron is optional and not installed by this suite. Feed only the extension
// discovery expressions synthetic records and exercise the real job protocol
// against a local recording double. No extension metadata is modified.
await test("optional scheduler protocol with a synthetic extension and local job table",async t=>{
 await withDatabase(async ({db})=>{
  await base(db);
  await db.query(`
    CREATE SCHEMA cron;
    CREATE TABLE cron.job(jobname text PRIMARY KEY, schedule text, command text, active boolean, username text, database text);
    CREATE FUNCTION cron.schedule(text,text,text) RETURNS bigint LANGUAGE sql AS $$
      INSERT INTO cron.job VALUES($1,$2,$3,true,current_user,current_database()) RETURNING 1::bigint
    $$;
    CREATE TEMP TABLE test_extension (oid oid,extname text);
    INSERT INTO test_extension VALUES(1,'pg_cron');
    CREATE TEMP TABLE test_dependency AS
      SELECT 1::oid AS refobjid,'cron.schedule(text,text,text)'::regprocedure::oid AS objid,
        'pg_catalog.pg_proc'::regclass::oid AS classid,'pg_catalog.pg_extension'::regclass::oid AS refclassid,
        'e'::text AS deptype;
  `);
  const simulate=s=>s.replaceAll("FROM pg_catalog.pg_extension ","FROM pg_temp.test_extension ")
    .replaceAll("JOIN pg_catalog.pg_extension ","JOIN pg_temp.test_extension ")
    .replaceAll("FROM pg_catalog.pg_depend ","FROM pg_temp.test_dependency ");
  await t.test("same-named unrelated job is never replaced",async()=>{
    await db.query("INSERT INTO cron.job VALUES('selqiro_saved_listings_expiry_v1','* * * * *','unrelated',true,current_user,current_database())");
    await phase(db,"preflight","stop","unknown",simulate);
    await assert.rejects(db.query(simulate(release("release"))),/SAVED_BASELINE_UNRECOGNIZED/);
    await db.query("ROLLBACK");
    assert.equal((await db.query("SELECT command FROM cron.job")).rows[0].command,"unrelated");
    await db.query("DELETE FROM cron.job");
  });
  await t.test("existing scheduler receives a single bounded sweep and readback verifies it",async()=>{
    await phase(db,"preflight","ready","pg_cron",simulate);
    await phase(db,"release","applied","pg_cron",simulate);
    await phase(db,"verify","applied","pg_cron",simulate);
    const jobs=(await db.query("SELECT schedule,command FROM cron.job")).rows;
    assert.deepEqual(jobs,[{schedule:"*/10 * * * *",command:"SELECT saved_listings_private.sweep(2000)"}]);
  });
  await t.test("stopped job fails verification",async()=>{
    await db.query("UPDATE cron.job SET active=false");
    await phase(db,"verify","stop","unknown",simulate);
  });
 });
});

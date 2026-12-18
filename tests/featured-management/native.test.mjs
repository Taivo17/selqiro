import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {createNativeDatabase,setup,ids,uid,HORSE,BUSINESS,status,mutate,operation,invoke,listing} from './fixture.mjs';
const grant=(offerId='1',kind='listing',extra={})=>({action:'grant',operationId:crypto.randomUUID(),kind,offerId,
 startsAt:new Date(Date.now()-1000).toISOString(),endsAt:new Date(Date.now()+3600000).toISOString(),...extra});
const denied=(promise,message,code)=>assert.rejects(promise,error=>{
 if(message)assert.equal(error.message,message);if(code)assert.equal(error.code,code);return true;
});
test('real My Area TEST management authority and command boundaries',async t=>{
 const db=await createNativeDatabase();let command,receipt;
 const count=async()=>Number((await db.query('SELECT count(*) n FROM featured_discovery_private.test_commands')).rows[0].n);
 try{
  await setup(db);
  await t.test('installation is additive and grants no automatic entitlement',async()=>{
   assert.equal(await count(),0);
   assert.equal(Number((await db.query('SELECT count(*) n FROM featured_discovery_private.entitlements')).rows[0].n),0);
   for(const role of ['anon','authenticated'])for(const name of ['get_my_featured_management_v1','manage_my_featured_test_v1','get_my_featured_test_operation_v1'])
    await denied(invoke(db,name,[ids.owner,ids.private,name==='get_my_featured_management_v1'?[]:grant()],{role}),null,'42501');
   for(const role of ['anon','authenticated','service_role']){
    assert.equal((await db.query("SELECT has_table_privilege($1,'featured_discovery_private.entitlements','SELECT,INSERT,UPDATE,DELETE') allowed",[role])).rows[0].allowed,false);
    assert.equal((await db.query("SELECT has_schema_privilege($1,'featured_discovery_private','USAGE') allowed",[role])).rows[0].allowed,false);
   }
  });
  await t.test('one read-only batch returns verified capability and exact own eligible sources',async()=>{
   const offers=[{kind:'listing',offerId:'1'},{kind:'listing',offerId:'2'},{kind:'listing',offerId:'3'},
    {kind:'service',offerId:uid(10)},{kind:'job',offerId:uid(20)},{kind:'job',offerId:uid(21)},{kind:'horse_offer',offerId:HORSE}];
   const result=await status(db,offers);assert.equal(result.canManage,true);assert.equal(result.mode,'test');assert.equal(result.items.length,7);
   assert.deepEqual(result.items.map(item=>item.canActivate),[true,false,false,true,true,true,true]);
   assert.equal(result.items[1].status,'unavailable');assert.equal(result.items[1].entitlementId,null);
   assert.equal(await count(),0);
   const member=await status(db,[{kind:'listing',offerId:'2'}],{user:ids.otherOwner,identity:ids.other});
   assert.equal(member.canManage,false);assert.deepEqual(member.items,[]);
   await denied(mutate(db,grant('2'),{user:ids.otherOwner,identity:ids.other}),'FEATURED_MANAGEMENT_FORBIDDEN');
  });
  await t.test('bounded exact refs and no client-supplied country, admin or price authority',async()=>{
   for(const offers of [Array.from({length:61},(_,n)=>({kind:'listing',offerId:String(n+1)})),
    [{kind:'listing',offerId:'1'},{kind:'listing',offerId:'1'}],[{kind:'listing',offerId:'1',countryCode:'EE'}],
    [{kind:'listing',offerId:'9223372036854775808'}]])await denied(status(db,offers),'FEATURED_MANAGEMENT_INVALID');
   for(const extra of [{price:0},{countryCode:'FI'},{adminUserId:ids.owner},{endsAt:null},{endsAt:'infinity'},{action:'purchase'}])
    await denied(mutate(db,grant('1','listing',extra)),'FEATURED_MANAGEMENT_INVALID');
   assert.equal(await count(),0);
  });
  await t.test('current profile, membership, account and active administrator are rechecked',async()=>{
   await denied(status(db,[],{identity:ids.avatar}),'FEATURED_MANAGEMENT_CONTEXT_CHANGED');
   await denied(mutate(db,grant('5'),{identity:ids.avatar}),'FEATURED_MANAGEMENT_CONTEXT_CHANGED');
   await db.query('UPDATE public.admin_users SET is_active=false WHERE user_id=$1',[ids.owner]);
   assert.equal((await status(db)).canManage,false);await denied(mutate(db,grant()),'FEATURED_MANAGEMENT_FORBIDDEN');
   await db.query('UPDATE public.admin_users SET is_active=true WHERE user_id=$1',[ids.owner]);
   await db.query("UPDATE account_lifecycle_private.account_states SET state='closed' WHERE account_user_id=$1",[ids.owner]);
   await denied(status(db),'FEATURED_MANAGEMENT_FORBIDDEN');await denied(mutate(db,grant()),'job_account_unavailable');
   await db.query("UPDATE account_lifecycle_private.account_states SET state='active' WHERE account_user_id=$1",[ids.owner]);
   await db.query("UPDATE auth.users SET banned_until=statement_timestamp()+interval '1 day' WHERE id=$1",[ids.owner]);
   await denied(mutate(db,grant()),'job_account_unavailable');await db.query('UPDATE auth.users SET banned_until=NULL WHERE id=$1',[ids.owner]);
   await denied(mutate(db,grant('2')),'FEATURED_MANAGEMENT_OFFER_UNAVAILABLE');
   await denied(mutate(db,grant('3')),'FEATURED_MANAGEMENT_OFFER_UNAVAILABLE');
   assert.equal(await count(),0);
  });
  await t.test('explicit period is preserved and same command has one immutable receipt',async()=>{
   command=grant();receipt=await mutate(db,command);
   assert.equal(receipt.outcome,'applied');assert.equal(receipt.receipt.state,'active');assert.equal(receipt.actorUserId,ids.owner);
   assert.equal(Date.parse(receipt.receipt.startsAt),Date.parse(command.startsAt));assert.equal(Date.parse(receipt.receipt.endsAt),Date.parse(command.endsAt));
   const replay=await mutate(db,command);assert.equal(replay.outcome,'replayed');assert.deepEqual(replay.receipt,receipt.receipt);assert.equal(await count(),1);
   const stored=(await db.query('SELECT identity_id,country_code,source,reason FROM featured_discovery_private.entitlements WHERE id=$1',[receipt.receipt.entitlementId])).rows[0];
   assert.deepEqual(stored,{identity_id:ids.private,country_code:'EE',source:'test',reason:'My Area: free TEST featured activation'});
   const current=await status(db,[{kind:'listing',offerId:'1'}]);assert.equal(current.items[0].status,'active');assert.equal(current.items[0].canActivate,false);assert.equal(current.items[0].canRevoke,true);
  });
  await t.test('unknown result uses read-only reconciliation and conflicting reuse cannot apply',async()=>{
   const observed=await operation(db,command);assert.equal(observed.outcome,'observed');assert.equal(observed.receipt.entitlementId,receipt.receipt.entitlementId);
   assert.equal((await operation(db,grant())).outcome,'not_found');assert.equal(await count(),1);
   for(const extra of [{offerId:'2'},{endsAt:new Date(Date.parse(command.endsAt)+1000).toISOString()}]){
    await denied(operation(db,{...command,...extra}),'FEATURED_MANAGEMENT_CONFLICT');
    await denied(mutate(db,{...command,...extra}),'FEATURED_MANAGEMENT_CONFLICT');
   }
   await denied(operation(db,command,{user:ids.businessOwner,identity:ids.business}),'FEATURED_MANAGEMENT_CONFLICT');
   await denied(mutate(db,grant('1','listing',{startsAt:new Date(Date.now()+86400000).toISOString(),endsAt:new Date(Date.now()+172800000).toISOString()})),'FEATURED_MANAGEMENT_CONFLICT');
   assert.equal(await count(),1);
  });
  await t.test('stopping an owned TEST entitlement remains possible after source withdrawal',async()=>{
   await db.query("UPDATE public.listings SET status='paused' WHERE id=1");
   const current=await status(db,[{kind:'listing',offerId:'1'}]);assert.equal(current.items[0].eligible,false);assert.equal(current.items[0].canRevoke,true);
   const stop={action:'revoke',operationId:crypto.randomUUID(),kind:'listing',offerId:'1',entitlementId:receipt.receipt.entitlementId};
   await denied(mutate(db,{...stop,offerId:'2'}),'FEATURED_MANAGEMENT_OFFER_UNAVAILABLE');
   const stopped=await mutate(db,stop);assert.equal(stopped.receipt.state,'revoked');assert.equal(stopped.outcome,'applied');
   assert.equal((await operation(db,stop)).receipt.state,'revoked');assert.equal((await mutate(db,stop)).outcome,'replayed');
   const again=await mutate(db,{...stop,operationId:crypto.randomUUID()});assert.equal(again.outcome,'unchanged');
   assert.equal((await status(db,[{kind:'listing',offerId:'1'}])).items[0].entitlementId,null);
   await db.query("UPDATE public.listings SET status='active' WHERE id=1");
  });
  await t.test('services, local/remote jobs and horse offers use the same guarded authority',async()=>{
   for(const [kind,id] of [['service',uid(10)],['job',uid(20)],['job',uid(21)],['horse_offer',HORSE]]){
    const c=grant(id,kind),r=await mutate(db,c);assert.equal(r.receipt.state,'active');assert.equal(r.kind,kind);
    await mutate(db,{action:'revoke',operationId:crypto.randomUUID(),kind,offerId:id,entitlementId:r.receipt.entitlementId});
   }
  });
  await t.test('business membership and owner availability are enforced, country is source-derived',async()=>{
   await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ids.business,ids.owner]);
   assert.equal((await status(db,[{kind:'listing',offerId:'4'}],{identity:ids.business})).items[0].canActivate,true);
   await db.query("UPDATE public.business_members SET status='inactive' WHERE business_account_id=$1 AND user_id=$2",[BUSINESS,ids.owner]);
   await denied(mutate(db,grant('4'),{identity:ids.business}),'FEATURED_MANAGEMENT_FORBIDDEN');
   await db.query("UPDATE public.business_members SET status='active' WHERE business_account_id=$1 AND user_id=$2",[BUSINESS,ids.owner]);
   await db.query("UPDATE auth.users SET deleted_at=statement_timestamp() WHERE id=$1",[ids.businessOwner]);
   await denied(mutate(db,grant('4'),{identity:ids.business}),'job_account_unavailable');
   await db.query('UPDATE auth.users SET deleted_at=NULL WHERE id=$1',[ids.businessOwner]);
   const r=await mutate(db,grant('4'),{identity:ids.business});
   assert.equal((await db.query('SELECT country_code FROM featured_discovery_private.entitlements WHERE id=$1',[r.receipt.entitlementId])).rows[0].country_code,'FI');
   await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ids.private,ids.owner]);
  });
  await t.test('scheduled rights show exact start and can be stopped before activation',async()=>{
   const c=grant('1','listing',{startsAt:new Date(Date.now()+86400000).toISOString(),endsAt:new Date(Date.now()+172800000).toISOString()});
   const r=await mutate(db,c);assert.equal(r.receipt.state,'scheduled');
   assert.equal((await status(db,[{kind:'listing',offerId:'1'}])).items[0].status,'scheduled');
   await mutate(db,{action:'revoke',operationId:crypto.randomUUID(),kind:'listing',offerId:'1',entitlementId:r.receipt.entitlementId});
  });
  await t.test('simultaneous different keys cannot create two active periods on one own offer',async()=>{
   await listing(db,6);const a=await db.connect(),b=await db.connect();
   const result=await Promise.allSettled([mutate(db,grant('6'),{client:a}),mutate(db,grant('6'),{client:b})]);
   assert.equal(result.filter(x=>x.status==='fulfilled').length,1);assert.equal(result.find(x=>x.status==='rejected').reason.message,'FEATURED_MANAGEMENT_CONFLICT');
   assert.equal(Number((await db.query("SELECT count(*) n FROM featured_discovery_private.entitlements WHERE kind='listing' AND offer_id='6'")).rows[0].n),1);
  });
  await t.test('profile lock protects the mutation and changed context cannot retrieve its receipt',async()=>{
   const a=await db.connect(),b=await db.connect();await a.query('BEGIN');
   await a.query("SELECT set_config('fixture.role','service_role',true)");
   await a.query('SELECT featured_discovery_private.management_context($1,$2,true)',[ids.owner,ids.private]);
   await b.query('BEGIN');await b.query("SET LOCAL lock_timeout='100ms'");
   await denied(b.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ids.avatar,ids.owner]),null,'55P03');
   await b.query('ROLLBACK');await a.query('ROLLBACK');
   await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ids.avatar,ids.owner]);
   await denied(operation(db,command),'FEATURED_MANAGEMENT_CONTEXT_CHANGED');
   await db.query('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[ids.private,ids.owner]);
  });
 }finally{await db.close();}
});

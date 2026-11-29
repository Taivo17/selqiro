import assert from 'node:assert/strict';
import {support,U,I,U2,I2,B,BI,B2,BI2,zero,place,point,patch,publicPoint} from './database-support.mjs';

export async function runCases({db,record}){
 const {q,result,reject,role,read,prepare,save,publicRead,coarse,seed,scenario}=support(db,record);
 await q('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[BI,U]);
 await q('INSERT INTO public.business_accounts(id,owner_user_id) VALUES($1,$2)',[B2,U2]);
 await q('INSERT INTO public.business_members(business_account_id,user_id) VALUES($1,$2)',[B2,U2]);
 await q("INSERT INTO public.identities(id,type,business_account_id,display_name) VALUES($1,'business',$2,'Other business')",[BI2,B2]);
 await q("INSERT INTO public.identity_profiles(identity_id,display_name,slug,country,city,address_text,location_visibility) VALUES($1,'Other business','other-business','Estonia','Valga','Synthetic business street 12','exact')",[BI2]);
 await q('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[BI2,U2]);
 for(const id of [I,I2,BI,BI2])await q('INSERT INTO profile_location_private.profile_locations(identity_id,location) VALUES($1,$2)',[id,place()]);

 await scenario('owner_v3_read_has_exact_three_keys_and_no_unconfirmed_point',async()=>{
  const s=await read();assert.deepEqual(Object.keys(s).sort(),['address_point','location','profile']);assert.equal(s.address_point,null);
  const old=await role('authenticated',U,()=>result('SELECT public.get_my_profile_editor_v2($1,$2) result',[U,BI]));
  assert.deepEqual(old,{profile:s.profile,location:s.location});
 });
 await scenario('one_atomic_save_changes_profile_revision_once_and_consumes_own_capability',async()=>{
  const s=await read(),cap=await prepare(s.profile.revision);
  await q('CREATE TEMP TABLE address_revision_events(n integer)');
  await q('CREATE FUNCTION pg_temp.address_count_update() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN INSERT INTO pg_temp.address_revision_events VALUES(1);RETURN NEW;END;$$');
  await q('CREATE TRIGGER address_revision_test AFTER UPDATE ON public.identity_profiles FOR EACH ROW EXECUTE FUNCTION pg_temp.address_count_update()');
  const after=await save(s,{...patch(s),display_name:'Confirmed business'}, {action:'keep'},{action:'select',selection_id:cap.selection_id});
  assert.notEqual(after.profile.revision,s.profile.revision);assert.deepEqual(after.address_point,point());assert.deepEqual(after.location,place());
  assert.equal((await q('SELECT count(*) n FROM pg_temp.address_revision_events')).rows[0].n,'1');
  assert.equal((await q('SELECT count(*) n FROM profile_address_private.selections')).rows[0].n,'0');
  assert.deepEqual(await read(),after);
 });
 await scenario('public_projection_is_exact_five_fields_and_keeps_zero_coordinates',async()=>{
  await seed();const a=await publicRead(),b=await publicRead(BI,'authenticated',U2);
  assert.deepEqual(a,b);assert.deepEqual(Object.keys(a).sort(),['address_point','identity_id','location']);
  assert.deepEqual(a.address_point,publicPoint(point()));assert.equal(a.location.precision,'locality');
  assert(!JSON.stringify(a).includes('synthetic:business-building'));assert(!JSON.stringify(a).includes('61.123456'));
  const old=await role('anon',null,()=>result('SELECT public.get_public_profile_location_v1($1) result',[BI]));
  assert.deepEqual(old,{identity_id:BI,location:a.location});
  await q('SAVEPOINT read_only_start');await q('RELEASE SAVEPOINT read_only_start');
 });
 await scenario('closed_private_tables_and_rpc_execution_grants',async()=>{
  for(const r of ['anon','authenticated','service_role']){
   await reject(()=>role(r,U,()=>q('SELECT * FROM profile_address_private.points')),'42501');
   await reject(()=>role(r,U,()=>q('SELECT * FROM profile_address_private.selections')),'42501');
   await reject(()=>role(r,U,()=>q('SELECT profile_address_private.valid_binding($1,$2)',[place(),point()])),'42501');
  }
  for(const r of ['anon','authenticated'])await reject(()=>role(r,U,()=>q('SELECT public.prepare_profile_address_point_v1($1,$2,NULL,$3,$4)',[U,BI,place(),point()])),'42501');
  for(const r of ['anon','service_role'])await reject(()=>role(r,U,()=>q('SELECT public.get_my_profile_editor_v3($1,$2)',[U,BI])),'42501');
  await reject(()=>publicRead(BI,'service_role',null),'42501');
 });
 await scenario('private_identity_cannot_prepare_or_select_exact_point',async()=>{
  await q('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[I,U]);
  const s=await read(U,I);
  await reject(()=>prepare(s.profile.revision,place(),point(),U,I),'42501','PROFILE_EDITOR_FORBIDDEN');
  await reject(()=>save(s,patch(s),{action:'keep'},{action:'select',selection_id:zero},U,I),'42501','PROFILE_EDITOR_FORBIDDEN');
 });
 await scenario('actor_change_wrong_user_and_nonowner_business_member_are_denied',async()=>{
  await reject(()=>role('authenticated',U2,()=>q('SELECT public.get_my_profile_editor_v3($1,$2)',[U,BI])),'42501','PROFILE_EDITOR_AUTH_CHANGED');
  await q('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[I,U]);
  await reject(()=>read(),'42501','PROFILE_EDITOR_ACTOR_CHANGED');
  await q('UPDATE public.profiles SET active_identity_id=$1 WHERE id=$2',[BI,U2]);
  await reject(()=>prepare(null,place(),point(),U2,BI),'42501','PROFILE_EDITOR_FORBIDDEN');
 });
 await scenario('account_identity_business_and_membership_unavailability_block_new_writes',async()=>{
  const s=await read();let n=0;
  for(const [statement,args] of [
   ["UPDATE account_lifecycle_private.account_states SET state='closed' WHERE account_user_id=$1",[U]],
   ['DELETE FROM account_lifecycle_private.account_states WHERE account_user_id=$1',[U]],
   ['UPDATE auth.users SET deleted_at=clock_timestamp() WHERE id=$1',[U]],
   ["UPDATE auth.users SET banned_until=clock_timestamp()+interval '1 day' WHERE id=$1",[U]],
   ["UPDATE auth.users SET created_at='infinity' WHERE id=$1",[U]],
   ["UPDATE public.identities SET status='paused' WHERE id=$1",[BI]],
   ["UPDATE public.business_accounts SET status='paused' WHERE id=$1",[B]],
   ["UPDATE public.business_members SET status='paused' WHERE business_account_id=$1 AND user_id=$2",[B,U]]]){
   const sp='unavailable_'+(++n);await q('SAVEPOINT '+sp);await q(statement,args);
   await reject(()=>prepare(s.profile.revision),'42501','PROFILE_EDITOR_FORBIDDEN');
   await reject(()=>save(s),'42501','PROFILE_EDITOR_FORBIDDEN');await q('ROLLBACK TO SAVEPOINT '+sp);
  }
 });
 await scenario('exact_point_shape_country_provenance_limits_and_normalization_are_validated',async()=>{
  const s=await read();const invalid=[{...point(),extra:true},{...point(),country_code:'FI'},point({latitude:91}),point({longitude:-181}),
   point({latitude:'0'}),point({source:'legacy'}),point({source_kind:'street'}),point({address_text:' X '}),
   point({address_text:'x'.repeat(241)}),point({formatted_address:'x'.repeat(401)}),point({source_id:'x'.repeat(2049)}),
   point({address_text:'X\nY'}),point({formatted_address:'X\u2028Y'})];
  for(const value of invalid)await reject(()=>prepare(s.profile.revision,place(),value),'22023','PROFILE_EDITOR_INVALID_INPUT');
  assert.ok((await prepare(s.profile.revision,place(),point({source_kind:'amenity',latitude:-90,longitude:180}))).selection_id);
 });
 await scenario('typed_nfd_address_is_preserved_and_bound_without_unicode_rewriting',async()=>{
  const s=await read(),typed='A\u0308ri street 12',p=point({address_text:typed}),cap=await prepare(s.profile.revision,place(),p);
  const after=await save(s,{...patch(s),address_text:typed},{action:'keep'},{action:'select',selection_id:cap.selection_id});
  assert.equal(after.profile.address_text,typed);assert.equal(after.address_point.address_text,typed);
  assert.equal((await publicRead()).address_point.address_text,typed);
 });
 await scenario('stale_prepare_stale_save_and_capability_revision_mismatch_conflict',async()=>{
  const before=await read(),cap=await prepare(before.profile.revision),after=await save(before,{...patch(before),display_name:'Changed name'});
  await reject(()=>prepare(before.profile.revision),'40001','PROFILE_EDITOR_CONFLICT');
  await reject(()=>save(before),'40001','PROFILE_EDITOR_CONFLICT');
  await reject(()=>save(after,patch(after),{action:'keep'},{action:'select',selection_id:cap.selection_id}),'40001','PROFILE_EDITOR_CONFLICT');
 });
 await scenario('wrong_actor_expired_missing_and_consumed_capabilities_are_rejected',async()=>{
  const s=await read(),other=await read(U2,BI2),cap=await prepare(other.profile.revision,place(),point(),U2,BI2);
  await reject(()=>save(s,patch(s),{action:'keep'},{action:'select',selection_id:cap.selection_id}),'42501','PROFILE_EDITOR_FORBIDDEN');
  for(const id of [zero])await reject(()=>save(s,patch(s),{action:'keep'},{action:'select',selection_id:id}),'22023','LOCATION_SELECTION_EXPIRED');
  const expired=await prepare(s.profile.revision);await q("UPDATE profile_address_private.selections SET created_at=clock_timestamp()-interval '20 minutes',expires_at=clock_timestamp()-interval '10 minutes' WHERE selection_id=$1",[expired.selection_id]);
  await reject(()=>save(s,patch(s),{action:'keep'},{action:'select',selection_id:expired.selection_id}),'22023','LOCATION_SELECTION_EXPIRED');
  const own=await prepare(s.profile.revision),after=await save(s,patch(s),{action:'keep'},{action:'select',selection_id:own.selection_id});
  await reject(()=>save(after,patch(after),{action:'keep'},{action:'select',selection_id:own.selection_id}),'22023','LOCATION_SELECTION_EXPIRED');
 });
 await scenario('malformed_address_commands_do_not_write',async()=>{
  const s=await read();for(const command of [null,[],{}, {action:'keep',point:point()},{action:'clear',extra:true},
   {action:'select',selection_id:'invalid'},{action:'select',selection_id:zero,point:point()},{action:'other'}])
   await reject(()=>save(s,patch(s),{action:'keep'},command),'22023','PROFILE_EDITOR_INVALID_INPUT');
  assert.deepEqual(await read(),s);
 });
 await scenario('post_delegation_binding_failure_rolls_back_text_location_revision_and_both_capabilities',async()=>{
  const s=await seed(),loc=place({source_id:'synthetic:replacement',latitude:58}),a=await prepare(s.profile.revision),c=await coarse(loc);
  await reject(()=>save(s,{...patch(s),display_name:'Must roll back'},{action:'select',selection_id:c.selection_id},
   {action:'select',selection_id:a.selection_id}),'22023','PROFILE_EDITOR_INVALID_INPUT');
  assert.deepEqual(await read(),s);
  assert.equal((await q('SELECT count(*) n FROM profile_address_private.selections WHERE selection_id=$1',[a.selection_id])).rows[0].n,'1');
  assert.equal((await q('SELECT count(*) n FROM profile_location_private.selections WHERE selection_id=$1',[c.selection_id])).rows[0].n,'1');
 });
 await scenario('address_mismatch_or_nonexact_visibility_cannot_select_and_rolls_back',async()=>{
  const s=await read(),a=await prepare(s.profile.revision);
  for(const changed of [{address_text:'Different street'},{location_visibility:'city'},{location_visibility:'hidden'}])
   await reject(()=>save(s,{...patch(s),...changed},{action:'keep'},{action:'select',selection_id:a.selection_id}),'22023','PROFILE_EDITOR_INVALID_INPUT');
  assert.deepEqual(await read(),s);
 });
 await scenario('keep_refuses_address_and_same_label_coarse_changes_with_existing_point',async()=>{
  const s=await seed();await reject(()=>save(s,{...patch(s),address_text:'Other street'}),'22023','PROFILE_EDITOR_INVALID_INPUT');
  const c=await coarse(place({source_id:'synthetic:other',longitude:25}));
  await reject(()=>save(s,patch(s),{action:'select',selection_id:c.selection_id}),'22023','PROFILE_EDITOR_INVALID_INPUT');
  assert.deepEqual(await read(),s);
 });
 await scenario('new_point_and_coarse_selection_can_replace_both_in_one_save',async()=>{
  const s=await seed(),loc=place({source_id:'synthetic:other',latitude:57}),p=point({address_text:'New exact street 1',latitude:57.001});
  const a=await prepare(s.profile.revision,loc,p),c=await coarse(loc);
  const after=await save(s,{...patch(s),address_text:p.address_text},{action:'select',selection_id:c.selection_id},{action:'select',selection_id:a.selection_id});
  assert.deepEqual(after.address_point,p);assert.deepEqual(after.location,loc);
 });
 await scenario('clear_allows_text_edit_and_preserves_the_coarse_map',async()=>{
  const s=await seed(),after=await save(s,{...patch(s),address_text:'New unconfirmed address'},{action:'keep'},{action:'clear'});
  assert.equal(after.address_point,null);assert.deepEqual(after.location,place());assert.equal((await publicRead()).address_point,null);
 });
 await scenario('hidden_and_city_keep_owner_point_but_suppress_public_exact_point',async()=>{
  let s=await seed();for(const visibility of ['hidden','city']){
   s=await save(s,{...patch(s),location_visibility:visibility});assert.deepEqual(s.address_point,point());
   const visible=await publicRead();assert.equal(visible.address_point,null);assert.equal(visible.location===null,visibility==='hidden');
  }
  s=await save(s,{...patch(s),location_visibility:'exact'});assert.deepEqual((await publicRead()).address_point,publicPoint(point()));
 });
 await scenario('legacy_v1_name_save_preserves_point_but_address_edit_invalidates_it',async()=>{
  let s=await seed();await role('authenticated',U,()=>q('SELECT public.save_my_profile_editor_v1($1,$2,$3,$4)',[U,BI,s.profile.revision,{...patch(s),display_name:'Legacy name'}]));
  s=await read();assert.deepEqual(s.address_point,point());
  await role('authenticated',U,()=>q('SELECT public.save_my_profile_editor_v1($1,$2,$3,$4)',[U,BI,s.profile.revision,{...patch(s),address_text:'Renamed by old client'}]));
  assert.equal((await read()).address_point,null);assert.equal((await publicRead()).address_point,null);
 });
 await scenario('legacy_v2_same_text_different_full_location_invalidates_old_address_point',async()=>{
  const s=await seed(),loc=place({source_id:'synthetic:same-label-different-place'}),c=await coarse(loc);
  await role('authenticated',U,()=>q('SELECT public.save_my_profile_editor_v2($1,$2,$3,$4,$5)',[U,BI,s.profile.revision,patch(s),{action:'select',selection_id:c.selection_id}]));
  const after=await read();assert.equal(after.address_point,null);assert.deepEqual(after.location,loc);
 });
 await scenario('country_city_changes_and_profile_or_location_deletion_cascade_point_cleanup',async()=>{
  await seed();let n=0;for(const [statement,args] of [
   ["UPDATE public.identity_profiles SET country='Finland' WHERE identity_id=$1",[BI]],
   ["UPDATE public.identity_profiles SET city='Different city' WHERE identity_id=$1",[BI]],
   ['DELETE FROM public.identity_profiles WHERE identity_id=$1',[BI]],
   ['DELETE FROM profile_location_private.profile_locations WHERE identity_id=$1',[BI]]]){
   const sp='deletion_'+(++n);await q('SAVEPOINT '+sp);await q(statement,args);
   assert.equal((await q('SELECT count(*) n FROM profile_address_private.points WHERE identity_id=$1',[BI])).rows[0].n,'0');await q('ROLLBACK TO SAVEPOINT '+sp);
  }
 });
 await scenario('first_explicit_profile_save_accepts_null_revision_and_prepared_point',async()=>{
  await q('DELETE FROM public.identity_profiles WHERE identity_id=$1',[BI]);const s=await read();assert.equal(s.profile.revision,null);
  const a=await prepare(null),c=await coarse(place()),p={...patch(s),country:'Estonia',city:'Valga',address_text:point().address_text,location_visibility:'exact'};
  const after=await save(s,p,{action:'select',selection_id:c.selection_id},{action:'select',selection_id:a.selection_id});
  assert.ok(after.profile.revision);assert.deepEqual(after.address_point,point());
 });
 await scenario('bounded_prepared_capabilities_expired_cleanup_and_no_content_write',async()=>{
  const s=await read();for(let i=0;i<20;i++)await prepare(s.profile.revision);
  await reject(()=>prepare(s.profile.revision),'54000','LOCATION_RATE_LIMITED');assert.deepEqual(await read(),s);
  await q("UPDATE profile_address_private.selections SET created_at=clock_timestamp()-interval '20 minutes',expires_at=clock_timestamp()-interval '10 minutes'");
  await prepare(s.profile.revision);assert.equal((await q('SELECT count(*) n FROM profile_address_private.selections')).rows[0].n,'1');
 });
 await scenario('public_reader_preserves_account_identity_business_and_block_eligibility',async()=>{
  await seed();let n=0;for(const [statement,args] of [
   ["UPDATE account_lifecycle_private.account_states SET state='closed' WHERE account_user_id=$1",[U]],
   ['UPDATE auth.users SET deleted_at=clock_timestamp() WHERE id=$1',[U]],
   ["UPDATE auth.users SET banned_until=clock_timestamp()+interval '1 day' WHERE id=$1",[U]],
   ["UPDATE public.identities SET status='paused' WHERE id=$1",[BI]],
   ["UPDATE public.business_accounts SET status='paused' WHERE id=$1",[B]],
   ['INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES($1,$2)',[U,U2]],
   ['INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES($1,$2)',[U2,U]]]){
   const sp='public_gate_'+(++n);await q('SAVEPOINT '+sp);await q(statement,args);
   assert.equal(await publicRead(BI,'authenticated',U2),null);await q('ROLLBACK TO SAVEPOINT '+sp);
  }
  assert.equal(await publicRead(zero),null);assert.equal(await publicRead(null),null);
 });
 await scenario('public_unavailable_canonical_slug_never_falls_back_to_legacy_alias',async()=>{
  await seed();await q('UPDATE public.profiles SET store_slug=$1 WHERE id=$2',['business-fixture',U2]);
  await q('INSERT INTO public.user_blocks(blocker_id,blocked_id) VALUES($1,$2)',[U,U2]);
  assert.equal(await publicRead(BI,'authenticated',U2),null);
 });
 await scenario('private_legacy_exact_and_unknown_visibility_never_publish_exact_point',async()=>{
  await seed();await q("UPDATE public.identity_profiles SET location_visibility='unknown' WHERE identity_id=$1",[BI]);
  assert.equal((await publicRead()).address_point,null);assert.equal((await publicRead()).location,null);
  await q("UPDATE public.identity_profiles SET location_visibility='exact' WHERE identity_id=$1",[I]);
  await q('INSERT INTO profile_address_private.points(identity_id,bound_location,point) VALUES($1,$2,$3)',[I,place(),point({address_text:'DO NOT PUBLISH PRIVATE ADDRESS'})]);
  const value=await publicRead(I);assert.equal(value.address_point,null);assert.equal(value.location.precision,'locality');
 });
 await q('BEGIN READ ONLY');try{await role('anon',null,()=>q('SELECT public.get_public_profile_location_v2($1)',[BI]));await q('ROLLBACK');record('public_projection_runs_in_readonly_transaction');}
 catch(e){await q('ROLLBACK');throw e;}
}

import assert from 'node:assert/strict';
export async function guardedInstall({db,read,jsonQuery,checks}) {
 const nonce='a'.repeat(32), pins=JSON.parse(read('expected-contract.json'));
 const sql=name=>read(name).replaceAll('__RUN_NONCE__',nonce);
 const receipt=async(stage)=>{
  const r=await jsonQuery(db,sql(stage+'.sql'));
  assert.deepEqual(Object.keys(r).sort(),pins.receipt_keys.toSorted());
  assert.equal(r.run_nonce,nonce);assert.equal(r.stage,stage);
  assert.equal(r.baseline_sha256,pins.baseline_sha256);assert.equal(r.read_only,stage!=='apply');
  assert.equal(r.recognized,['before','after'].includes(r.state));
  assert.equal(r.following_verified,r.state==='after');assert.equal(r.legacy_closed,r.state==='after');
  if(r.state==='after')assert.equal(r.installed_sha256,pins.installed_sha256);
  return r;
 };
 assert.equal((await receipt('preflight')).state,'before');
 assert.equal((await receipt('verify')).state,'before');
 checks.push('preflight and independent verify recognize exact accepted before state');
 const badApply=async(text=sql('apply.sql'))=>{await assert.rejects(db.query(text),e=>e.code==='55000'&&e.message==='PROFILE_FOLLOW_RELEASE_STATE_MISMATCH');await db.query('ROLLBACK');};
 for(const [name,change,undo] of [
  ['legacy function ACL drift','REVOKE EXECUTE ON FUNCTION public.toggle_store_follow_identity(uuid) FROM service_role','GRANT EXECUTE ON FUNCTION public.toggle_store_follow_identity(uuid) TO service_role'],
  ['legacy function definition drift','ALTER FUNCTION public.toggle_store_follow_identity(uuid) SECURITY INVOKER','ALTER FUNCTION public.toggle_store_follow_identity(uuid) SECURITY DEFINER'],
  ['protected owner helper drift','ALTER FUNCTION profile_location_private.lock_owner(uuid,uuid) SECURITY INVOKER','ALTER FUNCTION profile_location_private.lock_owner(uuid,uuid) SECURITY DEFINER'],
  ['legacy table shape drift','ALTER TABLE public.store_follows ADD COLUMN fixture_drift text','ALTER TABLE public.store_follows DROP COLUMN fixture_drift'],
  ['legacy independent column ACL drift','GRANT SELECT(id) ON public.store_follows TO authenticated','REVOKE SELECT(id) ON public.store_follows FROM authenticated'],
  ['new unknown legacy overload',"CREATE FUNCTION public.toggle_store_follow_identity(text) RETURNS boolean LANGUAGE sql AS 'SELECT false'",'DROP FUNCTION public.toggle_store_follow_identity(text)'],
  ['partial private namespace','CREATE SCHEMA profile_following_private','DROP SCHEMA profile_following_private'],
  ['inherited API privilege path','CREATE ROLE fixture_reader;GRANT SELECT ON public.store_follows TO fixture_reader;GRANT fixture_reader TO authenticated','REVOKE fixture_reader FROM authenticated;REVOKE SELECT ON public.store_follows FROM fixture_reader;DROP ROLE fixture_reader'],
 ]){
  await db.query(change);assert.equal((await receipt('preflight')).state,'unknown');await badApply();
  await db.query(undo);assert.equal((await receipt('preflight')).state,'before');checks.push(name+' aborts before any release write');
 }
 const modified=sql('apply.sql').replace(read('changes.sql'),read('changes.sql')+'\nGRANT SELECT ON profile_following_private.pairs TO authenticated;\n');
 assert.notEqual(modified,sql('apply.sql'));await badApply(modified);
 assert.equal((await receipt('preflight')).state,'before');
 assert.equal((await db.query("SELECT to_regnamespace('profile_following_private') value")).rows[0].value,null);
 checks.push('after-guard ACL mismatch rolls back new schema and all legacy revokes together');
 assert.equal((await receipt('apply')).state,'after');
 assert.equal((await receipt('verify')).state,'after');
 assert.equal((await receipt('preflight')).state,'after');
 checks.push('guarded apply commits once and requires independently verified after state');
 await badApply();assert.equal((await receipt('verify')).state,'after');
 checks.push('reapplying committed release is rejected without changing installed state');
 await db.query('GRANT SELECT ON profile_following_private.pairs TO authenticated');
 assert.equal((await receipt('verify')).state,'unknown');
 await db.query('REVOKE SELECT ON profile_following_private.pairs FROM authenticated');
 assert.equal((await receipt('verify')).state,'after');
 checks.push('independent readback rejects new storage ACL drift');
 for(const role of ['anon','authenticated','service_role']){
  const old=['public.get_identity_store_follow_status_v2(uuid,uuid)','public.get_store_follow_state_identity(uuid,uuid)','public.get_store_follow_state_identity(uuid)','public.toggle_store_follow_identity(uuid)'];
  for(const name of old)assert.equal((await db.query('SELECT has_function_privilege($1,$2,\'EXECUTE\') allowed',[role,name])).rows[0].allowed,false);
 }
 checks.push('all four exact legacy RPC signatures deny all three API roles');
}

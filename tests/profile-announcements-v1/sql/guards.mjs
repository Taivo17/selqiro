import assert from 'node:assert/strict';
export async function guardedInstall({db,read,jsonQuery,checks}) {
 const nonce='a'.repeat(32),pins=JSON.parse(read('expected-contract.json')),sql=name=>read(name).replaceAll('__RUN_NONCE__',nonce);
 const receipt=async(stage)=>{
  const r=await jsonQuery(db,sql(stage+'.sql'));assert.deepEqual(Object.keys(r).sort(),pins.receipt_keys.toSorted());
  assert.equal(r.run_nonce,nonce);assert.equal(r.stage,stage);assert.equal(r.baseline_sha256,pins.baseline_sha256);assert.equal(r.read_only,stage!=='apply');
  assert.equal(r.recognized,['before','after'].includes(r.state));assert.equal(r.announcements_verified,r.state==='after');assert.equal(r.media_policy_verified,r.state==='after');
  if(r.state==='after')assert.equal(r.installed_sha256,pins.installed_sha256);return r;
 };
 const captured={preflight:await receipt('preflight')};assert.equal(captured.preflight.state,'before');assert.equal((await receipt('verify')).state,'before');
 checks.push('read-only preflight and independent verify recognize exact accepted following/private bucket state');
 const badApply=async(text=sql('apply.sql'))=>{await assert.rejects(db.query(text),e=>e.code==='55000'&&e.message==='PROFILE_ANNOUNCEMENTS_RELEASE_STATE_MISMATCH');await db.query('ROLLBACK');};
 for(const [name,change,undo] of [
  ['protected owner helper drift','ALTER FUNCTION profile_location_private.lock_owner(uuid,uuid) SECURITY INVOKER','ALTER FUNCTION profile_location_private.lock_owner(uuid,uuid) SECURITY DEFINER'],
  ['following ACL drift','GRANT SELECT ON profile_following_private.pairs TO authenticated','REVOKE SELECT ON profile_following_private.pairs FROM authenticated'],
  ['private bucket made public',"UPDATE storage.buckets SET public=true WHERE id='listing-publication-private'","UPDATE storage.buckets SET public=false WHERE id='listing-publication-private'"],
  ['bucket MIME drift',"UPDATE storage.buckets SET allowed_mime_types=ARRAY['image/jpeg'] WHERE id='listing-publication-private'","UPDATE storage.buckets SET allowed_mime_types=ARRAY['application/octet-stream','image/webp'] WHERE id='listing-publication-private'"],
  ['existing SOURCE fence drift','ALTER POLICY listing_hosted_multipart_operation_fence ON storage.objects USING(true) WITH CHECK(true)',"ALTER POLICY listing_hosted_multipart_operation_fence ON storage.objects USING(bucket_id<>'listing-publication-private' OR public.listing_source_part_allowed_hosted_v1(bucket_id,name)) WITH CHECK(bucket_id<>'listing-publication-private' OR public.listing_source_part_allowed_hosted_v1(bucket_id,name))"],
  ['partial new schema','CREATE SCHEMA profile_announcements_private','DROP SCHEMA profile_announcements_private'],
  ['unknown same-prefix RPC',"CREATE FUNCTION public.old_profile_announcement_leak() RETURNS boolean LANGUAGE sql AS 'SELECT false'",'DROP FUNCTION public.old_profile_announcement_leak()'],
  ['occupied immutable Storage namespace',"INSERT INTO storage.objects(bucket_id,name) VALUES('listing-publication-private','announcements-v1/orphan.webp')","DELETE FROM storage.objects WHERE name='announcements-v1/orphan.webp'"],
 ]){await db.query(change);assert.equal((await receipt('preflight')).state,'unknown');await badApply();await db.query(undo);assert.equal((await receipt('preflight')).state,'before');checks.push(name+' aborts before any release write');}
 const changed=sql('apply.sql').replace(read('changes.sql'),()=>read('changes.sql')+'\nGRANT SELECT ON profile_announcements_private.assets TO authenticated;\n');
 assert.notEqual(changed,sql('apply.sql'));await badApply(changed);assert.equal((await receipt('preflight')).state,'before');
 assert.equal((await db.query("SELECT to_regnamespace('profile_announcements_private') value")).rows[0].value,null);
 assert.equal((await db.query("SELECT count(*)::int count FROM pg_policy WHERE polname='profile_announcements_server_only_v1'")).rows[0].count,0);
 checks.push('after-guard drift rolls back private schema and Storage fence together');
 captured.apply=await receipt('apply');captured.verify=await receipt('verify');assert.equal(captured.apply.state,'after');assert.equal(captured.verify.state,'after');assert.equal((await receipt('preflight')).state,'after');
 checks.push('one guarded apply commits and independently verified readback recognizes full installed contract');
 await badApply();assert.equal((await receipt('verify')).state,'after');checks.push('already committed install cannot be blindly replayed');
 await db.query('ALTER POLICY profile_announcements_server_only_v1 ON storage.objects USING(true) WITH CHECK(true)');assert.equal((await receipt('verify')).state,'unknown');
 await db.query("ALTER POLICY profile_announcements_server_only_v1 ON storage.objects USING(bucket_id<>'listing-publication-private' OR name NOT LIKE 'announcements-v1/%') WITH CHECK(bucket_id<>'listing-publication-private' OR name NOT LIKE 'announcements-v1/%')");
 assert.equal((await receipt('verify')).state,'after');checks.push('independent readback detects weakened new namespace fence');
 return captured;
}

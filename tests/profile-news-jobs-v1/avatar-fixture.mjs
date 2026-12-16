import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {declaration} from '../profile-news-v1/fixture.mjs';

// Retained, accepted profile-media readers. The later media-load repair is
// authoritative for slot_asset; loading the original body would hide drift.
export const avatarDependencies=Object.freeze([
 {signature:'profile_media_private.public_url(text)',name:'profile_media_private.public_url',
  file:'supabase/repairs/20261120_profile_media/apply.sql',
  definition_sha256:'3684d4186c316a1a357ed0da0260d80413e04cd698898f66782c6a9e5f8256a7'},
 {signature:'profile_media_private.slot_asset(uuid,text)',name:'profile_media_private.slot_asset',
  file:'supabase/repairs/20261120_profile_media_load/apply.sql',
  definition_sha256:'1854ad13b647f7ee040bff34bbdcda5f8ed5d7780a570c12229a541d1a17b29a'},
 {signature:'profile_media_private.slot_url(uuid,text)',name:'profile_media_private.slot_url',
  file:'supabase/repairs/20261120_profile_media/apply.sql',
  definition_sha256:'23e6949c3bc210117f921eedff34bb59f445e9ebe5d0e11b69734cb20acebfc3'},
].map(Object.freeze));

export async function installAvatarFixture(db){
 // Typed read witnesses only. Media writers, upload/finalization, cleanup and
 // Storage authorization remain retained subsystems, never emulated here.
 await db.query(`ALTER TABLE public.identities ADD COLUMN IF NOT EXISTS avatar_url text;
 ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url text,ADD COLUMN IF NOT EXISTS banner_url text;
 ALTER TABLE public.identity_profiles ADD COLUMN IF NOT EXISTS banner_url text;
 CREATE SCHEMA profile_media_private;
 CREATE TABLE profile_media_private.assets(
  asset_id uuid PRIMARY KEY,identity_id uuid NOT NULL,slot text NOT NULL CHECK(slot IN('avatar','cover')),
  object_name text GENERATED ALWAYS AS ('managed-profile-v1/'||identity_id::text||'/'||asset_id::text||'.webp') STORED,
  status text NOT NULL,width integer,height integer);
 CREATE TABLE profile_media_private.identity_state(
  identity_id uuid PRIMARY KEY,revision uuid,avatar_managed boolean NOT NULL DEFAULT false,avatar_asset_id uuid,
  cover_managed boolean NOT NULL DEFAULT false,cover_asset_id uuid,
  CHECK(avatar_managed OR avatar_asset_id IS NULL),CHECK(cover_managed OR cover_asset_id IS NULL),
  CHECK(revision IS NOT NULL OR (NOT avatar_managed AND NOT cover_managed)));
 ALTER TABLE profile_media_private.assets ENABLE ROW LEVEL SECURITY;
 ALTER TABLE profile_media_private.identity_state ENABLE ROW LEVEL SECURITY;
 REVOKE ALL ON SCHEMA profile_media_private FROM PUBLIC,anon,authenticated,service_role;
 REVOKE ALL ON ALL TABLES IN SCHEMA profile_media_private FROM PUBLIC,anon,authenticated,service_role;`);
 for(const dependency of avatarDependencies){
  await db.query(declaration(dependency.file,dependency.name));
  const actual=(await db.query("SELECT encode(sha256(convert_to(pg_get_functiondef(to_regprocedure($1)),'UTF8')),'hex') hash",[dependency.signature])).rows[0].hash;
  assert.equal(actual,dependency.definition_sha256,dependency.signature+' must use the accepted canonical definition');
 }
 await db.query('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA profile_media_private FROM PUBLIC,anon,authenticated,service_role;');
}

// Construct a committed read state; these helpers are deliberately not claims
// to execute or validate the retained profile-media publication writer.
export async function setManagedAvatar(db,identity,assetId,{status='active',slot='avatar',assetIdentity=identity}={}){
 if(assetId)await db.query(`INSERT INTO profile_media_private.assets(asset_id,identity_id,slot,status,width,height)
  VALUES($1,$2,$3,$4,400,300) ON CONFLICT(asset_id) DO UPDATE
  SET identity_id=excluded.identity_id,slot=excluded.slot,status=excluded.status`,[assetId,assetIdentity,slot,status]);
 await db.query(`INSERT INTO profile_media_private.identity_state(identity_id,revision,avatar_managed,avatar_asset_id)
  VALUES($1,$2,true,$3) ON CONFLICT(identity_id) DO UPDATE
  SET revision=excluded.revision,avatar_managed=true,avatar_asset_id=excluded.avatar_asset_id`,[identity,crypto.randomUUID(),assetId]);
 return assetId?(await db.query('SELECT profile_media_private.public_url(object_name) url FROM profile_media_private.assets WHERE asset_id=$1',[assetId])).rows[0].url:null;
}

/** Execute through authenticated News group and collection readers on one
 * frozen view. Caller retains the existing author/account/block privacy suite.
 * page(snapshot) and detail(snapshot,identity,kind) must use that caller's actor.
 */
export async function avatarRegression(db,{identity,view,page,detail,kind='jobs'}){
 const checks=[],assetA=crypto.randomUUID(),assetB=crypto.randomUUID();
 const original=(await db.query(`SELECT ip.avatar_url profile_avatar FROM public.identities i
  JOIN public.identity_profiles ip ON ip.identity_id=i.id WHERE i.id=$1`,[identity])).rows[0];
 assert(original,'avatar regression publisher exists');
 const state=(await db.query('SELECT * FROM profile_media_private.identity_state WHERE identity_id=$1',[identity])).rows[0];
 const legacy=(await db.query("SELECT profile_media_private.public_url('legacy/news-avatar-fixture.webp') url")).rows[0].url;
 const before=await page(view.snapshot),collectionBefore=await detail(view.snapshot,identity,kind);
 const authorBefore=before.groups.find(group=>group.publisher.identityId===identity);assert(authorBefore);
 // Job and marketplace cards have their own live publisher image fields.
 // Their metadata may change when the synthetic profile pointer changes;
 // publication identity, content and ordering must still remain identical.
 const withoutAvatar=pageValue=>JSON.parse(JSON.stringify(pageValue,(key,value)=>['avatarUrl','logo_url','seller_avatar_url'].includes(key)?null:value));
 const expectedPage=withoutAvatar(before),expectedCollection=withoutAvatar(collectionBefore);
 const assertAvatar=async expected=>{
  const current=await page(view.snapshot),collection=await detail(view.snapshot,identity,kind);
  assert.equal(current.snapshot,view.snapshot);assert.equal(collection.snapshot,view.snapshot);
  assert.equal(current.groups.find(group=>group.publisher.identityId===identity)?.publisher.avatarUrl,expected);
  assert.equal(collection.publisher.avatarUrl,expected);
  // The same snapshot freezes publication membership/order, not current logos.
  assert.deepEqual(withoutAvatar(current),expectedPage);
  assert.deepEqual(withoutAvatar(collection),expectedCollection);
 };
 const unmanaged=()=>db.query(`UPDATE profile_media_private.identity_state SET avatar_managed=false,avatar_asset_id=NULL WHERE identity_id=$1`,[identity]);
 try{
  await db.query('UPDATE public.identity_profiles SET avatar_url=$1 WHERE identity_id=$2',[legacy,identity]);
  if(state)await unmanaged();
  await assertAvatar(legacy);
  checks.push('unmanaged valid legacy avatar remains visible in News group and publisher collection');

  const managedA=await setManagedAvatar(db,identity,assetA);
  await db.query("UPDATE public.identity_profiles SET avatar_url='data:image/png;base64,OLD' WHERE identity_id=$1",[identity]);
  await assertAvatar(managedA);
  await db.query('UPDATE public.identity_profiles SET avatar_url=$1 WHERE identity_id=$2',[legacy,identity]);
  const managedB=await setManagedAvatar(db,identity,assetB);assert.notEqual(managedB,managedA);
  await assertAvatar(managedB);
  checks.push('managed current avatar overrides inline or stale legacy pointers; replacement URL changes on the same News snapshot without moving publications');

  await setManagedAvatar(db,identity,null);await assertAvatar(null);
  await setManagedAvatar(db,identity,assetB,{status:'retired'});await assertAvatar(null);
  await setManagedAvatar(db,identity,assetB,{slot:'cover'});await assertAvatar(null);
  checks.push('explicit avatar removal, retired asset and wrong-slot asset return NULL without reviving the legacy photo');

  await unmanaged();
  for(const unsafe of ['data:image/png;base64,OLD',legacy+'x'.repeat(2049),
   'https://user:password@example.invalid/avatar.webp',legacy+'\\bad']){
   await db.query('UPDATE public.identity_profiles SET avatar_url=$1 WHERE identity_id=$2',[unsafe,identity]);await assertAvatar(null);
  }
  checks.push('unsafe and oversized legacy avatars become NULL while public News content and ordering remain intact');
 }finally{
  await db.query('UPDATE public.identity_profiles SET avatar_url=$1 WHERE identity_id=$2',[original.profile_avatar,identity]);
  if(state)await db.query(`UPDATE profile_media_private.identity_state SET revision=$2,avatar_managed=$3,avatar_asset_id=$4 WHERE identity_id=$1`,
   [identity,state.revision,state.avatar_managed,state.avatar_asset_id]);
  else await db.query('DELETE FROM profile_media_private.identity_state WHERE identity_id=$1',[identity]);
  await db.query('DELETE FROM profile_media_private.assets WHERE asset_id=ANY($1::uuid[])',[[assetA,assetB]]);
 }
 return checks;
}

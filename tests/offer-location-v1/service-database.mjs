// Reuses the accepted service fixture and its actual v1 prepare/publish/finality
// SQL. A supplied local native PostgreSQL adapter is required; no hosted access.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
if(!process.env.SELQIRO_PGLITE_MODULE?.startsWith('file:'))throw Error('local_native_postgres_adapter_required');
const base=await import('../../supabase/repairs/20261108_service_publication/tests/fixture.mjs');
const {db,root,actors,call,asRole,prepare,publish,ownerRead,content}=base;
const U=actors.owner,I=actors.ownerIdentity,tests=[],inputs={};
const source=name=>{const bytes=fs.readFileSync(path.join(root,name));inputs[name]=createHash('sha256').update(bytes).digest('hex');return bytes.toString('utf8')};
const report={format:'selqiro-offer-location-service-native-v1',production_accessed:false,tests,inputs};
const test=async(name,fn)=>{await fn();tests.push({name,passed:true});console.log('PASS '+name)};
const point=(name='Paide')=>({country_code:'EE',country_name:'Estonia',place_name:name,region_name:name==='Paide'?'Jarvamaa':'Tartumaa',
 latitude:name==='Paide'?58.89:58.38,longitude:name==='Paide'?25.56:26.72,precision:'locality',source:'geoapify',source_id:'fixture:'+name,source_kind:'city'});
const reject=async(fn,code,message)=>assert.rejects(fn,error=>{assert.equal(error.code,code,error.message);if(message)assert.equal(error.message,message);return true});
const ticket=location=>base.service('prepare_profile_location_v1',[U,I,location]);
const oldRead=p=>ownerRead(p);
const read=p=>call(U,'get_my_service_publication_with_location_v1',[U,I,p.service_id]);
const counts=async()=>(await db.query(`SELECT (SELECT count(*)::int FROM public.services) services,
 (SELECT count(*)::int FROM listing_publication_private.attempts) attempts,
 (SELECT count(*)::int FROM offer_location_private.command_locations) bindings,
 (SELECT count(*)::int FROM offer_location_private.service_command_locations) commands,
 (SELECT count(*)::int FROM offer_location_private.service_locations) locations`)).rows[0];
const prepareLocation=async(locationCommand,{key=randomUUID(),serviceId=null,revision=null,patch={}}={})=>{
 const data=content({serviceId,country:'Estonia',city:'Paide',...patch});
 const args=[U,I,key,serviceId,revision,data,[],base.shownPolicies,locationCommand];
 return {...await call(U,'prepare_my_service_publication_with_location_v1',args),args};
};
const reprepare=p=>call(U,'prepare_my_service_publication_with_location_v1',[...p.args.slice(0,-1),{action:'replay'}]);
let failure;
try{
 const version=(await db.query('SHOW server_version')).rows[0].server_version;report.postgres=version;
 assert.match(version,/^17\./,'accepted native PostgreSQL major version');
 await db.exec(`ALTER TABLE auth.users ADD COLUMN created_at timestamptz DEFAULT clock_timestamp(),
  ADD COLUMN deleted_at timestamptz,ADD COLUMN banned_until timestamptz;`);
 await db.exec(source('supabase/releases/account-state-foundation-v1/foundation.sql').replace('-- @FUNCTIONS@',source('supabase/releases/account-state-foundation-v1/functions.sql')));
 await db.exec(source('supabase/repairs/20261111_service_activity/01_state.sql'));
 await db.exec(source('supabase/releases/account-public-profile-fence-v1/account-availability.sql'));
 await db.exec(source('supabase/releases/account-service-read-fence-v1/visible-to-viewer.sql'));
 // Before location installation, create an actual v1 event under the latest
 // accepted activity/account gates and keep its exact snapshot/public bytes.
 const legacyPrepared=await prepare(content({city:'Paide'})),legacy=await publish(legacyPrepared);
 const legacyBefore=await oldRead(legacy),legacyPublic=(await asRole('anon','SELECT public.get_public_service_v1($1) value',[legacy.service_id])).rows[0].value;
 assert.equal(legacyPublic.content_id,legacy.service_id);
 const immutableBefore=(await db.query('SELECT content_snapshot,content_hash FROM service_publication_private.events WHERE id=$1',[legacy.publication_event_id])).rows[0];
 // Exact accepted profile selection/owner/account declarations through the
 // selection preparation RPC; the unrelated profile editor write is not called.
 const profile=source('supabase/releases/profile-location-v1/changes.sql'),end=profile.indexOf('CREATE FUNCTION public.get_my_profile_editor_v2(');
 assert(end>0);await db.exec(profile.slice(0,end));
 const common=source('supabase/releases/offer-location-v1/01_common.sql'),adapter=source('supabase/releases/offer-location-v1/03_service.sql');
 await db.exec('BEGIN');try{await db.exec(common);await db.exec(adapter);await db.exec('COMMIT')}catch(error){await db.exec('ROLLBACK');throw error}
 await test('installation preserves actual historical service snapshot, immutable event and public visibility',async()=>{
  assert.deepEqual(await oldRead(legacy),legacyBefore);
  assert.deepEqual((await asRole('anon','SELECT public.get_public_service_v1($1) value',[legacy.service_id])).rows[0].value,legacyPublic);
  assert.deepEqual((await db.query('SELECT content_snapshot,content_hash FROM service_publication_private.events WHERE id=$1',[legacy.publication_event_id])).rows[0],immutableBefore);
  assert.equal((await read(legacy)).location,null);assert.equal((await counts()).bindings,0);
 });
 await test('application roles cannot inspect or change private location bindings and cannot call helpers',async()=>{
  for(const role of ['anon','authenticated','service_role']){
   const permissions=(await db.query(`SELECT has_table_privilege($1,'offer_location_private.service_command_locations','SELECT,INSERT,UPDATE,DELETE') commands,
    has_table_privilege($1,'offer_location_private.service_locations','SELECT,INSERT,UPDATE,DELETE') locations,
    has_function_privilege($1,'offer_location_private.attach_service_location()','EXECUTE') attach`,[role])).rows[0];
   assert.deepEqual(permissions,{commands:false,locations:false,attach:false});
  }
 });
 let prepared,published;
 await test('new prepare freezes independent location without publishing it early',async()=>{
  const selected=await ticket(point());prepared=await prepareLocation({action:'select',selection_id:selected.selection_id});
  assert.equal(prepared.state,'prepared');assert.equal((await counts()).bindings,1);assert.equal((await counts()).commands,1);
  assert.equal((await counts()).locations,0);assert.equal((await read(prepared)).location,null);
  assert.equal((await db.query('SELECT count(*)::int n FROM profile_location_private.selections WHERE selection_id=$1',[selected.selection_id])).rows[0].n,0);
 });
 await test('accepted publish v1 atomically attaches the confirmed point and retains immutable content receipt semantics',async()=>{
  published=await publish(prepared);const saved=await read(published);assert.deepEqual(saved.location,point());
  assert.equal(saved.snapshot.edit_revision,published.edit_revision);
  assert.equal((await db.query('SELECT service_publication_private.has_current_publication($1) value',[published.service_id])).rows[0].value,true);
  assert.equal(Object.hasOwn(saved.snapshot.content,'selectedLocation'),false);
  assert.equal((await asRole('anon','SELECT public.get_public_service_v1($1) value',[published.service_id])).rows[0].value.content_id,published.service_id);
 });
 await test('prepared binding replay works after ticket consumption and cannot change content or location',async()=>{
  const repeated=await reprepare(prepared);assert.deepEqual(repeated,published);
  const changed=[...prepared.args];changed[5]={...changed[5],title:'Changed after first request'};changed[8]={action:'replay'};
  await reject(()=>call(U,'prepare_my_service_publication_with_location_v1',changed),'22023','publication_request_conflict');
  const other=await ticket(point('Tartu'));changed[5]=prepared.args[5];changed[8]={action:'select',selection_id:other.selection_id};
  await reject(()=>call(U,'prepare_my_service_publication_with_location_v1',changed),'40001','PROFILE_EDITOR_CONFLICT');
  assert.deepEqual((await read(published)).location,point());
 });
 await test('a legacy request cannot acquire a new location binding retrospectively',async()=>{
  await reject(()=>call(U,'prepare_my_service_publication_with_location_v1',[...legacyPrepared.args,{action:'clear'}]),'22023','OFFER_LOCATION_LEGACY_REQUEST');
  assert.equal((await db.query('SELECT count(*)::int n FROM offer_location_private.service_command_locations WHERE attempt_id=$1',[legacy.attempt_id])).rows[0].n,0);
 });
 await test('invalid legacy content rolls back new binding and attempt while retaining a reusable selection',async()=>{
  const selected=await ticket(point()),before=await counts();
  await reject(()=>prepareLocation({action:'select',selection_id:selected.selection_id},{patch:{category:'fixture-invalid'}}),'22023');
  assert.deepEqual(await counts(),before);
  assert.equal((await db.query('SELECT count(*)::int n FROM profile_location_private.selections WHERE selection_id=$1',[selected.selection_id])).rows[0].n,1);
 });
 await test('text mismatches and expired first-write selections are refused before an attempt exists',async()=>{
  const selected=await ticket(point()),before=await counts();
  await reject(()=>prepareLocation({action:'select',selection_id:selected.selection_id},{patch:{city:'Tartu'}}),'22023','OFFER_LOCATION_CONTENT_MISMATCH');
  await db.query(`UPDATE profile_location_private.selections SET created_at=clock_timestamp()-interval '30 minutes',
   expires_at=clock_timestamp()-interval '20 minutes' WHERE selection_id=$1`,[selected.selection_id]);
  await reject(()=>prepareLocation({action:'select',selection_id:selected.selection_id}),'22023','LOCATION_SELECTION_EXPIRED');
  assert.deepEqual(await counts(),before);
 });
 await test('later profile changes and unchanged service text cannot move an already published point',async()=>{
  await db.query("UPDATE public.identity_profiles SET country='Finland',city='Helsinki' WHERE identity_id=$1",[I]);
  assert.deepEqual((await read(published)).location,point());
  const next=await prepareLocation({action:'keep'},{serviceId:published.service_id,revision:published.edit_revision,patch:{title:'Title updated, same place'}});
  published=await publish(next);assert.deepEqual((await read(published)).location,point());
  await publish(prepared);assert.deepEqual((await read(published)).location,point(),'old terminal publish cannot reinstall an earlier pointer');
 });
 await test('a failed old publish transaction preserves prepared location and cannot partially install it',async()=>{
  const selected=await ticket(point('Tartu')),next=await prepareLocation({action:'select',selection_id:selected.selection_id},
   {serviceId:published.service_id,revision:published.edit_revision,patch:{city:'Tartu'}});
  const before=await read(published),beforeCounts=await counts();
  await db.exec(`CREATE FUNCTION offer_location_private.fixture_abort_after_attach() RETURNS trigger LANGUAGE plpgsql AS $$
   BEGIN RAISE EXCEPTION 'fixture_abort_after_location'; END $$;
   CREATE TRIGGER zz_fixture_abort_after_attach AFTER UPDATE OF state ON service_publication_private.commands
   FOR EACH ROW WHEN(NEW.state='published') EXECUTE FUNCTION offer_location_private.fixture_abort_after_attach();`);
  try{
   await reject(()=>publish(next),'P0001','fixture_abort_after_location');
  }finally{await db.exec('DROP TRIGGER zz_fixture_abort_after_attach ON service_publication_private.commands; DROP FUNCTION offer_location_private.fixture_abort_after_attach();')}
  assert.deepEqual(await read(published),before);assert.deepEqual(await counts(),beforeCounts);assert.equal((await base.status(next)).state,'prepared');
  await base.cancel(next);
 });
 await test('pause and reactivation retain the service-owned point',async()=>{
  const paused=await call(U,'set_my_service_activity_v1',[U,I,published.service_id,published.edit_revision,'published','archived']);
  assert.deepEqual((await read(published)).location,point());
  const active=await call(U,'set_my_service_activity_v1',[U,I,published.service_id,paused.edit_revision,'archived','published']);
  published={...published,edit_revision:active.edit_revision};assert.deepEqual((await read(published)).location,point());
 });
 await test('confirmed replacement and explicit clear are installed only by their matching final publication',async()=>{
  const selected=await ticket(point('Tartu')),next=await prepareLocation({action:'select',selection_id:selected.selection_id},
   {serviceId:published.service_id,revision:published.edit_revision,patch:{city:'Tartu'}});
  assert.deepEqual((await read(published)).location,point());published=await publish(next);assert.deepEqual((await read(published)).location,point('Tartu'));
  const clear=await prepareLocation({action:'clear'},{serviceId:published.service_id,revision:published.edit_revision,patch:{country:null,city:null}});
  published=await publish(clear);assert.equal((await read(published)).location,null);assert.equal((await read(published)).snapshot.content.city,null);
 });
 await test('legacy text updates invalidate a point while unrelated edits and status do not fabricate one',async()=>{
  const selected=await ticket(point()),next=await prepareLocation({action:'select',selection_id:selected.selection_id});
  const saved=await publish(next);await db.query("UPDATE public.services SET country='Finland',city='Helsinki' WHERE id=$1",[saved.service_id]);
  assert.equal((await read(saved)).location,null);
  await db.query("UPDATE public.services SET description='Only text' WHERE id=$1",[saved.service_id]);assert.equal((await read(saved)).location,null);
 });
 await test('legacy unconfirmed service location can only be kept verbatim or replaced deliberately',async()=>{
  const before=await oldRead(legacy),kept=await prepareLocation({action:'keep'},{serviceId:legacy.service_id,revision:before.edit_revision});
  const saved=await publish(kept);assert.equal((await read(saved)).location,null);
  await reject(()=>prepareLocation({action:'keep'},{serviceId:saved.service_id,revision:saved.edit_revision,patch:{city:'Tartu'}}),'22023','OFFER_LOCATION_CONTENT_MISMATCH');
 });
 await test('wrong actor, changed active identity and unavailable account fail without new bindings',async()=>{
  const before=await counts(),args=[...prepared.args.slice(0,-1),{action:'replay'}];
  await reject(()=>call(actors.peer,'prepare_my_service_publication_with_location_v1',args),'42501','PROFILE_EDITOR_AUTH_CHANGED');
  await db.query('UPDATE public.profiles SET active_identity_id=$2 WHERE id=$1',[U,actors.otherIdentity]);
  try{await reject(()=>reprepare(prepared),'42501','PROFILE_EDITOR_ACTOR_CHANGED')}finally{await db.query('UPDATE public.profiles SET active_identity_id=$2 WHERE id=$1',[U,I])}
  await db.query("UPDATE auth.users SET banned_until=clock_timestamp()+interval '1 hour' WHERE id=$1",[U]);
  try{await reject(()=>reprepare(prepared),'42501','PROFILE_EDITOR_FORBIDDEN')}finally{await db.query('UPDATE auth.users SET banned_until=NULL WHERE id=$1',[U])}
  assert.deepEqual(await counts(),before);
 });
 await test('exact-address payloads cannot be selected and immutable location command evidence cannot be rewritten',async()=>{
  await reject(()=>ticket({...point(),precision:'address',source_kind:'building'}),'22023','PROFILE_EDITOR_INVALID_INPUT');
  await reject(()=>db.query('UPDATE offer_location_private.service_command_locations SET binding_id=binding_id WHERE attempt_id=$1',[prepared.attempt_id]),'55000','OFFER_LOCATION_COMMAND_IMMUTABLE');
 });
 report.passed=tests.length;console.log(JSON.stringify({passed:tests.length,failed:0,postgres:version}));
}catch(error){failure=error;report.failure={message:error.message,code:error.code,where:error.where};throw error}
finally{
 if(process.env.SELQIRO_SERVICE_LOCATION_REPORT)fs.writeFileSync(process.env.SELQIRO_SERVICE_LOCATION_REPORT,JSON.stringify({...report,failed:failure?1:0},null,2)+'\n',{flag:'wx'});
 await db.close();
}

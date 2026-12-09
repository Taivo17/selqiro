// Real disposable PostgreSQL/WASM with the retained horse publication chain.
// Synthetic actors/provider witnesses only; no hosted database/provider writes.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
// Import the shared service chain first, as the accepted horse optimization fixture does.
await import('../../../supabase/repairs/20261108_service_publication/tests/fixture.mjs');
const horse=await import('../../../supabase/repairs/20261108_horse_confirmation_reuse/tests/fixture.mjs');
const base=await import('../../offer-location-v1/listing-fixture.mjs');
const {db,actors,call,service,place}=base;
const input='supabase/releases/discovery-location-v1/02_horse_location.sql';
const source=fs.readFileSync(path.join(root,input));
await db.exec(source.toString('utf8'));
const cases=[];
async function test(name,fn){await fn();cases.push({name,passed:true});console.log('ok '+cases.length+' - '+name);}
async function refused(fn,code){let error;try{await fn();}catch(e){error=e;}assert(error,'expected refusal');if(code)assert.equal(error.code,code,error.message);}
const sel=location=>service('prepare_profile_location_v1',[actors.owner,actors.ownerIdentity,location]);
const content=(location,type='sale',extra={})=>horse.content(type,{city:type==='wanted'?null:location?.place_name??null,
 region:type==='wanted'?null:location?.region_name??null,wantedCity:type==='wanted'?location?.place_name??null:null,
 wantedRegion:type==='wanted'?location?.region_name??null:null,...extra});
async function prepare(location,options={}){
 const selection=location?await sel(location):null;
 const args=[actors.owner,actors.ownerIdentity,options.request??crypto.randomUUID(),options.offerId??null,
  options.revision??null,options.content??content(location,options.type),[],horse.confirmations,horse.shownPolicies,
  options.command??(selection?{action:'select',selection_id:selection.selection_id}:{action:'clear'})];
 const result=await call(actors.owner,'prepare_my_horse_publication_with_location_v1',args);return {...result,args};
}
const read=p=>call(actors.owner,'get_my_horse_offer_location_v1',[actors.owner,actors.ownerIdentity,p.horse_offer_id]);
const owner=p=>horse.ownerRead(p);
console.log('TAP version 13');
let published,oldRevision,firstArgs;
await test('selected locality binds prepare without becoming public before publish',async()=>{
 const p=await prepare(place());assert.equal(p.state,'prepared');assert.deepEqual(await read(p),{location:null});
 assert.equal((await db.query('SELECT count(*)::int n FROM offer_location_private.horse_attempt_locations WHERE attempt_id=$1',[p.attempt_id])).rows[0].n,1);
 firstArgs=p.args;published=await horse.publish(p);assert.equal(published.state,'published');assert.deepEqual(await read(p),{location:place()});
 oldRevision=(await owner(published)).edit_revision;
});
await test('replay of acknowledged prepare returns the same binding and attempt',async()=>{
 const repeated=await call(actors.owner,'prepare_my_horse_publication_with_location_v1',[...firstArgs.slice(0,-1),{action:'replay'}]);
 assert.equal(repeated.attempt_id,published.attempt_id);assert.equal(repeated.state,'published');
 const row=(await db.query('SELECT c.* FROM horse_publication_private.commands c WHERE attempt_id=$1',[published.attempt_id])).rows[0];
 assert.equal(row.state,'published');
 const bindings=(await db.query('SELECT count(*)::int n FROM offer_location_private.horse_locations WHERE horse_offer_id=$1',[published.horse_offer_id])).rows[0].n;
 assert.equal(bindings,1);
});
await test('wrong actor cannot read or select the owner location',async()=>{
 await refused(()=>call(actors.outsider,'get_my_horse_offer_location_v1',[actors.owner,actors.ownerIdentity,published.horse_offer_id]),'42501');
 await refused(()=>base.asRole('anon','SELECT public.get_my_horse_offer_location_v1($1,$2,$3)',[actors.owner,actors.ownerIdentity,published.horse_offer_id]),'42501');
 await refused(()=>base.asRole('authenticated','SELECT * FROM offer_location_private.horse_locations'),'42501');
});
await test('selected locality must exactly match canonical horse content',async()=>{
 const before=(await db.query('SELECT count(*)::int n FROM offer_location_private.command_locations')).rows[0].n;
 await refused(()=>prepare(place(),{content:content(place('Tartu'))}),'22023');
 assert.equal((await db.query('SELECT count(*)::int n FROM offer_location_private.command_locations')).rows[0].n,before);
});
await test('foreign selected country cannot be attached to Estonia horse market',async()=>{
 await refused(()=>prepare({...place(),country_code:'LV',country_name:'Latvia'}),'22023');
});
await test('expired selection leaves no prepared location binding',async()=>{
 const s=await sel(place());await db.query("UPDATE profile_location_private.selections SET created_at=clock_timestamp()-interval '10 minutes',expires_at=clock_timestamp()-interval '1 second' WHERE selection_id=$1",[s.selection_id]);
 await refused(()=>prepare(null,{content:content(place()),command:{action:'select',selection_id:s.selection_id}}),'22023');
});
await test('wanted area is attached from canonical wanted search area',async()=>{
 const p=await prepare(place('Tartu'),{type:'wanted'});await horse.publish(p);assert.deepEqual(await read(p),{location:place('Tartu')});
});
await test('location editing keeps existing canonical revision conflict protection',async()=>{
 await refused(()=>prepare(place('Tartu'),{offerId:published.horse_offer_id,revision:'999999',
  content:content(place('Tartu'),'sale',{offerId:published.horse_offer_id})}),'40001');
 assert.deepEqual(await read(published),{location:place()});
});
await test('an edit publishes its replacement location atomically',async()=>{
 const p=await prepare(place('Tartu'),{offerId:published.horse_offer_id,revision:oldRevision,
  content:content(place('Tartu'),'sale',{offerId:published.horse_offer_id})});
 assert.deepEqual(await read(p),{location:place()});
 published=await horse.publish(p);assert.deepEqual(await read(published),{location:place('Tartu')});
});
await test('clear removes the public point and keeps canonical publication receipt',async()=>{
 const revision=(await owner(published)).edit_revision;
 const p=await prepare(null,{offerId:published.horse_offer_id,revision,
  content:content(null,'sale',{offerId:published.horse_offer_id})});
 published=await horse.publish(p);assert.deepEqual(await read(published),{location:null});
});
await test('legacy journals still publish without fabricating a verified locality',async()=>{
 const p=await horse.prepare(content(place()));await horse.publish(p);assert.deepEqual(await read(p),{location:null});
 await refused(()=>call(actors.owner,'prepare_my_horse_publication_with_location_v1',[...p.args,{action:'replay'}]),'22023');
});
const sourceSha=crypto.createHash('sha256').update(source).digest('hex');
const proof={schema_version:1,scope:'local_retained_postgresql_horse_location',hosted_writes:false,
 postgres:(await db.query('SHOW server_version')).rows[0].server_version,cases,
 sources:[...horse.provenance,...base.provenance,{path:input,sha256:sourceSha}]};
if(process.env.SELQIRO_HORSE_LOCATION_PROOF)fs.writeFileSync(process.env.SELQIRO_HORSE_LOCATION_PROOF,JSON.stringify(proof,null,2)+'\n');
console.log('1..'+cases.length);await db.close();

'use strict';
// Focused adapter of the repository's existing owner-editor orchestration
// fixture. Application source is loaded unchanged; service/UI-edge adapters are
// synthetic. No database or hosted Storage request is executed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const {createHash} = require('node:crypto');
const {test, after} = require('node:test');
const {root, proofSuite, installTypescript} = require('./proof-helper.cjs');
installTypescript();
const labels = require('../../src/features/horse-publication/model/horsePublicationMessages.ts').horsePublicationMessages.et;
const fixtureFile = root + '/tests/horse-edit-direct.test.cjs';
const sha = value => createHash('sha256').update(value).digest('hex');
let code = fs.readFileSync(fixtureFile, 'utf8');
const fixtureHash = sha(code);
code = code.slice(0, code.indexOf('\ntest('));
function replace(old, next) {
  assert.equal(code.split(old).length, 2, 'Expected one fixture extension target: ' + old.slice(0, 60));
  code = code.replace(old, next);
}
replace("status:'paused',", "status:'draft',");
replace("published_at:time,active_until:'2027-02-06T12:00:00+00:00',", "published_at:null,active_until:null,");
replace("held_at:null,paused_at:time,", "held_at:null,paused_at:null,");
replace("saved_confirmation:{schema_version:1,offer_id:H,identity_id:I,actor_user_id:U,offer_type:'sale',publication_event_id:E,confirmed_at:time}", "saved_confirmation:null");
replace("let row=ownerRow();const results=new Map();", "let row=ownerRow();const results=new Map(), uploaded=new Set();");
replace("publication_event_id:state==='published'?E:null,slots:[]});", `publication_event_id:state==='published'?E:null,slots:command.gallery.filter(image=>image.clientFileId).map((image,ordinal)=>({
    slot_id:'cccccccc-cccc-4ccc-8ccc-'+String(ordinal+1).padStart(12,'0'),client_file_id:image.clientFileId,ordinal,
    expected_bytes:image.byteLength,expected_sha256:image.sha256}))});`);
replace("if(action==='publish'){", `if(action==='image-prepare'||action==='image-verify'){
   const result=results.get(JSON.parse(storage.get(key)).requestKey),slot=result.slots.find(item=>item.slot_id===body.slotId);
   assert.ok(slot);assert.equal(body.requestKey,slot.client_file_id);
   if(uploaded.has(slot.slot_id))return {kind:'ready',receipt:{schema_version:1,attempt_id:result.attempt_id,
     slot_id:slot.slot_id,receipt_id:P,job_id:Q,pipeline_version:'listing-web-v1'}};
   if(action==='image-verify')return {kind:'pending',attemptId:result.attempt_id,slotId:slot.slot_id};
   return {kind:'part',attemptId:result.attempt_id,slotId:slot.slot_id,upload:{
     url:'https://abcdefghijklmnopqrst.supabase.co/storage/v1/s3/listing-publication-private/v1/'+result.attempt_id+'/'+slot.slot_id+'/source.upload?partNumber=1&uploadId=synthetic',
     headers:{'content-type':'application/octet-stream'},expiresAt:Date.now()+60000,expectedBytes:slot.expected_bytes,sha256:slot.expected_sha256}};
  }
  if(action==='publish'){`);
replace("row={...row,title:command.content.title,description:command.content.description,edit_revision:String(BigInt(row.edit_revision)+1n)};", `row={...row,title:command.content.title,description:command.content.description,edit_revision:String(BigInt(row.edit_revision)+1n),
    status:row.status==='draft'?'published':row.status,published_at:time,active_until:'2027-02-06T12:00:00+00:00',
    images:command.gallery.map((image,ordinal)=>({id:'dddddddd-dddd-4ddd-8ddd-'+String(ordinal+1).padStart(12,'0'),
      url:'/api/v2/horse-owner-media/'+previous.attempt_id+'/'+ordinal,
      original_url:'/api/v2/horse-owner-media/'+previous.attempt_id+'/'+ordinal,medium_url:null,thumb_url:null,
      is_primary:image.isPrimary,sort_order:ordinal}))};
   row.image_url=row.images.find(image=>image.is_primary)?.url||null;`);
replace("const overrides={", `const overrides={
  'src/features/horse-offer-edit/model/useOwnerHorseLocation.ts':{useOwnerHorseLocation:()=>({ready:true,
    draft:load('src/entities/location/model/offerLocation.ts').restoredOfferLocationDraft(null),retry(){},change(){}})},
  'src/features/listing-create/components/HorseVerifiedLocationFields.tsx':{__esModule:true,default:()=>null},`);
replace("putPublicationPart(){assert.fail('No new photo in this fixture');}", `async putPublicationPart(url){
    const slot=new URL(url).pathname.split('/').at(-2),journal=JSON.parse(storage.get(key));
    assert.ok(journal.dispatched.includes(slot));uploaded.add(slot);requests.push({action:'put',body:{slotId:slot}});
  }`);
replace("prepareListingPhoto(){assert.fail('No new photo in this fixture');}", `async prepareListingPhoto(bytes){
    return {bytes:bytes.slice(0,8,'image/webp'),recipe:'webp-2048-q90-v1'};
  }`);
replace("horseEditorPhotos:()=>[],horseEditorGalleryDirty:()=>false", `horseEditorPhotos:images=>images.map(image=>({key:image.id,image,isPrimary:image.isPrimary})),
    horseEditorGalleryDirty:(images,photos)=>images.length!==photos.length||photos.some(photo=>photo.file)`);
replace("{randomUUID:uuid});", "{randomUUID:uuid,subtle:require('node:crypto').webcrypto.subtle});");
replace("get gate(){return componentNode(Gate);},", "get gate(){return componentNode(Gate);},get gallery(){return componentNode(Gallery);},");
code += '\nmodule.exports={harness};\n';
const adapted = new Module(fixtureFile, module); adapted.filename=fixtureFile;adapted.paths=Module._nodeModulePaths(path.dirname(fixtureFile));
adapted._compile(code, fixtureFile);
const suite = proofSuite('selqiro-existing-horse-draft-edit-tests-v1', [
  'tests/horse-source-recovery/existing-draft-edit.test.cjs',
  'tests/horse-edit-direct.test.cjs',
  'src/features/horse-offer-edit/components/OwnerHorseOfferEditor.tsx',
  'src/features/horse-offer-edit/components/OwnerHorseGalleryEditor.tsx',
  'src/features/horse-publication/components/HorsePublicationAction.tsx',
], 'Actual owner editor, hook, session, command binding and final readback checks. Child field/gallery/policy components, React lifecycle, Auth, location, HTTP/Storage and persistence are synthetic. Database preservation is a separate SQL source audit, not a live SQL assertion.');
after(() => suite.save('existing-draft-edit-report.json'));
suite.recordTest(test, 'horse existing draft: owner edit reuses text and offer ID, accepts two photos and publishes the same draft', async () => {
 const h=adapted.exports.harness();
 try{
  await h.flush();
  assert.equal(h.row.status,'draft');assert.equal(h.fields.props.disabled,false);assert.equal(h.gallery.props.disabled,false);
  assert.equal(h.fields.props.form.offerId,h.row.offer_id);
  const old={id:h.row.offer_id,title:h.row.title,description:h.row.description,revision:h.row.edit_revision};
  assert.equal(h.fields.props.form.title,old.title);assert.equal(h.fields.props.form.description,old.description);
  assert.equal(h.action.props.editing,false,'A draft selects Publish, not the existing-active-edit Save label.');
  assert.equal(labels.publish,'Avalda kuulutus');
  assert.equal(h.action.props.canSubmit,false);
  await h.acceptPolicies();h.gate.props.onConfirmAllChange(true);await h.flush();
  const files=[new File(['synthetic-one'],'one.jpg',{type:'image/jpeg'}),new File(['synthetic-two'],'two.jpg',{type:'image/jpeg'})];
  h.gallery.props.onChange(files.map((file,index)=>({key:'new-'+index,file,isPrimary:index===0})));await h.flush();
  assert.equal(h.gallery.props.photos.length,2);assert.equal(h.action.props.canSubmit,true);
  await h.save();
  for(let n=0;n<200&&h.action.props.view.phase!=='editing';n++)await h.flush();
  assert.equal(h.action.props.view.phase,'editing');assert.equal(h.row.status,'published');
  assert.equal(h.row.offer_id,old.id);assert.equal(h.row.title,old.title);assert.equal(h.row.description,old.description);
  assert.equal(h.row.images.length,2);assert.equal(h.context.snapshot.detail.offerId,old.id);
  const prepared=h.requests.filter(item=>item.action==='prepare');
  assert.equal(prepared.length,1);assert.equal(prepared[0].body.offerId,old.id);assert.equal(prepared[0].body.content.offerId,old.id);
  assert.equal(prepared[0].body.expectedRevision,old.revision);assert.equal(prepared[0].body.content.title,old.title);
  assert.equal(prepared[0].body.content.description,old.description);assert.equal(prepared[0].body.gallery.length,2);
  assert.equal(h.requests.filter(item=>item.action==='put').length,2);assert.equal(h.requests.filter(item=>item.action==='publish').length,1);
  assert.equal(h.requests.some(item=>/delete|remove|cancel/.test(item.action)),false);
  return {fixture_sha256:fixtureHash,adapted_fixture_sha256:sha(code),same_offer_id:true,title_and_description_reused:true,selected_new_photos:2,prepare_existing_offer:1,
    source_puts:2,publish:1,readback_status:'published',readback_images:2,delete_requests:0,
    ready_form_label:labels.publish,method:'Existing server draft opened in owner edit; no new create form or old-journal reuse.'};
 }finally{h.close();}
});

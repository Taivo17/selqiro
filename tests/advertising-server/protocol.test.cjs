'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {loader,U,I,J,P}=require('../helpers/jobs-public-loader.cjs');
const load=loader(),p=load('src/entities/advertising-draft/model/protocol.ts');
const readers=load('src/entities/advertising-draft/model/readParsers.ts');
const N='55555555-5555-4555-8555-555555555555';
const actor={expectedUserId:U,expectedIdentityId:I};
const fields=changes=>JSON.stringify({version:2,fields:{advertiserName:'',headline:'  pooleli  ',description:'',destinationUrl:'https://poo',
  countryCode:'EE',surface:'jobs',scope:'country',centerId:'',radiusKm:'25',...changes}});
const save=changes=>({...actor,expectedRevision:null,nextRevision:N,draft:{draftId:J,contentRevision:P,fields:fields(),photoId:null},...changes});
const photo=changes=>({id:P,name:'Foto.png',type:'image/webp',lastModified:0,byteLength:20,width:1,height:1,sha256:'a'.repeat(64),...changes});

test('private draft accepts unfinished text exactly and separates page from advertisement topic',()=>{
  const command=p.copyAdDraftSave(save());
  assert.equal(command.draft.fields,fields());assert.equal(p.parseAdDraftFields(command.draft.fields).headline,'  pooleli  ');
  for(const surface of ['','products','services','jobs']) assert.equal(p.parseAdDraftFields(fields({surface})).surface,surface);
  assert.equal(p.copyAdDraftSave(save({draft:null})).draft,null);
});
test('country and local selectors allow only bounded radius presets and canonical UUID references',()=>{
  for(const radiusKm of ['10','25','50']) assert.equal(p.parseAdDraftFields(fields({scope:'local',centerId:J,radiusKm})).centerId,J);
  assert.equal(p.parseAdDraftFields(fields({scope:'local',centerId:''})).centerId,'');
  for(const change of [{scope:'world'},{centerId:J},{scope:'local',centerId:'Paide'},{scope:'local',centerId:J,countryCode:''},
    {radiusKm:'51'},{radiusKm:50},{latitude:58},{countryCode:'ZZ'}]) assert.throws(()=>p.parseAdDraftFields(fields(change)),e=>e.code==='input');
});
test('requests exclude activation authority, arbitrary owner keys and malformed CAS revisions',()=>{
  for(const change of [{published:true},{expectedUserId:'bad'},{nextRevision:null},{expectedRevision:N},
    {draft:{...save().draft,price:200}},{draft:{...save().draft,photoId:'not-a-uuid'}}])
    assert.throws(()=>p.copyAdDraftSave(save(change)),e=>e.code==='input');
  assert.throws(()=>p.copyAdDraftRead({...actor,role:'admin'}),e=>e.code==='input');
  assert.throws(()=>p.copyAdDraftPhotoRead({...actor,revision:N,photoId:P,objectPath:'private/other'}),e=>e.code==='input');
});
test('UTF-16 text limits and versioned serialized field bounds agree with the client',()=>{
  assert.equal(p.parseAdDraftFields(fields({headline:'😀'.repeat(40)})).headline.length,80);
  for(const value of [fields({headline:'😀'.repeat(41)}),'x'.repeat(16001),'{}',JSON.stringify({version:1,fields:{}}),
    JSON.stringify({version:2,fields:JSON.parse(fields()).fields,grant:true})]) assert.throws(()=>p.parseAdDraftFields(value),e=>e.code==='input');
});
test('upload bounds, source proof and immutable image metadata are strict',()=>{
  const upload={...actor,expectedRevision:null,draftId:J,photoId:P,name:'Foto.png',lastModified:0,sourceSha256:'a'.repeat(64),sourceBytes:3,sourceMime:'image/png',imageBase64:'YWJj'};
  assert.deepEqual(p.copyAdDraftUpload(upload),upload);
  for(const change of [{sourceBytes:0},{sourceBytes:2097153},{sourceMime:'image/svg+xml'},{name:'a'.repeat(256)},
    {lastModified:Infinity},{sourceSha256:'bad'},{imageBase64:'YWJj\n'},{objectPath:'other'}])
    assert.throws(()=>p.copyAdDraftUpload({...upload,...change}),e=>e.code==='input');
  assert.equal(p.copyAdDraftPhotoVerify({...actor,draftId:J,photoId:P,sourceSha256:'a'.repeat(64)}).sourceSha256,'a'.repeat(64));
  assert.throws(()=>p.copyAdDraftPhotoVerify({...actor,draftId:J,photoId:P}),e=>e.code==='input');
});
test('read projections do not accept paths, oversized images, malformed stamps or public flags',()=>{
  assert.deepEqual(readers.parseAdDraftRead({record:null}),{record:null});
  const record={revision:N,savedAt:1800000000000,draft:{draftId:J,contentRevision:P,fields:fields(),photo:photo()}};
  assert.deepEqual(readers.parseAdDraftRead({record}).record,record);
  for(const image of [photo({objectPath:'private/key'}),photo({type:'image/jpeg'}),photo({width:2049}),photo({byteLength:4194305}),photo({sha256:'invalid'})])
    assert.throws(()=>readers.parseAdDraftPhoto(image),e=>e.code==='outcome_unknown');
  assert.throws(()=>readers.parseAdDraftRead({record:{...record,savedAt:Infinity}}),e=>e.code==='outcome_unknown');
  assert.throws(()=>readers.parseAdDraftSave({outcome:'published',record}),e=>e.code==='outcome_unknown');
  assert.throws(()=>readers.parseAdDraftSave({outcome:'applied',record:null}),e=>e.code==='outcome_unknown');
});

test('V3 presentation is accepted on writes and readbacks without rewriting legacy V2 bytes',()=>{
  const presentation={format:'banner',desktop:{mode:'cover',focus_x:0,focus_y:1000,zoom:2000},
    mobile:{mode:'contain',focus_x:500,focus_y:500,zoom:1000}};
  const encoded=JSON.stringify({...JSON.parse(fields()),version:3,presentation});
  const command=save({draft:{...save().draft,fields:encoded}});
  assert.equal(p.copyAdDraftSave(command).draft.fields,encoded);
  const record={revision:N,savedAt:1800000000000,draft:{draftId:J,contentRevision:P,fields:encoded,photo:null}};
  assert.equal(readers.parseAdDraftRead({record}).record.draft.fields,encoded);
  assert.equal(p.copyAdDraftSave(save()).draft.fields,fields());
  for(const payload of [{...JSON.parse(encoded),published:true},{...JSON.parse(encoded),version:4},
    {...JSON.parse(encoded),presentation:{...presentation,mobile:{...presentation.mobile,zoom:999}}}]) {
    const malformed=JSON.stringify(payload);
    assert.throws(()=>p.parseAdDraftFields(malformed),e=>e.code==='input');
    assert.throws(()=>readers.parseAdDraftRead({record:{...record,draft:{...record.draft,fields:malformed}}}),e=>e.code==='outcome_unknown');
  }
});

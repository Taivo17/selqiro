'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {loader}=require('../helpers/jobs-public-loader.cjs'),f=require('../advertising-review/fixtures.cjs');
const load=loader(),{copyAdDraftSave}=load('src/entities/advertising-draft/model/protocol.ts');
const {parseAdDraftRecord}=load('src/entities/advertising-draft/model/readParsers.ts');
const {parseAdReviewDetail}=load('src/entities/advertising-review/model/readers.ts');
const M='88888888-8888-4888-8888-888888888888';
const command=(changes={})=>({...f.actor,expectedRevision:null,nextRevision:f.N,
 draft:{draftId:f.J,contentRevision:f.P,fields:f.fields(),photoId:f.P,...changes}});
const record=(changes={})=>f.record({draft:{...f.record().draft,...changes}});
const invalid=e=>e.code==='input',unknown=e=>e.code==='outcome_unknown';

test('legacy single-image commands and records retain exact shapes without invented optional keys',()=>{
 const c=command(),r=record();assert.deepEqual(copyAdDraftSave(c),c);assert.deepEqual(parseAdDraftRecord(r),r);
 assert.equal(Object.hasOwn(copyAdDraftSave(c).draft,'mobilePhotoId'),false);
 assert.equal(Object.hasOwn(parseAdDraftRecord(r).draft,'mobilePhoto'),false);
});
test('explicit optional phone image and explicit removal work for existing banner and card formats',()=>{
 for(const format of ['banner','card']){
  const fields=JSON.parse(f.fields());fields.presentation.format=format;
  for(const mobilePhotoId of [M,null]){
   const c=command({mobilePhotoId,fields:JSON.stringify(fields)});assert.deepEqual(copyAdDraftSave(c),c);
   const r=record({mobilePhoto:mobilePhotoId?f.photo({id:M}):null,fields:JSON.stringify(fields)});
   assert.deepEqual(parseAdDraftRecord(r),r);
  }
 }
});
test('forged, malformed, duplicate or main-less phone roles are rejected before transport',()=>{
 for(const changes of [{mobilePhotoId:f.P},{photoId:null,mobilePhotoId:M},{mobilePhotoId:''},{mobilePhotoId:undefined},
  {mobilePhotoId:42},{mobilePhotoId:{id:M}},{mobilePhotoId:M,thirdPhotoId:f.V}]){
  assert.throws(()=>copyAdDraftSave(command(changes)),invalid);
 }
 for(const changes of [{mobilePhoto:f.photo()},{photo:null,mobilePhoto:f.photo({id:M})},{mobilePhoto:undefined},
  {mobilePhoto:{...f.photo({id:M}),width:9999}},{mobilePhoto:f.photo({id:M}),thirdPhoto:null}]){
  assert.throws(()=>parseAdDraftRecord(record(changes)),unknown);
 }
});
test('review detail retains both immutable descriptors in the same version-bound saved record',()=>{
 const r=record({mobilePhoto:f.photo({id:M})});
 const detail=parseAdReviewDetail({review:f.review(),record:r,identityId:f.I});
 assert.equal(detail.record.draft.photo.id,f.P);assert.equal(detail.record.draft.mobilePhoto.id,M);
 assert.equal(detail.record.revision,detail.review.draftRevision);
});

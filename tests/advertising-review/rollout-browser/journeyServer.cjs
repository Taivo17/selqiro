/* eslint-disable @typescript-eslint/no-require-imports */
// One in-memory ad per test. The browser's actual clients talk only to loopback.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const sharp=require('sharp');
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');

function createScenario({drop,correction}) {
  const calls=[],errors=[];
  const decisions=[];
  let command=null, replays=0;
  let photo=null,bytes=null,record=null,review=null;
  async function handle(req,res) {
    try {
      assert.equal(req.method,'POST');
      assert(req.url.startsWith('/api/v2/advertising-'));
      const action=req.url.slice('/api/v2/advertising-'.length);
      calls.push(action);
      const admin=action.includes('/admin-') || action==='review-ai/read';
      assert.equal(req.headers.authorization,admin?'Bearer synthetic-admin':'Bearer synthetic-owner');
      let raw='';
      req.setEncoding('utf8');
      for await(const part of req){raw+=part;assert(raw.length<=1000000);}
      const body=JSON.parse(raw);
      assert.equal(body.expectedUserId,id(admin?1:19));
      assert.equal(body.expectedIdentityId,id(admin?2:20));
      const send=data=>res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(data));
      const sendPhoto=()=>{
        assert.equal(body.photoId,record.draft.photo.id);
        return res.writeHead(200,{'Content-Type':'image/webp'}).end(bytes);
      };
      switch(action){
        case 'drafts/owner-read':return send({record});
        case 'drafts/upload':{
          assert(!photo && body.expectedRevision===null);
          bytes=Buffer.from(body.imageBase64,'base64');
          assert.equal(bytes.length,body.sourceBytes);
          assert.equal(createHash('sha256').update(bytes).digest('hex'),body.sourceSha256);
          bytes=await sharp(bytes).webp().toBuffer();
          const {width,height}=await sharp(bytes).metadata();
          photo={id:body.photoId,name:body.name,type:'image/webp',lastModified:body.lastModified,
            width,height,byteLength:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
          return send({photo});
        }
        case 'drafts/save':{
          assert(photo);
          assert.equal(body.expectedRevision,record?.revision??null);
          const {draftId,contentRevision,fields,photoId,mobilePhotoId}=body.draft;
          assert.equal(photoId,photo.id);
          assert.equal(mobilePhotoId,null);
          const input=JSON.parse(fields);
          assert.equal(input.presentation.format,'card');
          assert.equal(input.fields.destinationUrl,'https://example.com/hooldus/');
          if(record){
            assert(correction && review?.status==='needs_changes');
            assert.equal(draftId,record.draft.draftId);
            assert.notEqual(body.nextRevision,record.revision);
            assert.notEqual(contentRevision,record.draft.contentRevision);
            const before=JSON.parse(record.draft.fields);
            assert.notEqual(before.fields.description,correction.description);
            before.fields.description=correction.description;
            assert.deepEqual(input,before,'only the requested description should change');
            review={...review,status:'stale'};
          }
          record={revision:body.nextRevision,savedAt:Date.now(),draft:{draftId,contentRevision,fields,photo,mobilePhoto:null}};
          return send({outcome:'applied',record});
        }
        case 'drafts/owner-photo':
          assert.equal(body.revision,record.revision);
          return sendPhoto();
        case 'review/owner-read':return send({currentRevision:record?.revision??null,review});
        case 'review/submit':{
          if(review){
            assert(correction && review.status==='stale');
            assert.notEqual(body.requestId,review.id);
            assert.notEqual(body.requestId,review.version);
          }
          assert.equal(body.revision,record.revision);
          assert.equal(body.draftId,record.draft.draftId);
          assert.equal(body.contentRevision,record.draft.contentRevision);
          assert.equal(body.communicationLanguage,'et');
          review={id:body.requestId,version:body.requestId,draftRevision:record.revision,draftId:body.draftId,
            contentRevision:body.contentRevision,status:'pending',submittedAt:Date.now(),decidedAt:null,
            communicationLanguage:body.communicationLanguage,reason:null,reasonBundle:null,linkCheck:'not_configured',publishable:false};
          return send({outcome:'applied',review});
        }
        case 'review/admin-list':{
          const {advertiserName,countryCode,surface,scope}=JSON.parse(record.draft.fields).fields;
          const items=review?.status==='pending'?[{review,identityId:id(20),advertiserName,countryCode,surface,scope}]:[];
          return send({items,nextCursor:null});
        }
        case 'review/admin-detail':
          assert.equal(body.reviewId,review.id);
          return send({review,identityId:id(20),record:review.status==='stale'?null:record});
        case 'review/admin-photo':
          assert.equal(body.reviewId,review.id);
          assert.equal(body.expectedVersion,review.version);
          return sendPhoto();
        case 'review-ai/read':
          assert.equal(body.reviewId,review.id);
          return send({configured:false,reviewId:body.reviewId,reviewVersion:body.expectedVersion,analysis:null,composition:null});
        case 'link-safety/admin-read':
        case 'link-safety/owner-read':
          assert.equal(body.reviewId,review.id);
          return send({configured:false,reviewId:body.reviewId,reviewVersion:body.expectedVersion,draftRevision:review.draftRevision,
            check:null,scope:'submitted_url_only',publishable:false});
        case 'review/admin-decide':
          // A reused connection can carry an automatic retransmission when
          // the response disappears before the headers. Match the entire command.
          if(command){
            assert.equal(drop,'headers');
            assert.deepEqual(body,command);
            assert.equal(++replays,1);
            return send({outcome:'replayed',review});
          }
          assert.equal(body.reviewId,review.id);
          assert.equal(body.expectedVersion,review.version);
          assert.equal(review.status,'pending');
          assert.equal(review.draftRevision,record.revision);
          assert.equal(review.contentRevision,record.draft.contentRevision);
          const requestChange=correction && decisions.length===0;
          assert.equal(body.decision,requestChange?'needs_changes':'approved');
          assert.equal(body.reason,requestChange?correction.reason:null);
          assert.deepEqual(body.reasonBundle??null,requestChange?{
            sourceText:correction.reason,sourceLanguage:'et',translatedText:correction.reason,targetLanguage:'et',
          }:null);
          review={...review,status:body.decision,reason:body.reason,reasonBundle:body.reasonBundle??null,
            version:body.requestId,decidedAt:Date.now()};
          decisions.push(review);
          if(requestChange)return send({outcome:'applied',review});
          command=body;
          if(drop==='headers')return res.destroy();
          if(drop==='body'){
            res.writeHead(200,{'Content-Type':'application/json','Content-Length':256});
            res.write('{"outcome":');
            setTimeout(()=>res.destroy(),80);
            return;
          }
          return send({outcome:'applied',review});
        default:assert.fail('Unplanned operation: '+action);
      }
    } catch(error) {
      errors.push(error.message);
      console.error(req.url,error);
      if(!res.headersSent)res.writeHead(400,{'Content-Type':'application/json'}).end('{"error":"input"}');
    }
  }
  function verify(){
    assert.deepEqual(errors,[]);
    const count=action=>calls.filter(c=>c===action).length;
    const applied=decisions.length, expected=correction?2:1;
    assert.equal(count('drafts/upload'),1,'the photo must be reused');
    for(const action of ['drafts/save','review/submit'])assert.equal(count(action),expected,action);
    const statuses=decisions.map(d=>d.status);
    assert.deepEqual(statuses,correction?['needs_changes','approved']:['approved']);
    assert.equal(new Set(decisions.flatMap(d=>[d.id,d.version])).size,expected*2);
    assert.equal(new Set(decisions.map(d=>d.draftRevision)).size,expected);
    assert.equal(count('review/admin-decide'),expected+replays);
    const readbacks=count('review/admin-detail')-expected;
    assert.equal(readbacks,drop && !replays?1:0);
    if(readbacks)assert(calls.lastIndexOf('review/admin-detail')>calls.lastIndexOf('review/admin-decide'));
    assert(calls.includes('review/admin-photo') && calls.includes('drafts/owner-photo'));
    assert(calls.lastIndexOf('review/owner-read')>calls.lastIndexOf('review/admin-decide'));
    assert.equal(review.status,'approved');
    assert.equal(review.publishable,false);
    assert.equal(review.version,command.requestId);
    return {calls,drop,applied,statuses,replays,readbacks,publishable:review.publishable,
      approvedVersionMatches:review.draftRevision===record.revision && review.contentRevision===record.draft.contentRevision};
  }
  return {handle,verify,calls};
}
module.exports={createScenario};

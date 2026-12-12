'use strict';
const {loader, deferred} = require('../helpers/jobs-public-loader.cjs');
const {createHash} = require('node:crypto');
const load = loader();
const model = load('src/entities/profile-announcement/model/protocol.ts');
const validation = load('src/entities/profile-announcement/model/validation.ts');
const parsers = load('src/entities/profile-announcement/model/readParsers.ts');
const {createAnnouncementService} = load('src/server/profile-announcements/service.ts');
const U='11111111-1111-4111-8111-111111111111', I='22222222-2222-4222-8222-222222222222';
const P='33333333-3333-4333-8333-333333333333', A='44444444-4444-4444-8444-444444444444';
const R='55555555-5555-4555-8555-555555555555', N='66666666-6666-4666-8666-666666666666';
const TOKEN='synthetic.token.fixture', TIME='2026-12-12T12:00:00+00:00';
const config={appOrigin:'https://announcement-test.vercel.app',projectOrigin:'https://abcdefghijklmnopqrst.supabase.co',
 publicKey:'synthetic-public',serviceKey:'synthetic-private'};
const actor={expectedUserId:U,expectedIdentityId:I}, hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const objectPath=model.announcementObjectPath(I,A), output=Buffer.from('synthetic immutable WEB bytes for transport tests');
const canonical={buffer:output,byteLength:output.length,width:40,height:30,sha256:hash(output)};
const source=Buffer.from('synthetic input bytes, decoding injected only in transport tests');
const upload=(extra={})=>({...actor,announcementId:P,expectedRevision:R,assetId:A,sourceSha256:hash(source),
 sourceBytes:source.length,sourceMime:'image/webp',imageBase64:source.toString('base64'),...extra});
const post=(extra={})=>({id:P,userId:U,identityId:I,revision:R,text:'Minu värske teade',state:'draft',
 firstPublishedAt:null,updatedAt:TIME,photos:[],...extra});
const save=(extra={})=>({...actor,announcementId:P,expectedRevision:R,nextRevision:N,text:'Minu värske teade',state:'published',assetIds:[],...extra});
function fixture(options={}) {
 const calls=[],objects=new Map();let status='reserved',descriptor={sha256:null,bytes:null,width:null,height:null},current=post();
 const binding=()=>({announcementId:P,assetId:A,userId:U,identityId:I,objectPath,status,
   sourceSha256:hash(source),sourceBytes:source.length,...descriptor});
 const transport={
  async authenticate(token,user,signal){calls.push(['auth',token,user]);if(options.authFail)throw new model.AnnouncementError('unauthorized');
    if(token!==TOKEN||user!==U)throw Error('wrong actor');if(signal?.aborted)throw new model.AnnouncementError('aborted');},
  async rpc(name,args,token,signal){calls.push([name,args,token]);
   if(signal?.aborted)throw new model.AnnouncementError('aborted');
   if(options.rpc)return options.rpc(name,args,token);
   switch(name){
    case 'begin_my_profile_announcement_photo_v1':return {...binding(),...(options.badScope?{identityId:U}:{})};
    case 'get_my_profile_announcement_photo_v1':return binding();
    case 'prepare_profile_announcement_photo_v1':{
      const allowed=status==='reserved';status='writing';descriptor={sha256:args.p_sha256,bytes:args.p_bytes,width:args.p_width,height:args.p_height};
      if(options.prepareLost)throw Error('prepare acknowledgement lost');return {...binding(),writeAllowed:allowed};}
    case 'finish_profile_announcement_photo_v1':status='ready';if(options.finishLost)throw Error('ready acknowledgement lost');return {...binding(),...(options.badReady?{sha256:'f'.repeat(64)}:{})};
    case 'save_my_profile_announcement_v1':
      if(options.refused)throw new model.AnnouncementError('refused');
      current=post({revision:args.p_next_revision,text:args.p_text,state:args.p_state,
        firstPublishedAt:args.p_state==='published'?TIME:null,photos:args.p_asset_ids.map(id=>({id,width:40,height:30}))});
      if(options.saveLost)throw Error('save acknowledgement lost');
      return {userId:U,identityId:I,outcome:'applied',post:current};
    case 'get_my_profile_announcement_v1':return {userId:U,identityId:I,post:current};
    default:throw Error('unexpected RPC '+name);
   }
  },
  async writeObject(bucket,path,bytes){calls.push(['write',bucket,path]);if(!objects.has(path)&&!options.noWrite)objects.set(path,bytes.slice());
    if(options.writeLost)throw Error('write acknowledgement lost');return {status:200,bytes:new Uint8Array()};},
  async readObject(bucket,path){calls.push(['read',bucket,path]);return {status:objects.has(path)?200:404,bytes:objects.get(path)??new Uint8Array()};},
  async deleteObject(){throw Error('upload must never delete');},
 };
 const service=createAnnouncementService(config,{transport,canonicalize:options.canonicalize??(async()=>canonical)});
 return {calls,objects,service,transport,binding,current:()=>current,setStatus:value=>{status=value;}};
}
module.exports={load,deferred,model,validation,parsers,U,I,P,A,R,N,TOKEN,TIME,config,actor,hash,objectPath,output,source,canonical,upload,post,save,fixture};

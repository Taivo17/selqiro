import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {setup as setupAi,root,invoke,save} from '../../advertising-review-ai/sql/fixture.mjs';
export * from '../../advertising-review-ai/sql/fixture.mjs';
export const dir=path.join(root,'supabase/releases/advertising-mobile-image-v1');
export const read=file=>fs.readFileSync(path.join(dir,file),'utf8');
export const parts=['00_schema.sql','01_drafts.sql','02_media.sql','03_review.sql','04_ai_validation.sql'];
export async function setup(db,{upgrade=true}={}){
 await setupAi(db);
 if(upgrade)for(const part of parts){try{await db.exec(read(part));}catch(e){e.message=part+': '+e.message;throw e;}}
}
export async function readyPhoto(db,d,{photoId=crypto.randomUUID(),draftId=d.draft.draftId,user=d.user,identity=d.identity}={}){
 await invoke(db,'begin_my_advertising_draft_photo_v1',[user,identity,draftId,photoId,d.revision,'phone.webp',1234,'3'.repeat(64),100,'image/jpeg']);
 await invoke(db,'prepare_advertising_draft_photo_v1',[user,identity,draftId,photoId,'3'.repeat(64),100,'4'.repeat(64),80,40,20,crypto.randomUUID()]);
 await invoke(db,'finish_advertising_draft_photo_v1',[user,identity,draftId,photoId,'4'.repeat(64),80,40,20]);
 return photoId;
}
export async function attachPhone(db,d,photoId){
 const next=crypto.randomUUID(),value={...d.draft,contentRevision:crypto.randomUUID(),mobilePhotoId:photoId};
 const result=await save(db,d.revision,next,value,{user:d.user,identity:d.identity});
 return {...d,revision:next,draft:value,mobilePhotoId:photoId,result};
}
export const ownerMedia=(db,d,photoId,o={})=>invoke(db,'get_my_advertising_draft_media_v1',[o.user??d.user,o.identity??d.identity,o.revision??d.revision,photoId],o);

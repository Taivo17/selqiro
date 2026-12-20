import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {setup as setupDrafts,source,root,ids,U,invoke,save,fields,draft} from '../../advertising-server/sql/fixture.mjs';
export {createNativeDatabase,root,ids,U,invoke,save,fields,draft,pgHash,digest,source} from '../../advertising-server/sql/fixture.mjs';
export const dir=path.join(root,'supabase/releases/advertising-review-v1');
export const read=file=>fs.readFileSync(path.join(dir,file),'utf8');
export const parts=['00_schema.sql','01_context.sql','02_owner.sql','03_admin_read.sql','04_decision.sql'];
export const admin={user:ids.otherUser,identity:ids.otherIdentity};
export async function setup(db,{install=true}={}){
 await setupDrafts(db,{install:true});
 await db.exec(source('supabase/releases/advertising-banner-v1/changes.sql'));
 await db.exec('CREATE TABLE public.admin_users(user_id uuid PRIMARY KEY,is_active boolean NOT NULL); ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY; REVOKE ALL ON public.admin_users FROM PUBLIC,anon,authenticated,service_role;');
 await db.query('INSERT INTO public.admin_users VALUES($1,true)',[admin.user]);
 if(install)for(const part of parts)await db.exec(read(part));
}
export async function readyDraft(db,{user=ids.user,identity=ids.identity,prior=null,revision=crypto.randomUUID(),draftId=crypto.randomUUID(),photoId=crypto.randomUUID(),creative=null}={}){
 const image=['cafe.webp',1234,'1'.repeat(64),100,'image/jpeg'];
 await invoke(db,'begin_my_advertising_draft_photo_v1',[user,identity,draftId,photoId,prior,...image]);
 await invoke(db,'prepare_advertising_draft_photo_v1',[user,identity,draftId,photoId,'1'.repeat(64),100,'2'.repeat(64),80,40,30,crypto.randomUUID()]);
 await invoke(db,'finish_advertising_draft_photo_v1',[user,identity,draftId,photoId,'2'.repeat(64),80,40,30]);
 const value=draft({draftId,photoId,fields:creative??fields({destinationUrl:'https://example.com/menu'})});
 await save(db,prior,revision,value,{user,identity});
 return {user,identity,revision,draft:value,photoId};
}
export const submit=(db,ready,requestId=crypto.randomUUID(),options={})=>invoke(db,'submit_my_advertising_review_v1',
 [options.user??ready.user,options.identity??ready.identity,ready.revision,ready.draft.draftId,ready.draft.contentRevision,requestId],options);
export const owner=(db,options={})=>invoke(db,'get_my_advertising_review_v1',[options.user??ids.user,options.identity??ids.identity],options);
export const queue=(db,cursor=null,options={})=>invoke(db,'get_advertising_review_queue_v1',
 [options.user??admin.user,options.identity??admin.identity,cursor?.submittedAt??null,cursor?.id??null],options);
export const detail=(db,id,options={})=>invoke(db,'get_advertising_review_detail_v1',[options.user??admin.user,options.identity??admin.identity,id],options);
export const photo=(db,r,photoId,options={})=>invoke(db,'get_advertising_review_photo_v1',
 [options.user??admin.user,options.identity??admin.identity,r.id,r.version,photoId],options);
export const decision=(db,r,{status='approved',reason='Reviewed creative content manually.',requestId=crypto.randomUUID(),...options}={})=>invoke(db,'decide_advertising_review_v1',
 [options.user??admin.user,options.identity??admin.identity,r.id,r.version,status,reason,requestId],options);

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {setup as setupReview,root,ids,admin,invoke} from '../../advertising-review-decision/sql/fixture.mjs';
export * from '../../advertising-review-decision/sql/fixture.mjs';
export const dir=path.join(root,'supabase/releases/advertising-review-ai-v1');
export const read=file=>fs.readFileSync(path.join(dir,file),'utf8');
export const parts=['00_schema.sql','01_validation.sql','02_context.sql','03_wrappers.sql','04_claim.sql','05_finish_read.sql'];
export async function setup(db,{upgrade=true}={}){
 await setupReview(db);
 if(upgrade)for(const part of parts){try{await db.exec(read(part));}catch(e){e.message=part+': '+e.message;throw e;}}
}
export const submitV2=(db,d,{language='et',requestId=crypto.randomUUID(),...o}={})=>invoke(db,'submit_my_advertising_review_v2',[o.user??d.user,o.identity??d.identity,d.revision,d.draft.draftId,d.draft.contentRevision,requestId,language],o);
export const ownerV2=(db,o={})=>invoke(db,'get_my_advertising_review_v2',[o.user??ids.user,o.identity??ids.identity],o);
export const detailV2=(db,id,o={})=>invoke(db,'get_advertising_review_detail_v2',[o.user??admin.user,o.identity??admin.identity,id],o);
export const queueV2=(db,o={})=>invoke(db,'get_advertising_review_queue_v2',[o.user??admin.user,o.identity??admin.identity,null,null],o);
export const decideV2=(db,r,{status='approved',reason=null,bundle=null,requestId=crypto.randomUUID(),...o}={})=>invoke(db,'decide_advertising_review_v2',[o.user??admin.user,o.identity??admin.identity,r.id,r.version,status,reason,requestId,bundle],o);
export const claim=(db,r,{mode='admin',kind='analysis',policy='selqiro-ad-review-v1',model='test-model',input=null,requestId=crypto.randomUUID(),...o}={})=>invoke(db,'claim_advertising_review_ai_v1',[o.user??admin.user,o.identity??admin.identity,mode,r.id,r.version,requestId,kind,policy,model,input],o);
export const analysis={languageCodes:['en'],extractedText:'Local cafe',translationEt:'Kohalik kohvik',summaryEt:'Kohviku reklaam.',verdict:'no_issues',findings:[],uncertaintiesEt:[]};
export const usage={inputTokens:10,outputTokens:20,totalTokens:30,durationMs:1200};
export const finish=(db,r,j,{mode='admin',result=analysis,error=null,tokens=usage,...o}={})=>invoke(db,'finish_advertising_review_ai_v1',[o.user??admin.user,o.identity??admin.identity,mode,r.id,r.version,j.id,result,error,tokens],o);
export const readAi=(db,r,o={})=>invoke(db,'read_advertising_review_ai_v1',[o.user??admin.user,o.identity??admin.identity,r.id,r.version],o);

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {setup as setupMobile,root,ids,admin,invoke} from '../../advertising-mobile-image/sql/fixture.mjs';
export * from '../../advertising-mobile-image/sql/fixture.mjs';
export const dir=path.join(root,'supabase/releases/advertising-link-safety-v1');
export const read=file=>fs.readFileSync(path.join(dir,file),'utf8');
export const parts=['00_schema.sql','01_helpers.sql','02_claim.sql','03_finish_read.sql'];
export async function setup(db,{upgrade=true}={}){
 await setupMobile(db);
 if(upgrade)for(const part of parts){try{await db.exec(read(part));}catch(e){e.message=part+': '+e.message;throw e;}}
}
const actor=o=>o.mode==='admin'?admin:{user:ids.user,identity:ids.identity};
export const claimLink=(db,r,{mode='owner',requestId=crypto.randomUUID(),policy='web-risk-lookup-v1',...o}={})=>invoke(db,'claim_advertising_link_safety_v1',[
 o.user??actor({mode}).user,o.identity??actor({mode}).identity,mode,r.id,r.version,requestId,policy],o);
export const readLink=(db,r,{mode='owner',...o}={})=>invoke(db,'read_advertising_link_safety_v1',[
 o.user??actor({mode}).user,o.identity??actor({mode}).identity,mode,r.id,r.version],o);
export const finishLink=(db,r,j,{mode='owner',result=null,error=null,retryAfterMs=60000,...o}={})=>invoke(db,'finish_advertising_link_safety_v1',[
 o.user??actor({mode}).user,o.identity??actor({mode}).identity,mode,r.id,r.version,j.id,result,error,retryAfterMs],o);
export const noMatch=(checkedAt=Date.now())=>({verdict:'no_known_threats',threatTypes:[],checkedAt,expiresAt:checkedAt+3600000});
export const match=(checkedAt=Date.now(),ttl=3600000)=>({verdict:'threat_detected',threatTypes:['MALWARE'],checkedAt,expiresAt:checkedAt+ttl});

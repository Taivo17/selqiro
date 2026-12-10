// Real React editor, gallery, owner context, location hook and publication
// controller. Only Auth/database reads and outbound HTTP responses are synthetic.
import React, {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import OwnerHorseOfferEditor from '../../src/features/horse-offer-edit/components/OwnerHorseOfferEditor';
import V2LanguageProvider from '../../src/shared/i18n/V2LanguageProvider';
import {beginIdentityChange, finishIdentityChange} from '../../src/features/v2-shell/model/identityEvents';
import {horsePublicationStorageKey} from '../../src/features/horse-publication/model/useHorsePublication';
import {bindHorsePrepare, bindHorseOwnerSnapshot} from '../../src/entities/horse-offer/model/publication';
import {prepareOwnerHorseDraftForm} from '../../src/features/horse-offer-edit/model/ownerHorseDraftForm';
import {buildHorseOfferDraftSaveInput} from '../../src/features/listing-create/model/horseOfferDraftSave';
import {applyHorseOfferPublicationConfirmationGroupChange} from '../../src/features/listing-create/model/horseOfferPublicationGate';

const id = n => '97000000-0000-4000-8000-' + String(n).padStart(12, '0');
const actor = {userId: id(1), identityId: id(2)}, offerId = id(3), time = '2026-12-10T12:00:00.000Z';
const listeners = new Set();
let currentUser = actor.userId, currentIdentity = actor.identityId, profileGate = null;
const row = {content_type:'horse_offer', content_id:offerId, offer_id:offerId, identity_id:actor.identityId,
  offer_type:'sale', status:'draft', title:'Saved horse draft', description:'Saved description remains in the existing draft.',
  price_amount:null, price_type:'contact', currency:'EUR', market_country_code:'EE', horse_location_country_code:'EE',
  horse_name:'Synthetic horse', birth_year:2018, sex:null, breed:null, color:null, height_cm:null, discipline:null,
  training_level:null, suitability:null, health_notes:null, behavior_notes:null, city:null, region:null,
  location_text:null, horse_lat:null, horse_lng:null, image_url:null, images:[], details:{schema_version:1,branch:'specific'},
  published_at:null, active_until:null, created_at:time, updated_at:time, held_at:null, paused_at:null, closed_at:null,
  rejected_at:null, archived_at:null, edit_revision:'12', saved_confirmation:null};
const session = () => currentUser ? {user:{id:currentUser},access_token:'synthetic-test-session'} : null;
const policies = ['marketplace-general','horse-offer-ee'].map((key,index) => ({
  policy_document_id:id(40+index), policy_key:key, policy_version:'1', country_code:'EE', locale:'et-EE',
  title:'Synthetic policy', summary:'Synthetic summary', body_text:'Synthetic policy body', content_hash:'a'.repeat(64),
  metadata:null, accepted:true, acceptance_id:id(50+index), accepted_at:time,
}));
const prohibited = action => {fixture.writes.push(action); throw Error('Unexpected synthetic write: '+action);};
function chain(work) {
  const query = {select(){return query;},eq(){return query;},order(){return query;},range(){return query;},
    setHeader(){return query;},abortSignal(){return query;},maybeSingle(){return Promise.resolve().then(work);},
    then(resolve,reject){return Promise.resolve().then(work).then(resolve,reject);},
    update(){return prohibited('table-update');},insert(){return prohibited('table-insert');},delete(){return prohibited('table-delete');}};
  return query;
}
export const fixture = {
  actor, offerId, row, calls:[], writes:[], events:[], profileReads:0, statusUnknown:false,
  supabase:{
    auth:{getUser:async()=>({data:{user:currentUser?{id:currentUser}:null},error:null}),
      getSession:async()=>({data:{session:session()},error:null}),
      onAuthStateChange(fn){listeners.add(fn);return {data:{subscription:{unsubscribe(){listeners.delete(fn);}}}};}},
    from(table){
      let columns='';const query=chain(async()=>{
        if(table==='profiles'&&columns==='language')return {data:{language:'et'},error:null};
        if(table==='profiles'&&columns==='active_identity_id'){
          fixture.profileReads++;const gate=profileGate;if(gate)await gate.promise;
          return {data:{active_identity_id:currentIdentity},error:null};
        }
        if(table==='store_categories')return {data:[],count:0,error:null};
        throw Error('Unexpected synthetic table read '+table+'/'+columns);
      });query.select=value=>{columns=value;return query;};return query;
    },
    rpc(name){return chain(()=>{
      if(name==='current_user_has_identity_access')return {data:true,error:null};
      if(name==='get_my_horse_offer_store_categories_v1')return {data:{offer_id:offerId,identity_id:actor.identityId,category_ids:[]},error:null};
      if(name==='get_my_required_publication_policy_status_v1')return {data:policies,error:null};
      return prohibited('rpc:'+name);
    });},
  },
  holdProfile(){if(profileGate)throw Error('Profile gate already held');let release,reject;
    const promise=new Promise((yes,no)=>{release=yes;reject=no;});profileGate={promise,release,reject};},
  releaseProfile(){const gate=profileGate;profileGate=null;gate?.release();},
  rejectProfile(){const gate=profileGate;profileGate=null;gate?.reject(Error('Synthetic unknown owner read'));},
  focus(){window.dispatchEvent(new Event('focus'));},
  changeIdentity(next=id(99)){const change=beginIdentityChange(actor.userId);currentIdentity=next;finishIdentityChange(change);},
  logout(){currentUser=null;for(const listener of listeners)listener('SIGNED_OUT',null);},
  seedUnknownOperation(){
    const content=buildHorseOfferDraftSaveInput(prepareOwnerHorseDraftForm(bindHorseOwnerSnapshot(row,actor,offerId).detail));
    const command=bindHorsePrepare({expectedUserId:actor.userId,expectedIdentityId:actor.identityId,requestKey:id(60),
      offerId,expectedRevision:row.edit_revision,content,gallery:[],
      confirmations:applyHorseOfferPublicationConfirmationGroupChange('sale',true),
      policySnapshot:policies.map(p=>({documentId:p.policy_document_id,version:p.policy_version,contentHash:p.content_hash,accepted:true}))},actor,offerId);
    const key=horsePublicationStorageKey(actor,offerId),value=JSON.stringify({version:1,requestKey:command.requestKey,command,
      attemptId:id(61),preparation:[],dispatched:[]});
    localStorage.setItem(key,value);fixture.statusUnknown=true;window.dispatchEvent(new StorageEvent('storage',{key,newValue:value}));
  },
  async transport(url,init){
    const target=new URL(typeof url==='string'?url:url.url,location.origin);
    if(target.origin!==location.origin||!target.pathname.startsWith('/api/v2/horse-publication/'))return prohibited('fetch:'+target.pathname);
    const action=target.pathname.split('/').at(-1);fixture.calls.push(action);
    if(init?.method!=='POST')throw Error('Unexpected HTTP method');
    if(action==='owner-read')return Response.json(structuredClone(row));
    if(action==='owner-location')return Response.json({location:null});
    if(action==='status'&&fixture.statusUnknown)return Response.json({error:'outcome_unknown'},{status:503});
    return prohibited(action);
  },
};
localStorage.clear();
window.fetch=(...args)=>fixture.transport(...args);
window.addEventListener('focus',()=>fixture.events.push({kind:'focus'}));
document.addEventListener('change',event=>{
  if(event.target instanceof HTMLInputElement&&event.target.type==='file')fixture.events.push({kind:'file-change',
    files:event.target.files?.length,disabled:event.target.matches(':disabled'),
    editorMode:document.querySelector('[data-owner-horse-offer-edit-mode]')?.getAttribute('data-owner-horse-offer-edit-mode')});
},true);
window.__horseDraftPhotos=fixture;
const root=createRoot(document.getElementById('root'));
root.render(<StrictMode><V2LanguageProvider><OwnerHorseOfferEditor userId={actor.userId} offerId={offerId}/></V2LanguageProvider></StrictMode>);

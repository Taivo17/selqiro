import React, {StrictMode, useSyncExternalStore} from 'react';
import {createRoot} from 'react-dom/client';
import NewsPage from '../../src/features/news/components/NewsPage';
import V2Shell from '../../components/v2/layout/V2Shell';
import ListingReturnBackButton from '../../src/features/listing-navigation/components/ListingReturnBackButton';
import ServiceReturnBackLink from '../../src/features/service-navigation/components/ServiceReturnBackLink';
import JobReturnBackLink from '../../src/features/jobs/components/JobReturnBackLink';
import {ConversationViewportSample,DisclosureSamples} from './mobile-browser-samples';
const U='11111111-1111-4111-8111-111111111111', I='22222222-2222-4222-8222-222222222222', OTHER='66666666-6666-4666-8666-666666666666';
const uuid=n=>String(n).padStart(8,'0')+'-3333-4333-8333-333333333333';
let controller=new AbortController(),actor={expectedUserId:U,expectedIdentityId:I,accessToken:'synthetic.news.bearer',generation:1,signal:controller.signal};
const listeners=new Set(), subscribe=fn=>{listeners.add(fn);return()=>listeners.delete(fn);};
const isCurrent=value=>value===actor&&!value.signal.aborted;
export const fixture={requests:[],hasNew:false,pending:false,release:null,avatarUrl:'https://profile-media.example.invalid/storage/v1/object/public/profile-media/managed-a.webp',actor:()=>actor,subscribe,isCurrent,
  refresh(){const old=actor;controller.abort();controller=new AbortController();actor={...old,generation:old.generation+1,signal:controller.signal};for(const fn of listeners)fn();},
  changeIdentity(){controller.abort();controller=new AbortController();actor={...actor,expectedIdentityId:OTHER,generation:actor.generation+1,signal:controller.signal};for(const fn of listeners)fn();},
};
export function useActor(){const value=useSyncExternalStore(subscribe,()=>actor,()=>null);return {actor:value,loading:false,anonymous:!value,error:null,isCurrent,refresh:fixture.refresh};}
export function useIdentitySwitcher(){
  const {actor:current}=useActor();
  const identities=[{id:I,displayName:'Fixture profile with a long name',type:'private',avatarUrl:null},{id:OTHER,displayName:'Other fixture profile',type:'business',avatarUrl:null}];
  return {identities,activeIdentity:identities.find(item=>item.id===current.expectedIdentityId),loading:false,switchingIdentityId:null,error:null,errorKind:null,
    retryIdentityCheck:()=>{},switchIdentity:async()=>{fixture.changeIdentity();return {changed:true};}};
}
const publisher=(i=0)=>({identityId:i?uuid(30+i):actor.expectedIdentityId,slug:'profile-'+i,displayName:i?'Profile '+i:actor.expectedIdentityId===I?'Own profile':'Switched profile',avatarUrl:i===0?fixture.avatarUrl:i===1?'https://profile-media.example.invalid/storage/v1/object/public/profile-media/legacy.webp':null});
const card=(n,p)=>({content_type:'listing',content_id:String(n),offer_type:null,title:'News listing '+n,description_preview:null,
  price:{version:1,kind:'fixed',amount:'25',currency:'EUR',legacy_text:null,legacy_amount:null},terms:{version:1,transaction_kind:'sale',rental_period:null},
  category:null,subcategory:null,detail_category:null,condition:null,country:'EE',city:'Türi',image_url:null,
  seller_name:p.displayName,seller_slug:p.slug,seller_avatar_url:null,seller_type:'private',created_at:'2026-12-15T10:00:00Z'});
const service=(n,p)=>({schema_version:1,content_type:'service',content_id:uuid(5000+n),identity_id:p.identityId,title:'News service '+n,
  description:'Public service description',category:null,subcategory:null,price_type:['fixed','from','hourly','contact'][(n-1)%4],
  price_amount:n%4?'45':null,currency:'EUR',country:'EE',city:'Türi',location_label:null,
  images:n%4?[{id:uuid(10000+n),url:'/api/v2/service-media/'+uuid(5000+n)+'/0'}]:[],
  seller_name:p.displayName,seller_slug:p.slug,seller_type:'business',published_at:'2026-12-15T10:00:00Z',updated_at:'2026-12-15T10:00:00Z'});
const job=(n,p)=>({schema_version:1,content_type:'job',content_id:uuid(7000+n),identity_id:p.identityId,status:'published',
  content:{title:'News job '+n,description:'Work with a local team. Clear public job description.',category:'engineering',countryCode:'EE',city:'Türi',locationLabel:null,
    workplaceType:n%3===2?'remote':'on_site',employmentType:n%3===0?'task':'permanent',workingTime:n%3===0?null:'full_time',
    salaryMin:n%3===0?'125.51':'1250.51',salaryMax:n%3===0?null:'2400',salaryCurrency:n%3===0?'USD':'EUR',salaryPeriod:n%3===0?'task':'month'},
  created_at:'2026-12-15T08:00:00Z',updated_at:'2026-12-15T10:00:00Z',published_at:'2026-12-15T09:00:00Z',active_until:'2027-01-15T09:00:00Z',
  employer:{name:p.displayName,slug:p.slug,logo_url:p.avatarUrl,identity_type:'business'}});
const notice=p=>({id:uuid(90),identityId:p.identityId,text:'Public announcement. '+('Useful local information. '.repeat(24)),firstPublishedAt:'2026-12-15T09:00:00Z',updatedAt:'2026-12-15T10:00:00Z',photos:[{id:uuid(91),width:640,height:480},{id:uuid(92),width:640,height:480}]});
let nextSnapshot=400;
const common=q=>({contract:'profile-news-v3',actorUserId:q.expectedUserId,actorIdentityId:q.expectedIdentityId,snapshot:q.snapshot||uuid(nextSnapshot++),periodOffset:q.periodOffset??0,
  windowStart:new Date(Date.UTC(2026,11,8-(q.periodOffset??0)*7,11)).toISOString(),windowEnd:new Date(Date.UTC(2026,11,15-(q.periodOffset??0)*7,11)).toISOString(),expiresAt:'2026-12-15T13:00:00Z'});
const baseFetch=window.fetch.bind(window);
window.fetch=async(url,init)=>{
  if(url!=='/api/v2/news')return baseFetch(url,init);
  const q=JSON.parse(init.body);fixture.requests.push(q);
  if(fixture.pending&&q.mode==='publisher')await new Promise(resolve=>{fixture.release=resolve;});
  let wire;
  if(q.mode==='refresh-check')wire={contract:'profile-news-v3',mode:q.mode,actorUserId:q.expectedUserId,actorIdentityId:q.expectedIdentityId,snapshot:q.snapshot,hasNew:fixture.hasNew};
  else if(q.mode==='publisher'){
    const p={...publisher(),identityId:q.publisherIdentityId},offset=q.cursor?24:0;
    wire={...common(q),mode:q.mode,publisher:p,kind:q.kind,items:q.kind==='announcements'?[notice(p)]:Array.from({length:offset?6:24},(_,n)=>(q.kind==='jobs'?job:q.kind==='services'?service:card)(n+offset+1,p)),nextCursor:q.kind!=='announcements'&&!offset?'c24':null};
  }else{
    const start=q.cursor?10:0,count=q.cursor?2:10;
    wire={...common(q),mode:'groups',groups:Array.from({length:count},(_,n)=>{const index=n+start,p=publisher(index),onlyServices=index===1||index===2,onlyJobs=index===3||index===4;return {publisher:p,anchor:'2026-12-15T10:00:00Z',previews:onlyServices||onlyJobs?[]:Array.from({length:4},(_,j)=>card(index*10+j+1,p)),services:index<3?Array.from({length:index===0?4:index},(_,j)=>service(index*100+j+1,p)):[],jobs:index===0||onlyJobs?Array.from({length:index===0?4:index-2},(_,j)=>job(index*100+j+1,p)):[],announcement:index===0?notice(p):null,hasMoreListings:!onlyServices&&!onlyJobs,hasMoreServices:index===0,hasMoreJobs:index===0,hasMoreAnnouncements:false};}),nextCursor:q.cursor?null:'g10',hasOlder:(q.periodOffset??0)<2,hasFollowedProfiles:true};
  }
  return new Response(JSON.stringify(wire),{status:200,headers:{'content-type':'application/json'}});
};
window.__news=fixture;
const id=window.location.pathname.match(/^\/v2\/listing\/(\d+)$/)?.[1];
const serviceId=window.location.pathname.match(/^\/v2\/service\/([0-9a-f-]{36})$/)?.[1];
const jobId=window.location.pathname.match(/^\/v2\/job\/([0-9a-f-]{36})$/)?.[1];
createRoot(document.getElementById('root')).render(<StrictMode><V2Shell>
  {window.location.pathname==='/v2/messages/7'?<ConversationViewportSample/>:window.location.pathname==='/v2/layout-checks'?<DisclosureSamples/>:id?<div><h1>Public listing detail {id}</h1><ListingReturnBackButton listingId={id} className="rounded-full border bg-white p-4"/></div>:serviceId?<div><h1>Public service detail {serviceId}</h1><ServiceReturnBackLink serviceId={serviceId}/></div>:jobId?<div><h1>Public job detail {jobId}</h1><JobReturnBackLink jobId={jobId}/></div>:<NewsPage/>}
</V2Shell></StrictMode>);

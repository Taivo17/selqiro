/** Browser fixture only. The session, queue, approved version and photo are synthetic. */
import {createRoot} from "react-dom/client";
import {getCatalogTranslation,type MessageCatalog,type TranslationParams} from "../../../lib/i18n/useTranslation";
import {AdvertisingDraftOwnerLease} from "../../../src/features/advertising-draft/model/ownerLease";
import type {ReviewHoldRead} from "../../../src/features/advertising-observation/model/reviewHold";
import AdvertisingDraftPage from "../../../src/features/advertising-draft/components/AdvertisingDraftPage";
import AdvertisingAdminPage from "../../../src/features/advertising-review/components/AdvertisingAdminPage";

type Photo = {bytes:string;sha256:string;width:number;height:number};
declare global {
  interface Window {
    testPhoto: Photo;
    reviewProbe: {reads:number; cancelled:number[]; returned:number[]; calls:string[]; release:(n:number)=>void; waiting:(n:number)=>boolean};
  }
}
const id=(n:number)=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const ownerPage=location.pathname==="/owner";
const journey=ownerPage || location.pathname==="/admin";
const actor={expectedUserId:id(ownerPage?19:1),expectedIdentityId:id(ownerPage?20:2),generation:1,
  accessToken:ownerPage?"synthetic-owner":"synthetic-admin",signal:new AbortController().signal};
const lease=new AdvertisingDraftOwnerLease();
const context={owner:lease.bind(actor),lease,ready:true,anonymous:false,error:null,refresh:()=>{}};
export function useFixtureOwner(){return context;}
const language=location.hash==="#en" ? "en" : "et";
document.documentElement.lang=language;
export function useFixtureTranslation<K extends string>(catalog:MessageCatalog<K>){
  return {language,t:(key:K,params?:TranslationParams)=>getCatalogTranslation(language,catalog,key,params)};
}

const {bytes,sha256,width,height}=window.testPhoto;
const image=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
const review={id:id(11),version:id(12),draftRevision:id(13),draftId:id(14),contentRevision:id(15),
  status:"approved",reason:null,reasonBundle:null,communicationLanguage:"et",linkCheck:"not_configured",
  submittedAt:Date.UTC(2026,11,26,8),decidedAt:Date.UTC(2026,11,26,8,2),publishable:false};
const photo={id:id(16),name:"test.webp",type:"image/webp",lastModified:0,byteLength:image.length,width,height,sha256};
const fit={mode:"contain",focus_x:500,focus_y:500,zoom:1000};
const fields={advertiserName:"Näidistöökoda",headline:"Jalgrataste talvine hooldus",description:"Broneeri sobiv hooldusaeg.",
  destinationUrl:"https://example.com/hooldus/"+'a'.repeat(90),countryCode:"EE",surface:"services",scope:"country",centerId:"",radiusKm:"25"};
const draft={draftId:review.draftId,contentRevision:review.contentRevision,photo,
  fields:JSON.stringify({version:3,fields,presentation:{format:"banner",desktop:fit,mobile:fit}})};
const pending={...review,status:"pending",version:review.id,decidedAt:null};
const identityId=id(20);
const gates=new Map<number,()=>void>();
const probe:Window["reviewProbe"]={reads:0,cancelled:[],returned:[],calls:[],
  waiting:n=>gates.has(n),release(n){const release=gates.get(n);if(!release)throw Error("missing_gate");gates.delete(n);release();}};
window.reviewProbe=probe;

// Only the read under test goes over the loopback connection. No account data is transmitted.
const localRead=window.fetch.bind(window);
if(!journey)window.fetch=async (input,init)=>{
  const path=String(input);
  const base="/api/v2/advertising-review/";
  const action=path.startsWith(base)?path.slice(base.length):"unexpected";
  probe.calls.push(action);
  if(init?.method!=="POST")throw Error("unexpected_method");
  if(action==="admin-list")return Response.json({items:[{review:pending,identityId,
    advertiserName:fields.advertiserName,countryCode:"EE",surface:"services",scope:"country"}],nextCursor:null});
  if(action==="admin-detail")return Response.json({review,identityId,
    record:{revision:review.draftRevision,savedAt:review.submittedAt-1000,draft}});
  if(action==="admin-photo")return new Response(image,{headers:{"content-type":"image/webp"}});
  throw Error("unexpected_operation");
};

const readHold:ReviewHoldRead=async (who,selected,signal)=>{
  const n=++probe.reads;
  if(who!==actor || selected.reviewId!==review.id || selected.reviewVersion!==review.version ||
     selected.draftRevision!==review.draftRevision)throw Error("wrong_selection");
  signal.addEventListener("abort",()=>probe.cancelled.push(n),{once:true});
  const response=await localRead("/hold/"+n,{cache:"no-store",credentials:"omit",redirect:"error",signal});
  if(!response.ok)throw Error("read_failed");
  const status=await response.json();
  // Delay two deliveries after the server replies. Even an aborted delivery
  // is deliberately returned to the real client, exercising its stale guard.
  if(n===2 || n===3)await new Promise<void>(resolve=>gates.set(n,resolve));
  probe.returned.push(n);
  return {...selected,status};
};
createRoot(document.getElementById("root")!).render(
  <main className="mx-auto w-full min-w-0 max-w-7xl px-4 pt-6 sm:px-5 sm:pt-8 pb-8">
    {ownerPage ? <AdvertisingDraftPage/> : <AdvertisingAdminPage readHold={journey?undefined:readHold}/>}
  </main>
);

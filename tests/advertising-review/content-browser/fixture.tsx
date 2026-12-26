/** Browser fixture only. The session, queue, approved version and photo are synthetic. */
import {createRoot} from "react-dom/client";
import {getCatalogTranslation,type MessageCatalog,type TranslationParams} from "../../../lib/i18n/useTranslation";
import {AdvertisingDraftOwnerLease} from "../../../src/features/advertising-draft/model/ownerLease";
import AdvertisingDraftPage from "../../../src/features/advertising-draft/components/AdvertisingDraftPage";
import AdvertisingAdminPage from "../../../src/features/advertising-review/components/AdvertisingAdminPage";

const id=(n:number)=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const ownerPage=location.pathname==="/owner";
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
createRoot(document.getElementById("root")!).render(
  <main className="mx-auto w-full min-w-0 max-w-7xl px-4 pt-6 sm:px-5 sm:pt-8 pb-8">
    {ownerPage ? <AdvertisingDraftPage/> : <AdvertisingAdminPage/>}
  </main>
);

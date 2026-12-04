import {privateUploadHttp,type UploadFetch} from "../../../entities/listing/api/privateUploadHttp";
import {isUploadUuid} from "../../../entities/listing/model/privatePublicationUpload";
import {readWebObjectBytes} from "../web/webObjectHttp";
import {verifiedWebByteCache, type VerifiedWebByteCache, type VerifiedWebIdentity} from "../web/verifiedWebByteCache";
import {isPublicMediaVariant, type PublicMediaVariant} from "../web/fixedMediaVariant";
import {publicMediaVariantCache, type PublicMediaVariantCache} from "../web/publicMediaVariantCache";
import {serviceConfig,type WorkerConfig} from "./cleanupOne";
import {row,isHash,fail} from "./finalContract";
export type ListingMediaFailure = Readonly<{
 stage: "binding_request" | "binding_response" | "binding_absent" | "object_read" | "object_integrity"
  | "recheck_request" | "recheck_response" | "recheck_absent" | "binding_changed" | "variant";
 status: number;
 databaseCode?: string;
 transportCode?: "outcome_unknown" | "aborted" | "invalid_response" | "unauthorized";
 elapsedMs?: number;
}>;
export type ManagedMediaOwner = Readonly<{
 userId:string;identityId:string;accessToken:string;publicKey:string;
}>;
export type ManagedMediaKind = "listing" | "horse_offer" | "service";
const mediaContracts = {
 listing: { public: "get_public_listing_media_binding_v1", owner: "get_my_listing_media_binding_v2" },
 horse_offer: { public: "get_public_horse_media_binding_v1", owner: "get_my_horse_media_binding_v1" },
 service: { public: "get_public_service_media_binding_v1", owner: "get_my_service_media_binding_v1" },
} as const;
/** Serves an authorized WEB image through the stable public or owner media route.
 * Only verified immutable bytes may be reused privately. Readiness, authorization
 * and bindings are never cached. Every response rechecks eligibility after its
 * byte read, including cache hits. No SOURCE, redirects or private URL disclosure. */
export function createManagedMediaHandler(kind:ManagedMediaKind,config:WorkerConfig,fetcher:UploadFetch=fetch,
 owner?:ManagedMediaOwner,onFailure?:(failure:ListingMediaFailure)=>void,
 options: {cache?: VerifiedWebByteCache; variant?: PublicMediaVariant; variants?: PublicMediaVariantCache} = {}) {
 const {origin,headers}=serviceConfig(config);
 if(kind!=="listing"&&kind!=="horse_offer"&&kind!=="service")return fail("input");
 const contract=mediaContracts[kind];
 const cache=options.cache??verifiedWebByteCache(fetcher);
 const variant=options.variant,variants=variant?(options.variants??publicMediaVariantCache(fetcher)):undefined;
 if(owner&&(!isUploadUuid(owner.userId)||!isUploadUuid(owner.identityId)||!owner.accessToken||!owner.publicKey))return fail("input");
 return async function serve(attemptId:string,ordinalText:string,signal?:AbortSignal):Promise<Response> {
  const started=performance.now(),timings=new Map<string,number>();
  const duration=(start:number)=>Math.min(120_000,Math.max(0,Math.round(performance.now()-start)));
  let failure:ListingMediaFailure|undefined,cacheState:"hit"|"miss"|"unused"="unused",variantCacheState:"hit"|"miss"|"unused"="unused";
  const timed=async<T>(name:string,work:()=>Promise<T>):Promise<T>=>{
   const begin=performance.now();try{return await work();}finally{timings.set(name,duration(begin));}
  };
  const out=(status:number,body:Uint8Array|null=null)=>new Response(body===null?null:new Uint8Array(body).buffer,{status,headers:{
   "Cache-Control":"private, no-store, max-age=0","Content-Type":body?"image/webp":"text/plain",
   "X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Cross-Origin-Resource-Policy":"same-origin",
   "Server-Timing":[...timings].map(([name,value])=>`${name};dur=${value}`).concat(`media;dur=${duration(started)}`,`media_cache;desc="${cacheState}"`,`variant_cache;desc="${variantCacheState}"`).join(", "),
   ...(status>=500&&failure?{"X-Selqiro-Media-Stage":failure.stage}:{})}});
  if(typeof attemptId!=="string"||attemptId.length!==36||!isUploadUuid(attemptId)||typeof ordinalText!=="string"||ordinalText.length!==1||!/^\d$/.test(ordinalText))return out(404);
  if(variant!==undefined&&(!isPublicMediaVariant(variant)||owner))return out(400);
  const ordinal=Number(ordinalText);
  let stage:ListingMediaFailure["stage"]="binding_request",reported=false;
  const report=(value:ListingMediaFailure)=>{
   if(reported)return;reported=true;
   // Finite step/status only: never include tokens, paths, object data or RPC messages.
   failure={...value,elapsedMs:duration(started)};
   try{if(!signal?.aborted)onFailure?.(failure);}catch{/* Diagnostics cannot alter the media decision. */}
  };
  const get=async(recheck=false)=>{
   stage=recheck?"recheck_request":"binding_request";
   const res=await privateUploadHttp(fetcher,origin+"/rest/v1/rpc/"+(owner?contract.owner:contract.public),
    {method:"POST",headers:owner?{apikey:owner.publicKey,authorization:"Bearer "+owner.accessToken,"content-type":"application/json"}:headers,
     body:JSON.stringify({p_attempt_id:attemptId,p_ordinal:ordinal,...(owner?{p_expected_user_id:owner.userId,p_expected_identity_id:owner.identityId}:{})})},
    {signal,responseBytes:4096,readErrorStatuses:[400,401,403,404,409,429,500,503]});
   if(res.status!==200){
    const code=res.json&&typeof res.json==="object"&&!Array.isArray(res.json)?(res.json as Record<string,unknown>).code:null;
    const databaseCode=typeof code==="string"&&/^(?:[0-9A-Z]{5}|PGRST[0-9]{3})$/.test(code)?code:undefined;
    report({stage,status:res.status,...(databaseCode?{databaseCode}:{})});
    return fail("outcome_unknown");
   }
   if(res.json===null){report({stage:recheck?"recheck_absent":"binding_absent",status:404});return null;}
   stage=recheck?"recheck_response":"binding_response";
   const b=row(res.json,["schema_version","attempt_id","ordinal","bucket_id","object_path","sha256","bytes"]);
   if(b.schema_version!==1||b.attempt_id!==attemptId||b.ordinal!==ordinal||b.bucket_id!=="listing-publication-private"||
    typeof b.object_path!=="string"||!b.object_path.startsWith("v1/"+attemptId+"/")||
    b.object_path.match(/^v1\/[0-9a-f-]{36}\/[0-9a-f-]{36}\/web-v1\.webp$/)?.[0]!==b.object_path||
    !isUploadUuid(b.object_path.split("/")[2])||!isHash(b.sha256)||!Number.isSafeInteger(b.bytes)||Number(b.bytes)<20||Number(b.bytes)>4*1024*1024)return fail("response");
   return b;
  };
  try {
   const binding=await timed("binding",()=>get());if(binding===null)return out(404);
   if(signal?.aborted)return out(503);
   const identity:VerifiedWebIdentity={projectOrigin:origin,kind,audience:owner?"owner":"public",
    bucket:String(binding.bucket_id),path:String(binding.object_path),sha256:String(binding.sha256),bytes:Number(binding.bytes)};
   let bytes=variant&&variants?variants.get(identity,variant):null;
   if(variant)variantCacheState=bytes===null?"miss":"hit";
   if(bytes===null){
   bytes=cache.get(identity);cacheState=bytes===null?"miss":"hit";
   if(bytes===null){
    stage="object_read";
    bytes=await timed("object",()=>readWebObjectBytes(fetcher,origin+"/storage/v1/object/authenticated/"+binding.bucket_id+"/"+binding.object_path,
     headers,Number(binding.bytes),"image/webp",signal));
    stage="object_integrity";
    const begin=performance.now();
    const verified=bytes!==null&&cache.verifyAndStore(identity,bytes);
    timings.set("verify",duration(begin));
    if(bytes===null||!verified){report({stage:"object_integrity",status:503});return out(503);}
   }
   if(variant&&variants){
    stage="variant";
    bytes=await timed("variant",()=>variants.derive(identity,variant,bytes!,signal));
   }
   }
   const after=await timed("recheck",()=>get(true));if(after===null)return out(404);
   if(Object.keys(binding).some(k=>binding[k]!==after[k])){report({stage:"binding_changed",status:503});return out(503);}
   if(signal?.aborted)return out(503);
   return out(200,bytes);
  }catch(error){
   const code=error&&typeof error==="object"&&"code"in error?error.code:undefined;
   const transportCode=typeof code==="string"&&["outcome_unknown","aborted","invalid_response","unauthorized"].includes(code)
    ?code as ListingMediaFailure["transportCode"]:undefined;
   report({stage,status:503,...transportCode?{transportCode}:{}});return out(503);
  }
 };
}

/** Existing listing callers retain their domain and exact public API. A horse
 * URL can only use the separately authorized horse binding contract. */
export function createListingMediaHandler(config:WorkerConfig,fetcher:UploadFetch=fetch,
 owner?:ManagedMediaOwner,onFailure?:(failure:ListingMediaFailure)=>void) {
 return createManagedMediaHandler("listing",config,fetcher,owner,onFailure);
}

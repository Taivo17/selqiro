const {loader, jsonResponse, deferred} = require('../helpers/jobs-public-loader.cjs');
const load = loader();
const {parseNewsResponse} = load('src/entities/news/model/protocol.ts');
const {NewsSession} = load('src/features/news/model/newsSession.ts');
const {NewsError} = load('src/features/news/model/types.ts');
const U='11111111-1111-4111-8111-111111111111', I='22222222-2222-4222-8222-222222222222';
const P='33333333-3333-4333-8333-333333333333', S='44444444-4444-4444-8444-444444444444';
const A='55555555-5555-4555-8555-555555555555', OTHER='66666666-6666-4666-8666-666666666666';
const publisher=(extra={})=>({identityId:P,slug:'public-publisher',displayName:'Public publisher',avatarUrl:null,...extra});
const listing=(id='1',extra={})=>({content_type:'listing',content_id:String(id),offer_type:null,title:'Listing '+id,
  description_preview:'Public description',price:{version:1,kind:'fixed',amount:'25',currency:'EUR',legacy_text:null,legacy_amount:null},
  terms:{version:1,transaction_kind:'sale',rental_period:null},category:'vehicles',subcategory:null,detail_category:null,
  condition:null,country:'EE',city:'Türi',image_url:null,seller_name:'Public publisher',seller_slug:'public-publisher',seller_avatar_url:null,
  seller_type:'private',created_at:'2026-12-15T10:00:00Z',...extra});
const serviceId=(n=1)=>String(n).padStart(8,'0')+'-7777-4777-8777-777777777777';
const jobId=(n=1)=>String(n).padStart(8,'0')+'-8888-4888-8888-888888888888';
const job=(n=1,extra={})=>({...require('../helpers/jobs-public-loader.cjs').job(),content_id:jobId(n),identity_id:P,
  content:{...require('../helpers/jobs-public-loader.cjs').job().content,title:'News job '+n},
  employer:{name:'Public publisher',slug:'public-publisher',logo_url:null,identity_type:'business'},
  created_at:'2026-12-15T08:00:00Z',updated_at:'2026-12-15T10:00:00Z',published_at:'2026-12-15T09:00:00Z',active_until:'2027-01-15T09:00:00Z',...extra});
const service=(n=1,extra={})=>({schema_version:1,content_type:'service',content_id:serviceId(n),identity_id:P,title:'Service '+n,
  description:'Public service description',category:null,subcategory:null,price_type:'fixed',price_amount:'45',currency:'EUR',
  country:'EE',city:'Türi',location_label:null,images:[{id:serviceId(n+1000),url:'/api/v2/service-media/'+serviceId(n)+'/0'}],
  seller_name:'Public publisher',seller_slug:'public-publisher',seller_type:'business',published_at:'2026-12-15T10:00:00Z',updated_at:'2026-12-15T10:00:00Z',...extra});
const announcement=(extra={})=>({id:A,identityId:P,text:'A separate public announcement.',firstPublishedAt:'2026-12-15T09:00:00Z',updatedAt:'2026-12-15T10:30:00Z',photos:[],...extra});
const group=(extra={})=>({publisher:publisher(),anchor:'2026-12-15T10:00:00Z',previews:[1,2,3,4].map(id=>listing(id)),services:[],announcement:announcement(),hasMoreListings:true,hasMoreServices:false,jobs:[],hasMoreJobs:false,hasMoreAnnouncements:false,...extra});
const common=(extra={})=>({contract:'profile-news-v3',actorUserId:U,actorIdentityId:I,snapshot:S,windowStart:'2026-12-08T11:00:00Z',windowEnd:'2026-12-15T11:00:00Z',periodOffset:0,expiresAt:'2026-12-15T13:00:00Z',...extra});
const groups=(extra={})=>({...common(),mode:'groups',groups:[group()],nextCursor:null,hasOlder:true,hasFollowedProfiles:true,...extra});
const collection=(extra={})=>({...common(),mode:'publisher',publisher:publisher(),kind:'listings',items:[listing('1')],nextCursor:null,...extra});
const check=(extra={})=>({contract:'profile-news-v3',mode:'refresh-check',actorUserId:U,actorIdentityId:I,snapshot:S,hasNew:false,...extra});
const actor=(extra={})=>({expectedUserId:U,expectedIdentityId:I,accessToken:'synthetic.captured.bearer',generation:1,signal:new AbortController().signal,...extra});
function fixture(handler) {
  const abort=new AbortController(), who=actor({signal:abort.signal}), calls=[];let current=true;
  const session=new NewsSession({actor:who,isCurrent:()=>current,client:{read:async(who,query,signal)=>{
    calls.push({who,query,signal});return handler?handler(query,signal):parseNewsResponse(query.mode==='publisher'?collection():query.mode==='refresh-check'?check():groups());
  }}});
  return {session,calls,actor:who,abort,invalidate(){current=false;abort.abort();session.retire();}};
}
module.exports={loader,load,jsonResponse,deferred,parseNewsResponse,NewsSession,NewsError,U,I,P,S,A,OTHER,publisher,listing,service,serviceId,job,jobId,announcement,group,common,groups,collection,check,actor,fixture};

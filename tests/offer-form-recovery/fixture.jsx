// Actual React editor components, owner/publication/location hooks and strict models.
// Only remote boundaries, policy/category catalogs, photos and unrelated cards are synthetic.
import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createClient} from '@supabase/supabase-js';
import ServiceEditor from '../../src/features/service-editor/components/ServiceEditor.tsx';
import JobEditorPage from '../../src/features/jobs/components/JobEditorPage.tsx';
import {bindServiceOwnerSnapshot} from '../../src/entities/service/model/servicePublication.ts';
import {OfferLocationError} from '../../src/entities/location/model/offerLocation.ts';
const U='11111111-1111-4111-8111-111111111111', I='22222222-2222-4222-8222-222222222222';
const S='33333333-3333-4333-8333-333333333333', A='44444444-4444-4444-8444-444444444444';
const E='55555555-5555-4555-8555-555555555555', P='66666666-6666-4666-8666-666666666666', R='77777777-7777-4777-8777-777777777777';
const T='2026-12-01T10:00:00.000Z', actor={userId:U,identityId:I}, params=new URLSearchParams(location.search);
const scenario=params.get('case')||'create', operations=new Map(), abort=new AbortController();
const point=name=>({country_code:'EE',country_name:'Eesti',place_name:name,region_name:'',latitude:name==='Paide'?58.885:58.378,
 longitude:name==='Paide'?25.558:26.729,precision:'locality',source:'geoapify',source_id:`fixture-${name}`,source_kind:'city'});
const suggestion=name=>({location:point(name),proof:`synthetic.${name}.proof`,expires_at:2000000000});
const policy=[{documentId:P,version:'1',contentHash:'a'.repeat(64),accepted:true}];
const content={serviceId:null,title:'Pooleli olnud teenus',description:'Sünteetiline kontroll',category:'vehicle_machinery',subcategory:null,
 priceType:'contact',priceAmount:null,currency:'EUR',country:'',city:'',location:null};
let row={schema_version:1,content_type:'service',actor_user_id:U,identity_id:I,service_id:S,edit_revision:'1',status:'published',
 content:{...content,serviceId:S},images:[],policy_snapshot:[{document_id:P,version:'1',content_hash:'a'.repeat(64)}],
 created_at:T,updated_at:T,published_at:T,sort_order:0};
const receipt=(command,state)=>({schema_version:1,content_type:'service',actor_user_id:U,identity_id:I,request_key:command.requestKey,
 state,attempt_id:A,service_id:S,edit_revision:'1',publication_event_id:state==='published'?E:null,slots:[]});
const key=`selqiro:v2:service-publication:1:${U}:${I}:create`;
const clone=value=>JSON.parse(JSON.stringify(value));
export const fixture={actor,scenario,routes:[],calls:[],defaultRequests:[],jobCalls:[],ownerAvailable:false,cancelFails:scenario==='cancel-failed',cancelReplyLost:scenario==='cancel-lost',
 policy:{snapshot:policy,loading:false,error:false,refresh(){},policy:null},
 categories:[{code:'vehicle_machinery',parentCode:null,labelEt:'Autoteenused',labelEn:'Vehicle services',sortOrder:1}],
 router:{replace:href=>fixture.routes.push(href)},
 context:null, client:null,
 async readOwner(readActor,serviceId,signal){
  if(signal.aborted||readActor.identityId!==I||serviceId!==S)throw Error('context_changed');
  if(!fixture.ownerAvailable)throw Error('outcome_unknown');
  return {...bindServiceOwnerSnapshot(clone(row),actor,S),location:null};
 },
 async request(readActor,action,body,signal){
  fixture.calls.push({action,body:clone(body)});
  if(signal.aborted||readActor.userId!==U||readActor.identityId!==I)throw Error('context_changed');
  if(action==='owner-read'||action==='owner-read-with-location'){
   if(!fixture.ownerAvailable)throw Error('outcome_unknown');
   return action==='owner-read'?clone(row):{snapshot:clone(row),location:null};
  }
  if(action==='status')return clone(operations.get(body.requestKey).result);
  if(action==='prepare'||action==='prepare-with-location'){
   const result=receipt(body,'prepared');operations.set(body.requestKey,{command:clone(body),result});return clone(result);
  }
  if(action==='cancel'){
   if(fixture.cancelFails)throw Error('outcome_unknown');
   const operation=operations.get(body.requestKey);operation.result=operation.result.state==='published'||scenario==='publish-race'?receipt(operation.command,'published'):receipt(operation.command,'cancelled');
   if(fixture.cancelReplyLost)throw Error('outcome_unknown');
   return clone(operation.result);
  }
  if(action==='publish'){
   const operation=operations.get(body.requestKey),command=operation.command;
   row={...row,content:{...command.content,serviceId:S}};operation.result=receipt(command,'published');return clone(operation.result);
  }
  throw Error(`Unexpected remote operation ${action}`);
 },
 readDefault(readActor,kind,signal){
  if(scenario!=='default')return Promise.resolve(null);
  return new Promise((resolve,reject)=>{
   const request={readActor,kind,signal,resolve,reject};fixture.defaultRequests.push(request);
   if(fixture.defaultRequests.length===1)queueMicrotask(()=>reject(new OfferLocationError('unavailable')));
  });
 },
 resolveDefault(name='Paide'){for(const request of fixture.defaultRequests)request.resolve(suggestion(name));},
 async suggest(){return [suggestion('Tartu')];},
};
fixture.context={actor:{expectedUserId:U,expectedIdentityId:I,accessToken:'synthetic-token',signal:abort.signal},
 loading:false,error:null,anonymous:false,isCurrent:value=>value===fixture.context.actor&&!abort.signal.aborted,refresh(){}};
const sdk=createClient('https://job-form-fixture.invalid','synthetic-public-key',{
 accessToken:async()=>'synthetic-token',auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
 global:{fetch:async(url,options)=>{
  const name=new URL(url).pathname.split('/').at(-1);fixture.jobCalls.push({name,args:JSON.parse(options.body)});
  if(name!=='get_my_job_policies_v1')throw Error(`Unexpected job RPC ${name}`);
  const fail=fixture.jobCalls.length===1;
  return new Response(JSON.stringify(fail?{code:'55P03',message:'synthetic row lock timeout'}:
   {schema_version:1,actor_user_id:U,identity_id:I,documents:[{documentId:P,version:'1',contentHash:'a'.repeat(64),title:'Näidistingimused',body:'Sünteetiline kontroll',locale:'et-EE'}]}),
   {status:fail?500:200,headers:{'content-type':'application/json'}});
 }},
});
fixture.client={rpc:sdk.rpc.bind(sdk),auth:{onAuthStateChange(){return{data:{subscription:{unsubscribe(){}}}}}}};
// Seed an unresolved prior operation exactly in the create scope: the same boundary
// that locks the new form after a lost response. No operation is dispatched here.
if(['retained','prepared','cancel-failed','cancel-lost','publish-race'].includes(scenario)){
 const command={expectedUserId:U,expectedIdentityId:I,requestKey:R,serviceId:null,expectedRevision:null,content,gallery:[],policySnapshot:policy};
 operations.set(R,{command,result:receipt(command,scenario==='retained'?'published':'prepared')});
 localStorage.setItem(key,JSON.stringify({version:1,requestKey:R,command,attemptId:A,dispatched:[],preparation:[]}));
}else localStorage.removeItem(key);
function App(){
 const [screen,setScreen]=useState(scenario==='job'?'home':'service'),[generation,setGeneration]=useState(0);
 fixture.remount=()=>setGeneration(value=>value+1);
 return screen==='home'?<button onClick={()=>setScreen('job')}>Ava tööpakkumise vorm</button>:
  screen==='job'?<JobEditorPage/>:<ServiceEditor key={generation} userId={U} serviceId={null}/>;
}
window.__offerRecovery=fixture;
createRoot(document.getElementById('root')).render(<React.StrictMode><App/></React.StrictMode>);

'use strict';
const {loader,U,I,J,P,deferred}=require('../helpers/jobs-public-loader.cjs');
const load=loader();
const {createBusinessAddressService}=load('src/server/profile-location/addressService.ts');
const R='44444444-4444-4444-8444-444444444444',NEXT='55555555-5555-4555-8555-555555555555';
const config={projectOrigin:'https://exampleproject.supabase.co',appOrigin:'https://app.example.test',
  publicKey:'synthetic-public-key',serviceKey:'synthetic-private-server-key'};
const owner={user_id:U,identity_id:I},signal=()=>new AbortController().signal;
const loc=(extra={})=>({country_code:'EE',country_name:'Eesti',place_name:'Paide',region_name:'Järva maakond',
  latitude:58.885,longitude:25.555,precision:'locality',source:'geoapify',source_id:'synthetic-paide-place',source_kind:'city',...extra});
const point=(extra={})=>({country_code:'EE',address_text:'Pärnu mnt 35 Paide',formatted_address:'Pärnu mnt 35, Paide, Eesti',
  latitude:58.88,longitude:25.55,source:'geoapify',source_id:'synthetic-house',source_kind:'building',...extra});
const patch=(extra={})=>({display_name:'Ettevõte',bio:'',website_url:'',country:'Eesti',city:'Paide',
  address_text:'Pärnu mnt 35 Paide',location_visibility:'exact',...extra});
const profile=(extra={})=>({...patch(),user_id:U,identity_id:I,identity_type:'business',revision:R,slug:'ettevote',...extra});
const snapshot=(p={},l=loc(),a=null)=>({profile:profile(p),location:l,address_point:a});
const suggest=(extra={})=>({...owner,expected_revision:R,address_text:point().address_text,location:{action:'keep'},language:'et',...extra});
const save=(extra={})=>({...owner,expected_revision:R,patch:patch(),location:{action:'keep'},address_point:{action:'keep'},...extra});
const raw=(extra={})=>({country_code:'ee',street:'Pärnu mnt',housenumber:'35',formatted:'Pärnu mnt 35, Paide, Eesti',
  lat:58.88,lon:25.55,result_type:'building',place_id:'synthetic-house',...extra});
const json=(value,status=200,headers={})=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json',...headers}});
const names=calls=>calls.map(call=>call[0]);
function fixture(options={}) {
  const calls=[],providers=[],before=options.before??snapshot();let selectedLocation,selectedPoint;
  const transport={authenticate:async(...args)=>{calls.push(['auth',...args.slice(0,2)]);if(options.authError)throw options.authError;},
    rpc:async(name,args,token)=>{
      calls.push([name,args,token]);if(options.rpc)return options.rpc(name,args,token);
      if(name==='get_my_profile_editor_v3')return before;
      if(name==='reserve_profile_location_lookup_v1')return options.budget??{allowed:true,retry_after_seconds:0};
      if(name==='prepare_profile_location_v1'){selectedLocation=args.p_location;return {selection_id:J};}
      if(name==='prepare_profile_address_point_v1'){selectedPoint=args.p_point;return {selection_id:P};}
      if(name==='save_my_profile_editor_v3')return options.after??snapshot({...before.profile,...args.p_patch,revision:NEXT},
        args.p_location_command.action==='select'?selectedLocation:args.p_location_command.action==='clear'?null:before.location,
        args.p_address_command.action==='select'?selectedPoint:args.p_address_command.action==='clear'?null:before.address_point);
      throw Error('unexpected RPC');
    }};
  const provider={configured:options.configured??true,suggest:async(...args)=>{providers.push(args);return options.points??[point()];}};
  const service=createBusinessAddressService(config,null,{transport,provider,now:()=>1800000000000});
  return {service,calls,providers};
}
module.exports={load,U,I,J,P,R,NEXT,config,owner,signal,loc,point,patch,profile,snapshot,suggest,save,raw,json,names,fixture,deferred};

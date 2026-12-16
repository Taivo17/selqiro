'use strict';
const {loader,deferred}=require('../helpers/jobs-public-loader.cjs');
const load=loader();
const U='11111111-1111-4111-8111-111111111111', I='22222222-2222-4222-8222-222222222222';
const V='33333333-3333-4333-8333-333333333333', A='44444444-4444-4444-8444-444444444444';
const token='synthetic.news.viewer';
const config={appOrigin:'https://news-test.example',projectOrigin:'https://abcdefghijklmnopqrst.supabase.co',
 publicKey:'synthetic-public',serviceKey:'must-never-send-service-key'};
const actor={expectedUserId:U,expectedIdentityId:I};
const command=(extra={})=>({...actor,mode:'groups',periodOffset:0,...extra});
const common={contract:'profile-news-v3',actorUserId:U,actorIdentityId:I,snapshot:V,
 windowStart:'2026-12-08T10:00:00Z',windowEnd:'2026-12-15T10:00:00Z',periodOffset:0,expiresAt:'2026-12-15T11:00:00Z'};
const page=(extra={})=>({...common,mode:'groups',groups:[],nextCursor:null,hasOlder:false,hasFollowedProfiles:false,...extra});
const publisher={identityId:A,slug:'public-publisher',displayName:'Public publisher',avatarUrl:null};
const collection=(extra={})=>({...common,mode:'publisher',publisher,kind:'listings',items:[],nextCursor:null,...extra});
const refresh=(extra={})=>({contract:'profile-news-v3',mode:'refresh-check',actorUserId:U,actorIdentityId:I,snapshot:V,hasNew:false,...extra});
const service=(extra={})=>({schema_version:1,content_type:'service',content_id:'77777777-7777-4777-8777-777777777777',
 identity_id:A,title:'Local repair service',description:'Public service description',category:'repair',subcategory:null,
 price_type:'hourly',price_amount:'25',currency:'EUR',country:'EE',city:'Test city',location_label:null,
 images:[{id:'88888888-8888-4888-8888-888888888888',url:'/api/v2/service-media/77777777-7777-4777-8777-777777777777/0'}],
 seller_name:'Public publisher',seller_slug:'public-publisher',seller_type:'private',
 published_at:'2026-12-15T09:00:00Z',updated_at:'2026-12-15T09:00:00Z',...extra});
const serviceGroup=(extra={})=>({publisher,anchor:'2026-12-15T09:00:00Z',previews:[],services:[service()],
 announcement:null,hasMoreListings:false,hasMoreServices:false,jobs:[],hasMoreJobs:false,hasMoreAnnouncements:false,...extra});
function request(body=command(),extra={}) {return new Request(config.appOrigin+'/api/v2/news',{
 method:'POST',headers:{host:new URL(config.appOrigin).host,origin:config.appOrigin,
 authorization:'Bearer '+token,'content-type':'application/json',...extra.headers},body:JSON.stringify(body),...extra});}
const response=(body,status=200,extra={})=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json',...extra}});
module.exports={load,deferred,U,I,V,A,token,config,actor,command,common,page,publisher,collection,refresh,service,serviceGroup,request,response};


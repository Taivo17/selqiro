'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const f=require('./client-fixtures.cjs');
const {parseNewsRequest,parseNewsResponse}=f.load('src/entities/news/model/protocol.ts');
const {parsePublicJob}=f.load('src/entities/job/model/jobParsers.ts');
const jobsGroup=(extra={})=>f.group({previews:[],hasMoreListings:false,services:[],announcement:null,jobs:[f.job()],...extra});
const page=(extra={})=>f.groups({groups:[jobsGroup()],...extra});

test('jobs-only and mixed publisher groups retain independent canonical job cards',()=>{
  assert.equal(parseNewsResponse(page()).groups[0].jobs[0].content_id,f.jobId(1));
  const group=parseNewsResponse(f.groups({groups:[f.group({services:[f.service()],jobs:[f.job()]})]})).groups[0];
  assert.equal(group.previews.length,4);assert.equal(group.services.length,1);assert.equal(group.jobs.length,1);assert.ok(group.announcement);
  assert.ok(Object.isFrozen(group.jobs));assert.deepEqual(group.jobs[0],parsePublicJob(f.job()));
});
test('job previews require four cards for has-more, distinct ids and at most four previews',()=>{
  const jobs=[1,2,3,4].map(n=>f.job(n));
  assert.equal(parseNewsResponse(page({groups:[jobsGroup({jobs,hasMoreJobs:true})]})).groups[0].jobs.length,4);
  for(const extra of [{jobs:[...jobs,f.job(5)]},{jobs:jobs.slice(0,3),hasMoreJobs:true},{jobs:[f.job(),f.job()]},
    {jobs:[]},{jobs:null},{jobs:{}},{jobs:[null]}])assert.throws(()=>parseNewsResponse(page({groups:[jobsGroup(extra)]})));
});
test('News jobs bind the publisher and reject private fields, unpublished state and non-job cards',()=>{
  for(const extra of [{identity_id:f.OTHER},{status:'draft'},{owner_user_id:f.U},{request_id:'private'},{content_type:'service'},
    {employer:{...f.job().employer,access_token:'private'}}])
    assert.throws(()=>parseNewsResponse(page({groups:[jobsGroup({jobs:[f.job(1,extra)]})]})));
  for(const wrong of [f.service(),f.listing(),f.announcement()])assert.throws(()=>parseNewsResponse(page({groups:[jobsGroup({jobs:[wrong]})]})));
});
test('compact job description is limited by Unicode characters while the detail contract remains complete',()=>{
  const content={...f.job().content,description:'😀'.repeat(280)};
  assert.equal(parseNewsResponse(page({groups:[jobsGroup({jobs:[f.job(1,{content})]})]})).groups[0].jobs[0].content.description,content.description);
  const full=f.job(1,{content:{...content,description:content.description+'a'}});assert.ok(parsePublicJob(full));
  assert.throws(()=>parseNewsResponse(page({groups:[jobsGroup({jobs:[full]})]})));
  assert.throws(()=>parseNewsResponse(f.collection({kind:'jobs',items:[full]})));
});
test('remote jobs, whole-task pay and exact salary ranges survive the News envelope',()=>{
  for(const content of [
    {...f.job().content,workplaceType:'remote',salaryMin:'1250.51',salaryMax:'2400',salaryCurrency:'EUR',salaryPeriod:'month'},
    {...f.job().content,employmentType:'task',workingTime:null,salaryMin:'125.51',salaryMax:null,salaryCurrency:'USD',salaryPeriod:'task'}]){
    const parsed=parseNewsResponse(page({groups:[jobsGroup({jobs:[f.job(1,{content})]})]}));
    assert.deepEqual(parsed.groups[0].jobs[0].content,content);
  }
});
test('a publisher job collection accepts 24 distinct bound jobs with its cursor, then an empty final page',()=>{
  const items=Array.from({length:24},(_,n)=>f.job(n+1)),wire=f.collection({kind:'jobs',items,nextCursor:'ajI0'});
  assert.equal(parseNewsResponse(wire).items.length,24);
  for(const patch of [{items:items.slice(0,23)},{items:[...items,f.job(25)]},{items:[...items.slice(0,23),items[0]]},
    {items:[...items.slice(0,23),f.job(24,{identity_id:f.OTHER})]},{kind:'services'},{kind:'announcements'}])
    assert.throws(()=>parseNewsResponse({...wire,...patch}));
  assert.deepEqual(parseNewsResponse(f.collection({kind:'jobs',items:[],nextCursor:null})).items,[]);
});
test('only captured publisher requests can request jobs and older protocols cannot enter v3',()=>{
  const request={expectedUserId:f.U,expectedIdentityId:f.I,mode:'publisher',snapshot:f.S,publisherIdentityId:f.P,kind:'jobs'};
  assert.equal(parseNewsRequest(request).kind,'jobs');
  for(const patch of [{limit:500},{expectedIdentityId:'wrong'},{following:[f.P]},{kind:'unknown'},{mode:'groups'}])
    assert.throws(()=>parseNewsRequest({...request,...patch}));
  for(const contract of ['profile-news-v1','profile-news-v2'])assert.throws(()=>parseNewsResponse({...page(),contract}));
  for(const key of ['jobs','hasMoreJobs']){const group=jobsGroup();delete group[key];assert.throws(()=>parseNewsResponse(page({groups:[group]})));}
});
test('server uses the job publisher reader with one captured actor and returns the original job wire',async()=>{
  const wire=f.collection({kind:'jobs',items:[f.job()]}),calls=[];
  const {createNewsService}=f.load('src/server/profile-news/service.ts');
  const service=createNewsService({async authenticate(token,userId){calls.push(['auth',token,userId]);},
    async rpc(name,args,token){calls.push([name,args,token]);return wire;}});
  const actual=await service.read('synthetic.viewer',{expectedUserId:f.U,expectedIdentityId:f.I,mode:'publisher',snapshot:f.S,publisherIdentityId:f.P,kind:'jobs'},new AbortController().signal);
  assert.equal(actual,wire);assert.deepEqual(calls,[['auth','synthetic.viewer',f.U],['get_my_profile_news_author_v3',{
    p_expected_user_id:f.U,p_expected_identity_id:f.I,p_view_id:f.S,p_author_id:f.P,p_content_group:'jobs',p_cursor:null},'synthetic.viewer']]);
});

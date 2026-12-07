'use strict';
// Actual React DOM server rendering of the recovery controls, with only translation context replaced.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const clientRuntime=require('./publication-followup-v1/client-render-runtime.cjs');
const React=clientRuntime.React,{renderToStaticMarkup}=clientRuntime;
const root=path.resolve(__dirname,'..');
function loader(language){
 const cache=new Map();
 function load(file){
  file=path.resolve(root,file);assert.ok(file.startsWith(root+path.sep));
  if(file===path.join(root,'src/shared/i18n/V2LanguageProvider.tsx'))return {useV2Translation:catalog=>({language,t:(key,params={})=>Object.entries(params).reduce((out,[name,value])=>out.replaceAll(`{${name}}`,String(value)),catalog[language][key])})};
  if(cache.has(file))return cache.get(file).exports;
  const module={exports:{}};cache.set(file,module);
  const compiled=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}});
  const local=name=>{
   if(['react','react/jsx-runtime'].includes(name))return name==='react'?clientRuntime.React:clientRuntime.jsxRuntime;
   if(name==='next/link')return {__esModule:true,default:props=>React.createElement('a',props)};
   assert.ok(name.startsWith('.'));const base=path.resolve(path.dirname(file),name);
   return load(fs.existsSync(base+'.ts')?base+'.ts':base+'.tsx');
  };
  vm.runInThisContext('(function(module,exports,require){'+compiled.outputText+'\n})',{filename:file})(module,module.exports,local);
  return module.exports;
 }
 return {...load('src/features/service-editor/components/ServicePublicationActions.tsx'),
  TimingDetails:load('src/features/service-editor/components/ServicePublicationTimingDetails.tsx').default};
}
const S='33333333-3333-4333-8333-333333333333';
const intent={serviceId:null,content:{title:'Synthetic service',description:'Retained input',city:'Paide',country:'Eesti'},gallery:[]};
for(const language of ['et','en'])test('cleanup runtime: '+language+' recovery exposes an exact local report download and hides it after completion',()=>{
 const {default:Actions,ServicePublicationProgress:Progress}=loader(language),report=require('./fixtures/upload-cleanup-runtime-report.json');
 const view={phase:'unknown',message:'storageLimited',result:null,intent,cleanupReport:report};
 const render=view=>renderToStaticMarkup(React.createElement(Actions,{session:{},view,ready:true,canSubmit:false,publish:true,error:null,onSubmit(){},onClear(){}}));
 const html=render(view),bottom=renderToStaticMarkup(React.createElement(Progress,{view}));
 for(const body of [html,bottom]){
  assert.match(body,language==='et'?/Laadi salvestamise veaaruanne alla/:/Download save error report/);
  assert.match(body,/download="selqiro-teenuse-salvestamise-raport\.json"/);
  const encoded=body.match(/href="data:application\/json;charset=utf-8,([^"]+)"/);assert.ok(encoded);
  const payload=JSON.parse(decodeURIComponent(encoded[1]));assert.deepEqual(payload,report);
  assert.ok(!JSON.stringify(payload).includes('Retained input'));assert.ok(!JSON.stringify(payload).includes('Synthetic service'));
 }
 assert.doesNotMatch(render({...view,phase:'busy'}),/download=/);
 assert.doesNotMatch(render({...view,phase:'published',result:{state:'published',service_id:S}}),/download=/);
 assert.doesNotMatch(render({...view,cleanupReport:{...report,token:'private-token'}}),/download=|private-token/);
});
for(const language of ['et','en'])test(language+': committed create has saved result and next form; unfinished commands expose resume/edit/clear',()=>{
 const Actions=loader(language).default,render=view=>renderToStaticMarkup(React.createElement(Actions,{session:{},view,ready:true,canSubmit:false,publish:true,error:null,onSubmit(){},onNext(){},onClear(){}}));
 const committed=render({phase:'published',message:'publishedReadUnavailable',result:{state:'published',service_id:S},intent});
 assert.match(committed,language==='et'?/Sinu teenus on avaldatud\./:/Your service is published\./);
 assert.match(committed,language==='et'?/Lisa uus teenus/:/Add another service/);
 assert.match(committed,new RegExp('href="/v2/service/'+S+'"'));assert.match(committed,new RegExp('href="/v2/my-area/services/'+S+'/edit"'));
 assert.equal((committed.match(/<button\b/g)||[]).length,1);
 assert.doesNotMatch(committed,language==='et'?/Vali samad algfotod|Jätka muutmist|Tühjenda väljad|Kontrolli salvestatud tulemust/:/Select the same photos|Continue editing|Clear fields|Check saved result/);
 const unresolved=render({phase:'unknown',message:'unknown',result:{state:'prepared'},intent});
 assert.match(unresolved,language==='et'?/Sul on pooleli teenuse lisamine/:/You have an unfinished service/);
 assert.match(unresolved,language==='et'?/>Jätka muutmist</:/>Continue editing</);
 assert.match(unresolved,language==='et'?/>Tühjenda väljad</:/>Clear fields</);
 assert.match(unresolved,language==='et'?/>Lõpeta salvestamine</:/>Finish saving</);
 assert.equal((unresolved.match(/<button\b/g)||[]).length,4);
 assert.doesNotMatch(unresolved,/<details|type="file"/);
 const files=render({phase:'needs_files',message:'samePhotos',result:{state:'prepared'},intent});assert.match(files,/type="file"/);
 const edit=render({phase:'published',message:'publishedReadUnavailable',result:{state:'published',service_id:S},intent:{...intent,serviceId:S}});
 assert.match(edit,language==='et'?/Laadi muutmiseks/:/Load for editing/);assert.doesNotMatch(edit,language==='et'?/Lisa uus teenus/:/Add another service/);
});
for(const language of ['et','en'])test(language+': bottom publication feedback is passive, keeps one live announcement and links to recovery controls',()=>{
 const {default:Actions,ServicePublicationProgress:Progress}=loader(language);
 for(const message of ['checking','preparingPhotos','uploadingPhoto','confirming']){
  const view={phase:'busy',message,currentImage:2,result:{state:'prepared'},intent};
  const top=renderToStaticMarkup(React.createElement(Actions,{session:{},view,ready:true,canSubmit:false,publish:true,error:null,onSubmit(){},announceFeedback:false}));
  const bottom=renderToStaticMarkup(React.createElement(Progress,{view}));
  assert.equal(((top+bottom).match(/role="(?:status|alert)"/g)||[]).length,1);
  assert.match(bottom,/data-service-publication-progress="busy"/);assert.match(bottom,/aria-atomic="true"/);assert.match(bottom,/\(2\)/);
  assert.match(bottom,language==='et'?/Hoia see leht avatuna, kuni salvestamine on kinnitatud\./:/Keep this page open until saving is confirmed\./);
  assert.doesNotMatch(bottom,/<button\b|<input\b|<a\b/);
 }
 const unknown={phase:'unknown',message:'unknown',result:{state:'prepared'},intent};
 const top=renderToStaticMarkup(React.createElement(Actions,{session:{},view:unknown,ready:true,canSubmit:false,publish:true,error:null,onSubmit(){},announceFeedback:false}));
 const bottom=renderToStaticMarkup(React.createElement(Progress,{view:unknown}));
 assert.match(top,/id="service-publication-status"/);assert.match(top,/tabindex="-1"/);assert.match(top,/scroll-mt-28/);
 assert.equal(((top+bottom).match(/role="(?:status|alert)"/g)||[]).length,1);
 assert.match(bottom,/href="#service-publication-status"/);assert.match(bottom,language==='et'?/Vaata salvestamise seisu/:/View save status/);
 assert.doesNotMatch(bottom,/<button\b|<input\b/);
 assert.equal(renderToStaticMarkup(React.createElement(Progress,{view:{phase:'editing',message:''}})),'');
});
for(const language of ['et','en'])test(language+': recovered photo counts and storage fallback are beside an enabled deliberate main action',()=>{
 const Actions=loader(language).default;
 for(const count of [0,1,10]){
  const html=renderToStaticMarkup(React.createElement(Actions,{session:{},view:{phase:'editing',message:'draftRestored',result:null,intent,photoStorageUnavailable:true},
   ready:true,canSubmit:true,publish:true,error:null,onSubmit(){},photoReview:{previous:10,count}}));
  assert.match(html,new RegExp(language==='et'?'Eelmises vormis oli 10 fotot.*valitud '+count:'previous draft had 10 photos.*selection has '+count));
  assert.match(html,new RegExp(language==='et'?'Avalda '+count+' fotoga':'Publish with '+count+' photos'));
  assert.doesNotMatch(html,/<button[^>]*\sdisabled[=> ]/);
  assert.match(html,language==='et'?/salvestusruum võib olla täis või kättesaamatu/:/storage may be full or unavailable/);
  assert.doesNotMatch(html,language==='et'?/Fotovalik on üle vaadatud/:/I have reviewed the photos/);
 }
});
for(const language of ['et','en'])test(language+': allocator capacity reasons are distinct from request throttling and do not promise a short wait',()=>{
 const Actions=loader(language).default,phrases=language==='et'
  ?{storageLimited:/ajutine fotode salvestusruum on täis/,openAttemptsLimited:/liiga palju pooleliolevaid üleslaadimisi/,dailyAttemptsLimited:/viimase 24 tunni/,limited:/ajutiselt päringuid/}
  :{storageLimited:/temporary photo storage is full/,openAttemptsLimited:/too many unfinished uploads/,dailyAttemptsLimited:/last 24 hours/,limited:/temporarily limiting requests/};
 for(const [message,pattern]of Object.entries(phrases)){
  const html=renderToStaticMarkup(React.createElement(Actions,{session:{},view:{phase:'unknown',message,result:null,intent},ready:true,canSubmit:false,publish:true,error:null,onSubmit(){}}));
  assert.match(html,pattern);
  if(message!=='limited')assert.doesNotMatch(html,language==='et'?/Oota veidi/:/Wait a moment/);
 }
});
for(const language of ['et','en'])test(language+': bounded status failure has one collapsed finite diagnostic and no raw provider data',()=>{
 const Actions=loader(language).default,statusReport={format:'selqiro-publication-status-failure-v1',code:'query_canceled',upstreamHttpStatus:500,sqlstate:'57014'};
 const view={phase:'unknown',message:'statusTimeout',result:null,intent,recovery:{code:'status_timeout',stage:'status',httpStatus:503,statusReport}};
 const html=renderToStaticMarkup(React.createElement(Actions,{session:{},view,ready:true,canSubmit:false,publish:true,error:null,onSubmit(){}}));
 assert.match(html,language==='et'?/kontroll võttis liiga kaua/:/took too long/);assert.equal((html.match(/<details\b/g)||[]).length,1);assert.doesNotMatch(html,/<details[^>]*open/);
 assert.match(html,/query_canceled/);assert.match(html,/57014/);assert.doesNotMatch(html,/Retained input/);
 const malformed=renderToStaticMarkup(React.createElement(Actions,{session:{},view:{...view,recovery:{...view.recovery,statusReport:{...statusReport,message:'private-token'}}},ready:true,canSubmit:false,publish:true,error:null,onSubmit(){}}));
 assert.doesNotMatch(malformed,/private-token|query_canceled/);
});

const timingReport=()=>({format:'selqiro-service-publication-timing-v1',action:'start',outcome:'published',totalMs:90000,limited:false,
 photos:{prepared:10,uploaded:10,inputBytes:10000000,preparedBytes:2000000,uploadedBytes:2000000},
 client:[{stage:'upload',count:10,timedCount:10,totalMs:20000,maxMs:4000},{stage:'image_verify',count:10,timedCount:10,totalMs:60000,maxMs:9000}],
 server:[{stage:'sanitize',count:10,timedCount:10,totalMs:10000,maxMs:2000},{stage:'total',count:22,timedCount:22,totalMs:50000,maxMs:8000}],
 responses:{withServerTiming:22,withoutServerTiming:0}});
for(const language of ['et','en'])test(language+': completed service timing is collapsed, keeps all ten samples and downloads only the exact safe report',()=>{
 const Actions=loader(language).default,report=timingReport();
 const html=renderToStaticMarkup(React.createElement(Actions,{session:{},view:{phase:'published',message:'published',result:{state:'published',service_id:S},intent},
  timing:report,ready:true,canSubmit:false,publish:true,error:null,onSubmit(){},onNext(){}}));
 assert.equal((html.match(/<details\b/g)||[]).length,1);assert.doesNotMatch(html,/<details[^>]*open/);
 assert.match(html,/data-service-timing-details="true"/);assert.match(html,/10 \/ 10/);assert.match(html,/90 s/);
 assert.match(html,language==='et'?/Ridade aegu ei tohi kokku liita/:/Do not add the rows together/);
 assert.match(html,language==='et'?/see ei kinnita, et pilt jõudis salvestusse/:/does not confirm that storage succeeded/);
 assert.match(html,language==='et'?/enne järgmise teenuse lisamist või lehe taaslaadimist/:/before adding another service or reloading this page/);
 const encoded=html.match(/download="selqiro-teenuse-ajakulu\.json" href="data:application\/json;charset=utf-8,([^"]+)"/);assert.ok(encoded);
 const downloaded=JSON.parse(decodeURIComponent(encoded[1]));assert.deepEqual(downloaded,report);
 for(const secret of ['Synthetic service','Retained input',S,'Paide','Eesti'])assert.ok(!JSON.stringify(downloaded).includes(secret));
 assert.equal((html.match(/<button\b/g)||[]).length,1,'timings do not add another publication action');
});
for(const language of ['et','en'])test(language+': resumed timing states its partial scope and unavailable measurements never appear as zero',()=>{
 const Actions=loader(language).default,report={...timingReport(),action:'resume',outcome:'unknown',totalMs:null,limited:true,
  client:[{stage:'auth',count:2,timedCount:0,totalMs:null,maxMs:null}],server:[],responses:{withServerTiming:0,withoutServerTiming:2}};
 const html=renderToStaticMarkup(React.createElement(Actions,{session:{},view:{phase:'unknown',message:'unknown',result:{state:'prepared'},intent},
  timing:report,ready:true,canSubmit:false,publish:true,error:null,onSubmit(){}}));
 assert.match(html,language==='et'?/Ainult see jätkamine/:/This continuation only/);
 assert.match(html,language==='et'?/Varasem katse ja lehelt eemal oldud aeg ei kuulu mõõtmisse/:/earlier attempt and time spent away from the page are excluded/);
 assert.match(html,language==='et'?/Puuduv aeg ei tähenda nulli/:/Missing timings are not zero/);
 assert.match(html,language==='et'?/Kogukestus: <strong>Puudub/:/Elapsed time: <strong>Unavailable/);
 assert.doesNotMatch(html,/>0 s</);assert.match(html,/0 \/ 2/);
});
test('service timing export rejects arbitrary properties, coerced values and nonfinite numbers and stays hidden while busy or after reset',()=>{
 const Actions=loader('et').default,render=(report,phase='published')=>renderToStaticMarkup(React.createElement(Actions,{session:{},
  view:{phase,message:'',result:null,intent},timing:report,ready:true,canSubmit:false,publish:true,error:null,onSubmit(){}}));
 let coercions=0;const coerced={toString(){coercions++;return 'start';},token:'private-token'};
 for(const invalid of [{...timingReport(),token:'private-token'},{...timingReport(),action:coerced},{...timingReport(),totalMs:Infinity},
  {...timingReport(),server:[{stage:'private-token',count:1,timedCount:1,totalMs:1,maxMs:1}]}]){
  assert.doesNotMatch(render(invalid),/data-service-timing-details|selqiro-teenuse-ajakulu|private-token/);
 }
 assert.equal(coercions,0);assert.doesNotMatch(render(timingReport(),'busy'),/data-service-timing-details|selqiro-teenuse-ajakulu/);
 assert.doesNotMatch(render(null,'editing'),/data-service-timing-details|selqiro-teenuse-ajakulu/);
});
test('a retained timing download link checks the live report lease at the actual click',()=>{
 const {TimingDetails}=loader('et'),walk=node=>Array.isArray(node)?node.flatMap(walk):node&&typeof node==='object'?[node,...walk(node.props?.children)]:[];
 let current=true,blocked=0;
 const tree=TimingDetails({report:timingReport(),canDownload:()=>current}),link=walk(tree).find(node=>node.props?.download==='selqiro-teenuse-ajakulu.json');
 assert.ok(link);link.props.onClick({preventDefault(){blocked++;}});assert.equal(blocked,0);
 current=false;link.props.onClick({preventDefault(){blocked++;}});assert.equal(blocked,1,'an old link cannot download after its report is retired');
 const failed=TimingDetails({report:timingReport(),canDownload(){throw Error('context unavailable');}});
 walk(failed).find(node=>node.props?.download).props.onClick({preventDefault(){blocked++;}});assert.equal(blocked,2);
});

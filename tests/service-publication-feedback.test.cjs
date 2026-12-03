'use strict';
// Actual React DOM server rendering of the recovery controls, with only translation context replaced.
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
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
   if(['react','react/jsx-runtime'].includes(name))return require(name);
   if(name==='next/link')return {__esModule:true,default:props=>React.createElement('a',props)};
   assert.ok(name.startsWith('.'));const base=path.resolve(path.dirname(file),name);
   return load(fs.existsSync(base+'.ts')?base+'.ts':base+'.tsx');
  };
  vm.runInThisContext('(function(module,exports,require){'+compiled.outputText+'\n})',{filename:file})(module,module.exports,local);
  return module.exports;
 }
 return load('src/features/service-editor/components/ServicePublicationActions.tsx').default;
}
const S='33333333-3333-4333-8333-333333333333';
const intent={serviceId:null,content:{title:'Synthetic service',description:'Retained input',city:'Paide',country:'Eesti'},gallery:[]};
for(const language of ['et','en'])test(language+': committed create has saved result and next form; unfinished commands expose resume/edit/clear',()=>{
 const Actions=loader(language),render=view=>renderToStaticMarkup(React.createElement(Actions,{session:{},view,ready:true,canSubmit:false,publish:true,error:null,onSubmit(){},onNext(){},onClear(){}}));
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

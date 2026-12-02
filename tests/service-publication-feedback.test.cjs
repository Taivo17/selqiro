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
   assert.ok(name.startsWith('.'));const base=path.resolve(path.dirname(file),name);
   return load(fs.existsSync(base+'.ts')?base+'.ts':base+'.tsx');
  };
  vm.runInThisContext('(function(module,exports,require){'+compiled.outputText+'\n})',{filename:file})(module,module.exports,local);
  return module.exports;
 }
 return load('src/features/service-editor/components/ServicePublicationActions.tsx').default;
}
const intent={content:{title:'Synthetic service',description:'Retained input',city:'Paide',country:'Eesti'},gallery:[]};
for(const language of ['et','en'])test(language+': a committed publication offers only owner-read recovery, while unresolved publication retains resume/cancel',()=>{
 const Actions=loader(language),render=view=>renderToStaticMarkup(React.createElement(Actions,{session:{},view,ready:true,canSubmit:false,publish:true,error:null,onSubmit(){}}));
 const committed=render({phase:'unknown',message:'publishedReadUnavailable',result:{state:'published'},intent});
 assert.match(committed,language==='et'?/Teenus on salvestatud\./:/The service has been saved\./);
 assert.match(committed,language==='et'?/Kontrolli salvestatud tulemust/:/Check saved result/);
 assert.equal((committed.match(/<button\b/g)||[]).length,1);
 assert.doesNotMatch(committed,language==='et'?/Vali samad algfotod|>Jätka<|>Katkesta/:/Select the same photos|>Continue<|>Cancel/);
 const unresolved=render({phase:'unknown',message:'unknown',result:{state:'prepared'},intent});
 assert.match(unresolved,language==='et'?/Väljad on eelmise salvestamise kontrollimise ajaks lukus/:/The fields are temporarily locked/);
 assert.match(unresolved,language==='et'?/>Jätka</:/>Continue</);
 assert.equal((unresolved.match(/<button\b/g)||[]).length,4);
});

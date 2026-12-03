'use strict';
// Render the actual currency controls; only React and the category read are fixtures.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const root=path.resolve(__dirname,'..'),cache=new Map();
const walk=node=>Array.isArray(node)?node.flatMap(walk):node&&typeof node==='object'?[node,...walk(node.props?.children)]:[];
const overrides={
 'src/shared/i18n/V2LanguageProvider.tsx':{useV2Translation:()=>({language:'et',t:key=>key})},
 'src/features/service-category-selection/model/useServiceCategories.ts':{useServiceCategories:()=>({loading:false,error:null,categories:[],refresh(){}})},
};
function load(name){
 const file=path.resolve(root,name),relative=path.relative(root,file).split(path.sep).join('/');assert.ok(file.startsWith(root+path.sep));
 if(Object.hasOwn(overrides,relative))return overrides[relative];if(cache.has(file))return cache.get(file).exports;
 const module={exports:{}};cache.set(file,module);
 const output=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,compilerOptions:{target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}});
 function requireLocal(name){
  if(name==='react')return{useMemo:factory=>factory()};
  if(name==='react/jsx-runtime')return{jsx:(type,props,key)=>({type,props:props||{},key}),jsxs:(type,props,key)=>({type,props:props||{},key}),Fragment:'fragment'};
  assert.ok(name.startsWith('.'),'Unexpected import '+name);const resolved=path.resolve(path.dirname(file),name);
  return load(fs.existsSync(resolved+'.ts')?resolved+'.ts':resolved+'.tsx');
 }
 vm.runInThisContext('(function(module,exports,require){'+output.outputText+'\n})',{filename:file})(module,module.exports,requireLocal);return module.exports;
}
const Fields=load('src/features/service-editor/components/ServiceFields.tsx').default;
const form={title:'Repairs',description:'',category:'vehicle_machinery',subcategory:'',priceType:'fixed',priceAmount:'25',currency:'EUR',country:'',city:'',location:''};
const control=(tree,name)=>walk(tree).find(node=>node.props.name===name);
test('service selector offers supported currencies and emits only explicit enabled selections',()=>{
 const changes=[],currencies=[],props={form,disabled:false,onChange:next=>changes.push(next),onCurrencyChange:currency=>currencies.push(currency)};
 const tree=Fields(props),select=control(tree,'service-currency'),values=walk(select).filter(node=>node.type==='option').map(node=>node.props.value);
 assert.ok(['EUR','USD','GBP','SEK','JPY'].every(value=>values.includes(value)));assert.equal(new Set(values).size,values.length);
 assert.deepEqual(currencies,[]);select.props.onChange({target:{value:'USD'}});assert.deepEqual(currencies,['USD']);assert.deepEqual(changes,[]);
 control(Fields({...props,disabled:true}),'service-currency').props.onChange({target:{value:'GBP'}});assert.deepEqual(currencies,['USD']);
});
test('service price removal retains the selection and a legacy currency stays visible when editing',()=>{
 const changes=[],legacy={...form,currency:'ZZZ'},tree=Fields({form:legacy,disabled:false,onChange:next=>changes.push(next)});
 const select=control(tree,'service-currency');assert.equal(select.props.value,'ZZZ');assert.equal(walk(select).filter(node=>node.type==='option'&&node.props.value==='ZZZ').length,1);
 select.props.onChange({target:{value:'USD'}});assert.equal(changes[0].currency,'USD');
 control(tree,'service-price-type').props.onChange({target:{value:'contact'}});assert.equal(changes[1].currency,'ZZZ');assert.equal(changes[1].priceAmount,'');
 const contact=Fields({form:changes[1],disabled:false,onChange:next=>changes.push(next)});assert.equal(control(contact,'service-currency'),undefined);
 control(contact,'service-price-type').props.onChange({target:{value:'fixed'}});assert.equal(changes[2].currency,'ZZZ');
});
test('all offered service currencies pass the existing content contract without changing contact pricing',()=>{
 const {LISTING_CURRENCIES}=load('src/shared/currency/listingCurrencies.generated.ts');
 const {buildServiceContent}=load('src/features/service-editor/model/serviceEditorForm.ts');
 for(const {code} of LISTING_CURRENCIES){
  assert.equal(buildServiceContent({...form,currency:code}).currency,code);
  const contact=buildServiceContent({...form,priceType:'contact',priceAmount:'',currency:code});assert.equal(contact.priceAmount,null);assert.equal(contact.currency,code);
 }
});

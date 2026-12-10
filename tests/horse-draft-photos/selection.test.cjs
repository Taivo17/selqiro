'use strict';
const assert = require('node:assert/strict');
const {test, after} = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '../..');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename, compilerOptions: {target:ts.ScriptTarget.ES2020,module:ts.ModuleKind.CommonJS,esModuleInterop:true},
}).outputText, filename);
const {OwnerHorsePhotoSelection} = require('../../src/features/horse-offer-edit/model/useOwnerHorsePhotoSelection.ts');
const file = (name='photo.png', type='image/png', bytes='synthetic-photo') => new File([bytes], name, {type});
const existing = (key='existing', isPrimary=true) => ({key, image:{id:key}, isPrimary});
function session() {
  let phase='editing';const listeners=new Set();
  return {getSnapshot:()=>({phase}),subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener);},
    setPhase(next){phase=next;for(const listener of listeners)listener();},get listeners(){return listeners.size;}};
}
function fixture(initial=[]) {
  let readiness='ready', generation=0;const edits=[], errors=[], s=session();
  const options={photos:initial,disabled:false,scope:{session:s,allowed:true,capture:()=>{
    if(readiness!=='ready')return null;const captured=generation;
    return()=>captured!==generation?'revoked':readiness;
  }},onChange(next){edits.push(next);options.photos=next;}};
  const controller=new OwnerHorsePhotoSelection(options,error=>errors.push(error));
  return {controller,options,edits,errors,s,pending(){readiness='pending';},ready(){readiness='ready';},
    revoke(){generation++;},get names(){return options.photos.map(photo=>photo.file?.name||photo.key);}};
}
const results=[];
function check(name, run) {
  test(name, {concurrency:false}, () => {run();results.push(name);});
}
check('horse picker: focus readiness is checked synchronously and a queued choice appends exactly once after ready render', () => {
  const f=fixture(), selected=file();assert.equal(f.controller.open(),true);
  f.pending();f.controller.select([selected]);assert.equal(f.edits.length,0,'Readiness changes before React renders disabled.');
  f.options.disabled=true;f.ready();f.controller.settle();assert.equal(f.edits.length,0,'The parent must also be editable.');
  f.options.disabled=false;f.controller.settle();f.controller.settle();
  assert.deepEqual(f.names,['photo.png']);assert.equal(f.edits.length,1);assert.equal(f.s.listeners,0);
  f.controller.select([file('duplicate.png')]);assert.equal(f.edits.length,1,'One native opening is consumed once.');
});
check('horse picker: disabled or already rechecking openings cannot authorize a later file event', () => {
  const f=fixture();f.options.disabled=true;assert.equal(f.controller.open(),false);
  f.options.disabled=false;f.pending();assert.equal(f.controller.open(),false);
  f.ready();f.controller.select([file()]);f.controller.settle();assert.equal(f.edits.length,0);assert.equal(f.s.listeners,0);
});
check('horse picker: cancellation drops its files and a fresh opening accepts the same file again', () => {
  const f=fixture(), selected=file();assert.equal(f.controller.open(),true);f.pending();f.controller.select([selected]);
  f.controller.cancel();f.ready();f.controller.settle();assert.equal(f.edits.length,0);
  assert.equal(f.controller.open(),true);f.controller.select([]);f.controller.select([selected]);assert.equal(f.edits.length,0);
  assert.equal(f.controller.open(),true);f.controller.select([selected]);assert.deepEqual(f.names,['photo.png']);
  f.options.photos=[];assert.equal(f.controller.open(),true);f.controller.select([selected]);assert.equal(f.edits.length,2);
});
check('horse picker: hard owner or reload revocation cannot revive after the same authority becomes ready again', () => {
  const f=fixture();assert.equal(f.controller.open(),true);f.pending();f.controller.select([file()]);
  f.revoke();f.ready();f.controller.settle();assert.equal(f.edits.length,0);
  f.controller.select([file('late.png')]);assert.equal(f.edits.length,0);assert.equal(f.s.listeners,0);
  assert.equal(f.controller.open(),true);f.controller.select([file('fresh.png')]);assert.deepEqual(f.names,['fresh.png']);
});
check('horse picker: a session leaving editing revokes the opening even if it returns before a React render', () => {
  const f=fixture();assert.equal(f.controller.open(),true);f.pending();f.controller.select([file()]);
  f.s.setPhase('busy');f.s.setPhase('editing');f.ready();f.controller.settle();
  assert.equal(f.edits.length,0);assert.equal(f.s.listeners,0);
  f.controller.select([file('late.png')]);assert.equal(f.edits.length,0);
});
check('horse picker: replacement session, owner capture or invalid local draft scope discards a pending choice', () => {
  for(const change of [f=>{f.options.scope.session=session();},f=>{f.options.scope.capture=()=>()=>'ready';},f=>{f.options.scope.allowed=false;}]){
    const f=fixture();assert.equal(f.controller.open(),true);f.pending();f.controller.select([file()]);change(f);
    f.controller.settle();f.ready();f.options.scope.allowed=true;f.controller.settle();
    assert.equal(f.edits.length,0);assert.equal(f.s.listeners,0);
  }
});
check('horse picker: delayed append uses the latest gallery and preserves its primary photo', () => {
  const first=existing(), second=existing('added-while-picker-open',false), f=fixture([first]);
  assert.equal(f.controller.open(),true);f.pending();f.controller.select([file()]);f.options.photos=[first,second];
  f.ready();f.controller.settle();assert.deepEqual(f.names,['existing','added-while-picker-open','photo.png']);
  assert.equal(f.options.photos.filter(photo=>photo.isPrimary).length,1);assert.equal(f.options.photos[0],first);
});
check('horse picker: validation rejects empty, unsupported and oversized files without losing valid selections', () => {
  const f=fixture();assert.equal(f.controller.open(),true);
  f.controller.select([file('empty.png','image/png',''),file('bad.txt','text/plain'),
    file('large.png','image/png',new Uint8Array(25*1024*1024+1)),file()]);
  assert.deepEqual(f.names,['photo.png']);assert.equal(f.errors.at(-1),true);
  assert.equal(f.options.photos[0].isPrimary,true);assert.equal(f.s.listeners,0);
});
check('horse picker: ten-photo capacity uses the current gallery and does not authorize an eleventh opening', () => {
  const f=fixture(Array.from({length:9},(_,index)=>existing('existing-'+index,index===0)));
  assert.equal(f.controller.open(),true);f.controller.select([file('first.png'),file('second.png')]);
  assert.equal(f.options.photos.length,10);assert.equal(f.options.photos.at(-1).file.name,'first.png');
  assert.equal(f.options.photos.filter(photo=>photo.isPrimary).length,1);assert.equal(f.errors.at(-1),true);
  assert.equal(f.controller.open(),false);f.controller.select([file('late.png')]);assert.equal(f.edits.length,1);
});
after(() => {
  if (!process.env.SELQIRO_HORSE_PHOTOS_OUTPUT) return;
  const output=path.resolve(process.env.SELQIRO_HORSE_PHOTOS_OUTPUT);
  fs.mkdirSync(output,{recursive:true});
  const sources=['tests/horse-draft-photos/selection.test.cjs',
    'src/features/horse-offer-edit/model/useOwnerHorsePhotoSelection.ts',
    'src/features/horse-offer-edit/model/useHorseOwnerContext.ts',
    'src/features/horse-offer-edit/components/OwnerHorseGalleryEditor.tsx',
    'src/features/horse-offer-edit/components/OwnerHorseOfferEditor.tsx',
    'src/features/listing-create/model/imageSelection.ts'];
  fs.writeFileSync(path.join(output,'selection-report.json'),JSON.stringify({format:'selqiro-horse-photo-selection-node-v1',
    source_base:'c3185be59e7412f9a22fdc799690d419ee6bb77c',node:process.version,passed:results.length===9,cases:results,
    boundary:'Actual photo-selection controller with synthetic permission/session event sources and File objects. Browser and owner-context integration are separately exercised by browser.mjs. No Auth, HTTP, upload or database operation.',
    inputs:sources.map(relative=>({path:relative,sha256:createHash('sha256').update(fs.readFileSync(path.join(root,relative))).digest('hex')})),
  },null,2)+'\n');
});

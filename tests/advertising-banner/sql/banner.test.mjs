import assert from 'node:assert/strict';
import test from 'node:test';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
import {createNativeDatabase,setup,fields,draft,save,get,ids,catalog,pgHash} from '../../advertising-server/sql/fixture.mjs';
import {capture,read,baseline,assertOnlyValidatorChanged} from './capture.mjs';

const fit={mode:'contain',focus_x:500,focus_y:500,zoom:1000};
const presentation={format:'banner',desktop:{...fit,mode:'cover',focus_x:123,focus_y:789,zoom:1400},mobile:fit};
const creative=(overrides={})=>({...JSON.parse(fields()),version:3,presentation,...overrides});
const serialized=overrides=>JSON.stringify(creative(overrides));
const script=(stage,nonce='banner-fixture-nonce')=>read(stage+'.sql').replace('__RUN_NONCE__',nonce);
const receipt=results=>results.flatMap(r=>r.rows??[]).find(r=>r.result?.format==='selqiro-profile-news-release-v1')?.result;
const require=createRequire(import.meta.url);
const {loader}=require('../../helpers/jobs-public-loader.cjs');
const parser=loader()('src/entities/advertising-draft/model/protocol.ts').parseAdDraftFields;

test('native catalog independently proves only the private validation function changes',async()=>{
 const result=await capture();assert.equal(result.baseline_sha256,baseline);
 assert.equal(result.private_tables,4);assert.equal(result.service_rpc_count,9);
});

test('guarded banner migration and V2/V3 persistence',async t=>{
 const db=await createNativeDatabase();
 try{
  await setup(db,{install:true});const before=await catalog(db);
  let revision=crypto.randomUUID();const legacy=draft();await save(db,null,revision,legacy);
  const storedBefore=(await get(db)).record;
  await t.test('read-only preflight recognizes the accepted installation; apply preserves the saved V2 draft',async()=>{
   const preflight=receipt(await db.exec(script('preflight')));assert.equal(preflight.state,'before');assert.equal(preflight.read_only,true);
   const applied=receipt(await db.exec(script('apply')));assert.equal(applied.state,'after');assert.equal(applied.read_only,false);
   const verified=receipt(await db.exec(script('verify')));assert.equal(verified.state,'after');assert.equal(verified.news_verified,true);
   assert.deepEqual((await get(db)).record,storedBefore);
   assertOnlyValidatorChanged(before,await catalog(db));
   assert.equal(await pgHash(db,await catalog(db)),JSON.parse(read('expected-contract.json')).installed_sha256);
  });
  await t.test('incomplete V3 banner and both independent layouts round-trip as exact bytes',async()=>{
   const value=draft({fields:serialized({fields:{...JSON.parse(fields()).fields,headline:'',description:'',destinationUrl:'https://poo'}})});
   const next=crypto.randomUUID();const result=await save(db,revision,next,value);revision=next;
   assert.equal(result.outcome,'applied');assert.equal(result.record.draft.fields,value.fields);
   assert.equal((await get(db)).record.draft.fields,value.fields);
   assert.deepEqual(JSON.parse(value.fields).presentation,presentation);
   const replay=await save(db,storedBefore.revision,revision,value);assert.equal(replay.outcome,'replayed');
  });
  await t.test('V2 remains writable after migration and exact legacy bytes are retained',async()=>{
   const next=crypto.randomUUID(),value=draft({fields:fields({headline:'Legacy card'})});
   const result=await save(db,revision,next,value);revision=next;
   assert.equal(result.record.draft.fields,value.fields);assert.equal(JSON.parse(value.fields).version,2);
  });
  await t.test('SQL and server agree on bounded layouts, malformed metadata and no activation authority',async()=>{
   const samples=[
    [creative(),true],
    [creative({presentation:{...presentation,format:'card'}}),true],
    [creative({presentation:{...presentation,desktop:{...fit,mode:'cover',focus_x:0,focus_y:1000,zoom:2000}}}),true],
    [creative({presentation:null}),false],[creative({presentation:{...presentation,approved:true}}),false],
    [creative({presentation:{...presentation,format:'public'}}),false],[creative({version:4}),false],
    [creative({fields:{...JSON.parse(fields()).fields,price:200}}),false],[creative({published:true}),false],
   ];
   for(const malformed of [null,[],42,'banner',true]){
    samples.push([creative({fields:malformed}),false]);
    samples.push([creative({presentation:malformed}),false]);
    for(const layout of ['desktop','mobile'])samples.push([creative({presentation:{...presentation,[layout]:malformed}}),false]);
   }
   for(const patch of [{mode:'stretch'},{zoom:'1000'},{zoom:999},{zoom:2001},{focus_x:-1},{focus_y:1001},{focus_x:0.1},{zoom:null},{grant:true}]){
    for(const layout of ['desktop','mobile'])samples.push([creative({presentation:{...presentation,[layout]:{...fit,...patch}}}),false]);
   }
   for(const [value,expected] of samples){
    const text=JSON.stringify(value);let server=true;try{parser(text);}catch{server=false;}
    assert.equal(server,expected,text);
    const sql=(await db.query('SELECT advertising_drafts_private.valid_fields($1) valid',[text])).rows[0].valid;
    assert.equal(sql,expected,text);
    if(!expected)await assert.rejects(save(db,revision,crypto.randomUUID(),draft({fields:text})),/AD_DRAFT_INPUT_INVALID/);
   }
   assert.equal((await get(db)).record.revision,revision);
  });
  await t.test('existing CAS and ownership continue to protect presentation edits',async()=>{
   const value=draft({fields:serialized()}),next=crypto.randomUUID();await save(db,revision,next,value);
   const stale=await save(db,revision,crypto.randomUUID(),draft({fields:serialized({presentation:{...presentation,format:'card'}})}));
   assert.equal(stale.outcome,'conflict');assert.equal(stale.record.draft.fields,value.fields);revision=next;
   await assert.rejects(save(db,revision,crypto.randomUUID(),value,{identity:ids.otherIdentity}),/OWNER|CONTEXT|PROFILE|NOT_FOUND|FORBIDDEN/);
   assert.equal((await get(db)).record.revision,revision);
  });
  await t.test('a repeated write is rejected rather than applying over an unknown baseline',async()=>{
   await assert.rejects(db.exec(script('apply')),/ADVERTISING_BANNER_BASELINE_CHANGED/);await db.exec('ROLLBACK');
   assert.equal(receipt(await db.exec(script('preflight'))).state,'after');
  });
 }finally{await db.close();}
});

test('catalog drift stops the transaction before changing the validator',async()=>{
 const db=await createNativeDatabase();
 try{
  await setup(db,{install:true});
  const original=(await catalog(db)).advertising.functions.find(f=>f.signature==='advertising_drafts_private.valid_fields(text)').definition_sha256;
  await db.exec('GRANT USAGE ON SCHEMA advertising_drafts_private TO authenticated');
  assert.equal(receipt(await db.exec(script('preflight'))).state,'unknown');
  await assert.rejects(db.exec(script('apply')),/ADVERTISING_BANNER_BASELINE_CHANGED/);await db.exec('ROLLBACK');
  assert.equal((await catalog(db)).advertising.functions.find(f=>f.signature==='advertising_drafts_private.valid_fields(text)').definition_sha256,original);
 }finally{await db.close();}
});

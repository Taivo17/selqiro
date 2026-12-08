// Disposable native PostgreSQL transport for the retained fixture API.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(process.env.SELQIRO_TEST_RUNTIME+'/package.json');
const {Client}=require('pg');
assert.equal(require('pg/package.json').version,'8.16.3');
export class PGlite {
 static async create(){
  const port=Number(process.env.SELQIRO_ATOMIC_SOURCE_CLAIM_TEST_PORT);
  assert(Number.isInteger(port)&&port>1024&&port<65536);
  const client=new Client({host:'127.0.0.1',port,user:'postgres',database:'postgres'});
  await client.connect();
  const observed=(await client.query("SELECT current_database() name,current_setting('data_directory') directory")).rows[0];
  assert.equal(observed.name,'postgres');assert.equal(observed.directory,process.env.SELQIRO_ATOMIC_SOURCE_CLAIM_TEST_DATA);
  const parameters=values=>values?.map(value=>Array.isArray(value)
   &&(value.length===0||value[0]!==null&&typeof value[0]==='object')?JSON.stringify(value):value);
  return {query:(sql,values)=>client.query(sql,parameters(values)),
   exec:async sql=>{const result=await client.query(sql);return Array.isArray(result)?result:[result];},
   close:()=>client.end()};
 }
}

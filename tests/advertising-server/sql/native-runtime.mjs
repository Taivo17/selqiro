// Isolated native PostgreSQL fixture transport. No hosted database or secrets.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';

const require=createRequire(import.meta.url);
export async function createNativeDatabase(){
 const runtime=process.env.ADVERTISING_NATIVE_PG_RUNTIME || '/workspace/scratch/de90fa9e1734/work/test-runtime/node_modules';
 const native=path.join(runtime,'@embedded-postgres/linux-x64/native/bin');
 const {Client}=require(path.join(runtime,'pg'));
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'selqiro-advertising-fixture-'));fs.chmodSync(directory,0o700);
 const port=await new Promise((resolve,reject)=>{
  const listener=net.createServer();listener.once('error',reject);listener.listen(0,'127.0.0.1',()=>{
   const chosen=listener.address().port;listener.close(error=>error?reject(error):resolve(chosen));
  });
 });
 const command=(name,args)=>{
  const result=spawnSync(path.join(native,name),args,{encoding:'utf8',timeout:30000,maxBuffer:2e6});
  assert.ifError(result.error);assert.equal(result.status,0,result.stderr+'\n'+result.stdout);return result;
 };
 const clients=[];let started=false;
 const connect=async(user='postgres')=>{
  const client=new Client({host:'127.0.0.1',port,user,database:'postgres',connectionTimeoutMillis:3000,query_timeout:15000});
  await client.connect();clients.push(client);return client;
 };
 const close=async()=>{
  await Promise.allSettled(clients.map(client=>client.end()));
  if(started){command('pg_ctl',['-D',directory+'/data','-m','immediate','-w','stop']);started=false;}
  assert.equal(fs.existsSync(directory+'/data/postmaster.pid'),false);
  fs.rmSync(directory,{recursive:true,force:true});
 };
 try{
  command('initdb',['-D',directory+'/data','-U','bootstrap','-A','trust','--no-locale','--encoding=UTF8']);
  command('pg_ctl',['-D',directory+'/data','-l',directory+'/server.log','-o',"-k '' -h 127.0.0.1 -p "+port,'-w','start']);started=true;
  // Keep the immutable bootstrap identity separate so tests can model the
  // hosted postgres role without superuser policy-management authority.
  const bootstrap=await connect('bootstrap');
  await bootstrap.query('CREATE ROLE postgres LOGIN SUPERUSER CREATEDB CREATEROLE BYPASSRLS; ALTER DATABASE postgres OWNER TO postgres;');
  const client=await connect();
  return {
   query:(sql,args=[])=>client.query(sql,args),
   exec:async sql=>{const result=await client.query(sql);return Array.isArray(result)?result:[result];},
   connect,close,port,
  };
 }catch(error){await close();throw error;}
}


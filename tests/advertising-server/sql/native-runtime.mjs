// Isolated native PostgreSQL fixture transport. No hosted database or secrets.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';

const require=createRequire(import.meta.url);
export async function createNativeDatabase({countConnections=false,privateSocket=false}={}){
 const runtime=process.env.ADVERTISING_NATIVE_PG_RUNTIME || '/workspace/scratch/de90fa9e1734/work/test-runtime/node_modules';
 const native=path.join(runtime,'@embedded-postgres/linux-x64/native/bin');
 const {Client}=require(path.join(runtime,'pg'));
 // In socket mode use a short private path independent of shell/environment
 // settings. 5432 is a filename suffix only. Never allocate a TCP listener.
 const directory=fs.mkdtempSync(path.join(privateSocket?'/tmp':os.tmpdir(),'selqiro-advertising-fixture-'));
 fs.chmodSync(directory,0o700);
 const port=privateSocket?5432:await new Promise((resolve,reject)=>{
  const listener=net.createServer();listener.once('error',reject);listener.listen(0,'127.0.0.1',()=>{
   const chosen=listener.address().port;listener.close(error=>error?reject(error):resolve(chosen));
  });
 });
 const socketPath=path.join(directory,'.s.PGSQL.'+port);
 const command=(name,args)=>{
  const result=spawnSync(path.join(native,name),args,{encoding:'utf8',timeout:30000,maxBuffer:2e6});
  assert.ifError(result.error);assert.equal(result.status,0,result.stderr+'\n'+result.stdout);return result;
 };
 const clients=[];let started=false;
 const connect=async(user='postgres')=>{
  const client=new Client({host:privateSocket?directory:'127.0.0.1',port,user,database:'postgres',connectionTimeoutMillis:3000,query_timeout:15000});
  await client.connect();clients.push(client);
  if(privateSocket){
   const {rows}=await client.query(`SELECT current_setting('listen_addresses')=''
     AND current_setting('unix_socket_directories')=$1
     AND inet_client_addr() IS NULL AND inet_server_addr() IS NULL AS local_only`,[directory]);
   assert.equal(rows[0].local_only,true,'expected Unix-only PostgreSQL');
  }
  return client;
 };
 const close=async()=>{
  await Promise.allSettled(clients.map(client=>client.end()));
  if(started){command('pg_ctl',['-D',directory+'/data','-m','immediate','-w','stop']);started=false;}
  assert.equal(fs.existsSync(directory+'/data/postmaster.pid'),false);
  fs.rmSync(directory,{recursive:true,force:true});
 };
 try{
  command('initdb',['-D',directory+'/data','-U','bootstrap','-A','trust','--no-locale','--encoding=UTF8']);
  const log=directory+'/server.log';
  const flags=countConnections?' -c log_connections=on -c log_line_prefix=fixture-':'';
  const endpoint=privateSocket?"-h '' -k "+directory+" -c unix_socket_permissions=0700":"-k '' -h 127.0.0.1";
  const start=()=>{
   command('pg_ctl',['-D',directory+'/data','-l',log,'-o',endpoint+' -p '+port+flags,'-w','start']);started=true;
   if(privateSocket){
    const dir=fs.lstatSync(directory),socket=fs.lstatSync(socketPath);
    assert.ok(dir.isDirectory() && socket.isSocket(),'expected private Unix socket');
    for(const entry of [dir,socket]){
     assert.equal(entry.uid,process.getuid());
     assert.equal(entry.mode & 0o777,0o700);
    }
   }
  };
  start();
  // Keep the immutable bootstrap identity separate so tests can model the
  // hosted postgres role without superuser policy-management authority.
  const bootstrap=await connect('bootstrap');
  await bootstrap.query('CREATE ROLE postgres LOGIN SUPERUSER CREATEDB CREATEROLE BYPASSRLS; ALTER DATABASE postgres OWNER TO postgres;');
  let client=await connect();
  // Only for the private fixture. Stop every client and the postmaster itself.
  // Reopen the same data directory without replaying setup or issuing a grant.
  const instance=async()=>{
   const {rows:[row]}=await client.query(`SELECT system_identifier::text AS cluster,
     pg_postmaster_start_time()::text AS boot FROM pg_control_system()`);
   assert.ok(row.cluster && row.boot);
   return row;
  };
  const restart=async()=>{
   assert.ok(privateSocket && started);
   const before=await instance();
   await Promise.all(clients.splice(0).map(c=>c.end()));
   command('pg_ctl',['-D',directory+'/data','-m','fast','-w','stop']);started=false;
   assert.ok(!fs.existsSync(socketPath) && !fs.existsSync(directory+'/data/postmaster.pid'));
   start();
   client=await connect();
   const after=await instance();
   assert.ok(after.cluster===before.cluster && after.boot!==before.boot,'same cluster must have a new boot');
  };
  // PostgreSQL 17 logs Unix connections without a port. Count arrivals
  // before authentication on both transports. Never expose the private log.
  const accepted=()=>fs.readFileSync(log,'utf8').match(/^fixture-LOG:\s+connection received: host=/gm)?.length ?? 0;
  if(countConnections)assert.ok(accepted()>=2,'missing server connection evidence');
  return {
   query:(sql,args=[])=>client.query(sql,args),
   exec:async sql=>{const result=await client.query(sql);return Array.isArray(result)?result:[result];},
   connect,close,...(privateSocket?{socketPath,restart}:{port}),
   ...(countConnections?{accepted}:{}),
  };
 }catch(error){await close();throw error;}
}


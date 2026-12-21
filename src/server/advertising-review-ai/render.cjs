'use strict';
/* eslint-disable @typescript-eslint/no-require-imports -- Native CommonJS worker launcher runs outside the Next bundler. */
// Dedicated bounded native worker. It receives verified private WebP bytes and
// numeric geometry only; no application environment, paths, credentials or URLs.
const {spawn}=require('node:child_process'),path=require('node:path');
let active=false;
const MAX_SOURCE=4*1024*1024, MAX_OUTPUT=3*1024*1024;
const failure=()=>new Error('ad_review_ai_image_unavailable');
async function render(source,width,height,views,signal) {
  if(active||signal?.aborted||!Array.isArray(views)||views.length<1||views.length>2||!Buffer.isBuffer(source)||source.length<12||source.length>MAX_SOURCE
    ||source.toString('ascii',0,4)!=='RIFF'||source.toString('ascii',8,12)!=='WEBP')throw failure();
  active=true;
  return new Promise((resolve,reject)=>{
    let child,timer,settled=false,stopping=false,total=0,stderr=0,chunks=[];
    const fail=()=>{if(!settled){settled=true;reject(failure());}};
    const stop=()=>{stopping=true;chunks=[];fail();try{child?.kill('SIGKILL');}catch{}};
    const abort=()=>stop();
    try {child=spawn(process.execPath,['--max-old-space-size=96',path.join(__dirname,'render-worker.cjs')],{
      shell:false,windowsHide:true,stdio:['pipe','pipe','pipe'],
      env:{UV_THREADPOOL_SIZE:'1',VIPS_CONCURRENCY:'1',MALLOC_ARENA_MAX:'2'},
    });}catch{active=false;fail();return;}
    timer=setTimeout(stop,6000);signal?.addEventListener('abort',abort,{once:true});
    if(signal?.aborted)stop();
    child.on('error',fail);child.stdin.on('error',stop);child.stdout.on('error',stop);child.stderr.on('error',stop);
    child.stdout.on('data',part=>{if(stopping)return;total+=part.length;if(total>MAX_OUTPUT){stop();return;}chunks.push(part);});
    child.stderr.on('data',part=>{stderr+=part.length;if(stderr>4096)stop();});
    child.on('close',(code,closedSignal)=>{
      clearTimeout(timer);signal?.removeEventListener('abort',abort);active=false;
      if(settled)return;
      try{
        if(code!==0||closedSignal)throw failure();
        const result=JSON.parse(Buffer.concat(chunks,total).toString('utf8'));
        if(!Array.isArray(result)||result.length!==views.length)throw failure();
        const output=result.map((item,index)=>{
          if(!item||Object.keys(item).sort().join('|')!=='base64|view'||item.view!==views[index].view
            ||typeof item.base64!=='string'||item.base64.length>1400000||!/^[A-Za-z0-9+/]+=*$/.test(item.base64))throw failure();
          const bytes=Buffer.from(item.base64,'base64');
          if(bytes.toString('base64')!==item.base64||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw failure();
          return Object.freeze({view:item.view,dataUrl:'data:image/webp;base64,'+item.base64});
        });
        settled=true;resolve(Object.freeze(output));
      }catch{fail();}finally{chunks=[];}
    });
    try {child.stdin.end(JSON.stringify({source:source.toString('base64'),width,height,views}));}catch{stop();}
  });
}
module.exports=Object.freeze({render});

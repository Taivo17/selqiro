'use strict';
/* eslint-disable @typescript-eslint/no-require-imports -- Isolated native CommonJS worker receives no application environment. */
const MAX_INPUT=5600000,MAX_PIXELS=2048*2048;
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join('|')===keys.slice().sort().join('|');
async function render(raw){
  if(!exact(raw,['source','width','height','views'])||typeof raw.source!=='string'||!/^[A-Za-z0-9+/]+=*$/.test(raw.source)
    ||!integer(raw.width,1,2048)||!integer(raw.height,1,2048)||!Array.isArray(raw.views)||raw.views.length<1||raw.views.length>2
    ||!['desktop','mobile','desktop|mobile'].includes(raw.views.map(v=>v?.view).join('|')))throw 0;
  const source=Buffer.from(raw.source,'base64');
  if(source.length>4*1024*1024||source.toString('base64')!==raw.source)throw 0;
  const sharp=require('sharp');sharp.cache(false);sharp.concurrency(1);
  const options={failOn:'warning',limitInputPixels:MAX_PIXELS,sequentialRead:true,unlimited:false,animated:false};
  const metadata=await sharp(source,options).metadata();
  if(metadata.format!=='webp'||metadata.width!==raw.width||metadata.height!==raw.height||(metadata.pages??1)!==1)throw 0;
  const output=[];
  for(const v of raw.views){
    const width=v.view==='desktop'?1600:720,height=v.view==='desktop'?320:360;
    if(!exact(v,['view','width','height','crop'])||v.width!==width||v.height!==height)throw 0;
    let image=sharp(source,options).timeout({seconds:3});
    if(v.crop!==null){
      const c=v.crop;
      if(!exact(c,['left','top','width','height'])||!integer(c.left,0,raw.width-1)||!integer(c.top,0,raw.height-1)
        ||!integer(c.width,1,raw.width-c.left)||!integer(c.height,1,raw.height-c.top))throw 0;
      image=image.extract(c).resize({width,height,fit:'fill'});
    }else image=image.resize({width,height,fit:'contain',background:'#f5f5f5'});
    const bytes=await image.toColourspace('srgb').flatten({background:'#f5f5f5'}).webp({quality:85,effort:1}).toBuffer();
    if(bytes.length>1000000)throw 0;
    output.push({view:v.view,base64:bytes.toString('base64')});
  }
  return output;
}
let parts=[],size=0,rejected=false;
process.stdin.on('data',part=>{if(rejected)return;size+=part.length;if(size>MAX_INPUT){rejected=true;parts=[];process.exitCode=1;}else parts.push(part);});
process.stdin.on('error',()=>{rejected=true;parts=[];process.exitCode=1;});
process.stdin.on('end',async()=>{
  if(rejected)return;
  try {const raw=JSON.parse(Buffer.concat(parts,size).toString('utf8'));parts=[];process.stdout.write(JSON.stringify(await render(raw)));}
  catch {parts=[];process.exitCode=1;}
});

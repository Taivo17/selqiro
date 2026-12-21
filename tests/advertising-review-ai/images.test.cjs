'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),sharp=require('sharp');
const {loader}=require('../helpers/jobs-public-loader.cjs'),f=require('./fixtures.cjs');
const load=loader(),{adReviewAiViews}=load('src/server/advertising-review-ai/imageGeometry.ts');
const {renderAdReviewAiImages}=load('src/server/advertising-review-ai/images.ts');
const native=require('../../src/server/advertising-review-ai/render.cjs');
const fields=(format='banner',desktop=f.fit,mobile=f.fit)=>{const value=JSON.parse(f.fields());value.presentation={format,desktop,mobile};return JSON.stringify(value);};
async function source(){
  const raw=Buffer.alloc(600*100*3);for(let y=0;y<100;y++)for(let x=0;x<600;x++){const i=(y*600+x)*3;raw[i+(x<200?0:x<400?1:2)]=255;}
  const bytes=await sharp(raw,{raw:{width:600,height:100,channels:3}}).webp({lossless:true}).toBuffer();
  return {bytes,photo:f.photo({width:600,height:100,byteLength:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')})};
}
async function separateSources(){
  const mainBytes=await sharp({create:{width:1200,height:240,channels:3,background:{r:255,g:0,b:0}}}).webp({lossless:true}).toBuffer();
  const raw=Buffer.alloc(100*300*3);for(let y=0;y<300;y++)for(let x=0;x<100;x++)raw[(y*100+x)*3+(y<100?0:y<200?1:2)]=255;
  const phoneBytes=await sharp(raw,{raw:{width:100,height:300,channels:3}}).webp({lossless:true}).toBuffer();
  const describe=(bytes,width,height,id)=>({bytes,photo:f.photo({id,width,height,byteLength:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')})});
  return {main:describe(mainBytes,1200,240,f.P),phone:describe(phoneBytes,100,300,f.V)};
}
const decode=image=>Buffer.from(image.dataUrl.split(',')[1],'base64');
test('shared geometry preserves desktop5:1 and mobile2:1 with independently selected fit/zoom',()=>{
  const right={mode:'cover',focus_x:1000,focus_y:500,zoom:1000};
  const views=adReviewAiViews(fields('banner',f.fit,right),{width:600,height:100});
  assert.deepEqual(views[0],{view:'desktop',width:1600,height:320,crop:null});
  assert.deepEqual(views[1],{view:'mobile',width:720,height:360,crop:{left:400,top:0,width:200,height:100}});
  const zoom=adReviewAiViews(fields('banner',f.fit,{...right,zoom:2000}),{width:600,height:100})[1];
  assert.deepEqual(zoom.crop,{left:500,top:25,width:100,height:50});
  assert.deepEqual(adReviewAiViews(fields('card'),{width:600,height:100}),[]);
});
test('real bounded worker renders the saved focus and contains the complete image without changing original bytes',async()=>{
  const {bytes,photo}=await source(),right={mode:'cover',focus_x:1000,focus_y:500,zoom:1000};
  const images=await renderAdReviewAiImages(bytes,fields('banner',f.fit,right),photo);
  assert.deepEqual(images.map(x=>x.view),['original','desktop','mobile']);
  assert.deepEqual(Buffer.from(images[0].dataUrl.split(',')[1],'base64'),bytes);
  const desktop=Buffer.from(images[1].dataUrl.split(',')[1],'base64'),mobile=Buffer.from(images[2].dataUrl.split(',')[1],'base64');
  assert.equal((await sharp(desktop).metadata()).width,1600);assert.equal((await sharp(desktop).metadata()).height,320);
  const decoded=await sharp(mobile).raw().toBuffer({resolveWithObject:true}),pixel=(180*decoded.info.width+360)*decoded.info.channels;
  assert.equal(decoded.info.width,720);assert.equal(decoded.info.height,360);assert.ok(decoded.data[pixel+2]>240);assert.ok(decoded.data[pixel]<10);
  const corners=await sharp(desktop).raw().toBuffer({resolveWithObject:true});assert.ok(corners.data[0]>230&&corners.data[1]>230&&corners.data[2]>230);
});
test('separate phone geometry uses its own dimensions and saved fit without changing the desktop frame',()=>{
  const bottom={mode:'cover',focus_x:500,focus_y:1000,zoom:1000};
  const main={width:1200,height:240},phone={width:100,height:300};
  const views=adReviewAiViews(fields('banner',f.fit,bottom),main,phone);
  assert.deepEqual(views[0],{view:'desktop',width:1600,height:320,crop:null});
  assert.deepEqual(views[1],{view:'mobile',width:720,height:360,crop:{left:0,top:250,width:100,height:50}});
  assert.deepEqual(adReviewAiViews(fields('banner',f.fit,bottom),main,null),adReviewAiViews(fields('banner',f.fit,bottom),main));
  assert.throws(()=>adReviewAiViews(fields(),main,{width:0,height:300}),e=>e.code==='input');
});
test('two actual bitmap sources stay distinct: desktop is main red, phone is the selected bottom blue crop',async()=>{
  const {main,phone}=await separateSources(),bottom={mode:'cover',focus_x:500,focus_y:1000,zoom:1000};
  const images=await renderAdReviewAiImages(main.bytes,fields('banner',f.fit,bottom),main.photo,undefined,phone);
  assert.deepEqual(images.map(x=>x.view),['original','mobile_original','desktop','mobile']);
  assert.deepEqual(decode(images[0]),main.bytes);assert.deepEqual(decode(images[1]),phone.bytes);
  for(const [index,width,height,color] of [[2,1600,320,0],[3,720,360,2]]){
    const {data,info}=await sharp(decode(images[index])).raw().toBuffer({resolveWithObject:true});
    assert.equal(info.width,width);assert.equal(info.height,height);
    const at=(Math.floor(height/2)*width+Math.floor(width/2))*info.channels;
    for(let channel=0;channel<3;channel++)assert.ok(channel===color?data[at+channel]>240:data[at+channel]<10);
  }
  const card=await renderAdReviewAiImages(main.bytes,fields('card'),main.photo,undefined,phone);
  assert.deepEqual(card.map(x=>x.view),['original','mobile_original']);
  assert.deepEqual(card.map(decode),[main.bytes,phone.bytes]);
});
test('a selected phone source must match its own descriptor and cannot silently fall back to main',async()=>{
  const {main,phone}=await separateSources();
  for(const changed of [{sha256:main.photo.sha256},{byteLength:phone.bytes.length+1}])
    await assert.rejects(renderAdReviewAiImages(main.bytes,fields(),main.photo,undefined,{...phone,photo:{...phone.photo,...changed}}),e=>e.code==='outcome_unknown');
  await assert.rejects(renderAdReviewAiImages(main.bytes,fields(),main.photo,undefined,{...phone,bytes:main.bytes}),e=>e.code==='outcome_unknown');
  await assert.rejects(renderAdReviewAiImages(main.bytes,fields(),main.photo,undefined,{...phone,photo:{...phone.photo,width:101}}),e=>e.code==='image_rejected');
  await assert.rejects(renderAdReviewAiImages(main.bytes,fields(),main.photo,undefined,{...phone,photo:{...phone.photo,id:main.photo.id}}),e=>e.code==='input');
  const shared=await renderAdReviewAiImages(main.bytes,fields(),main.photo,undefined,null);
  assert.deepEqual(shared.map(x=>x.view),['original','desktop','mobile']);
  assert.deepEqual(decode(shared[0]),main.bytes);
});
test('card format supplies only original; descriptor tampering and pre-aborted work are rejected before rendering',async()=>{
  const {bytes,photo}=await source();const images=await renderAdReviewAiImages(bytes,fields('card'),photo);assert.equal(images.length,1);
  await assert.rejects(renderAdReviewAiImages(bytes,fields(),{...photo,sha256:'0'.repeat(64)}),e=>e.code==='outcome_unknown');
  const abort=new AbortController();abort.abort();await assert.rejects(renderAdReviewAiImages(bytes,fields(),photo,abort.signal),e=>e.code==='outcome_unknown');
});
test('transparent banner pixels are composited onto the same neutral background as the browser preview',async()=>{
  const bytes=await sharp({create:{width:20,height:10,channels:4,background:{r:255,g:255,b:255,alpha:0}}}).webp({lossless:true}).toBuffer();
  const photo=f.photo({width:20,height:10,byteLength:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
  const cover={mode:'cover',focus_x:500,focus_y:500,zoom:1000};
  const images=await renderAdReviewAiImages(bytes,fields('banner',f.fit,cover),photo);
  assert.deepEqual(Buffer.from(images[0].dataUrl.split(',')[1],'base64'),bytes);
  for(const image of images.slice(1)){
    const buffer=Buffer.from(image.dataUrl.split(',')[1],'base64');assert.equal((await sharp(buffer).metadata()).hasAlpha,false);
    const raw=await sharp(buffer).raw().toBuffer();assert.ok([raw[0],raw[1],raw[2]].every(channel=>Math.abs(channel-245)<=2));
  }
});
test('native renderer rejects forged dimensions and non-WebP payloads with fixed errors',async()=>{
  const {bytes}=await source(),views=adReviewAiViews(fields(),{width:600,height:100});
  await assert.rejects(native.render(bytes,601,100,views),e=>e.message==='ad_review_ai_image_unavailable');
  await assert.rejects(native.render(Buffer.from('not-an-image'),600,100,views),e=>e.message==='ad_review_ai_image_unavailable');
});
test('single-source worker accepts one exact role but rejects duplicate, reversed or arbitrary frame roles',async()=>{
  const {bytes,photo}=await source(),views=adReviewAiViews(fields(),photo);
  const images=await native.render(bytes,photo.width,photo.height,[views[1]]);
  assert.deepEqual(images.map(x=>x.view),['mobile']);
  for(const invalid of [[views[1],views[0]],[views[0],views[0]],[{...views[1],view:'mobile_original'}],[{...views[1],width:800}]])
    await assert.rejects(native.render(bytes,photo.width,photo.height,invalid),e=>e.message==='ad_review_ai_image_unavailable');
});

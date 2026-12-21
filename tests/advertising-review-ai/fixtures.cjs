'use strict';
const f=require('../advertising-review/fixtures.cjs');
const requestId='88888888-8888-4888-8888-888888888888';
const policy='selqiro-ad-review-assist-20261221-v2';
const aiConfig={apiKey:'synthetic-not-an-api-key-123456',model:'gpt-test-review',timeoutMs:28000,maximumOutputTokens:4096};
const read=changes=>({...f.actor,reviewId:f.R,expectedVersion:f.R,...changes});
const analyze=changes=>({...read(),requestId,...changes});
const compose=changes=>({...analyze(),reasonCode:'unreadable_text',sourceText:'Palun muuda reklaamil olev tekst loetavaks.',sourceLanguage:'et',targetLanguage:'fi',...changes});
const analysis=changes=>({languageCodes:['fi'],extractedText:'Hinausapu 4 t',translationEt:'Puksiirabi 4 t',summaryEt:'Reklaam pakub puksiirabi.',verdict:'no_issues',findings:[],uncertaintiesEt:[],...changes});
const composition=changes=>({reasonCode:'unreadable_text',sourceText:compose().sourceText,sourceLanguage:'et',translatedText:'Muuta mainoksen teksti luettavaksi.',targetLanguage:'fi',...changes});
const usage=changes=>({inputTokens:10,outputTokens:20,totalTokens:30,durationMs:3,...changes});
const job=changes=>({id:requestId,kind:'analysis',reviewId:f.R,reviewVersion:f.R,state:'running',createdAt:1800000000010,finishedAt:null,
 policyVersion:policy,model:aiConfig.model,result:null,error:null,...changes});
const stored=changes=>({reviewId:f.R,reviewVersion:f.R,analysis:null,composition:null,...changes});
const image=view=>({view,dataUrl:'data:image/webp;base64,YWJjZA=='});
module.exports={...f,requestId,policy,aiConfig,read,analyze,compose,analysis,composition,usage,job,stored,image};

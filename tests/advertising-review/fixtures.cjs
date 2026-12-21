'use strict';
const {U,I,J,P}=require('../helpers/jobs-public-loader.cjs');
const N='55555555-5555-4555-8555-555555555555', R='66666666-6666-4666-8666-666666666666', V='77777777-7777-4777-8777-777777777777';
const actor={expectedUserId:U,expectedIdentityId:I};
const fit={mode:'contain',focus_x:500,focus_y:500,zoom:1000};
const fields=changes=>JSON.stringify({version:3,fields:{advertiserName:'Kohalik pood',headline:'Talvine pakkumine',description:'Pakkumine kohalikust poest.',
  destinationUrl:'https://example.com/pakkumine',countryCode:'EE',surface:'services',scope:'country',centerId:'',radiusKm:'25',...changes},
  presentation:{format:'banner',desktop:fit,mobile:fit}});
const photo=changes=>({id:P,name:'pilt.webp',type:'image/webp',lastModified:0,byteLength:4,width:20,height:10,sha256:'a'.repeat(64),...changes});
const record=changes=>({revision:N,savedAt:1800000000000,draft:{draftId:J,contentRevision:P,fields:fields(),photo:photo()},...changes});
const review=changes=>({id:R,version:R,draftRevision:N,draftId:J,contentRevision:P,status:'pending',submittedAt:1800000000001,
  decidedAt:null,reason:null,communicationLanguage:null,reasonBundle:null,linkCheck:'not_configured',publishable:false,...changes});
const submit=changes=>({...actor,revision:N,draftId:J,contentRevision:P,requestId:R,...changes});
const decision=changes=>({...actor,reviewId:R,expectedVersion:R,decision:'approved',reason:'Reklaami sisu vastab valitud reeglitele.',requestId:V,...changes});
module.exports={U,I,J,P,N,R,V,actor,fit,fields,photo,record,review,submit,decision};

'use strict';
// Valid multilingual records and long legacy public object names. No network.
const f=require('./client-fixtures.cjs');
function mixedPageWithLongPublicMedia(origin) {
  const image=bucket=>origin+'/storage/v1/object/public/'+bucket+'/'+encodeURIComponent('中'.repeat(260))+'.webp';
  const groups=Array.from({length:10},(_,g)=>{
    const identityId=f.serviceId(g+10000),slug='public-publisher-'+g,name='名'.repeat(50);
    const publisher={identityId,slug,displayName:name,avatarUrl:image('profile-images')};
    return f.group({publisher,hasMoreListings:false,
      previews:Array.from({length:4},(_,n)=>f.listing(g*10+n+1,{
        title:'品'.repeat(140),description_preview:'文'.repeat(280),city:'市'.repeat(160),
        seller_name:name,seller_slug:slug,seller_avatar_url:publisher.avatarUrl,image_url:image('listing-images')})),
      services:Array.from({length:4},(_,n)=>f.service(g*10+n+1,{
        identity_id:identityId,title:'業'.repeat(140),description:'文'.repeat(280),category:'vehicle_machinery',
        country:'EE',city:'市'.repeat(160),location_label:'地'.repeat(300),seller_name:name,seller_slug:slug,
        images:[{id:f.serviceId(g*10+n+1000),url:image('service-images')}]})),
      announcement:f.announcement({id:f.serviceId(g+20000),identityId,text:'文'.repeat(2000)})});
  });
  return f.groups({groups});
}
module.exports={mixedPageWithLongPublicMedia};

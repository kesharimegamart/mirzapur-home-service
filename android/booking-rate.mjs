import {quote} from './catering-model.mjs';
window.bookingRate=(c,n,names)=>{
 try{
  if(!c||!Array.isArray(c.items)||!Number.isSafeInteger(n)||n<(c.minimum||50))throw Error('मेहमानों की संख्या और लाइव मेन्यू जाँचें।');
  const ids=names.map(name=>c.items.findIndex(x=>x.name===name&&x.enabled!==false));
  if(!ids.length||ids.some(i=>i<0))throw Error('पहले लाइव मेन्यू से व्यंजन चुनें।');
  return {total:quote(c,{n,ids:[...new Set(ids)],mode:'full',plates:'china',team:'normal',buffet:true,level:0}).total};
 }catch(e){return {error:e.message}}
};

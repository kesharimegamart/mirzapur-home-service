import {defaults} from './catering-model.mjs';
import {VENUES,EVENTS,booked,bookingTerms,rateReady,packageBreakdown,safeMedia} from './events-model.mjs';
import {scheduledQuote,menuLines,validMeals} from './meal-schedule.mjs';
import {combinedExtraChoices,selectedServices,includedItems,unitOf} from './venue-packages.mjs';
import {customerServices} from './catering-customer-services.mjs';
let venues=VENUES,c=defaults,slots={},ready=false,live=false,phone='',db,f,menuRaw;
const root='https://gomirzapurhomeservice.com/';
const venue=id=>venues.find(v=>v.id===id);
const api='https://firestore.googleapis.com/v1/projects/mirzapur-home-service/databases/(default)/documents';
function field(v){
 if(v.mapValue)return unpack(v.mapValue.fields||{});
 if(v.arrayValue)return (v.arrayValue.values||[]).map(field);
 if(v.integerValue!==undefined)return Number(v.integerValue);
 return Object.values(v)[0];
}
function unpack(obj){return Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,field(v)]))}
async function request(path,query){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9500);
 try{
 const r=await fetch(api+path,{cache:'no-store',signal:controller.signal,...(query?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({structuredQuery:query})}:{})});
 if(!r.ok)throw Error('HTTP '+r.status);
 return await r.json()
 }finally{clearTimeout(timer)}
}
function doc(row){const data=unpack(row.fields||{});return {id:row.name.split('/').pop(),data:()=>data}}
const get=async(col,id)=>f?f.getDocFromServer(f.doc(db,col,id)):doc(await request('/'+col+'/'+id));
async function rows(collectionId,where){
 const result=await request(':runQuery',{from:[{collectionId}],where});
 return {docs:result.filter(r=>r.document).map(r=>doc(r.document))}
}
const active=()=>!f?rows('eventVenues',{fieldFilter:{field:{fieldPath:'active'},op:'EQUAL',value:{booleanValue:true}}}):f.getDocsFromServer(f.query(f.collection(db,'eventVenues'),f.where('active','==',true)));
const allSlots=async()=>Object.fromEntries((await (f?f.getDocsFromServer(f.collection(db,'eventSlots')):rows('eventSlots'))).docs.map(d=>[d.id,d.data()]));
const number=d=>d?.whatsappEnabled&&/^[1-9]\d{7,14}$/.test(d.serviceWhatsApp)?d.serviceWhatsApp:'';
async function connect(){
 try{
 const read=()=>Promise.allSettled([active(),get('cateringConfig','public'),allSlots(),get('businessSettings','public')]);
 let results=await read();
 console.info('Catering public data',results.map(x=>x.reason?.message||'ok').join(','));
 if(results.some(x=>x.reason)&&!window.freeze){
 try{
 [{db},f]=await Promise.all([import(root+'firebase-config.js'),import('https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js')]);
 const retry=await read();results=results.map((x,i)=>retry[i].value?retry[i]:x);
 }catch{}
 }
 const [a,m,s,w]=results;
 if(window.freeze)return;
 if(a.value){venues=a.value.docs.map(d=>({...d.data(),id:d.id}));live=true}
 if(s.value){slots=s.value;ready=true}
 phone=number(w.value?.data());
 const str=m.value?.data()?.config?.json;
 if(str){const data=JSON.parse(str);if(data.items&&data.groups){c=data;menuRaw=str}}
 }catch(err){console.info('Catering error',err.name)}
 window.loaded=true;
}
window.catalog=()=>{window.freeze=true;return ({live,menu:!!menuRaw,minimum:c.minimum||50,groups:c.groups,items:c.items.map((x,i)=>({i,name:x.name,group:x.group,enabled:x.enabled&&x.rate>0})).filter(x=>x.enabled),
 premium:!!c.premium,royal:!!c.royal,events:EVENTS.concat('Bhandara'),
 venues:venues.map(v=>({id:v.id,name:v.name,address:v.address,capacity:v.capacity||0,min:v.minGuests||1,events:v.events?.length?v.events:EVENTS,rent:rateReady(v,'venue')?v.venuePrice:0}))})};
window.photo=id=>venue(id)?.media?.find(m=>m.kind==='image'&&safeMedia(m.url))?.url||'';
const extras=(v,e)=>combinedExtraChoices(v,e,menuRaw?c.masterServices:[]);
window.info=(id,e,date)=>{const v=venue(id);return {busy:!!v&&booked(slots,id,date,'full'),known:ready&&live&&!!v?.ready,
 included:v?includedItems(v,e):[],terms:v?bookingTerms(v.terms||[]):[],
 extras:extras(v,e).map(({key,service:s})=>({key,name:s.name,unit:unitOf(s)}))}};
window.preview=p=>{
 try{
 const v=venue(p.id), services=selectedServices(extras(v,p.event),new Map(Object.entries(p.extra)));
 const state={mode:'full',n:p.n,team:'normal',plates:'china',level:p.level,buffet:true},meals=p.meals;
 if(p.food&&!validMeals(meals,p.n,'full'))throw Error('हर भोजन के लिए समय, मेहमान और मेन्यू जाँचें।');
 const q=p.food?scheduledQuote(c,state,meals):null;
 const priced=(!p.food||!!menuRaw)&&(!p.id||rateReady(v,p.food?'complete':'venue'));
 const total=priced?packageBreakdown(v,p.food?'complete':'venue',p.n,services,q?.total||0).total:0;
 return {total,phone,lines:[...(q?[['Standard','Premium','Royal'][q.level],...menuLines(c,meals),...customerServices(q,state)]:[]),...services.map(s=>s.name)],canSend:!!phone&&(!p.food||!!menuRaw)&&(!p.id||ready&&live&&v?.ready&&!booked(slots,p.id,p.date,'full'))}
 }catch(e){return {error:e.message}}
};
window.verify=async p=>{
 window.checked=null;
 try{
 const [w,m,a,s]=await Promise.all([get('businessSettings','public'),get('cateringConfig','public'),p.id?active():null,p.id?allSlots():null]);
 const v=a?.docs.find(d=>d.id===p.id);
 if(p.id&&(!v||booked(s,p.id,p.date,'full')))throw Error('वेन्यू या तारीख उपलब्ध नहीं है।');
 if(number(w.data())!==phone||!phone||m.data()?.config?.json!==menuRaw||(v&&JSON.stringify({...v.data(),id:v.id})!==JSON.stringify(venue(p.id))))throw Error('जानकारी बदल गई है। होम से दोबारा लोड करें।');
 window.checked={ok:true}
 }catch(e){window.checked={error:e.code?'इंटरनेट जाँचें और दोबारा प्रयास करें।':e.message}}
};
connect();

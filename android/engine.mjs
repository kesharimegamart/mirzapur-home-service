import {defaults} from './catering-model.mjs';
import {VENUES,EVENTS,booked,bookingTerms,rateReady,packageBreakdown,safeMedia} from './events-model.mjs';
import {scheduledQuote,menuLines,validMeals} from './meal-schedule.mjs';
import {combinedExtraChoices,selectedServices,includedItems,unitOf} from './venue-packages.mjs';
import {customerServices} from './catering-customer-services.mjs';
let verificationError;
let status='TIMEOUT',venues=VENUES,c=defaults,slots={},ready=false,live=false,phone='',menuRaw;
const venue=id=>venues.find(v=>v.id===id);
async function native(path){
 const r=await fetch('./data/'+path,{cache:'no-store'});
 const data=await r.json();
 if(data.unavailable)throw Object.assign(Error('Firebase unavailable'),{code:data.code||'unavailable'});
 return data
}
const get=async path=>{const d=await native(path);return {data:()=>d}};
const active=async()=>({docs:(await native('eventVenues')).map(d=>({id:d.id,data:()=>d.fields}))});
const allSlots=async()=>Object.fromEntries((await native('eventSlots')).map(d=>[d.id,d.fields]));
const number=d=>d?.whatsappEnabled&&/^[1-9]\d{7,14}$/.test(d.serviceWhatsApp)?d.serviceWhatsApp:'';
let cached=false;
function offlineMenu(){
 try{const data=JSON.parse(localStorage.getItem("mcePublic17"));if(!data||Date.now()-data.when>7*86400000)return;
 const menu=JSON.parse(data.raw);if(!menu.items||!menu.groups)return;
 c=menu;menuRaw=data.raw;cached=true;ready=false;phone='';status='OFFLINE';}catch{}
}
async function connect(){
 try{
 try{await native("verify")}catch(err){verificationError=err.code||"APP_CHECK";throw err}
 const read=()=>Promise.allSettled([active(),get('cateringConfig','public'),allSlots(),get('businessSettings','public')]);
 let results=await read();
 console.info('Catering public data',results.map(x=>x.reason?.message||'ok').join(','));
 const [a,m,s,w]=results;
 status=results.map((r,i)=>r.reason?['VENUE','MENU','DATES','CONTACT'][i]+' '+(r.reason.code||'ERROR'):'').filter(Boolean).join(', ');
 if(window.freeze)return;
 if(a.value){venues=a.value.docs.map(d=>({...d.data(),id:d.id}));live=true}
 if(s.value){slots=s.value;ready=true}
 phone=number(w.value?.data());
 const str=m.value?.data()?.config?.json;
 if(str){const data=JSON.parse(str);if(data.items&&data.groups){c=data;menuRaw=str}}
 }catch(err){status=err.code||'DATA_FORMAT'}
 if(!status&&!menuRaw)status='MENU_EMPTY';
 if(menuRaw){try{localStorage.setItem("mcePublic17",JSON.stringify({when:Date.now(),raw:menuRaw}))}catch{}}
 else offlineMenu();
 console.info('Catering server status',status||'LIVE');window.loaded=true;
}
window.catalog=(freeze=true)=>{window.freeze=freeze;return ({cached,live,ready,status,verificationError,menu:!!menuRaw,phone,minimum:c.minimum||50,groups:c.groups,items:c.items.map((x,i)=>({i,name:x.name,group:x.group,enabled:x.enabled&&x.rate>0})).filter(x=>x.enabled),
 premium:!!c.premium,royal:!!c.royal,events:EVENTS.concat('Bhandara'),
 venues:venues.map(v=>({id:v.id,name:v.name,address:v.address,capacity:v.capacity||0,min:v.minGuests||1,events:v.events?.length?v.events:EVENTS,rent:rateReady(v,'venue')?v.venuePrice:0}))})};
window.photo=id=>venue(id)?.media?.find(m=>m.kind==='image'&&safeMedia(m.url))?.url||'';
window.photos=id=>(venue(id)?.media||[]).filter(m=>m.kind==='image'&&safeMedia(m.url)).map(m=>m.url);
window.videos=id=>(venue(id)?.media||[]).filter(m=>m.kind==='video'&&typeof m.url==='string'&&m.url.startsWith('https://')).map(m=>m.url);
const isOpen=date=>c.open!==false&&!String(c.closedDates||'').split(',').map(x=>x.trim()).includes(date);
const extras=(v,e)=>combinedExtraChoices(v,e,menuRaw?c.masterServices:[]);
window.info=(id,e,date)=>{const v=venue(id);return {busy:!!v&&booked(slots,id,date,'full'),known:ready&&live&&!!v?.ready,
 included:v?includedItems(v,e):[],terms:v?bookingTerms(v.terms||[]):[],
 extras:extras(v,e).map(({key,service:s})=>({key,name:s.name,unit:unitOf(s)}))}};
window.preview=p=>{
 try{
 if(p.food&&!isOpen(p.date))throw Error('चुनी तारीख पर कैटरिंग बुकिंग उपलब्ध नहीं है।');
 const v=venue(p.id), services=selectedServices(extras(v,p.event),new Map(Object.entries(p.extra)));
 const state={mode:'full',n:p.n,team:'normal',plates:'china',level:p.level,buffet:true},meals=p.meals;
 if(p.food&&!validMeals(meals,p.n,'full'))throw Error('हर भोजन के लिए समय, मेहमान और मेन्यू जाँचें।');
 const q=p.food?scheduledQuote(c,state,meals):null;
 const priced=(!p.food||!!menuRaw)&&(!p.id||rateReady(v,p.food?'complete':'venue'));
 const total=priced?packageBreakdown(v,p.food?'complete':'venue',p.n,services,q?.total||0).total:0;
 return {total,catering:q?.total||0,phone,services,included:v?includedItems(v,p.event):[],terms:v?bookingTerms(v.terms||[]):[],lines:[...(q?[['Standard','Premium','Royal'][q.level],...menuLines(c,meals),...customerServices(q,state)]:[]),...services.map(s=>s.name)],canSend:!!phone&&(!p.food||!!menuRaw)&&(!p.id||ready&&live&&v?.ready&&!booked(slots,p.id,p.date,'full'))}
 }catch(e){return {error:e.message}}
};
window.comparePackages=p=>({options:[0,1,2].flatMap(level=>{
 if(!p.food||level===1&&!c.premium||level===2&&!c.royal)return [];
 const result=window.preview({...p,level}),title=['Standard','Premium','Royal'][level];
 return result.total>0&&result.lines[0]===title?[{level,title,total:result.total}]:[];
})});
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



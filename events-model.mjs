export const BRAND='Mirzapur Catering & Events';
export const EVENTS=['Birthday','Wedding','Tilak','Engagement','Anniversary','God Bharai','Meeting','Other'];
export const SLOTS=[['morning','Morning'],['evening','Evening'],['full','Full day']];
export const VENUES=[
{id:'ridhbhav',name:'RIDHBHAV PALACE',address:'Baghel ki Gali, Wellesleyganj, near Hindu Balika School, Mirzapur',photo:'banquet.webp'},
{id:'vrindavan',name:'Vrindavan Garden',address:'Chunar Road, opposite Binani College, Bharuhna, Mirzapur',photo:'party-evening.webp'},
{id:'mango',name:'The Mango Tree',address:'Dharupur, near Reliance petrol pump, Mirzapur',photo:''}
].map(v=>({...v,active:true,ready:false,capacity:0,minGuests:0,venuePrice:0,platePrice:0,facilities:[],terms:[],services:[],media:[],events:EVENTS}));
export const money=n=>'₹'+Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
export const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
export const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export const lines=s=>String(s||'').split('\n').map(x=>x.trim()).filter(Boolean);
// A service may apply to several events; old single-event and All Events records still work.
export function serviceEvents(s){return Array.isArray(s?.events)?[...new Set(s.events.filter(x=>typeof x==='string'&&x))]:s?.event?[s.event]:[]}
export function serviceApplies(s,event){const selected=serviceEvents(s);return !selected.length||selected.includes(event)}
export function packageBreakdown(v,type,guests,services=[],catering=0){
 const n=Number(guests),food=type==='venue'?0:Number(catering);
 const venue=v?type==='venue'?Number(v.venuePrice||0):Number(v.platePrice||0)*n:0;
 const extras=services.reduce((sum,x)=>sum+Number(x.price||0),0),total=venue+extras+food;
 if(![n,food,venue,extras,total].every(x=>Number.isSafeInteger(x)&&x>=0))throw Error('Invalid amount');
 return {venue,extras,catering:food,total};
}
export function totalFor(v,type,guests,services,catering=0){return packageBreakdown(v,type,guests,services,catering).total}
export function rateReady(v,type){return !!v?.ready&&Number(type==='venue'?v.venuePrice:v.platePrice)>0}
export function slotKeys(venue,day,slot){
 if(!/^[a-zA-Z0-9_-]{1,80}$/.test(venue)||!/^\d{4}-\d{2}-\d{2}$/.test(day)||!SLOTS.some(x=>x[0]===slot))throw Error('Invalid slot');
 return (slot==='full'?['morning','evening']:[slot]).map(s=>venue+'_'+day+'_'+s);
}
export function booked(slots,id,day,slot){return slotKeys(id,day,slot).some(k=>slots[k]?.booked)}
export function validateBooking(b){
 if(!b.name.trim()||!/^([6-9]\d{9})$/.test(b.mobile)||!b.venueId||!b.event||!b.time.trim()||!b.date||!SLOTS.some(x=>x[0]===b.slot))throw Error('नाम, मोबाइल, तारीख और समय जाँचें।');
 if(![b.guests,b.original,b.amount,b.advance,b.cost,b.extras].every(n=>Number.isSafeInteger(n)&&n>=0)||b.guests<1||b.amount<1||b.advance>b.amount+b.extras)throw Error('मेहमान और रकम जाँचें।');
 if(b.status==='confirmed' && b.advance===0)throw Error('कन्फर्म बुकिंग के लिए एडवांस दर्ज करें।');
 return b;
}
// Preserve internal pricing snapshots in the booking record but exclude them from customer agreements.
export function agreement(b,id){
 const menu=lines(b.menu).filter(line=>!/^Pricing: Catering INR \d+ \| Venue INR \d+ \| Add-ons INR \d+$/.test(line)).join('\n');
 return [BRAND,'BOOKING '+id,'स्थिति: '+b.status,'Venue: '+b.venueName,'Event: '+b.event,'Date: '+b.date+' | '+b.time+' ('+b.slot+')','Customer: '+b.name+' | '+b.mobile,'Address: '+(b.address||'—'),'Guests: '+b.guests,'Package: '+b.type,'','शामिल सुविधाएं:',...(b.facilities||[]),...(b.services||[]).map(s=>s.name),'Menu: '+(menu||'—'),'','तय रकम: '+money(b.amount),'अतिरिक्त: '+money(b.extras)+(b.extraReason?' — '+b.extraReason:''),'प्राप्त: '+money(b.advance),'बकाया: '+money(b.amount+b.extras-b.advance),'बकाया की तारीख: '+(b.dueDate||'पुष्टि करें'),'','नियम और शर्तें:',...(b.terms||[]),'विशेष शर्तें: '+(b.notes||'—')].join('\n');
}
export function wa(number,message){return /^[1-9]\d{7,14}$/.test(number)?'https://wa.me/'+number+'?text='+encodeURIComponent(message):''}
export function safeMedia(url){return /^(https:\/\/[^\s]+|data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+)$/.test(url)}

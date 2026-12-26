export const OFFSITE_ID='customer-location';
export const OFFSITE_VENUE={id:OFFSITE_ID,name:'Customer Location',address:'',active:true,ready:true,venuePrice:0,platePrice:0,capacity:100000,minGuests:1,facilities:[],services:[],terms:[],media:[]};
export const isOffsite=b=>b?.venueId===OFFSITE_ID;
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
// Custom bookings use the existing 06:00–06:00 service day and reserve every overlapping half-day slot.
const clockMinutes=t=>{if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))throw Error('Start Time और End Time भरें।');const [h,m]=t.split(':').map(Number);return h*60+m};
const dayOffset=n=>(n-360+1440)%1440;
const clockLabel=t=>{const [h,m]=t.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'AM':'PM')+(h<6?' (next day)':'')};
export function customSlot(start,end){
 const startMin=clockMinutes(start),endMin=clockMinutes(end),a=dayOffset(startMin),b=endMin===360?1440:dayOffset(endMin);
 if(b<=a)throw Error('Custom Time उसी booking day (6 AM से अगले दिन 6 AM) के अंदर रखें।');
 const slot=a<720?(b<=720?'morning':'full'):'evening';
 return {slot,time:'Custom: '+start+' – '+end,label:clockLabel(start)+' – '+(endMin===360?'6:00 AM (next day)':clockLabel(end))};
}
export function readCustomTime(value){
 const m=String(value||'').match(/^Custom: (\d{2}:\d{2}) – (\d{2}:\d{2})$/);
 if(!m)return null;try{return {...customSlot(m[1],m[2]),start:m[1],end:m[2]}}catch{return null}
}
export function displayBookingTime(value){return readCustomTime(value)?.label||String(value||'')}
export function booked(slots,id,day,slot){return slotKeys(id,day,slot).some(k=>slots[k]?.booked)}
// New booking defaults are snapshots; old bookings retain their saved rules and dates.
export const BOOKING_TERMS=[
 'तय समय तक ही Venue का उपयोग होगा।',
 'पूरा बकाया भुगतान कार्यक्रम से 7 दिन पहले करना होगा; कम समय में हुई बुकिंग के लिए दर्ज भुगतान तारीख मान्य होगी।',
 'बुकिंग में दर्ज बर्तन, स्टाफ, कुर्सी, टेबल और सुविधाओं की सूची व संख्या ही मान्य होगी।',
 'अतिरिक्त बर्तन, स्टाफ, मेहमान, समय और सुविधाओं के लिए सहमति से अतिरिक्त शुल्क लगेगा।',
 'सामान की टूट-फूट, गुम होने या संपत्ति को नुकसान की भरपाई ग्राहक करेगा।',
 'Generator और DJ की सुविधा बुकिंग में लिखी शर्तों के अनुसार होगी।',
 'कैंसिलेशन और रिफंड की शर्तें बुकिंग में स्पष्ट दर्ज होंगी।',
 '₹5,000 Security Deposit अलग से देना अनिवार्य है। कार्यक्रम पूरा होने और सामान की जाँच के बाद जमा राशि वापस की जाएगी।',
 'कार्यक्रम से एक दिन पहले Kitchen लेने पर अतिरिक्त ₹2,000 शुल्क लगेगा।'
];
const supersededTerms=new Set([
 'सामान या संपत्ति को नुकसान होने पर उसकी भरपाई ग्राहक करेगा।',
 'बकाया भुगतान बुकिंग में दर्ज निर्धारित तारीख तक करना होगा।',
 'अतिरिक्त मेहमान, समय तथा सुविधाओं का शुल्क अलग होगा।',
 'कैंसिलेशन व रिफंड की शर्तें बुकिंग में स्पष्ट दर्ज होंगी।'
]);
export function bookingTerms(existing=[]){return [...new Set([...existing.filter(x=>!supersededTerms.has(x)),...BOOKING_TERMS])]}
export function paymentDueDate(eventDate,now=today()){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(eventDate))return '';
 const epoch=Date.parse(eventDate+'T00:00:00Z');if(!Number.isFinite(epoch))return '';
 const due=new Date(epoch-7*86400000).toISOString().slice(0,10);
 return due<now?(eventDate<now?eventDate:now):due;
}
// Existing Firestore facility strings remain the storage format, so no rule or record migration is needed.
export function readFacility(text){
 const value=String(text),m=value.match(/^(.+?) — (\d+)$/),legacy=value.match(/^(\d+) (.+)$/);
 const name=m?m[1]:legacy?legacy[2]:value,qty=m?m[2]:legacy?legacy[1]:'';
 return {name,qty,original:value,originalName:name,originalQty:qty};
}
// Some legacy venue entries contain only a quantity. Never infer a facility name.
export function unnamedFacility(text){return /^\p{Nd}+(?:\s*[—–-]\s*\p{Nd}+)?$/u.test(String(text??'').trim());}
export function facilityDraft(text,historic=false){
 const row=readFacility(text);
 if(!unnamedFacility(row.name))return {...row,checked:true};
 const qty=row.qty||String(row.name).trim();
 return {...row,name:'',qty,originalName:'',originalQty:qty,checked:historic,needsName:true};
}
export function facilityText(row){
 const name=String(row.name||'').trim(),qty=String(row.qty??'').trim();
 if(!name||unnamedFacility(name)||name.includes('\n')||name.length>300)throw Error('Facility का नाम जाँचें।');
 if(qty!==''&&(!/^\d+$/.test(qty)||!Number.isSafeInteger(+qty)||+qty<1||+qty>100000))throw Error('Facility की संख्या 1 से 100000 के बीच रखें।');
 if(row.original&&name===row.originalName&&qty===row.originalQty)return row.original;
 return name+(qty?' — '+Number(qty):'');
}
// Kitchen tools share the existing facilities array; only checked quantities enter the agreement.
const UTENSIL_PREFIX='Kitchen Utensil: ';
export const KITCHEN_UTENSILS=['भगोना','कड़ाही','परात','पतीला','ढक्कन','कलछुल','झारा','बाल्टी','टब','गैस भट्ठी','गैस सिलेंडर','चकला-बेलन','सर्विंग डोंगा','ट्रे','छलनी','चाकू','चॉपिंग बोर्ड','चिमटा','चम्मच','पानी का ड्रम','मसाला डिब्बा','जग'];
export function readUtensil(text){const value=String(text);if(!value.startsWith(UTENSIL_PREFIX))return null;return readFacility(value.slice(UTENSIL_PREFIX.length))}
export function utensilText(row){if(String(row.qty??'').trim()==='')throw Error('चुने हुए हर बर्तन की संख्या भरें।');return UTENSIL_PREFIX+facilityText(row)}
export function generatorText(mode,hours,rate){
 if(!mode)return '';
 if(!['included','excluded'].includes(mode))throw Error('Generator option जाँचें।');
 const h=Number(hours),r=String(rate??'').trim();
 if(mode==='included'&&(!Number.isFinite(h)||h<=0||h>168||Math.round(h*4)!==h*4))throw Error('Generator के शामिल घंटे जाँचें।');
 if(r!==''&&(!/^\d+$/.test(r)||!Number.isSafeInteger(+r)||+r<0))throw Error('Generator का अतिरिक्त रेट जाँचें।');
 return 'Generator: '+(mode==='included'?h+' hours included':'Not included')+(r!==''?'; extra ₹'+Number(r)+'/hour':'');
}
export function readGenerator(text){
 const m=String(text).match(/^Generator: (?:(\d+(?:\.\d+)?) hours included|(Not included))(?:; extra ₹(\d+)\/hour)?$/);
 return m?{mode:m[2]?'excluded':'included',hours:m[1]||'',rate:m[3]||''}:null;
}
export function validateBooking(b,{owner=false}={}){
 if(!b.name.trim()||!/^([6-9]\d{9})$/.test(b.mobile)||!b.venueId||!b.event||!b.time.trim()||!b.date||!SLOTS.some(x=>x[0]===b.slot))throw Error('नाम, मोबाइल, तारीख और समय जाँचें।');
 if(![b.guests,b.original,b.amount,b.advance,b.cost,b.extras].every(n=>Number.isSafeInteger(n)&&n>=0)||b.guests<1||b.amount<1||b.advance>b.amount+b.extras)throw Error('मेहमान और रकम जाँचें।');
 if(!owner && ['confirmed','completed'].includes(b.status) && b.advance===0)throw Error('कन्फर्म बुकिंग के लिए एडवांस दर्ज करें।');
 return b;
}
// Preserve internal pricing snapshots in the booking record but exclude them from customer agreements.
function prettyDate(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return value||'पुष्टि करें';const d=new Date(value+'T12:00:00Z');return Number.isNaN(+d)?value:d.toLocaleDateString('en-IN',{day:'2-digit',month:'long',year:'numeric',timeZone:'UTC'})}
const STATUS_LABEL={pending:'BOOKING ENQUIRY',confirmed:'BOOKING CONFIRMED',completed:'BOOKING COMPLETED',cancelled:'BOOKING CANCELLED'};
const PACKAGE_LABEL={venue:'Venue Only',complete:'Venue + Catering',custom:'Custom Package'};
export function agreement(b,id){
 const menu=lines(b.menu).filter(line=>!/^Pricing: Catering INR \d+ \| Venue INR \d+ \| Add-ons INR \d+$/.test(line));
 const generators=(b.facilities||[]).filter(x=>readGenerator(x)),facilities=(b.facilities||[]).filter(x=>!readUtensil(x)&&!readGenerator(x)),utensils=(b.facilities||[]).map(readUtensil).filter(Boolean).map(x=>facilityText(x));
 const additional=b.extras||0,total=b.amount+additional,due=total-b.advance;
 const out=[BRAND.toUpperCase(),STATUS_LABEL[b.status]||'BOOKING DETAILS','Booking ID: '+id,'','Customer: '+b.name,'Mobile: '+b.mobile,'Venue: '+b.venueName,'Event: '+b.event,'Date: '+(b.days?prettyDate(b.date)+' – '+prettyDate(b.days.at(-1))+' ('+b.days.length+' days)':prettyDate(b.date)),'Timing: '+displayBookingTime(b.time),'Guests: '+b.guests,'Package: '+(isOffsite(b)?'Catering at Customer Location':PACKAGE_LABEL[b.type]||b.type)];
 if(b.address)out.push('Address: '+b.address);
 if(facilities.length)out.push('','INCLUDED FACILITIES',...facilities.map(x=>'• '+x));
 if(b.services?.length)out.push('','SELECTED EXTRA SERVICES',...b.services.map(x=>'• '+x.name));
 if(utensils.length)out.push('','KITCHEN UTENSILS',...utensils.map(x=>'• '+x));
 if(menu.length)out.push('','MENU',...(b.days?['Day 1 · '+b.date]:[]),...menu.map(x=>'• '+x));
 out.push('','PAYMENT SUMMARY','Agreed Amount: '+money(b.amount));
 for(const text of generators){const g=readGenerator(text);out.push(g.mode==='excluded'&&g.rate!==''?'Generator Charges: '+money(Number(g.rate))+'/hour (actual usage billed separately)':text);}
 if(additional)out.push('Additional Bill: '+money(additional)+(b.extraReason?' — '+b.extraReason:''),'Total Amount: '+money(total));
 out.push('Advance / Received: '+money(b.advance),'Balance Due: '+money(due),'Payment Due: '+prettyDate(b.dueDate));
 if(b.terms?.length)out.push('','TERMS & CONDITIONS',...b.terms.map((x,i)=>(i+1)+'. '+x));
 if(b.notes)out.push('','SPECIAL CONDITIONS',b.notes);
 out.push('','Contact: 8810916070','Thank you for choosing us!');
 return out.join('\n');
}
export function bookingMessage(b,id){
 const headings=new Set([BRAND.toUpperCase(),...Object.values(STATUS_LABEL),'BOOKING DETAILS','INCLUDED FACILITIES','SELECTED EXTRA SERVICES','KITCHEN UTENSILS','MENU','PAYMENT SUMMARY','TERMS & CONDITIONS','SPECIAL CONDITIONS']);
 return agreement(b,id).split('\n').map(line=>{
  if(headings.has(line))return '*'+line+'*';
  const m=line.match(/^(Booking ID|Customer|Mobile|Venue|Event|Date|Timing|Guests|Package|Address|Agreed Amount|Additional Bill|Total Amount|Advance \/ Received|Balance Due|Payment Due|Contact): (.*)$/);
  return m?'*'+m[1]+':* '+m[2]:line;
 }).join('\n');
}
export function wa(number,message){return /^[1-9]\d{7,14}$/.test(number)?'https://wa.me/'+number+'?text='+encodeURIComponent(message):''}
export function safeMedia(url){return /^(https:\/\/[^\s]+|data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+)$/.test(url)}


// Expenses remain private in the existing admin-only history field; old cost records are retained.
export const EXPENSE_CATEGORIES=['Halwai','Kirana','Sabzi','Waiters / Staff','Generator / Diesel','DJ','Decoration','Crockery / Utensils','Transport','Venue / Pool Rent','Other'];
export function expenseReport(b){
 const entry=(b.history||[]).findLast(h=>h.kind==='expenses');
 return entry?{items:entry.items||[],finalized:entry.finalized===true,recorded:true}:{
  items:b.cost>0?[{name:'Previous recorded cost',amount:b.cost}]:[],finalized:false,recorded:b.cost>0};
}
export function expenseTotals(b,items,extras){
 if(items.length>60)throw Error('Maximum 60 expense items.');
 const rows=items.map(({name,amount})=>{
  name=String(name??'').trim();
  if(!name||name.length>100||!Number.isSafeInteger(amount)||amount<0)throw Error('Check expense name and amount.');
  return {name,amount};
 });
 const cost=rows.reduce((s,x)=>s+x.amount,0),billing=b.amount+extras,balance=billing-b.advance;
 if(!Number.isSafeInteger(extras)||extras<0||!Number.isSafeInteger(cost)||!Number.isSafeInteger(billing)||balance<0)throw Error('Check additional bill and received amount.');
 return {items:rows,cost,billing,balance,profit:billing-cost};
}
export function expenseUpdate(b,items,extras,extraReason,finalized,recordedAt){
 const r=expenseTotals(b,items,extras);
 extraReason=String(extraReason??'').trim();
 if(extraReason.length>1000||extras>0&&!extraReason)throw Error('Enter the reason for additional bill.');
 if(!extras)extraReason='';
 const history=(b.history||[]).filter(h=>h.kind!=='expenses');
 history.push({kind:'expenses',recordedAt,items:r.items,finalized:finalized===true});
 if(history.length>500)throw Error('Booking history limit reached.');
 return {cost:r.cost,extras,extraReason,history};
}

export function paymentEntry(b,{amount,date,method,uid,recordedAt=new Date().toISOString()}){
 if(b.status==='cancelled')throw Error('Cancelled bookings cannot receive payments.');
 if(!Number.isSafeInteger(amount)||amount<=0||amount>b.amount+b.extras-b.advance)throw Error('Enter an amount within the balance due.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>today())throw Error('Check payment date.');
 if(!['Cash','UPI','Bank Transfer','Other'].includes(method)||!uid)throw Error('Select payment method.');
 return {kind:'payment',recordedAt,date,method,change:amount,received:b.advance+amount,amount:b.amount,extras:b.extras,status:b.status,recordedBy:uid};
}
export function reservedSlot(previous,venueId,date,time=previous?.time){
 return previous&&previous.venueId===venueId&&previous.date===date&&previous.time===time&&['confirmed','completed'].includes(previous.status)?previous.slot:'full';
}

export function smsMessage(b,id){
 const due=b.amount+(b.extras||0)-b.advance;
 return [BRAND, (STATUS_LABEL[b.status]||'BOOKING DETAILS')+' · '+id.slice(0,10).toUpperCase(), b.venueName+' | '+(b.days?prettyDate(b.date)+' – '+prettyDate(b.days.at(-1))+' ('+b.days.length+' days)':prettyDate(b.date)), 'Timing: '+displayBookingTime(b.time), 'Total: '+money(b.amount+(b.extras||0))+' | Received: '+money(b.advance)+' | Due: '+money(due),'Contact: 8810916070'].join('\n');
}

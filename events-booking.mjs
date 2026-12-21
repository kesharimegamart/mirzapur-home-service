import{VENUES,EVENTS,money,today,escape as E,totalFor,booked,wa,safeMedia,rateReady,serviceApplies}from './events-model.mjs?v=5';
const $=id=>document.getElementById(id),V=id=>$(id).value,params=new URLSearchParams(location.search);
let venues=VENUES,slots={},phone='',connected=false;
const opts=(xs,selected)=>xs.map(([v,n])=>'<option value="'+E(v)+'" '+(selected===v?'selected':'')+'>'+E(n)+'</option>').join('');
$('date').min=today();$('date').value=today();
if(['venue','complete','custom'].includes(params.get('type')))$('type').value=params.get('type');
function venue(){return venues.find(v=>v.id===V('venue'))}
function init(){const active=venues.filter(v=>v.active);$('venue').innerHTML=opts(active.map(v=>[v.id,v.name]),V('venue')||params.get('venue'));if(!active.length){$('plan').hidden=true;document.querySelector('main .sub').textContent='No venues available.';return}$('plan').hidden=false;document.querySelector('main .sub').textContent='';renderVenue()}
function renderVenue(){const v=venue();if(!v)return;$('event').innerHTML=opts((v.events?.length?v.events:EVENTS).map(x=>[x,x]),V('event')||params.get('event'));$('venueInfo').innerHTML='<p class="sub">'+E(v.address)+'</p><div class="media">'+(v.media||[]).filter(m=>safeMedia(m.url)).map(m=>m.kind==='video'?'<video controls preload="metadata" src="'+E(m.url)+'"></video>':'<img src="'+E(m.url)+'" alt="'+E(v.name)+'">').join('')+'</div>'+(v.capacity?'<p class="sub">Capacity: '+v.capacity+' guests</p>':'');$('facility').innerHTML=(v.facilities||[]).map(x=>'<p>✓ '+E(x)+'</p>').join('');$('facilityTitle').hidden=!$('facility').innerHTML;$('facility').hidden=$('facilityTitle').hidden;$('terms').innerHTML=(v.terms||[]).map(x=>'<p>'+E(x)+'</p>').join('')||'<p>नियम बुकिंग के समय मिलेंगे।</p>';renderServices();render()}
function renderServices(){const v=venue();$('services').innerHTML=(v.services||[]).map((s,i)=>({s,i})).filter(({s})=>serviceApplies(s,V('event'))).map(({s,i})=>'<label><input type="checkbox" value="'+i+'">'+E(s.name)+'</label>').join('');$('servicesTitle').hidden=!$('services').innerHTML;$('services').hidden=$('servicesTitle').hidden}
function selected(){return [...$('services').querySelectorAll('input:checked')].map(x=>Number(x.value))}
function extras(){return selected().map(i=>venue().services[i])}
function render(){const v=venue();if(!v)return;const guests=Number(V('guests'))||0,type=V('type'),combined=type!=='venue';
 $('guests').min=combined?Math.max(1,v.minGuests||1):1;$('guests').max=v.capacity||100000;
 $('venueContact').hidden=combined;for(const input of $('venueContact').querySelectorAll('input,textarea'))input.disabled=combined;
 $('packageOptions').hidden=$('facility').hidden&&$('services').hidden;let date=V('date');if(!date)return;
 const busy=booked(slots,v.id,date,V('slot')),known=connected&&v.ready;
 $('calendarLegend').hidden=!known&&!busy;
 $('availability').textContent=busy?'Slot Booked — choose another date or slot.':!known?'Availability: confirmation pending':'Available · final confirmation pending';$('availability').classList.toggle('error',busy);
 $('enquire').textContent=combined?'Select Menu & Get Quote':'Get a Quote on WhatsApp';$('enquire').disabled=busy||(!combined&&!phone);$('confirmNote').hidden=combined;
 const [y,m]=date.split('-').map(Number),count=new Date(y,m,0).getDate(),start=new Date(y,m-1,1).getDay();
 $('calendar').innerHTML=['S','M','T','W','T','F','S'].map(d=>'<small style="text-align:center">'+d+'</small>').join('')+Array.from({length:start},()=>'<span></span>').join('')+Array.from({length:count},(_,i)=>{const d=y+'-'+String(m).padStart(2,'0')+'-'+String(i+1).padStart(2,'0'),a=booked(slots,v.id,d,'morning'),b=booked(slots,v.id,d,'evening');return '<button type="button" class="day '+(a&&b?'busy':a||b?'partial':known?'free':'')+(d<today()?' dim':'')+'" data-day="'+d+'" aria-pressed="'+(d===date)+'" '+(d<today()?'disabled':'')+'>'+ (i+1)+'</button>'}).join('');
 const list=extras(),set=rateReady(v,type),line=(a,b)=>'<div class="sum"><span>'+E(a)+'</span><b>'+E(b)+'</b></div>';
 $('prices').innerHTML=combined?'<p class="sub">Choose your menu to get the complete package quote.</p>':line('Venue Only',set?money(v.venuePrice):'On request')+(list.length&&set?line('Total Estimate',money(totalFor(v,type,guests,list))):'');
 $('feedback').textContent=!combined&&!phone?'WhatsApp number unavailable.':'';
}
$('venue').onchange=renderVenue;$('event').onchange=()=>{renderServices();render()};for(const id of ['type','date','slot','guests','services'])$(id).addEventListener('change',render);$('guests').oninput=render;$('calendar').onclick=e=>{if(e.target.dataset.day){$('date').value=e.target.dataset.day;render()}};
$('plan').onsubmit=e=>{e.preventDefault();const v=venue();if(!v||booked(slots,v.id,V('date'),V('slot')))return;
 if(V('type')!=='venue'){const p=new URLSearchParams({venue:v.id,event:V('event'),date:V('date'),slot:V('slot'),guests:V('guests'),extras:selected().join(',')});location.href='catering.html?'+p;return}
 if(!phone)return;const message=['MIRZAPUR CATERING & EVENTS • Venue Enquiry',v.name,V('event'),V('date')+' | '+V('slot'),V('guests')+' guests','Venue Only',...extras().map(x=>x.name),rateReady(v,'venue')?'Estimated: '+money(totalFor(v,'venue',+V('guests'),extras())):'Price confirmation required','Name: '+V('name'),'Mobile: '+V('mobile'),V('notes')].join('\n');location.href=wa(phone,message)};
init();
try{const{db}=await import('./firebase-config.js'),f=await import('https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js');const [vs,ss,cfg]=await Promise.allSettled([f.getDocsFromServer(f.query(f.collection(db,'eventVenues'),f.where('active','==',true))),f.getDocsFromServer(f.collection(db,'eventSlots')),f.getDocFromServer(f.doc(db,'businessSettings','public'))]);if(vs.status==='fulfilled')venues=vs.value.docs.map(d=>({...d.data(),id:d.id}));if(ss.status==='fulfilled'){slots=Object.fromEntries(ss.value.docs.map(d=>[d.id,d.data()]));connected=vs.status==='fulfilled'}if(cfg.status==='fulfilled'){const c=cfg.value.data();if(c?.whatsappEnabled&&/^[1-9]\d{7,14}$/.test(c.serviceWhatsApp))phone=c.serviceWhatsApp}init();if(connected)f.onSnapshot(f.collection(db,'eventSlots'),s=>{slots=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));render()},()=>{connected=false;render()})}catch(e){$('feedback').textContent='Connection unavailable. कृपया बाद में कोशिश करें।'}

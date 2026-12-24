import {venueMonth} from './venue-month.mjs?v=27';
import {GENERATOR_NOTICE,GENERATOR_USAGE,generatorNoteHTML} from './generator-policy.mjs?v=1';
import{VENUES,EVENTS,money,today,escape as E,totalFor,booked,wa,safeMedia,rateReady,serviceApplies,bookingTerms}from './events-model.mjs?v=11';
import{includedItems,combinedExtraChoices,renderExtraChoices,updateExtraInput,readSelections,selectedServices,encodeSelections}from './venue-packages.mjs?v=3-generator';
const $=id=>document.getElementById(id),V=id=>$(id).value,params=new URLSearchParams(location.search);
let venues=VENUES,slots={},phone='',connected=false,choices=[],master=[];
const opts=(xs,selected)=>xs.map(([v,n])=>'<option value="'+E(v)+'" '+(selected===v?'selected':'')+'>'+E(n)+'</option>').join('');
$('date').min=today();$('date').value=today();
if(['venue','complete','custom'].includes(params.get('type')))$('type').value=params.get('type');
function venue(){return venues.find(v=>v.id===V('venue'))}
function init(){const active=venues.filter(v=>v.active);$('venue').innerHTML=opts(active.map(v=>[v.id,v.name]),V('venue')||params.get('venue'));if(!active.length){$('plan').hidden=true;document.querySelector('main .sub').textContent='No venues available.';return}$('plan').hidden=false;document.querySelector('main .sub').textContent='';renderVenue()}
function renderVenue(){const v=venue();if(!v)return;$('event').innerHTML=opts((v.events?.length?v.events:EVENTS).map(x=>[x,x]),V('event')||params.get('event'));$('venueInfo').innerHTML='<p class="sub">'+E(v.address)+'</p><div class="media">'+(v.media||[]).filter(m=>safeMedia(m.url)).map(m=>m.kind==='video'?'<video controls preload="metadata" src="'+E(m.url)+'"></video>':'<img src="'+E(m.url)+'" alt="'+E(v.name)+'" loading="lazy">').join('')+'</div>'+(v.capacity?'<p class="sub">Capacity: '+v.capacity+' guests</p>':'');renderFacilities();$('terms').innerHTML=bookingTerms(v.terms||[]).map(x=>'<p>'+E(x)+'</p>').join('')||'<p>नियम बुकिंग के समय मिलेंगे।</p>';renderServices();render()}
function renderFacilities(){const list=includedItems(venue(),V('event'));$('facility').innerHTML=list.map(x=>'<p>✓ '+E(x)+'</p>').join('');$('facilityTitle').hidden=!list.length;$('facility').hidden=!list.length;$('facilityDisclosure').hidden=!list.length}
function renderServices(){choices=combinedExtraChoices(venue(),V('event'),master);renderExtraChoices($('services'),choices);$('servicesDisclosure').hidden=!choices.length;$('services').hidden=!choices.length;if(!choices.length)$('servicesDisclosure').open=false}
function selection(){return readSelections($('services'),choices)}
function extras(){const selected=selection();return selected?selectedServices(choices,selected):[]}
var syncMonth;function render(){(syncMonth??=venueMonth($('date'),()=>({venue:venue(),slots,ready:connected})))();const v=venue();if(!v)return;const guests=Number(V('guests'))||0,type=V('type'),combined=type!=='venue';
 $('guests').min=combined?Math.max(1,v.minGuests||1):1;$('guests').max=v.capacity||100000;
 $('venueContact').hidden=combined;for(const input of $('venueContact').querySelectorAll('input,textarea'))input.disabled=combined;
 $('packageOptions').hidden=$('facility').hidden&&$('services').hidden;let date=V('date');if(!date)return;
 const busy=booked(slots,v.id,date,'full'),known=connected&&v.ready;
 $('calendarLegend').hidden=!known&&!busy;
 $('availability').textContent=busy?'यह तारीख बुक है। दूसरी तारीख चुनें।':!known?'उपलब्धता की पुष्टि बाकी है।':'खाली है · अंतिम पुष्टि बाकी है';$('availability').classList.toggle('error',busy);
 $('enquire').textContent=combined?'मेन्यू चुनें और खर्च देखें':'WhatsApp पर पूछें';$('enquire').disabled=busy||(!combined&&!phone);$('confirmNote').hidden=combined;
 const [y,m]=date.split('-').map(Number),count=new Date(y,m,0).getDate(),start=new Date(y,m-1,1).getDay();
 $('calendar').innerHTML=['S','M','T','W','T','F','S'].map(d=>'<small style="text-align:center">'+d+'</small>').join('')+Array.from({length:start},()=>'<span></span>').join('')+Array.from({length:count},(_,i)=>{const d=y+'-'+String(m).padStart(2,'0')+'-'+String(i+1).padStart(2,'0'),a=booked(slots,v.id,d,'morning'),b=booked(slots,v.id,d,'evening');return '<button type="button" class="day '+(a||b?'busy':known?'free':'')+(d<today()?' dim':'')+'" data-day="'+d+'" aria-pressed="'+(d===date)+'" '+(d<today()?'disabled':'')+'>'+ (i+1)+'</button>'}).join('');
 const extraCount=$('services').querySelectorAll('[data-extra-key]:checked').length;
 $('servicesCount').textContent=selection()===null?'Check quantity':extraCount?extraCount+' selected':'Optional';
 const list=extras(),validExtras=selection()!==null,set=rateReady(v,type),line=(a,b)=>'<div class="sum"><span>'+E(a)+'</span><b>'+E(b)+'</b></div>';
 $('prices').innerHTML=combined?'<p class="sub">पूरा खर्च देखने के लिए मेन्यू चुनें।</p>':line('सिर्फ जगह',set?money(v.venuePrice):'रेट पूछें')+(list.length&&set&&validExtras?line('कुल अनुमानित खर्च',money(totalFor(v,type,guests,list))):'');
 $('prices').innerHTML+=generatorNoteHTML();
 if(!validExtras){$('prices').innerHTML='<p class="sub">Enter valid extra service quantity.</p>';$('enquire').disabled=true}
 $('feedback').textContent=!combined&&!phone?'WhatsApp number unavailable.':'';
}
$('venue').onchange=renderVenue;$('event').onchange=()=>{renderFacilities();renderServices();render()};$('services').onchange=e=>{updateExtraInput($('services'),e.target);render()};$('services').oninput=e=>{if(e.target.hasAttribute('data-extra-qty'))render()};for(const id of ['type','date','slot','guests'])$(id).addEventListener('change',render);$('guests').oninput=render;$('calendar').onclick=e=>{if(e.target.dataset.day){$('date').value=e.target.dataset.day;render()}};
$('plan').onsubmit=e=>{e.preventDefault();const v=venue();if(!v||!selection()||booked(slots,v.id,V('date'),'full'))return;
 if(V('type')!=='venue'){const p=new URLSearchParams({venue:v.id,event:V('event'),date:V('date'),slot:V('slot'),guests:V('guests'),extras:encodeSelections(selection())});location.href='catering.html?'+p;return}
 if(!phone)return;const message=['MIRZAPUR CATERING & EVENTS • Venue Enquiry',v.name,V('event'),V('date')+' | '+V('slot'),V('guests')+' guests','Venue Only',...(includedItems(v,V('event')).length?['Included Facilities',...includedItems(v,V('event'))]:[]),...(extras().length?['Selected Extra Services',...extras().map(x=>x.name)]:[]),rateReady(v,'venue')?'Estimated: '+money(totalFor(v,'venue',+V('guests'),extras())):'Price confirmation required',GENERATOR_NOTICE+' · '+GENERATOR_USAGE,'Name: '+V('name'),'Mobile: '+V('mobile'),V('notes')].join('\n');location.href=wa(phone,message)};
init();
try{const{db}=await import('./firebase-config.js'),f=await import('https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js');const [vs,ss,cfg,menuConfig]=await Promise.allSettled([f.getDocsFromServer(f.query(f.collection(db,'eventVenues'),f.where('active','==',true))),f.getDocsFromServer(f.collection(db,'eventSlots')),f.getDocFromServer(f.doc(db,'businessSettings','public')),f.getDocFromServer(f.doc(db,'cateringConfig','public'))]);if(vs.status==='fulfilled')venues=vs.value.docs.map(d=>({...d.data(),id:d.id}));if(ss.status==='fulfilled'){slots=Object.fromEntries(ss.value.docs.map(d=>[d.id,d.data()]));connected=vs.status==='fulfilled'}if(menuConfig.status==='fulfilled'){try{master=JSON.parse(menuConfig.value.data()?.config?.json||'{}').masterServices||[]}catch{}}if(cfg.status==='fulfilled'){const c=cfg.value.data();if(c?.whatsappEnabled&&/^[1-9]\d{7,14}$/.test(c.serviceWhatsApp))phone=c.serviceWhatsApp}init();if(connected)f.onSnapshot(f.collection(db,'eventSlots'),s=>{slots=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));render()},()=>{connected=false;render()})}catch(e){$('feedback').textContent='Connection unavailable. कृपया बाद में कोशिश करें।'}

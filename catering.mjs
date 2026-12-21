import {defaults,labels,quote} from './catering-model.mjs?v=5'
import {VENUES,EVENTS,serviceApplies,rateReady,booked,packageBreakdown,escape as safe} from './events-model.mjs?v=5'
const $=id=>document.getElementById(id),val=id=>$(id).value
const money=n=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2})
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const names=['Standard','Premium','Royal']
const upgrades=['मौजूदा व्यवस्था','सभी वेटर लेडीज • बेहतर क्रॉकरी, बुफे और टेबल कवर • selected हुए पेय की वेलकम सर्विंग','Premium के साथ फूलों की सजावट और इवेंट सुपरवाइजर']
const state={ids:[],team:'normal',plates:'china',buffet:true,level:0}
let c=defaults,groups=c.groups,step=0,q,phone='',db,fs
let catalogueLive=false,venues=VENUES,venueSlots={},slotsKnown=false,venueLoaded=false,selectedExtras=[],extraScope='',prefill=true,combinedPrice
const params=new URLSearchParams(location.search),ownEvents=[...EVENTS,'Bhandara'];
const selectedVenue=()=>venues.find(v=>v.id===val('venueSelect'))||null;
const getVenueExtras=()=>{const v=selectedVenue();return v?selectedExtras.map(i=>v.services?.[i]).filter(x=>x&&serviceApplies(x,val('event'))):[]};
const venueBusy=()=>{const v=selectedVenue();return !!(v&&val('date')&&booked(venueSlots,v.id,val('date'),val('venueSlot')))};
function eventOptions(event){const v=selectedVenue(),choices=v?.events?.length?v.events:ownEvents;$('event').innerHTML=choices.map(x=>'<option value="'+safe(x)+'">'+safe(x)+'</option>').join('');if(choices.includes(event))$('event').value=event}
function venueOptions(){
 const previous=val('venueSelect')||(!venueLoaded&&prefill?params.get('venue'):'');
 $('venueSelect').innerHTML='<option value="">My Own Location</option>'+venues.filter(v=>v.active).map(v=>'<option value="'+safe(v.id)+'">'+safe(v.name)+'</option>').join('');
 if(previous&&venues.some(v=>v.id===previous&&v.active))$('venueSelect').value=previous;
 eventOptions(val('event')||params.get('event'));
}
function updateVenueUI(){
 const v=selectedVenue(),scope=(v?.id||'')+'|'+val('event');
 if(scope!==extraScope){selectedExtras=[];extraScope=scope}
 if(prefill&&venueLoaded&&v&&v.id===params.get('venue')&&val('event')===params.get('event')){
  selectedExtras=(params.get('extras')||'').split(',').filter(x=>/^\d+$/.test(x)).map(Number).filter(i=>v.services?.[i]&&serviceApplies(v.services[i],val('event')));prefill=false
 }
 $('venueDetails').hidden=!v;$('ownAddress').hidden=!!v;$('place').disabled=!!v;
 if(v){
  $('venueAddress').textContent=v.address;
  $('venueRate').innerHTML='<strong>'+(rateReady(v,'complete')?money(v.platePrice)+'/guest':'Rate on request')+'</strong><small>Venue charge</small>';
  $('venueAvailability').textContent=venueBusy()?'Slot booked — choose another.':slotsKnown&&v.ready&&val('date')?'Available · final confirmation pending':'Availability: confirmation pending';
  $('venueAvailability').classList.toggle('warn',venueBusy());
  $('venueIncluded').innerHTML=[...(v.facilities||[]),...(v.terms||[])].map(t=>'<p>'+safe(t)+'</p>').join('');
  $('venueFacilities').hidden=!$('venueIncluded').innerHTML;
  const eligible=(v.services||[]).map((s,i)=>({s,i})).filter(({s})=>serviceApplies(s,val('event')));
  selectedExtras=selectedExtras.filter(i=>eligible.some(x=>x.i===i));
  $('venueExtrasBox').hidden=!eligible.length;$('venueExtras').innerHTML=eligible.map(({s,i})=>'<label class="choice"><input type="checkbox" data-extra="'+i+'" '+(selectedExtras.includes(i)?'checked':'')+'>'+safe(s.name)+' · '+money(s.price)+'</label>').join('');
 }else{selectedExtras=[];$('venueAvailability').textContent=''}
}
function combined(){const v=selectedVenue();return packageBreakdown(v&&rateReady(v,'complete')?v:null,'complete',state.n,getVenueExtras(),q.total)}
function totalLabel(){return selectedVenue()&&!rateReady(selectedVenue(),'complete')?'Estimate (excl. venue)':'Total Estimate'}
function locationLabel(){const v=selectedVenue();return v?v.name+' • '+v.address:val('place')}
function slotMatches(){if(!selectedVenue())return true;const h=Number(val('time').slice(0,2)),slot=val('venueSlot');return slot==='full'||(slot==='morning'?h>=6&&h<18:h>=18||h<6)}
function validateDetails(){
 $('date').min=today();
 $('date').setCustomValidity(c.closedDates.split(',').map(x=>x.trim()).includes(val('date'))&&val('date')?'Date unavailable.':venueBusy()?'Venue slot booked.':'');
 $('time').setCustomValidity(slotMatches()?'':'Start time must match the selected slot.');
 return $('details').checkValidity()&&Number.isSafeInteger(+val('guests'))
}

const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
$('date').min=today();
$('date').value=params.get('date')>=today()&&/^\d{4}-\d{2}-\d{2}$/.test(params.get('date'))?params.get('date'):today();
if(/^\d+$/.test(params.get('guests')))$('guests').value=params.get('guests');
if(['morning','evening','full'].includes(params.get('slot'))){$('venueSlot').value=params.get('slot');$('time').value=params.get('slot')==='morning'?'11:00':params.get('slot')==='full'?'06:00':'19:00'}
venueOptions();updateVenueUI();
const row=(title,value)=>'<div class="row"><span>'+esc(title)+'</span><b>'+esc(value)+'</b></div>'
const button=(label,action,active=false)=>'<button data-do="'+action+'" class="'+(active?'active':'')+'">'+label+'</button>'
const toggle=(arr,x)=>arr.includes(x)?arr.filter(v=>v!==x):[...arr,x]
function menu(){
 $('menu').hidden=state.mode==='staff'
 $('range').textContent=c.items.filter(x=>x.enabled).length+' options'
 $('picked').textContent='Selected ('+state.ids.length+')'
 if($('items').childElementCount){if(onlyPicked)filterItems();return}
 $('items').innerHTML=groups.map((name,g)=>{
 const rows=c.items.map((x,i)=>x.enabled&&x.group===g?'<label><input type="checkbox" value="'+i+'" '+(state.ids.includes(i)?'checked':'')+'>'+esc(x.name)+'</label>':'').join('')
 return rows?'<details class="category" '+(g===0?'open':'')+'><summary>'+esc(name)+'<span id="count'+g+'"></span></summary>'+rows+'</details>':''
 }).join('')
 if(onlyPicked||val('find'))filterItems()
}
let onlyPicked=false
const simple=t=>t.normalize('NFD').toLowerCase().replace(/[़\s]/g,'')
function filterItems(){
 const term=simple(val('find'))
 let count=0
 for(const section of $('items').children){
  let visible=0
  for(const label of section.querySelectorAll('label')){
   const input=label.firstElementChild
   label.hidden=(onlyPicked&&!input.checked)||!simple(label.textContent).includes(term)
   if(!label.hidden)visible++
  }
  count+=visible
  section.hidden=!visible
  if(onlyPicked||term){
   section.dataset.before??=String(section.open)
   section.open=!!visible
  }else if(section.dataset.before!==undefined){
   section.open=section.dataset.before==='true'
   delete section.dataset.before
  }
 }
 $('empty').hidden=count>0
 $('empty').textContent=onlyPicked?'कोई आइटम चुना नहीं है।':'आइटम नहीं मिला।'
}
$('find').oninput=filterItems
$('picked').onclick=()=>{
 onlyPicked=!onlyPicked
 $('find').value=''
 $('picked').setAttribute('aria-pressed',String(onlyPicked))
 filterItems()
}
$('items').onchange=e=>{
 state.ids=toggle(state.ids,Number(e.target.value))
 $('notice').textContent=''
 render()
}
function chosen(){
 return groups.flatMap((name,g)=>{
 const items=q.food.filter(x=>x.group===g).map(x=>x.name)
 return items.length?[name+' — '+items.join(', ')]:[]
 })
}
function arrangements(){
 const services=[]
 if(q.wait>q.women)services.push('नॉर्मल वेटर × '+(q.wait-q.women))
 if(q.women)services.push('लेडीज वेटर × '+q.women)
 if(q.cleaning)services.push('बर्तन सफाई × '+q.cleaning)
 for(const [key,count] of Object.entries(q.units)){
 if(['waiter','lady','cleaner','gas'].includes(key))continue
 services.push(labels[key].split(' /')[0]+' × '+count)
 }
 if(state.plates==='own')services.push('अपने बर्तन')
 if(state.team==='own'&&['full','staff'].includes(state.mode))services.push('अपने वेटर')
 return services
}
function services(){
 const serve=['full','staff'].includes(state.mode)
 const select=(id,label,opts)=>'<label>'+label+'<select data-field="'+id+'">'+Object.entries(opts).map(([v,t])=>'<option value="'+v+'" '+(state[id]===v?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
 const box=(k,txt,on)=>'<label class="choice"><input type="checkbox" data-box="'+k+'" '+(on?'checked':'')+'>'+txt+'</label>'
 $('services').innerHTML=select('plates','Plates & Crockery',{own:'अपने बर्तन',paper:'डिस्पोजेबल',...(serve?{china:'क्रॉकरी'}:{})})+
 (serve?select('team','वेटर',{normal:'नॉर्मल',lady:'लेडीज',mix:'दोनों मिक्स',own:'अपने वेटर'})+box('buffet','Buffet Counter',state.buffet):'')
 $('crew').innerHTML=arrangements().map(t=>'<span>'+esc(t)+'</span>').join('')
}
function summary(){
 const v=selectedVenue(),p=combined(),known=!v||rateReady(v,'complete');
 return ['MIRZAPUR CATERING & EVENTS • Estimated Quote',val('event')+' • '+val('date')+' '+val('time')+(v?' | '+val('venueSlot'):'')+' • '+val('meal'),locationLabel(),state.n+' guests • '+$('mode').selectedOptions[0].text,
 ...chosen(),...arrangements(),names[q.level]+' • '+upgrades[q.level],
 'Catering: '+money(p.catering)+(v?'\nVenue: '+(known?money(v.platePrice)+' × '+state.n+' = '+money(p.venue):'Rate on request'):''),
 ...getVenueExtras().map(x=>x.name+': '+money(x.price)),totalLabel()+': '+money(p.total)+(known?' • '+money(p.total/state.n)+'/guest':''),
 (catalogueLive?'Availability and final rate subject to confirmation.':'Catalogue not verified — draft estimate, confirm menu rates.')].join('\n')
}
function review(){
 const p=combined(),v=selectedVenue(),known=!v||rateReady(v,'complete'),budget=+val('budget'),over=budget&&known?p.total-budget:0
 const list=values=>values.map(t=>'<div class="line">'+esc(t)+'</div>').join('')
 $('bill').innerHTML='<h2>Your Menu & Quote</h2><p>'+esc([val('event'),val('date'),val('time'),val('meal'),locationLabel(),$('mode').selectedOptions[0].text].join(' • '))+'</p>'+
 row('guests',state.n)+row('Menu Items',q.food.length)+list(chosen())+
 '<h3>Included Service</h3>'+list(arrangements())+'<p>'+names[q.level]+' • '+upgrades[q.level]+'</p>'+
 row('Catering (incl. services)',money(p.catering))+(v?row('Venue Charge',known?money(v.platePrice)+' × '+state.n+' = '+money(p.venue):'On request'):'')+getVenueExtras().map(s=>row(s.name,money(s.price))).join('')+
 (known?row('Per Guest',money(p.total/state.n)):'')+row(totalLabel(),money(p.total))+(!known?'<p class="warn">Venue rate की पुष्टि बाकी है।</p>':'')+
 (over>0?'<p class="warn">बजट से '+money(over)+' अधिक। मेन्यू या सर्विस बदल सकते हैं।</p>':'')+button('Edit Menu','step 1')
 $('upgrade').innerHTML=!q.eligible||!(c.premium||c.royal)?(state.mode==='full'?'<p>अपग्रेड के लिए हमारी क्रॉकरी, वेटर व बुफे चुनें।</p>':''):
 '<section class="panel"><h2>Service Upgrade</h2><p>खाने का मेन्यू वही रहेगा। पहले से चुने हुए लेडीज वेटर का अंतर घटाया गया है।</p>'+names.map((name,i)=>i===1&&!c.premium||i===2&&!c.royal?'':button((q.level===i?'✓ ':'')+name+' • +'+money(q.options[i])+'<span>'+upgrades[i]+'</span><span>'+money(q.options[i]/state.n)+' अतिरिक्त प्रति व्यक्ति</span>','level '+i,i===q.level)).join('')+'</section>'
}
function render(){
 const entered=Number(val('guests'));state.n=Number.isSafeInteger(entered)&&entered>0&&entered<=100000?entered:c.minimum;state.mode=val('mode')
 updateVenueUI();const v=selectedVenue(),minimum=Math.max(c.minimum,v?.minGuests||1);
 $('guests').min=minimum;$('guests').max=v?.capacity||100000;
 q=quote(c,state);state.level=q.level;combinedPrice=combined();
 $('min').textContent='Minimum '+minimum+' guests'
 $('steps').innerHTML=['Event','Menu','Quote'].map((t,i)=>button(t,'step '+i,step===i)).join('')
 ;['details','builder','review'].forEach((id,i)=>$(id).hidden=i!==step)
 if(step===1){
 menu();services()
 groups.forEach((_,g)=>{
 const el=$('count'+g),n=q.food.filter(x=>x.group===g).length
 if(el)el.textContent=n?'✓ '+n+' selected':c.items.filter(x=>x.enabled&&x.group===g).length+' options'
 })
 }else {
 $('items').replaceChildren();onlyPicked=false;$('find').value='';$('empty').hidden=true
 $('picked').setAttribute('aria-pressed','false')
 }
 if(step!==2){$('bill').replaceChildren();$('upgrade').replaceChildren();$('feedback').textContent=''}
 if(step===2)review()
 $('amount').innerHTML=step===2?'<b>'+money(combinedPrice.total)+'</b>'+(!v||rateReady(v,'complete')?money(combinedPrice.total/state.n)+'/guest':'Venue rate pending'):step===1?'<b>'+state.n+' guests</b>'+q.food.length+' items selected':'<b>Book Your Menu</b>'
 $('next').textContent=['Continue →','View Quote →',phone?'Send on WhatsApp':'Copy Quote'][step]
 $('next').disabled=step===2&&(!c.open||venueBusy())
 $('notice').textContent=!c.open?'अभी बुकिंग बंद है।':step===2&&!catalogueLive?'Menu rates: confirmation pending.':''
}
function go(i){
 if(i>0){
 if(!validateDetails()){step=0;render();$('details').reportValidity();return}
 }
 if(i===2&&(!q.food.length&&state.mode!=='staff'||state.mode==='staff'&&q.lines.length<2)){
 step=1;render();$('notice').textContent='कम से कम एक आइटम या सर्विस चुनें।';$('notice').scrollIntoView();return}
 step=i;render();if(i===0)scrollTo(0,0);else $('steps').scrollIntoView()
}
$('details').oninput=e=>{if(e.target.closest('#venueExtras')||['venueSelect','event','venueSlot'].includes(e.target.id))return;$('date').setCustomValidity('');$('time').setCustomValidity('');render()}
$('venueSelect').onchange=()=>{prefill=false;eventOptions(val('event'));$('date').setCustomValidity('');render()};
$('event').onchange=()=>{prefill=false;render()};
$('venueSlot').onchange=()=>{$('time').value=val('venueSlot')==='morning'?'11:00':val('venueSlot')==='full'?'06:00':'19:00';$('date').setCustomValidity('');$('time').setCustomValidity('');render()};
$('venueExtras').onchange=e=>{if(e.target.dataset.extra!==undefined){selectedExtras=toggle(selectedExtras,+e.target.dataset.extra);render()}};

$('details').onsubmit=e=>{e.preventDefault();go(1)}
$('mode').onchange=()=>{
 state.plates=['full','staff'].includes(val('mode'))?'china':'own'
 if(val('mode')==='staff')state.ids=[]
 state.level=0;render()
}
$('services').onchange=({target:t})=>{
 if(t.dataset.field)state[t.dataset.field]=t.value
 else if(t.dataset.box==='buffet')state.buffet=t.checked

 state.level=0;render()
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-do]')?.dataset.do
 if(!action)return
 const [key,v]=action.split(' '),i=+v
 if(key==='step')return go(i)
 if(key==='level')state.level=i
 render()
})
$('print').onclick=()=>window.print()
async function copy(text){
 try{await navigator.clipboard.writeText(text);$('feedback').textContent='कॉपी हो गया।'}
 catch{$('feedback').textContent=text}
}
$('copy').onclick=()=>copy(summary())
$('contact').onsubmit=e=>e.preventDefault()
$('next').onclick=async()=>{
 if(step<2)return go(step+1)
 if(!c.open||!validateDetails()||venueBusy()){go(0);return}if(!$('contact').reportValidity())return
 const message=summary()+'\n'+val('customer')+' • '+val('phone')
 if(phone)location.href='https://wa.me/'+phone+'?text='+encodeURIComponent(message)
 else await copy(message)
}
render()
async function connect(){
 try{
 ;({db}=await import('./firebase-config.js'))
 fs=await import('https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js')
 const get=(col,id)=>fs.getDocFromServer(fs.doc(db,col,id))
 get('businessSettings','public').then(s=>{
 const d=s.data()
 if(d?.whatsappEnabled===true)phone=/^[1-9]\d{7,14}$/.test(d.serviceWhatsApp)?d.serviceWhatsApp:''
 render()
 }).catch(()=>{})
 const [vs,ss]=await Promise.allSettled([fs.getDocsFromServer(fs.query(fs.collection(db,'eventVenues'),fs.where('active','==',true))),fs.getDocsFromServer(fs.collection(db,'eventSlots'))]);
 if(vs.status==='fulfilled'){venues=vs.value.docs.map(d=>({...d.data(),id:d.id}));venueOptions();venueLoaded=true}
 if(ss.status==='fulfilled'){venueSlots=Object.fromEntries(ss.value.docs.map(d=>[d.id,d.data()]));slotsKnown=vs.status==='fulfilled'}
 render();
 if(slotsKnown)fs.onSnapshot(fs.collection(db,'eventSlots'),s=>{venueSlots=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));render()},()=>{slotsKnown=false;render()});
 const snap=await get('cateringConfig','public')
 if(snap.exists()){
 if(!snap.data().config.json)return
 const fresh=JSON.parse(snap.data().config.json);catalogueLive=true;groups=fresh.groups
 const picked=state.ids.map(i=>c.items[i].name)
 c=fresh;$('items').replaceChildren()
 state.ids=c.items.flatMap((x,i)=>x.enabled&&picked.includes(x.name)?[i]:[])
 if(step)go(step);else render()
 }
 }catch{render()}
}
connect()


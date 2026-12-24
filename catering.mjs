import {venueMonth} from './venue-month.mjs?v=27';
import {GENERATOR_NOTICE,GENERATOR_USAGE,generatorNoteHTML} from './generator-policy.mjs?v=1';
import {defaults,quote} from './catering-model.mjs?v=5'
import {mountMealSchedule,scheduledQuote,validMeals,menuLines,mealHeading} from './meal-schedule.mjs?v=2-ranges'
import {customerServices} from './catering-customer-services.mjs?v=1'
import {VENUES,EVENTS,serviceApplies,rateReady,booked,packageBreakdown,bookingTerms,escape as safe} from './events-model.mjs?v=8'
import {includedItems,combinedExtraChoices,renderExtraChoices,updateExtraInput,readSelections,selectedServices,parseSelections} from './venue-packages.mjs?v=3-generator'
const $=id=>document.getElementById(id),val=id=>$(id).value
const money=n=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2})
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const names=['Standard','Premium','Royal']
const upgrades=['मौजूदा व्यवस्था','सभी वेटर लेडीज • बेहतर क्रॉकरी, बुफे और टेबल कवर • selected हुए पेय की वेलकम सर्विंग','Premium के साथ फूलों की सजावट और इवेंट सुपरवाइजर']
const state={ids:[],team:'normal',plates:'china',buffet:true,level:0}
let c=defaults,groups=c.groups,step=0,q,phone='',db,fs
let catalogueLive=false,venues=VENUES,venueSlots={},slotsKnown=false,venueLoaded=false,choices=[],extraScope='',extraContext='',prefill=true,combinedPrice
const params=new URLSearchParams(location.search),ownEvents=[...EVENTS,'Bhandara'];
const selectedVenue=()=>venues.find(v=>v.id===val('venueSelect'))||null;
const getVenueExtras=()=>{const chosen=readSelections($('venueExtras'),choices);return chosen?selectedServices(choices,chosen):[]};
const venueBusy=()=>{const v=selectedVenue();return !!(v&&val('date')&&booked(venueSlots,v.id,val('date'),val('venueSlot')))};
function eventOptions(event){const v=selectedVenue(),choices=v?.events?.length?v.events:ownEvents;$('event').innerHTML=choices.map(x=>'<option value="'+safe(x)+'">'+safe(x)+'</option>').join('');if(choices.includes(event))$('event').value=event}
function venueOptions(){
 const previous=val('venueSelect')||(!venueLoaded&&prefill?params.get('venue'):'');
 $('venueSelect').innerHTML='<option value="">मेरा घर / दूसरी जगह</option>'+venues.filter(v=>v.active).map(v=>'<option value="'+safe(v.id)+'">'+safe(v.name)+'</option>').join('');
 if(previous&&venues.some(v=>v.id===previous&&v.active))$('venueSelect').value=previous;
 eventOptions(val('event')||params.get('event'));
}
function updateVenueUI(){
 const v=selectedVenue(),eligible=combinedExtraChoices(v,val('event'),catalogueLive?c.masterServices:[]),context=JSON.stringify([v?.id||'',val('event')]),scope=JSON.stringify([context,eligible]);
 const willPrefill=prefill&&venueLoaded&&v&&v.id===params.get('venue')&&val('event')===params.get('event');
 if(scope!==extraScope||willPrefill){
  const old=context===extraContext?(readSelections($('venueExtras'),choices)||new Map()):new Map();
  if(willPrefill)for(const [k,n] of parseSelections(params.get('extras'),eligible))old.set(k,n);
  choices=eligible;renderExtraChoices($('venueExtras'),choices,old);extraScope=scope;extraContext=context;
  if(willPrefill&&(catalogueLive||!String(params.get('extras')).includes('master-')))prefill=false;
 }
 $('venueExtrasBox').hidden=!choices.length;
 if(step!==3||!choices.length)$('venueExtrasBox').open=false;
 const extraCount=$('venueExtras').querySelectorAll('[data-extra-key]:checked').length;
 $('venueExtrasCount').textContent=readSelections($('venueExtras'),choices)===null?'Check quantity':extraCount?extraCount+' selected':'Optional';
 $('venueDetails').hidden=!v;$('ownAddress').hidden=!!v;$('place').disabled=!!v;
 if(v){
  $('venueAddress').textContent=v.address;
  
  $('venueAvailability').textContent=venueBusy()?'यह समय बुक है। दूसरा समय चुनें।':slotsKnown&&v.ready&&val('date')?'खाली है · अंतिम पुष्टि बाकी है':'उपलब्धता की पुष्टि बाकी है।';
  $('venueAvailability').classList.toggle('warn',venueBusy());
  $('venueIncluded').innerHTML=[...includedItems(v,val('event')),...bookingTerms(v.terms||[])].map(t=>'<p>'+safe(t)+'</p>').join('');
  $('venueFacilities').hidden=!$('venueIncluded').innerHTML;
 }else{$('venueAvailability').textContent=''}

}
function combined(){const v=selectedVenue();return packageBreakdown(v&&rateReady(v,'complete')?v:null,'complete',state.n,getVenueExtras(),q.total)}
function totalLabel(){return 'Total Package Estimate'}
function locationLabel(){const v=selectedVenue();return v?v.name+' • '+v.address:val('place')}
function slotMatches(){if(!selectedVenue())return true;const h=Number(val('time').slice(0,2)),slot=val('venueSlot');return slot==='full'||(slot==='morning'?h>=6&&h<18:h>=18||h<6)}
function validateDetails(){
 $('date').min=today();
 $('date').setCustomValidity(c.closedDates.split(',').map(x=>x.trim()).includes(val('date'))&&val('date')?'Date unavailable.':venueBusy()?'Venue slot booked.':'');
 $('time').setCustomValidity(selectedVenue()&&mealSchedule.count>1&&state.mode!=='staff'&&val('venueSlot')!=='full'?'Choose Full day for multiple meals.':slotMatches()?'':'Start time must match the selected slot.');
 return val('date')>=today()&&!venueBusy()&&!c.closedDates.split(',').map(x=>x.trim()).includes(val('date'))&&$('details').checkValidity()&&Number.isSafeInteger(+val('guests'))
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
const mealSchedule=mountMealSchedule($('mealSchedule'),{
 changed:switchMeal=>{state.ids=mealSchedule.ids;if(switchMeal){$('items').replaceChildren();$('find').value='';onlyPicked=false;$('picked').setAttribute('aria-pressed','false')}render()},
 added:()=>{if(selectedVenue()){$('venueSlot').value='full';$('time').value='06:00'}}
})
const mealRows=()=>mealSchedule.snapshot(state.n)
const safeMeals=()=>mealRows().map(m=>({...m,n:Number.isSafeInteger(m.n)&&m.n>0&&m.n<=state.n?m.n:state.n}))
const mealsValid=()=>validMeals(mealRows(),state.n,state.mode)
const currentMenuLines=()=>state.mode==='staff'?[]:menuLines(c,mealRows())
const mealLabel=()=>mealSchedule.count>1?'Multi-Meal Catering':mealRows()[0].type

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
 state.ids=toggle(state.ids,Number(e.target.value));mealSchedule.ids=state.ids
 $('notice').textContent=''
 render()
}
function chosen(){return currentMenuLines()}
const arrangements=()=>customerServices(q,state)
const venueFacilities=()=>includedItems(selectedVenue(),val('event'))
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
 return ['MIRZAPUR CATERING & EVENTS • Estimated Quote',val('event')+' • '+val('date')+' '+val('time')+(v?' | '+val('venueSlot'):'')+' • '+mealLabel(),locationLabel(),state.n+' guests • '+$('mode').selectedOptions[0].text,
 '', 'Selected Menu',...chosen(),
 ...(arrangements().length?['','Included Services',...arrangements()]:[]),
 'Service Package: '+names[q.level],...(q.level?[upgrades[q.level]]:[]),
 ...(venueFacilities().length?['','Venue Facilities',...venueFacilities()]:[]),
 ...(getVenueExtras().length?['','Selected Extra Services',...getVenueExtras().map(x=>x.name)]:[]),'',totalLabel()+': '+(known?money(p.total):'रेट पूछें'),
 GENERATOR_NOTICE+' · '+GENERATOR_USAGE,
 (catalogueLive?'Availability and final rate subject to confirmation.':'Catalogue not verified — draft estimate, confirm menu rates.')].join('\n')
}
function review(){
 const p=combined(),v=selectedVenue(),known=!v||rateReady(v,'complete'),budget=+val('budget'),over=budget&&known?p.total-budget:0
 const validExtras=readSelections($('venueExtras'),choices)!==null&&mealsValid();
 const list=values=>values.map(t=>'<div class="line">'+esc(t)+'</div>').join('')
 $('bill').innerHTML='<h2>Your Menu & Quote</h2><p>'+esc([val('event'),val('date'),val('time'),mealLabel(),locationLabel(),$('mode').selectedOptions[0].text].join(' • '))+'</p>'+
 row('guests',state.n)+row('Menu Items',q.food.length)+list(chosen())+
 (arrangements().length?'<h3>Included Services</h3>'+list(arrangements()):'')+'<p>Service Package: '+names[q.level]+(q.level?' • '+upgrades[q.level]:'')+'</p>'+
 (venueFacilities().length?'<h3>Venue Facilities</h3>'+list(venueFacilities()):'')+
 (getVenueExtras().length?'<h3>Selected Extra Services</h3>'+list(getVenueExtras().map(s=>s.name)):'')+
 row(totalLabel(),!validExtras?'Check quantity':known?money(p.total):'रेट पूछें')+generatorNoteHTML()+(!known?'<p class="warn">Final package rate confirmation pending.</p>':'')+
 (over>0?'<p class="warn">बजट से अधिक। मेन्यू या सर्विस बदल सकते हैं।</p>':'')+button('Edit Menu','step 2')
 $('upgrade').innerHTML=!q.eligible||!(c.premium||c.royal)?(state.mode==='full'?'<p>अपग्रेड के लिए हमारी क्रॉकरी, वेटर व बुफे चुनें।</p>':''):
 '<section class="panel"><h2>Service Upgrade</h2><p>खाने का मेन्यू वही रहेगा। अपनी पसंद की Service चुनें।</p>'+names.map((name,i)=>i===1&&!c.premium||i===2&&!c.royal?'':button((q.level===i?'✓ ':'')+name+'<span>'+upgrades[i]+'</span>','level '+i,i===q.level)).join('')+'</section>'
}
var syncMonth;function render(){(syncMonth??=venueMonth($('date'),()=>({venue:selectedVenue(),slots:venueSlots,ready:slotsKnown,closed:String(c.closedDates||'').split(',').map(x=>x.trim())})))();
 const entered=Number(val('guests'));state.n=Number.isSafeInteger(entered)&&entered>0&&entered<=100000?entered:c.minimum;state.mode=val('mode')
 updateVenueUI();const v=selectedVenue(),validExtras=readSelections($('venueExtras'),choices)!==null,minimum=Math.max(c.minimum,v?.minGuests||1);
 $('guests').min=minimum;$('guests').max=v?.capacity||100000;
 mealSchedule.sync(state.n,val('meal'));state.ids=mealSchedule.ids;
 q=scheduledQuote(c,state,safeMeals());state.level=q.level;combinedPrice=combined();
 $('min').textContent='कम से कम '+minimum+' मेहमान'
 $('steps').innerHTML=['आयोजन','जगह','मेन्यू','खर्च'].map((t,i)=>button((i+1)+' '+t,'step '+i,step===i)).join('')
 $('steps').children[step].setAttribute('aria-current','step')
 $('details').hidden=step>1
 ;['occasion','locationPanel','builder','review'].forEach((id,i)=>$(id).hidden=i!==step)
 if(step===2){
 menu();services()
 groups.forEach((_,g)=>{
 const el=$('count'+g),n=state.ids.filter(i=>c.items[i]?.group===g&&c.items[i]?.enabled).length
 if(el)el.textContent=n?'✓ '+n+' selected':c.items.filter(x=>x.enabled&&x.group===g).length+' options'
 })
 }else {
 $('items').replaceChildren();onlyPicked=false;$('find').value='';$('empty').hidden=true
 $('picked').setAttribute('aria-pressed','false')
 }
 if(step!==3){$('bill').replaceChildren();$('upgrade').replaceChildren();$('feedback').textContent=''}
 if(step===3)review()
 $('amount').innerHTML=step===3?'<b>'+(!validExtras?'Check quantity':!v||rateReady(v,'complete')?money(combinedPrice.total):'रेट पूछें')+'</b>अनुमानित खर्च':step===2?'<b>'+state.n+' guests</b>'+state.ids.length+' items selected':'<b>चरण '+(step+1)+' / 4</b>'
 $('next').textContent=['आगे बढ़ें →','मेन्यू चुनें →','खर्च देखें →',phone?'WhatsApp पर भेजें':'Copy Quote'][step]
 $('next').disabled=step===3&&(!c.open||venueBusy()||!validExtras||!mealsValid());$('copy').disabled=$('print').disabled=!validExtras||!mealsValid()
 $('notice').textContent=!c.open?'अभी बुकिंग बंद है।':step===3&&!catalogueLive?'Menu rates: confirmation pending.':''
}
function go(i){
 if(i===1){
  // Location and time slot can still be changed on this screen.
  $('date').setCustomValidity('');$('time').setCustomValidity('')
  const invalid=$('occasion').querySelector(':invalid')
  if(invalid){step=0;render();invalid.reportValidity();return}
 }
 if(i>1 && !validateDetails()){
 const invalid=$('occasion').querySelector(':invalid')
 step=invalid?0:1;render()
  ;(invalid||$('locationPanel').querySelector(':invalid'))?.reportValidity()
  return
 }
 if(i===3&&(!mealsValid()||!q.food.length&&state.mode!=='staff'||state.mode==='staff'&&q.lines.length<2)){
 step=2;render();$('notice').textContent='हर Meal का सही From–To Time, मेहमान और कम से कम एक Menu Item चुनें।';$('notice').scrollIntoView();return}
 step=i;render();if(i===0)scrollTo(0,0);else $('steps').scrollIntoView()
}
$('details').oninput=e=>{if(e.target.closest('#venueExtras')||['venueSelect','event','venueSlot'].includes(e.target.id))return;$('date').setCustomValidity('');$('time').setCustomValidity('');render()}
$('venueSelect').onchange=()=>{prefill=false;if(selectedVenue()&&mealSchedule.count>1&&state.mode!=='staff'){$('venueSlot').value='full';$('time').value='06:00'}eventOptions(val('event'));$('date').setCustomValidity('');render()};
$('event').onchange=()=>{prefill=false;render()};
$('venueSlot').onchange=()=>{$('time').value=val('venueSlot')==='morning'?'11:00':val('venueSlot')==='full'?'06:00':'19:00';$('date').setCustomValidity('');$('time').setCustomValidity('');render()};
$('venueExtras').onchange=e=>{updateExtraInput($('venueExtras'),e.target);render()};$('venueExtras').oninput=e=>{if(e.target.hasAttribute('data-extra-qty'))render()};

$('details').onsubmit=e=>{e.preventDefault();go(step+1)}
$('mode').onchange=()=>{
 state.plates=['full','staff'].includes(val('mode'))?'china':'own'
 if(val('mode')==='staff'){mealSchedule.clear();state.ids=[];$('items').replaceChildren()}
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
$('copy').onclick=()=>{if(readSelections($('venueExtras'),choices)!==null&&mealsValid())copy(summary())}
$('contact').onsubmit=e=>e.preventDefault()
$('next').onclick=async()=>{
 if(step<3)return go(step+1)
 if(readSelections($('venueExtras'),choices)===null||!mealsValid())return;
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
 const [vs,ss,menuResult]=await Promise.allSettled([fs.getDocsFromServer(fs.query(fs.collection(db,'eventVenues'),fs.where('active','==',true))),fs.getDocsFromServer(fs.collection(db,'eventSlots')),get('cateringConfig','public')]);
 if(vs.status==='fulfilled'){venues=vs.value.docs.map(d=>({...d.data(),id:d.id}));venueOptions();venueLoaded=true}
 if(ss.status==='fulfilled'){venueSlots=Object.fromEntries(ss.value.docs.map(d=>[d.id,d.data()]));slotsKnown=vs.status==='fulfilled'}
 render();
 if(slotsKnown)fs.onSnapshot(fs.collection(db,'eventSlots'),s=>{venueSlots=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));render()},()=>{slotsKnown=false;render()});
 const snap=menuResult.value
 if(snap?.exists()){
 if(!snap.data().config.json)return
 const fresh=JSON.parse(snap.data().config.json);catalogueLive=true;groups=fresh.groups
 mealSchedule.remap(c,fresh);c=fresh;$('items').replaceChildren();state.ids=mealSchedule.ids
 if(step>1)go(step);else render()
 }
 }catch{render()}
}
connect()


import {menuMatches,mealsFit} from './team-desk.mjs?v=1';
import {venueMonth} from './venue-month.mjs?v=27';
import {GENERATOR_NOTICE,GENERATOR_USAGE,generatorNoteHTML} from './generator-policy.mjs?v=1';
import {quote} from './catering-model.mjs?v=5';
import {mountMealSchedule,scheduledQuote,validMeals,menuLines,mealHeading} from './meal-schedule.mjs?v=2-ranges';
import {customerServices} from './catering-customer-services.mjs?v=1';
import {EVENTS,money,escape as E,today,booked,rateReady,packageBreakdown,customSlot} from './events-model.mjs?v=13-offsite';
import {includedItems,combinedExtraChoices,renderExtraChoices,updateExtraInput,readSelections,selectedServices} from './venue-packages.mjs?v=3-generator';

const MODES={full:'Full Catering',delivery:'Food Delivery',cook:'On-site Cooking',staff:'Staff & Equipment Only'};
const PACKAGES=['Standard','Premium','Royal'];
const UPGRADES=['Standard','Premium – Lady Waiters, upgraded crockery, buffet & table covers','Royal – Premium, floral décor & event supervisor'];
const slots={morning:'सुबह 6 से शाम 6',evening:'शाम 6 से सुबह 6',full:'पूरा दिन',custom:'समय चुनें'};
const times={morning:'6 AM – 6 PM',evening:'6 PM – 6 AM',full:'6 AM – next day 6 AM'};
const choose=(pairs,selected)=>pairs.map(([value,label])=>'<option value="'+E(value)+'" '+(String(value)===String(selected)?'selected':'')+'>'+E(label)+'</option>').join('');
const select=(pairs,selected)=>choose(Object.entries(pairs),selected);
const line=(values)=>values.map(t=>'<div class="aq-line">'+E(t)+'</div>').join('');
export function buildCateringQuote(c,state,venue,extras=[],meals){
 const q=scheduledQuote(c,state,meals);
 const total=packageBreakdown(venue,'complete',state.n,extras,q.total);
 const food=meals&&state.mode!=='staff'?menuLines(c,meals):c.groups.flatMap((g,i)=>{const items=q.food.filter(x=>x.group===i).map(x=>x.name);return items.length?[g+' — '+items.join(', ')]:[]});
 const services=customerServices(q,state);
 return {q,total,food,services};
}
export function mountAgentCateringQuote(root,{catalogue,venues,getSlots,onBook,offsiteBooking=false}){
 let c=catalogue,availableVenues=venues,step=0,choices=[],result=null,scope='',extraContext='',selected=new Set(),onlyPicked=false;
 const $=id=>root.querySelector('#'+id),V=id=>$(id).value;
 root.innerHTML='<nav class="aq-steps" aria-label="Catering quote steps"><button type="button" data-step="0">1 आयोजन</button><button type="button" data-step="1">2 मेन्यू</button><button type="button" data-step="2">3 कोटेशन</button></nav>'+
 '<form class="panel aq-section" id="aqDetails"><h2>कार्यक्रम की जानकारी</h2><div class="grid"><label>ग्राहक का नाम (वैकल्पिक)<input id="aqName" maxlength="80" placeholder="पूरा नाम"></label><label>मोबाइल (वैकल्पिक)<input id="aqMobile" type="tel" inputmode="tel" pattern="[6-9][0-9]{9}" maxlength="10" placeholder="10 अंक"></label><label>मेहमान<input type="number" id="aqGuests" min="1" max="100000" step="1" value="100" required></label><label>कार्यक्रम<select id="aqEvent"></select></label><label>तारीख<input id="aqDate" type="date" min="'+today()+'" value="'+today()+'" required></label><label>भोजन<select id="aqMeal"><option>Dinner</option><option>Lunch</option><option>Breakfast</option><option>Evening Snacks</option><option>Other</option></select></label></div>'+
 '<label>कार्यक्रम की जगह<select id="aqVenue"></select></label><label id="aqAddressField">पूरा पता<input id="aqAddress" maxlength="350" placeholder="ग्राहक का पता"></label><label>कार्यक्रम का समय<select id="aqSlot">'+select(slots,'evening')+'</select></label><div id="aqCustomTime" class="grid" hidden><label>शुरू<input type="time" id="aqStart" value="11:00"></label><label>समाप्त<input type="time" id="aqEnd" value="17:00"></label></div><p class="sub" id="aqAvailability"></p>'+
 '<label>कैटरिंग सेवा<select id="aqMode">'+select(MODES,'full')+'</select></label></form>'+
 '<div id="aqBuilder" hidden><section class="panel" id="aqMenuPanel"><div class="section-head"><h2>मेन्यू चुनें</h2><span class="sub" id="aqItemCount"></span></div><div id="aqMealSchedule" class="meal-schedule"></div><div class="aq-tools"><input type="search" id="aqSearch" aria-label="Search Menu" placeholder="पनीर या paneer"><button type="button" class="secondary" id="aqPicked">Selected</button></div><div id="aqItems"></div><p class="sub" id="aqEmpty" hidden>कोई आइटम नहीं मिला।</p></section>'+
 '<section class="panel"><h2>सर्विस और स्टाफ</h2><label>प्लेट और क्रॉकरी<select id="aqPlates"></select></label><div id="aqServing"><label>वेटर<select id="aqTeam">'+select({normal:'Regular Waiters',lady:'Lady Waiters',mix:'Mixed Team',own:'Customer’s Own Staff'},'normal')+'</select></label><label class="aq-check"><input type="checkbox" id="aqBuffet" checked> Buffet Counter</label></div><label id="aqUpgradeField" hidden>Service Package<select id="aqUpgrade"></select></label><div class="aq-chips" id="aqCrew"></div></section>'+
 '<section class="panel" id="aqVenueServices" hidden><h2>शामिल सुविधाएँ</h2><div id="aqIncluded"></div></section></div>'+
 '<section class="panel" id="aqReview" hidden></section><details class="extras-disclosure aq-additional" id="aqAdditional" hidden><summary><span>अतिरिक्त सेवाएँ जोड़ें</span><small id="aqExtrasCount">Optional</small></summary><div class="extras-body"><div id="aqExtras"></div></div></details><div id="aqReviewActions" hidden><button type="button" class="secondary" id="aqCopy">कोटेशन कॉपी करें</button></div><p class="status" id="aqStatus" role="status"></p>'+
 '<div class="aq-save"><div><small id="aqTotalLabel">Package Estimate</small><strong id="aqTotal">—</strong></div><button type="button" id="aqBack" class="secondary" hidden>पीछे</button><button type="button" id="aqNext">मेन्यू चुनें</button></div>';
 const mealSchedule=mountMealSchedule($('aqMealSchedule'),{changed:switchMeal=>{selected=new Set(mealSchedule.ids);if(switchMeal){$('aqSearch').value='';onlyPicked=false;$('aqItems').replaceChildren()}menu();render()},added:()=>{$('aqSlot').value='full';refreshExtras()}});
 const mealRows=()=>mealSchedule.snapshot(Number(V('aqGuests')));
 const mealLabel=()=>mealSchedule.count>1?'Multi-Meal Catering':mealRows()[0].type;
 const venue=()=>availableVenues.find(v=>v.id===V('aqVenue'))||null;
 function eventOptions(chosen){const v=venue(),events=v?.events?.length?v.events:[...EVENTS,'Bhandara'];$('aqEvent').innerHTML=choose(events.map(x=>[x,x]),chosen);}
 function venueOptions(chosen){$('aqVenue').innerHTML=choose([['','ग्राहक की जगह'],...availableVenues.filter(v=>v.active&&v.ready).map(v=>[v.id,v.name])],chosen);eventOptions(V('aqEvent'))}
 function timing(){return V('aqSlot')==='custom'?customSlot(V('aqStart'),V('aqEnd')):{slot:V('aqSlot'),time:times[V('aqSlot')]}}
 function state(){return {n:Number(V('aqGuests')),ids:[...selected],mode:V('aqMode'),team:V('aqTeam'),plates:V('aqPlates'),buffet:$('aqBuffet').checked,level:Number(V('aqUpgrade'))||0}}
 function validGuests(){const v=venue(),n=Number(V('aqGuests'));return Number.isSafeInteger(n)&&n>=Math.max(c.minimum,v?.minGuests||1)&&n<=(v?.capacity||100000)}
 function validDate(){return /^\d{4}-\d{2}-\d{2}$/.test(V('aqDate'))&&V('aqDate')>=today()}
 function dateClosed(){return String(c.closedDates||'').split(',').map(x=>x.trim()).includes(V('aqDate'))}
 function isBooked(){const {slots:current}=getSlots();return !!(venue()&&validDate()&&booked(current,venue().id,V('aqDate'),'full'))}
 function availability(){
  const v=venue(),st=getSlots();
  $('aqAvailability').textContent=!v?'ग्राहक की जगह पर कैटरिंग।':isBooked()?'इस तारीख पर जगह बुक है।':st.ready?'तारीख खाली है · सेव करते समय फिर जाँच होगी।':'तारीख की जाँच हो रही है।';
  $('aqAvailability').classList.toggle('error',isBooked());
 }
 function refreshExtras(){
  const v=venue(),list=combinedExtraChoices(v,V('aqEvent'),c.masterServices),context=JSON.stringify([v?.id,V('aqEvent')]),key=JSON.stringify([context,list]);
  if(key!==scope){const old=context===extraContext?(readSelections($('aqExtras'),choices)||new Map()):new Map();choices=list;scope=key;extraContext=context;renderExtraChoices($('aqExtras'),choices,old)}
  $('aqVenueServices').hidden=!v;
  $('aqIncluded').innerHTML=line(includedItems(v,V('aqEvent')));
  $('aqAddressField').hidden=!!v;$('aqAddress').disabled=!!v;
  $('aqGuests').min=Math.max(c.minimum,v?.minGuests||1);$('aqGuests').max=v?.capacity||100000;
  $('aqCustomTime').hidden=V('aqSlot')!=='custom';for(const id of ['aqStart','aqEnd'])$(id).disabled=$('aqCustomTime').hidden;
  availability();
 }
 function syncMode(reset=false){
  const mode=V('aqMode'),serving=['full','staff'].includes(mode),old=reset?'':V('aqPlates');
  $('aqServing').hidden=!serving;$('aqMenuPanel').hidden=mode==='staff';
  $('aqPlates').innerHTML=select(serving?{china:'Crockery',paper:'Disposable Plates',own:'Customer’s Own Plates'}:{own:'Customer’s Own Plates',paper:'Disposable Plates'},old||(serving?'china':'own'));
  if(mode==='staff'){selected.clear();mealSchedule.clear()}
  if(reset){$('aqUpgrade').value='0';$('aqItems').replaceChildren()}
 }
 function menu(){
  const term=V('aqSearch').trim().toLowerCase(),query=term||onlyPicked;
  // Preserve open categories while searching or choosing menu items.
  const opened=new Set([...$('aqItems').querySelectorAll('details[open]')].map(d=>d.dataset.group));
  const groups=c.groups.map((g,i)=>{
   const items=c.items.flatMap((x,j)=>x.group===i&&x.enabled!==false&&(!onlyPicked||selected.has(j))&&menuMatches(x.name,term)?[{x,j}]:[]);
   if(!items.length)return '';
   const n=items.filter(({j})=>selected.has(j)).length;
   return '<details class="aq-category" data-group="'+i+'" '+(query||opened.has(String(i))||!$('aqItems').children.length&&i===0?'open':'')+'><summary>'+E(g)+' <span>'+(n?n+' चुने':items.length+' आइटम')+'</span></summary><div class="aq-menu-list">'+items.map(({x,j})=>'<label><input type="checkbox" data-item="'+j+'" '+(selected.has(j)?'checked':'')+'>'+E(x.name)+'</label>').join('')+'</div></details>';
  }).join('');
  $('aqItems').innerHTML=groups;$('aqEmpty').hidden=!!groups;$('aqItemCount').textContent=selected.size+' चुने';$('aqPicked').textContent=onlyPicked?'सभी':'चुने ('+selected.size+')';
 }
 function calculate(){
  const s=state(),v=venue(),selectedExtras=readSelections($('aqExtras'),choices);
  if(!validGuests()||!selectedExtras||v&&!rateReady(v,'complete'))return null;
  const meals=mealRows();if(s.mode!=='staff'&&meals.some(m=>!Number.isSafeInteger(m.n)||m.n<1||m.n>s.n))return null;
  const extras=selectedServices(choices,selectedExtras),built=buildCateringQuote(c,s,v,extras,meals);
  return {...built,extras,venue:v,state:s,meals};
 }
 function canQuote(r){return !!(r&&((r.state.mode==='staff'&&r.q.lines.length>=2)||(r.state.mode!=='staff'&&r.q.food.length&&validMeals(r.meals,r.state.n,r.state.mode)&&r.food.join('\n').length<=6800)))}
 function quoteText(r){
  return ['MIRZAPUR CATERING & EVENTS • Estimated Quote',V('aqEvent')+' · '+V('aqDate')+' · '+timing().time,mealLabel()+' · '+r.state.n+' guests',r.venue?.name||V('aqAddress')||'Customer Location',MODES[r.state.mode],...(V('aqName').trim()?['Customer: '+V('aqName').trim()]:[]),...(r.food.length?['','Selected Menu',...r.food]:[]),'','Included Services',...r.services,...(r.venue?['','Venue Facilities',...includedItems(r.venue,V('aqEvent'))]:[]),...(r.extras.length?['','Selected Extra Services',...r.extras.map(x=>x.name)]:[]),'','Service Package: '+PACKAGES[r.q.level],'Total Package Estimate: '+money(r.total.total),GENERATOR_NOTICE+' · '+GENERATOR_USAGE,'Final booking subject to confirmation.'].join('\n');
 }
 function status(text,bad=false){$('aqStatus').textContent=text;$('aqStatus').classList.toggle('error',bad);
  if(bad)$('aqStatus').scrollIntoView({block:'center'});
 }
 var syncMonth;function render(){(syncMonth??=venueMonth($('aqDate'),()=>({venue:venue(),...getSlots(),closed:String(c.closedDates||'').split(',').map(x=>x.trim())})))();
  mealSchedule.sync(Number(V('aqGuests'))||c.minimum,V('aqMeal'));selected=new Set(mealSchedule.ids);result=calculate();
  if(result){
   const level=result.q.level;
   $('aqUpgradeField').hidden=!result.q.eligible;
   $('aqUpgrade').innerHTML=choose(UPGRADES.flatMap((x,i)=>i===0||i===1&&c.premium||i===2&&c.royal?[[String(i),x]]:[]),String(level));
   $('aqCrew').innerHTML=result.services.map(s=>'<span>'+E(s)+'</span>').join('');
  }else{$('aqUpgradeField').hidden=true;$('aqCrew').replaceChildren()}
  $('aqTotal').textContent=step>0&&canQuote(result)?money(result.total.total):'—';
  $('aqTotalLabel').textContent=step===0?'कैटरिंग कोटेशन':step===1?'अभी तक':'कुल अनुमान';
  $('aqDetails').hidden=step!==0;$('aqBuilder').hidden=step!==1;$('aqReview').hidden=step!==2;$('aqAdditional').hidden=step!==2||!choices.length;$('aqReviewActions').hidden=step!==2||!canQuote(result);
  if(step!==2||!choices.length)$('aqAdditional').open=false;
  const extraCount=$('aqExtras').querySelectorAll('[data-extra-key]:checked').length;
  $('aqExtrasCount').textContent=readSelections($('aqExtras'),choices)===null?'Check quantity':extraCount?extraCount+' selected':'Optional';
  $('aqBack').hidden=step===0;
  $('aqNext').textContent=step===0?'मेन्यू चुनें':step===1?'कोटेशन देखें':'बुकिंग में भरें';
  $('aqNext').disabled=step===2&&(!canQuote(result)||!c.open||dateClosed()||isBooked()||(!venue()&&!offsiteBooking));
  root.querySelectorAll('[data-step]').forEach(b=>{b.classList.toggle('active',+b.dataset.step===step);b.setAttribute('aria-current',+b.dataset.step===step?'step':'false')});
  if(step===2&&!canQuote(result))$('aqReview').innerHTML='<h2>Catering Quote</h2><p class="status error">Check extra service quantities and menu selection.</p>';
  if(step===2&&canQuote(result)){
   const r=result,canBook=!!venue()||offsiteBooking;
   $('aqReview').innerHTML='<h2>Catering Quote</h2><p class="sub">'+E([V('aqEvent'),V('aqDate'),mealLabel(),r.state.n+' guests',r.venue?.name||V('aqAddress')||'Customer Location'].join(' · '))+'</p>'+
    (r.food.length?'<h3>Selected Menu</h3>'+line(r.food):'')+'<h3>Included Services</h3>'+line(r.services)+
    (r.venue?'<h3>शामिल सुविधाएँ</h3>'+line(includedItems(r.venue,V('aqEvent'))):'')+(r.extras.length?'<h3>Extra Services</h3>'+line(r.extras.map(x=>x.name)):'')+
    '<p class="sub">'+E('Service Package: '+PACKAGES[r.q.level])+'</p><div class="sum"><span>Total Package Estimate</span><strong>'+E(money(r.total.total))+'</strong></div>'+generatorNoteHTML()+
    (!canBook?'<p class="sub">Customer Location: quote can be copied; venue booking records require a configured venue.</p>':'')+(!c.open||dateClosed()?'<p class="status error">Catering is unavailable on this date.</p>':isBooked()?'<p class="status error">Venue is already booked on this date.</p>':'');
  }
 }
 function validateEvent(){
  const v=venue();
  try{timing()}catch(e){status(e.message,true);return false}
  if(mealSchedule.count>1&&V('aqMode')!=='staff'&&V('aqSlot')!=='full'){status('एक से ज़्यादा समय के खाने के लिए पूरा दिन चुनें।',true);return false}
  if(!validGuests()){status('मेहमान '+Math.max(c.minimum,v?.minGuests||1)+' से '+(v?.capacity||100000)+' के बीच भरें।',true);return false}
  if(!validDate()||!$('aqDetails').checkValidity()){status('मेहमानों की संख्या, तारीख और ग्राहक की जानकारी जाँचें।',true);return false}
  if(v&&!rateReady(v,'complete')){status('Venue catering charge is not configured.',true);return false}
  return true;
 }
 function go(next){
  status('');
  if(next>0&&!validateEvent()){step=0;render();return}
  if(next===2&&V('aqMode')!=='staff'&&!mealsFit(V('aqSlot'),mealRows(),V('aqStart'),V('aqEnd'))){
   step=1;render();status('खाने का समय कार्यक्रम के बाहर है। खाने का समय बदलें या पीछे जाकर कार्यक्रम का समय ठीक करें।',true);return
  }
  if(next===2&&readSelections($('aqExtras'),choices)!==null&&!canQuote(calculate())){step=1;render();status('हर बार के खाने का समय, मेहमान और कम से कम एक आइटम चुनें।',true);return}
  step=next;if(step===1)menu();render();root.scrollIntoView({block:'start'});
 }
 $('aqVenue').onchange=()=>{eventOptions(V('aqEvent'));refreshExtras();render()};
 $('aqEvent').onchange=()=>{refreshExtras();render()};
 $('aqSlot').onchange=()=>{refreshExtras();render()};
 $('aqDetails').oninput=e=>{if(['aqVenue','aqEvent','aqSlot','aqMode'].includes(e.target.id))return;refreshExtras();render()};
 $('aqDetails').onsubmit=e=>{e.preventDefault();go(1)};
 $('aqMode').onchange=()=>{syncMode(true);menu();render()};
 $('aqSearch').oninput=menu;
 $('aqPicked').onclick=()=>{onlyPicked=!onlyPicked;$('aqSearch').value='';menu()};
 $('aqItems').onchange=e=>{if(!e.target.hasAttribute('data-item'))return;const i=Number(e.target.dataset.item);e.target.checked?selected.add(i):selected.delete(i);mealSchedule.ids=[...selected];menu();render()};
 for(const id of ['aqPlates','aqTeam','aqBuffet','aqUpgrade'])$(id).onchange=()=>{if(id!=='aqUpgrade')$('aqUpgrade').value='0';render()};
 $('aqExtras').onchange=e=>{if(e.target.hasAttribute('data-extra-key')){updateExtraInput($('aqExtras'),e.target);render()}};$('aqExtras').oninput=e=>{if(e.target.hasAttribute('data-extra-qty'))render()};
 $('aqCopy').onclick=async()=>{const r=calculate();if(!canQuote(r))return;const text=quoteText(r);try{await navigator.clipboard.writeText(text);status('कोटेशन कॉपी हो गया।')}catch{$('aqStatus').textContent=text}};
 $('aqBack').onclick=()=>go(step-1);
 $('aqNext').onclick=()=>{
  if(step<2){go(step+1);return}
  status('');
  if(!validateEvent()||!canQuote(result)||!c.open||dateClosed()||isBooked()||(!venue()&&!offsiteBooking))return status('Booking confirmation unavailable for this quote.',true);
  const r=calculate(),v=r.venue,t=timing();
  if(!v&&!V('aqAddress').trim()){step=0;render();status('बुकिंग के लिए ग्राहक का पूरा पता भरें।',true);$('aqAddress').focus();return}
  onBook({venueId:v?.id||'',venueName:v?.name||'Customer Location',name:V('aqName').trim(),mobile:V('aqMobile'),address:V('aqAddress').trim(),event:V('aqEvent'),date:V('aqDate'),meal:r.state.mode==='staff'?'Staff & Equipment':mealSchedule.count>1?mealLabel():mealHeading(r.meals[0]),timing:t,preferredSlot:V('aqSlot'),start:V('aqStart'),end:V('aqEnd'),guests:r.state.n,mode:MODES[r.state.mode],level:PACKAGES[r.q.level],menu:r.state.mode==='staff'?[]:mealSchedule.count>1?r.food:r.q.food.map(x=>x.name),facilities:[...includedItems(v,V('aqEvent')),...r.services],services:r.extras,catering:r.q.total,total:r.total.total});
 };
 root.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>go(Number(b.dataset.step)));
 venueOptions('');syncMode(true);refreshExtras();menu();render();
 return {refresh(){availability();render()},update(next,nextVenues){
  mealSchedule.remap(c,next);c=next;availableVenues=nextVenues;selected=new Set(mealSchedule.ids);venueOptions(V('aqVenue'));refreshExtras();menu();render();
 }};
}

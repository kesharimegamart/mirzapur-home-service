import {normal,balance,total,selectRows,displayDate,receiptText,sameBill,collectible} from './team-desk.mjs?v=1';
import {startWork,officeExpense} from './party-work21.mjs?v=51finish';
import {startDutyVoice} from './duty-voice30.mjs?v=30';
let endWork=null,dutyVoice30=null;
import {serviceDays,datesOf,spanTime,rangeLabel,splitMenus,joinMenus} from './event-days.mjs?v=1';
import {GENERATOR_RATE} from './generator-policy.mjs?v=1';
import{BRAND,VENUES,EVENTS,SLOTS,OFFSITE_ID,OFFSITE_VENUE,isOffsite,money,today,escape as E,lines,totalFor,packageBreakdown,serviceEvents,serviceApplies,slotKeys,booked,validateBooking,agreement,wa,safeMedia,BOOKING_TERMS,bookingTerms,paymentDueDate,readFacility,facilityText,unnamedFacility,facilityDraft,generatorText,readGenerator,customSlot,readCustomTime,displayBookingTime,KITCHEN_UTENSILS,readUtensil,utensilText,bookingMessage,EXPENSE_CATEGORIES,expenseReport,expenseTotals,expenseUpdate,paymentEntry,reservedSlot,smsMessage}from './events-model.mjs?v=21credit';
import{SERVICE_PRESETS,SERVICE_UNITS,serviceDefinition,unitOf,includedItems,bookingServiceChoices,renderExtraChoices,updateExtraInput,readSelections,selectedServices}from './venue-packages.mjs?v=3-generator';
import{initializeApp,deleteApp}from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import{enableAppCheck}from './app-check.js';
import{mountEventNavigation}from './event-navigation.mjs?v=45desk';


import{db,auth}from './event-login-session.mjs?v=1';
import{phoneEmail,loginIdentity,loginRole}from './event-login.mjs?v=1';
// Old agent bookmarks use the same login and role routing.
if(new URLSearchParams(location.search).has('mode')){const url=new URL(location.href);url.searchParams.delete('mode');history.replaceState(null,'',url)}
import{signInWithEmailAndPassword,signOut,getAuth,setPersistence,inMemoryPersistence,createUserWithEmailAndPassword,deleteUser,EmailAuthProvider,reauthenticateWithCredential,updatePassword}from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import*as f from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
const $=id=>document.getElementById(id),V=id=>$(id).value,N=id=>Number(V(id)),set=(id,x)=>$(id).value=x??'';
let venues=VENUES,rows=[],slots={},user,settings,venueId='',media=[],editId='',activeAgreement=null,originalStatus='';
const pages=['home','booking','calendar','venues','records','quote','extras','catering','team','settings'];
const staffPages=['home','booking','quote','calendar','records'];
let mobileNav,agentQuote=null,masterEditor=null;
let owner=false,teamRole=null,teamRows=[],activeTeamId='',teamSaving=false,unsubSlots=null,unsubTeam=null,epoch=0,dataReady=false,slotsReady=false,menuPending=null,menuLoadedAt=0,loadingCore=false,loginFailure="";
const isStaffBooking=b=>['manager','staff'].includes(b?.createdByRole);
function staffProjection(b){const {cost,history,original,...projection}=b;return projection}
function creator(b){return b?.createdByUid?{createdByUid:b.createdByUid,createdByName:b.createdByName,createdByRole:b.createdByRole}:{}}
function staffNewCreator(){return {createdByUid:user.uid,createdByName:teamRole.name,createdByRole:teamRole.role}}
function newCreator(){return owner?{createdByUid:user.uid,createdByName:'Owner Admin',createdByRole:'owner'}:staffNewCreator()}
function allowedPage(p){return owner?pages.includes(p):staffPages.includes(p)}
// Keep unfinished work only in the current signed-in page. Never persist customer data here.
let draftOpen=false;
function noteDraft(active){
 draftOpen=active;
 $('startLabel').textContent=active?(editId?'बदलाव जारी रखें':'बुकिंग जारी रखें'):'नई बुकिंग';
 $('bookingTitle').textContent=(editId?'बुकिंग बदलें':'नई बुकिंग')+(active?' · सेव बाकी है':'');
}
function replaceDraft(){
 return !saving&&(!draftOpen||confirm('अभी भरी जानकारी सेव नहीं हुई है। इसे हटाकर आगे बढ़ें?'));
}
for(const type of ['input','change'])$('bookingForm').addEventListener(type,()=>{if(!draftOpen)noteDraft(true)});
$('bookingForm').addEventListener('click',e=>{
 if(!draftOpen&&e.target.closest('#repeat45,#bAddFacility,#bAddUtensil,#calculateMenuQuote'))noteDraft(true);
});
function navigate(p){
 if(dataReady&&p==='booking'&&currentPage!=='booking'&&!draftOpen&&!saving)reset();
 page(p);
}
function showDesk(view){
 $('home').dataset.desk=view;
 for(const button of $('deskViews').children)button.setAttribute('aria-pressed',button.dataset.desk===view);
}
$('deskViews').onclick=e=>{
 const button=e.target.closest('button[data-desk]');
 if(button)showDesk(button.dataset.desk);
};
function openDeskSection(dest){
 const mobile=$('deskViews').offsetHeight>0;
 showDesk(dest==='walletHome'?'cash':'work');
 (mobile?$('deskViews'):$(dest)).scrollIntoView({block:mobile?'start':'center',behavior:'instant'});
}
const bookLinks=[...$('bookJumps').children];
function bookPosition(){
 if(currentPage!=='booking'||!$('bookJumps').offsetHeight)return;
 const top=$('bookJumps').getBoundingClientRect().bottom+18;
 const atEnd=Math.ceil(scrollY+innerHeight)>=document.documentElement.scrollHeight-2;
 const active=atEnd?bookLinks.at(-1):bookLinks.filter(link=>$(link.dataset.jump).getBoundingClientRect().top<=top).at(-1)||bookLinks[0];
 for(const link of bookLinks){
  const state=String(active===link);
  if(link.getAttribute('aria-pressed')!==state)link.setAttribute('aria-pressed',state);
 }
}
for(const link of bookLinks)link.onclick=()=>{
 const target=$(link.dataset.jump);
 target.scrollIntoView({block:'start',behavior:'instant'});
 bookPosition();
};
window.addEventListener('scroll',bookPosition,{passive:true});
window.addEventListener('resize',bookPosition);
function configureRole(){
 document.querySelectorAll('[data-owner]').forEach(x=>x.hidden=!owner);
 document.body.dataset.role=owner?'owner':'agent';
 $('roleIdentity').textContent=owner?'एडमिन · ऑफिस':teamRole.name+' · एजेंट';
 mobileNav=mountEventNavigation($('mobileNavigation'),{owner,quotes:true,current:currentPage,onNavigate:navigate});
 for(const option of $('bStatus').options){const allowed=owner||option.value==='pending'||(option.value==='confirmed'&&teamRole.canConfirm);option.disabled=!allowed;option.hidden=!allowed}
 $('zeroAdvanceHint').hidden=!owner;
 if(!dataReady){
  showDesk(owner?'schedule':'work');
  $('workTab').textContent=owner?'टीम के काम':'मेरे काम';
  $('deskViews').prepend($('deskViews').querySelector('[aria-pressed=true]'));
 }
 $('home').querySelector('h1').textContent=owner?'आज का काम':'नमस्ते, '+teamRole.name; $('profileName29').textContent=$('roleIdentity').textContent; $('dashDate').textContent=new Date().toLocaleDateString('hi-IN',{timeZone:'Asia/Kolkata',weekday:'short',day:'numeric',month:'short'});
}

const opts=(xs,chosen)=>xs.map(([v,n])=>'<option value="'+E(v)+'" '+(v===chosen?'selected':'')+'>'+E(n)+'</option>').join('');
let statusTimer;
const status=(t,bad=false)=>{
 clearTimeout(statusTimer);$('status').textContent=t;$('status').classList.toggle('error',bad);
 if(!bad&&t)statusTimer=setTimeout(()=>{$('status').textContent=''},5200);
};
const venue=()=>V('bVenue')===OFFSITE_ID?{...OFFSITE_VENUE,events:[...EVENTS,'Bhandara']}:venues.find(v=>v.id===V('bVenue'));
let currentPage='home',catalogue=null,facilityRows=[],bookingChoices=[],priorIncluded=[],utensilRows=[],amountManual=false,originalManual=false,dueManual=false,saving=false;
async function loadMenu(){
 if(catalogue&&Date.now()-menuLoadedAt<60000)return;
 if(menuPending)return menuPending;
 const session=epoch;
 menuPending=(async()=>{try{const [s,{mountMenuPicker}]=await Promise.all([f.getDocFromServer(f.doc(db,'cateringConfig','public')),import('./events-menu.mjs?v=45desk')]);if(session!==epoch)return;if(s.data()?.config?.json){catalogue=JSON.parse(s.data().config.json);mountMenuPicker($('bMenuPicker'),$('bMenu'),catalogue);menuLoadedAt=Date.now()}}catch{}finally{if(session===epoch)menuPending=null}})();
 return menuPending;
}
async function openCateringQuote(){
 const session=epoch;startSlots();
 const [module]=await Promise.all([import('./agent-catering-quote.mjs?v=45desk').catch(()=>null),loadMenu()]);
 if(session!==epoch||currentPage!=='quote')return;
 const mountAgentCateringQuote=module?.mountAgentCateringQuote;
 if(!mountAgentCateringQuote||!catalogue||Date.now()-menuLoadedAt>=60000){agentQuote=null;$('agentQuoteRoot').innerHTML='<div class="panel"><p>मेन्यू नहीं मिला। इंटरनेट जाँचकर फिर कोशिश करें।</p><button type="button" id="retryAgentQuote">फिर कोशिश करें</button></div>';$('retryAgentQuote').onclick=openCateringQuote;return}
 if(agentQuote){agentQuote.update(catalogue,venues);return}
 agentQuote=mountAgentCateringQuote($('agentQuoteRoot'),{catalogue,venues,getSlots:()=>({slots,ready:slotsReady}),onBook:importCateringQuote,offsiteBooking:true});
}
function importCateringQuote(d){
 if(!user||!dataReady)return;
 const v=d.venueId?venues.find(x=>x.id===d.venueId&&x.active&&x.ready):OFFSITE_VENUE;if(!v){status('Venue unavailable.',true);return}
 if(!replaceDraft())return;
 reset();set('bVenue',v.id);applyVenue();set('bEvent',d.event);set('bType','complete');set('bGuests',d.guests);set('bDate',d.date);set('bDue',paymentDueDate(d.date));
 set('bSlot',d.preferredSlot);set('bStartTime',d.start);set('bEndTime',d.end);set('bTime',d.timing.time);updateCustomTime();
 set('bName',d.name);set('bMobile',d.mobile);set('bAddress',d.venueId?'':d.address);set('bMenu',d.menu.join('\n'));set('bNotes','Meal: '+d.meal+' | Catering: '+d.mode+' | Service Package: '+d.level);
 priorIncluded=includedItems(v,d.event);facilityChoices(d.facilities,false);serviceChoices(d.services);set('bCatering',d.catering);quote();availability();noteDraft(true);page('booking');bookingFeedback('कोटेशन आ गया है। ग्राहक का नाम, तय रकम और जमा जाँच लें।');
}
let loggingOut=false;
function rememberTeam(active){try{if(active)localStorage.setItem('mhsTeamActive','1');else localStorage.removeItem('mhsTeamActive')}catch{}}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
window.addEventListener('popstate',e=>{if(user&&dataReady)page(allowedPage(e.state?.teamPage)?e.state.teamPage:'home',true)});
function page(p,back=false){
 if(!user||!allowedPage(p))return;
 if(p==='catering'&&!replaceDraft())return;
 if(p!==currentPage&&!$('status').classList.contains('error'))status('');
 if(!back&&dataReady&&p!==currentPage&&p!=='catering')history.pushState({teamPage:p},'',location.href);
 currentPage=p;if(p==='catering'){location.assign('catering-admin.html?panel=1');return}
 mobileNav?.setCurrent(p);
 for(const k of pages)$(k).hidden=!dataReady||k!==p;
 for(const b of $('nav').querySelectorAll('button'))b.classList.toggle('active',b.dataset.page===p);
 $('loadingData').hidden=dataReady;
 if(!dataReady)return;
 if(p==='booking'){requestAnimationFrame(bookPosition);startSlots();availability();const previous=catalogue;loadMenu().then(()=>{if(currentPage==='booking'&&dataReady&&catalogue&&catalogue!==previous&&!editId){const selection=readSelections($('bServices'),bookingChoices);if(selection){const saved=selectedServices(bookingChoices,selection);serviceChoices(saved);quote()}}})}
 if(p==='quote'){if(!agentQuote)$('agentQuoteRoot').textContent='मेन्यू आ रहा है…';openCateringQuote()}
 if(p==='extras'&&owner&&!masterEditor){
  const session=epoch;
  $('masterServicesRoot').textContent='रेट लोड हो रहे हैं…';
  import('./master-services-admin.mjs?v=2-generator').then(({mountMasterServices})=>{
   if(session!==epoch||!owner||currentPage!=='extras'||masterEditor)return;
   masterEditor=mountMasterServices($('masterServicesRoot'),{fs:f,db,authorized:()=>session===epoch&&owner,onSaved:()=>{menuLoadedAt=0;agentQuote=null;catalogue=null}})
  }).catch(()=>{if(session===epoch&&owner)$('masterServicesRoot').innerHTML='<button data-page="extras">दोबारा कोशिश करें</button>'})
 }
 if(p==='records')renderRecords();
 if(p==='calendar'){startSlots();renderCalendar()}
 if(p==='venues')renderVenues();
 if(p==='home')renderHome();
 if(p==='team'){set('teamSearch45','');loadTeam()}
 window.scrollTo({top:0,behavior:'smooth'})
}
document.addEventListener('click',e=>{const closer=e.target.closest('[data-close29]');if(closer)$(closer.dataset.close29).close();if(e.target.closest('#booking29 [data-work]'))$('booking29').close();const p=e.target.closest('[data-page]');if(p)navigate(p.dataset.page);const b=e.target.closest('[data-booking]');if(b){const r=rows.find(x=>x.id===b.dataset.booking);if(r){if(b.dataset.action==='details'){ $('booking29').dataset.id=r.id;$('bookingDetail29').innerHTML=rec(r);if(!$('booking29').open)$('booking29').showModal();$('booking29').scrollTop=0;return} if(owner&&['edit','expenses'].includes(b.dataset.action)&&endWork?.costs?.(r.id)?.closed){alert('पहले हिसाब Unlock करें। इसके लिए Final हिसाब या तैयारी खोलें।');return}if($('booking29').open)$('booking29').close();if(b.dataset.action==='edit'&&owner){if(!replaceDraft())return;reset();fillBooking(r);page('booking')}else if(b.dataset.action==='expenses'&&owner)openExpenses(r);else if(b.dataset.action==='payment')openPayment(r);else if(!b.dataset.action)showAgreement(r)}}const v=e.target.closest('[data-venue]');if(v&&owner)openVenue(venues.find(x=>x.id===v.dataset.venue))});
function setSelectors(){const list=[...venues.map(v=>[v.id,v.name]),[OFFSITE_ID,'ग्राहक की जगह / कैटरिंग']];for(const id of ['bVenue','cVenue']){let old=V(id);$(id).innerHTML=opts(list,old)}}
const presets=['AC Guest Rooms','AC Hall','Chairs','Tables','VIP Chairs','Helpers','Waiters','Lady Waiters','Halwai','Dinner Plates','Quarter Plates','Bowls','Water Glasses','Spoons','Serving Bowls','Buffet Counters','Stage','Lighting','Crockery'];
$('bPresetFacility').innerHTML='<option value="">Select facility</option>'+presets.map(x=>'<option>'+E(x)+'</option>').join('');
function bookingFeedback(t='',bad=false){$('bookingFeedback').textContent=t;$('bookingFeedback').classList.toggle('error',bad)}
function reset(){$('repeat45').hidden=true;editId='';originalStatus='';amountManual=false;originalManual=false;dueManual=false;$('bookingForm').reset();set('bCost',0);set('bExtras',0);set('bExtraReason','');noteDraft(false);
 bookingFeedback();setSelectors();set('bDate',today());$('dailyMenus').replaceChildren();set('bDays','1');spanUI();set('bSlot','evening');set('bTime','6 PM – 6 AM');set('bStartTime','11:00');set('bEndTime','17:00');updateCustomTime();set('bGuests',100);set('bCatering','');set('bDue',paymentDueDate(V('bDate')));$('bCatering').readOnly=false;for(const d of $('bookingForm').querySelectorAll('details'))d.open=false;applyVenue();calc()}
function applyVenue(){const v=venue();if(!v)return;const offsite=v.id===OFFSITE_ID;for(const o of $('bType').options)o.disabled=offsite&&o.value!=='complete';if(offsite)set('bType','complete');$('bAddress').required=offsite;$('addressTitle45').textContent=offsite?'पूरा पता (ज़रूरी)':'पता (वैकल्पिक)';if(offsite)$('bAddress').closest('details').open=true;$('bEvent').innerHTML=opts((v.events?.length?v.events:EVENTS).map(x=>[x,x]),V('bEvent'));priorIncluded=includedItems(v,V('bEvent'));facilityChoices(priorIncluded,false);set('bTerms',bookingTerms(v.terms||[]).join('\n'));serviceChoices();quote();availability()}
function facilityChoices(selected=[],historic=true){
 const generated=selected.find(x=>readGenerator(x)),g=generated?readGenerator(generated):null;
 const chosen=selected.filter(x=>!readGenerator(x)&&!readUtensil(x)),defaults=includedItems(venue(),V('bEvent')).filter(x=>!readGenerator(x)&&!readUtensil(x));
 loadUtensils(selected);
 facilityRows=chosen.map(x=>facilityDraft(x,historic));
 if(historic)for(const x of defaults){const f=facilityDraft(x,false);if(!facilityRows.some(r=>f.needsName?r.original===f.original:r.name===f.name))facilityRows.push({...f,checked:false})}
 set('bGenerator',g?.mode||(!historic&&!editId?'excluded':''));set('bGeneratorHours',g?.hours||'');set('bGeneratorRate',g?g.rate:!historic&&!editId?GENERATOR_RATE:'');updateGenerator();renderFacilities()
}
function loadUtensils(selected=[]){
 const saved=selected.map(readUtensil).filter(Boolean).map(x=>({...x,checked:true}));
 const normal=x=>x.toLocaleLowerCase().trim();
 utensilRows=KITCHEN_UTENSILS.map(name=>saved.find(row=>normal(row.name)===normal(name))||{name,qty:'',checked:false});
 for(const item of saved)if(!utensilRows.some(x=>normal(x.name)===normal(item.name)))utensilRows.push(item);
 set('bCustomUtensil','');renderUtensils()
}
function countUtensils(){$('utensilCount').textContent=utensilRows.filter(x=>x.checked).length+' चुने'}
function renderUtensils(){
 $('bUtensilChoices').innerHTML=utensilRows.map((x,i)=>'<div class="facility-row"><label class="facility-name"><input type="checkbox" data-utensil-check="'+i+'" '+(x.checked?'checked':'')+'><span>'+E(x.name)+'</span></label><input class="facility-qty" type="number" data-utensil-qty="'+i+'" aria-label="'+E(x.name)+' quantity" inputmode="numeric" min="1" max="100000" step="1" placeholder="Qty" value="'+E(x.qty)+'" '+(x.checked?'required':'disabled')+'></div>').join('');
 countUtensils()
}
$('bUtensilChoices').oninput=e=>{const t=e.target;if(t.dataset.utensilQty!==undefined)utensilRows[+t.dataset.utensilQty].qty=t.value};
$('bUtensilChoices').onchange=e=>{const t=e.target;if(t.dataset.utensilCheck!==undefined){const i=+t.dataset.utensilCheck;utensilRows[i].checked=t.checked;const qty=$('bUtensilChoices').querySelector('[data-utensil-qty="'+i+'"]');qty.disabled=!t.checked;qty.required=t.checked;countUtensils();if(t.checked)qty.focus()}else if(t.dataset.utensilQty!==undefined)utensilRows[+t.dataset.utensilQty].qty=t.value};
$('bAddUtensil').onclick=()=>{const name=V('bCustomUtensil').trim();if(!name)return;const normalized=name.toLocaleLowerCase();let i=utensilRows.findIndex(x=>x.name.toLocaleLowerCase()===normalized);if(i<0){i=utensilRows.length;utensilRows.push({name,qty:'',checked:true})}else utensilRows[i].checked=true;set('bCustomUtensil','');renderUtensils();$('bUtensilChoices').querySelector('[data-utensil-qty="'+i+'"]')?.focus()};
function countFacilities(){$('facilityCount').textContent=facilityRows.filter(x=>x.checked).length+' चुने'}
function renderFacilities(){
 const unresolved=facilityRows.filter(x=>x.needsName&&!x.name.trim()).length;
 const note=unresolved?'<p class="facility-note" role="status">कुछ सुविधाओं की केवल संख्या मिली है। नाम भरकर टिक करें, या बिना चुने आगे बढ़ें।</p>':'';
 $('bFacilityChoices').innerHTML=note+(facilityRows.map((x,i)=>{
  const label=x.needsName?'<input type="text" data-facility-name="'+i+'" class="facility-name-input" maxlength="150" aria-label="सुविधा का नाम" placeholder="सुविधा का नाम" value="'+E(x.name)+'">':'<span>'+E(x.name)+'</span>';
  return '<div class="facility-row'+(x.needsName?' facility-needs-name':'')+'"><div class="facility-name"><input type="checkbox" aria-label="'+E(x.name||'सुविधा शामिल करें')+'" data-facility-check="'+i+'" '+(x.checked?'checked':'')+'>'+label+'</div><input class="facility-qty" type="number" data-facility-qty="'+i+'" aria-label="'+E(x.name||'सुविधा')+' संख्या" inputmode="numeric" min="1" max="100000" step="1" placeholder="—" value="'+E(x.qty)+'" '+((x.checked||x.needsName)?'':'disabled')+'></div>';
 }).join('')||'<p class="sub">Add included facilities below.</p>');
 countFacilities();
}
$('bFacilityChoices').oninput=e=>{const t=e.target;if(t.dataset.facilityQty!==undefined)facilityRows[+t.dataset.facilityQty].qty=t.value;if(t.dataset.facilityName!==undefined){const i=+t.dataset.facilityName,row=facilityRows[i];row.name=t.value;const checked=!!row.name.trim()&&!unnamedFacility(row.name);row.checked=checked;$('bFacilityChoices').querySelector('[data-facility-check="'+i+'"]').checked=checked;countFacilities();}};
$('bFacilityChoices').onchange=e=>{const t=e.target;if(t.dataset.facilityCheck!==undefined){const i=+t.dataset.facilityCheck,row=facilityRows[i];row.checked=t.checked;$('bFacilityChoices').querySelector('[data-facility-qty="'+i+'"]').disabled=!t.checked&&!row.needsName;countFacilities()}else if(t.dataset.facilityQty!==undefined)facilityRows[+t.dataset.facilityQty].qty=t.value;};
$('bAddFacility').onclick=()=>{const name=V('bCustomFacility').trim()||V('bPresetFacility');if(!name)return;if(unnamedFacility(name)){bookingFeedback('सिर्फ संख्या नहीं, सुविधा का नाम लिखें।',true);$('bCustomFacility').focus();return;}const normal=x=>x.toLocaleLowerCase().trim();const existing=facilityRows.find(x=>normal(x.name)===normal(name));if(existing)existing.checked=true;else facilityRows.push({name,qty:'',checked:true});set('bCustomFacility','');set('bPresetFacility','');renderFacilities();const i=facilityRows.findIndex(x=>normal(x.name)===normal(name));$('bFacilityChoices').querySelector('[data-facility-qty="'+i+'"]')?.focus()};
function updateGenerator(){const mode=V('bGenerator'),included=mode==='included';$('generatorFields').hidden=!mode;$('generatorHoursField').hidden=!included;$('bGeneratorHours').disabled=!included;$('bGeneratorHours').required=included;$('bGeneratorRate').disabled=!mode;$('generatorSummary').textContent=included?(V('bGeneratorHours')?V('bGeneratorHours')+' घंटे शामिल':'शामिल'):mode==='excluded'?(V('bGeneratorRate')!==''?money(N('bGeneratorRate'))+' प्रति घंटा':'अलग से शुल्क'):''}
for(const id of ['bGenerator','bGeneratorHours','bGeneratorRate'])$(id).addEventListener('input',updateGenerator);
function facilitySnapshot(){const bad=facilityRows.find(x=>x.checked&&(!x.name.trim()||unnamedFacility(x.name)));if(bad){$('bFacilityChoices').closest('details').open=true;throw Error('चुनी हुई सुविधा की संख्या '+bad.qty+' है। उसका नाम भरें या टिक हटाएँ।')}const result=[...facilityRows.filter(x=>x.checked).map(facilityText),...utensilRows.filter(x=>x.checked).map(utensilText)];const g=generatorText(V('bGenerator'),V('bGeneratorHours'),V('bGeneratorRate'));if(g)result.push(g);if(result.length>100)throw Error('अधिकतम 100 सुविधाएँ रखें।');return result}
function syncEventFacilities(){
 const next=includedItems(venue(),V('bEvent')),old=priorIncluded;
 // Only replace auto-included event items. Manual utensils, generator and other
 // facilities are retained while changing an event.
 facilityRows=facilityRows.filter(row=>!old.includes(row.original)||next.includes(row.original)||row.name!==row.originalName||String(row.qty)!==row.originalQty);
 for(const text of next){const f=facilityDraft(text,false);if(!facilityRows.some(r=>f.needsName?r.original===f.original:r.name.toLowerCase()===f.name.toLowerCase()))facilityRows.push(f)}
 priorIncluded=next;renderFacilities();
}
function serviceChoices(selected=[]){
 const built=bookingServiceChoices(venue(),V('bEvent'),selected,catalogue?.masterServices);bookingChoices=built.choices;
 renderExtraChoices($('bServices'),bookingChoices,built.selected,{admin:true});
 if(!bookingChoices.length)$('bServices').innerHTML='<p class="sub">अभी कोई अतिरिक्त सेवा तय नहीं है।</p>';
 $('serviceCount').textContent=built.selected.size+' चुने'
}
function services(){return selectedServices(bookingChoices,readSelections($('bServices'),bookingChoices))}
function quote(){let v=venue();if(!v)return;const type=V('bType'),combined=type!=='venue';
 const hint=$('rateHint45');
 hint.hidden=!!editId||multi()||v.id===OFFSITE_ID||!v.ready||type==='custom';
 if(!hint.hidden)hint.textContent=combined?'जगह '+money(v.platePrice)+' × '+N('bGuests')+' मेहमान · खाना अलग':'जगह का तय किराया '+money(v.venuePrice)+(v.capacity?' · क्षमता '+v.capacity+' मेहमान':'');
 if(multi()){
  $('bCateringField').hidden=true;
  $('packageEstimate').textContent=N('bDays')+' दिन · पूरे आयोजन का हिसाब';
  calc();return;
 }
 $('bCateringField').hidden=!combined;$('bCatering').required=false;$('bCatering').readOnly=!!editId;$('calculateMenuQuote').disabled=!!editId;
 const selected=readSelections($('bServices'),bookingChoices);
 if(!selected){$('packageEstimate').textContent='अतिरिक्त सेवा की संख्या जाँचें।';return}
 const extras=selectedServices(bookingChoices,selected);$('serviceCount').textContent=extras.length+' चुने';
 const guests=N('bGuests'),food=N('bCatering');if(!Number.isSafeInteger(guests)||guests<0||!Number.isSafeInteger(food)||food<0)return;
 const p=packageBreakdown(v,type,guests,extras,food),known=!combined||V('bCatering')!=='';
 $('packageEstimate').textContent=editId?'सेव पैकेज '+money(N('bOriginal')):known?'लगभग रकम '+money(p.total):'जगह और अतिरिक्त सेवाएँ '+money(p.venue+p.extras)+' · खाने का रेट बाकी है';
 if(!editId){
 $('bPriceBreakdown').textContent=combined?(known?'खाना '+money(p.catering)+' + जगह '+money(p.venue)+' + अतिरिक्त '+money(p.extras):'तय रकम भरें या मेन्यू से हिसाब निकालें।'):'';
 if(!originalManual)set('bOriginal',known?p.total:0);
 if(!amountManual)set('bAmount',originalManual&&N('bOriginal')>0?N('bOriginal'):known&&p.total>0?p.total:'');
 }
 calc()}
$('calculateMenuQuote').onclick=async()=>{if(editId)return;await loadMenu();const target=$('menuQuoteStatus');if(!catalogue){target.textContent='मेन्यू अभी नहीं खुला। खाने की रकम खुद भरें।';return}try{
 const names=lines(V('bMenu')),ids=names.map(name=>catalogue.items.findIndex(x=>x.name===name&&x.enabled!==false));if(!names.length||ids.some(i=>i<0))throw Error('पहले सुविधाएँ खोलकर मेन्यू से खाने की चीज़ें चुनें।');
 const n=N('bGuests');if(!Number.isSafeInteger(n)||n<catalogue.minimum)throw Error('कम से कम '+catalogue.minimum+' मेहमान भरें।');
 const {quote:cateringQuote}=await import('./catering-model.mjs?v=5');
 const q=cateringQuote(catalogue,{n,ids:[...new Set(ids)],mode:'full',plates:'china',team:'normal',buffet:true,level:0});
 set('bCatering',q.total);target.textContent='इस अनुमान में क्रॉकरी, सामान्य वेटर और बुफे हैं। बाकी सेवाओं के हिसाब से रकम जाँच लें।';quote();
 }catch(e){target.textContent=e.message}};
function calc(){const quoted=N('bOriginal'),agreed=N('bAmount'),diff=quoted-agreed;const adjustment=$('negotiatedAdjustment');adjustment.hidden=!(quoted>0&&agreed>0&&diff!==0);adjustment.textContent=diff>0?'छूट '+money(diff):diff<0?'रेट में बढ़ोतरी +'+money(-diff):'';const bal=agreed+N('bExtras')-N('bAdvance');$('bBalance').textContent=money(bal);$('quickAmount').textContent=money(N('bAmount'));$('quickBalance').textContent=money(bal)}
const multi=()=>N('bDays')>1;
const rangeDates=()=>serviceDays(V('bDate'),N('bDays'));
const bookingKeys=b=>datesOf(b).flatMap(day=>slotKeys(b.venueId,day,b.slot));
function spanUI(){
 const many=multi();
 for(const id of ['spanPanel','spanPrice'])$(id).hidden=!many;
 for(const id of ['oneTiming','menuLabel','bMenuPicker'])$(id).hidden=many;
 for(const id of ['rangeStart','rangeEnd']){$(id).disabled=!many;$(id).required=many}
 $('bSlot').disabled=many;
 $('bTime').parentElement.hidden=many;
 if(many){
  let days=[];
  try{days=rangeDates();$('spanSummary').textContent=days.length+' दिन · '+selectedTiming().time}
  catch(e){$('spanSummary').textContent=e.message}
  for(let i=0;i<5;i++){
   let area=$('menuDay'+i);
   if(!area){
    const label=document.createElement('label');
    area=document.createElement('textarea');area.id='menuDay'+i;area.rows=3;area.maxLength=7000;
    area.placeholder='नाश्ता, लंच, डिनर और समय';
    label.append(document.createElement('span'),area);$('dailyMenus').append(label);
   }
   area.parentElement.hidden=!days[i];
   area.previousElementSibling.textContent='दिन '+(i+1)+' · '+(days[i]||'');
  }
 }
 updateCustomTime();
}
$('bDays').onchange=()=>{
 if(multi()&&!$('oneTiming').hidden){spanUI();set('menuDay0',V('bMenu'))}
 else if(!multi()&&$('menuDay0')){
  set('bMenu',V('menuDay0'));
  $('bSlot').onchange();
 }
 spanUI();
 if(!editId){
  originalManual=amountManual=false;
  set('bAmount','');set('bOriginal','');set('bCatering','');
 }
 quote();availability();
};
for(const id of ['rangeStart','rangeEnd'])$(id).oninput=()=>{spanUI();availability()};
function selectedTiming(){
 if(multi())return {slot:'full',time:spanTime(rangeDates(),V('rangeStart'),V('rangeEnd'))};
 if(V('bSlot')==='custom')return customSlot(V('bStartTime'),V('bEndTime'));
 return {slot:V('bSlot'),time:V('bTime'),label:V('bTime')};
}
function updateCustomTime(){
 const custom=!multi()&&V('bSlot')==='custom';$('customTimeFields').hidden=!custom;for(const id of ['bStartTime','bEndTime']){$(id).disabled=!custom;$(id).required=custom}
 if(custom){try{const t=selectedTiming();set('bTime',t.time);$('customTimeSummary').textContent=t.label;$('bEndTime').setCustomValidity('')}catch(e){$('customTimeSummary').textContent=e.message;$('bEndTime').setCustomValidity(e.message);set('bTime','')}}else{$('bEndTime').setCustomValidity('');$('customTimeSummary').textContent=''}
}
function availability(){const field=$('bDate'),own=V('bVenue')===OFFSITE_ID;field.type=own?'date':'text';field.readOnly=!own;if(V('bVenue')===OFFSITE_ID){$('bAvailable').textContent='ग्राहक की जगह पर टीम की उपलब्धता जाँचें।';$('bAvailable').classList.remove('error');return}if(!slotsReady){$('bAvailable').textContent='तारीख की जाँच हो रही है… सेव करते समय फिर जाँच होगी।';$('bAvailable').classList.remove('error');return}const v=venue();if(!v||!V('bDate'))return;let timing;try{timing=selectedTiming()}catch(e){$('bAvailable').textContent=e.message;$('bAvailable').classList.add('error');return}const conflict=rangeDates().find(day=>slotKeys(v.id,day,"full").some(k=>slots[k]?.booked&&slots[k]?.bookingId!==editId));$('bAvailable').textContent=conflict?conflict+' पहले से बुक है।':v.ready?'तारीख खाली है। सेव करते समय दोबारा जाँच होगी।':'पुरानी बुकिंग की पुष्टि करें।';$('bAvailable').classList.toggle('error',!!conflict)}
$('bVenue').onchange=applyVenue;$('bEvent').onchange=()=>{syncEventFacilities();serviceChoices();quote()};$('bServices').onchange=e=>{updateExtraInput($('bServices'),e.target);quote()};$('bServices').oninput=e=>{if(e.target.hasAttribute('data-extra-qty'))quote()};for(const id of ['bType','bGuests','bCatering'])$(id).addEventListener('change',quote);$('bGuests').oninput=quote;$('bCatering').oninput=quote;for(const id of ['bAdvance','bExtras','bCost'])$(id).oninput=calc;
$('bAmount').oninput=()=>{amountManual=true;calc()};$('bOriginal').oninput=()=>{originalManual=true;if(!amountManual)set('bAmount',N('bOriginal')||'');calc()};$('bDue').oninput=()=>{dueManual=true};
$('bDate').onchange=()=>{spanUI();if(!editId&&!dueManual)set('bDue',paymentDueDate(V('bDate')));availability()};
$('bSlot').onchange=()=>{if(V('bSlot')!=='custom')set('bTime',V('bSlot')==='morning'?'6 AM – 6 PM':V('bSlot')==='evening'?'6 PM – 6 AM':'6 AM – next day 6 AM');updateCustomTime();availability()};
for(const id of ['bStartTime','bEndTime'])$(id).addEventListener('input',()=>{updateCustomTime();availability()});
$('resetBooking').onclick=()=>{
 if(!replaceDraft())return;
 reset();window.scrollTo({top:0,behavior:'instant'});
};
$('bMobile').oninput=()=>{
 const input=normal(V('bMobile')).replace(/[()\s.-]/g,'').replace(/^(?:\+?91|0)(?=[6-9]\d{9}$)/,''),btn=$('repeat45');
 if(input!==V('bMobile'))set('bMobile',input);
 btn.hidden=true;
 if(editId||!/^\d{10}$/.test(input))return;
 const match=selectRows(rows,input,'',today()).find(b=>b.mobile===input&&b.name);
 if(!match)return;
 btn.textContent='पुराना ग्राहक · '+match.name+' का नाम भरें';btn.hidden=false;
 btn.onclick=()=>{if(V('bMobile')===input&&!editId)set('bName',match.name);btn.hidden=true};
};
let editingVersion;
function fillBooking(b){$('repeat45').hidden=true;editingVersion=b.updatedAt?.toMillis?.();editId=b.id;originalStatus=b.status;amountManual=true;originalManual=true;dueManual=true;bookingFeedback();set('bCatering','');$('bookingTitle').textContent='बुकिंग बदलें';set('bVenue',b.venueId);applyVenue();for(const [id,k]of Object.entries({bEvent:'event',bType:'type',bGuests:'guests',bDate:'date',bSlot:'slot',bTime:'time',bName:'name',bMobile:'mobile',bAddress:'address',bMenu:'menu',bNotes:'notes',bOriginal:'original',bAmount:'amount',bAdvance:'advance',bExtras:'extras',bExtraReason:'extraReason',bCost:'cost',bDue:'dueDate',bStatus:'status'}))set(id,b[k]);set('bDays',datesOf(b).length);
 if(b.days){
  const times=b.time.match(/\d{2}:\d{2}/g);
  set('rangeStart',times?.[0]||'10:00');set('rangeEnd',times?.[1]||'06:00');
 }
 spanUI();
 if(!b.days)$('dailyMenus').replaceChildren();
 if(b.days)splitMenus(b).forEach((m,i)=>set('menuDay'+i,m));
 const custom=readCustomTime(b.time);if(custom){set('bSlot','custom');set('bStartTime',custom.start);set('bEndTime',custom.end)}else if(b.time==='6 PM – 6 AM'||b.time==='6 PM to 6 AM')set('bSlot','evening');else if(b.time==='6 AM – 6 PM')set('bSlot','morning');updateCustomTime();priorIncluded=includedItems(venue(),V('bEvent'));facilityChoices(b.facilities||[]);set('bTerms',(b.terms||[]).join('\n'));serviceChoices(b.services);$('bCateringField').hidden=multi()||b.type==='venue';$('bCatering').required=false;$('bCatering').readOnly=true;$('calculateMenuQuote').disabled=true;const historic=String(b.menu||'').match(/^Pricing: Catering INR (\d+) \| Venue INR (\d+) \| Add-ons INR (\d+)\n/);if(historic)set('bCatering',historic[1]);$('bPriceBreakdown').textContent=historic?historic[0].trim():'Saved estimate retained';$('packageEstimate').textContent='सेव पैकेज '+money(N('bOriginal'));calc();availability()}
function bookingData(){const v=venue();if(!v)throw Error('No bookable venue. Contact Owner.');let menu=V('bMenu');const timing=selectedTiming();if(v.id===OFFSITE_ID&&(!V('bAddress').trim()||V('bType')!=='complete'))throw Error('कैटरिंग के लिए ग्राहक का पूरा पता भरें।');if(V('bCustomUtensil').trim()){$('utensilsSection').open=true;throw Error('नया बर्तन शामिल करने के लिए + Add Custom Item दबाएँ।')}if(V('bCustomFacility').trim()||V('bPresetFacility')){const d=$('bFacilityChoices').closest('details');d.open=true;throw Error('नई सुविधा शामिल करने के लिए + Add Facility दबाएँ।')}if(!editId&&(!V('bDue')||V('bDue')>V('bDate')))throw Error('पेमेंट की डेट कार्यक्रम की तारीख तक रखें।');if(lines(V('bTerms')).length>100)throw Error('अधिकतम 100 नियम रखें।');if(!editId&&v.capacity>0&&N('bGuests')>v.capacity)throw Error('Guest count exceeds venue capacity.');if(!editId&&V('bType')!=='venue'&&N('bGuests')<(v.minGuests||1))throw Error('Minimum plates not met.');
 if(!multi()&&!editId&&V('bType')!=='venue'&&V('bCatering')!==''){const p=packageBreakdown(v,V('bType'),N('bGuests'),services(),N('bCatering'));menu='Pricing: Catering INR '+p.catering+' | Venue INR '+p.venue+' | Add-ons INR '+p.extras+'\n'+menu}
 const prev=rows.find(b=>b.id===editId);
 const days=rangeDates();
 if(multi())menu=joinMenus(days,days.map((_,i)=>V('menuDay'+i)));
 return validateBooking({...(multi()?{days}:prev?.days?{singleDayEdit:true}:{}),venueId:v.id,venueName:v.name,event:V('bEvent'),type:V('bType'),guests:N('bGuests'),date:V('bDate'),slot:multi()?'full':reservedSlot(rows.find(b=>b.id===editId),v.id,V('bDate'),timing.time),time:timing.time,name:V('bName').trim(),mobile:V('bMobile'),address:V('bAddress').trim(),facilities:facilitySnapshot(),terms:lines(V('bTerms')),services:services(),menu,notes:V('bNotes'),original:!editId&&!originalManual&&N('bOriginal')===0?N('bAmount'):N('bOriginal'),amount:N('bAmount'),advance:N('bAdvance'),extras:N('bExtras'),extraReason:V('bExtraReason'),cost:N('bCost'),dueDate:V('bDue'),status:V('bStatus')},{owner})}
const locked=b=>!!b&&!isOffsite(b)&&['confirmed','completed'].includes(b.status);
$('bookingForm').addEventListener('invalid',e=>{let n=e.target;while(n&&n!==$('bookingForm')){if(n.tagName==='DETAILS')n.open=true;n=n.parentElement}const label=e.target.closest('label')?.textContent?.trim().replace(/\s+/g,' ')||e.target.getAttribute('aria-label')||'जानकारी';bookingFeedback(label+' — '+e.target.validationMessage,true)},true);
$('bookingForm').onsubmit=async e=>{
 e.preventDefault();if(saving)return;if(!user||!dataReady){bookingFeedback('लॉगिन या लाइव डेटा तैयार नहीं है। इंटरनेट जाँचें और दोबारा लॉगिन करें।',true);return;}const share=e.submitter?.id==='saveShare';let popup=null,saved=null;
 saving=true;$('saveBooking').disabled=$('saveShare').disabled=true;bookingFeedback('बुकिंग सेव हो रही है…');
 try{
 const b=bookingData();if(!owner&&(editId||!['pending','confirmed'].includes(b.status)||b.status==='confirmed'&&!teamRole.canConfirm))throw Error('Booking permission unavailable. Contact Owner.');if(b.extras>0&&!b.extraReason.trim())throw Error('अतिरिक्त बिल का कारण भरें।');
 if(share){try{popup=window.open('about:blank','_blank');if(popup)popup.opener=null}catch{}}
 const ref=editId?f.doc(db,'eventBookings',editId):f.doc(f.collection(db,'eventBookings'));
 await f.runTransaction(db,async tx=>{
 const oldSnap=owner?await tx.get(ref):null,old=oldSnap?.data();if(editId&&!oldSnap?.exists())throw Error('Booking not found');if(old&&(old.cost!==b.cost||old.extras!==b.extras||old.extraReason!==b.extraReason))throw Error('Expenses changed. Reopen the booking.');
 if(old&&editId&&(await tx.get(f.doc(db,'eventClosing',editId))).data()?.closed)throw Error('पहले हिसाब Unlock करें।');
 if(old&&editId&&old.updatedAt?.toMillis?.()!==editingVersion)throw Error('बुकिंग बदल चुकी है। दोबारा खोलें।');
 const prior=locked(old)?bookingKeys(old):[],next=locked(b)?bookingKeys(b):[],all=[...new Set([...prior,...next])];
 const snapshots=await Promise.all(all.map(k=>tx.get(f.doc(db,'eventSlots',k))));
 for(let i=0;i<all.length;i++){const key=all[i],d=snapshots[i].data();if(next.includes(key)&&d?.booked&&d.bookingId!==ref.id)throw Error(key.slice(b.venueId.length+1,b.venueId.length+11)+' पहले से बुक है। कोई बदलाव सेव नहीं हुआ।');if(prior.includes(key)&&d?.booked&&d.bookingId!==ref.id)throw Error('स्लॉट रिकॉर्ड जाँचें।')}
 for(const key of all){const slot=f.doc(db,'eventSlots',key);if(next.includes(key))tx.set(slot,{booked:true,bookingId:ref.id,updatedAt:f.serverTimestamp()});else tx.delete(slot)}
 const history=[...(old?.history||[])];if(owner&&(!old||old.advance!==b.advance||old.amount!==b.amount||old.extras!==b.extras||old.status!==b.status))history.push({recordedAt:new Date().toISOString(),received:b.advance,change:b.advance-(old?.advance||0),amount:b.amount,extras:b.extras,status:b.status});if(history.length>500)throw Error('बुकिंग हिस्ट्री सीमा पूरी।');
 const stamp=f.serverTimestamp(),record={...b,...(old?creator(old):newCreator()),history,createdAt:old?.createdAt||stamp,updatedAt:stamp,updatedBy:user.uid};
 tx.set(ref,record);
 tx.set(f.doc(db,'eventStaffBookings',ref.id),staffProjection(record));
 });
 saved={...b,id:ref.id,...(editId?creator(rows.find(x=>x.id===editId)):newCreator())};status('बुकिंग सेव हुई।');
 try{
 const {date,venueName,event,guests,status:state,time=''}=b;
 const menu=String(b.menu||'').split('\n').filter(l=>!/pricing:|₹|[0-9]{10}|@|rs[.]|amount:|rate:/i.test(l)).join('\n').trim();
 await f.setDoc(f.doc(db,'eventBrief',ref.id),{date,venueName,event,guests,status:state,time,menu:menu.length<=20000?menu:''});
 }catch{status('बुकिंग सेव है। टीम में जानकारी अपडेट नहीं हुई।',true)}
 if(popup){const url=wa('91'+b.mobile,bookingMessage(saved,ref.id));if(url){try{popup.location.replace(url);logAgreement(saved)}catch{popup.close();popup=null}}else{popup.close();popup=null}}
 let fresh=saved;try{await reload();fresh=rows.find(x=>x.id===ref.id)||saved}catch{status('Booking saved. Refresh to update list.',true)}
 showAgreement(fresh);
 set('search','');set('filter','');reset();page('records');
 if(share&&!popup)$('messageStatus').textContent='बुकिंग सेव हो गई। नीचे Send WhatsApp दबाएँ।';
 }catch(err){if(popup)popup.close();if(saved)status('Booking saved. Open Bookings to view.',true);else bookingFeedback(err.message||'सेव नहीं हुआ।',true)}
 finally{saving=false;$('saveBooking').disabled=$('saveShare').disabled=false}
};
function bookedBy(b){
 const date=b.createdAt?.toDate?.();
 const when=date?date.toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'}):'';
 return '<div class="booking-audit"><span>बुक किया · <b>'+E(b.createdByName||'पुरानी बुकिंग')+'</b></span>'+(when?'<small>'+E(when)+'</small>':'')+'</div>';
}
const state45=b=>({confirmed:'पक्की',pending:'पूछताछ',completed:'Completed',cancelled:'रद्द'})[b.status]||b.status;
const period45=b=>displayDate(b.date)+(b.days?.length>1?' – '+displayDate(b.days.at(-1)):'');
let review51=null,busy51=false;
function figures51(b,c){
 return JSON.stringify([b.status,b.date,b.name,b.venueId,b.amount,b.advance,b.extras,b.cost,c.closed,c.spent,c.agents,c.pending]);
}
function showFinish(b){
 if(!b||!owner||busy51||!['confirmed','completed'].includes(b.status))return;
 const c=endWork?.costs?.(b.id),done=b.status==='completed',due=balance(b);
 $('finishTitle').textContent=done?'Final हिसाब':'Party Finish';
 $('finishInfo').innerHTML='<b>'+E(b.name)+'</b><small>'+E(b.venueName)+' · '+E(period45(b))+'</small>';
 $('finishSave').disabled=true;
 $('finishExpense').hidden=true;
 $('finishMessage').textContent='हिसाब लोड हो रहा है…';
 review51={id:b.id};
 if(!$('finish51').open)$('finish51').showModal();
 if(!c?.ready||!c.closingReady){
  if(c?.error||c?.ready&&!c.closingReady)$('finishMessage').textContent='हिसाब नहीं मिला। वापस जाकर दोबारा खोलें।';
  return;
 }
 const cost=Number(b.cost||0)+c.spent,net=total(b)-cost;
 const line=(label,n)=>'<div class="line51"><span>'+label+'</span><b>'+money(n)+'</b></div>';
 $('finishInfo').innerHTML+=line('कुल बिल',total(b))+line('पेमेंट मिला',b.advance)+line('बकाया',due)+line('कुल खर्च',cost)+
 line((c.closed?'फाइनल':'अभी तक का')+(net<0?' घाटा':' मुनाफा'),Math.abs(net))+
 '<div class="team51"><b>Agent का हिसाब</b>'+
 (c.agents.map(a=>'<div class="line51"><span>'+E(a.name||'Agent')+'</span><b>'+(a.left<0?'देना है ':'पास बाकी ')+money(Math.abs(a.left))+'</b></div><small>दिए '+money(a.given)+' · खर्च '+money(a.spent)+' · वापस '+money(a.returned)+'</small>').join('')||'<small>कोई एजेंट एंट्री नहीं है।</small>')+
 '<small>'+(c.pending===null?'काम का स्टेटस नहीं मिला।':c.pending?c.pending+' काम अभी बाकी हैं।':'कोई काम बाकी नहीं है।')+'</small></div>';
 review51={id:b.id,key:figures51(b,c),done,closed:c.closed};
 $('finishMessage').textContent=(due>0?'बकाया पेमेंट बाद में भी ले सकते हैं। ':'')+(done?(c.closed?'खर्च लॉक हैं। बदलाव के लिए Unlock करें।':'सभी बिल चेक करने के बाद ही खर्च लॉक करें।'):(c.closed?'खर्च पहले से लॉक हैं।':'पार्टी के बाद भी खर्च जोड़ सकते हैं।'));
 $('finishExpense').hidden=c.closed;
 $('finishSave').textContent=done?(c.closed?'हिसाब Unlock करें':'हिसाब Lock करें'):'हाँ, Party Finish करें';
 $('finishSave').disabled=false;
}
$('bookingDetail29').addEventListener('click',e=>{
 if(e.target.closest('#review51'))showFinish(rows.find(b=>b.id===$('booking29').dataset.id));
});
$('finishBack').onclick=()=>{if(!busy51)$('finish51').close()};
$('finish51').oncancel=e=>{if(busy51)e.preventDefault()};
$('finish51').onclose=()=>{$('finishInfo').replaceChildren();review51=null};
$('finishExpense').onclick=()=>{
 const b=rows.find(b=>b.id===review51?.id);
 if(!owner||busy51||!b||endWork?.costs?.(b.id)?.closed)return;
 $('finish51').close();$('booking29').close();openExpenses(b);
};
$('finishSave').onclick=async()=>{
 const check=review51,b=rows.find(x=>x.id===check?.id),c=b&&endWork?.costs?.(b.id);
 if(!owner||!user||busy51||!check?.key)return;
 if(!c?.ready||!c.closingReady||!['confirmed','completed'].includes(b.status)){
  $('finishMessage').textContent='बुकिंग या हिसाब अपडेट हुआ है। वापस जाकर दोबारा खोलें।';return;
 }
 if(check.key!==figures51(b,c)){showFinish(b);$('finishMessage').textContent='हिसाब बदला है। एक बार फिर चेक करें।';return}
 if(check.done&&!confirm(check.closed?'खर्च फिर से चालू करें?':'खर्च लॉक करें? पेमेंट बाद में भी ले सकेंगे।'))return;
 const session=epoch,uid=user.uid,id=b.id;
 busy51=true;
 for(const k of ['finishSave','finishBack','finishExpense'])$(k).disabled=true;
 $('finishMessage').textContent='सेव हो रहा है…';
 try{
  await f.runTransaction(db,async tx=>{
   const ref=f.doc(db,'eventBookings',id),lock=f.doc(db,'eventClosing',id);
   const old=(await tx.get(ref)).data(),closed=!!(await tx.get(lock)).data()?.closed;
   if(session!==epoch||!owner||auth.currentUser?.uid!==uid||!old||closed!==check.closed||old.updatedAt?.toMillis?.()!==b.updatedAt?.toMillis?.()||figures51(old,c)!==check.key)throw Error('बुकिंग बदली है। इसे दोबारा खोलें।');
   const stamp=f.serverTimestamp();
   if(check.done){tx.set(lock,{closed:!closed,at:stamp,by:uid});return}
   const brief=f.doc(db,'eventBrief',id),hasBrief=(await tx.get(brief)).exists();
   const history=[...(old.history||[]),{recordedAt:new Date().toISOString(),received:old.advance,change:0,amount:old.amount,extras:old.extras||0,status:'completed'}];
   if(history.length>500)throw Error('बुकिंग हिस्ट्री की लिमिट पूरी है।');
   const fields={status:'completed',updatedAt:stamp,updatedBy:uid,history};
   tx.update(ref,fields);
   tx.set(f.doc(db,'eventStaffBookings',id),staffProjection({...old,...fields}));
   if(hasBrief)tx.update(brief,{status:'completed'});
  });
  if(session!==epoch)return;
  $('finish51').close();$('booking29').close();
  if(!check.done){const current=rows.find(x=>x.id===id);if(current&&current.status==='confirmed')current.status='completed';showList('completed')}
  status(check.done?(check.closed?'हिसाब Unlock हो गया।':'हिसाब Lock हो गया।'):'Party Completed · '+(balance(b)>0?money(balance(b))+' बकाया है।':'पूरा पेमेंट मिल गया।'));
 }catch(err){if(session===epoch)$('finishMessage').textContent=err.message||'सेव नहीं हुआ। दोबारा कोशिश करें।'}
 finally{busy51=false;for(const k of ['finishSave','finishBack','finishExpense'])$(k).disabled=false}
};

function refreshCosts(){
 if(!owner)return;
 if($('booking29').open){
  const b=rows.find(x=>x.id===$('booking29').dataset.id),box=$('partyCost');
  if(b&&box){
   const expanded=box.querySelector('details')?.open;
   box.innerHTML=costCard(b);
   const detail=box.querySelector('details');if(detail&&expanded)detail.open=true;
  }
 }
 if($('finish51').open&&!busy51&&!review51?.key)showFinish(rows.find(b=>b.id===review51?.id));
 if($('expenseModal').open)updateExpenseTotals();
}
function costCard(b){
 if(!owner)return '';
 const ledger=endWork?.costs?.(b.id);
 if(!ledger?.ready)return ledger?.error?'खर्च लोड नहीं हुआ। पेज दोबारा खोलें।':'खर्च जुड़ रहा है…';
 const report=expenseReport(b),base=Number(b.cost||0),cost=base+ledger.spent;
 const rows=report.items.map(x=>[x.name==='Previous recorded cost'?'पहले दर्ज खर्च':x.name,x.amount]);
 for(const x of ledger.items)rows.push([(x.note?.startsWith('[अन्य] ')?x.note.slice(7):x.title||'खर्च')+' · '+(officeExpense(x)?'ऑफिस':x.name||'टीम'),x.amount]);
 const net=total(b)-cost,final=ledger.closed||(!ledger.items.length&&report.finalized);
 const profit=b.status==='cancelled'||(!cost&&!final)?'':'<div>'+(final?'फाइनल':'अभी तक का')+(net<0?' घाटा ':' मुनाफा ')+money(Math.abs(net))+'</div>';
 return '<div class="costLine"><b>कुल खर्च</b><strong>'+money(cost)+'</strong></div>'+profit+
  (rows.length?'<details><summary>खर्च की डिटेल ('+rows.length+')</summary>'+rows.map(([name,n])=>'<div class="costLine"><span>'+E(name)+'</span><b>'+money(n)+'</b></div>').join('')+'</details>':'<small>कोई खर्च दर्ज नहीं है।</small>');
}
function rec(b){
 const due=balance(b),id=E(b.id),cancelled=b.status==='cancelled';
 const menu=String(b.menu||'').replace(/^Pricing:.*$/gmi,'').trim();
 const work=!cancelled&&endWork?.canWork?.(b.id);
 return '<article class="booking-record"><header><div><b>'+E(b.name)+'</b><small>'+E(b.venueName)+(isOffsite(b)&&b.address?' · '+E(b.address):'')+'</small></div><span class="tag '+(b.status==='pending'?'wait':cancelled?'busy':'')+'">'+E(state45(b))+'</span></header>'+
 '<div class="booking-record-meta">'+E(period45(b))+' · '+E(b.event)+' · '+E(b.guests)+' मेहमान<br>'+E(displayBookingTime(b.time))+'<br>'+
 (/^[6-9]\d{9}$/.test(b.mobile)?'<a href="tel:+91'+b.mobile+'">कॉल करें · '+b.mobile+'</a> &nbsp; <a href="https://wa.me/91'+b.mobile+'" target="_blank" rel="noopener noreferrer">WhatsApp</a>':E(b.mobile))+'</div>'+
 '<div class="booking-record-money"><div><small>तय रकम</small><strong>'+money(total(b))+'</strong></div><div><small>जमा</small><strong>'+money(b.advance)+'</strong></div><div><small>'+(cancelled?'स्थिति':b.status==='pending'?'अंतर':'बकाया')+'</small><strong>'+(cancelled?'रद्द':money(due))+'</strong></div></div>'+
 (b.dueDate&&collectible(b)?'<p class="booking-record-due">पेमेंट की डेट '+E(displayDate(b.dueDate))+'</p>':'')+bookedBy(b)+
 (owner?'<div id="partyCost" aria-live="polite">'+costCard(b)+'</div>':'')+
 '<div class="actions">'+(due>0&&!cancelled?'<button data-action="payment" data-booking="'+id+'">＋ पेमेंट लें</button>':'')+
 (work?'<button data-work="'+id+'">'+(owner?'तैयारी':'मेरे काम')+'</button>':'')+
 (owner?'<button class="secondary" data-booking="'+id+'" data-action="edit">बदलें</button>':'')+
 '<button class="secondary" data-booking="'+id+'">एग्रीमेंट</button>'+
 (owner?'<button class="secondary" data-booking="'+id+'" data-action="expenses">खर्च</button>':'')+'</div>'+
 (owner&&['confirmed','completed'].includes(b.status)?'<button type="button" id="review51">'+(b.status==='completed'?'Final हिसाब':'Party Finish')+'</button>':'')+
 (menu?'<details class="menu45"><summary>पार्टी का मेन्यू</summary><div>'+E(menu)+'</div></details>':'')+'</article>';
}
function compactRec(b){
 const due=balance(b),id=E(b.id),date=String(b.date||'').split('-'),month=['जन','फर','मार्च','अप्रैल','मई','जून','जुलाई','अग','सित','अक्टू','नव','दिस'][Number(date[1])-1]||'';
 const open=collectible(b),late=open&&b.dueDate&&b.dueDate<today();
 const note=b.status==='completed'?'Completed'+(open?' · पेमेंट बाकी':''):late?'डेट निकल गई':open&&b.dueDate?'पेमेंट '+displayDate(b.dueDate):state45(b);
 return '<div class="row45"><button type="button" class="open45" data-booking="'+id+'" data-action="details">'+
 '<span class="date45">'+E(date[2]||'—')+'<small>'+E(month)+'</small></span><span class="who45"><b>'+E(b.name)+'</b>'+
 '<small>'+E(b.venueName)+' · '+E(b.guests)+' मेहमान</small><small class="'+(late?'late45':'')+'">'+E(note)+(b.days?.length>1?' · '+b.days.length+' दिन':'')+(b.status==='confirmed'&&!b.advance?' · बिना एडवांस':'')+'</small></span></button>'+
 (open?'<button type="button" class="pay45" data-booking="'+id+'" data-action="payment" aria-label="'+E(b.name)+' से पेमेंट लें, बकाया '+money(due)+'"><b>'+money(due)+'</b><small>पेमेंट लें ›</small></button>':
 '<button type="button" class="read45" data-booking="'+id+'" data-action="details">'+(b.status==='cancelled'?'रद्द':b.status==='pending'?'विवरण':'पूरा जमा')+' ›</button>')+'</div>';
}
function homeSearch(){
 const q=V('homeSearch45').trim(),box=$('homeResults45');box.hidden=!q;
 if(!q){box.replaceChildren();return}
 const list=selectRows(rows,q,'',today());
 box.innerHTML=list.slice(0,4).map(compactRec).join('')+(list.length>4?'<button id="moreResults45" class="secondary">सभी '+list.length+' नतीजे देखें</button>':'')||'<p class="sub">कोई बुकिंग नहीं मिली।</p>';
 if($('moreResults45'))$('moreResults45').onclick=()=>showList('',q);
}
function renderHome(){
 const day=today(),up=selectRows(rows,'','next',day),now=selectRows(rows,'','today',day);
 $('todayBookings').innerHTML=now.map(compactRec).join('');$('todayPanel').hidden=!now.length;
 $('upcoming').innerHTML=up.slice(0,5).map(compactRec).join('')||'<p class="sub">अभी आगे की कोई पक्की बुकिंग नहीं है।</p>';
 const until=new Date(Date.parse(day)+7*86400000).toISOString().slice(0,10);
 const due=owner?selectRows(rows,'','due',day).filter(b=>b.dueDate&&b.dueDate<=until&&!now.some(n=>n.id===b.id)):[];
 $('dueList45').innerHTML=due.slice(0,3).map(compactRec).join('');$('duePanel45').hidden=!due.length;
 homeSearch();endWork?.refresh?.();
}
function showList(filter,q=''){set('filter',filter);set('search',q);page('records')}
$('homeSearch45').oninput=homeSearch;
$('quickPay45').onclick=()=>showList('due');
$('reset45').onclick=()=>showList('');
document.addEventListener('click',e=>{
 const choice=e.target.closest('[data-filter45]');
 if(choice)showList(choice.dataset.filter45,choice.closest('#records')?V('search'):'');
});
function renderRecords(){
 const filter=V('filter'),list=selectRows(rows,V('search'),filter,today());
 document.querySelectorAll('#records [data-filter45]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter45===filter)));
 $('count45').textContent=list.length+' बुकिंग'+(['due','late'].includes(filter)?' · पेमेंट की डेट के अनुसार':'');
 const box=$('bookingList');let count=0;
 box.replaceChildren();
 if(!list.length){box.innerHTML='<p class="sub">कोई बुकिंग नहीं मिली। खोज या फ़िल्टर बदलें।</p>';return}
 function append(){
  $('loadMore45')?.remove();
  box.insertAdjacentHTML('beforeend',list.slice(count,count+30).map(compactRec).join(''));count+=30;
  if(list.length>count){const next=document.createElement('button');next.id='loadMore45';next.className='secondary';next.textContent='और दिखाएँ ('+(list.length-count)+' बाकी)';next.onclick=append;box.append(next)}
 }
 append();
}
$('search').oninput=renderRecords;$('filter').onchange=renderRecords;
let selectedDate='';
function dateFree45(d){
 const v=V('cVenue');
 return slotsReady&&d>=today()&&d.startsWith(V('cMonth'))&&(v===OFFSITE_ID||venues.some(x=>x.id===v&&x.ready)&&!booked(slots,v,d,'full'));
}
function renderCalendar(){
 const grid=$('adminCalendar'),out=$('calendarRecords'),actions=$('dateActions45');
 actions.replaceChildren();out.replaceChildren();
 const offsite=V('cVenue')===OFFSITE_ID,v=offsite?OFFSITE_VENUE:venues.find(x=>x.id===V('cVenue'));
 if(!slotsReady||!v||!offsite&&!v.ready){grid.innerHTML='<span style="grid-column:1/-1">'+(!slotsReady?'तारीखें आ रही हैं…':'उपलब्धता की पुष्टि नहीं मिली')+'</span>';return}
 const month=V('cMonth'),[y,m]=month.split('-').map(Number);if(!y||!m){grid.replaceChildren();return}
 const n=new Date(y,m,0).getDate(),start=new Date(y,m-1,1).getDay();
 $('adminCalendarLegend').textContent=offsite?'ग्राहक की जगह पर हॉल बुक नहीं होगा।':'हरा = FREE • लाल = BOOK';
 const group=rows.filter(b=>b.venueId===v.id&&datesOf(b).some(day=>day.startsWith(month)));
 grid.innerHTML=['रवि','सोम','मंगल','बुध','गुरु','शुक्र','शनि'].map(x=>'<small>'+x+'</small>').join('')+'<span></span>'.repeat(start)+Array.from({length:n},(_,i)=>{
  const day=month+'-'+String(i+1).padStart(2,'0'),busy=!offsite&&booked(slots,v.id,day,'full');
  const count=offsite?group.filter(b=>b.status!=='cancelled'&&datesOf(b).includes(day)).length:0;
  return '<button type="button" class="day '+(offsite?'offsite-day':busy?'busy':'free')+'" data-day="'+day+'" aria-pressed="'+(day===selectedDate)+'" '+(day===today()?'aria-current="date"':'')+'>'+(i+1)+(offsite?'':'<small>'+(busy?'BOOK':'FREE')+'</small>')+(count?'<small>'+count+'</small>':'')+'</button>';
 }).join('');
 if(selectedDate){
  actions.innerHTML='<div class="section29"><b>'+E(displayDate(selectedDate))+'</b><button id="allDates45" class="secondary">पूरा महीना</button></div>'+(dateFree45(selectedDate)?'<button id="bookDate45">इस दिन नई बुकिंग करें</button>':'');
  $('allDates45').onclick=()=>{selectedDate='';renderCalendar()};
  if($('bookDate45'))$('bookDate45').onclick=()=>{
   if(!dateFree45(selectedDate)){renderCalendar();return}
   if(!replaceDraft())return;
   reset();set('bVenue',v.id);applyVenue();set('bDate',selectedDate);$('bDate').dispatchEvent(new Event('change',{bubbles:true}));page('booking');
  };
 }
 out.innerHTML=group.filter(b=>!selectedDate||datesOf(b).includes(selectedDate)).sort((a,b)=>a.date.localeCompare(b.date)).map(compactRec).join('')||'<p class="sub">कोई बुकिंग नहीं।</p>';
}
$('cMonth').value=today().slice(0,7);$('cMonth').onchange=$('cVenue').onchange=()=>{selectedDate='';renderCalendar()};
$('adminCalendar').onclick=e=>{const cell=e.target.closest('[data-day]');if(cell){selectedDate=cell.dataset.day;renderCalendar();$('adminCalendar').querySelector('[aria-pressed=true]')?.focus({preventScroll:true})}};
document.querySelectorAll('[data-step45]').forEach(btn=>btn.onclick=()=>{
 const step=Number(btn.dataset.step45),[y,m]=(V('cMonth')||today()).split('-').map(Number);
 set('cMonth',step?new Date(Date.UTC(y,m-1+step,1)).toISOString().slice(0,7):today().slice(0,7));selectedDate=step?'':today();renderCalendar()
});
async function showAgreement(b){if(owner&&!teamRows.length){const oldEpoch=epoch;try{await loadTeam()}catch{}if(epoch!==oldEpoch||!owner)return}activeAgreement=b;$('agreementDetails').open=false;$('agreementText').textContent=agreement(b,b.id);$('agreementSummary').innerHTML='<div class="agreement-top"><b>'+E(b.name)+'</b><span>'+E(b.venueName)+' · '+E(rangeLabel(b))+'</span><small>'+E(b.event)+' · '+E(displayBookingTime(b.time))+' · '+E(b.guests)+' guests</small></div><div class="booking-record-money"><div><small>Total</small><strong>'+money(b.amount+b.extras)+'</strong></div><div><small>Received</small><strong>'+money(b.advance)+'</strong></div><div><small>Due</small><strong>'+money(b.amount+b.extras-b.advance)+'</strong></div></div>';$('sendSms').href='sms:+91'+b.mobile+'?body='+encodeURIComponent(smsMessage(b,b.id));$('messageStatus').textContent='';$('messageHistory').innerHTML=!owner?'':'<details><summary>पेमेंट हिस्ट्री</summary>'+ (b.history||[]).filter(h=>h.kind!=='expenses').map(h=>'<p>'+E(h.date||h.recordedAt?.slice(0,10))+' · '+(h.kind==='payment'?money(h.change)+' '+E(h.method)+' · Total ':'Received ')+money(h.received)+' · '+E(h.status)+(h.recordedBy?' · '+E(teamRows.find(m=>m.id===h.recordedBy)?.name||(h.recordedBy===user.uid?'ऑफिस':'टीम'))+' · '+E(h.recordedAt?.slice(11,16))+' UTC':'')+'</p>').join('')+'</details>';$('agreementModal').showModal()}
$('closeAgreement').onclick=()=>$('agreementModal').close();$('copyAgreement').onclick=async()=>{try{await navigator.clipboard.writeText($('agreementText').textContent);$('messageStatus').textContent='कॉपी हुआ।'}catch{$('messageStatus').textContent='टेक्स्ट चुनकर कॉपी करें।'}};$('printAgreement').onclick=()=>{$('agreementDetails').open=true;window.print()};
async function logAgreement(b){try{await f.addDoc(f.collection(db,'eventMessages'),{bookingId:b.id,type:'agreement',status:'whatsapp_opened',createdAt:f.serverTimestamp(),createdBy:user.uid})}catch{}}
$('sendAgreement').onclick=()=>{if(!activeAgreement)return;const url=wa('91'+activeAgreement.mobile,bookingMessage(activeAgreement,activeAgreement.id));if(!url)return;window.open(url,'_blank','noopener');$('messageStatus').textContent='WhatsApp में Send दबाकर ग्राहक को भेजें।';logAgreement(activeAgreement)};
const generalTerms=BOOKING_TERMS;
function renderVenues(){$('venueList').innerHTML=venues.map(v=>'<div class="record"><div><b>'+E(v.name)+'</b><br><small>'+E(v.address)+'</small><br><span class="tag '+(v.ready?'':'wait')+'">'+(v.ready?'Published rates':'Setup required')+'</span> '+(v.active?'Visible':'Hidden')+'</div><button data-venue="'+E(v.id)+'">देखें</button></div>').join('')}
function openVenue(v){venueId=v?.id||'';media=structuredClone(v?.media||[]);$('vTitle').textContent=venueId?'Edit Venue':'New Venue';for(const [id,x]of Object.entries({vName:v?.name,vAddress:v?.address,vPrice:v?.venuePrice||0,vPlate:v?.platePrice||0,vCapacity:v?.capacity||0,vMin:v?.minGuests||0,vFacilities:v?.facilities?.join('\n'),vEvents:(v?.events||EVENTS).join('\n'),vTerms:(v?.terms?.length?v.terms:generalTerms).join('\n'),vVideo:''}))set(id,x);renderServiceRows(v?.services||[]);$('vActive').checked=v?.active!==false;$('vReady').checked=!!v?.ready;renderGallery();$('venueModal').showModal()}
function selectedServiceEvents(row){return [...row.querySelectorAll('[data-service-event]:checked')].map(x=>x.value).filter(Boolean)}
function serviceEventPicker(row,chosen=[]){
 const values=[...new Set([...lines(V('vEvents')),...chosen])];const box=row.querySelector('.service-event-options');
 box.innerHTML='<label class="event-chip"><input type="checkbox" data-service-all '+(!chosen.length?'checked':'')+'>All Events</label>'+values.map(x=>'<label class="event-chip"><input type="checkbox" data-service-event value="'+E(x)+'" '+(chosen.includes(x)?'checked':'')+'>'+E(x)+'</label>').join('');
}
const presetOptions='<option value="">Choose item</option>'+SERVICE_PRESETS.map(([name])=>'<option>'+E(name)+'</option>').join('');
for(const id of ['vIncludedPreset','vExtraPreset'])$(id).innerHTML=presetOptions;
function addServiceRow(x={name:'',price:'',events:[]},included=false){
 const d=document.createElement('div');d.className='service-row';d.dataset.included=String(included);
 const unit=included?(unitOf(x)==='fixed'?'piece':unitOf(x)):unitOf(x);
 const unitOptions=Object.entries(SERVICE_UNITS).filter(([id])=>!included||id!=='fixed').map(([id,label])=>'<option value="'+id+'" '+(id===unit?'selected':'')+'>'+E(included?({piece:'Pieces',person:'People',hour:'Hours',set:'Sets'}[id]):label)+'</option>').join('');
 d.innerHTML='<label>Item Name<input data-field="name" value="'+E(x.name)+'" placeholder="DJ, Chairs, Stage…" maxlength="150" required></label><div class="grid">'+
 (included?'<label>Included Quantity<input data-field="quantity" type="number" min="1" max="100000" step="1" inputmode="numeric" required value="'+E(x.quantity??1)+'"></label>':'<label>Charge ₹<input data-field="price" type="number" min="0" step="1" inputmode="numeric" required value="'+E(x.price??'')+'"></label>')+
 '<label>'+(included?'Unit':'Charge Type')+'<select data-field="unit">'+unitOptions+'</select></label></div><details class="service-events"><summary>Applicable Events <span class="section-count">'+(serviceEvents(x).length?serviceEvents(x).length+' selected':'All Events')+'</span></summary><div class="service-event-options"></div></details><button type="button" class="secondary" data-remove-service>Remove</button>';
 serviceEventPicker(d,serviceEvents(x));$(included?'vIncludedRows':'vServiceRows').append(d);return d
}
function renderServiceRows(list){$('vServiceRows').replaceChildren();$('vIncludedRows').replaceChildren();for(const x of list)addServiceRow(x,x.included===true)}
function addVenuePreset(included){
 const id=included?'vIncludedPreset':'vExtraPreset',name=V(id),preset=SERVICE_PRESETS.find(x=>x[0]===name);
 const row=addServiceRow({name,price:'',quantity:1,events:[],unit:preset?.[1]||'fixed'},included);set(id,'');row.querySelector('[data-field="'+(name?(included?'quantity':'price'):'name')+'"]').focus()
}
$('addIncluded').onclick=()=>addVenuePreset(true);$('addService').onclick=()=>addVenuePreset(false);
for(const id of ['vServiceRows','vIncludedRows']){
 $(id).onclick=e=>{if(e.target.hasAttribute('data-remove-service'))e.target.closest('.service-row').remove()};
 $(id).onchange=e=>{const row=e.target.closest('.service-row');if(!row)return;const all=row.querySelector('[data-service-all]');if(e.target.hasAttribute('data-service-all')){if(e.target.checked)row.querySelectorAll('[data-service-event]').forEach(x=>x.checked=false);else if(!selectedServiceEvents(row).length)all.checked=true}else if(e.target.hasAttribute('data-service-event'))all.checked=!selectedServiceEvents(row).length;const n=selectedServiceEvents(row).length;row.querySelector('.section-count').textContent=n?n+' selected':'All Events'};
}
$('vEvents').onchange=()=>{for(const row of [...$('vServiceRows').children,...$('vIncludedRows').children])serviceEventPicker(row,selectedServiceEvents(row))};
function venueServiceDefinitions(){
 const rows=[...$('vServiceRows').children,...$('vIncludedRows').children];
 if(rows.length>150)throw Error('Maximum 150 package items.');
 const items=rows.map(row=>serviceDefinition({name:row.querySelector('[data-field=name]').value,price:row.querySelector('[data-field=price]')?.value,quantity:row.querySelector('[data-field=quantity]')?.value,unit:row.querySelector('[data-field=unit]').value,included:row.dataset.included==='true',events:selectedServiceEvents(row)}));
 // Different events can have different quantities/rates; overlapping duplicate
 // definitions would otherwise charge or include the same service twice.
 for(let i=0;i<items.length;i++)for(let j=0;j<i;j++){const a=items[i],b=items[j];if(a.name.toLowerCase()===b.name.toLowerCase()&&!!a.included===!!b.included&&(!a.events.length||!b.events.length||a.events.some(e=>b.events.includes(e))))throw Error('Duplicate item for the same event: '+a.name)}
 return items;
}
$('newVenue').onclick=()=>openVenue();$('closeVenue').onclick=()=>$('venueModal').close();
function renderGallery(){$('galleryPreview').innerHTML='<div class="media">'+media.map((m,i)=>'<div>'+(m.kind==='image'?'<img src="'+E(m.url)+'" alt="Venue photo">':'<video controls preload="metadata" src="'+E(m.url)+'"></video>')+'<button type="button" class="secondary" data-remove="'+i+'">Remove</button></div>').join('')+'</div>'}
$('galleryPreview').onclick=e=>{if(e.target.dataset.remove!==undefined){media.splice(+e.target.dataset.remove,1);renderGallery()}};
$('addVideo').onclick=()=>{const url=V('vVideo').trim();if(!/^https:\/\/[^\s]+$/.test(url)){status('HTTPS वीडियो लिंक डालें।',true);return}if(media.length>=8){status('अधिकतम 8 मीडिया आइटम।',true);return}media.push({kind:'video',url});set('vVideo','');renderGallery()};
async function compress(file){const bitmap=await createImageBitmap(file);const can=document.createElement('canvas'),scale=Math.min(1,900/Math.max(bitmap.width,bitmap.height));can.width=Math.round(bitmap.width*scale);can.height=Math.round(bitmap.height*scale);can.getContext('2d').drawImage(bitmap,0,0,can.width,can.height);bitmap.close();let q=.76,data=can.toDataURL('image/jpeg',q);while(data.length>120000&&q>.2){q-=.1;data=can.toDataURL('image/jpeg',q)}if(data.length>120000)throw Error('फोटो बहुत बड़ी है।');return data}
$('vImage').onchange=async()=>{try{for(const file of $('vImage').files){if(media.length>=8)throw Error('अधिकतम 8 मीडिया आइटम।');media.push({kind:'image',url:await compress(file)})}renderGallery()}catch(e){alert(e.message)}finally{$('vImage').value=''}};
$('venueForm').onsubmit=async e=>{e.preventDefault();$('saveVenue').disabled=true;try{const services=venueServiceDefinitions();const unnamed=lines(V('vFacilities')).filter(unnamedFacility);if(unnamed.length){$('vFacilities').closest('details').open=true;$('vFacilities').focus();throw Error('सुविधा की केवल संख्या मिली: '+unnamed.join(', ')+'. हर संख्या के साथ सुविधा का नाम लिखें, जैसे Chairs — 40।')}const v={name:V('vName').trim(),address:V('vAddress').trim(),venuePrice:N('vPrice'),platePrice:N('vPlate'),capacity:N('vCapacity'),minGuests:N('vMin'),facilities:lines(V('vFacilities')),events:lines(V('vEvents')),services,terms:lines(V('vTerms')),media,active:$('vActive').checked,ready:$('vReady').checked,updatedAt:f.serverTimestamp()};if(v.minGuests>v.capacity&&v.capacity>0||!v.events.length||v.ready&&(!v.capacity||!v.venuePrice&&!v.platePrice)||JSON.stringify(v).length>850000)throw Error('रेट, क्षमता, कार्यक्रम और फोटो जाँचें।');let ref=venueId?f.doc(db,'eventVenues',venueId):f.doc(f.collection(db,'eventVenues'));await f.setDoc(ref,v);$('venueModal').close();await reload();status('Venue सेव हुआ।')}catch(err){alert(err.message)}finally{$('saveVenue').disabled=false}};
$('settingsForm').onsubmit=async e=>{e.preventDefault();$('saveSettings').disabled=true;try{if(!settings)throw Error('Legacy business settings उपलब्ध नहीं।');await f.updateDoc(f.doc(db,'businessSettings','public'),{serviceWhatsApp:V('waNumber'),whatsappEnabled:$('waEnabled').checked,updatedAt:f.serverTimestamp()});status('WhatsApp नंबर अपडेट हुआ।')}catch(err){status(err.message,true)}finally{$('saveSettings').disabled=false}};
async function reload(){
 const session=epoch,uid=user.uid,isOwner=owner;
 const venueQuery=isOwner?f.collection(db,'eventVenues'):f.query(f.collection(db,'eventVenues'),f.where('active','==',true));
 const bookingQuery=isOwner?f.collection(db,'eventBookings'):f.collection(db,'eventStaffBookings');
 const [mirrors,vs,bs,cfg]=await Promise.all([isOwner?f.getDocsFromServer(f.collection(db,'eventStaffBookings')):null,f.getDocsFromServer(venueQuery),f.getDocsFromServer(bookingQuery),f.getDocFromServer(f.doc(db,'businessSettings','public'))]);
 if(session!==epoch||auth.currentUser?.uid!==uid)return false;
 if(isOwner){

 const seen=new Map(mirrors.docs.map(d=>[d.id,d.data()]));
 for(const snap of bs.docs){const b=snap.data(),m=seen.get(snap.id);
 if(!m||m.advance!==b.advance||!m.updatedAt?.isEqual?.(b.updatedAt))
 await f.setDoc(f.doc(db,'eventStaffBookings',snap.id),staffProjection(b));}
 if(session!==epoch||auth.currentUser?.uid!==uid)return false;
 }
 const live=vs.docs.map(d=>({...d.data(),id:d.id}));
 venues=isOwner?[...live,...VENUES.filter(v=>!live.some(x=>x.id===v.id))]:live.filter(v=>v.ready);
 rows=bs.docs.map(d=>({...d.data(),id:d.id}));settings=cfg.data();
 watchDesk(uid,isOwner,session);setupDuty(uid,session);endWork?.();endWork=startWork({db,f,uid,owner:isOwner,name:isOwner?'Owner':teamRole.name,home:$('workHome'),records:null,metrics:$('metrics'),walletRoot:$('walletHome'),toolsRoot:$('workTools'),expenseButton:$('quickExpenses'),onSection:openDeskSection,onCosts:refreshCosts,bookings:()=>rows,today,onPending:keys=>dutyVoice30?.update(keys)});
 set('waNumber',settings?.serviceWhatsApp||'');$('waEnabled').checked=settings?.whatsappEnabled===true;
 setSelectors();
 // Render only the visible view; the hidden panels are rendered when opened.
 if(dataReady){if(currentPage==='home')renderHome();if(currentPage==='records')renderRecords();if(currentPage==='venues')renderVenues();if(currentPage==='calendar')renderCalendar();if(currentPage==='team')renderTeam();if(currentPage==='booking')availability()}
 return true;
}
function startSlots(){
 if(unsubSlots||!user)return;
 const session=epoch;
 unsubSlots=f.onSnapshot(f.collection(db,'eventSlots'),{includeMetadataChanges:true},s=>{
  if(session!==epoch)return;
  slotsReady=!s.metadata.fromCache;
  if(slotsReady)slots=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));
  availability();paintPicker();if(currentPage==='calendar')renderCalendar();if(currentPage==='quote')agentQuote?.refresh();
 },()=>{if(session!==epoch)return;slotsReady=false;unsubSlots=null;availability();paintPicker();if(currentPage==='calendar')renderCalendar();if(currentPage==='quote')agentQuote?.refresh();status('Calendar unavailable. Reopen Calendar to retry.',true)});
}
async function loadWorkspace(session=epoch){
 if(loadingCore||!user||session!==epoch)return;
 loadingCore=true;$('retryData').hidden=true;$('loadingText').textContent='बुकिंग और जगहों की जानकारी आ रही है।';
 try{
  if(!await reload()||session!==epoch)return;
  dataReady=true;reset();page(currentPage);
 }catch{
  if(session!==epoch)return;
  $('loadingText').textContent='बुकिंग नहीं मिलीं। इंटरनेट जाँचकर फिर कोशिश करें।';$('retryData').hidden=false;
 }finally{if(session===epoch)loadingCore=false}
}
$('retryData').onclick=()=>loadWorkspace();
import {watchDevice} from './event-device.mjs?v=1';
let freshSignIn=false,stopDevice;
async function monitorDevice(account,fresh,session){
 const expire=async()=>{
  if(session!==epoch||auth.currentUser!==account)return;
  $('admin').hidden=true;
  for(const d of document.querySelectorAll('dialog[open]'))d.close();
  sessionStorage.setItem('eventExpired','1');
  try{await signOut(auth)}finally{location.reload()}
 };
 const stop=await watchDevice(f,db,account,fresh,expire);
 if(session!==epoch||auth.currentUser!==account){stop();return false}
 stopDevice=stop;
 return true;
}
async function confirmPassword(account,credential){
 const session=epoch;
 await reauthenticateWithCredential(account,credential);
 if(session!==epoch||auth.currentUser!==account)throw Error('Session ended');
 stopDevice?.();
 try{
  if(!await monitorDevice(account,true,session))throw Error('Session ended');
 }catch(error){if(session===epoch)await signOut(auth);throw error}
}
function conceal45(){
 $('loginPassword').type='password';$('reveal45').textContent='दिखाएँ';$('reveal45').setAttribute('aria-pressed','false')
}
$('reveal45').onclick=()=>{
 if($('loginPassword').type==='text'){conceal45();return}
 $('loginPassword').type='text';$('reveal45').textContent='छिपाएँ';$('reveal45').setAttribute('aria-pressed','true')
};
$('exit45').onclick=()=>$('quickLogout').click();
function loginBusy(busy,message){
 if(busy)conceal45();
 $('retry45').hidden=true;
 $('loginSubmit').disabled=busy;$('loginSubmit').textContent=busy?'लॉगिन हो रहा है…':'लॉगिन करें';
 $('gateText').textContent=message;
}
$('eventLogin').onsubmit=async e=>{
 e.preventDefault();if($('loginSubmit').disabled)return;
 loginBusy(true,'लॉगिन की जाँच हो रही है…');
 try{freshSignIn=true;await signInWithEmailAndPassword(auth,loginIdentity(V('loginEmail')),V('loginPassword'));set('loginPassword','')}
 catch{freshSignIn=false;loginBusy(false,'मोबाइल नंबर या ईमेल और पासवर्ड जाँचें।')}
};
$('logout').onclick=$('quickLogout').onclick=async()=>{loggingOut=true;try{await signOut(auth);rememberTeam(false);location.replace('./')}catch{loggingOut=false;status('लॉगआउट नहीं हुआ। फिर कोशिश करें।',true)}};
auth.onAuthStateChanged(async u=>{
 if(!u){rememberTeam(false);if(loggingOut){$('admin').hidden=true;return}}
 stopDevice?.();stopDevice=null;
 const fresh=!!u&&freshSignIn;
 freshSignIn=false;
 if(!u&&sessionStorage.getItem('eventExpired')){
  sessionStorage.removeItem('eventExpired');
  loginFailure='सेशन समाप्त हो गया। दूसरे डिवाइस पर लॉगिन हुआ हो सकता है।';
 }
 // A different account on this device must never inherit another role's form or dialog.
 if(user&&user.uid!==u?.uid){$('admin').hidden=true;location.reload();return}
 const session=++epoch;noteDraft(false);$('bookingForm').reset();set('homeSearch45','');$('homeResults45').replaceChildren();clearDuty();stopDesk();endWork?.();endWork=null;
 unsubSlots?.();unsubTeam?.();unsubSlots=unsubTeam=null;
 agentQuote=null;masterEditor?.dispose();masterEditor=null;$('masterServicesRoot').replaceChildren();$('agentQuoteRoot').replaceChildren();owner=false;teamRole=null;user=null;rows=[];slots={};venues=[];teamRows=[];settings=null;catalogue=null;menuLoadedAt=0;menuPending=null;dataReady=false;slotsReady=false;loadingCore=false;currentPage='home';activeAgreement=null;
 for(const d of document.querySelectorAll('dialog[open]'))d.close();
 for(const id of ['metrics','todayBookings','upcoming','bookingList','calendarRecords','adminCalendar','venueList','teamSummary','teamList','bMenuPicker'])$(id).replaceChildren();
 for(const p of pages)$(p).hidden=true;
 $('admin').hidden=true;$('gate').hidden=false;$('loadingData').hidden=true;
 if(!u){loginBusy(false,loginFailure||'एडमिन और एजेंट अपने खाते से लॉगिन करें।');loginFailure='';return}
 loginBusy(true,'खाते की जाँच हो रही है…');
 try{

  // Both documents are only readable by the signed-in user; no role guessed from the login ID.
  const [deviceOK,role,memberSnap]=await Promise.all([monitorDevice(u,fresh,session),f.getDocFromServer(f.doc(db,'admins',u.uid)),f.getDocFromServer(f.doc(db,'eventTeam',u.uid))]);
  if(session!==epoch||auth.currentUser?.uid!==u.uid)return;
  if(!deviceOK)return;
  const access=loginRole(role.data(),memberSnap.data(),u.email);
  if(!access)throw Error('खाता चालू नहीं है। एडमिन से बात करें।');
  owner=access.owner;teamRole=access.member;user=u;rememberTeam(true);history.replaceState({teamPage:'home'},'',location.href);configureRole();
  $('gate').hidden=true;$('admin').hidden=false;document.title=(owner?'Owner':'Agent')+' Dashboard • Mirzapur Catering & Events';
  if(!owner)unsubTeam=f.onSnapshot(f.doc(db,'eventTeam',u.uid),s=>{if(session!==epoch||s.metadata.fromCache)return;const m=s.data();if(!loginRole(null,m,u.email)){signOut(auth);return}teamRole=m;configureRole();if($('bStatus').selectedOptions[0]?.disabled)set('bStatus','pending')},()=>{if(session===epoch)signOut(auth)});
  const tab=new URLSearchParams(location.search).get('tab');page(allowedPage(tab)?tab:'home');
  if(currentPage!=='catering')loadWorkspace(session);
 }catch(err){
  if(session!==epoch)return;
  user=null;loginFailure='लॉगिन नहीं हो पाया। '+(err.message||'');$('gate').hidden=false;$('admin').hidden=true;try{await signOut(auth)}catch{loginBusy(false,loginFailure)}
 }
});
async function loadTeam(){
 if(!owner)return;
 const session=epoch;try{const result=await f.getDocsFromServer(f.collection(db,'eventTeam'));if(session!==epoch||!owner)return;teamRows=result.docs.map(x=>({...x.data(),id:x.id}));renderTeam()}
 catch(err){$('teamList').textContent='Team access unavailable. Refresh after security updates.'}
}
$('teamSearch45').oninput=()=>{if(owner)renderTeam()};
function renderTeam(){
 if(!owner)return;
 const q=normal(V('teamSearch45'));
 $('teamSummary').innerHTML=[['कुल सदस्य',teamRows.length],['सक्रिय',teamRows.filter(x=>x.active).length]].map(([t,v])=>'<div class="metric"><span>'+t+'</span><strong>'+v+'</strong></div>').join('');
 $('teamList').innerHTML=teamRows.filter(x=>!q||normal([x.name,x.mobile,x.email].join(' ')).includes(q)).map(x=>{
 const bookings=rows.filter(b=>b.createdByUid===x.id);
 return '<article class="team-record"><div><b>'+E(x.name)+'</b><small>'+E(x.mobile||x.email)+'</small><small>'+'Agent'+' · '+(x.canConfirm?'बुकिंग पक्की कर सकते हैं':'सिर्फ पूछताछ')+'</small></div><span class="tag '+(x.active?'':'busy')+'">'+(x.active?'सक्रिय':'ब्लॉक')+'</span><div class="team-totals"><span>बुकिंग <b>'+bookings.length+'</b></span><span>बुकिंग राशि <b>'+money(bookings.reduce((a,b)=>a+(b.status==='cancelled'?0:b.amount),0))+'</b></span><button type="button" class="secondary" data-team-id="'+E(x.id)+'">देखें</button></div></article>'
 }).join('')||'<p class="sub">'+(q?'कोई सदस्य नहीं मिला।':'अभी कोई सदस्य नहीं है।')+'</p>';
}
const teamFeedback=(message='',bad=false)=>{$('teamFeedback').textContent=message;$('teamFeedback').classList.toggle('error',bad)};
function openTeam(member){
 if(!owner)return;activeTeamId=member?.id||'';$('teamTitle').textContent=member?'सदस्य की जानकारी':'एजेंट जोड़ें';set('teamName',member?.name||'');set('teamMobile',member?.mobile||'');set('teamEmail',member?.contactEmail||(!member?.mobile?member?.email:'')||'');$('teamMobile').required=!member;$('teamMobile').readOnly=false;$('resetTeamPassword').hidden=!member;set('teamPassword','');set('teamRole',member?.role||'staff');$('teamConfirm').checked=member?.canConfirm??true;$('teamActive').checked=member?.active??true;$('teamEmail').readOnly=false;$('teamPasswordWrap').hidden=!!member;$('teamPassword').required=!member;teamFeedback();$('teamModal').showModal()
}
$('copyAgentLink').onclick=async()=>{try{await navigator.clipboard.writeText(new URL('event-admin.html',location.href).href);status('टीम लॉगिन लिंक कॉपी हो गया।')}catch{status('टीम लॉगिन लिंक दबाकर कॉपी करें।')}};
$('newTeam').onclick=()=>openTeam();$('teamList').onclick=e=>{const x=e.target.closest('[data-team-id]');if(x)openTeam(teamRows.find(r=>r.id===x.dataset.teamId))};
$('teamRole').onchange=()=>{$('teamConfirm').checked=V('teamRole')==='manager'};
$('closeTeam').onclick=()=>{if(!teamSaving)$('teamModal').close()};
$('teamModal').oncancel=e=>{if(teamSaving)e.preventDefault()};
$('teamForm').onsubmit=async e=>{
 e.preventDefault();if(teamSaving||!owner)return;teamSaving=true;$('saveTeam').disabled=$('closeTeam').disabled=true;teamFeedback('Saving…');
 let provisionApp,provisionAuth,provisioned,registered=false;
 try{
  const existing=teamRows.find(m=>m.id===activeTeamId),mobile=V('teamMobile').trim(),contactEmail=V('teamEmail').trim().toLowerCase(),email=existing?.email||phoneEmail(mobile),name=V('teamName').trim(),role=V('teamRole'),active=$('teamActive').checked,canConfirm=$('teamConfirm').checked;
  if((!existing||mobile!==(existing.mobile||''))&&!/^[6-9]\d{9}$/.test(mobile))throw Error('Enter a valid 10-digit mobile number.');
  if(!name)throw Error('Enter team member name.');
  const values={name,email,role,active,canConfirm,contactEmail,...(mobile?{mobile}:{}),updatedAt:f.serverTimestamp(),updatedBy:user.uid};
  if(activeTeamId){
   if(mobile!==(existing.mobile||'')){
    const {getFunctions,httpsCallable}=await import('https://www.gstatic.com/firebasejs/12.6.0/firebase-functions.js');
    try{await httpsCallable(getFunctions(auth.app,'asia-south1'),'updateEventAgentMobile')({uid:activeTeamId,mobile,previous:existing.mobile||'',name,contactEmail,active,canConfirm})}
    catch(e){throw Error(e.code==='functions/already-exists'?'यह नंबर पहले से इस्तेमाल में है।':'नंबर सेव नहीं हुआ। टीम दोबारा खोलकर जाँचें।')}
   }else await f.updateDoc(f.doc(db,'eventTeam',activeTeamId),values);registered=true;
  }else{
   if(V('teamPassword').length<8)throw Error('Use a temporary password with 8 or more characters.');
   // Provision with a secondary, memory-only Auth app so Owner remains signed in.
   provisionApp=initializeApp(auth.app.options,'mhs-team-provision-'+crypto.randomUUID());enableAppCheck(provisionApp);provisionAuth=getAuth(provisionApp);await setPersistence(provisionAuth,inMemoryPersistence);
   provisioned=(await createUserWithEmailAndPassword(provisionAuth,email,V('teamPassword'))).user;
   await f.setDoc(f.doc(db,'eventTeam',provisioned.uid),{...values,createdAt:f.serverTimestamp()});registered=true;
  }
  set('teamPassword','');$('teamModal').close();status('Team member saved.');await loadTeam();
 }catch(err){
  let orphan=false;if(provisioned&&!registered){try{await deleteUser(provisioned)}catch{orphan=true}}
  teamFeedback(orphan?'Login account created, but access not saved. Contact Owner before retrying.':err.code==='auth/email-already-in-use'?'This mobile number already has a login account.':err.message||'Team member not saved.',true);
 }finally{if(provisionAuth)try{await signOut(provisionAuth)}catch{}if(provisionApp)try{await deleteApp(provisionApp)}catch{}teamSaving=false;$('saveTeam').disabled=$('closeTeam').disabled=false}
};


// Separate post-booking accounting; expense writes never modify date/slot/payment or share private line items.
let activeExpense=null,expenseSaving=false;
function expenseVersion(b){
 const report=expenseReport(b);
 return JSON.stringify([b.cost??0,b.extras??0,b.extraReason||'',report.finalized,report.items.map(x=>[x.name,x.amount])]);
}
const expenseFeedback=(message='',bad=false)=>{$('expenseFeedback').textContent=message;$('expenseFeedback').classList.toggle('error',bad)};
$('expenseCategory').innerHTML=opts(EXPENSE_CATEGORIES.map(x=>[x,x]),EXPENSE_CATEGORIES[0]);
function addExpenseRow(item={name:'',amount:''}){
 if($('expenseRows').children.length>=60){expenseFeedback('एक बुकिंग में 60 खर्च तक जोड़ सकते हैं।',true);return}
 const row=document.createElement('div');row.className='expense-row';
 row.innerHTML='<label>खर्च का नाम<input data-expense-name maxlength="100" value="'+E(item.name)+'" placeholder="जैसे बर्फ" required></label><label>Amount ₹<input data-expense-amount type="number" min="0" step="1" inputmode="numeric" value="'+E(item.amount)+'" placeholder="0" required></label><button type="button" class="secondary" data-expense-remove aria-label="Remove expense">×</button>';
 $('expenseRows').append(row);return row;
}
function expenseItems(){return [...$('expenseRows').children].map(row=>{const amount=row.querySelector('[data-expense-amount]').value;return {name:row.querySelector('[data-expense-name]').value,amount:amount===''?NaN:Number(amount)}})}
function updateExpenseTotals(){
 if(!activeExpense)return;
 const b=activeExpense,items=expenseItems();
 const r=items.filter(x=>Number.isSafeInteger(x.amount)&&x.amount>=0).reduce((sum,x)=>sum+x.amount,0);
 const extras=N('expenseExtra'),billing=b.amount+extras,balance=billing-b.advance;
 const ledger=endWork?.costs?.(b.id),combined=r+(ledger?.spent||0);
 $('expenseSplit').textContent=ledger?.ready?'इस फॉर्म में '+money(r)+' · तैयारी में '+money(ledger.spent)+' (दोबारा न जोड़ें)':ledger?.error?'तैयारी का खर्च उपलब्ध नहीं है।':'तैयारी का खर्च जुड़ रहा है…';
 $('expenseCost').textContent=ledger?.ready?money(combined):'—';$('expenseBilling').textContent=money(billing);$('expenseBalance').textContent=money(balance);
 const complete=items.every(x=>x.name.trim()&&Number.isSafeInteger(x.amount)&&x.amount>=0);
 const finalized=$('expenseFinal').checked;
 $('expenseProfitLabel').textContent=ledger?.closed||(finalized&&!ledger?.items?.length)?'अंतिम मुनाफा':'अभी तक का मुनाफा';
 $('expenseProfit').textContent=ledger?.ready&&(items.length||ledger.items.length||finalized||ledger.closed)&&complete&&balance>=0?money(billing-combined):'—';
}
function openExpenses(b){
 activeExpense=b;const report=expenseReport(b);$('expenseBooking').textContent=b.name+' · '+b.venueName+' · '+rangeLabel(b);
 $('expenseAgreed').textContent=money(b.amount);$('expenseRows').replaceChildren();for(const item of report.items)addExpenseRow(item);
 set('expenseExtra',b.extras||0);set('expenseReason',b.extraReason||'');$('expenseExtraDetails').open=!!b.extras;$('expenseFinal').checked=report.finalized;
 set('expenseCategory','Halwai');
 expenseFeedback();updateExpenseTotals();$('expenseModal').showModal();$('expenseModal').scrollTop=0;
}
function newExpense(){
 const name=V('expenseCategory'),custom=name==='Other';
 let row=$('expenseRows').lastElementChild;
 if(!row||row.dataset.draft!=='1'||row.querySelector('[data-expense-amount]').value!==''||row.querySelector('[data-expense-name]').value!==(custom?'':name)){
  row=addExpenseRow({name:custom?'':name,amount:''});
  if(!row)return;
  row.dataset.draft='1';
 }
 $('expenseFinal').checked=false;expenseFeedback();updateExpenseTotals();
 const input=row.querySelector(custom?'[data-expense-name]':'[data-expense-amount]');
 input.focus({preventScroll:true});row.scrollIntoView({block:'center'});
}
$('addExpense').onclick=newExpense;
$('expenseCategory').onchange=()=>{if(V('expenseCategory')==='Other')newExpense()};
$('expenseForm').addEventListener('invalid',e=>{
 if(e.target.closest('details'))e.target.closest('details').open=true;
 expenseFeedback('हर खर्च का नाम और रकम चेक करें। खाली लाइन को × से हटाएँ।',true);
},true);
$('expenseRows').onclick=e=>{if(e.target.hasAttribute('data-expense-remove')){e.target.closest('.expense-row').remove();$('expenseFinal').checked=false;updateExpenseTotals()}};
$('expenseRows').oninput=()=>{$('expenseFinal').checked=false;updateExpenseTotals()};
$('expenseExtra').oninput=()=>{$('expenseFinal').checked=false;updateExpenseTotals()};
$('expenseFinal').onchange=updateExpenseTotals;
$('closeExpense').onclick=()=>{if(!expenseSaving)$('expenseModal').close()};
$('expenseModal').oncancel=e=>{if(expenseSaving)e.preventDefault()};
$('expenseForm').onsubmit=async e=>{
 e.preventDefault();
 if(expenseSaving||!activeExpense||!owner||!user)return;
 const b=activeExpense,uid=user.uid,session=epoch;
 const items=expenseItems(),extras=N('expenseExtra'),reason=V('expenseReason'),finalized=$('expenseFinal').checked;
 const bad=items.findIndex(x=>!x.name.trim()||!Number.isSafeInteger(x.amount)||x.amount<0);
 if(bad>=0){
  expenseFeedback('खर्च का नाम और पूरी रकम भरें।',true);
  $('expenseRows').children[bad].querySelector(items[bad].name.trim()?'[data-expense-amount]':'[data-expense-name]').focus();return;
 }
 if(extras>0&&!reason.trim()){
  $('expenseExtraDetails').open=true;$('expenseReason').focus();expenseFeedback('एक्स्ट्रा बिल का कारण भरें।',true);return;
 }
 const controls=[...$('expenseForm').elements,$('closeExpense')].filter(el=>!el.disabled);
 expenseSaving=true;controls.forEach(el=>el.disabled=true);
 expenseFeedback('खर्च सेव हो रहा है…');
 let committed=false;
 try{
  const stamp=new Date().toISOString(),expected=expenseVersion(expenseUpdate(b,items,extras,reason,finalized,stamp));
  const initial=expenseVersion(b);
  if(initial===expected)throw Error('कोई नया बदलाव नहीं मिला। नया खर्च जोड़ने के लिए ＋ खर्च जोड़ें दबाएँ।');
  const ref=f.doc(db,'eventBookings',b.id);
  await f.runTransaction(db,async tx=>{
   const snap=await tx.get(ref),old=snap.data();
   if(!snap.exists()||session!==epoch||!owner||auth.currentUser?.uid!==uid)throw Error('बुकिंग या लॉगिन चेक करें।');
   if(expenseVersion(old)===expected)return;
   if((await tx.get(f.doc(db,'eventClosing',b.id))).data()?.closed)throw Error('पहले हिसाब Unlock करें।');
   if(expenseVersion(old)!==initial)throw Error('खर्च पहले ही बदल चुका है। डिटेल दोबारा खोलकर चेक करें।');
   const updated=expenseUpdate(old,items,extras,reason,finalized,stamp);
   const fields={...updated,updatedAt:f.serverTimestamp(),updatedBy:uid};
   tx.update(ref,fields);
   tx.set(f.doc(db,'eventStaffBookings',b.id),staffProjection({...old,...fields}));
  });
  committed=true;
  if(session!==epoch)return;
  expenseFeedback('सेव की गई एंट्री चेक हो रही है…');
  const snap=await f.getDocFromServer(ref);
  if(session!==epoch||!owner||auth.currentUser?.uid!==uid)return;
  const verified=snap.data();
  if(!snap.exists()||expenseVersion(verified)!==expected){
   expenseFeedback('सर्वर का हिसाब अलग है। दोबारा एंट्री न डालें। बुकिंग की डिटेल चेक करें।',true);return;
  }
  const fresh={...verified,id:b.id},index=rows.findIndex(x=>x.id===b.id);
  if(index>=0)rows[index]=fresh;
  const detail=rec(fresh);
  $('expenseModal').close();activeExpense=null;
  refreshBookings();
  $('booking29').dataset.id=b.id;
  $('bookingDetail29').innerHTML=detail;
  const costs=$('partyCost'),list=costs?.querySelector('details');
  if(list)list.open=true;
  const message=document.createElement('p');
  message.setAttribute('role','status');message.style.cssText='background:#e5f6ec;color:#116546;padding:12px;border-radius:10px;font-weight:700';
  message.textContent='✓ खर्च सेव हो गया · '+money(fresh.cost)+' इस फॉर्म में';
  const changed=expenseReport(fresh).items.filter((item,i)=>{
   const prev=expenseReport(b).items[i];return !prev||prev.name!==item.name||prev.amount!==item.amount;
  });
  if(changed.length===1)message.textContent+=' · '+changed[0].name+' '+money(changed[0].amount);
  message.style.overflowWrap='anywhere';
  if(costs)costs.before(message);else $('bookingDetail29').prepend(message);
  if(!$('booking29').open)$('booking29').showModal();
  message.scrollIntoView({block:'center'});
 }catch(err){
  if(session!==epoch)return;
  const msg=committed?'सेव की पुष्टि नहीं मिली। नई लाइन न जोड़ें। उसी फॉर्म में फिर Save दबाकर चेक करें।':
   err.code==='permission-denied'?'खर्च सेव करने की परमिशन नहीं मिली। Admin लॉगिन चेक करें।':err.message||'खर्च सेव नहीं हुआ।';
  if($('expenseModal').open)expenseFeedback(msg,true);else status(msg,true);
 }finally{expenseSaving=false;controls.forEach(el=>el.disabled=false)}
};

let paymentBooking=null,paymentSaving=false;
const quickAmounts=[...$('amountChoices').children];
const methodLabels={Cash:'कैश',UPI:'UPI','Bank Transfer':'बैंक',Other:'अन्य'};
for(const {value} of $('paymentMethod').options){
 const button=document.createElement('button');
 button.type='button';button.dataset.method=value;button.textContent=methodLabels[value]||value;
 button.onclick=()=>{if(!paymentSaving){set('paymentMethod',value);previewPayment()}};
 $('methodChoices').append(button);
}
$('paymentMethod').onchange=previewPayment;
for(const button of quickAmounts)button.onclick=()=>{
 if(paymentSaving||!paymentBooking)return;
 set('paymentAmount',button.dataset.amount||balance(paymentBooking));
 previewPayment();
};
function previewPayment(){
 const amount=N('paymentAmount'),due=balance(paymentBooking),valid=Number.isSafeInteger(amount)&&amount>0&&amount<=due;
 for(const button of quickAmounts){
  const preset=Number(button.dataset.amount||due);
  button.hidden=button.id!=='full45'&&preset>=due;
  button.disabled=paymentSaving;
  button.setAttribute('aria-pressed',valid&&amount===preset);
 }
 for(const button of $('methodChoices').children){
  button.disabled=paymentSaving;
  button.setAttribute('aria-pressed',button.dataset.method===V('paymentMethod'));
 }
 $('balance45').textContent=valid?'इस पेमेंट के बाद बकाया '+money(due-amount):V('paymentAmount')?'₹1 से '+money(due)+' तक पूरी रकम लिखें।':'ग्राहक से मिली रकम लिखें।';
 $('balance45').classList.toggle('error',!!V('paymentAmount')&&!valid);
 $('savePayment').disabled=paymentSaving||!valid;
 $('savePayment').textContent=paymentSaving?'सेव हो रहा है…':valid?money(amount)+' सेव करें':'पेमेंट सेव करें';
}
function openPayment(b){
 if(!user||paymentSaving||b.status==='cancelled'||balance(b)<=0)return;
 paymentBooking={...b};$('paymentForm').reset();set('paymentDate',today());$('paymentDate').max=today();$('paymentAmount').max=balance(b);
 $('paymentBooking').textContent=[b.name,b.venueName,period45(b),b.mobile].join(' · ');
 $('paymentBalance').textContent=money(balance(b));$('paymentFeedback').textContent='';
 previewPayment();$('paymentModal').showModal();$('paymentModal').scrollTop=0;
 if(!matchMedia('(max-width:699px), (pointer:coarse)').matches)$('paymentAmount').focus();
}
$('paymentAmount').oninput=previewPayment;
$('closePayment').onclick=()=>{if(!paymentSaving)$('paymentModal').close()};
$('paymentModal').oncancel=e=>{if(paymentSaving)e.preventDefault()};
function receipt(b,h,receiver){
 const text=receiptText(b,h,receiver),url=wa('91'+b.mobile,text);
 $('slip45').textContent=text;$('share45').hidden=!url;$('share45').href=url;$('copied45').textContent='';
 $('copy45').onclick=async()=>{try{await navigator.clipboard.writeText(text);$('copied45').textContent='रसीद कॉपी हो गई।'}catch{$('copied45').textContent='ऊपर की रसीद दबाकर कॉपी करें।'}};
 $('receipt45').showModal();
}
function refreshBookings(){
 if(!dataReady)return;
 if(currentPage==='home')renderHome();
 else{endWork?.refresh?.();if(currentPage==='records')renderRecords();if(currentPage==='calendar')renderCalendar()}
 if($('booking29').open){
  const b=rows.find(b=>b.id===$('booking29').dataset.id);
  if(b){
   const expanded=$('partyCost')?.querySelector('details')?.open;
   $('bookingDetail29').innerHTML=rec(b);
   const list=$('partyCost')?.querySelector('details');
   if(expanded&&list)list.open=true;
  }else $('booking29').close()
 }
}
$('paymentForm').onsubmit=async e=>{
 e.preventDefault();if(paymentSaving||!paymentBooking||!user)return;
 const shown=paymentBooking,id=shown.id,uid=user.uid,session=epoch,isOwner=owner,receiver=owner?'ऑफिस':teamRole.name;
 const amount=N('paymentAmount'),date=V('paymentDate'),method=V('paymentMethod');
 if(!Number.isSafeInteger(amount)||amount<=0||amount>balance(shown))return;
 paymentSaving=true;previewPayment();$('paymentFeedback').textContent='पेमेंट सेव हो रहा है…';
 const controls=['paymentAmount','paymentDate','paymentMethod','full45','qrShow','closePayment'];
 controls.forEach(k=>$(k).disabled=true);
 try{
  const entry=await f.runTransaction(db,async tx=>{
   const primary=f.doc(db,'eventBookings',id),projection=f.doc(db,'eventStaffBookings',id);
   const snap=await tx.get(isOwner?primary:projection);if(!snap.exists())throw Error('बुकिंग नहीं मिली।');
   const b=snap.data();
   if(session!==epoch||auth.currentUser?.uid!==uid||!sameBill(shown,b))throw Error('बुकिंग या बकाया बदल गया है। कोई पेमेंट सेव नहीं हुआ। बुकिंग दोबारा खोलें।');
   const entry=paymentEntry(b,{amount,date,method,uid}),stamp=f.serverTimestamp();
   const update={advance:entry.received,updatedAt:stamp,updatedBy:uid};
   if(isOwner&&(b.history||[]).length>=500)throw Error('पेमेंट हिस्ट्री की सीमा पूरी हो गई।');
   tx.update(primary,{...update,history:f.arrayUnion(entry)});
   tx.update(projection,update);
   return entry;
  });
  if(session!==epoch)return;
  $('paymentModal').close();paymentBooking=null;
  status('पेमेंट सेव हो गया।');
  const current=rows.find(x=>x.id===id);
  if(current&&sameBill(shown,current)){
   current.advance=entry.received;
   if(isOwner)current.history=[...(current.history||[]),entry];
  }
  try{receipt(shown,entry,receiver);refreshBookings()}catch{status('पेमेंट सेव हो गया। नई जानकारी के लिए पेज दोबारा खोलें।',true)}
 }catch(err){if(session===epoch)$('paymentFeedback').textContent=err.message||'पेमेंट सेव नहीं हुआ।'}
 finally{paymentSaving=false;controls.forEach(k=>$(k).disabled=false);if(paymentBooking)previewPayment()}
};
$('openProfile').onclick=()=>$('profile29').showModal();$('openNotice').onclick=()=>$('notice29').showModal();$('changePassword').onclick=()=>{$('profile29').close();$('passwordForm').reset();$('passwordFeedback').textContent='';$('passwordModal').showModal()};
$('closePassword').onclick=()=>{if(!$('savePassword').disabled)$('passwordModal').close()};
$('passwordModal').oncancel=e=>{if($('savePassword').disabled)e.preventDefault()};
$('passwordForm').onsubmit=async e=>{
 e.preventDefault();if(!auth.currentUser?.email||$('savePassword').disabled)return;
 const next=V('newPassword');if(next.length<8||next!==V('confirmPassword')){$('passwordFeedback').textContent='New passwords must match (8+ characters).';return}
 $('savePassword').disabled=true;$('passwordFeedback').textContent='Updating…';
 try{const account=auth.currentUser;await confirmPassword(account,EmailAuthProvider.credential(account.email,V('currentPassword')));await updatePassword(account,next);$('passwordForm').reset();$('passwordModal').close();status('Password updated.')}
 catch{$('passwordFeedback').textContent='Password not changed. Check current password and retry.'}
 finally{$('savePassword').disabled=false}
};

let resetTarget=null;
$('resetTeamPassword').onclick=()=>{
 if(!owner||!activeTeamId)return;
 resetTarget=activeTeamId;const member=teamRows.find(m=>m.id===resetTarget);
 $('resetPasswordForm').reset();$('resetPasswordFeedback').textContent='';$('resetMemberName').textContent=member?.name||'';$('resetPasswordModal').showModal();
};
$('closeResetPassword').onclick=()=>{if(!$('submitResetPassword').disabled)$('resetPasswordModal').close()};
$('resetPasswordModal').oncancel=e=>{if($('submitResetPassword').disabled)e.preventDefault()};
$('resetPasswordForm').onsubmit=async e=>{
 e.preventDefault();if(!owner||!resetTarget||$('submitResetPassword').disabled)return;
 $('submitResetPassword').disabled=true;$('resetPasswordFeedback').textContent='Updating…';
 try{
  const account=auth.currentUser;
  await confirmPassword(account,EmailAuthProvider.credential(account.email,V('ownerPassword')));
  const {getFunctions,httpsCallable}=await import('https://www.gstatic.com/firebasejs/12.6.0/firebase-functions.js');
  await httpsCallable(getFunctions(auth.app,'asia-south1'),'resetEventAgentPassword')({uid:resetTarget,password:V('resetNewPassword')});
  $('resetPasswordForm').reset();$('resetPasswordModal').close();teamFeedback('Password reset. Share the new password with the agent privately.');
 }catch{$('resetPasswordFeedback').textContent='Password reset unavailable. Check Owner password or contact support.'}
 finally{$('submitResetPassword').disabled=false}
};

// The form keeps its ISO input for validation and existing saved bookings.
const picker=document.createElement('dialog');
picker.id='venueDatePicker';
picker.setAttribute('aria-label','वेन्यू की उपलब्धता');
document.body.appendChild(picker);
let monthCursor;
function monthMarkup(year,month,venueId){
 const first=new Date(year,month-1,1).getDay(),last=new Date(year,month,0).getDate();
 const days=['रवि','सोम','मंगल','बुध','गुरु','शुक्र','शनि'].map(d=>'<small>'+d+'</small>');
 for(let i=0;i<first;i++)days.push('<span></span>');
 for(let n=1;n<=last;n++){
  const iso=[year,String(month).padStart(2,'0'),String(n).padStart(2,'0')].join('-');
  const busy=booked(slots,venueId,iso,'full');
  const other=slotKeys(venueId,iso,'full').some(k=>slots[k]?.booked&&(!editId||slots[k].bookingId!==editId));
  days.push('<button type="button" data-iso="'+iso+'" class="'+(busy?'taken':'open')+'" '+(other||(!editId&&iso<today())?'disabled':'')+'>'+n+'<small>'+(busy?'BOOK':'FREE')+'</small></button>');
 }
 return days.join('');
}
function paintPicker(){
 if(!picker.open)return;
 const v=venue(),year=monthCursor.getFullYear(),month=monthCursor.getMonth()+1;
 const ok=slotsReady&&v?.ready&&v.id!==OFFSITE_ID;
 picker.innerHTML='<header><strong>'+E(v?.name||'वेन्यू चुनें')+'</strong><button type="button" data-close aria-label="बंद करें">×</button></header><div class="shift"><button type="button" data-step="-1" aria-label="पिछला महीना">‹</button><b>'+monthCursor.toLocaleDateString('hi-IN',{month:'long',year:'numeric'})+'</b><button type="button" data-step="1" aria-label="अगला महीना">›</button></div>'+(ok?'<div class="venueGrid">'+monthMarkup(year,month,v.id)+'</div>':'<p>लाइव उपलब्धता नहीं मिली। वेन्यू और कनेक्शन जाँचें।</p>');
}
function openVenueDates(e){
 if(V('bVenue')===OFFSITE_ID)return;
 e.preventDefault();if(picker.open)return;
 const [year,month]=(V('bDate')||today()).split('-').map(Number);
 monthCursor=new Date(year,month-1,1);startSlots();picker.showModal();paintPicker();
}
$('bDate').addEventListener('click',openVenueDates);
$('bDate').addEventListener('keydown',e=>{if([' ','Enter','ArrowDown'].includes(e.key))openVenueDates(e)});
picker.onclick=e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.hasAttribute('data-close'))return picker.close();
 if(b.dataset.step){monthCursor.setMonth(monthCursor.getMonth()+Number(b.dataset.step));paintPicker();return}
 const iso=b.dataset.iso,v=venue();if(!iso||!slotsReady||!v?.ready)return;
 if(slotKeys(v.id,iso,'full').some(k=>slots[k]?.booked&&(!editId||slots[k].bookingId!==editId)))return paintPicker();
 set('bDate',iso);picker.close();$('bDate').dispatchEvent(new Event('change',{bubbles:true}));
};

async function companyQR(){
 const dlg=$('qrCompany'),ref=f.doc(db,'eventConfig','upi'),who=user.uid;
 $('qrOutput').replaceChildren();$('qrEdit').hidden=!owner;$('qrEdit').style.display=owner?'block':'none';$('qrNotice').textContent='…';$('qrName').value='';$('qrHeading').textContent='';$('qrVpa').value='';dlg.showModal();
 try{
 const cfg=(await f.getDocFromServer(ref)).data()||{},vpa=cfg.vpa||'',label=cfg.payee||'Mirzapur Catering';
 if(user?.uid!==who||!dlg.open)return;
 $('qrName').value=cfg.payee||'';$('qrHeading').textContent=vpa?label:'';$('qrVpa').value=vpa;
 $('qrNotice').textContent=vpa?vpa+' • पेमेंट से पहले नाम जाँचें':'कंपनी UPI ID सेट नहीं है';
 if(vpa){const qr=window.qrcode(0,'M');const amount=N('paymentAmount');
 const addAmount=$('paymentModal').open&&paymentBooking&&Number.isSafeInteger(amount)&&amount>0&&amount<=balance(paymentBooking);
 if(addAmount)$('qrNotice').textContent=money(amount)+' · '+vpa+' • पैसे मिलने पर ही सेव करें।';
 qr.addData('upi://pay?pa='+encodeURIComponent(vpa)+'&pn='+encodeURIComponent(label)+(addAmount?'&am='+amount.toFixed(2):'')+'&cu=INR');qr.make();$('qrOutput').innerHTML=qr.createSvgTag({scalable:true});}
 }catch{$('qrNotice').textContent='QR लोड नहीं हुआ। फिर कोशिश करें।'}
}
$('qrShow').onclick=()=>{set('paymentMethod','UPI');previewPayment();companyQR()};$('qrHome').onclick=companyQR;
$('qrSave').onclick=async()=>{
 const vpa=V('qrVpa').trim(),payee=V('qrName').trim();if(!owner)return;if(!payee||payee.length>80)return $('qrNotice').textContent='भुगतान पाने वाले का नाम डालें';
 if(!/^[A-Za-z0-9._-]{2,80}@[A-Za-z0-9.-]{2,40}$/.test(vpa))return $('qrNotice').textContent='सही UPI ID डालें';
 if(!confirm(payee+' • '+vpa+' सही है?'))return;
 try{await f.setDoc(f.doc(db,'eventConfig','upi'),{vpa,payee});$('qrCompany').close();await companyQR()}catch{$('qrNotice').textContent='सेव नहीं हुआ'}
};
$('qrClose').onclick=()=>$('qrCompany').close();

let stopDesk=()=>{};
function watchDesk(uid,isOwner,session){
 stopDesk();
 const desk=document.createElement('aside');desk.setAttribute('role','status');desk.hidden=true;
 desk.style.cssText='border-radius:12px;background:#fff1d8;padding:12px;color:#71223b;font-weight:600;margin:8px 0';
 $('desk29').append(desk);
 function show(msg){if(session!==epoch)return;desk.textContent=msg;desk.hidden=false;$('latestNotice29').textContent=msg;}
 const bookings=f.collection(db,isOwner?'eventBookings':'eventStaffBookings');
 const prep=f.collection(db,'eventPrep');
 let first=true,initial=true;
 const amounts=new Map(),tasks=new Map();
 const off=f.onSnapshot(bookings,{includeMetadataChanges:true},s=>{
 if(session!==epoch||s.metadata.fromCache||s.metadata.hasPendingWrites)return;
 rows=s.docs.map(d=>({...d.data(),id:d.id}));
 refreshBookings();
 for(const d of s.docs||[]){const b=d.data();
 if(!first&&!amounts.has(d.id))show('नई बुकिंग • '+b.venueName+' • '+b.date+' · रिकॉर्ड देखें');
 if(!first&&isOwner&&amounts.has(d.id)&&amounts.get(d.id)<b.advance)show('पेमेंट मिला • '+b.venueName+' • '+money(b.advance-amounts.get(d.id)));
 amounts.set(d.id,b.advance)}
 first=false;
 },()=>{if(session===epoch)show('नई बुकिंग अपने आप अपडेट नहीं हो रही हैं। पेज दोबारा खोलें।')});
 const offPrep=f.onSnapshot(isOwner?prep:f.query(prep,f.where('members','array-contains',uid)),s=>{
 if(session!==epoch||s.metadata.fromCache)return;
 const due=rows.filter(b=>b.status==='confirmed'&&Date.parse(b.date)-Date.parse(today())<=86400000);
 let late=false,near=false;
 for(const doc of s.docs||[])for(const [k,t] of Object.entries(doc.data().tasks||{})){
 if(!isOwner&&t.uid!==uid)continue;
 const id=doc.id+'/'+k,prev=tasks.get(id);
 if(!initial&&!isOwner&&!prev)show('नया काम मिला है • मेरे काम देखें');
 if(isOwner&&prev==='pending'&&t.state==='working')show(t.name+' ने '+t.title+' स्वीकार किया');
 if(isOwner&&prev&&prev!=='done'&&t.state==='done')show('टीम ने काम पूरा किया • पार्टी की तैयारी देखें');
 tasks.set(id,t.state);
 const b=due.find(x=>x.id===doc.id);
 if(b&&t.state!=='done'){if(b.date<today())late=true;else near=true}
 }
 if(initial&&(near||late))show(late?'पार्टी की तारीख बीत गई • बाकी काम जाँचें':'आज या कल की पार्टी में काम बाकी हैं');
 initial=false;
 },()=>{});
 stopDesk=()=>{off();offPrep();desk.remove()};
}

let clearDuty=()=>{};
function setupDuty(uid,session){
 clearDuty();
 const button=$('dutyBell'),note=$('bellState'),testButton=$('backgroundTest31'),testNote=$('backgroundState31');if(!button)return;
 button.disabled=false;if(testButton)testButton.disabled=false;
 dutyVoice30=startDutyVoice({uid,owner,button:$('voiceTest30'),off:$('voiceOff30'),status:$('voiceState30'),indicator:$('noticeCount30')});
 const key='duty-27-'+uid,local='duty-local-'+uid;
 let stop,active=true;
 const refresh=()=>button.textContent=(localStorage.getItem(key))?'🔕 काम की सूचनाएँ बंद करें':'🔔 काम की सूचनाएँ चालू करें';
 async function set(enabled,auto=false,test=false){
  if(button.disabled)return;button.disabled=true;if(testButton)testButton.disabled=true;if(test&&testNote)testNote.textContent='टेस्ट तैयार हो रहा है…';let stage='अनुमति';note.textContent='सूचना की जाँच हो रही है…';
  try{
   if(!('Notification'in window)||!('serviceWorker'in navigator))throw Error();
   if(enabled&&Notification.permission!=='granted'&&(auto||await Notification.requestPermission()!=='granted'))throw Error();
   if(enabled)localStorage.setItem(local,'1');else localStorage.removeItem(local);
   stage='ब्राउज़र';const sdk=await import('https://www.gstatic.com/firebasejs/12.6.0/firebase-messaging.js');
   const fn=await import('https://www.gstatic.com/firebasejs/12.6.0/firebase-functions.js');
   const sw=await navigator.serviceWorker.register('/team-notify.js',{scope:'/team-notices/'});
   if(!sw.active){
    const worker=sw.installing||sw.waiting;
    if(worker)await new Promise((ok,fail)=>{const timer=setTimeout(fail,12000);function check(){if(worker.state==='activated'){clearTimeout(timer);ok()}}worker.addEventListener('statechange',check);check()});
   }
   stage='फोन पंजीकरण';const m=sdk.getMessaging(auth.app);
   const token=await sdk.getToken(m,{serviceWorkerRegistration:sw,vapidKey:'BF-pdxjWaJkFR7EU5tLTJAYIxa57_4lzE8p_aZm3mhAvxNjIuYP99jmW3_0CLc8QYgbaAntduFLXsCBi9L37BII'});
   if(!active||session!==epoch)return;
   stage='सर्वर';const result=await fn.httpsCallable(fn.getFunctions(auth.app,'asia-south1'),'eventDutyDevice')({token,platform:'web',enabled,...(test?{test:true}:{})});
   if(!active)return;
   stop?.();
   if(enabled){
    localStorage.removeItem(local);localStorage.setItem(key,'1');
    stop=sdk.onMessage(m,p=>{if(p.data?.uid===uid&&active){note.textContent=p.data.text;$('latestNotice29').textContent=p.data.text;if(document.visibilityState==='visible'&&Notification.permission==='granted')sw.showNotification('Mirzapur Catering',{body:p.data.text,tag:'team-'+p.data.kind,renotify:true,data:{mhsLocalPath:'/event-admin.html'}}).catch(()=>{});}});
   }else localStorage.removeItem(key);
   note.textContent=enabled?'सूचनाएँ चालू हैं':'सूचनाएँ बंद हैं';refresh();
   if(testNote){
    if(test) testNote.textContent=result.data?.testScheduled?'टेस्ट तैयार है। अब वेबसाइट से बाहर निकलें और 1–2 मिनट देखें।':'सर्वर वाला नया टेस्ट अभी लाइव नहीं है।';
    else if(enabled&&result.data?.testResult==='sent')testNote.textContent='पिछला टेस्ट सर्वर ने भेजा। फोन पर पहुँचा या नहीं, जाँचें।';
    else if(enabled&&['failed','expired','inactive'].includes(result.data?.testResult))testNote.textContent='पिछला टेस्ट सर्वर से नहीं भेजा जा सका। फिर कोशिश करें।';
    else if(!enabled)testNote.textContent='';
   }
  }catch(e){if(active){
    if(enabled&&!test){localStorage.removeItem(key);refresh();button.textContent='🔔 फिर कोशिश करें'}
    if(test&&testNote)testNote.textContent=e?.code==='functions/resource-exhausted'?'अगला टेस्ट एक मिनट बाद भेजें।':'टेस्ट नहीं भेजा गया। अनुमति और इंटरनेट जाँचें।';
    note.textContent=window.Notification?.permission==='denied'?'ब्राउज़र की साइट सेटिंग में सूचनाएँ चालू करें।':stage==='अनुमति'?'इस लिंक को Chrome में खोलकर सूचना की अनुमति दें।':stage+' में दिक्कत · '+(e?.code||e?.name||'नेटवर्क जाँचें')+' · '+(enabled?'पुश चालू नहीं हुआ':'बंद होने की पुष्टि बाकी है');
   }}
  finally{if(active){button.disabled=false;if(testButton)testButton.disabled=false}}
 }
 refresh();button.onclick=()=>set(!localStorage.getItem(key));if(testButton)testButton.onclick=()=>set(true,false,true);if(localStorage.getItem(key)||localStorage.getItem(local))set(true,true);
 clearDuty=()=>{active=false;stop?.();dutyVoice30?.dispose();dutyVoice30=null;note.textContent='';$('latestNotice29').textContent='';button.onclick=null;if(testButton)testButton.onclick=null;if(testNote)testNote.textContent=''};
}


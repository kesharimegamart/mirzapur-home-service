import {mobileOf,phonePanel,rememberPhone,wirePhone} from './emi-agent-phone.mjs?v=17.3';
import {presetChoices,printFields,suggestions,readPlan} from './emi-service.mjs?v=17.1';
import {compactCustomerId,customerEntries,matchingCustomers,customerPickerMarkup,mountCustomerPicker} from './emi-customer-picker.mjs?v=6';
import {C,DAYS,money,paise,rupees,product,flatQuote,minimumAdvance,contractQuote,due,day,dateLabel,reference} from './emi-model.mjs?v=16';
import * as api from './emi-data.mjs?v=16';
import {installmentLedger,paymentOptions,paymentAllocation,receiptTime,monthKey,monthLabel} from './emi-ledger.mjs?v=15';
import {receivedBy,receiverLabel,calendarMarkup,wireCalendar,receiptMarkup,receiptText,whatsappUrl,receiptFile,downloadFile,printDocument,receiptTable,monthShift,stamp} from './emi-views.mjs?v=16office';
import {agreementCode,agreementData,printAgreement,deliveryAddress,deliveryAccountId,isoDay} from './emi-agreement.mjs?v=17.2';
import {DEMANDS,DEMAND_STATES as DS,demandOffer,estimateFromRecord} from './emi-demand-model.mjs?v=emi4';
import {onAuthStateChanged,getAuth,setPersistence,browserSessionPersistence,signOut,signInWithEmailAndPassword} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import {getApps,initializeApp} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {getFirestore,onSnapshot,collection,query,where,doc,setDoc,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
import {getFunctions,httpsCallable} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-functions.js';
import {enableAppCheck} from './app-check.js';
const role=document.body.dataset.role,$=id=>document.getElementById(id),V=$('view'),nav=$('nav'),modal=$('modal');
const {auth:baseAuth,db:baseDb}=await import('./firebase-config.js');
let auth=baseAuth,db=baseDb;
if(role==='admin'){({auth,db}=await import('./company-session.js'));}
if(role==='staff'){const app=getApps().find(a=>a.name==='mhs-staff')||initializeApp(baseAuth.app.options,'mhs-staff');enableAppCheck(app);auth=getAuth(app);db=getFirestore(app);await setPersistence(auth,browserSessionPersistence);}
const rpc=async(name,data={})=>(await httpsCallable(getFunctions(auth.app,'asia-south1'),name)(data)).data;
const token=()=>crypto.randomUUID();
let staffV4=false,catalogOffline=false,officeV6=false;
async function readCatalog(){
 for(let attempt=0;attempt<3;attempt++){
  try{return await api.list(db,C.catalog,'active',true)}catch(e){
   if(e.code==='permission-denied'||attempt===2)return null;
   await new Promise(resolve=>setTimeout(resolve,500*(attempt+1)));
  }
 }
}
const choices=['सिलाई मशीन','फ्रिज','इन्वर्टर','वॉटर प्यूरीफायर'];
function requestChoices(q='',budget='all'){
 const items=suggestions(choices,q,budget);
 const heading=catalogOffline?'सामान की सूची नहीं खुली':budget!=='all'?'इस बजट में कोई रेट उपलब्ध नहीं':items.length?'कीमत की जानकारी माँगें':'इस नाम का सामान नहीं मिला';
 return '<section class="em-card em-options"><h3>'+heading+'</h3><p>ऑफिस से कीमत और उपलब्धता की पुष्टि करें। अपनी कीमत से भी किस्त निकाल सकते हैं।</p><div>'+items.map(x=>'<a href="installment-request.html?item='+encodeURIComponent(x)+'">'+h(x)+' ›</a>').join('')+'</div><a class="em-btn light wide" href="installment-request.html#installment-request">अपनी पसंद की रिक्वेस्ट भेजें</a>'+btn('सूची फिर देखें','reloadCatalog','outline wide')+'</section>';
}
async function checkLegacyUtr(raw,claimId){
 const code=reference(raw);
 if(receipts.some(r=>r.reference&&String(r.reference).replace(/[\s-]/g,'').toUpperCase()===code))throw Error('इस बैंक रेफरेंस की रसीद पहले बन चुकी है।');
 if(claims.some(c=>c.id!==claimId&&c.status==='pending'&&String(c.reference).replace(/[\s-]/g,'').toUpperCase()===code))throw Error('इस भुगतान की सूचना पहले मिली है। UPI जाँच खोलें।');
 await api.checkOffice(db,code);
}

const unavailable=e=>['functions/not-found','not-found','functions/unimplemented','unimplemented','functions/internal','functions/unavailable'].includes(e?.code);
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(label,id,cls='')=>'<button type="button" class="em-btn '+cls+'" id="'+id+'">'+label+'</button>';
const field=(label,id,type='text',value='',extra='')=>'<label class="em-field"><span>'+label+'</span><input id="'+id+'" type="'+type+'" value="'+h(value)+'" '+extra+'></label>';
const select=(label,id,opts,value='')=>'<label class="em-field"><span>'+label+'</span><select id="'+id+'">'+opts.map(([v,t])=>'<option value="'+h(v)+'" '+(v===value?'selected':'')+'>'+h(t)+'</option>').join('')+'</select></label>';
const row=(a,b)=>'<div class="em-detail"><span>'+h(a)+'</span><b>'+h(b)+'</b></div>';
const photo=(p,cls='em-photo')=>p.photo&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.photo)?'<img class="'+cls+'" src="'+h(p.photo)+'" alt="'+h(p.name)+'" loading="lazy">':'';
const ts=v=>v?.toDate?.().toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})||'—';
const status=(s='')=>{$('status').textContent=s;};
const err=e=>e?.code==='permission-denied'?'Firebase में इस सेक्शन की अनुमति उपलब्ध नहीं है, या आपका लॉगिन सही नहीं है।':e?.message||'कनेक्शन नहीं हो पाया।';
const card=(content)=>'<section class="em-card">'+content+'</section>';
const empty=(s)=>'<p class="em-empty">'+h(s)+'</p>';
let navRun=0,openId='',directoryReady=false,catalogReady=false,accountReady=false,customerWatching=false,resumePlan=null;
const setView=html=>{openId='';V.innerHTML=html;nav.hidden=!!$('teamLogin');status();};
const showError=e=>{status(err(e));};
let user=null,profile=null,tab=role==='customer'?(['account','profile','statements'].includes(new URLSearchParams(location.search).get('tab'))?new URLSearchParams(location.search).get('tab'):'shop'):(role==='admin'&&new URLSearchParams(location.search).get('tab')==='demands'?'demands':'overview'),generation=0,working=false;
let products=[],accounts=[],applications=[],receipts=[],claims=[],customers=[],staff=[],costs=[],accountCosts=[],cash=[],handovers=[],demands=[],shared=[],todayReceipts=[],customerLabels=[];
const names={'pending':'जाँच बाकी','approved':'स्वीकृत','rejected':'अस्वीकृत','verified':'सत्यापित'};
function requireUser(){if(!user||!profile)throw Error('पहले सही Customer / Team अकाउंट से लॉगिन करें।');}
function busy(fn){return async()=>{if(working)return;working=true;for(const b of document.querySelectorAll('button'))b.disabled=true;try{await fn();}catch(e){if(modal.open&&$('modalError'))$('modalError').textContent=err(e);else showError(e);}finally{working=false;for(const b of document.querySelectorAll('button'))b.disabled=b.hasAttribute('data-no-cash');}}}
function dialog(title,body,submit,label='सेव करें',fullScreen=false){
 modal.classList.toggle('em-fullscreen',fullScreen);
 modal.innerHTML='<div class="em-row em-modal-header"><h2 id="modalTitle">'+h(title)+'</h2><button type="button" id="dismiss" class="em-btn outline em-compact" aria-label="बंद करें">बंद</button></div><form id="modalForm"><div class="em-modal-body">'+body+'</div><div class="em-modal-footer"><p id="modalError" class="em-error" role="alert"></p><button class="em-btn wide" type="submit">'+h(label)+'</button></div></form>';modal.setAttribute('aria-labelledby','modalTitle');
 $('dismiss').onclick=()=>modal.close();$('modalForm').onsubmit=e=>{e.preventDefault();busy(submit)();};if(!modal.open)modal.showModal();
}
function bind(id,fn){const b=$(id);if(b)b.onclick=fn;}
function navigation(){
 if(role==='customer'){const links=[['shop','▤','सामान'],['account','₹','मेरी किस्तें'],['statements','▧','स्टेटमेंट'],['profile','♙','प्रोफाइल']];nav.innerHTML='<a href="installment-request.html"><span>⌂</span>होम</a>'+links.map(([k,i,l])=>'<button class="'+(tab===k?'selected':'')+'" id="nav-'+k+'"><span>'+i+'</span>'+l+'</button>').join('');for(const [k] of links)bind('nav-'+k,()=>go(k));}
 else {const links=role==='admin'?[['overview','▦','डैशबोर्ड'],['catalog','▣','सामान'],['applications','▤','आवेदन'],['accounts','₹','खाते'],['clients','♙','ग्राहक'],['cash','▣','टीम']]:[['overview','▦','वसूली'],['cash','₹','मेरा हिसाब'],['receipts','▤','रसीद'],['profile','♙','प्रोफाइल']];nav.innerHTML=links.map(([k,i,l])=>'<button id="nav-'+k+'" class="'+(tab===k||tab==='demands'&&k==='applications'?'selected':'')+'"><span>'+i+'</span>'+l+'</button>').join('');for(const [k] of links)bind('nav-'+k,()=>go(k));}
}
async function go(t){
 if(working)return;
 const g=generation,run=++navRun;
 try {
  if(profile&&role==='staff'&&(t==='cash'||t==='overview')){await refresh(t);return}
  if(profile&&role==='admin'&&['applications','clients','demands','catalog','cash'].includes(t)){
   status('सूची खुल रही है…');
   if(t==='cash'){await refresh(t);return}
   await loadExtras(t,true);
  }
  if(role==='customer'&&(t==='shop'&&!catalogReady||profile&&!accountReady&&['account','statements'].includes(t)))await reload(t);
  if(g!==generation||run!==navRun)return;
  tab=t;navigation();await render();V.closest('main').scrollTop=0;
 }catch(e){showError(e)}
}
async function loadExtras(t,force=false){
 const g=generation;
 const directory=['clients','applications','demands','delivery'].includes(t);
 const catalog=['catalog','delivery','applications'].includes(t);
 await Promise.all([
  directory&&(!directoryReady||force)&&api.list(db,'customers').then(rows=>{if(g===generation){customers=rows;directoryReady=true}}),
  catalog&&(!catalogReady||force)&&Promise.all([api.list(db,C.catalog),api.list(db,C.costs)]).then(([p,c])=>{if(g===generation){products=p;costs=c;catalogReady=true}})
 ]);
}
function launchDelivery(d=null,initial=''){
 const g=generation;
 return busy(async()=>{status('ग्राहक और सामान खुल रहे हैं…');await loadExtras('delivery',true);if(g===generation){status();directDelivery(d,initial)}})();
}
async function loadProfile(u){if(!u)return null;const p=await api.get(db,role==='admin'?'admins':role==='staff'?'staff':'customers',u.uid);return p&&(role==='admin'?p.active===true:role==='staff'?p.status==='active':(p.accountStatus||'active')==='active')?p:null;}
async function reload(target=tab){const g=generation; if(role==='customer'){
   if(target==='shop'){
    const pub=await readCatalog();if(g!==generation)return;catalogOffline=pub===null;products=pub||[];catalogReady=pub!==null;return;
   }
   if(user&&profile){const [a,b,r,c,d,label]=await Promise.all([api.list(db,C.accounts,'customerUid',user.uid),api.list(db,C.applications,'customerUid',user.uid),api.list(db,C.receipts,'customerUid',user.uid),api.list(db,C.claims,'customerUid',user.uid),api.list(db,DEMANDS,'customerUid',user.uid),api.get(db,'accountLabels',user.uid).catch(()=>null)]);if(g!==generation)return;accounts=a;applications=b;receipts=r;claims=c;demands=d;customerLabels=label?[label]:[];accountReady=true;if(!customerWatching){customerWatching=true;watchCustomer(user.uid,g)}}
 } else if(profile&&role==='admin'){
   const features=rpc('emiAgentLimitV5',{staffUid:user.uid,action:'features'}).catch(()=>null);
   const result=await Promise.all([api.list(db,C.accounts),api.list(db,C.applications),api.list(db,C.receipts),api.list(db,C.claims),api.list(db,'staff'),api.list(db,C.accountCosts),api.list(db,C.cash),api.list(db,C.handover),api.list(db,DEMANDS),api.list(db,'accountLabels').catch(()=>[]),loadExtras(target,target==='catalog')]);
   if(g!==generation)return;
   [accounts,applications,receipts,claims,staff,accountCosts,cash,handovers,demands,customerLabels]=result;
   void features.then(cap=>{if(g===generation&&cap){officeV6=cap.officeV6===true;if(officeV6)queueSync(g)}});
 } else if(profile&&role==='staff'){
   const result=await Promise.all([(async()=>{try{const result=await rpc('emiSharedListV4');staffV4=true;return result;}catch(e){if(!unavailable(e))throw e;staffV4=false;return rpc('emiSharedListV3');}})(),api.get(db,C.cash,user.uid),api.list(db,C.handover,'staffUid',user.uid)]);
   if(g!==generation)return;shared=result[0].rows;todayReceipts=result[0].today;cash=result[1]?[result[1]]:[];handovers=result[2];
 }}
async function refresh(t=tab){const g=generation;modal.close();await reload(t);if(g!==generation)return;tab=t;navigation();await render();}
function loginPrompt(){if(role==='customer'){const dest=tab==='profile'?'emi-profile':'emi-account';return card('<h2>अपना किस्त खाता खोलें</h2><a class="em-btn wide" href="customer-account.html?from='+dest+'">लॉगिन करें</a><a class="em-btn outline wide" style="margin-top:9px" href="register.html?from='+dest+'">नई Customer ID</a>');}return card('<div class="login-crest"><span>₹</span><div><small>MIRZAPUR · किस्त सेवा</small><h2>'+(role==='admin'?'एडमिन लॉगिन':'एजेंट लॉगिन')+'</h2></div></div><form id="teamLogin">'+field(role==='admin'?'ईमेल':'मोबाइल नंबर','loginId',role==='admin'?'email':'tel','','required autocomplete="username" '+(role==='staff'?'pattern="[6-9][0-9]{9}" maxlength="10"':''))+field('पासवर्ड','loginPassword','password','','required autocomplete="current-password"')+'<button class="em-btn wide" type="submit">लॉगिन करें  ›</button></form>'+(role==='staff'&&!user?phonePanel(null):'')+'<p class="login-foot"><a href="'+(role==='staff'?'installment-admin':'installment-staff')+'.html">'+(role==='staff'?'एडमिन':'एजेंट')+' लॉगिन खोलें  ›</a></p>');}
function wireLogin(){
 if(role==='staff'&&!user)wirePhone(auth,null,loadProfile);
 const f=$('teamLogin');if(f)f.onsubmit=e=>{e.preventDefault();busy(async()=>{const email=$('loginId').value.trim()+(role==='staff'?'@staff.mhs.invalid':'');const b=f.querySelector('[type=submit]');b.textContent='लॉगिन हो रहा है…';status();
 try{await signInWithEmailAndPassword(auth,email,$('loginPassword').value)}
 catch(e){b.textContent='लॉगिन करें  ›';throw Error(e.code==='auth/network-request-failed'?'नेटवर्क नहीं मिला। फिर कोशिश करें।':e.code==='auth/too-many-requests'?'कुछ देर बाद फिर कोशिश करें।':'लॉगिन नहीं हुआ। अपनी आईडी और पासवर्ड जाँचें।')}})()};}
function header(){const b=$('logout');if(b){b.hidden=!profile;b.onclick=busy(async()=>{await signOut(auth);location.replace(role==='customer'?'installment-request.html':location.pathname);});}}
const terms=()=>'<details class="em-terms"><summary>नियम एवं शर्तें</summary><p>20% न्यूनतम एडवांस। शेष नकद कीमत पर 3% प्रति माह फ्लैट अतिरिक्त शुल्क (3/4/6 महीने के लिए 9/12/18%)। महीने की गणना 30 दिन से; दैनिक किस्त पूरे रुपये में ऊपर राउंड होती है, अंतिम किस्त बची रकम के बराबर। सेवा केवल सामान की किस्त बिक्री है, नकद ऋण नहीं। अंतिम कीमत, उपलब्धता और शर्तें लिखित समझौते में पुष्टि होंगी।</p></details>';
const quoteAvailable=p=>{try{flatQuote(p.cash,180);return true;}catch{return false;}};
function shop(){
 setView('<section class="em-hero"><div><h1>आसान किस्तों पर सामान</h1><p>3, 4 या 6 महीने · अपनी जरूरत चुनें</p></div></section><a class="em-btn wide" style="margin-top:12px" href="installment-request.html#installment-request">अपनी पसंद का सामान मांगें · किस्त निकालें</a><h2>रोज़ का बजट</h2><div class="em-control" id="budgets">'+[['all','सभी'],['30','₹30'],['50','₹50'],['100','₹100']].map(([v,n])=>'<button class="em-chip '+(v==='all'?'selected':'')+'" data-budget="'+v+'">'+n+'</button>').join('')+'</div>'+field('सामान खोजें','search','search','','placeholder="नाम या मॉडल"')+'<h2>सभी सामान</h2><div id="products" class="em-grid"></div>');
 let budget='all';const draw=()=>{const q=$('search').value.trim().toLowerCase();const matches=products.filter(p=>p.active&&quoteAvailable(p)&&(!q||(p.name+' '+p.model).toLowerCase().includes(q))&&(budget==='all'||flatQuote(p.cash,180).regular<=Number(budget)*100));$('products').innerHTML=matches.map(p=>{const s=flatQuote(p.cash,180);return '<button class="em-product" data-product="'+h(p.id)+'">'+photo(p,'')+'<div class="info"><strong>'+h(p.name)+'</strong><div class="em-price">'+money(s.regular)+' / दिन</div><div class="em-muted">एडवांस '+money(minimumAdvance(p.cash))+' · कुल '+money(s.total)+'</div><div class="em-muted">नकद '+money(p.cash)+'</div></div></button>';}).join('')||(products.some(p=>p.active&&quoteAvailable(p))?empty('इस खोज या बजट में कोई सामान नहीं मिला।'):requestChoices(q,budget));bind('reloadCatalog',busy(async()=>{const g=generation,p=await readCatalog();if(g!==generation||!$('products'))return;catalogOffline=p===null;products=p||[];draw();}));for(const b of $('products').querySelectorAll('[data-product]'))b.onclick=()=>calculator(products.find(p=>p.id===b.dataset.product));};
 for(const b of $('budgets').querySelectorAll('button'))b.onclick=()=>{budget=b.dataset.budget;for(const c of $('budgets').querySelectorAll('button'))c.classList.toggle('selected',c===b);draw();};$('search').oninput=draw;draw();
}
const docs=['मास्क्ड आधार / अन्य मान्य पहचान की कॉपी','एक भरा हुआ सिक्योरिटी चेक','दो फोटो','एग्रीमेंट पर हस्ताक्षर'];
function calculator(p,resume=null){if(!p)return;let days=resume?.days||180;setView(btn('‹ सभी सामान','backShop','light')+'<h2>'+h(p.name)+'</h2>'+photo(p)+card('<p class="em-muted">'+h(p.model)+' '+h(p.warranty)+'</p>'+row('नकद कीमत',money(p.cash))+field('एडवांस ₹ (न्यूनतम 20%)','advance','number',rupees(minimumAdvance(p.cash)),'min="'+rupees(minimumAdvance(p.cash))+'" step="1"')+'<div class="em-control" id="durations">'+DAYS.map(d=>'<button class="em-chip '+(d===days?'selected':'')+'" data-days="'+d+'">'+d/30+' महीने</button>').join('')+'</div><div id="calculated"></div>')+card('<h3>साथ में लाएं</h3><div class="em-docs">'+docs.map(d=>'<div>✓ '+h(d)+'</div>').join('')+'</div>'));bind('backShop',shop);if(resume)$('advance').value=rupees(resume.advance);
 function calc(){let q;try{q=flatQuote(p.cash,days,paise($('advance').value));}catch(e){$('calculated').innerHTML='<p class="em-error">'+h(e.message)+'</p>';return;}$('calculated').innerHTML='<div class="em-summary"><span>रोज की किस्त</span><strong>'+money(q.regular)+'</strong><div class="em-muted">'+q.count+' किस्तें · अंतिम किस्त '+money(q.last)+'</div></div>'+row('कुल कीमत (एडवांस सहित)',money(q.total))+row('बाकी भुगतान',money(q.remaining))+row('अतिरिक्त शुल्क',money(q.extra))+terms()+btn('आवेदन करें','apply','wide gold');bind('apply',()=>applicationForm(p,q));}
 $('advance').oninput=calc;for(const b of $('durations').querySelectorAll('button'))b.onclick=()=>{days=+b.dataset.days;for(const c of $('durations').querySelectorAll('button'))c.classList.toggle('selected',b===c);calc();};calc();
}
function applicationForm(p,q){if(!profile){dialog('Customer Login','<p>आवेदन करने के लिए अपना मौजूदा Customer Account खोलें। लॉगिन के बाद इसी प्लान की कीमत फिर जाँचें।</p><a class="em-btn wide" href="customer-account.html?from=emi-account">लॉगिन करें</a><a class="em-btn outline wide" style="margin-top:9px" href="register.html?from=emi-account">नई ID बनाएं</a>',async()=>{modal.close()},'वापस');for(const link of modal.querySelectorAll('a'))link.onclick=()=>{try{sessionStorage.setItem('mhs:emi:plan',JSON.stringify({id:p.id,days:q.days,advance:q.advance,at:Date.now()}));}catch{}};return;}
 dialog('आवेदन करें',row('सामान',p.name)+row('कुल कीमत',money(q.total))+row('डाउन पेमेंट',money(q.advance))+row('रोज की किस्त',money(q.regular))+field('व्यवसाय / रोजगार','job','text','','required maxlength="120"')+field('डिलीवरी पता (यदि प्रोफाइल से अलग)','address','text','','maxlength="500"')+row('अतिरिक्त शुल्क',money(q.extra))+terms()+'<label class="em-docs"><span><input type="checkbox" required> मैंने कीमत और शर्तें देख ली हैं।</span></label><p class="em-muted">आवेदन भेजने से खरीद या भुगतान पक्का नहीं होगा।</p>',async()=>{requireUser();await api.applyFor(db,auth,user.uid,p.id,q.days,q.advance,$('job').value,$('address').value,q.total);await refresh('account');status('आवेदन भेज दिया गया है।');},'आवेदन भेजें');
}
function accountCard(a){const d=due(a),done=d.balance===0;return card((role==='admin'?'<div class="em-account-person"><div><strong>'+h(a.customerName)+'</strong><small>'+h(a.customerMobile||'')+'</small></div>'+(customerCode(a.customerUid)?'<span class="customer-id">'+h(customerCode(a.customerUid))+'</span>':'')+'</div>':'')+'<div class="em-row"><h3>'+h(a.productName)+'</h3><span class="em-pill '+(done?'':'pending')+'">'+(done?'पूरा भुगतान':'सक्रिय')+'</span></div><div class="em-balance"><div class="em-kpi">कुल जमा<strong>'+money(a.paid)+'</strong></div><div class="em-kpi warn">बाकी रकम<strong>'+money(d.balance)+'</strong></div></div><div class="em-progress"><span style="width:'+Math.min(100,a.paid/a.total*100)+'%"></span></div>'+row('किस्तें पूरी',d.completed+' / '+d.count)+row('आज तक देना है',money(d.dueNow))+row('पहली / अंतिम तारीख',dateLabel(a.startDay)+' – '+dateLabel(d.lastDay))+(d.overdue?'<p class="em-alert">पहले की बाकी किस्त '+money(d.overdue)+'</p>':'')+'<button class="em-btn wide light" data-open="'+h(a.id)+'">पूरा हिसाब ›</button>');}
function customerAccount(){
 if(!profile){setView(loginPrompt());return;}
 const active=accounts.filter(a=>a.paid<a.total),closed=accounts.filter(a=>a.paid===a.total),valid=demands.filter(d=>d.status!=='closed').sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0)),pending=applications.filter(a=>['pending','rejected'].includes(a.status));
 const appCard=a=>card('<div class="em-row"><b>'+h(a.productName)+'</b><span class="em-pill">'+h(names[a.status]||a.status)+'</span></div>'+row('कुल कीमत',money(a.total))+row('अवधि',a.days+' दिन'));
 setView('<div class="em-row"><div><h2 class="em-heading">नमस्ते, '+h(profile.name)+'</h2><p class="em-muted">मेरी किस्तें'+(customerCode(user?.uid)?' · '+h(customerCode(user.uid)):'')+'</p></div>'+btn('प्रोफाइल','ownProfile','outline em-compact')+'</div>'+active.map(accountCard).join('')+(active.length?'':empty('अभी कोई सक्रिय किस्त खाता नहीं है।'))+'<div class="em-row">'+(valid.length?'<h2>मेरी रिक्वेस्ट</h2>':'')+'<a href="installment-request.html#installment-request" class="em-btn light em-compact">नई मांग</a></div>'+valid.map(d=>demandCard(d,false)).join('')+(pending.length?'<h2>मेरे आवेदन</h2>'+pending.map(appCard).join(''):'')+((closed.length)?'<details class="em-card"><summary>पुराने खाते ('+(closed.length)+')</summary>'+closed.map(accountCard).join('')+'</details>':''));
 bind('ownProfile',()=>go('profile'));wireOpen();
}
function ownProfile(){
 if(!profile){setView(loginPrompt());return;}
 const a=profile.deliveryAddress||{},code=role==='customer'?customerCode(user?.uid):'';
 setView('<section class="em-profile-hero"><div class="em-avatar">'+h(String(profile.name||'MHS').trim().split(/\s+/).slice(0,2).map(v=>v[0]||'').join('').toUpperCase())+'</div><div><small>'+(role==='customer'?'ग्राहक प्रोफाइल':'टीम प्रोफाइल')+'</small><h2>'+h(profile.name||'')+'</h2>'+(code?'<span>'+h(code)+'</span>':'')+'</div></section>'+card(row('नाम',profile.name||'—')+row('मोबाइल',profile.mobile||profile.phone||(role==='staff'?mobileOf(user):'')||'—')+(role==='customer'?row('पता',[a.house,a.area,a.address,a.landmark,a.pin].filter(Boolean).join(', ')||'—')+btn('पता बदलें','editAddress','wide light'):'')+(role==='staff'?phonePanel(user):'')+btn('पासवर्ड बदलें','changePassword','wide outline')+btn('लॉगआउट','profileLogout','wide')));
 if(role==='staff')wirePhone(auth,user,loadProfile,msg=>{modal.close();ownProfile();status(msg)},remove=>dialog('OTP लॉगिन बंद करें','<p>अगली बार केवल पासवर्ड से लॉगिन होगा।</p>'+field('पासवर्ड','currentAgentPassword','password','','required autocomplete="current-password"'),()=>remove($('currentAgentPassword').value),'OTP बंद करें'));
 bind('profileLogout',()=>$('logout').click());
 bind('changePassword',()=>dialog('पासवर्ड बदलें',field('पुराना पासवर्ड','oldPass','password','','required autocomplete="current-password"')+field('नया पासवर्ड','newPass','password','','required minlength="8" autocomplete="new-password"')+field('नया पासवर्ड फिर भरें','confirmPass','password','','required minlength="8" autocomplete="new-password"'),async()=>{const u=auth.currentUser,old=$('oldPass').value,next=$('newPass').value;if(!u?.email||next!==$('confirmPass').value||next===old)throw Error('पासवर्ड जाँचें। नया पासवर्ड अलग रखें।');const {EmailAuthProvider,reauthenticateWithCredential,updatePassword}=await import('https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js');await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,old));await updatePassword(u,next);modal.close();status('पासवर्ड बदल गया।');},'पासवर्ड बदलें'));
 bind('editAddress',()=>dialog('डिलीवरी पता',field('मकान','house','text',a.house||'','maxlength="100"')+field('मोहल्ला','area','text',a.area||'','required maxlength="150"')+field('पूरा पता','address','text',a.address||'','required maxlength="500"')+field('पास का स्थान','landmark','text',a.landmark||'','maxlength="150"')+field('पिन कोड','pin','text',a.pin||'','required inputmode="numeric" pattern="[1-9][0-9]{5}"'),async()=>{const uid=auth.currentUser.uid,addr=Object.fromEntries(['house','area','address','landmark','pin'].map(k=>[k,$(k).value.trim()]));await runTransaction(db,async t=>{const ref=doc(db,'customers',uid),s=await t.get(ref);if(auth.currentUser?.uid!==uid||(s.data()?.accountStatus||'active')!=='active')throw Error('खाता सक्रिय नहीं है।');t.update(ref,{deliveryAddress:addr});});profile={...profile,deliveryAddress:addr};modal.close();ownProfile();status('पता अपडेट हो गया।');},'पता सेव करें'));
}
function customerStatements(){if(!profile){setView(loginPrompt());return;}setView('<h2 class="em-heading">स्टेटमेंट और रसीदें</h2>'+accounts.map(accountCard).join('')+(accounts.length?'':empty('अभी कोई किस्त खाता नहीं है।')));wireOpen();}
function wireOpen(){for(const b of V.querySelectorAll('[data-open]'))b.onclick=()=>openAccount(accounts.find(a=>a.id===b.dataset.open));}
function printClearance(a,entries){
 if(!Number.isSafeInteger(a.total)||a.total<=0||a.paid!==a.total)return;
 const last=entries.find(r=>r.id===a.lastReceiptId&&r.paidAfter===a.total&&!r.voidedBy);
 const code=customerCode(a.customerUid);
 const cheque=a.chequeReturnedAt?row('सुरक्षा चेक वापस किया',ts(a.chequeReturnedAt))+row('प्राप्तकर्ता',a.chequeReceivedBy):a.docs?.cheque?'<p>सुरक्षा चेक की वापसी अभी दर्ज नहीं है। कृपया कार्यालय से संपर्क करें।</p>':'';
 printPage('पूर्ण भुगतान प्रमाणपत्र · NO DUES',
 '<article style="border:1px solid #bf9d69;padding:6mm;line-height:1.5;break-inside:avoid;overflow-wrap:anywhere">'+
 row('खाता संदर्भ',agreementCode(a.id))+row('जारी करने की तारीख',dateLabel(day()))+
 '<h2 style="color:#81152d">ग्राहक और सामान</h2>'+row('ग्राहक का नाम',a.customerName)+(code?row('ग्राहक ID',code):'')+row('सामान',a.productName)+
 row('किस्त शुरू होने की तारीख',dateLabel(a.startDay))+(last?.createdAt?row('अंतिम भुगतान',ts(last.createdAt)):'')+
 '<h2 style="color:#81152d">भुगतान का सारांश</h2>'+row('कुल देय राशि',money(a.total))+row('एडवांस',money(a.advance))+row('किस्तों में जमा',money(a.paid-a.advance))+row('कुल जमा',money(a.paid))+
 '<div style="border:2px solid #196345;color:#196345;padding:0 12px;font-size:15pt">'+row('शेष बकाया',money(0))+'</div>'+
 '<p>प्रमाणित किया जाता है कि ऊपर दिए गए किस्त खाते का पूरा भुगतान प्राप्त हो चुका है। इस खाते में कोई राशि बकाया नहीं है।</p>'+cheque+
 '<div style="display:flex;justify-content:space-between;margin-top:16mm;font-size:10pt"><span style="border-top:1px solid;padding-top:5px">ग्राहक के हस्ताक्षर</span><span style="border-top:1px solid;padding-top:5px">अधिकृत हस्ताक्षर एवं मुहर</span></div></article>');
}
function printPage(title,body){printDocument(title,body);}
function calendarSection(a,rr){const ledger=installmentLedger(a,role==='customer'?rr.map(r=>({...r,collectorName:receivedBy(r)})):rr),months=[...new Set(ledger.map(r=>monthKey(r.date)))],now=monthKey(day()),initial=months.includes(now)?now:now<months[0]?months[0]:months.at(-1);return {ledger,months,initial,html:card('<div class="em-row"><h3>किस्त कैलेंडर</h3>'+select('महीना','calendarMonth',months.map(k=>[k,monthLabel(k)]),initial)+'</div><div id="accountCalendar"></div>')};}
function mountAccountCalendar(c){const draw=()=>{const month=$('calendarMonth').value,items=c.ledger.filter(r=>monthKey(r.date)===month);$('accountCalendar').innerHTML=calendarMarkup(month,items);wireCalendar($('accountCalendar'),items);};$('calendarMonth').onchange=draw;draw();}
function customerReceiptCard(a,r){
 const label=correctionLabel(r)||(r.advance?'एडवांस':'किस्त भुगतान');
 const balance=a.total-r.paidAfter;
 return card('<div class="em-row"><b>'+h(label)+'</b><span class="em-pill">'+(r.method==='upi'?'UPI':'नकद')+'</span></div>'+
 '<p class="em-muted">'+h(stamp(receiptTime(r)))+'</p>'+row(receiverLabel(r),receivedBy(r))+
 '<div class="em-row"><strong style="font-size:21px;color:#146047">'+money(r.amount)+'</strong>'+
 (!correctionLabel(r)&&Number.isSafeInteger(balance)?'<b>'+(balance===0?'पूरा भुगतान · ₹0 बाकी':'तब बाकी '+money(balance))+'</b>':'')+
 '</div><button class="em-btn outline wide" style="margin-top:10px" data-print="'+h(r.id)+'">मेरी रसीद देखें / शेयर करें</button>');
}
function receiptFor(a,r){return {...r,customerCopy:role==="customer",accountTotal:a.total,...paymentAllocation(a,r),customerCode:customerCode(a.customerUid),customerName:a.customerName,productName:a.productName,mobile:a.customerMobile};}
const isCorrection=r=>!!(r.voidedBy||r.voided||r.correctionOf||r.correction);
const correctionLabel=r=>r.voidedBy||r.voided?'रद्द मूल रसीद':r.correctionOf||r.correction?'सुधार एंट्री':'';
function showReceipt(r,customerMobile=''){
 dialog(correctionLabel(r)||'भुगतान रसीद',receiptMarkup({...r,customerCopy:true})+'<div class="em-control">'+btn('फोटो शेयर करें','receiptShare','light')+btn('फोटो डाउनलोड','receiptDownload','outline')+'</div><div class="em-control"><a class="em-btn wide" target="_blank" rel="noopener" href="'+h(whatsappUrl({...r,customerCopy:true},customerMobile))+'">WhatsApp पर भेजें</a>'+btn('रसीद प्रिंट / PDF','receiptPrint','outline wide')+'</div><p class="em-muted">फोटो शेयर करने पर WhatsApp चुनें और ग्राहक का नंबर चुनकर Send करें।</p>',async()=>modal.close(),'ठीक है');
 let filePromise=null;const file=()=>filePromise||(filePromise=receiptFile({...r,customerCopy:true}).catch(e=>{filePromise=null;throw e;}));
 bind('receiptDownload',busy(async()=>downloadFile(await file())));
 bind('receiptShare',busy(async()=>{const f=await file();if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f],title:'MHS भुगतान रसीद'});return;}catch(e){if(e.name==='AbortError')return;}}downloadFile(f);$('modalError').textContent='फोटो डाउनलोड हो गई। WhatsApp में फोटो अटैच करके भेजें।';}));
 bind('receiptPrint',()=>printPage('भुगतान रसीद',receiptMarkup({...r,customerCopy:true})));
}
function presetMarkup(options){return '<div class="em-control em-presets">'+presetChoices(options).map(o=>'<button type="button" class="em-chip" data-preset="'+o.amount+'">'+(o.final?'अंतिम '+o.days:o.days)+' दिन<small>'+money(o.amount)+'</small></button>').join('')+'</div>';}
function wirePresets(id){modal.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{$(id).value=rupees(+b.dataset.preset);modal.querySelectorAll('[data-preset]').forEach(x=>x.classList.toggle('selected',x===b));$(id).dispatchEvent(new Event('input'));});}
const PRINTS='mhsEmiPrintV1';
// Only safe reference fields cross devices. No cheque fields in storage or backups.
const agreementCache=new Map();
const printKey=id=>'mhs:print:1:'+user.uid+':'+id;
async function savePrint(id,extras){
 if(role!=='admin'||!profile||!user||auth.currentUser?.uid!==user.uid||!id)return false;
 const key=printKey(id),g=generation,uid=user.uid;
 const safe=printFields(extras);
 try{
  await runTransaction(db,async tx=>{
   const ref=doc(db,PRINTS,id),prior=await tx.get(ref);
   if(g!==generation||uid!==auth.currentUser?.uid)throw Error('लॉगिन बदला है।');
   if(prior.exists()){
    const original=printFields(prior.data());
    if(Object.keys(original).some(k=>original[k]!==safe[k]))throw Error('मूल रिकॉर्ड पहले से मौजूद है।');
    return;
   }
   tx.set(ref,{...safe,createdBy:uid,createdAt:serverTimestamp()});
  });
  if(g===generation)agreementCache.delete(id);
  try{localStorage.removeItem(key)}catch{}
  return true;
 }catch{
  if(g===generation)cachePrint(id,safe);
  return false;
 }
}
function cachePrint(id,extras){
 if(role!=='admin'||!profile||!user||!id)return false;
 const safe=printFields(extras);
 agreementCache.set(id,safe);
 try{localStorage.setItem(printKey(id),JSON.stringify(safe));return true}catch{return false}
}
function loadPrint(id){
 if(role!=='admin'||!profile||!user)return {};
 if(agreementCache.has(id))return agreementCache.get(id);
 try{return printFields(JSON.parse(localStorage.getItem(printKey(id))||'{}'))}catch{return {}}
}
function agreementFields(d={}){
 return '<section class="em-agreement-box"><h3>एग्रीमेंट तैयार करें</h3><p class="em-muted">ग्राहक, सामान और किस्त का हिसाब अपने आप आएगा। बिल और चेक का विवरण यहाँ भरें।</p>'+field('समझौते की तारीख','agrDate','date',d.agreementDate??isoDay(day()),'required')+'<div class="em-split">'+field('बिक्री बिल नंबर','agrBill','text',d.billNo||'','maxlength="60"')+field('बिल दिनांक','agrBillDate','date',d.billDate||'')+'</div><div class="em-split">'+field('बैंक का नाम','agrBank','text',d.chequeBank||'','maxlength="70"')+field('चेक नंबर','agrCheque','text',d.chequeNumber||'','maxlength="24" autocomplete="off"')+'</div><div class="em-split">'+field('चेक राशि ₹','agrChequeAmount','number',d.chequeAmount||'','min="1" step=".01"')+field('चेक दिनांक','agrChequeDate','date',d.chequeDate||'')+'</div>'+field('वारंटी का विवरण (वैकल्पिक)','agrWarranty','text',d.warranty||'','maxlength="120" placeholder="जैसे 1 साल निर्माता की वारंटी"')+btn('एग्रीमेंट प्रिंट / PDF','prepareAgreement','wide')+'<p class="em-muted">समझौते की तारीख, बिल और वारंटी केवल एडमिन के लिए सेव होते हैं। चेक का विवरण केवल प्रिंट में है। मूल हस्ताक्षरित प्रति सुरक्षित रखें।</p></section>';
}
function agreementExtras(){
 const value=id=>$(id)?.value||'';
 return {agreementDate:value('agrDate'),billNo:value('agrBill'),billDate:value('agrBillDate'),chequeBank:value('agrBank'),chequeNumber:value('agrCheque'),chequeAmount:value('agrChequeAmount'),chequeDate:value('agrChequeDate'),warranty:value('agrWarranty'),method:value('method'),delivered:!!$('delivered')?.checked};
}
function clearAgreementFields(){for(const id of ['agrBill','agrBillDate','agrBank','agrCheque','agrChequeAmount','agrChequeDate','agrWarranty'])if($(id))$(id).value='';for(const id of ['agrDate'])if($(id))$(id).value=isoDay(day());for(const id of ['check0','check1','check2','check3','delivered'])if($(id))$(id).checked=false;}
function currentDocs(){return Object.fromEntries(['identity','cheque','photos','agreement'].map((k,i)=>[k,!!$('check'+i)?.checked]));}
function wireAgreementPrint(build, options={}){
 bind('prepareAgreement',busy(async()=>{if(role!=='admin'||!profile)throw Error('सक्रिय Owner Admin आवश्यक है।');if(!$('agrDate')?.value)throw Error('हस्ताक्षरित प्रति से समझौते की तारीख भरें।');const a=await build(),data=agreementData(a,{...agreementExtras(),...options.extraDefaults},{...options,customerCode:customerCode(a.customerUid)});$('modalError').textContent='';

 printAgreement(data);}));
 // Once the facts in an agreement change, require the owner to confirm the fresh signature again.
 for(const event of ['input','change'])$('modalForm').addEventListener(event,e=>{if(e.target.id&&e.target.id!=='check3'&&/^(agr|source$|itemName$|serial$|sale$|period$|advance$|address$|firstDay$|method$|ref$)/.test(e.target.id)&&$('check3'))$('check3').checked=false;});
}
async function deliveryDone(id,extras){
 const g=generation;
 modal.close();status('✓ खाता शुरू हुआ। बिल की जानकारी सेव हो रही है…');
 const saved=await savePrint(id,extras);
 if(g!==generation)return;
 const msg='✓ खाता शुरू हो गया।'+(saved?' एग्रीमेंट की जानकारी सुरक्षित है।':' बिल की जानकारी सिंक नहीं हुई। एग्रीमेंट खोलकर मूल प्रति से मिलाएँ और सेव करें।');
 try{await refresh('accounts');if(g===generation)status(msg)}
 catch{status(msg+' सूची फिर खोलें। दोबारा डिलीवरी दर्ज न करें।')}
}
async function existingAgreement(a){
 if(role!=='admin'||!profile)return;
 const g=generation;
 status('एग्रीमेंट खुल रहा है…');
 const original=await api.get(db,PRINTS,a.id);
 if(g!==generation||openId!==a.id)return;
 status();
 const saved=original?printFields(original):loadPrint(a.id),extras={...saved,agreementDate:saved.agreementDate||''};
 const note=original?'<p class="em-pill">मूल जानकारी सुरक्षित है</p>':'<p class="em-alert">मूल रिकॉर्ड नहीं मिला। हस्ताक्षरित प्रति से तारीख, बिल और वारंटी जाँचें। सेव के बाद बदलाव नहीं होगा।</p>';
 dialog('एग्रीमेंट / प्रिंट',row('ग्राहक',a.customerName)+row('सामान',a.productName)+row('कुल कीमत',money(a.total))+note+agreementFields(extras)+(original?'':'<label class="em-docs"><span><input id="originalConfirmed" type="checkbox"> मैंने मूल प्रति से जानकारी मिलाई है।</span></label>'+btn('मूल जानकारी सेव करें','saveOriginal','wide light')),async()=>modal.close(),'बंद करें',true);
 for(const key of ['agrDate','agrBill','agrBillDate','agrWarranty']){
  $(key).readOnly=!!original;
  if(!original)$(key).oninput=()=>{$('originalConfirmed').checked=false};
 }
 bind('saveOriginal',busy(async()=>{
  if(!$('originalConfirmed').checked)throw Error('मूल प्रति से मिलाकर पुष्टि करें।');
  const info=agreementExtras();
  if(!info.agreementDate)throw Error('समझौते की मूल तारीख भरें।');
  agreementData(a,printFields(info),{isNew:false});
  if(!await savePrint(a.id,info))throw Error('जानकारी सेव नहीं हुई। एग्रीमेंट फिर खोलकर जाँचें।');
  modal.close();status('एग्रीमेंट की मूल जानकारी सेव हो गई।');
 }));
 wireAgreementPrint(()=>a,{isNew:false,extraDefaults:{method:receipts.find(r=>r.accountId===a.id&&r.advance===true)?.method,delivered:false}});
}
function claimHistory(a){
 const rows=claims.filter(c=>c.accountId===a.id).sort((x,y)=>(y.createdAt?.seconds||0)-(x.createdAt?.seconds||0));
 if(!rows.length||role!=='customer')return '';
 return card('<h3>UPI भुगतान की स्थिति</h3>'+rows.map(c=>'<div class="emi-claim">'+row(money(c.amount),names[c.status]||'जाँच बाकी')+row('UTR',c.reference)+row('भेजा गया',ts(c.createdAt))+(c.status==='pending'?'<p>बैंक की पुष्टि बाकी है। यह रकम दोबारा न भेजें।</p>':c.status==='rejected'?'<p class="em-alert">ऑफिस को बैंक में रकम नहीं मिली। पैसे कटे हैं तो UTR के साथ ऑफिस से संपर्क करें।</p>':'')+'</div>').join(''));
}
function openAccount(a){if(!a)return;const d=due(a),rr=receipts.filter(r=>r.accountId===a.id).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));const calendar=calendarSection(a,rr);setView(btn('‹ वापस','backAccounts','light')+'<h2>'+h(a.productName)+'</h2><p class="em-muted">'+h(a.customerName)+(customerCode(a.customerUid)?' · '+h(customerCode(a.customerUid)):'')+'</p>'+accountCard(a)+card(row('नकद कीमत',money(a.cashPrice))+row('कुल कीमत',money(a.total))+row('अतिरिक्त शुल्क',money(a.total-a.cashPrice))+(a.serial?row('सीरियल नंबर',a.serial):'')+row('एडवांस',money(a.advance))+row('रोज की किस्त',money(d.regular))+row('अंतिम किस्त',money(d.last))+(role!=='customer'?row('फोन',a.customerMobile)+row('पता',a.address||'—'):'')+(d.balance>0?btn(role==='customer'?'UPI से भुगतान / सूचना':'＋ भुगतान दर्ज करें','pay','wide'):'<p class="em-pill">खाता पूर्ण</p>')+(role==='admin'?'<div class="em-control">'+btn('अतिरिक्त खर्च','expense','light')+'</div>':'')+(a.chequeReturnedAt?row('चेक वापस किया',ts(a.chequeReturnedAt))+row('प्राप्तकर्ता',a.chequeReceivedBy):role==='admin'&&officeV6&&d.balance===0&&a.docs?.cheque?btn('चेक वापसी दर्ज करें','returnCheque','wide light'):'')+(d.balance===0?btn('No Dues प्रमाणपत्र प्रिंट','nodues','wide outline'):'')+(role!=='customer'?btn('WhatsApp रिमाइंडर','remind','wide outline'):''))
 +claimHistory(a)+calendar.html+card('<div class="em-control">'+btn('स्टेटमेंट / PDF','statement','light')+btn('WhatsApp स्टेटमेंट','statementShare','outline')+(role==='admin'?btn('एग्रीमेंट प्रिंट','agreement','outline'):'')+'</div>')+(role==='customer'?'<h2>मेरी रसीदें</h2>':'<h2>भुगतान रसीदें</h2>')+rr.map(r=>role==='customer'?customerReceiptCard(a,r):card('<div class="em-row"><b>'+money(r.amount)+'</b><span class="em-pill">'+h(correctionLabel(r)||r.method.toUpperCase())+'</span></div><p class="em-muted">'+h(ts(r.createdAt))+' · '+h(r.collectorName)+'</p><button class="em-btn outline em-compact" data-print="'+h(r.id)+'">रसीद देखें / शेयर</button>'+(role==='admin'&&!a.chequeReturnedAt&&r.id===a.lastReceiptId&&(r.method==='cash'||officeV6&&r.method==='upi')&&!r.advance&&!isCorrection(r)?'<button class="em-btn outline em-compact" data-reverse="'+h(r.id)+'">गलत रसीद रद्द करें</button>':'')+(role==='admin'&&officeV6&&r.method==='upi'&&!isCorrection(r)?row('बैंक रेफरेंस',r.reference)+'<button class="em-btn outline em-compact" data-fix-ref="'+h(r.id)+'">UTR सुधारें</button>':'')+(r.reason?row('सुधार कारण',r.reason):''))).join('')+(rr.length?'':empty('अभी कोई रसीद नहीं है।')));
 openId=a.id;V.querySelector('[data-open]')?.remove();mountAccountCalendar(calendar);bind('backAccounts',()=>go(role==='customer'?(tab==='statements'?'statements':'account'):role==='admin'?'accounts':'overview'));
 bind('statement',()=>printPage('किस्त स्टेटमेंट',row('ग्राहक',a.customerName)+row('सामान',a.productName)+row('ग्राहक ID',customerCode(a.customerUid)||'—')+row('कुल कीमत',money(a.total))+row('कुल जमा',money(a.paid))+row('बाकी',money(d.balance))+'<h2>भुगतान</h2>'+receiptTable(rr.slice().reverse(),role==='customer')+row('पूरी हुई किस्तें',d.completed+' / '+d.count)+(d.balance===0?'<h2>पूरा भुगतान · कोई बकाया नहीं</h2>':'')));
 bind('statementShare',()=>{const msg='Mirzapur Home Service · किस्त स्टेटमेंट\n'+a.customerName+' · '+a.productName+'\nकुल कीमत '+money(a.total)+'\nजमा '+money(a.paid)+'\nबाकी '+money(d.balance)+'\nआज तक देय '+money(d.dueNow)+'\nकिस्तें '+d.completed+' / '+d.count+'\n\nभुगतान विवरण\n'+rr.map(r=>ts(r.createdAt)+' · '+money(r.amount)+' · '+(correctionLabel(r)||(r.advance?'एडवांस':'किस्त भुगतान')+' · '+(r.method==='upi'?'UPI':'नकद'))+' · '+receiverLabel(r)+': '+receivedBy(r)).join('\n')+'\n'+location.origin+'/installments.html?tab=account';if(encodeURIComponent(msg).length>6200){downloadFile(new File([msg],'MHS-statement.txt',{type:'text/plain'}));status('पूरा स्टेटमेंट डाउनलोड हुआ। WhatsApp में दस्तावेज़ के रूप में भेजें।');return;}const n=String(a.customerMobile||'').replace(/\D/g,'');window.open('https://wa.me/'+(role==='admin'&&/^(91)?[6-9]\d{9}$/.test(n)?(n.length===10?'91':'')+n:'')+'?text='+encodeURIComponent(msg),'_blank','noopener');});
 bind('agreement',busy(()=>existingAgreement(a)));
 bind('pay',()=>{
  const latest=accounts.find(x=>x.id===a.id);
  if(!latest||latest.lastReceiptId!==a.lastReceiptId){if(latest)openAccount(latest);status('हिसाब बदला है। नई रकम जाँचें।');return}
  if(role!=='customer')return paymentDialog(latest);
  const waiting=claims.filter(c=>c.accountId===a.id&&c.status==='pending');
  if(waiting.length)return dialog('पहले से जाँच बाकी है',row('पुष्टि बाकी',money(waiting.reduce((s,c)=>s+c.amount,0)))+'<p>पहले भेजे पैसे की दोबारा पेमेंट न करें। अलग भुगतान के लिए ही आगे बढ़ें।</p>',async()=>{modal.close();await customerPay(latest,true)},'अलग भुगतान करें');
  return customerPay(latest);
 });bind('assign',()=>assignDialog(a));bind('expense',()=>expenseDialog(a));bind('nodues',()=>printClearance(a,rr));
 bind('remind',()=>{const n=String(a.customerMobile).replace(/\D/g,'');if(!/^(91)?[6-9]\d{9}$/.test(n)){status('सही मोबाइल नंबर उपलब्ध नहीं है।');return;}window.open('https://wa.me/'+(n.length===10?'91':'')+n+'?text='+encodeURIComponent('Mirzapur Home Service: '+a.productName+' की आज तक देय किस्त '+money(d.dueNow)+' है। कुल शेष '+money(d.balance)+'। धन्यवाद।'),'_blank','noopener');});
 bind('returnCheque',()=>dialog('चेक वापसी',row('ग्राहक',a.customerName)+row('सामान',a.productName)+row('बाकी',money(d.balance))+field('चेक लेने वाले का नाम','chequeRecipient','text',a.customerName,'required maxlength="80"')+'<label class="em-docs"><span><input type="checkbox" required> मूल चेक लौटा दिया है और प्राप्ति की पुष्टि कर ली है।</span></label><p>दर्ज होने के बाद रसीद रद्द नहीं की जा सकेगी।</p>',async()=>{
  await rpc('emiChequeReturnV6',{accountId:a.id,revision:a.lastReceiptId,recipient:$('chequeRecipient').value,confirmed:true});
  await refresh('accounts');status('चेक वापसी दर्ज हुई।');
 },'वापसी दर्ज करें'));
 for(const b of V.querySelectorAll('[data-fix-ref]'))b.onclick=()=>{
  const r=rr.find(x=>x.id===b.dataset.fixRef),key=token();
  dialog('बैंक रेफरेंस सुधारें',row('ग्राहक',a.customerName)+row('प्राप्त रकम',money(r.amount))+row('पुराना UTR',r.reference)+field('सही UTR','newRef','text','','required maxlength="50"')+field('कारण','refReason','text','','required minlength="5" maxlength="250"')+'<p>रकम और एग्रीमेंट नहीं बदलेंगे। पुराना UTR दोबारा इस्तेमाल नहीं होगा।</p><label class="em-docs"><span><input type="checkbox" required> बैंक में भुगतान मिला लिया है।</span></label>',async()=>{
   const code=reference($('newRef').value);await checkLegacyUtr(code);
   await rpc('emiFixReferenceV6',{receiptId:r.id,previous:r.reference,reference:code,token:key,reason:$('refReason').value});
   await refresh('accounts');status('बैंक रेफरेंस सुधारा गया।');
  },'सुधार दर्ज करें');
 };
 for(const b of V.querySelectorAll('[data-reverse]'))b.onclick=()=>{const r=rr.find(x=>x.id===b.dataset.reverse),requestToken=token();dialog(r.method==='upi'?'गलत UPI रसीद रद्द करें':'गलत नकद रसीद रद्द करें',row('ग्राहक',a.customerName)+row('मूल रसीद',money(r.amount))+row('इसके बाद कुल जमा',money(a.paid-r.amount))+field('सुधार का कारण','reverseReason','text','','required minlength="5" maxlength="250"')+'<p>मूल रसीद नहीं मिटेगी। अलग ऋणात्मक सुधार दर्ज होगा। केवल गलत रिकॉर्ड के लिए; वास्तविक भुगतान वापस करना अलग प्रक्रिया है।</p><label class="em-docs"><span><input type="checkbox" required> मैंने मूल भुगतान रिकॉर्ड मिलाया है।</span></label>',async()=>{await rpc(r.method==='upi'?'emiReverseUpiV6':'emiReverseCashReceiptV5',{originalId:r.id,reason:$('reverseReason').value,token:requestToken});await refresh('accounts');status('मूल रसीद और सुधार दोनों सुरक्षित हैं।');},'रद्द करने की पुष्टि');};
 for(const b of V.querySelectorAll('[data-print]'))b.onclick=()=>{const r=rr.find(x=>x.id===b.dataset.print);showReceipt(receiptFor(a,r),role==='admin'?a.customerMobile:'');};
}
async function customerPay(a,separate=false){try{const settings=await api.get(db,'businessSettings','public');if(!settings?.upiEnabled||!/^[\w.-]+@[\w.-]+$/.test(settings.upiId)){status('कंपनी ने UPI अभी सेट नहीं किया है। ऑफिस से संपर्क करें।');return;}dialog('UPI भुगतान',row('कंपनी',settings.receiverName||'Mirzapur Home Service')+row('UPI ID',settings.upiId)+presetMarkup(paymentOptions(a))+field('रकम ₹','upiAmount','number',separate?'':rupees(due(a).dueNow||Math.min(due(a).regular,a.total-a.paid)),'min=".01" step=".01" required max="'+rupees(a.total-a.paid)+'"')+ '<div id="upiQr" style="text-align:center;margin:14px 0"></div>' +btn('UPI ऐप खोलें','upiOpen','wide light')+field('बैंक UTR / Reference','utr','text','','maxlength="50" required')+'<p class="em-muted">पेमेंट करने के बाद UTR भेजें। बैंक में रकम मिलने की पुष्टि पर ही बकाया घटेगा।</p>',async()=>{await api.claimPayment(db,auth,a,paise($('upiAmount').value),$('utr').value);modal.close();status('भुगतान सूचना भेज दी। ऑफिस पुष्टि करेगा।');queueSync(generation);},'भुगतान सूचना भेजें');const upiLink=()=>{const n=paise($('upiAmount').value);if(n<=0||n>a.total-a.paid)throw Error('सही रकम भरें।');return 'upi://pay?pa='+encodeURIComponent(settings.upiId)+'&pn='+encodeURIComponent(settings.receiverName||'Mirzapur Home Service')+'&am='+rupees(n)+'&cu=INR';};const drawQr=()=>{try{if(typeof window.qrcode==='function'){const qr=window.qrcode(0,'M');qr.addData(upiLink());qr.make();$('upiQr').innerHTML=qr.createImgTag(5,8,'कंपनी UPI QR');}}catch(e){$('upiQr').textContent='';}};$('upiAmount').oninput=drawQr;wirePresets('upiAmount');drawQr();bind('upiOpen',()=>{try{location.href=upiLink();}catch(e){$('modalError').textContent=e.message;}});}catch(e){showError(e);}}
function paymentDone(id){
 dialog('✓ भुगतान दर्ज हुआ','<p id="savedNotice" role="status">रसीद खुल रही है। यह रकम फिर से जमा न करें।</p>'+row('रसीद नंबर',id||'खाते में देखें'),async()=>modal.close(),'ठीक है');
 return $('savedNotice');
}
async function officeDone(a,id,g){
 if(g!==generation)return;
 const notice=paymentDone(id);
 try{
  const receipt=await api.get(db,C.receipts,id);
  if(!receipt||receipt.accountId!==a.id)throw Error();
  if(g===generation&&notice?.isConnected&&modal.open)showReceipt(receiptFor(a,receipt),a.customerMobile);
 }catch{
  if(notice)notice.textContent='भुगतान सुरक्षित है। रसीद बाद में खाते से खोलें। यह रकम फिर से जमा न करें।';
 }
}
async function staffDone(a,r,g){
 if(g!==generation)return;
 try{staffReceipt(r,a)}catch{paymentDone(r?.id).textContent='भुगतान दर्ज है। आज की रसीदें खोलें।'}
 const marker=$('modalTitle');
 try{
  await reload('overview');
  if(g===generation){
   if(tab==='overview'&&$('staffRows'))staffOverview();
   else if(tab==='receipts')staffReceiptScreen();
  }
 }catch{
  if(g!==generation)return;
  const note='भुगतान दर्ज है। नई सूची के लिए रीफ्रेश करें। दोबारा जमा न करें।';
  if(marker?.isConnected&&modal.open)$('modalError').textContent=note;
  status(note);
  if($('staffRows'))for(const b of V.querySelectorAll('[data-collect]'))if(b.dataset.collect===a.id){b.disabled=true;b.dataset.noCash='1';b.textContent='रीफ्रेश करें'}
 }
}
function paymentDialog(a,c=null){const requestId=token();dialog(c?'बैंक भुगतान सत्यापित करें':'किस्त जमा करें',row('ग्राहक',a.customerName)+row('बाकी',money(a.total-a.paid))+(c?'':presetMarkup(paymentOptions(a)))+field('जमा रकम ₹','payAmount','number',rupees(c?.amount||due(a).dueNow||Math.min(due(a).regular,a.total-a.paid)),'required min=".01" step=".01" max="'+rupees(a.total-a.paid)+'" '+(c?'readonly':''))+(role==='admin'?select('भुगतान तरीका','method',c?[['upi','UPI']]:[['cash','नकद'],['upi','UPI']],c?'upi':'cash')+field('UPI UTR (नकद में खाली)','ref','text',c?.reference||'',c?'readonly':'maxlength="50"'):'<p class="em-muted">नकद प्राप्त होने पर ही दर्ज करें।</p>')+'<label class="em-docs"><span><input type="checkbox" id="received" required> रकम वास्तव में प्राप्त / बैंक में सत्यापित है</span></label>',async()=>{if($('method')?.value==='upi')await checkLegacyUtr($('ref').value,c?.id);const g=generation,id=await api.recordPayment(db,auth,a.id,paise($('payAmount').value),role==='admin'?$('method').value:'cash',role==='admin'?$('ref').value:'',role,role==='admin'?'Owner Admin':profile.name,c?.id,a.lastReceiptId||'none',requestId);void officeDone(a,id,g);},'पेमेंट सेव करें');if(!c)wirePresets('payAmount');}
function kpi(a,b,warn=false){return '<div class="em-kpi '+(warn?'warn':'')+'">'+h(a)+'<strong>'+h(b)+'</strong></div>';}
const onlineEntry=h=>h.id?.startsWith('online_v12_');
function splitOffice(s){
const entries=handovers.filter(x=>x.staffUid===s.id),sum=entries.reduce((n,x)=>n+x.amount,0);
if(sum!==s.handed)return '<p class="em-muted">जमा विवरण मिलाया जा रहा है। पेज रीफ्रेश करें।</p>';
const online=entries.filter(onlineEntry).reduce((n,x)=>n+x.amount,0);
return '<div class="office-breakdown"><div>नकद जमा<strong>'+h(money(sum-online))+'</strong></div><div>ऑनलाइन जमा<strong>'+h(money(online))+'</strong></div></div>'}
function agentBalance(s){return row('कुल नकद वसूली',money(s.received))+row('ऑफिस को दिया',money(s.handed))+splitOffice(s)+kpi('एजेंट के पास बाकी',money(s.received-s.handed),true)}
function existingBalance(uid){
 const open=accounts.filter(a=>a.customerUid===uid&&a.paid<a.total);
 if(!open.length)return '';
 const late=open.reduce((sum,a)=>sum+due(a).overdue,0);
 return '<div class="existing-balance">'+row('पहले से चालू खाते',open.length)+row('पुराना कुल बाकी',money(open.reduce((n,a)=>n+a.total-a.paid,0)))+(late?'<label class="em-docs"><span><input required type="checkbox"> पिछली तारीखों की '+h(money(late))+' किस्त बाकी है। जाँच के बाद नया सामान मंजूर है।</span></label>':'')+'</div>';
}
function businessView(){
 const active=accounts.filter(a=>a.paid<a.total);
 const sum=(items,fn)=>items.reduce((n,x)=>n+fn(x),0);
 const bill=sum(accounts,a=>a.total),paid=sum(accounts,a=>a.paid),dueNow=sum(active,a=>due(a).dueNow);
 const late=active.filter(a=>due(a).overdue>0),held=sum(cash,c=>c.received-c.handed);
 const recorded=new Map(accountCosts.map(c=>[c.id,c]));
 const known=accounts.filter(a=>recorded.has(a.id)&&recorded.get(a.id).cost>0);
 const cost=sum(known,a=>recorded.get(a.id).cost+(recorded.get(a.id).extraCost||0));
 const recent=receipts.filter(r=>receiptTime(r)!=null&&day(receiptTime(r))===day());
 const amount=r=>r.amount;
 const verification=sum(receipts,amount)-paid;
 return '<section class="mhs-daily"><div class="em-row"><h3>आज तक देय</h3><span>'+h(dateLabel(day()))+'</span></div><strong>'+h(money(dueNow))+'</strong><div class="em-row"><span>पिछली तारीखों का बकाया</span><b>'+h(money(sum(late,a=>due(a).overdue)))+'</b></div><div class="em-row"><span>एजेंटों के पास</span><b>'+h(money(held))+'</b></div></section>'+
 card('<details><summary>बिक्री और वसूली का मिलान</summary>'+row('किस्त वाले ग्राहक',new Set(accounts.map(a=>a.customerUid)).size)+row('कुल बिक्री',money(bill))+row('आज की नकद रसीदें',money(sum(recent.filter(r=>r.method==='cash'),amount)))+row('आज की UPI रसीदें',money(sum(recent.filter(r=>r.method==='upi'),amount)))+row('कुल वसूली में से ऑफिस को मिली',money(paid-held))+row('खरीद और दर्ज खर्च',money(cost))+row('दर्ज खर्च के बाद अनुमानित अंतर',money(sum(known,a=>a.total)-cost))+'<p class="em-muted">अंतर में भविष्य की किस्तें शामिल हैं। '+(known.length!==accounts.length?(accounts.length-known.length)+' खातों की लागत अधूरी है। उन्हें अंतर में नहीं गिना है।':'')+'</p>'+(verification?'<p class="em-error">रसीद और जमा में '+h(money(Math.abs(verification)))+' का अंतर है। रीफ्रेश करके मिलाएँ।</p>':'')+'</details>')+
 '<div class="em-control">'+btn('बकाया सूची','openLate','light')+btn('दिन का मिलान','openDay','outline')+btn('किस्त डेटा बैकअप','downloadBackup','outline')+'</div>';
}
async function backupInstallments(){
 if(role!=='admin'||!user||!await loadProfile(user))throw Error('सक्रिय Admin लॉगिन आवश्यक है।');
 const collections=[...new Set([...Object.values(C),DEMANDS,PRINTS])];
 const entries=await Promise.all(collections.map(async c=>[c,await api.list(db,c)]));
 const related=await api.list(db,'customers');
 const people=new Set(entries.find(([c])=>c===C.accounts)[1].map(a=>a.customerUid));
 for(const [key,rows] of entries)if([C.applications,DEMANDS].includes(key))for(const item of rows)people.add(item.customerUid);
 const customerRecords=related.filter(x=>people.has(x.id)).map(x=>({id:x.id,name:x.name,mobile:x.mobile||x.phone,email:x.email,accountStatus:x.accountStatus,deliveryAddress:x.deliveryAddress,createdAt:x.createdAt}));
 const staffRecords=await api.list(db,'staff');
 const payload={version:1,generatedAt:new Date().toISOString(),scope:'Installment ledger export (not an authentication backup)',collections:Object.fromEntries(entries),customers:customerRecords,staff:staffRecords.map(x=>({id:x.id,name:x.name,status:x.status,code:x.code}))};
 const filename='MHS-Installment-Backup-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';
 downloadFile(new File([JSON.stringify(payload,null,2)],filename,{type:'application/json'}));
 status('बैकअप फाइल डाउनलोड के लिए तैयार है। इसे सुरक्षित रखें।');
}
function dailyReport(){
 const chosen=day(),dateValue=new Date(chosen*86400000).toISOString().slice(0,10);
 setView('<div class="em-row"><h2>दिन का मिलान</h2>'+btn('वापस','dayBack','light')+'</div>'+field('तारीख','reviewDate','date',dateValue,'max="'+dateValue+'" required')+'<div id="dayResult"></div><div id="closeStatus"></div>'+btn('पिछला दिन फाइनल करें','closeDay','outline wide')+btn('दिन की रिपोर्ट · CSV','dayFile','wide'));
 const draw=()=>{
  const date=Date.parse($('reviewDate').value+'T00:00:00Z')/86400000;
  if(!Number.isInteger(date)||date>day()){$('dayResult').textContent='सही तारीख चुनें।';$('dayFile').disabled=true;return}
  $('dayFile').disabled=false;
  const same=x=>receiptTime(x)!=null&&day(receiptTime(x))===date,after=x=>receiptTime(x)!=null&&day(receiptTime(x))>date;
  const sum=rows=>rows.reduce((n,r)=>n+r.amount,0),rs=receipts.filter(same),hs=handovers.filter(same);
  const lines=[['Date','Agent','Opening INR','Collected INR','Cash given INR','Online given INR','Closing INR']];
  const blocks=cash.map(c=>{
   const all=receipts.filter(r=>r.method==='cash'&&r.collectorUid===c.id),out=handovers.filter(r=>r.staffUid===c.id);
   const collected=sum(all.filter(same)),sent=out.filter(same),online=sum(sent.filter(onlineEntry)),given=sum(sent);
   const closing=c.received-c.handed-sum(all.filter(after))+sum(out.filter(after)),opening=closing-collected+given;
   const name=staff.find(s=>s.id===c.id)?.name||c.id;
   lines.push([dateLabel(date),name,...[opening,collected,given-online,online,closing].map(rupees)]);
   return card('<h3>'+h(name)+'</h3>'+row('शुरुआत में बाकी',money(opening))+row('वसूली',money(collected))+row('नकद दिया',money(given-online))+row('ऑनलाइन दिया',money(online))+row('अंत में बाकी',money(closing))+(opening<0||closing<0?'<p class="em-error">पुरानी रसीदें मिलाएँ।</p>':''));
  }).join('');
  const cashIn=sum(rs.filter(r=>r.method==='cash')),bankIn=sum(rs.filter(r=>r.method==='upi'));
  $('dayResult').innerHTML=card('<h3>ग्राहकों से प्राप्त</h3>'+row('नकद',money(cashIn))+row('UPI',money(bankIn))+row('कुल वसूली',money(sum(rs)))+row('एजेंटों से ऑफिस जमा',money(sum(hs)))+'<p class="em-muted">ऑफिस जमा को वसूली में दोबारा नहीं जोड़ा गया है।</p>')+blocks;
  lines.push([],['Customer cash INR','Customer UPI INR','Office handovers INR'],[rupees(cashIn),rupees(bankIn),rupees(sum(hs))]);
  $('dayFile').onclick=()=>{const cell=v=>'"'+String(v).replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"';downloadFile(new File(['\uFEFF'+lines.map(r=>r.map(cell).join(',')).join('\r\n')],'MHS-Day-'+$('reviewDate').value+'.csv',{type:'text/csv;charset=utf-8'}))};
 };

 const selected=()=>Date.parse($('reviewDate').value+'T00:00:00Z')/86400000;
 const closeStatus=async()=>{const date=selected(),target=$('closeStatus'),button=$('closeDay');if(!target||!button)return;button.hidden=!Number.isInteger(date)||date>=day();target.textContent='';if(button.hidden)return;try{const r=await rpc('emiCloseDayV5',{date,action:'read'});if(!target.isConnected||selected()!==date)return;button.hidden=r.closed;target.innerHTML=r.closed?card('<h3>दिन फाइनल है</h3>'+row('ग्राहक नकद',money(r.snapshot.customerCash))+row('ग्राहक UPI',money(r.snapshot.customerUpi))+row('ऑफिस नकद',money(r.snapshot.officeCash))+row('ऑफिस ऑनलाइन',money(r.snapshot.officeOnline))+(r.snapshot.byAgent||[]).map(a=>'<details><summary>'+h(staff.find(s=>s.id===a.staffUid)?.name||a.staffUid)+'</summary>'+row('शुरुआती बाकी',money(a.opening))+row('वसूली',money(a.collected))+row('नकद दिया',money(a.cashGiven))+row('ऑनलाइन दिया',money(a.onlineGiven))+row('अंत में बाकी',money(a.closing))+'</details>').join('')+'<p>यह सुरक्षित फाइनल रिपोर्ट है। बाद का सुधार उसी दिन दर्ज होगा जिस दिन सुधार हुआ।</p>'):'';}catch(e){button.hidden=true;target.textContent='दिन फाइनल सेवा उपलब्ध नहीं है।';}};
 $('reviewDate').onchange=()=>{draw();closeStatus();};
 bind('closeDay',()=>{const date=selected();dialog('दिन का हिसाब फाइनल करें',row('तारीख',dateLabel(date))+'<p>पिछले पूरे दिन की रिपोर्ट स्थायी रूप से सुरक्षित होगी। आज की वसूली पर कोई रोक नहीं लगेगी।</p><label class="em-docs"><span><input type="checkbox" required> मैंने उस दिन का हिसाब मिलाया है।</span></label>',async()=>{await rpc('emiCloseDayV5',{date,action:'close'});modal.close();await closeStatus();},'फाइनल करें');});
 bind('dayBack',()=>go('overview'));draw();closeStatus();
}

function desk(title,roleLabel,action){
 return '<div class="desk-title"><div><span>'+roleLabel+' · '+h(dateLabel(day()))+'</span><h2>'+h(title)+'</h2></div>'+action+'</div>';
}
function summaryBand(a,b,c,d){return '<section class="desk-band">'+kpi(a,b)+kpi(c,d)+'</section>'}
function adminOverview(){const active=accounts.filter(a=>a.paid<a.total),bill=accounts.reduce((s,a)=>s+a.total,0),paid=accounts.reduce((s,a)=>s+a.paid,0),cost=accountCosts.reduce((s,c)=>s+c.cost+c.extraCost,0),today=receipts.filter(r=>r.createdAt?.toMillis&&day(r.createdAt.toMillis())===day()).reduce((s,r)=>s+r.amount,0),pending=applications.filter(a=>a.status==='pending').length;
 const owed=active.filter(a=>due(a).dueNow>0).sort((a,b)=>due(b).dueNow-due(a).dueNow);
 const held=cash.filter(c=>c.received>0);
 setView('<div id="adminDesk">'+desk('किस्त डैशबोर्ड','एडमिन',btn('रिपोर्ट','reports','outline em-compact'))+
 summaryBand('आज की वसूली',money(today),'आज तक देय',money(owed.reduce((s,a)=>s+due(a).dueNow,0)))+
 '<div class="desk-actions">'+btn('＋ सामान दें','newApplication')+btn('नया सामान','newProduct','light')+'<a class="em-btn outline" href="staff-admin.html?from=emi">टीम मैनेज करें</a></div>'+
 '<div class="desk-inbox">'+[['नई मांग','goDemands',demands.filter(d=>d.status==='new').length],['आवेदन','goApplications',pending],['UPI जाँच','goClaims',claims.filter(c=>c.status==='pending').length]].map(([label,id,n])=>btn(label+'<b>'+n+'</b>',id,'outline')).join('')+'</div>'+
 '<div class="desk-totals">'+kpi('सक्रिय खाते',active.length)+kpi('कुल बाकी',money(bill-paid),true)+kpi('कुल जमा',money(paid))+'</div>'+
 '<details class="em-card desk-more"><summary>ऑफिस हिसाब, टीम और बैकअप</summary>'+businessView()+held.map(c=>card('<h3>'+h(staff.find(a=>a.id===c.id)?.name||c.name||'एजेंट')+'</h3>'+agentBalance(c))).join('')+'</details>'+
 '<div class="em-row"><h2>आज की वसूली सूची</h2><span class="em-pill">'+owed.length+' खाते</span></div>'+
 '<div class="due-list">'+(owed.map(a=>'<button class="due-row" data-open="'+h(a.id)+'"><span>'+h(a.customerName)+'<small>'+h(a.productName)+' · '+h(customerCode(a.customerUid)||a.customerMobile?.slice(-4)||'')+'</small></span><span>'+money(due(a).dueNow)+'<small>'+(due(a).overdue?'पुराना '+money(due(a).overdue):'आज देय')+'</small></span><b>›</b></button>').join('')||empty('आज तक कोई किस्त देय नहीं है।'))+'</div></div>');
 bind('downloadBackup',()=>dialog('किस्त डेटा बैकअप','<p>किस्त खाते, भुगतान, दावे और एजेंट जमा की JSON प्रति इस फोन पर डाउनलोड होगी। इसमें ग्राहक के व्यक्तिगत रिकॉर्ड हैं। फाइल सुरक्षित जगह रखें।</p>',async()=>{await backupInstallments();modal.close();},'डाउनलोड करें'));bind('openDay',async()=>{try{await reload();if(role==='admin'&&profile)dailyReport()}catch(e){showError(e)}});bind('openLate',async()=>{await go('accounts');if($('accountFilter')){$('accountFilter').value='late1';$('accountFilter').onchange()}});bind('newProduct',busy(async()=>{const g=generation;status('सामान की सूची खुल रही है…');await loadExtras('catalog',true);if(g===generation){status();productDialog()}}));bind('newApplication',()=>launchDelivery());bind('goApplications',()=>go('applications'));bind('goDemands',()=>go('demands'));bind('goClaims',async()=>{await go('applications');$('bankReview')?.scrollIntoView({block:'start'})});bind('reports',reportScreen);wireOpen();}
function reportScreen(){setView('<div class="em-row"><h2>वसूली रिपोर्ट</h2>'+btn('‹ वापस','reportBack','light em-compact')+'</div>'+field('शुरुआत','reportFrom','date',new Date(day()*86400000).toISOString().slice(0,10))+field('अंतिम तारीख','reportTo','date',new Date(day()*86400000).toISOString().slice(0,10))+'<div id="reportBody"></div>'+btn('CSV सेव करें','csv','wide'));bind('reportBack',adminOverview);
 const selected=()=>{const start=Date.parse($('reportFrom').value+'T00:00:00Z')/86400000,end=Date.parse($('reportTo').value+'T00:00:00Z')/86400000;return receipts.filter(r=>r.createdAt?.toMillis&&day(r.createdAt.toMillis())>=start&&day(r.createdAt.toMillis())<=end);};
 const draw=()=>{const rs=selected(),sum=rs.reduce((n,r)=>n+r.amount,0);$('reportBody').innerHTML='<div class="em-split">'+kpi('कुल वसूली',money(sum))+kpi('रसीदें',rs.length)+'</div>'+rs.map(r=>card(row(accounts.find(a=>a.id===r.accountId)?.customerName||'ग्राहक',money(r.amount))+row('दर्ज किया',r.collectorName)+row('तारीख / तरीका',ts(r.createdAt)+' · '+r.method))).join('');};
 $('reportFrom').onchange=draw;$('reportTo').onchange=draw;draw();bind('csv',()=>{const safe=v=>{let z=String(v??'');if(/^[=+@-]/.test(z))z="'"+z;return '"'+z.replace(/"/g,'""')+'"';};const data=[['Receipt ID','Customer','Account ID','Amount INR','Method','Collector','Date'],...selected().map(r=>[r.id,accounts.find(a=>a.id===r.accountId)?.customerName,r.accountId,rupees(r.amount),r.method,r.collectorName,ts(r.createdAt)])].map(r=>r.map(safe).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob(['\ufeff'+data],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='mhs-collection.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});}
function adminCatalog(){setView((products.some(p=>p.active&&quoteAvailable(p))?'':card('<h3>ग्राहकों की सूची खाली है</h3><p>सामान की फोटो और कीमत भरें और ग्राहक को दिखाने का विकल्प चुनें।</p>'))+'<div class="em-row"><h2>सामान कैटलॉग</h2>'+btn('＋ जोड़ें','newProduct')+'</div><p class="em-muted">सक्रिय '+products.filter(p=>p.active).length+' / 15 · कीमत और फोटो बदलें</p>'+products.map(p=>card('<div class="em-row">'+photo(p,'em-thumb')+'<div style="flex:1"><b>'+h(p.name)+'</b><p class="em-muted">'+h(p.model)+'</p><span class="em-pill '+(p.active?'':'pending')+'">'+(p.active?'दिख रहा है':'छिपा है')+'</span></div><button class="em-btn light em-compact" data-edit="'+h(p.id)+'">बदलें</button></div>'+row('नकद / खरीद मूल्य',money(p.cash)+' / '+money(costs.find(c=>c.id===p.id)?.cost||0))+row('6 महीने की किस्त',quoteAvailable(p)?money(flatQuote(p.cash,180).regular)+' / दिन':'कीमत बदलें'))).join('')+(products.length?'':empty('पहले अपनी असली फोटो और कीमत के साथ सामान जोड़ें।')));bind('newProduct',()=>productDialog());for(const b of V.querySelectorAll('[data-edit]'))b.onclick=()=>productDialog(products.find(p=>p.id===b.dataset.edit));}
async function encodePhoto(file){if(!file||!file.type.startsWith('image/'))throw Error('सही फोटो चुनें।');if(file.size>20000000)throw Error('फोटो 20 MB से छोटी रखें।');const img=new Image(),url=URL.createObjectURL(file);try{img.src=url;await img.decode();for(const size of [850,680,480,320]){const factor=Math.min(1,size/Math.max(img.width,img.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*factor));canvas.height=Math.max(1,Math.round(img.height*factor));const c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(img,0,0,canvas.width,canvas.height);const data=canvas.toDataURL('image/jpeg',.78);if(data.length<=350000)return data;}throw Error('फोटो छोटी करके दोबारा चुनें।');}finally{URL.revokeObjectURL(url);}}
function productDialog(p=null){let source=p?.photo||'';const cost=costs.find(c=>c.id===p?.id)?.cost??0;dialog(p?'सामान बदलें':'नया सामान जोड़ें',field('नाम','name','text',p?.name||'','required maxlength="100"')+field('मॉडल / कंपनी','model','text',p?.model||'','maxlength="100"')+field('वारंटी','warranty','text',p?.warranty||'','maxlength="120"')+'<div class="em-split">'+field('खरीद मूल्य ₹ (निजी)','cost','number',p?rupees(cost):'','required min="0" step=".01"')+field('नकद बिक्री मूल्य ₹','cashPrice','number',p?rupees(p.cash):'','required min=".01" step=".01"')+'</div>'+'<div id="productPrices"></div>'+field('सामान की फोटो','file','file','','accept="image/*"')+'<div id="preview">'+(source?photo({name:p.name,photo:source}):'')+'</div><label><input id="active" type="checkbox" '+(p?.active?'checked':'')+'> ग्राहक को दिखाएं</label><p class="em-muted">छिपाने से पुराने आवेदन और हिसाब नहीं मिटेंगे।</p>',async()=>{const cash=paise($('cashPrice').value),down=minimumAdvance(cash),plans=Object.fromEntries(DAYS.map(d=>['p'+d,rupees(flatQuote(cash,d,down).total)]));const item=product({name:$('name').value,model:$('model').value,warranty:$('warranty').value,cash:$('cashPrice').value,down:rupees(down),...plans,photo:source,active:$('active').checked});if($('file').files[0]&&!source)throw Error('फोटो लोड होने दें।');if(item.active&&!p?.active&&products.filter(x=>x.active).length>=15)throw Error('एक समय में अधिकतम 15 सक्रिय सामान रखें।');await api.saveProduct(db,auth,item,paise($('cost').value),p?.id,p?.updatedAt?.toMillis());await refresh('catalog');status('सामान सेव हो गया।');});
 const pricing=()=>{try{const cash=paise($('cashPrice').value),down=minimumAdvance(cash);$('productPrices').innerHTML=row('20% न्यूनतम एडवांस',money(down))+DAYS.map(d=>{const q=flatQuote(cash,d,down);return row(d/30+' महीने · '+q.rate+'%',money(q.regular)+' / दिन · कुल '+money(q.total));}).join('');}catch(e){$('productPrices').textContent=e.message;}};$('cashPrice').oninput=pricing;pricing();
 $('file').onchange=async()=>{try{source='';$('preview').textContent='फोटो तैयार हो रही है…';source=await encodePhoto($('file').files[0]);$('preview').innerHTML=photo({name:$('name').value||'सामान',photo:source});$('modalError').textContent='';}catch(e){$('modalError').textContent=err(e);$('preview').textContent='';}};
}
const customerCode=uid=>compactCustomerId(customerLabels.find(l=>l.id===uid&&l.kind==='customer'));
function manualApplication(){const available=products.filter(p=>p.active&&quoteAvailable(p)),cs=customers.filter(c=>(c.accountStatus||'active')==='active');if(!available.length||!cs.length){status('पहले सक्रिय सामान और Customer ID बनाएं।');return;}dialog('नया किस्त आवेदन',customerPickerMarkup()+'<div data-after-customer hidden><div id="existingBalance"></div>'+select('सामान','item',available.map(p=>[p.id,p.name]),available[0].id)+select('अवधि','days',DAYS.map(d=>[String(d),d/30+' महीने']),'180')+field('एडवांस ₹','advance','number',rupees(minimumAdvance(available[0].cash)),'required min="'+rupees(minimumAdvance(available[0].cash))+'" step="1"')+'<div id="manualQuote"></div>'+field('व्यवसाय','job','text','','maxlength="120"')+field('डिलीवरी पता (वैकल्पिक)','address','text','','maxlength="500"')+'</div>',async()=>{const customerUid=picker.requireId(),p=available.find(x=>x.id===$('item').value),q=flatQuote(p.cash,+$('days').value,paise($('advance').value));await api.applyFor(db,auth,customerUid,p.id,q.days,q.advance,$('job').value,$('address').value,q.total);await refresh('applications');status('आवेदन बना। दस्तावेज लेकर खाता खोलें।');},'आवेदन सेव करें',true);const picker=mountCustomerPicker(modal.querySelector('.customer-picker'),customerEntries(cs,customerLabels),{onChange:()=>{$('address').value='';$('job').value='';}});const update=()=>{try{const p=available.find(x=>x.id===$('item').value),q=flatQuote(p.cash,+$('days').value,paise($('advance').value));$('manualQuote').innerHTML=row('दैनिक किस्त',money(q.regular))+row('कुल कीमत',money(q.total))+row('किस्तें / अंतिम',q.count+' / '+money(q.last))+row('अतिरिक्त ('+q.rate+'%)',money(q.extra));}catch(e){$('manualQuote').textContent=e.message;}};$('item').onchange=()=>{const min=rupees(minimumAdvance(available.find(x=>x.id===$('item').value).cash));$('advance').min=min;$('advance').value=min;update();};$('days').onchange=update;$('advance').oninput=update;update();}
function directDelivery(d=null,initial=''){const cs=customers.filter(c=>(c.accountStatus||'active')==='active');if(!cs.length){status('पहले Customer ID बनाएं।');return;}if(d&&!cs.some(c=>c.id===d.customerUid)){status('इस रिक्वेस्ट का सक्रिय ग्राहक नहीं मिला।');return;}const q0=d?estimateFromRecord(d,!!d.offerTotal):null,requestToken=token();dialog('सामान दें · नया किस्त खाता',customerPickerMarkup()+'<div data-after-customer hidden><div id="existingBalance"></div>'+select('कैटलॉग या अपना सामान','source',[['custom','अपना सामान'],...products.map(p=>[p.id,p.name])],'custom')+field('सामान का नाम','itemName','text',d?.item||'','required maxlength="100"')+field('मॉडल / सीरियल (वैकल्पिक)','serial','text',d?.details||'','maxlength="100"')+'<div class="em-split">'+field('नकद कीमत ₹ (GST सहित)','sale','number',q0?rupees(q0.cash??d.amount):'','required min="1" step=".01"')+field('खरीद लागत ₹ (निजी)','cost','number','','required min="0" step=".01"')+'</div>'+select('अवधि','period',DAYS.map(n=>[String(n),n/30+' महीने']),String(q0?.days||180))+field('एडवांस ₹','advance','number',q0?rupees(q0.advance):'','required min="1" step="1"')+'<div id="deliveryQuote"></div>'+field('डिलीवरी का पूरा पता','address','text',d?.area||'','maxlength="500"')+field('पहली किस्त','firstDay','date',new Date((day()+1)*86400000).toISOString().slice(0,10),'required')+select('एडवांस प्राप्ति','method',[['cash','नकद'],['upi','UPI']],'cash')+field('UPI UTR (नकद में खाली)','ref','text','','maxlength="50"')+'<div class="em-docs">'+docs.slice(0,3).map((x,i)=>'<label><input type="checkbox" id="check'+i+'" required>'+h(x)+'</label>').join('')+'</div>'+agreementFields()+'<div class="em-docs"><label><input type="checkbox" id="check3" required>'+h(docs[3])+'</label></div>'+'<label><input type="checkbox" id="delivered" required> सामान दिया गया, तय एडवांस मिल गया और ग्राहक ने लिखित शर्तें स्वीकार कीं।</label></div>',async()=>{const extras=agreementExtras();const method=$('method').value,bankRef=$('ref').value;if(method==='upi')await checkLegacyUtr(bankRef);const r=await rpc('emiDeliverV3',{token:requestToken,customerUid:picker.requireId(),productId:$('source').value,productName:$('itemName').value,serial:$('serial').value,cash:paise($('sale').value),cost:paise($('cost').value),days:+$('period').value,advance:paise($('advance').value),address:$('address').value,startDay:Date.parse($('firstDay').value+'T00:00:00Z')/86400000,method,reference:method==='upi'?reference(bankRef):'',confirmed:$('delivered').checked,docs:Object.fromEntries(['identity','cheque','photos','agreement'].map((k,i)=>[k,$('check'+i).checked])),demandId:d?.id||null});await deliveryDone(r.id,extras);},'खाता शुरू करें',true);
 const picker=mountCustomerPicker(modal.querySelector('.customer-picker'),customerEntries(cs,customerLabels),{initial:d?.customerUid||initial,locked:!!d,onChange:selected=>{$("existingBalance").innerHTML=selected?existingBalance(selected.id):"";clearAgreementFields();$('address').value=selected?(deliveryAddress(cs.find(c=>c.id===selected.id))||d?.area||''):'';}});
 if($('customer').value){$('existingBalance').innerHTML=existingBalance($('customer').value);$('address').value=deliveryAddress(cs.find(c=>c.id===$('customer').value))||d?.area||'';}
 const previewAccount=async()=>{const c=cs.find(c=>c.id===picker.requireId()),q=flatQuote(paise($('sale').value),+$('period').value,paise($('advance').value));return {id:await deliveryAccountId(auth.currentUser.uid,requestToken),customerUid:c.id,customerName:c.name,customerMobile:c.mobile||c.phone,address:$('address').value,productName:$('itemName').value,serial:$('serial').value,cashPrice:q.cash,days:q.days,advance:q.advance,total:q.total,pricingVersion:q.pricingVersion,startDay:Date.parse($('firstDay').value+'T00:00:00Z')/86400000,docs:currentDocs()};};
 wireAgreementPrint(previewAccount,{isNew:true});
 const update=()=>{try{const q=flatQuote(paise($('sale').value),+$('period').value,paise($('advance').value));$('deliveryQuote').innerHTML=row('रोज की किस्त',money(q.regular))+row('कुल कीमत',money(q.total))+row('अतिरिक्त शुल्क',money(q.extra))+row('किस्तें / अंतिम',q.count+' / '+money(q.last));}catch(e){$('deliveryQuote').textContent=e.message;}};

 const min=()=>{try{$('advance').value=rupees(minimumAdvance(paise($('sale').value)));}catch{}update();};
 $('source').onchange=()=>{const p=products.find(p=>p.id===$('source').value);if(p){$('itemName').value=p.name;$('sale').value=rupees(p.cash);$('cost').value=rupees(costs.find(c=>c.id===p.id)?.cost||0);min();}};$('sale').oninput=min;$('period').onchange=update;$('advance').oninput=update;update();}
const staffOptions=()=>[['','Owner / अभी नहीं सौंपना'],...staff.filter(s=>s.status==='active').map(s=>[s.id,s.name])];
function adminApplications(){setView('<div class="em-row"><h2>आवेदन</h2>'+btn('＋ नया','newApplication')+'</div>'+btn('ग्राहकों की रिक्वेस्ट ('+demands.filter(d=>d.status==='new').length+')','demandList','wide light')+applications.sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0)).map(a=>{const c=customers.find(c=>c.id===a.customerUid);return card('<div class="em-row"><h3>'+h(c?.name||'Customer')+' · '+h(a.productName)+'</h3><span class="em-pill pending">'+h(names[a.status])+'</span></div>'+row('एडवांस / कुल',money(a.advance)+' / '+money(a.total))+row('अवधि',a.days+' दिन')+(a.status==='pending'?'<div class="em-control"><button class="em-btn" data-approve="'+h(a.id)+'">दस्तावेज / खाता खोलें</button><button class="em-btn outline" data-reject="'+h(a.id)+'">अस्वीकार</button></div>':''));}).join('')+(applications.length?'':empty('अभी आवेदन नहीं है।'))+'<h2 id="bankReview" tabindex="-1">बैंक भुगतान सत्यापन</h2>'+claims.filter(c=>c.status==='pending').map(c=>card('<div class="em-row"><b>'+money(c.amount)+'</b><span class="em-pill pending">पुष्टि बाकी</span></div>'+row('UTR',c.reference)+row('ग्राहक',accounts.find(a=>a.id===c.accountId)?.customerName||'—')+'<button class="em-btn wide" data-claim="'+h(c.id)+'">बैंक में जाँच कर जमा करें</button><button class="em-btn outline wide" style="margin-top:7px" data-deny="'+h(c.id)+'">भुगतान नहीं मिला</button>')).join('')+(claims.some(c=>c.status==='pending')?'':empty('कोई पेंडिंग UPI सूचना नहीं।')));
 bind('newApplication',()=>launchDelivery());bind('demandList',()=>go('demands'));for(const b of V.querySelectorAll('[data-approve]'))b.onclick=()=>approveDialog(applications.find(a=>a.id===b.dataset.approve));for(const b of V.querySelectorAll('[data-reject]'))b.onclick=()=>dialog('आवेदन अस्वीकार करें','<p>यह आवेदन बंद होगा। कोई किस्त खाता नहीं बनेगा।</p>',async()=>{await api.reject(db,auth,b.dataset.reject);await refresh('applications');},'अस्वीकार करें');
 for(const b of V.querySelectorAll('[data-claim]'))b.onclick=()=>{const c=claims.find(x=>x.id===b.dataset.claim),a=accounts.find(x=>x.id===c.accountId);if(a)paymentDialog(a,c);};for(const b of V.querySelectorAll('[data-deny]'))b.onclick=()=>dialog('भुगतान नहीं मिला','<p>बैंक में रकम नहीं मिलने पर ही यह सूचना अस्वीकार करें।</p>',async()=>{await runTransaction(db,async t=>{const r=doc(db,C.claims,b.dataset.deny),s=await t.get(r);if(s.data()?.status!=='pending')throw Error('पहले ही बदल गया है।');t.update(r,{status:'rejected',reviewedAt:serverTimestamp()});});await refresh('applications');},'अस्वीकार करें');}
function approveDialog(a){const c=customers.find(c=>c.id===a.customerUid);if(!c){status('ग्राहक का रिकॉर्ड उपलब्ध नहीं।');return;}const q=contractQuote(a);dialog('दस्तावेज और डिलीवरी',existingBalance(c.id)+row('ग्राहक',c.name)+row('सामान',a.productName)+row('एडवांस',money(a.advance))+row('किस्त',money(q.regular)+' / दिन')+row('किस्तें / अंतिम', (q.count??a.days)+' / '+money(q.last))+row('कुल मूल्य',money(a.total))+field('पहली किस्त की तारीख','firstDay','date',new Date((day()+1)*86400000).toISOString().slice(0,10),'required')+field('वास्तविक खरीद लागत ₹','actualCost','number',rupees(costs.find(x=>x.id===a.productId)?.cost||0),'min="0" step=".01" required')+select('एडवांस प्राप्ति','method',[['cash','नकद'],['upi','UPI']],'cash')+field('UPI Reference (नकद में खाली)','ref','text','','maxlength="50"')+'<div class="em-docs">'+docs.slice(0,3).map((d,i)=>'<label><input type="checkbox" id="check'+i+'" required>'+h(d)+'</label>').join('')+'</div>'+agreementFields()+'<div class="em-docs"><label><input type="checkbox" id="check3" required>'+h(docs[3])+'</label></div>'+'<label><input id="delivered" type="checkbox" required> सामान दिया गया और तय एडवांस मिल गया है</label>',async()=>{const extras=agreementExtras();const date=Date.parse($('firstDay').value+'T00:00:00Z')/86400000;if($('method')?.value==='upi')await checkLegacyUtr($('ref').value);await api.approve(db,auth,a.id,c,null,Object.fromEntries(['identity','cheque','photos','agreement'].map((k,i)=>[k,$('check'+i).checked])),date,$('method').value,$('ref').value,paise($('actualCost').value));await deliveryDone(a.id,extras);},'डिलीवरी / खाता शुरू करें',true);wireAgreementPrint(()=>({...a,customerName:c.name,customerMobile:c.mobile||c.phone,address:a.address||deliveryAddress(c),startDay:Date.parse($('firstDay').value+'T00:00:00Z')/86400000,docs:currentDocs()}),{isNew:true});}
function adminClients(){const entries=customerEntries(customers.map(c=>({...c,accountStatus:'active'})),customerLabels),norm=v=>String(v||'').replace(/\D/g,'').slice(-10),freq=new Map();for(const c of customers){const n=norm(c.mobile||c.phone);if(n)freq.set(n,(freq.get(n)||0)+1);}setView('<div class="em-row"><h2 class="em-heading">सभी ग्राहक</h2><span class="em-pill">'+customers.length+' रजिस्टर्ड</span></div>'+field('ग्राहक खोजें','clientQuery','search','','placeholder="नाम, मोबाइल, ID"')+'<div class="em-control"><button class="em-chip selected" id="allClients">सभी</button><button class="em-chip" id="dupClients">समान मोबाइल</button></div><div id="clientRows"></div>');let duplicates=false,limit=30;const draw=()=>{const list=matchingCustomers(entries,$('clientQuery').value).filter(c=>!duplicates||freq.get(norm(c.mobile))>1);$('clientRows').innerHTML=list.slice(0,limit).map(e=>{const c=customers.find(x=>x.id===e.id),as=accounts.filter(a=>a.customerUid===e.id);return card('<div class="em-row"><div class="customer-person"><strong>'+h(e.name)+'</strong><span>'+h(e.mobile||'मोबाइल दर्ज नहीं')+'</span></div><span class="customer-id">'+h(e.display)+'</span></div><p class="em-muted">'+h(e.area||'')+' · '+h(c.accountStatus||'active')+' · '+as.length+' खाते</p>'+(freq.get(norm(e.mobile))>1?'<p class="em-alert">समान मोबाइल · रिकॉर्ड की जाँच करें</p>':'')+'<div class="em-control">'+(as.length?'<button class="em-btn light" data-client-account="'+h(e.id)+'">खाते देखें</button>':'')+((c.accountStatus||'active')==='active'?'<button class="em-btn" data-client-deliver="'+h(e.id)+'">सामान दें</button>':'')+'</div>');}).join('')+(list.length?'':empty('कोई ग्राहक नहीं मिला।'))+(list.length>limit?btn('और ग्राहक','moreClients','wide light'):'');bind('moreClients',()=>{limit+=30;draw();});for(const b of V.querySelectorAll('[data-client-account]'))b.onclick=()=>{const id=b.dataset.clientAccount;tab='accounts';navigation();setView(btn('‹ ग्राहक','backClients','light')+'<h2>'+h(customers.find(c=>c.id===id)?.name)+'</h2>'+accounts.filter(a=>a.customerUid===id).map(accountCard).join(''));bind('backClients',()=>go('clients'));wireOpen();};for(const b of V.querySelectorAll('[data-client-deliver]'))b.onclick=()=>launchDelivery(null,b.dataset.clientDeliver);};$('clientQuery').oninput=()=>{limit=30;draw();};bind('allClients',()=>{duplicates=false;$('allClients').classList.add('selected');$('dupClients').classList.remove('selected');draw()});bind('dupClients',()=>{duplicates=true;$('dupClients').classList.add('selected');$('allClients').classList.remove('selected');draw()});draw();}
function reminder(a){
 const phone=String(a.customerMobile||'').replace(/\D/g,'').replace(/^91(?=\d{10}$)/,'');
 if(!/^[6-9]\d{9}$/.test(phone))return '';
 const d=due(a),msg='नमस्ते '+a.customerName+' जी, '+a.productName+' की पिछली किस्तों में '+money(d.overdue)+' बाकी है। आज तक कुल देय '+money(d.dueNow)+' है। भुगतान कर चुके हैं तो कृपया ऑफिस से मिलान करा लें। धन्यवाद।';
 return '<a class="em-btn outline wide em-reminder" href="https://wa.me/91'+phone+'?text='+encodeURIComponent(msg)+'" target="_blank" rel="noopener">WhatsApp पर याद दिलाएँ</a>';
}
function adminAccounts(){setView('<h2>सभी किस्त खाते</h2>'+field('ग्राहक या सामान खोजें','accountSearch','search','','placeholder="नाम, मोबाइल, ID या सामान"')+select('स्थिति','accountFilter',[['all','सभी खाते'],['due','देय किस्त'],...[1,3,7,15,30].map(n=>['late'+n,n+' दिन या अधिक बकाया']),['open','सक्रिय'],['closed','पूरा भुगतान']],'all')+'<div class="em-age" id="ages"></div><div id="ageTotal"></div><div id="accountRows"></div>');const draw=()=>{const s=$('accountSearch').value.toLowerCase(),f=$('accountFilter').value;const rows=accounts.filter(a=>(a.customerName+' '+a.customerMobile+' '+a.productName+' '+(a.address||'')+' MHS-'+customerCode(a.customerUid)+' '+customerCode(a.customerUid)).toLowerCase().includes(s.trim())&&(f==='all'||f==='due'&&due(a).dueNow>0||f.startsWith('late')&&due(a).overdue>0&&day()-a.startDay-due(a).completed>=Number(f.slice(4))||f==='open'&&a.paid<a.total||f==='closed'&&a.paid===a.total));const late=rows.filter(a=>due(a).overdue>0);
 $('ageTotal').innerHTML=card(row('चुने हुए खाते',rows.length)+row('पिछली किस्तों का बकाया',money(late.reduce((sum,a)=>sum+due(a).overdue,0))));
 $('ages').innerHTML=[1,7,15,30].map(n=>'<button type="button" data-age="'+n+'" aria-pressed="'+(f==='late'+n)+'">'+n+'+ दिन<b>'+accounts.filter(a=>due(a).overdue>0&&day()-a.startDay-due(a).completed>=n).length+'</b></button>').join('');
 for(const b of $('ages').querySelectorAll('button'))b.onclick=()=>{$('accountFilter').value='late'+b.dataset.age;draw()};
 if(f.startsWith('late'))rows.sort((a,b)=>due(b).overdue-due(a).overdue);
 $('accountRows').innerHTML=rows.map(a=>accountCard(a)+(due(a).overdue?reminder(a):'')).join('')||empty('कोई खाता नहीं मिला।');wireOpen();};$('accountSearch').oninput=draw;$('accountFilter').onchange=draw;draw();}
function assignDialog(a){dialog('वसूली जिम्मेदारी',select('सदस्य','staffSelect',staffOptions(),a.staffUid),async()=>{await api.assign(db,auth,a.id,staff.find(s=>s.id===$('staffSelect').value));await refresh('accounts');status('जिम्मेदारी अपडेट हो गई।');});}
function expenseDialog(a){const c=accountCosts.find(c=>c.id===a.id);dialog('अतिरिक्त खर्च',row('खरीद लागत',money(c?.cost||0))+row('अतिरिक्त खर्च',money(c?.extraCost||0))+field('नया खर्च ₹','expenseAmount','number','','required min=".01" step=".01"'),async()=>{await api.expense(db,auth,a.id,paise($('expenseAmount').value));await refresh('accounts');status('अतिरिक्त खर्च जुड़ गया।');});}
function receiptLink(r,a){return '<a class="em-btn light wide" target="_blank" rel="noopener" href="'+h(whatsappUrl({...a,...r,customerCopy:true,customerName:r.customerName||a.customerName,productName:r.productName||a.productName},a.mobile))+'">WhatsApp पर रसीद भेजें</a>';}
function staffReceipt(r,a){showReceipt({...a,...r,customerName:r.customerName||a?.customerName||'ग्राहक',productName:r.productName||a?.productName||'सामान',customerCode:r.customerCode||a?.customerCode||''},r.mobile||a?.mobile||'');}
function staffPayment(a){const requestToken=token(),opts=staffV4?a.options||[]:[1,5,10,20].map(n=>({days:n,actual:n,amount:n*a.daily})).filter(x=>x.amount>0);dialog('किस्त जमा करें',row('ग्राहक',a.customerName)+(a.customerCode?row('ग्राहक ID',a.customerCode):'')+row('सामान',a.productName)+row('आज तक देय',money(a.amountDue))+presetMarkup(opts)+(!staffV4?'<p class="em-muted">दिन चुनने पर नियमित किस्त की अनुमानित रकम भरेगी। अंतिम या आंशिक किस्त में रकम जाँचें।</p>':'')+field('प्राप्त नकद ₹','amount','number',rupees(a.amountDue||opts[0]?.amount||a.daily),'required min=".01" step=".01"')+'<label class="em-docs"><span><input type="checkbox" required> नकद वास्तव में मिल गया है</span></label><p class="em-muted">इस ग्राहक का नया भुगतान होने पर पहले सूची रीफ्रेश होगी।</p>',async()=>{if(!user||!await loadProfile(user)){await signOut(auth);throw Error('एजेंट ID बंद है।')}const g=generation,r=await rpc(staffV4?'emiSharedCashV4':'emiSharedCashV3',{accountId:a.id,amount:paise($('amount').value),revision:a.revision,token:requestToken});void staffDone(a,r,g);},'जमा करें');wirePresets('amount');}
function staffReceiptScreen(){setView('<div class="em-row"><h2 class="em-heading">आज मेरी रसीदें</h2>'+btn('↻','staffReceiptRefresh','light')+'</div>'+todayReceipts.map(r=>{const a=shared.find(x=>x.id===r.accountId);return card('<div class="em-row"><strong>'+h(r.customerName||a?.customerName||'ग्राहक')+'</strong><b>'+money(r.amount)+'</b></div><p class="em-muted">'+h(stamp(r.createdAt))+(isCorrection(r)?' · '+h(correctionLabel(r)):'')+'</p><button class="em-btn wide light" data-staff-receipt="'+h(r.id)+'">रसीद देखें / शेयर</button>');}).join('')+(todayReceipts.length?'':empty('आज कोई भुगतान दर्ज नहीं हुआ।')));bind('staffReceiptRefresh',busy(()=>refresh('receipts')));for(const b of V.querySelectorAll('[data-staff-receipt]'))b.onclick=()=>{const r=todayReceipts.find(x=>x.id===b.dataset.staffReceipt);staffReceipt(r,shared.find(a=>a.id===r.accountId));};}
async function staffStatement(a,month=monthKey(day())){try{const result=await rpc('emiStaffStatementV4',{accountId:a.id,month});setView(btn('‹ वसूली','backStaff','light')+'<h2>'+h(result.customerName)+'</h2><p class="em-muted">'+h(result.customerCode||'')+' · '+h(result.productName)+'</p>'+card('<div class="em-row">'+btn('‹','prevMonth','outline em-compact')+'<b>'+h(monthLabel(month))+'</b>'+btn('›','nextMonth','outline em-compact')+'</div><div id="staffCalendar">'+calendarMarkup(month,result.ledger)+'</div>')+card(btn('स्टेटमेंट / PDF','staffPrint','wide light'))+'<h2>इस महीने भुगतान</h2>'+result.receipts.map(r=>card(row(stamp(r.createdAt)+(isCorrection(r)?' · '+correctionLabel(r):''),money(r.amount))+row('कलेक्टर',r.collectorName))).join('')+(result.receipts.length?'':empty('इस महीने कोई भुगतान नहीं मिला।')));wireCalendar($('staffCalendar'),result.ledger);bind('backStaff',()=>go('overview'));bind('prevMonth',()=>staffStatement(a,monthShift(month,-1)));bind('nextMonth',()=>staffStatement(a,monthShift(month,1)));bind('staffPrint',()=>printPage('किस्त वसूली · '+monthLabel(month),row('ग्राहक',result.customerName)+row('ID',result.customerCode||'—')+row('सामान',result.productName)+'<h2>इस महीने की वसूली</h2>'+receiptTable(result.receipts)));}catch(e){showError(e);}}
let chosenFilter='due';function staffOverview(){const today=todayReceipts.reduce((n,r)=>n+r.amount,0),c=cash[0]||{received:0,handed:0};const search=$('searchStaff')?.value||'';
 setView(desk('नमस्ते, '+profile.name,'कलेक्शन एजेंट',btn('↻ रीफ्रेश','reloadStaff','outline em-compact'))+
 summaryBand('आज की वसूली',money(today),'मेरे पास बाकी',money(c.received-c.handed))+
 '<details class="em-card desk-more"><summary>ऑफिस में जमा और कुल हिसाब</summary><div class="em-split">'+kpi('कुल नकद वसूली',money(c.received))+kpi('ऑफिस को दिया',money(c.handed))+'</div>'+splitOffice(c)+'</details><div class="em-row"><h2>ग्राहकों की किस्तें</h2><span class="em-pill">'+shared.filter(a=>a.amountDue>0).length+' बाकी</span></div>'+field('ग्राहक खोजें','searchStaff','search','','placeholder="नाम, मोबाइल, सामान या क्षेत्र"')+'<div class="em-control" id="staffFilters"><button class="em-chip selected" data-filter="due">बाकी</button><button class="em-chip" data-filter="paid">आज जमा</button><button class="em-chip" data-filter="all">सभी</button></div><div id="staffRows"></div><details class="em-card"><summary>आज मेरी रसीदें ('+todayReceipts.length+')</summary>'+todayReceipts.map(r=>{const a=shared.find(x=>x.id===r.accountId);return row(a?.customerName||r.accountId,money(r.amount))+(isCorrection(r)?row('स्थिति',correctionLabel(r)):a?receiptLink(r,a):'');}).join('')+'</details>');
 $('searchStaff').value=search;let filter=chosenFilter;for(const k of $('staffFilters').querySelectorAll('button'))k.classList.toggle('selected',k.dataset.filter===filter);const draw=()=>{const query=$('searchStaff').value.toLowerCase().trim();const rows=shared.filter(a=>(a.customerName+' '+a.mobile+' '+a.productName+' '+a.area+' '+(a.customerCode||'')).toLowerCase().includes(query)&&(filter==='all'||filter==='due'&&a.amountDue>0||filter==='paid'&&a.paidToday)).sort((a,b)=>b.amountDue-a.amountDue);$('staffRows').innerHTML=rows.map(a=>card('<div class="em-row"><strong>'+h(a.customerName)+'</strong><span class="em-pill '+(a.amountDue?'pending':'')+'">'+(a.closed?'खाता पूरा':a.amountDue?'देय '+money(a.amountDue):a.paidToday?'✓ आज जमा':'अभी देय नहीं')+'</span></div><p class="em-muted">'+h(a.productName)+' · '+h(a.area)+(a.customerCode?' · '+h(a.customerCode):'')+'</p><div class="em-split">'+kpi('आज बाकी',money(a.todayDue))+kpi('पुरानी बाकी किस्त',money(a.overdue),a.overdue>0)+'</div>'+(a.paidToday?'<p class="em-muted">आज की अंतिम जमा · '+h(a.collector)+' · '+money(a.lastAmount)+'</p>':'')+'<div class="em-control">'+(!a.closed?'<button class="em-btn" data-collect="'+h(a.id)+'">किस्त जमा करें</button>':'')+(staffV4?'<button class="em-btn outline" data-schedule="'+h(a.id)+'">कैलेंडर</button>':'')+(/^(91)?[6-9]\d{9}$/.test(String(a.mobile).replace(/\D/g,''))?'<a class="em-btn outline" href="tel:'+h(a.mobile)+'">कॉल</a>':'')+'</div>')).join('')||empty('इस सूची में अभी कोई किस्त नहीं है।');for(const b of V.querySelectorAll('[data-collect]'))b.onclick=()=>staffPayment(shared.find(a=>a.id===b.dataset.collect));for(const b of V.querySelectorAll('[data-schedule]'))b.onclick=()=>staffStatement(shared.find(a=>a.id===b.dataset.schedule));};
 $('searchStaff').oninput=draw;for(const b of $('staffFilters').querySelectorAll('button'))b.onclick=()=>{filter=chosenFilter=b.dataset.filter;for(const k of $('staffFilters').querySelectorAll('button'))k.classList.toggle('selected',k===b);draw();};bind('reloadStaff',busy(()=>refresh('overview')));draw();}
function officeExport(rows){
 const esc=v=>{let t=String(v??'');if(/^\s*[=+@-]/.test(t))t="'"+t;return '"'+t.replaceAll('"','""')+'"'};
 const data=[['Agent','Staff ID','Cash collected INR','Office cash INR','Office online INR','Office total INR','Balance INR']];
 for(const r of rows){
 const online=handovers.filter(x=>x.staffUid===r.id&&onlineEntry(x)).reduce((n,x)=>n+x.amount,0);
 data.push([r.name,r.id,rupees(r.received),rupees(r.handed-online),rupees(online),rupees(r.handed),rupees(r.received-r.handed)])}
 data.push([],['Agent','Staff ID','Date IST','Mode','Received INR']);
 for(const x of [...handovers].sort((a,b)=>receiptTime(b)-receiptTime(a)))data.push([rows.find(r=>r.id===x.staffUid)?.name,x.staffUid,ts(x.createdAt),onlineEntry(x)?'Online':'Cash',rupees(x.amount)]);
 downloadFile(new File(['\uFEFF'+data.map(r=>r.map(esc).join(',')).join('\r\n')],'MHS-Team-'+new Date(day()*86400000).toISOString().slice(0,10)+'.csv',{type:'text/csv;charset=utf-8'}))}
function dailyCash(s){
const today=day(),sameDay=x=>receiptTime(x)!=null&&day(receiptTime(x))===today;
const sum=xs=>xs.reduce((t,x)=>t+x.amount,0),collected=sum(receipts.filter(r=>r.collectorUid===s.id&&r.method==='cash'&&sameDay(r))),paid=sum(handovers.filter(r=>r.staffUid===s.id&&sameDay(r)));
return '<details><summary>आज का मिलान · '+h(dateLabel(today))+'</summary>'+row('दिन की शुरुआत में बाकी',money(s.received-s.handed-collected+paid))+row('आज नकद वसूली',money(collected))+row('आज ऑफिस में जमा',money(paid))+row('कुल बाकी',money(s.received-s.handed))+'</details><details><summary>आज की वसूली का विवरण</summary>'+ (receipts.filter(r=>r.collectorUid===s.id&&r.method==='cash'&&sameDay(r)).sort((a,b)=>receiptTime(b)-receiptTime(a)).map(r=>row((accounts.find(a=>a.id===r.accountId)?.customerName||'ग्राहक')+' · '+ts(r.createdAt),money(r.amount))).join('')||'आज कोई नकद वसूली नहीं')+'</details>'}
function cashScreen(){const rows=role==='admin'?staff.map(s=>({...s,...(cash.find(c=>c.id===s.id)||{received:0,handed:0})})):cash.length?cash:[{id:user.uid,name:profile.name,received:0,handed:0}];const total=rows.reduce((t,s)=>t+s.received,0),office=rows.reduce((t,s)=>t+s.handed,0);
const summary=role==='admin'?'<section class="team-total"><div>एजेंटों के पास बाकी<strong>'+money(total-office)+'</strong></div>'+row('कुल नकद वसूली',money(total))+row('ऑफिस में जमा',money(office))+'</section>':'';
setView('<h2>'+ (role==='admin'?'टीम का हिसाब':'मेरा हिसाब')+'</h2>'+summary+(role==='admin'?btn('टीम रिपोर्ट · CSV','officeExport','outline wide')+btn('UTR खोजें','lookupUTR','light wide'):'')+rows.map(s=>card('<h3>'+h(s.name||profile.name||'Staff')+'</h3><div class="em-split">'+kpi('कुल नकद वसूली',money(s.received))+kpi('पास बाकी',money(s.received-s.handed),true)+'</div>'+row('कुल ऑफिस जमा',money(s.handed))+splitOffice(s)+(role==='admin'?'<button class="em-btn wide" data-cash="'+h(s.id)+'" '+(s.received>s.handed?'':'disabled data-no-cash')+'>'+(s.received>s.handed?'पैसा प्राप्त करें':'कोई नकद बाकी नहीं')+'</button><button type="button" class="em-btn outline wide" data-guard="'+h(s.id)+'">नकद सीमा</button>'+dailyCash(s):'')+'<details><summary class="em-muted">जमा का विवरण</summary>'+handovers.filter(h=>h.staffUid===s.id).sort((a,b)=>receiptTime(b)-receiptTime(a)).map(hd=>row(ts(hd.createdAt)+(onlineEntry(hd)?' · ऑनलाइन':' · नकद')+(hd.correctionOf?' · सुधार':hd.correctionVersion?' · सुधारा गया':''),money(hd.amount))+(hd.reason?row('कारण',hd.reason):'')+(role==='admin'&&!hd.correctionOf?'<button type="button" class="em-btn outline em-compact" data-fix-office="'+h(hd.id)+'">जमा सुधारें</button>':'')).join('')+'</details>')).join('')+(rows.length?'':empty('अभी कोई टीम सदस्य नहीं है।')));if(role==='admin'){
bind('officeExport',()=>officeExport(rows));
bind('lookupUTR',()=>dialog('बैंक रेफरेंस जाँचें',field('UTR / Reference','lookupBank','text','','required maxlength="50"')+'<div id="bankResult" aria-live="polite"></div>',async()=>{
const ref=reference($('lookupBank').value),key=await api.officeKey(ref);
const [office,client,claim]=await Promise.all([api.get(db,C.handover,key),api.get(db,C.utr,ref),api.get(db,C.claims,ref)]);
if(!$('bankResult'))return;
const legacy=receipts.find(r=>r.reference&&r.reference.replace(/[-\s]/g,'').toUpperCase()===ref);const result=office?row('एजेंट',staff.find(a=>a.id===office.staffUid)?.name||'टीम')+row('मिला',money(office.correctedTo??office.amount))+(office.correctionVersion?row('मूल एंट्री',money(office.amount)):'')+row('समय',ts(office.createdAt)):'';
$('bankResult').innerHTML=result+((client||legacy)?'<p>ग्राहक की रसीद में दर्ज है।</p>':claim?.status==='pending'?'<p>ग्राहक का दावा लंबित है।</p>':'')+(!office&&!client&&!legacy&&claim?.status!=='pending'?'<p>दर्ज भुगतान नहीं मिला। बैंक में अलग से जाँचें।</p>':'');
},'जाँचें'))}for(const control of V.querySelectorAll('[data-guard]'))control.onclick=busy(async()=>{
 const staffUid=control.dataset.guard,person=rows.find(r=>r.id===staffUid);
 const state=await rpc('emiAgentLimitV5',{staffUid,action:'read'});
 dialog('नकद सीमा',row('एजेंट',person.name)+row('पास बाकी',money(person.received-person.handed))+field('अधिकतम नकद ₹','allowedCash','number',state.limit===null?'':rupees(state.limit),'min="0" max="1000000" step="0.01"')+'<p>खाली छोड़ने पर कोई सीमा नहीं होगी। शून्य पर नई नकद वसूली बंद रहेगी।</p>',async()=>{
 const value=$('allowedCash').value;
 await rpc('emiAgentLimitV5',{staffUid,action:'save',version:state.version,limit:value===''?null:paise(value)});
 modal.close();status('नकद सीमा अपडेट हुई।');
 });
});
for(const b of V.querySelectorAll('[data-fix-office]'))b.onclick=()=>{const entry=handovers.find(x=>x.id===b.dataset.fixOffice),s=rows.find(r=>r.id===entry.staffUid),requestToken=token();dialog('ऑफिस जमा सुधारें',row('एजेंट',s.name)+row('मूल जमा',money(entry.amount))+row('वर्तमान दर्ज जमा',money(entry.correctedTo??entry.amount))+field('सही प्राप्त रकम ₹','officeCorrected','number',rupees(entry.correctedTo??entry.amount),'required min="0" step=".01"')+field('कारण','officeReason','text','','required minlength="5" maxlength="250"')+'<p>पुरानी जमा नहीं मिटेगी; दिन के हिसाब में अलग सुधार जुड़ेगा।</p><label class="em-docs"><span><input type="checkbox" required> मैंने वास्तव में मिली रकम मिलाई है।</span></label>',async()=>{await rpc('emiCorrectOfficeV5',{originalId:entry.id,corrected:paise($('officeCorrected').value),version:entry.correctionVersion||0,reason:$('officeReason').value,token:requestToken});await refresh('cash');status('जमा सुधार दर्ज हुआ।');},'सुधार की पुष्टि');};
for(const b of V.querySelectorAll('[data-cash]'))b.onclick=()=>{const s=rows.find(x=>x.id===b.dataset.cash);const left=s.received-s.handed;if(left<=0)return;const entryId=token();dialog('पैसा प्राप्त करें',row('एजेंट',s.name)+row('पास बाकी',money(s.received-s.handed))+select('एजेंट ने कैसे दिया?','officeMode',[['cash','नकद'],['online','ऑनलाइन ट्रांसफर']],'cash')+'<div id="officeRefBox" hidden>'+field('बैंक रेफरेंस / UTR','officeRef','text','','maxlength="35" autocomplete="off"')+'</div>'+field('प्राप्त रकम ₹','handoverAmount','number','','required inputmode="decimal" placeholder="जितना मिला, उतना भरें" min=".01" max="'+rupees(left)+'" step=".01"')+'<div id="cashPreview" aria-live="polite"></div><label><input id="cashConfirmed" type="checkbox" required> रकम मिल गई है और मैंने जाँच ली है</label>',async()=>{const online=$('officeMode').value==='online',ref=online?reference($('officeRef').value):'',amount=paise($('handoverAmount').value);
if(!$('cashConfirmed').checked)throw Error('पहले प्राप्ति की पुष्टि करें।');
if(online&&!/^[A-Z0-9]{6,35}$/.test(ref))throw Error('सही बैंक रेफरेंस नंबर भरें।');
if(online&&receipts.some(r=>r.method==='upi'&&String(r.reference||'').toUpperCase().replaceAll('-','')===ref))throw Error('यह UTR ग्राहक की रसीद में दर्ज है।');
if(online)await checkLegacyUtr(ref);const id=online?await api.officeKey(ref):'cash_v12_'+entryId;
if(officeV6){
 await rpc('emiOfficeV6',{token:entryId,staffUid:s.id,amount,mode:online?'online':'cash',reference:ref,received:s.received,handed:s.handed});
}else{
 if(s.received>100000000||s.handed+amount>100000000)throw Error('नई जमा सेवा उपलब्ध नहीं है। पेज फिर खोलें या एडमिन से संपर्क करें।');
 await api.handover(db,auth,s.id,amount,s,id,online?ref:"");
}await refresh('cash');status('प्राप्त रकम दर्ज हो गई।');},'प्राप्ति की पुष्टि करें');$('officeMode').onchange=()=>{$('officeRefBox').hidden=$('officeMode').value!=='online';$('cashConfirmed').checked=false};$('officeRef').oninput=()=>{$('cashConfirmed').checked=false};$('handoverAmount').oninput=()=>{$('cashConfirmed').checked=false;let amount=0;try{amount=paise($('handoverAmount').value)}catch{}$('cashPreview').innerHTML=amount>0&&amount<=left?row('अभी मिले',money(amount))+kpi('इसके बाद बाकी',money(left-amount),true):'बकाया तक की सही रकम भरें';};};}
function demandCard(d,owner){
 const q=estimateFromRecord(d),offer=d.offerTotal!=null?estimateFromRecord(d,true):null;
 const contact=owner?'<p class="em-muted">'+h(d.name)+' · '+h(d.mobile)+' · '+h(d.area)+'</p>':'';
 const mobile=/^[6-9]\d{9}$/.test(d.mobile)?d.mobile:'';
 return card('<div class="em-row"><h3>'+h(d.item)+'</h3><span class="em-pill '+(d.status==='new'?'pending':'')+'">'+h(DS[d.status]||d.status)+'</span></div>'+contact+(d.details?'<p class="em-muted">'+h(d.details)+'</p>':'')+'<div class="em-balance">'+kpi('कुल अनुमानित कीमत',money(q.total))+kpi('रोज की अनुमानित किस्त',money(q.regular))+'</div>'+row('नकद कीमत / एडवांस',money(q.cash??d.amount)+' / '+money(q.advance))+row('अवधि / अतिरिक्त',q.days/30+' महीने / '+money(q.extra))+row('बाकी / अंतिम किस्त',money(q.remaining)+' / '+money(q.last))+(q.count?row('किस्तों की संख्या',q.count):'')+(offer?'<div class="em-demand-offer"><b>कंपनी का प्रस्ताव</b>'+row('कुल तय प्रस्ताव',money(offer.total))+row('डाउन पेमेंट / अवधि',money(offer.advance)+' / '+offer.days/30+' महीने')+(offer.cash?row('नकद / अतिरिक्त',money(offer.cash)+' / '+money(offer.extra)):'')+row('रोज / अंतिम किस्त',money(offer.regular)+' / '+money(offer.last))+(d.offerNote?'<p>'+h(d.offerNote)+'</p>':'')+'</div>':'')+'<p class="em-muted">'+h(ts(d.createdAt))+' · यह रिक्वेस्ट है, किस्त खाता नहीं।</p>'+(owner?'<div class="em-control">'+(mobile?'<a class="em-btn light" href="tel:'+mobile+'">कॉल</a><a class="em-btn light" target="_blank" rel="noopener" href="https://wa.me/91'+mobile+'">WhatsApp</a>':'')+(d.status!=='closed'?'<button class="em-btn" data-offer="'+h(d.id)+'">कीमत बताएं</button><button class="em-btn light" data-deliver="'+h(d.id)+'">सामान दें</button>'+(d.status==='new'?'<button class="em-btn outline" data-demand-state="contacted" data-id="'+h(d.id)+'">बात हो गई</button>':'')+'<button class="em-btn outline" data-demand-state="closed" data-id="'+h(d.id)+'">बंद</button>':'')+'</div>':''));
}
function adminDemands(){
 setView('<div class="em-row"><h2>ग्राहकों की रिक्वेस्ट</h2>'+btn('‹ आवेदन','toApplications','light')+'</div>'+field('नाम, मोबाइल या सामान','demandSearch','search','','placeholder="खोजें"')+select('स्थिति','demandFilter',[['all','सभी'],...Object.entries(DS)],'all')+'<div id="demandRows"></div>');bind('toApplications',()=>go('applications'));
 const draw=()=>{const s=$('demandSearch').value.trim().toLowerCase(),f=$('demandFilter').value;const items=demands.filter(d=>(d.item+' '+d.name+' '+d.mobile+' '+d.area).toLowerCase().includes(s)&&(f==='all'||d.status===f)).sort((a,b)=>(a.status==='new'?0:1)-(b.status==='new'?0:1)||(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));$('demandRows').innerHTML=items.map(d=>demandCard(d,true)).join('')||empty('कोई मांग नहीं मिली।');for(const b of V.querySelectorAll('[data-deliver]'))b.onclick=()=>launchDelivery(demands.find(d=>d.id===b.dataset.deliver));for(const b of V.querySelectorAll('[data-offer]'))b.onclick=()=>offerDialog(demands.find(d=>d.id===b.dataset.offer));for(const b of V.querySelectorAll('[data-demand-state]'))b.onclick=busy(async()=>{await updateDemand(b.dataset.id,{status:b.dataset.demandState});await refresh('demands');});};$('demandSearch').oninput=draw;$('demandFilter').onchange=draw;draw();
}
async function updateDemand(id,patch){const uid=auth.currentUser.uid,r=doc(db,DEMANDS,id);await runTransaction(db,async t=>{if(auth.currentUser?.uid!==uid)throw Error('लॉगिन बदल गया।');const s=await t.get(r);if(!s.exists()||s.data().status==='closed')throw Error('मांग उपलब्ध नहीं है।');t.update(r,{...patch,updatedAt:serverTimestamp()});});}
function offerDialog(d){if(!d)return;dialog('ग्राहक को कीमत बताएं',row('सामान',d.item)+row('ग्राहक',d.name)+field('वास्तविक नकद बिक्री मूल्य ₹','offerAmount','number',rupees(d.offerCash??d.amount),'required min="1" step=".01"')+field('एडवांस ₹ (20% अनिवार्य)','offerAdvance','number',rupees(Math.max(minimumAdvance(d.offerCash??d.amount),d.offerAdvance??d.advance)),'required min="'+rupees(minimumAdvance(d.offerCash??d.amount))+'" step="1"')+select('अवधि','offerDays',[[ '90','3 महीने'],['120','4 महीने'],['180','6 महीने']],String(d.offerDays??d.days))+field('मॉडल / बाकी जानकारी','offerNote','text',d.offerNote||'','maxlength="300"')+'<p id="offerEstimate" class="em-muted" aria-live="polite"></p><p class="em-muted">प्रस्ताव ग्राहक की ID में दिखाई देगा। इससे किस्त खाता स्वतः नहीं खुलेगा।</p>',async()=>{await updateDemand(d.id,demandOffer({amount:$('offerAmount').value,advance:$('offerAdvance').value,days:$('offerDays').value,note:$('offerNote').value}));await refresh('demands');status('कीमत का प्रस्ताव ग्राहक के खाते में भेज दिया।');},'प्रस्ताव भेजें');const calc=()=>{try{const q=estimateFromRecord(demandOffer({amount:$('offerAmount').value,advance:$('offerAdvance').value,days:$('offerDays').value,note:$('offerNote').value}),true);$('offerEstimate').textContent='कुल '+money(q.total)+' · अतिरिक्त '+money(q.extra)+' · रोज '+money(q.regular)+' · '+q.count+' किस्तें · अंतिम '+money(q.last);}catch(e){$('offerEstimate').textContent=e.message;}};$('offerAmount').oninput=()=>{try{const min=rupees(minimumAdvance(paise($('offerAmount').value)));$('offerAdvance').min=min;$('offerAdvance').value=min;}catch{}calc();};for(const id of ['offerAdvance','offerDays'])$(id).oninput=calc;calc();}

async function render(){if(role!=='customer'&&!profile){setView(loginPrompt());wireLogin();if(user)status('इस आईडी के लिए सक्रिय टीम अनुमति नहीं मिली।');return;}if(role==='customer'){if(tab==='account')customerAccount();else if(tab==='profile')ownProfile();else if(tab==='statements')customerStatements();else {const productId=resumePlan?.id||new URLSearchParams(location.search).get('product'),p=products.find(x=>x.id===productId);if(p&&!window.emiProductOpened){window.emiProductOpened=true;calculator(p,resumePlan);resumePlan=null;}else shop();}}else if(role==='staff'){if(tab==='cash')cashScreen();else if(tab==='receipts')staffReceiptScreen();else if(tab==='profile')ownProfile();else staffOverview();}else {({overview:adminOverview,catalog:adminCatalog,applications:adminApplications,demands:adminDemands,accounts:adminAccounts,clients:adminClients,cash:cashScreen}[tab]||adminOverview)();}}
navigation();if(role!=='customer')nav.hidden=true;
let stopTeam=[],syncTimer,needsUpdate=false;
function queueSync(g){
 if(g!==generation||!profile)return;
 needsUpdate=true;clearTimeout(syncTimer);
 syncTimer=setTimeout(()=>{
  if(g!==generation||!profile||document.hidden||modal.open)return;
  if(working){queueSync(g);return}
  if(V.contains(document.activeElement)&&document.activeElement.matches('input,textarea,select'))return;
  needsUpdate=false;
  const top=V.closest('main').scrollTop,scroll=window.scrollY;
  const message=$('status').textContent;
  const opened=[...V.querySelectorAll('details[open]')].map(d=>d.querySelector('summary')?.textContent);
  const preserve=['calendarMonth','accountSearch','accountFilter','demandSearch','demandFilter'];
  const fields=preserve.filter(id=>$(id)).map(id=>[id,$(id).value]);
  if(openId){
   const a=accounts.find(x=>x.id===openId);
   if(a)openAccount(a);else if(role==='customer')customerAccount();else adminAccounts();
  }else if(role==='customer'){
   if(tab==='account')customerAccount();else if(tab==='statements')customerStatements();else return;
  }else if(role==='admin'){
   if($('adminDesk'))adminOverview();
   else if($('accountSearch'))adminAccounts();
   else if($('demandRows'))adminDemands();
   else if($('bankReview'))adminApplications();
   else return;
  }else return;
  for(const [id,value] of fields){const el=$(id);if(el){el.value=value;el.onchange?.()}}
  for(const d of V.querySelectorAll('details'))if(opened.includes(d.querySelector('summary')?.textContent))d.open=true;
  V.closest('main').scrollTop=top;
  if(window.scrollY!==scroll)window.scrollTo(0,scroll);
  if(message)status(message);
 },200);
}
const catchUp=()=>{if(needsUpdate)queueSync(generation)};
modal.addEventListener('close',catchUp);
document.addEventListener('visibilitychange',catchUp);
V.addEventListener('focusout',catchUp);
function follow(ref,g,assign){
 stopTeam.push(onSnapshot(ref,{includeMetadataChanges:true},s=>{
  if(g!==generation||s.metadata.fromCache||s.metadata.hasPendingWrites)return;
  assign(s.docs.map(d=>({...d.data(),id:d.id})));queueSync(g);
 },()=>{if(g===generation)status('लाइव अपडेट रुका है। ताज़ा बकाया देखने के लिए पेज फिर खोलें।')}));
}
function watchCustomer(uid,g){
 const mine=key=>query(collection(db,key),where('customerUid','==',uid));
 follow(mine(C.accounts),g,rows=>accounts=rows);
 follow(mine(C.receipts),g,rows=>receipts=rows);
 follow(mine(C.claims),g,rows=>claims=rows);
 follow(mine(C.applications),g,rows=>applications=rows);
 follow(mine(DEMANDS),g,rows=>demands=rows);
}
function watchTeam(uid,g){
 const current=()=>generation===g&&auth.currentUser?.uid===uid;
 const staffMode=role==='staff';
 if(!staffMode){
  follow(collection(db,C.claims),g,rows=>claims=rows);
  follow(collection(db,C.applications),g,rows=>applications=rows);
  follow(collection(db,DEMANDS),g,rows=>demands=rows);
 }
 if(staffMode)stopTeam.push(onSnapshot(doc(db,'staff',uid),snap=>{
 if(current()&&!snap.metadata.fromCache&&snap.data()?.status!=='active')void signOut(auth);
 },e=>{if(current()&&e.code==='permission-denied')void signOut(auth)}));
 const entries=collection(db,C.handover);
 function update(){
  if(!staffMode&&tab!=='cash'){queueSync(g);return}
  if(modal.open||working||document.hidden)return;
  if(tab==='cash')cashScreen();
  else if($('adminDesk'))adminOverview();
  else if($('staffRows')&&!$('searchStaff')?.value)staffOverview();
 }
 const failure=()=>{if(current())status('ताज़ा हिसाब नहीं मिला। पेज फिर खोलें।')};
 const record=d=>({id:d.id,...d.data()});
 if(!staffMode)stopTeam.push(onSnapshot(collection(db,C.accounts),snap=>{
 if(!current()||snap.metadata.fromCache)return;
 accounts=snap.docs.map(record);queueSync(g);
 },failure));
 if(!staffMode)stopTeam.push(onSnapshot(collection(db,C.receipts),snap=>{
 if(!current()||snap.metadata.fromCache)return;
 receipts=snap.docs.map(record);update();
 },failure));
 stopTeam.push(onSnapshot(staffMode?doc(db,C.cash,uid):collection(db,C.cash),snap=>{
 if(!current()||snap.metadata.fromCache)return;
 cash=staffMode?(snap.exists()?[record(snap)]:[]):snap.docs.map(record);update();
 },failure));
 stopTeam.push(onSnapshot(staffMode?query(entries,where('staffUid','==',uid)):entries,snap=>{
 if(!current()||snap.metadata.fromCache)return;
 handovers=snap.docs.map(record);update();
 },failure));
}
onAuthStateChanged(auth,async u=>{stopTeam.splice(0).forEach(stop=>stop());clearTimeout(syncTimer);needsUpdate=false;const g=++generation;navRun++;directoryReady=catalogReady=accountReady=customerWatching=officeV6=false;openId='';resumePlan=null;agreementCache.clear();document.querySelector('#emiPrint')?.remove();user=u;profile=null;accounts=[];applications=[];receipts=[];claims=[];customers=[];staff=[];costs=[];accountCosts=[];cash=[];handovers=[];demands=[];products=[];shared=[];todayReceipts=[];customerLabels=[];header();if(modal.open)modal.close();V.innerHTML='<p role="status">लोड हो रहा है…</p>';try{const p=await loadProfile(u);if(g!==generation)return;profile=p;header();if(role==='staff'&&profile)void rememberPhone(u);
 if(role==='customer'&&profile&&tab==='account'){
  try{resumePlan=readPlan(sessionStorage)}catch{}
  if(resumePlan)tab='shop';
 }
 await reload();if(g!==generation)return;navigation();await render();if(g===generation&&profile&&role!=='customer')watchTeam(u.uid,g);}catch(e){if(g!==generation)return;V.innerHTML=card('<h2>कनेक्शन जाँचें</h2><p>'+h(err(e))+'</p><button class="em-btn" id="retry">दोबारा खोलें</button>');bind('retry',()=>location.reload());}});

setInterval(()=>{if(role==='staff'&&profile&&!working&&!modal.open&&!document.hidden&&tab==='overview'&&$('staffRows')&&!$('searchStaff')?.value)reload().then(()=>render()).catch(showError)},30000);

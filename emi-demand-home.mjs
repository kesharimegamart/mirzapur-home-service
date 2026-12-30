import {money,DAYS,paise,minimumAdvance,rupees,flatQuote,C} from './emi-model.mjs?v=emi4';
import {DEMANDS,demandEstimate,demandDetails} from './emi-demand-model.mjs?v=emi4';
import {auth,db} from './firebase-config.js';
import {onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import {doc,collection,getDocFromServer,getDocsFromServer,limit,query,where,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
const $=id=>document.getElementById('hd-'+id),form=$('form'),fields=['item','amount','advance','details','name','mobile','area'],KEY='mhs-emi-demand-draft-v1';
let profile=null,ready=false,submitting=false,activeUid='',authGeneration=0;
const selected=()=>Number(form.querySelector('input[name="hd-days"]:checked').value);
const data=()=>({...Object.fromEntries(fields.map(k=>[k,$(k).value])),days:selected(),consent:$('consent').checked});
const setStatus=(s,error=false)=>{$('status').textContent=s;$('status').classList.toggle('error',error);};
function restore(){try{const draft=JSON.parse(sessionStorage.getItem(KEY)||'null');if(!draft||Date.now()-draft.at>30*60000||!draft.info){sessionStorage.removeItem(KEY);return;}for(const k of fields)if(typeof draft.info[k]==='string')$(k).value=draft.info[k];const radio=form.querySelector('input[name="hd-days"][value="'+Number(draft.info.days)+'"]');if(radio)radio.checked=true;sessionStorage.removeItem(KEY);}catch{}}
function setMin(reset=false){try{const min=rupees(minimumAdvance(paise($('amount').value)));$('advance').min=String(min);if(reset||!$('advance').value||Number($('advance').value)<min)$('advance').value=String(min);$('min-advance').textContent='न्यूनतम '+money(min*100);}catch{$('advance').min='0';$('min-advance').textContent='20% अनिवार्य';}}
function estimate(){for(const d of DAYS){try{$(String(d)).textContent=money(demandEstimate($('amount').value,$('advance').value,d).regular);}catch{$(String(d)).textContent='—';}}
 try{const q=demandEstimate($('amount').value,$('advance').value,selected());$('summary').innerHTML='<div class="hd-total"><span>कुल अनुमानित कीमत</span><strong>'+money(q.total)+'</strong></div>'+[['नकद कीमत',money(q.cash)],['एडवांस',money(q.advance)],['अतिरिक्त शुल्क',money(q.extra)],['किस्तों में बाकी',money(q.remaining)],['रोज की किस्त',money(q.regular)],['कुल किस्तें / अंतिम',q.count+' / '+money(q.last)]].map(([l,v])=>'<div class="hd-money-row"><span>'+l+'</span><b>'+v+'</b></div>').join('');}catch(e){$('summary').textContent=$('amount').value?e.message:'रकम डालते ही रोज की तीनों किस्तें दिखेंगी।';}}
restore();
const requestPanel=form.querySelector('.request');
if($('item').value){requestPanel.open=true;form.scrollIntoView();}
form.addEventListener('invalid',e=>{if(requestPanel.contains(e.target))requestPanel.open=true},true);
function pick(name){
 if(name!==$('item').value){for(const key of ['amount','advance','details'])$(key).value='';$('item').value=name;setMin(true);estimate()}
 document.querySelectorAll('[data-pick]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.pick===name)));
 form.scrollIntoView();$(name?'amount':'item').focus({preventScroll:true});
}
document.querySelectorAll('[data-pick]').forEach(el=>el.onclick=()=>pick(el.dataset.pick));
document.getElementById('homeAccount')?.addEventListener('click',event=>{
 if(profile||!($('item').value||$('amount').value))return;
 try{sessionStorage.setItem(KEY,JSON.stringify({at:Date.now(),info:data()}));}catch{return}
 event.preventDefault();location.href='customer-account.html?from=emi-demand';
});
const requestedItem=new URLSearchParams(location.search).get('item');
if(!$('item').value&&requestedItem&&Array.from(document.querySelectorAll('[data-pick]')).some(b=>b.dataset.pick===requestedItem))pick(requestedItem);
$('item').oninput=()=>document.querySelectorAll('[data-pick]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.pick===$('item').value)));
document.getElementById('custom').onclick=()=>{form.scrollIntoView();$('item').focus({preventScroll:true})};
const requestSummary=requestPanel.querySelector('summary');
requestSummary.addEventListener('click',event=>{
 if(requestPanel.open)return;
 for(const key of ['item','amount','advance']){
  if(!$(key).reportValidity()){event.preventDefault();$(key).focus();return;}
 }
 try{demandEstimate($('amount').value,$('advance').value,selected());}
 catch(e){event.preventDefault();$('summary').textContent=e.message;$('advance').focus();return;}
});
requestPanel.addEventListener('toggle',()=>{if(requestPanel.open&&document.activeElement===requestSummary)requestSummary.scrollIntoView({block:'start',behavior:'smooth'});});
setMin();estimate();$('amount').addEventListener('input',()=>{setMin(true);estimate();});form.addEventListener('input',estimate);form.addEventListener('change',estimate);
onAuthStateChanged(auth,async user=>{const gen=++authGeneration;profile=null;activeUid='';ready=false;$('submit').disabled=true;
 try{if(user){const s=await getDocFromServer(doc(db,'customers',user.uid));if(gen!==authGeneration)return;const p=s.data();if(p&&(p.accountStatus||'active')==='active'){profile=p;activeUid=user.uid;if(!$('name').value)$('name').value=String(p.name||'').slice(0,100);if(!$('mobile').value)$('mobile').value=String(p.mobile||p.phone||'').replace(/^\+91/,'').replace(/\D/g,'').slice(-10);if(!$('area').value)$('area').value=String(p.deliveryAddress?.area||p.area||'').slice(0,180);}}if(gen!==authGeneration)return;ready=true;const accountLink=document.getElementById('homeAccount');if(accountLink){accountLink.textContent=profile?'लॉगआउट':'Customer Login';accountLink.href=profile?'#':'customer-account.html?from=emi-account';accountLink.onclick=profile?async e=>{e.preventDefault();await signOut(auth);location.reload()}:null;}$('login-note').textContent=profile?'Customer ID जुड़ी है।':'नई मांग भेजने के लिए पहले Customer Login करें।';$('submit').textContent=profile?'मेरी रिक्वेस्ट भेजें':'लॉगिन करके रिक्वेस्ट भेजें';}catch(e){if(gen!==authGeneration)return;setStatus('खाता जाँच नहीं सका। इंटरनेट जाँचकर पेज दोबारा खोलें।',true);}finally{if(gen===authGeneration)$('submit').disabled=false;}});
form.addEventListener('submit',async e=>{e.preventDefault();if(submitting)return;setStatus('');try{if(!ready)throw Error('खाता लोड हो रहा है। दोबारा कोशिश करें।');const info=data();demandDetails(info,activeUid||'login-required');if(!profile){try{sessionStorage.setItem(KEY,JSON.stringify({at:Date.now(),info}));}catch{}location.href='customer-account.html?from=emi-demand';return;}submitting=true;$('submit').disabled=true;$('submit').textContent='भेज रहे हैं…';const uid=activeUid,request=demandDetails(info,uid),ref=doc(collection(db,DEMANDS));await runTransaction(db,async t=>{if(auth.currentUser?.uid!==uid)throw Error('लॉगिन बदल गया।');t.set(ref,{...request,createdAt:serverTimestamp()});});if(auth.currentUser?.uid!==uid)return;try{sessionStorage.removeItem(KEY);}catch{}form.reset();setMin(true);$('name').value=request.name;$('mobile').value=request.mobile;$('area').value=request.area;estimate();setStatus('✓ मांग भेज दी गई। कंपनी आपसे संपर्क करेगी। आपकी मांग का रिकॉर्ड अपने Customer Account में देखें।');}catch(e){setStatus(e.code==='permission-denied'?'मांग भेजने की अनुमति नहीं मिली। Customer Login जाँचें।':e.message||'मांग नहीं भेजी जा सकी। फिर कोशिश करें।',true);}finally{submitting=false;$('submit').disabled=false;$('submit').textContent=profile?'मेरी रिक्वेस्ट भेजें':'लॉगिन करके रिक्वेस्ट भेजें';}});

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
(async function loadCatalog(attempt=0){const root=document.getElementById('homeCatalog');if(!root)return;try{const snap=await getDocsFromServer(query(collection(db,C.catalog),where('active','==',true),limit(15)));root.innerHTML=snap.docs.slice(0,15).map(x=>{const p=x.data();try{const q=flatQuote(p.cash,180);return '<a class="hd-item" href="installments.html?product='+encodeURIComponent(x.id)+'">'+(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.photo)?'<img src="'+esc(p.photo)+'" alt="'+esc(p.name)+'" loading="lazy">':'')+'<strong>'+esc(p.name)+'</strong><span>'+money(q.regular)+' / दिन</span><small>एडवांस '+money(q.advance)+'</small></a>';}catch{return ''}}).join('');if(!root.children.length)root.closest('section').hidden=true;}catch{if(attempt<2){setTimeout(()=>loadCatalog(attempt+1),600*(attempt+1));return}root.innerHTML='<p>सूची अभी उपलब्ध नहीं है। ऊपर सामान चुनकर किस्त निकालें।</p><button type="button">फिर कोशिश करें</button>';root.querySelector('button').onclick=()=>{root.textContent='सूची खुल रही है…';loadCatalog()};}})();


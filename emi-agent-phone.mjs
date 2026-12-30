// Password sign-in remains available. Linking is voluntary, after reauthentication,
// and only for the exact mobile identifier of an active staff account.
export const mobileOf=u=>/^([6-9]\d{9})@staff\.mhs\.invalid$/.exec(u?.email||'')?.[1]||'';
export const linked=u=>!!mobileOf(u)&&u.phoneNumber==='+91'+mobileOf(u);
const stampKey='mhs:staff:phone:1';
async function marker(mobile){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('staff:'+mobile));
 return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
export async function rememberPhone(u){
 if(!linked(u))return;
 try{localStorage.setItem(stampKey,JSON.stringify({id:u.uid,tag:await marker(mobileOf(u))}));return true}catch{return false}
}
async function known(mobile){
 try{
  const entry=JSON.parse(localStorage.getItem(stampKey)||'null');
  if(entry?.id&&entry.tag===await marker(mobile))return entry.id;
 }catch{}
 return '';
}
export function matches(u,mobile,uid){
 return !!uid&&linked(u)&&u.uid===uid&&mobileOf(u)===mobile;
}
export function phonePanel(u){
 if(u&&!mobileOf(u))return '';
 if(u&&linked(u))return '<p class="em-pill">OTP लॉगिन चालू है</p><p class="em-muted">नए फ़ोन पर पहली बार पासवर्ड से लॉगिन करें।</p><button type="button" class="em-btn outline wide" id="phoneOff">OTP लॉगिन बंद करें</button>';
 if(u&&u.phoneNumber)return '<p>मोबाइल की जानकारी के लिए ऑफिस से संपर्क करें।</p>';
 return '<details id="agentPhone"><summary>'+(u?'OTP लॉगिन चालू करें':'OTP से लॉगिन')+'</summary>'+
 '<p class="em-muted">'+(u?'अपनी मौजूदा एजेंट आईडी के मोबाइल ••••'+mobileOf(u).slice(-4)+' पर OTP चालू करें। पासवर्ड भी चलता रहेगा।':'पहली बार पासवर्ड से लॉगिन करें और प्रोफाइल में OTP चालू करें। नए ब्राउज़र में एक बार पासवर्ड से लॉगिन ज़रूरी है।')+'</p>'+
 '<form id="phoneSend"><label class="em-field">'+(u?'मौजूदा पासवर्ड<input type="password" autocomplete="current-password" required>':'मोबाइल नंबर<input type="tel" inputmode="numeric" pattern="[6-9][0-9]{9}" maxlength="10" autocomplete="tel-national" required>')+'</label>'+
 '<label class="sms-optin"><input type="checkbox" required><span>मैं SMS और मोबाइल सत्यापन के लिए अपना नंबर Google Firebase के साथ साझा करने को सहमत हूँ। SMS शुल्क लग सकता है।</span></label>'+
 '<button class="em-btn light wide">OTP भेजें</button></form><div id="agentCaptcha"></div>'+
 '<form id="phoneCheck" hidden><label class="em-field">6 अंकों का OTP<input inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" required></label><button class="em-btn wide">'+(u?'OTP जाँचें और लॉगिन चालू करें':'लॉगिन करें')+'</button><button type="button" id="resetPhone" class="em-btn outline wide">वापस</button></form><p role="status" id="phoneMessage"></p></details>';
}
const sdk=()=>import('https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js');
let lastSend=0;
const explain=e=>({
 'auth/credential-already-in-use':'यह नंबर दूसरी आईडी से जुड़ा है। पासवर्ड से लॉगिन करें और ऑफिस से संपर्क करें।',
 'auth/invalid-verification-code':'OTP सही नहीं है। दोबारा जाँचें।',
 'auth/invalid-credential':'पासवर्ड या OTP जाँचें।',
 'auth/code-expired':'OTP की अवधि पूरी हुई। वापस जाकर नया OTP लें।',
 'auth/too-many-requests':'अभी और SMS नहीं भेज सकते। कुछ देर बाद कोशिश करें।',
 'auth/network-request-failed':'इंटरनेट जाँचकर फिर कोशिश करें।'
}[e?.code]||'OTP सेवा उपलब्ध नहीं है। पासवर्ड से लॉगिन करें।');
export function wirePhone(auth,u,active,finish,unpair){
 const $=id=>document.getElementById(id);
 const send=$('phoneSend'),verify=$('phoneCheck'),note=$('phoneMessage');
 if($('phoneOff'))$('phoneOff').onclick=()=>unpair(async password=>{
  const {reauthenticateWithCredential,EmailAuthProvider,unlink}=await sdk();
  if(!linked(u)||!u.providerData.some(p=>p.providerId==='password')||!await active(u))throw Error('पहले पासवर्ड से लॉगिन करें।');
  await reauthenticateWithCredential(u,EmailAuthProvider.credential(u.email,password));
  await unlink(u,'phone');
  try{localStorage.removeItem(stampKey)}catch{}
  finish('OTP लॉगिन बंद हुआ। पासवर्ड से लॉगिन करें।');
 });
 if(!send||!verify)return;
 let pending,mobile,uid,running=false;
 const reset=()=>{pending=null;send.hidden=false;verify.hidden=true;verify.reset();note.textContent=''};
 $('resetPhone').onclick=()=>{if(!running)reset()};
 send.onsubmit=async e=>{
  e.preventDefault();if(running)return;
  if(Date.now()-lastSend<60000){note.textContent='अगला OTP भेजने के लिए एक मिनट रुकें।';return}
  const field=send.querySelector('input');
  mobile=u?mobileOf(u):field.value.trim();
  if(!/^[6-9]\d{9}$/.test(mobile))return;
  running=true;let verifier;
  try{
   note.textContent='मोबाइल जाँच रहे हैं…';
   uid=u?.uid||await known(mobile);
   if(!uid){note.textContent='इस ब्राउज़र में पहले पासवर्ड से लॉगिन करें। प्रोफाइल में OTP चालू करें।';return}
   const {EmailAuthProvider,reauthenticateWithCredential,RecaptchaVerifier,linkWithPhoneNumber,signInWithPhoneNumber}=await sdk();
   if(u){
    if(auth.currentUser?.uid!==u.uid||u.phoneNumber||!await active(u)){note.textContent='सक्रिय एजेंट आईडी जाँचें।';return}
    const credential=EmailAuthProvider.credential(u.email,field.value);field.value='';
    await reauthenticateWithCredential(u,credential);
   }else if(auth.currentUser){note.textContent='पहले मौजूदा खाते से लॉगआउट करें।';return}
   if(!send.isConnected)return;
   verifier=new RecaptchaVerifier(auth,$('agentCaptcha'),{size:'invisible'});
   lastSend=Date.now();note.textContent='OTP भेज रहे हैं…';
   pending=await (u?linkWithPhoneNumber(u,'+91'+mobile,verifier):signInWithPhoneNumber(auth,'+91'+mobile,verifier));
   send.hidden=true;verify.hidden=false;verify.querySelector('input').focus();note.textContent='SMS में मिला OTP भरें।';
  }catch(e){note.textContent=explain(e)}
  finally{running=false;verifier?.clear()}
 };
 verify.onsubmit=async e=>{
  e.preventDefault();if(running||!pending)return;running=true;
  let stop;
  try{
   const {beforeAuthStateChanged}=await sdk();
   if(!verify.isConnected)return;
   if(!u){
    if(auth.currentUser)return;
    stop=beforeAuthStateChanged(auth,next=>{if(next&&!matches(next,mobile,uid))throw Error('Agent account mismatch')});
   }else if(auth.currentUser?.uid!==uid||!await active(u)){reset();note.textContent='एजेंट आईडी जाँचें।';return}
   note.textContent='OTP जाँच रहे हैं…';
   const {user}=await pending.confirm(verify.querySelector('input').value.trim());
   if(!matches(user,mobile,uid))throw Error('Agent account mismatch');
   const ready=await rememberPhone(user);
   if(u)finish(ready?'OTP लॉगिन चालू हुआ।':'नंबर जुड़ा है। ब्राउज़र स्टोरेज चालू करके पासवर्ड से लॉगिन करें।');
  }catch(e){note.textContent=explain(e)}
  finally{running=false;stop?.()}
 };
}

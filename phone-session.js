// Dedicated in-memory auth session; never replaces customer or company login.
import {app as baseApp} from './firebase-config.js';
import {enableAppCheck} from './app-check.js';
import {initializeApp,getApps} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {getAuth,setPersistence,inMemoryPersistence,RecaptchaVerifier,signInWithPhoneNumber,linkWithPhoneNumber,signOut} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import {getFirestore} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
const app=getApps().find(a=>a.name==='mhs-phone-verification')||initializeApp(baseApp.options,'mhs-phone-verification');
enableAppCheck(app);
export const auth=getAuth(app),db=getFirestore(app);
await setPersistence(auth,inMemoryPersistence);
export const validMobile=v=>/^[6-9][0-9]{9}$/.test(v);
export const mobileEmail=v=>v+'@mobile.mhs.invalid';
export const clearSession=()=>signOut(auth);
export function otpSender(container){
 let verifier=null, lastSent=0;
 function clear(){if(verifier){verifier.clear();verifier=null}document.getElementById(container).replaceChildren()}
 return {clear,async send(mobile,user=null){
  if(!validMobile(mobile))throw Error('सही 10 अंकों का मोबाइल नंबर डालें।');
  if(Date.now()-lastSent<60000)throw Error('दोबारा OTP भेजने के लिए 60 सेकंड पूरे होने दें।');
  clear();
  verifier=new RecaptchaVerifier(auth,container,{size:'invisible'});
  lastSent=Date.now();
  try{return user?await linkWithPhoneNumber(user,'+91'+mobile,verifier):await signInWithPhoneNumber(auth,'+91'+mobile,verifier)}
  catch(e){clear();throw e}
 }};
}

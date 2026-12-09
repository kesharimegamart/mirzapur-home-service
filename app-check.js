// Firebase App Check (reCAPTCHA Enterprise). The site key is public, not a secret.
// Register the web app and monitor verified traffic before enabling enforcement.
import {initializeAppCheck,ReCaptchaEnterpriseProvider} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app-check.js';
const siteKey='6LcK3EIuAAAAAEDhA-ioVFmPhqFyrNQ3NdkVjV2r';
const initialized=new WeakMap();
export function enableAppCheck(app){
 if(initialized.has(app))return initialized.get(app);
 const check=initializeAppCheck(app,{
  provider:new ReCaptchaEnterpriseProvider(siteKey),
  isTokenAutoRefreshEnabled:true
 });
 initialized.set(app,check);
 return check;
}

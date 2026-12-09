// Shared company-only Firebase session across same-origin tabs. Customer, staff and OTP auth stay isolated.
import {auth as baseAuth} from './firebase-config.js';
import {enableAppCheck} from './app-check.js';
import {initializeApp,getApps} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {getAuth,setPersistence,browserLocalPersistence,browserSessionPersistence} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import {getFirestore} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
const app=getApps().find(a=>a.name==='mhs-admin')||initializeApp(baseAuth.app.options,'mhs-admin');
enableAppCheck(app);
export const auth=getAuth(app),db=getFirestore(app);
await auth.authStateReady();
try{await setPersistence(auth,browserLocalPersistence)}
catch(e){console.warn('Persistent company session unavailable; using current tab only',e.code||e.message);await setPersistence(auth,browserSessionPersistence)}

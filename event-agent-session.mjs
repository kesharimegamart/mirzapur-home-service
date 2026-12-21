// A named Firebase app keeps an agent login independent of the owner's login on the same device.
import {auth as baseAuth} from './firebase-config.js';
import {enableAppCheck} from './app-check.js';
import {initializeApp,getApps} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {getAuth,setPersistence,browserLocalPersistence,browserSessionPersistence} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import {getFirestore} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
const app=getApps().find(a=>a.name==='mhs-event-agent')||initializeApp(baseAuth.app.options,'mhs-event-agent');
enableAppCheck(app);
export const auth=getAuth(app),db=getFirestore(app);
await auth.authStateReady();
try{await setPersistence(auth,browserLocalPersistence)}
catch{await setPersistence(auth,browserSessionPersistence)}

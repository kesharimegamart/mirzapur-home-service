// Preserve the isolated, same-tab company session used by admin.html.
import {auth as baseAuth} from './firebase-config.js';
import {initializeApp,getApps} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {getAuth,setPersistence,browserSessionPersistence} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import {getFirestore} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
const app=getApps().find(a=>a.name==='mhs-admin')||initializeApp(baseAuth.app.options,'mhs-admin');
export const auth=getAuth(app),db=getFirestore(app);
await setPersistence(auth,browserSessionPersistence);

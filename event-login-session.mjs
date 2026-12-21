// Reuse the owner's existing company session and its persistence format for both roles.
// Start initialization immediately, leaving Firebase's auth listener to await session restore.
import {auth as baseAuth} from './firebase-config.js';
import {enableAppCheck} from './app-check.js';
import {initializeApp,getApps} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js';
import {getAuth,initializeAuth,browserLocalPersistence,browserSessionPersistence,inMemoryPersistence} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js';
import {getFirestore} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
const existing=getApps().find(a=>a.name==='mhs-admin');
const app=existing||initializeApp(baseAuth.app.options,'mhs-admin');
enableAppCheck(app);
export const auth=existing?getAuth(app):initializeAuth(app,{persistence:[browserLocalPersistence,browserSessionPersistence,inMemoryPersistence]});
export const db=getFirestore(app);

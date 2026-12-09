import {app} from './firebase-config.js';
let messagingModule,functionsModule;
const messagingSDK=()=>messagingModule??=import('https://www.gstatic.com/firebasejs/12.6.0/firebase-messaging.js').catch(e=>{messagingModule=null;throw e});
const functionsSDK=()=>functionsModule??=import('https://www.gstatic.com/firebasejs/12.6.0/firebase-functions.js').catch(e=>{functionsModule=null;throw e});
const VAPID='BF-pdxjWaJkFR7EU5tLTJAYIxa57_4lzE8p_aZm3mhAvxNjIuYP99jmW3_0CLc8QYgbaAntduFLXsCBi9L37BII', STORAGE='mhs-push-binding-v1';
const call=async(auth,data)=>{const {getFunctions,httpsCallable}=await functionsSDK();return httpsCallable(getFunctions(auth.app,'asia-south1'),'mhsPushDevice')(data)};
function binding(){try{return JSON.parse(localStorage.getItem(STORAGE)||'null')}catch{return null}}
function save(v){if(v)localStorage.setItem(STORAGE,JSON.stringify(v));else localStorage.removeItem(STORAGE)}
let registration;
async function worker(){if(!registration)registration=await navigator.serviceWorker.register('./firebase-messaging-sw.js',{scope:'./'});await navigator.serviceWorker.ready;return registration}
export function pushEnabled(auth,role){const b=binding();return !!(typeof Notification!=='undefined'&&Notification.permission==='granted'&&b&&b.uid===auth.currentUser?.uid&&b.role===role)}
export function pushBoundToOther(auth,role){const b=binding();return !!(b&&(b.role!==role||(auth.currentUser&&b.uid!==auth.currentUser.uid)))}
export function customerRegistrationPermission(){
 if(typeof Notification==='undefined'||!('serviceWorker' in navigator)||binding())return Promise.resolve(false);
 try{return (Notification.permission==='granted'?Promise.resolve('granted'):Notification.permission==='default'?Notification.requestPermission():Promise.resolve('denied')).then(p=>p==='granted').catch(()=>false)}catch{return Promise.resolve(false)}
}
export async function enablePush(auth,role,{prompt=true,quiet=false,preserveOther=false}={}){
 const uid=auth.currentUser?.uid;if(!uid)throw Error('Please sign in first.');
 if(!('Notification' in window)||!('serviceWorker' in navigator))throw Error('Use a supported browser, such as Chrome on Android.');
 if(preserveOther&&pushBoundToOther(auth,role))throw Error('Notifications already belong to another account on this browser.');
 const permission=Notification.permission==='granted'?'granted':prompt?await Notification.requestPermission():Notification.permission;
 if(permission!=='granted')throw Error('Notification permission was not granted.');
 const {getMessaging,getToken,isSupported}=await messagingSDK();
 if(!await isSupported())throw Error('This browser does not support mobile push.');
 await listen();
 const token=await getToken(getMessaging(app),{vapidKey:VAPID,serviceWorkerRegistration:await worker()});
 if(!token||auth.currentUser?.uid!==uid)throw Error('Account changed. Please sign in again.');
 if(preserveOther&&pushBoundToOther(auth,role))throw Error('Another account has notifications enabled.');
 await call(auth,{role,token,action:'enable'});
 save({uid,role,token});
 if(!quiet)await (await worker()).showNotification('Mirzapur Home Service',{body:'Mobile notifications enabled on this device.',icon:'./mhs-logo.webp',tag:'mhs-enabled'});
}
export async function disablePush(auth,role){
 const b=binding();if(!b||b.uid!==auth.currentUser?.uid||b.role!==role)return;
 try{await call(auth,{role,token:b.token,action:'disable'})}
 catch(e){const {isSupported,deleteToken,getMessaging}=await messagingSDK();if(await isSupported())await deleteToken(getMessaging(app));else throw e}
 save(null);
}
export async function revokePushBeforeLogout(auth,role){
 try{await disablePush(auth,role)}catch(e){console.warn('Push revocation failed',e.code||e.message);throw Error('Turn off notifications in browser settings, then sign out.')}
}
let listening=false;
async function listen(){
 if(listening)return;
 const {isSupported,onMessage,getMessaging}=await messagingSDK();
 if(listening||!await isSupported()||listening)return;
 listening=true;
 onMessage(getMessaging(app),p=>{
  if(!p.notification)return;
  const b=binding();if(!b)return;
  const path=b.role==='admin'?'/admin.html':(p.fcmOptions?.link?.endsWith('/orders.html')?'/orders.html':'/login.html');
  void worker().then(r=>r.showNotification(p.notification.title||'Mirzapur Home Service',{body:p.notification.body||'',icon:'./mhs-logo.webp',tag:p.messageId||'mhs-message',data:{mhsLocalPath:path}})).catch(()=>{});
 });
}
export async function testPush(auth,role){
 const b=binding();if(!b||b.uid!==auth.currentUser?.uid||b.role!==role)throw Error('Enable notifications first.');
 await listen();await call(auth,{role,token:b.token,action:'test'});
}
if(typeof Notification!=='undefined'&&Notification.permission==='granted'&&'serviceWorker' in navigator&&binding())void listen().catch(()=>{});

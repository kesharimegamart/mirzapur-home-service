import {createHash} from 'node:crypto';
import {getFirestore,FieldValue,FieldPath} from 'firebase-admin/firestore';
import {getMessaging} from 'firebase-admin/messaging';
import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {onDocumentCreated,onDocumentWritten} from 'firebase-functions/v2/firestore';
import {logger} from 'firebase-functions';
const region='asia-south1', origin='https://gomirzapurhomeservice.com';
const db=()=>getFirestore(), devices=()=>db().collection('privatePushDevices');
const hash=s=>createHash('sha256').update(s).digest('hex');
const roleDoc=(uid,role)=>db().collection(role==='admin'?'admins':'customers').doc(uid);
function active(s,role){return s.exists&&(role==='admin'?s.data().active===true:(s.data().accountStatus||'active')==='active')}
const validToken=t=>typeof t==='string'&&t.length>=20&&t.length<=4096&&/^[A-Za-z0-9_:.-]+$/.test(t);
const validRole=r=>r==='admin'||r==='customer';
const url=(role,route)=>origin+(role==='admin'?(route==='shopping'?'/orders.html?mode=company':'/admin.html'):route==='shopping'?'/orders.html':'/login.html');
function message(role,title,body,route,tag){return {notification:{title,body},webpush:{headers:{TTL:'3600',Urgency:'normal'},notification:{icon:origin+'/mhs-logo.webp',tag:hash(tag).slice(0,24)},fcmOptions:{link:url(role,route)}}}}
export const mhsPushDevice=onCall({region,enforceAppCheck:true,maxInstances:3,timeoutSeconds:30},async req=>{
 const uid=req.auth?.uid,{role,token,action}=req.data||{};
 if(!uid)throw new HttpsError('unauthenticated','Sign in first.');
 if(!validRole(role)||!validToken(token)||!['enable','disable','test'].includes(action))throw new HttpsError('invalid-argument','Invalid notification request.');
 const ref=devices().doc(hash(token));
 if(action==='disable'){await db().runTransaction(async tx=>{const s=await tx.get(ref);if(s.exists&&s.data().uid===uid&&s.data().role===role)tx.delete(ref)});return {enabled:false}}
 if(action==='test'){
  await db().runTransaction(async tx=>{
   const [profile,s]=await Promise.all([tx.get(roleDoc(uid,role)),tx.get(ref)]);
   if(!active(profile,role)||!s.exists||s.data().uid!==uid||s.data().role!==role)throw new HttpsError('permission-denied','Enable notifications first.');
   if(Date.now()-(s.data().lastTestAt?.toMillis()||0)<60000)throw new HttpsError('resource-exhausted','One test per minute.');
   tx.update(ref,{lastTestAt:FieldValue.serverTimestamp()});
  });
  await getMessaging().send({...message(role,'Mirzapur Home Service','Test notification — your mobile push is working.','account',uid+'-test'),token});
  return {sent:true};
 }
 await db().runTransaction(async tx=>{
  const [profile,old,list]=await Promise.all([tx.get(roleDoc(uid,role)),tx.get(ref),tx.get(devices().where('uid','==',uid).limit(12))]);
  if(!active(profile,role))throw new HttpsError('permission-denied','Account not active.');
  if(old.exists&&old.data().uid===uid&&old.data().role===role&&Date.now()-(old.data().updatedAt?.toMillis()||0)<60000)throw new HttpsError('resource-exhausted','Please try again after one minute.');
  const others=list.docs.filter(d=>d.id!==ref.id).sort((a,b)=>(a.data().updatedAt?.toMillis()||0)-(b.data().updatedAt?.toMillis()||0));
  while(others.length>=5)tx.delete(others.shift().ref);
  tx.set(ref,{uid,role,token,updatedAt:FieldValue.serverTimestamp()});
 });
 return {enabled:true};
});
async function deliver(role,uid,title,body,route,tag){
 let q=uid?devices().where('uid','==',uid):devices().where('role','==',role);
 q=q.orderBy(FieldPath.documentId());let cursor=null,sent=0;
 do{
  const page=await (cursor?q.startAfter(cursor):q).limit(200).get();
  if(page.empty)break;
  const cache=new Map(), eligible=[];
  for(const d of page.docs){const v=d.data();if(v.role!==role||!validToken(v.token)||typeof v.uid!=='string')continue;
   if(!cache.has(v.uid))cache.set(v.uid,roleDoc(v.uid,role).get().then(s=>active(s,role)));
  }
  await Promise.all(cache.values());
  for(const d of page.docs){const v=d.data();if(v.role===role&&validToken(v.token)&&cache.has(v.uid)&&await cache.get(v.uid))eligible.push(d)}
  if(eligible.length){
   const result=await getMessaging().sendEachForMulticast({...message(role,title,body,route,tag),tokens:eligible.map(d=>d.data().token)});
   sent+=result.successCount;
   await Promise.all(result.responses.map(async(r,i)=>{
    if(!r.success&&['messaging/registration-token-not-registered','messaging/invalid-registration-token'].includes(r.error?.code)){
     const old=eligible[i];await db().runTransaction(async tx=>{const now=await tx.get(old.ref);if(now.exists&&now.updateTime.isEqual(old.updateTime))tx.delete(old.ref)});
    }
   }));
   if(result.failureCount)logger.warn('Push delivery failures',{count:result.failureCount});
  }
  cursor=page.docs.at(-1);if(page.size<200)break;
 }while(cursor);
 return sent;
}
const opts=document=>({region,document,maxInstances:3,timeoutSeconds:300,retry:false});
const fresh=e=>!e.time||Date.now()-Date.parse(e.time)<86400000;
export const mhsPushNewCustomer=onDocumentCreated(opts('customers/{uid}'),async e=>{
 if(!fresh(e)||!e.data?.exists)return;
 await deliver('admin',null,'New customer registered','A new customer has registered. Open Admin Panel.','admin',e.id);
});
const labels={approved:'Approved',rejected:'Rejected',accepted:'Accepted',completed:'Completed',paid:'Paid',requested:'Requested',quoted:'Quote ready',confirmed:'Confirmed',payment_pending:'Payment under review',packed:'Packed',dispatched:'Dispatched',delivered:'Delivered',cancelled:'Cancelled',cancel_requested:'Cancellation requested',refund_review:'Refund under review',partially_refunded:'Partially refunded',refunded:'Refunded'};
function requests(collection,label,route){return onDocumentWritten(opts(collection+'/{id}'),async e=>{
 if(!fresh(e))return;const before=e.data?.before,after=e.data?.after;if(!after?.exists)return;
 const v=after.data(),old=before?.exists?before.data():null;
 if(!old){await deliver('admin',null,'New '+label,'A new request is available. Open Admin Panel.','admin',e.id);return}
 if(old.status===v.status||!Object.hasOwn(labels,v.status)||typeof v.customerUid!=='string')return;
 await deliver('customer',v.customerUid,label+' update','Your request: '+labels[v.status]+'. Open your account for details.',route,e.id);
 if(['payment_pending','cancel_requested'].includes(v.status))await deliver('admin',null,label+' needs review','Open Admin Panel for details.','admin',e.id+'-admin');
})}
export const mhsPushPayment=requests('paymentRequests','Payment','account');
export const mhsPushPlanDelivery=requests('serviceRequests','Plan delivery','account');
export const mhsPushSingleDelivery=requests('singleDeliveryRequests','Single delivery','account');
const itemName=(v,id)=>{const i=(v.lines||[]).findIndex(l=>l.productId===id);return String(v.itemNames?.[i]||'सामान').replace(/[\r\n]/g,' ').slice(0,45)};
const etaText=s=>{const t=s?.eta?.toDate?.();return t instanceof Date&&!Number.isNaN(t.getTime())?new Intl.DateTimeFormat('hi-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}).format(t):'समय देखें'};
const orderSummary=(v,items)=>items.slice(0,2).map(s=>itemName(v,s.productId)+' — '+etaText(s)).join(' · ')+(items.length>2?' +'+(items.length-2)+' सामान':'');
export const mhsPushShopping=onDocumentWritten(opts('shopPurchaseRequests/{id}'),async e=>{
 if(!fresh(e)||!e.data?.after?.exists)return;const v=e.data.after.data(),old=e.data.before?.exists?e.data.before.data():null;
 if(!old){await deliver('admin',null,'नया Shopping Order','नया ऑर्डर आया है। डिलीवरी समय तय करें।','shopping',e.id);return}
 if(typeof v.customerUid!=='string')return;
 const schedule=Array.isArray(v.deliverySchedule)?v.deliverySchedule:[],prior=Array.isArray(old.deliverySchedule)?old.deliverySchedule:[];
 let title='',body='';
 if(v.status==='quoted'&&old.status!=='quoted'){title='आपका ऑर्डर स्वीकार हुआ';body=(schedule.length?orderSummary(v,schedule)+'. ':'')+'डिलीवरी समय और सामान की पुष्टि करें।'}
 else if(v.status==='confirmed'&&old.status!=='confirmed'){title='ऑर्डर की पुष्टि हो गई';body='आपका अंतिम बिल और डिलीवरी समय My Orders में देखें।'}
 else if(v.status==='cancelled'&&old.status!=='cancelled'){title='ऑर्डर रद्द हुआ';body='विवरण My Orders में देखें।'}
 else {const changed=schedule.filter(s=>{const p=prior.find(x=>x.productId===s.productId);return p&&p.status!==s.status&&['packed','dispatched','delivered'].includes(s.status)});if(changed.length){const s=changed[0],label={packed:'पैक हो गया',dispatched:'रास्ते में है',delivered:'डिलीवर हो गया'}[s.status];title=v.status==='delivered'?'पूरा ऑर्डर डिलीवर हुआ':'सामान की डिलीवरी अपडेट';body=itemName(v,s.productId)+' — '+label+(changed.length>1?' और अन्य सामान':'')+'। My Orders देखें।'}else if(old.status!==v.status&&Object.hasOwn(labels,v.status)){title='Shopping Order Update';body=labels[v.status]+' · My Orders देखें।'}}
 if(title)await deliver('customer',v.customerUid,title,body,'shopping',e.id);
 if(old.status!==v.status&&['confirmed','payment_pending','cancel_requested'].includes(v.status))await deliver('admin',null,'Shopping Order Update',v.status==='confirmed'?'ग्राहक ने सामान और समय स्वीकार किया।':'ऑर्डर की समीक्षा करें।','shopping',e.id+'-admin');
});
export const mhsPushShopOrder=requests('shopOrders','Shopping order','shopping');
export const mhsPushWithdrawal=requests('withdrawalRequests','Withdrawal','account');
export const mhsPushNotice=onDocumentWritten(opts('companyNotices/customers'),async e=>{
 if(!fresh(e))return;const after=e.data?.after,before=e.data?.before;if(!after?.exists)return;const v=after.data(),old=before?.exists?before.data():null;
 if(v.enabled!==true||!v.title||!v.body||(old?.enabled===true&&old.title===v.title&&old.body===v.body))return;
 await deliver('customer',null,'Mirzapur Home Service — Important notice','A new company notice is available. Open your account.','account',e.id);
});

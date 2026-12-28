import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {initializeApp} from 'firebase-admin/app';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import {createHash} from 'node:crypto';
import {C,day,MAX,reference,PRICING_VERSION} from './model.mjs';
import {collectionRow,validPayment,deliveryQuote} from './shared.mjs';
initializeApp();
const db=getFirestore(), opts={region:'asia-south1',maxInstances:5,timeoutSeconds:60};
const stamp=()=>FieldValue.serverTimestamp();
const ref=(c,id)=>id?db.collection(c).doc(id):db.collection(c).doc();
const err=(code,message)=>new HttpsError(code,message);
const uidOf=r=>{if(!r.auth?.uid)throw err('unauthenticated','पहले लॉगिन करें।');return r.auth.uid;};
const checkId=v=>{if(typeof v!=='string'||!v||v.length>128||v.includes('/'))throw err('invalid-argument','रिकॉर्ड ID सही नहीं है।');return v;};
const txt=(v,max,required=false)=>{const s=String(v??'').trim();if(s.length>max||required&&!s)throw err('invalid-argument','जानकारी जाँचें।');return s;};
const integer=(v,min=0)=>{if(!Number.isSafeInteger(v)||v<min||v>MAX)throw err('invalid-argument','रकम जाँचें।');return v;};
const lockedId=(uid,token)=>createHash('sha256').update(uid+':'+token).digest('hex');
const token=v=>{if(typeof v!=='string'||!/^[-\w]{16,80}$/.test(v))throw err('invalid-argument','रिक्वेस्ट ID सही नहीं है।');return v;};
async function active(tx,uid,role){const s=await (tx?tx.get(ref(role==='admin'?'admins':'staff',uid)):ref(role==='admin'?'admins':'staff',uid).get());const p=s.data();if(!p||(role==='admin'?p.active!==true:p.status!=='active'))throw err('permission-denied','सक्रिय टीम लॉगिन आवश्यक है।');return p;}
function receiptView(id,r){return {id,accountId:r.accountId,amount:r.amount,collectorName:r.collectorName,method:r.method,createdAt:r.createdAt?.toMillis?.()||Date.now()};}
export const emiSharedListV3=onCall(opts,async request=>{
 const uid=uidOf(request);await active(null,uid,'staff');
 const snap=await db.collection(C.accounts).limit(2001).get();
 if(snap.size>2000)throw err('resource-exhausted','कलेक्शन सूची बड़ी है; ऑफिस से संपर्क करें।');
 const accounts=snap.docs.map(s=>({id:s.id,...s.data()}));
 const refs=accounts.filter(a=>a.lastReceiptId&&a.lastReceiptId!=='none').map(a=>ref(C.receipts,a.lastReceiptId));
 const last=new Map();for(let i=0;i<refs.length;i+=100){for(const s of await db.getAll(...refs.slice(i,i+100)))if(s.exists)last.set(s.id,s.data());}
 const now=day(),rows=accounts.map(a=>collectionRow(a.id,a,last.get(a.lastReceiptId),now)).filter(Boolean);
 const received=await db.collection(C.receipts).where('collectorUid','==',uid).get();
 const today=received.docs.filter(s=>s.data().createdAt&&day(s.data().createdAt.toMillis())===now&&!s.data().advance).map(s=>receiptView(s.id,s.data()));
 await active(null,uid,'staff');
 return {rows,today};
});
export const emiSharedCashV3=onCall(opts,async request=>{
 const uid=uidOf(request),p=request.data||{},id=checkId(p.accountId),amount=integer(p.amount,1),key=token(p.token),rid=lockedId(uid,key),rr=ref(C.receipts,rid),ar=ref(C.accounts,id),cr=ref(C.cash,uid);
 await db.runTransaction(async tx=>{
  const actor=await active(tx,uid,'staff'),prior=await tx.get(rr);
  if(prior.exists){const r=prior.data();if(r.accountId!==id||r.amount!==amount||r.collectorUid!==uid)throw err('already-exists','रिक्वेस्ट पहले इस्तेमाल हुई।');return;}
  const a=(await tx.get(ar)).data(),c=(await tx.get(cr)).data()||{received:0,handed:0,lastHandoverId:''};
  if(!a)throw err('not-found','खाता नहीं मिला।');
  let paid;try{paid=validPayment(a,amount,p.revision);}catch(e){throw err('failed-precondition',e.message);}
  const r={accountId:id,customerUid:a.customerUid,amount,paidAfter:paid,method:'cash',reference:'',collectorUid:uid,collectorName:txt(actor.name||'Staff',100),advance:false,createdAt:stamp()};
  tx.update(ar,{paid,lastReceiptId:rid,updatedAt:stamp()});
  tx.create(rr,r);
  tx.set(cr,{received:c.received+amount,handed:c.handed,lastHandoverId:c.lastHandoverId||'',lastReceiptId:rid,updatedAt:stamp()});
 });
 const r=(await rr.get()).data();return receiptView(rid,r);
});
export const emiDeliverV3=onCall(opts,async request=>{
 const uid=uidOf(request),p=request.data||{},customerUid=checkId(p.customerUid),key=token(p.token),id=lockedId(uid,key),account=ref(C.accounts,id),rr=ref(C.receipts,id+'-advance');
 const productName=txt(p.productName,100,true),productId=p.productId?checkId(p.productId):'custom',serial=txt(p.serial,100),address=txt(p.address,500);
 const cash=integer(p.cash,100),advance=integer(p.advance,1),cost=integer(p.cost),startDay=p.startDay,method=p.method;
 if(!Number.isInteger(startDay)||startDay<day()||startDay>day()+30||!['cash','upi'].includes(method)||p.confirmed!==true||!['identity','cheque','photos','agreement'].every(k=>p.docs?.[k]===true))throw err('invalid-argument','दस्तावेज, डिलीवरी, भुगतान और तारीख की पुष्टि करें।');
 let q,utr;try{q=deliveryQuote({cash,days:p.days,advance});if(method==='upi')utr=reference(p.reference);}catch(e){throw err('invalid-argument',e.message);}
 const demandId=p.demandId?checkId(p.demandId):null;
 await db.runTransaction(async tx=>{
  await active(tx,uid,'admin');const old=await tx.get(account);if(old.exists){const a=old.data();if(a.customerUid!==customerUid||a.productName!==productName||a.total!==q.total)throw err('already-exists','रिक्वेस्ट पहले इस्तेमाल हुई।');return;}
  const c=(await tx.get(ref('customers',customerUid))).data();if(!c||(c.accountStatus||'active')!=='active')throw err('failed-precondition','सक्रिय Customer ID नहीं मिली।');
  let dm;if(demandId){dm=await tx.get(ref('mhsEmiDemandV1',demandId));if(!dm.exists||dm.data().customerUid!==customerUid||dm.data().status==='closed')throw err('failed-precondition','रिक्वेस्ट पहले बंद हो चुकी है।');}
  if(productId!=='custom'){const product=(await tx.get(ref(C.catalog,productId))).data();if(!product||product.name!==productName)throw err('failed-precondition','सामान बदल चुका है।');}
  if(utr&&(await tx.get(ref(C.utr,utr))).exists)throw err('already-exists','यह UTR पहले जमा है।');
  const a={customerUid,customerName:txt(c.name||'Customer',100),customerMobile:txt(c.mobile||c.phone,30),address:address||txt([c.deliveryAddress?.house,c.deliveryAddress?.area,c.deliveryAddress?.address,c.deliveryAddress?.landmark].filter(Boolean).join(', '),500),productId,productName,serial,cashPrice:cash,days:q.days,advance,total:q.total,pricingVersion:PRICING_VERSION,paid:advance,startDay,staffUid:'',staffName:'',lastReceiptId:rr.id,docs:{identity:true,cheque:true,photos:true,agreement:true},createdAt:stamp(),updatedAt:stamp()};
  tx.create(account,a);tx.create(ref(C.accountCosts,id),{cost,extraCost:0,updatedAt:stamp()});
  tx.create(rr,{accountId:id,customerUid,amount:advance,paidAfter:advance,method,reference:utr||'',collectorUid:uid,collectorName:'Owner Admin',advance:true,createdAt:stamp()});
  if(utr)tx.create(ref(C.utr,utr),{receiptId:rr.id});
  if(dm)tx.update(dm.ref,{status:'closed',updatedAt:stamp(),accountId:id});
 });
 return {id};
});

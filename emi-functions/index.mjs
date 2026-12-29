import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {initializeApp} from 'firebase-admin/app';
import {getFirestore,FieldValue,FieldPath,Timestamp} from 'firebase-admin/firestore';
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
function receiptView(id,r){return {id,accountId:r.accountId,amount:r.amount,collectorName:r.collectorName,method:r.method,createdAt:r.createdAt?.toMillis?.()||Date.now(),voided:!!r.voidedBy,correction:!!r.correctionOf};}
export const emiSharedListV3=onCall(opts,async request=>{
 const uid=uidOf(request);await active(null,uid,'staff');
 const accounts=[];
 const scan=db.collection(C.accounts).orderBy(FieldPath.documentId()).limit(400);
 let cursor;
 for(;;){
  const batch=await (cursor?scan.startAfter(cursor):scan).get();
  for(const x of batch.docs){const a=x.data();if(a.paid<a.total||!a.updatedAt?.toMillis||day(a.updatedAt.toMillis())===day())accounts.push({id:x.id,...a});}
  if(batch.size<400)break;
  cursor=batch.docs[batch.docs.length-1];
  await active(null,uid,'staff');
 }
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
  if(prior.exists){const r=prior.data();if(r.voidedBy)throw err('failed-precondition','इस रसीद का सुधार हो चुका है।');if(r.accountId!==id||r.amount!==amount||r.collectorUid!==uid)throw err('already-exists','रिक्वेस्ट पहले इस्तेमाल हुई।');return;}
  const a=(await tx.get(ar)).data(),c=(await tx.get(cr)).data()||{received:0,handed:0,lastHandoverId:''};
  if(!a)throw err('not-found','खाता नहीं मिला।');
  let paid;try{paid=validPayment(a,amount,p.revision);}catch(e){throw err('failed-precondition',e.message);}
  const limit=(await tx.get(ref('mhsEmiAgentLimitsV1',uid))).data()?.limit;
  if(Number.isSafeInteger(limit)&&c.received-c.handed+amount>limit)throw err('failed-precondition','नकद सीमा पार होगी। पहले ऑफिस में जमा करें।');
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
  
  if(utr)await availableBankReference(tx,utr);
  const a={customerUid,customerName:txt(c.name||'Customer',100),customerMobile:txt(c.mobile||c.phone,30),address:address||txt([c.deliveryAddress?.house,c.deliveryAddress?.area,c.deliveryAddress?.address,c.deliveryAddress?.landmark].filter(Boolean).join(', '),500),productId,productName,serial,cashPrice:cash,days:q.days,advance,total:q.total,pricingVersion:PRICING_VERSION,paid:advance,startDay,staffUid:'',staffName:'',lastReceiptId:rr.id,docs:{identity:true,cheque:true,photos:true,agreement:true},createdAt:stamp(),updatedAt:stamp()};
  tx.create(account,a);tx.create(ref(C.accountCosts,id),{cost,extraCost:0,updatedAt:stamp()});
  tx.create(rr,{accountId:id,customerUid,amount:advance,paidAfter:advance,method,reference:utr||'',collectorUid:uid,collectorName:'Owner Admin',advance:true,createdAt:stamp()});
  if(utr)tx.create(ref(C.utr,utr),{receiptId:rr.id});
  if(dm)tx.update(dm.ref,{status:'closed',updatedAt:stamp(),accountId:id});
 });
 return {id};
});

// V4 adds only limited collection fields. Existing V3 endpoints remain compatible.
import {paymentOptions,installmentLedger,paymentAllocation,monthKey,receiptTime} from './ledger.mjs';
const shortCode=l=>typeof l?.displayId==='string'&&/^MHS-C\d{4,8}$/.test(l.displayId)&&l.kind==='customer'?l.displayId.slice(4):'';
const getCode=async uid=>shortCode((await ref('accountLabels',uid).get()).data());
async function viewReceiptV4(id,r,a,code){
 const alloc=paymentAllocation(a,r);
 return {...receiptView(id,r),...alloc,customerCode:code,customerName:a.customerName||'Customer',productName:a.productName,mobile:a.customerMobile||'',advance:!!r.advance};
}
export const emiSharedListV4=onCall(opts,async request=>{
 const uid=uidOf(request);
 const result=await emiSharedListV3.run(request);
 const allIds=[...new Set([...result.rows.map(r=>r.id),...result.today.map(r=>r.accountId)])];
 const accounts=new Map(),labels=new Map(),receiptDocs=new Map();
 for(let i=0;i<allIds.length;i+=100){for(const s of await db.getAll(...allIds.slice(i,i+100).map(id=>ref(C.accounts,id))))if(s.exists)accounts.set(s.id,s.data());}
 const customerIds=[...new Set([...accounts.values()].map(a=>a.customerUid))];
 for(let i=0;i<customerIds.length;i+=100){for(const s of await db.getAll(...customerIds.slice(i,i+100).map(id=>ref('accountLabels',id))))if(s.exists)labels.set(s.id,shortCode(s.data()));}
 for(let i=0;i<result.today.length;i+=100){for(const s of await db.getAll(...result.today.slice(i,i+100).map(r=>ref(C.receipts,r.id))))if(s.exists)receiptDocs.set(s.id,s.data());}
 const rows=result.rows.map(r=>{const a=accounts.get(r.id);return {...r,customerCode:labels.get(a?.customerUid)||'',options:a&&a.lastReceiptId===r.revision?paymentOptions(a):[]};});
 const today=[];for(const r of result.today){const a=accounts.get(r.accountId),v=receiptDocs.get(r.id);if(a&&v)today.push(await viewReceiptV4(r.id,v,a,labels.get(a.customerUid)||''));}
 await active(null,uid,'staff');
 return {rows,today};
});
export const emiSharedCashV4=onCall(opts,async request=>{
 const uid=uidOf(request),r=await emiSharedCashV3.run(request);
 const [rs,as]=await Promise.all([ref(C.receipts,r.id).get(),ref(C.accounts,r.accountId).get()]);
 const receipt=rs.data(),a=as.data();
 if(!receipt||!a||receipt.collectorUid!==uid)throw err('failed-precondition','रसीद उपलब्ध नहीं। सूची रीफ्रेश करें।');
 await active(null,uid,'staff');
 return viewReceiptV4(r.id,receipt,a,await getCode(a.customerUid));
});
export const emiStaffStatementV4=onCall(opts,async request=>{
 const uid=uidOf(request);await active(null,uid,'staff');
 const accountId=checkId(request.data?.accountId),month=txt(request.data?.month,7,true);
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw err('invalid-argument','महीना सही चुनें।');
 const a=(await ref(C.accounts,accountId).get()).data();
 if(!a)throw err('not-found','खाता नहीं मिला।');
 const snap=await db.collection(C.receipts).where('accountId','==',accountId).limit(2001).get();
 if(snap.size>2000)throw err('resource-exhausted','रिकॉर्ड अधिक हैं। ऑफिस से संपर्क करें।');
 const rs=snap.docs.map(s=>({id:s.id,...s.data()})),ledger=installmentLedger(a,rs).filter(r=>monthKey(r.date)===month);
 const receipts=rs.filter(r=>!r.advance&&receiptTime(r)!==null&&monthKey(day(receiptTime(r)))===month).map(r=>({id:r.id,amount:r.amount,collectorName:r.collectorName,method:r.method,createdAt:receiptTime(r),voided:!!r.voidedBy,correction:!!r.correctionOf,...paymentAllocation(a,r)}));
 await active(null,uid,'staff');
 return {customerName:a.customerName,customerCode:await getCode(a.customerUid),productName:a.productName,ledger,receipts};
});
// Check legacy customer numbers after OTP proves possession. No customer data is returned.
export const emiCheckRegistrationV4=onCall(opts,async request=>{
 const uid=uidOf(request),verified=request.auth?.token?.phone_number;
 if(typeof verified!=='string'||!/^\+91[6-9]\d{9}$/.test(verified))throw err('permission-denied','पहले मोबाइल OTP सत्यापित करें।');
 const mobile=verified.slice(-10),variants=[mobile,verified,'91'+mobile,'0'+mobile,Number(mobile)];
 for(const field of ['mobile','phone']){const s=await db.collection('customers').where(field,'in',variants).limit(10).get();if(s.docs.some(d=>d.id!==uid))return {duplicate:true};}
 return {duplicate:false};
});

export const emiAgentLimitV5=onCall(opts,async request=>{
 const owner=uidOf(request),staffUid=checkId(request.data?.staffUid);
 const r=ref('mhsEmiAgentLimitsV1',staffUid),change=request.data?.action==='save';
 const audit=ref('mhsEmiAgentLimitLogV1');
 return db.runTransaction(async tx=>{
  await active(tx,owner,'admin');
  if(request.data?.action==='features')return {officeV6:true};
  if(!(await tx.get(ref('staff',staffUid))).exists)throw err('not-found','एजेंट नहीं मिला।');
  const old=(await tx.get(r)).data()||{};
  if(!change)return {limit:old.limit??null,version:old.version||0};
  if(request.data.version!==(old.version||0))throw err('failed-precondition','सेटिंग बदल गई। फिर खोलें।');
  const limit=request.data.limit===null?null:integer(request.data.limit,0);
  const next={limit,version:(old.version||0)+1,updatedAt:stamp(),updatedBy:owner};
  tx.set(r,next);tx.create(audit,{...next,staffUid,previous:old.limit??null});
  return {limit,version:next.version};
 });
});

/* V15: append-only accounting adjustments; originals remain available for audit. */
import {officeAdjustment,receiptReversal,dailyTotals,dayAgentBalances} from './accounting.mjs';
const adjustmentId=(prefix,owner,key)=>prefix+lockedId(owner,token(key));
const reasonOf=v=>{const s=txt(v,250,true);if(s.length<5)throw err('invalid-argument','सुधार का स्पष्ट कारण लिखें।');return s;};
const financialError=e=>err('failed-precondition',e.message);
export const emiCorrectOfficeV5=onCall(opts,async request=>{
 const owner=uidOf(request),p=request.data||{},originalId=checkId(p.originalId),corrected=integer(p.corrected,0),reason=reasonOf(p.reason);
 const original=ref(C.handover,originalId),id=adjustmentId(originalId.startsWith('online_v12_')?'online_v12_adjust_':'cash_v15_adjust_',owner,p.token),adj=ref(C.handover,id);
 return db.runTransaction(async tx=>{
  await active(tx,owner,'admin');
  const prior=await tx.get(adj);
  if(prior.exists){const d=prior.data();if(d.correctionOf!==originalId||d.correctedTo!==corrected||d.reason!==reason)throw err('already-exists','यह रिक्वेस्ट पहले उपयोग हुई।');return {id,amount:d.amount};}
  const old=(await tx.get(original)).data();if(!old||old.correctionOf)throw err('not-found','मूल जमा नहीं मिली।');
  const staffUid=checkId(old.staffUid),cashRef=ref(C.cash,staffUid),c=(await tx.get(cashRef)).data();
  let result;try{result=officeAdjustment(old,c,corrected,p.version);}catch(e){throw financialError(e);}
  tx.update(original,{correctedTo:corrected,correctionVersion:result.version,lastCorrectionId:id});
  tx.create(adj,{staffUid,amount:result.delta,recordedBy:owner,createdAt:stamp(),correctionOf:originalId,correctedTo:corrected,reason});
  tx.update(cashRef,{handed:result.handed,lastHandoverId:id,updatedAt:stamp()});
  return {id,amount:result.delta};
 });
});
async function reverseReceipt(request,method){
 const owner=uidOf(request),p=request.data||{},originalId=checkId(p.originalId),reason=reasonOf(p.reason);
 const rr=ref(C.receipts,originalId),id=adjustmentId('reverse_v15_',owner,p.token),adj=ref(C.receipts,id);
 return db.runTransaction(async tx=>{
  await active(tx,owner,'admin');
  const prior=await tx.get(adj);if(prior.exists){const d=prior.data();if(d.correctionOf!==originalId||d.reason!==reason)throw err('already-exists','रिक्वेस्ट पहले उपयोग हुई।');return {id};}
  const old=(await tx.get(rr)).data();if(!old)throw err('not-found','मूल रसीद नहीं मिली।');
  const ar=ref(C.accounts,checkId(old.accountId)),a=(await tx.get(ar)).data();
  const collector=checkId(old.collectorUid),cashRef=ref(C.cash,collector),c=(await tx.get(cashRef)).data();
  const staffRecord=(await tx.get(ref('staff',collector))).data(),adminRecord=(await tx.get(ref('admins',collector))).data();
  if(old.method!==method||a?.chequeReturnedAt)throw err('failed-precondition','माध्यम या चेक वापसी का रिकॉर्ड जाँचें।');
  const viaAgent=!!staffRecord&&!adminRecord;
  if(method==='upi'&&viaAgent)throw err('failed-precondition','UPI कलेक्टर जाँचें।');
  if((!staffRecord&&!adminRecord)||(staffRecord&&adminRecord))throw err('failed-precondition','कलेक्टर की पहचान अलग से मिलाएँ।');
  let result;try{result=receiptReversal(originalId,old,a,viaAgent?c:null,viaAgent,method);}catch(e){throw financialError(e);}
  tx.update(rr,{voidedBy:id,voidedAt:stamp(),voidedByAdmin:owner});
  tx.create(adj,{accountId:old.accountId,customerUid:old.customerUid,amount:-old.amount,paidAfter:result.paid,method,reference:old.reference||'',collectorUid:collector,collectorName:old.collectorName,advance:false,createdAt:stamp(),correctionOf:originalId,correctedBy:owner,reason});
  tx.update(ar,{paid:result.paid,lastReceiptId:id,updatedAt:stamp()});
  if(viaAgent)tx.update(cashRef,{received:result.received,lastReceiptId:id,updatedAt:stamp()});
  return {id};
 });
}
export const emiReverseCashReceiptV5=onCall(opts,request=>reverseReceipt(request,'cash'));
export const emiReverseUpiV6=onCall(opts,request=>reverseReceipt(request,'upi'));
// Closed past-day snapshots are immutable. All ordinary payments and reversals
// are server-timestamped on the actual entry day; older totals cannot be backdated.
export const emiCloseDayV5=onCall({...opts,timeoutSeconds:120},async request=>{
 const owner=uidOf(request),date=request.data?.date;
 if(!Number.isInteger(date)||date<20000||date>=day())throw err('invalid-argument','केवल पिछली पूर्ण तारीख बंद करें।');
 const id=new Date(date*86400000).toISOString().slice(0,10),r=ref('mhsEmiDayCloseV1',id),save=request.data?.action==='close';
 return db.runTransaction(async tx=>{
  await active(tx,owner,'admin');
  const old=await tx.get(r);if(old.exists){const {closedAt,...snapshot}=old.data();return {closed:true,snapshot,closedAt:closedAt?.toMillis()||0};}
  if(!save)return {closed:false};
  const start=Timestamp.fromMillis(date*86400000-19800000),end=Timestamp.fromMillis((date+1)*86400000-19800000);
  const query=c=>db.collection(c).where('createdAt','>=',start).where('createdAt','<',end);
  const later=c=>db.collection(c).where('createdAt','>=',end);
  const [rs,hs,cashRows,lr,lh]=await Promise.all([tx.get(query(C.receipts)),tx.get(query(C.handover)),tx.get(db.collection(C.cash)),tx.get(later(C.receipts)),tx.get(later(C.handover))]);
  const rows=s=>s.docs.map(d=>({id:d.id,...d.data()}));
  const receipts=rows(rs),handovers=rows(hs);
  let totals,byAgent;try{totals=dailyTotals(receipts,handovers);byAgent=dayAgentBalances(rows(cashRows),receipts,handovers,rows(lr),rows(lh));}catch(e){throw financialError(e);}
  const snapshot={date,id,...totals,byAgent,closedBy:owner};
  tx.create(r,{...snapshot,closedAt:stamp()});
  return {closed:true,snapshot};
 });
});


// Server transactions keep lifetime totals separate from per-entry limits.
const bankKey=code=>'online_v12_'+createHash('sha256').update(code).digest('hex');
async function availableBankReference(tx,code){
 const [used,office,claim]=await Promise.all([tx.get(ref(C.utr,code)),tx.get(ref(C.handover,bankKey(code))),tx.get(ref(C.claims,code))]);
 if(used.exists||office.exists||claim.data()?.status==='pending')throw err('already-exists','बैंक रेफरेंस पहले से दर्ज है या जाँच में है।');
}
export const emiOfficeV6=onCall(opts,async request=>{
 const owner=uidOf(request),p=request.data||{},staffUid=checkId(p.staffUid),amount=integer(p.amount,1),key=token(p.token);
 if(!['cash','online'].includes(p.mode))throw err('invalid-argument','जमा का तरीका चुनें।');
 const code=p.mode==='online'?reference(p.reference):'',id=code?bankKey(code):'cash_v12_'+key;
 const cr=ref(C.cash,staffUid),hr=ref(C.handover,id);
 return db.runTransaction(async tx=>{
  await active(tx,owner,'admin');
  const prior=(await tx.get(hr)).data();
  if(prior){
   if(prior.requestId===key&&prior.recordedBy===owner&&prior.staffUid===staffUid&&prior.amount===amount)return {id};
   throw err('already-exists','जमा पहले दर्ज हो चुकी है।');
  }
  const c=(await tx.get(cr)).data();
  if(!c||c.handed!==p.handed||c.received!==p.received||!Number.isSafeInteger(c.received)||!Number.isSafeInteger(c.handed)||c.handed<0||amount>c.received-c.handed)throw err('failed-precondition','एजेंट का नया हिसाब मिलाएँ।');
  if(code)await availableBankReference(tx,code);
  tx.create(hr,{staffUid,amount,recordedBy:owner,requestId:key,createdAt:stamp()});
  tx.update(cr,{handed:c.handed+amount,lastHandoverId:id,updatedAt:stamp()});
  return {id};
 });
});
export const emiChequeReturnV6=onCall(opts,async request=>{
 const owner=uidOf(request),p=request.data||{},id=checkId(p.accountId),ar=ref(C.accounts,id);
 return db.runTransaction(async tx=>{
  await active(tx,owner,'admin');
  const a=(await tx.get(ar)).data();
  if(!a||a.total!==a.paid||a.docs?.cheque!==true||p.confirmed!==true||a.lastReceiptId!==p.revision)throw err('failed-precondition','पूरा भुगतान और चेक वापसी जाँचें।');
  if(a.chequeReturnedAt)return {id};
  const recipient=txt(p.recipient,80,true);
  tx.create(ref('mhsEmiChequeReturnsV1',id),{accountId:id,recipient,recordedBy:owner,createdAt:stamp()});
  tx.update(ar,{chequeReturnedAt:stamp(),chequeReceivedBy:recipient,updatedAt:stamp()});
  return {id};
 });
});
// Correct a mistyped reference without changing a signed price, advance or closed totals.
export const emiFixReferenceV6=onCall(opts,async request=>{
 const owner=uidOf(request),p=request.data||{},id=checkId(p.receiptId),code=reference(p.reference),reason=reasonOf(p.reason);
 const rr=ref(C.receipts,id),audit=ref('mhsEmiReferenceLogV1',lockedId(owner,token(p.token)));
 return db.runTransaction(async tx=>{
  await active(tx,owner,'admin');
  const prior=(await tx.get(audit)).data();
  if(prior){if(prior.receiptId===id&&prior.code===code&&prior.reason===reason)return {id};throw err('already-exists','रिक्वेस्ट पहले दर्ज है।');}
  const r=(await tx.get(rr)).data();
  if(!r||r.method!=='upi'||r.voidedBy||r.correctionOf||r.reference!==p.previous||reference(r.reference)===code)throw err('failed-precondition','मूल UPI रसीद और नया रेफरेंस जाँचें।');
  await availableBankReference(tx,code);
  tx.create(ref(C.utr,code),{receiptId:id});
  tx.create(audit,{receiptId:id,code,previous:r.reference,reason,recordedBy:owner,createdAt:stamp()});
  tx.update(rr,{reference:code,referenceCorrectedAt:stamp()});
  return {id};
 });
});

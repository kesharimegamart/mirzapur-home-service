import {getFirestore,FieldValue,Timestamp} from 'firebase-admin/firestore';
import {onCall,HttpsError} from 'firebase-functions/v2/https';
const stamp=()=>FieldValue.serverTimestamp();
const assert=(ok,msg='Invalid order')=>{if(!ok)throw new HttpsError('failed-precondition',msg)};
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const validId=x=>typeof x==='string'&&x.length>0&&x.length<=128&&!x.includes('/')&&x!=='.'&&x!=='..';
const feeFor=t=>t>29900?0:3000;
const packages=['basic','silver','gold','diamond'];
const memberActive=c=>c?.accountStatus!=='blocked'&&c?.accountStatus!=='archived'&&c?.subscriptionStatus==='active'&&c.subscriptionEndAt?.toMillis?.()>Date.now();
const audience=p=>p.audience||'normal';
const unitFor=(p,store)=>store==='members'&&['members','both'].includes(audience(p))?p.memberPricePaise:store==='normal'&&audience(p)!=='members'?p.pricePaise:null;
function inputLines(lines){assert(Array.isArray(lines)&&lines.length>=1&&lines.length<=100,'Order supports up to 100 different products');const ids=new Set();for(const l of lines){assert(l&&validId(l.productId)&&!ids.has(l.productId)&&integer(l.quantity,1,100)&&integer(l.unitPaise,1,100000000),'Invalid or duplicate product');ids.add(l.productId)}return lines}
async function packageCheck(tx,ref,d,lines){const target=d.packageTargetPaise;assert(integer(target,0,100000000));if(!target){assert(!d.packageId);return null}assert(packages.includes(d.packageId),'Invalid package');const p=(await tx.get(ref('shopPackageCatalogs',d.packageId))).data();assert(p?.active===true&&p.targetPaise===target&&Array.isArray(p.productIds)&&lines.every(l=>p.productIds.includes(l.productId)),'Package changed');return p}
async function stock(tx,ref,lines,{release=false,reserve=false,pack=null,store='normal',snapshot=false,productOnly=false}={}){const docs=await tx.getAll(...lines.map(l=>ref('shopProducts',l.productId)));return lines.map((l,i)=>{const p=docs[i].data();assert(p&&integer(p.availableQty,0,1000000),'Product or stock missing');if(!release){assert(p.active===true&&integer(p.maxPerOrder,1,100)&&l.quantity<=p.maxPerOrder&&l.quantity<=p.availableQty&&(snapshot||l.unitPaise===unitFor(p,store))&&typeof p.name==='string'&&p.name.trim()&&(!(pack||productOnly)||p.kind==='product'),'Product price or stock changed')}const remaining=p.availableQty+(release?l.quantity:reserve?-l.quantity:0);assert(integer(remaining,0,1000000),'Stock out of range');return {ref:docs[i].ref,name:p.name,remaining,quick:p.quickDelivery===true}})}
function writeStock(tx,rows,id){for(const p of rows)tx.update(p.ref,{availableQty:p.remaining,stockOrderRevision:id,updatedAt:stamp()})}
const sumLines=lines=>{const n=lines.reduce((a,l)=>a+l.unitPaise*l.quantity,0);assert(integer(n,10000,100000000),'Order minimum ₹100');return n};
export const mhsLargeShopping=onCall({region:'asia-south1',maxInstances:5,timeoutSeconds:90},async req=>{
 const uid=req.auth?.uid;if(!uid)throw new HttpsError('unauthenticated','Login required');
 const db=getFirestore(),ref=(c,id)=>db.collection(c).doc(id),data=req.data||{};
 if(data.action==='capabilities')return {version:2,quickComplete:true};
 if(data.action==='createV2'){
  const lines=inputLines(data.lines).map(l=>({productId:l.productId,quantity:l.quantity,unitPaise:l.unitPaise,linePaise:l.quantity*l.unitPaise})),total=sumLines(lines),test=data.testOnly===true,store=data.store;
  assert(['normal','members'].includes(store)&&['cash','upi'].includes(data.method)&&validId(data.requestId),'Invalid checkout');
  const order=ref(test?'shopCheckoutTests':'shopPurchaseRequests',uid+'_'+data.requestId);
  return db.runTransaction(async tx=>{
   const [customer,flag,gate,prior]=await Promise.all([tx.get(ref('customers',uid)),tx.get(ref(test?'shopCheckoutSettings':'shopPurchaseSettings','public')),tx.get(ref('shopV2Settings','public')),tx.get(order)]);
   const c=customer.data();assert(customer.exists&&(c.accountStatus||'active')==='active','Customer unavailable');
   assert(gate.data()?.enabled===true&&flag.data()?.[test?'testEnabled':'enabled']===true,'Checkout closed');
   if(prior.exists){const p=prior.data();assert(p.customerUid===uid&&p.totalPaise===total&&p.method===data.method&&p.store===store&&JSON.stringify(p.lines.map(l=>[l.productId,l.quantity,l.unitPaise]))===JSON.stringify(lines.map(l=>[l.productId,l.quantity,l.unitPaise])),'Request identifier already used');return {id:order.id}}
   assert(store!=='members'||memberActive(c),'Active membership required');
   const rows=await stock(tx,ref,lines,{store,productOnly:true});
   const limits=rows.map((r,i)=>({productId:lines[i].productId,maxMinutes:r.quick?60:4320}));
   assert(Array.isArray(data.deliveryLimits)&&data.deliveryLimits.length===limits.length&&limits.every(l=>data.deliveryLimits.some(x=>x.productId===l.productId&&x.maxMinutes===l.maxMinutes)),'Delivery estimate changed; refresh cart');
   const fee=feeFor(total);assert(data.payablePaise===total+fee,'Checkout total changed');
   tx.create(order,{customerUid:uid,lines,totalPaise:total,packageTargetPaise:0,method:data.method,store,checkoutVersion:2,checkoutDeliveryLimits:limits,checkoutPayablePaise:total+fee,status:test?'pending':'requested',...(test?{testOnly:true}:{}),...(!test&&data.whatsappOrderOptIn===true?{whatsappOrderOptIn:true}:{}),createdAt:stamp()});return {id:order.id};
  });
 }
 if(data.action==='create'){
  const lines=inputLines(data.lines).map(l=>({productId:l.productId,quantity:l.quantity,unitPaise:l.unitPaise,linePaise:l.quantity*l.unitPaise}));
  const total=sumLines(lines),test=data.testOnly===true;assert(['cash','upi'].includes(data.method));assert(validId(data.requestId),'Invalid request identifier');
  const order=ref(test?'shopCheckoutTests':'shopPurchaseRequests',uid+'_'+data.requestId);const fields={customerUid:uid,lines,totalPaise:total,packageTargetPaise:data.packageTargetPaise,...(data.packageId?{packageId:data.packageId}:{}),method:data.method,status:test?'pending':'requested',...(test?{testOnly:true}:{}),...(!test&&data.whatsappOrderOptIn===true?{whatsappOrderOptIn:true}:{}),createdAt:stamp()};
  return db.runTransaction(async tx=>{const [customer,flag,prior,gate]=await Promise.all([tx.get(ref('customers',uid)),tx.get(ref(test?'shopCheckoutSettings':'shopPurchaseSettings','public')),tx.get(order),tx.get(ref('shopV2Settings','public'))]);assert(gate.data()?.enabled!==true,'Refresh the shopping page for the new checkout');assert(customer.exists&&(customer.data().accountStatus||'active')==='active','Customer unavailable');assert(flag.data()?.[test?'testEnabled':'enabled']===true,'Checkout closed');if(prior.exists){const p=prior.data();assert(p.customerUid===uid&&p.totalPaise===total&&Array.isArray(p.lines)&&p.lines.length===lines.length&&p.lines.every((l,i)=>l.productId===lines[i].productId&&l.quantity===lines[i].quantity&&l.unitPaise===lines[i].unitPaise&&l.linePaise===lines[i].linePaise)&&p.method===data.method&&p.packageTargetPaise===data.packageTargetPaise&&(p.packageId||'')===(data.packageId||'')&&(p.whatsappOrderOptIn===true)===(!test&&data.whatsappOrderOptIn===true),'Request identifier already used');return {id:order.id}}const pack=await packageCheck(tx,ref,fields,lines);assert(!pack||total===fields.packageTargetPaise,'Package total mismatch');await stock(tx,ref,lines,{pack});tx.create(order,fields);return {id:order.id}});
 }

 // Quick delivery action: admin-only, atomic across every item, never records payment.
 if(data.action==='quickCompleteV2'){
  assert(validId(data.id),'Invalid order ID');
  return db.runTransaction(async tx=>{
   const order=ref('shopPurchaseRequests',data.id),[admin,snap]=await Promise.all([tx.get(ref('admins',uid)),tx.get(order)]);
   if(admin.data()?.active!==true)throw new HttpsError('permission-denied','Company login required');
   assert(snap.exists,'Order unavailable');const d=snap.data(),lines=inputLines(d.lines),total=sumLines(lines);
   assert(d.checkoutVersion===2&&d.totalPaise===total&&lines.every(l=>l.linePaise===l.quantity*l.unitPaise),'Order total invalid');
   assert(['confirmed','paid','packed','dispatched'].includes(d.status),'Order already closed or not accepted');
   assert(['cash','upi'].includes(d.method)&&(d.method==='cash'||d.receivedPaise===d.payablePaise),'UPI payment must be verified first');
   assert(d.payablePaise===total+d.deliveryPaise&&d.deliveryPaise===feeFor(total),'Order amount invalid');
   assert(Array.isArray(d.deliverySchedule)&&d.deliverySchedule.length===lines.length&&new Set(d.deliverySchedule.map(x=>x.productId)).size===lines.length&&d.deliverySchedule.every(x=>lines.some(l=>l.productId===x.productId)&&['pending','packed','dispatched','delivered'].includes(x.status)),'Delivery schedule invalid');
   assert(d.stockReserved===true||d.receivedPaise===d.payablePaise,'Stock not reserved or paid');
   const schedule=d.deliverySchedule.map(x=>x.status==='delivered'?x:{...x,status:'delivered',changedAt:Timestamp.now()});
   tx.update(order,{deliverySchedule:schedule,status:'delivered',deliveredAt:stamp(),reviewedAt:stamp(),reviewedBy:uid});
   return {status:'delivered'};
  });
 }
 if(['scheduleQuote','chooseDelivery','deliveryProgress'].includes(data.action)){
  assert(validId(data.id),'Invalid order ID');
  return db.runTransaction(async tx=>{
   const order=ref('shopPurchaseRequests',data.id),snap=await tx.get(order);
   assert(snap.exists,'Order unavailable');const d=snap.data(),lines=inputLines(d.lines),total=sumLines(lines);
   assert(d.totalPaise===total&&lines.every(l=>l.linePaise===l.quantity*l.unitPaise),'Order total invalid');
   const audit={reviewedBy:uid,reviewedAt:stamp()};
   if(data.action==='chooseDelivery'){
    const cust=await tx.get(ref('customers',uid));assert(d.customerUid===uid&&cust.exists&&(cust.data().accountStatus||'active')==='active','Customer unavailable');
    assert(d.status==='quoted'&&d.stockReserved===true&&d.quoteExpiresAt?.toMillis()>Date.now()&&Array.isArray(d.deliverySchedule)&&d.deliverySchedule.length===lines.length,'Quote unavailable or expired');
    assert(Array.isArray(data.keepIds)&&new Set(data.keepIds).size===data.keepIds.length&&data.keepIds.every(x=>lines.some(l=>l.productId===x)),'Invalid selection');
    const kept=lines.filter(l=>data.keepIds.includes(l.productId)),removed=lines.filter(l=>!data.keepIds.includes(l.productId));
    assert(!d.packageTargetPaise||!kept.length||!removed.length,'Package must be accepted in full or cancelled');
    const newTotal=kept.reduce((a,l)=>a+l.linePaise,0);assert(!kept.length||newTotal>=10000,'Remaining items must total at least ₹100, or cancel all');
    const releases=removed.length?await stock(tx,ref,removed,{release:true}):[];
    writeStock(tx,releases,order.id);
    if(!kept.length){tx.update(order,{status:'cancelled',stockReserved:false,customerAt:stamp()});return {status:'cancelled'}}
    const keep=new Set(data.keepIds),schedule=d.deliverySchedule.filter(s=>keep.has(s.productId)),names=lines.map((l,i)=>({id:l.productId,name:d.itemNames[i]})).filter(x=>keep.has(x.id)).map(x=>x.name),fee=feeFor(newTotal);
    tx.update(order,{lines:kept,itemNames:names,totalPaise:newTotal,deliveryPaise:fee,payablePaise:newTotal+fee,deliverySchedule:schedule,cancelledLines:removed.map(l=>({...l,name:d.itemNames[lines.findIndex(x=>x.productId===l.productId)]})),status:'confirmed',customerAt:stamp()});
    return {status:'confirmed',payablePaise:newTotal+fee};
   }
   const admin=await tx.get(ref('admins',uid));if(admin.data()?.active!==true)throw new HttpsError('permission-denied','Company login required');
   if(data.action==='scheduleQuote'){
    assert(d.status==='requested'&&d.stockReserved!==true,'Status changed');assert(Array.isArray(data.schedule)&&data.schedule.length===lines.length,'Enter time for every item');
    const now=Date.now(),seen=new Set(),schedule=data.schedule.map(s=>{assert(s&&lines.some(l=>l.productId===s.productId)&&!seen.has(s.productId)&&integer(s.minutes,1,43200),'Delivery time must be 1 minute to 30 days');seen.add(s.productId);return {productId:s.productId,eta:Timestamp.fromMillis(now+s.minutes*60000),minutes:s.minutes,status:'pending'}});
    const pack=await packageCheck(tx,ref,d,lines);assert(!pack||total===d.packageTargetPaise,'Package total mismatch');const rows=await stock(tx,ref,lines,{reserve:true,pack,store:d.store||'normal',snapshot:d.checkoutVersion===2}),fee=feeFor(total);
    const profile=await tx.get(ref('customers',d.customerUid));const mobile=String(profile.data()?.mobile||profile.data()?.phone||'').replace(/\D/g,'');const recipient=/^[6-9]\d{9}$/.test(mobile)?'91'+mobile:/^91[6-9]\d{9}$/.test(mobile)?mobile:'';
    const direct=d.checkoutVersion===2&&d.checkoutPayablePaise===total+fee&&Array.isArray(d.checkoutDeliveryLimits)&&d.checkoutDeliveryLimits.length===lines.length&&schedule.every(s=>d.checkoutDeliveryLimits.some(l=>l.productId===s.productId&&s.minutes<=l.maxMinutes));
    const status=direct?'confirmed':'quoted';
    writeStock(tx,rows,order.id);tx.update(order,{status,stockReserved:true,itemNames:rows.map(r=>r.name),deliverySchedule:schedule,deliveryPaise:fee,payablePaise:total+fee,quoteExpiresAt:Timestamp.fromMillis(now+23*3600000),...audit});
    return {status,recipient: d.whatsappOrderOptIn===true?recipient:'',schedule:schedule.map(s=>({productId:s.productId,minutes:s.minutes}))};
   }
   assert((['paid','packed','dispatched'].includes(d.status)||(d.checkoutVersion===2&&d.method==='cash'&&d.status==='confirmed'))&&Array.isArray(d.deliverySchedule)&&d.deliverySchedule.length===lines.length,'Delivery unavailable before verified payment');
   assert(validId(data.productId)&&['packed','dispatched','delivered'].includes(data.next),'Invalid delivery action');
   const transitions={pending:'packed',packed:'dispatched',dispatched:'delivered'};let found=false;
   const schedule=d.deliverySchedule.map(s=>{if(s.productId!==data.productId)return s;assert(transitions[s.status]===data.next,'Delivery status changed');found=true;return {...s,status:data.next,changedAt:Timestamp.now()}});
   assert(found,'Product not found');const allDelivered=schedule.every(s=>s.status==='delivered'),someSent=schedule.some(s=>['dispatched','delivered'].includes(s.status)),somePacked=schedule.some(s=>s.status==='packed');const status=allDelivered?'delivered':someSent?'dispatched':somePacked?'packed':d.checkoutVersion===2&&d.method==='cash'&&d.receivedPaise!==d.payablePaise?'confirmed':'paid';tx.update(order,{deliverySchedule:schedule,status,...(allDelivered?{deliveredAt:stamp()}:{}),...audit});return {status};
  });
 }
 if(data.action==='recordV2Payment'){
  assert(validId(data.id),'Invalid order');return db.runTransaction(async tx=>{
   const order=ref('shopPurchaseRequests',data.id),[admin,snap,cfg]=await Promise.all([tx.get(ref('admins',uid)),tx.get(order),tx.get(ref('shopPaymentSettings','public'))]);
   if(admin.data()?.active!==true)throw new HttpsError('permission-denied','Company login required');
   const d=snap.data();assert(cfg.data()?.enabled===true&&d?.checkoutVersion===2&&d.stockReserved===true&&d.receivedPaise==null,'Payment unavailable');
   assert(d.method==='upi'?d.status==='confirmed':d.method==='cash'&&['confirmed','packed','dispatched','delivered'].includes(d.status),'Order status changed');
   const lines=inputLines(d.lines),total=sumLines(lines);assert(d.payablePaise===total+d.deliveryPaise&&data.receivedPaise===d.payablePaise,'Payment amount mismatch');
   const raw=String(data.reference||'').trim().toUpperCase();assert(/^[A-Z0-9]{6,40}$/.test(raw),'Invalid receipt reference');const key=(d.method==='upi'?'UPI-':'CASH-')+raw,lock=ref('shopPaymentRefs',key),sale=ref('shopSaleSnapshots',order.id);
   const [oldLock,oldSale]=await Promise.all([tx.get(lock),tx.get(sale)]);assert(!oldLock.exists&&!oldSale.exists,'Payment already recorded');const costs=await tx.getAll(...lines.map(l=>ref('shopProductPrivate',l.productId)));const rates=costs.map((s,i)=>{const p=s.data();assert(p&&integer(p.costPaise,0,100000000)&&integer(p.expensePaise,0,100000000)&&integer(p.budgetBps,0,10000),'Product costing unavailable');return {productId:lines[i].productId,costPaise:p.costPaise,expensePaise:p.expensePaise,budgetBps:p.budgetBps}});
   tx.create(sale,{rates,createdAt:stamp(),createdBy:uid});tx.create(lock,{orderId:order.id,createdAt:stamp()});tx.update(order,{status:d.status==='confirmed'?'paid':d.status,stockReserved:false,paymentKey:key,receivedPaise:data.receivedPaise,paidAt:stamp(),reviewedAt:stamp(),reviewedBy:uid});return {status:d.status==='confirmed'?'paid':d.status};
  });
 }
 assert(data.action==='admin'&&validId(data.id),'Invalid operation');
 return db.runTransaction(async tx=>{
  const order=ref('shopPurchaseRequests',data.id),[admin,snap]=await Promise.all([tx.get(ref('admins',uid)),tx.get(order)]);if(admin.data()?.active!==true)throw new HttpsError('permission-denied','Company login required');assert(snap.exists,'Order not found');const d=snap.data(),lines=inputLines(d.lines),total=sumLines(lines),next=data.next;assert(d.totalPaise===total&&lines.every(l=>l.linePaise===l.quantity*l.unitPaise),'Order total invalid');const audit={reviewedBy:uid,reviewedAt:stamp()};
  if(next==='quoted'){assert(d.checkoutVersion!==2&&d.status==='requested'&&d.stockReserved!==true,'Use delivery schedule for V2 orders');const pack=await packageCheck(tx,ref,d,lines);assert(!pack||total===d.packageTargetPaise,'Package total mismatch');const rows=await stock(tx,ref,lines,{reserve:true,pack}),fee=feeFor(total);writeStock(tx,rows,order.id);tx.update(order,{status:next,stockReserved:true,itemNames:rows.map(r=>r.name),deliveryPaise:fee,payablePaise:total+fee,quoteExpiresAt:Timestamp.fromMillis(Date.now()+23*3600000),...audit});}
  else if(next==='cancelled'||next==='payment_rejected'){assert(next==='cancelled'?['requested','quoted','confirmed','cancel_requested'].includes(d.status):d.status==='payment_pending','Status changed');if(d.stockReserved===true){const rows=await stock(tx,ref,lines,{release:true});writeStock(tx,rows,order.id)}tx.update(order,{status:next,stockReserved:false,...(next==='payment_rejected'?{receivedPaise:0}:{}),...audit});}
  else if(next==='paid'){assert(d.status==='payment_pending'&&d.stockReserved===true&&integer(d.payablePaise,1,101000000)&&d.payablePaise===total+d.deliveryPaise&&data.receivedPaise===d.payablePaise,'Payment amount or reservation invalid');assert(typeof d.paymentKey==='string'&&/^(UPI|CASH)-[A-Z0-9]{6,40}$/.test(d.paymentKey),'Payment reference invalid');const lock=ref('shopPaymentRefs',d.paymentKey),sale=ref('shopSaleSnapshots',order.id),[oldLock,oldSale]=await Promise.all([tx.get(lock),tx.get(sale)]);assert(!oldLock.exists&&!oldSale.exists,'Payment already recorded');const costs=await tx.getAll(...lines.map(l=>ref('shopProductPrivate',l.productId)));const rates=costs.map((s,i)=>{const p=s.data();assert(p&&integer(p.costPaise,0,100000000)&&integer(p.expensePaise,0,100000000)&&integer(p.budgetBps,0,10000),'Product costing unavailable');return {productId:lines[i].productId,costPaise:p.costPaise,expensePaise:p.expensePaise,budgetBps:p.budgetBps}});tx.create(sale,{rates,createdAt:stamp(),createdBy:uid});tx.create(lock,{orderId:order.id,createdAt:stamp()});tx.update(order,{status:next,stockReserved:false,receivedPaise:data.receivedPaise,paidAt:stamp(),...audit});}
  else throw new HttpsError('invalid-argument','Invalid operation');
  return {id:order.id,status:next};
 });
});

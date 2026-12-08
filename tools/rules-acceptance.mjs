import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,setDoc,updateDoc,writeBatch,serverTimestamp,Timestamp} from 'firebase/firestore';
if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080'&&process.env.FIRESTORE_EMULATOR_HOST!=='localhost:8080')throw Error('Only local Firestore emulator allowed');
const env=await initializeTestEnvironment({projectId:'demo-mhs-acceptance',firestore:{host:'127.0.0.1',port:8080,rules:await readFile('firestore-tree-candidate.rules','utf8')}});
const d=(db,path)=>doc(db,path);
const admin=env.authenticatedContext('company').firestore(),a=env.authenticatedContext('buyer-a').firestore(),b=env.authenticatedContext('buyer-b').firestore(),guest=env.unauthenticatedContext().firestore();
const order=(uid)=>({customerUid:uid,lines:[{productId:'sku',quantity:2,unitPaise:8500,linePaise:17000}],totalPaise:17000,packageTargetPaise:0,method:'upi',status:'requested',createdAt:serverTimestamp()});
const audit=()=>({reviewedBy:'company',reviewedAt:serverTimestamp()});
const quote=()=>({status:'quoted',stockReserved:true,itemNames:['Test product'],deliveryPaise:500,payablePaise:17500,quoteExpiresAt:Timestamp.fromMillis(Date.now()+3600000),...audit()});
const snapshot=(ids)=>({rates:ids.map(productId=>({productId,costPaise:6000,expensePaise:0,budgetBps:1500})),createdAt:serverTimestamp(),createdBy:'company'});
const stock=(id,n)=>({availableQty:n,stockOrderRevision:id,updatedAt:serverTimestamp()});
const qty=async()=> (await getDoc(d(admin,'shopProducts/sku'))).data().availableQty;
try{
 await env.clearFirestore();
 await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();for(const [p,v] of Object.entries({'admins/company':{active:true},'customers/buyer-a':{accountStatus:'active'},'customers/buyer-b':{accountStatus:'active'},'shopProducts/sku':{name:'Test product',kind:'product',category:'Test',mrpPaise:10000,pricePaise:8500,active:true,availableQty:5,maxPerOrder:10,description:'',imageUrl:'',updatedAt:Timestamp.now()},'shopProductPrivate/sku':{costPaise:6000,expensePaise:0,budgetBps:1500,updatedAt:Timestamp.now()},'shopPurchaseSettings/public':{enabled:true},'shopPaymentSettings/public':{enabled:true},'treeViews/buyer-a':{rootId:'MHS-C0001',nodes:[],updatedAt:Timestamp.now()},'walletLedger/old':{type:'referral_credit',customerUid:'buyer-a',amount:10}}))await setDoc(d(db,p),v)});
 await assertSucceeds(getDoc(d(a,'customers/buyer-a')));
 await assertFails(getDoc(d(b,'customers/buyer-a')));
 await assertSucceeds(getDoc(d(guest,'shopProducts/sku')));
 await assertFails(getDoc(d(a,'shopProductPrivate/sku')));
 await assertSucceeds(getDoc(d(admin,'shopProductPrivate/sku')));
 await assertSucceeds(getDoc(d(a,'treeViews/buyer-a')));
 await assertFails(getDoc(d(b,'treeViews/buyer-a')));
 await assertSucceeds(getDoc(d(a,'walletLedger/old')));
 await assertFails(getDoc(d(b,'walletLedger/old')));
 await assertFails(setDoc(d(a,'walletLedger/new'),{type:'referral_credit',customerUid:'buyer-a',amount:1000}));
 await assertSucceeds(setDoc(d(a,'shopPurchaseRequests/one'),order('buyer-a')));
 await assertFails(getDoc(d(b,'shopPurchaseRequests/one')));
 await assertFails(setDoc(d(b,'shopPurchaseRequests/forged'),order('buyer-a')));
 await assertFails(updateDoc(d(a,'shopPurchaseRequests/one'),quote()));
 await assertFails(updateDoc(d(admin,'shopPurchaseRequests/one'),quote()));
 {const batch=writeBatch(admin);batch.update(d(admin,'shopProducts/sku'),stock('one',3));batch.update(d(admin,'shopPurchaseRequests/one'),quote());await assertSucceeds(batch.commit())}
 assert.equal(await qty(),3);
 await assertSucceeds(updateDoc(d(a,'shopPurchaseRequests/one'),{status:'confirmed',customerAt:serverTimestamp()}));
 await assertSucceeds(updateDoc(d(a,'shopPurchaseRequests/one'),{status:'cancel_requested',customerAt:serverTimestamp()}));
 await assertFails(updateDoc(d(admin,'shopPurchaseRequests/one'),{status:'cancelled',stockReserved:false,...audit()}));
 {const batch=writeBatch(admin);batch.update(d(admin,'shopProducts/sku'),stock('one',5));batch.update(d(admin,'shopPurchaseRequests/one'),{status:'cancelled',stockReserved:false,...audit()});await assertSucceeds(batch.commit())}
 assert.equal(await qty(),5);
 await assertSucceeds(setDoc(d(a,'shopPurchaseRequests/two'),order('buyer-a')));
 {const batch=writeBatch(admin);batch.update(d(admin,'shopProducts/sku'),stock('two',3));batch.update(d(admin,'shopPurchaseRequests/two'),quote());await assertSucceeds(batch.commit())}
 await assertSucceeds(updateDoc(d(a,'shopPurchaseRequests/two'),{status:'confirmed',customerAt:serverTimestamp()}));
 await assertSucceeds(updateDoc(d(a,'shopPurchaseRequests/two'),{status:'payment_pending',paymentKey:'UPI-TEST123',paymentSubmittedAt:serverTimestamp()}));
 {const batch=writeBatch(admin);batch.set(d(admin,'shopPaymentRefs/UPI-TEST123'),{orderId:'two',createdAt:serverTimestamp()});batch.set(d(admin,'shopSaleSnapshots/two'),snapshot(['sku']));batch.update(d(admin,'shopPurchaseRequests/two'),{status:'paid',receivedPaise:17500,stockReserved:false,paidAt:serverTimestamp(),...audit()});await assertSucceeds(batch.commit())}
 assert.equal(await qty(),3);
 await assertSucceeds(getDoc(d(admin,'shopSaleSnapshots/two')));
 await assertFails(getDoc(d(a,'shopSaleSnapshots/two')));
 await assertFails(updateDoc(d(admin,'shopSaleSnapshots/two'),{rates:[]}));
 await assertSucceeds(updateDoc(d(admin,'shopPurchaseRequests/two'),{status:'packed',...audit()}));
 await assertSucceeds(updateDoc(d(admin,'shopPurchaseRequests/two'),{status:'dispatched',...audit()}));
 await assertSucceeds(updateDoc(d(admin,'shopPurchaseRequests/two'),{status:'delivered',deliveredAt:serverTimestamp(),...audit()}));
 await assertFails(updateDoc(d(admin,'shopPurchaseRequests/two'),{status:'refund_review',deliveredAt:serverTimestamp(),...audit()}));
 await assertSucceeds(updateDoc(d(admin,'shopPurchaseRequests/two'),{status:'refund_review',...audit()}));
 const refund=async(key,amount,total,keys,status,expected)=>{const batch=writeBatch(admin);batch.set(d(admin,'shopRefundRefs/'+key),{orderId:'two',amountPaise:amount,createdAt:serverTimestamp()});batch.update(d(admin,'shopPurchaseRequests/two'),{status,refundPaise:total,refundKey:key,refundKeys:keys,...audit()});await (expected?assertSucceeds(batch.commit()):assertFails(batch.commit()))};
 await refund('UPI-REF001',2500,2500,['UPI-REF001'],'partially_refunded',true);
 await refund('UPI-REF002',15001,17501,['UPI-REF001','UPI-REF002'],'refunded',false);
 await refund('UPI-REF002',15000,17500,['UPI-REF001','UPI-REF002'],'refunded',true);
 assert.equal((await getDoc(d(a,'shopPurchaseRequests/two'))).data().refundPaise,17500);
 assert.equal(await qty(),3);
 const skus=['a1','a2','a3','a4','a5'];
 await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();for(const id of skus){await setDoc(d(db,'shopProducts/'+id),{name:id,kind:'product',category:'Test',mrpPaise:10000,pricePaise:8500,active:true,availableQty:5,maxPerOrder:10,description:'',imageUrl:'',updatedAt:Timestamp.now()});await setDoc(d(db,'shopProductPrivate/'+id),{costPaise:6000,expensePaise:0,budgetBps:1500,updatedAt:Timestamp.now()})}});
 console.log('Five-product create');
 await assertSucceeds(setDoc(d(a,'shopPurchaseRequests/multi'),{...order('buyer-a'),lines:skus.map(productId=>({productId,quantity:1,unitPaise:8500,linePaise:8500})),totalPaise:42500}));
 await assertFails(setDoc(d(a,'shopPurchaseRequests/duplicate-multi'),{...order('buyer-a'),lines:skus.map((productId,i)=>({productId:i===4?skus[0]:productId,quantity:1,unitPaise:8500,linePaise:8500})),totalPaise:42500}));
 await assertFails(setDoc(d(a,'shopPurchaseRequests/false-total'),{...order('buyer-a'),lines:skus.map(productId=>({productId,quantity:1,unitPaise:8500,linePaise:8500})),totalPaise:42499}));
 console.log('Five-product quote');
 {const batch=writeBatch(admin);for(const id of skus)batch.update(d(admin,'shopProducts/'+id),stock('multi',4));batch.update(d(admin,'shopPurchaseRequests/multi'),{...quote(),itemNames:skus,payablePaise:43000});await assertSucceeds(batch.commit())}
 await assertSucceeds(updateDoc(d(a,'shopPurchaseRequests/multi'),{status:'confirmed',customerAt:serverTimestamp()}));
 await assertSucceeds(updateDoc(d(a,'shopPurchaseRequests/multi'),{status:'payment_pending',paymentKey:'UPI-MULTI001',paymentSubmittedAt:serverTimestamp()}));
 console.log('Five-product payment');
 {const batch=writeBatch(admin);batch.set(d(admin,'shopPaymentRefs/UPI-MULTI001'),{orderId:'multi',createdAt:serverTimestamp()});batch.set(d(admin,'shopSaleSnapshots/multi'),snapshot(skus));batch.update(d(admin,'shopPurchaseRequests/multi'),{status:'paid',receivedPaise:43000,stockReserved:false,paidAt:serverTimestamp(),...audit()});await assertSucceeds(batch.commit())}
 for(const id of skus)assert.equal((await getDoc(d(admin,'shopProducts/'+id))).data().availableQty,4);
 console.log('Free branch registration security');
 await env.withSecurityRulesDisabled(async c=>{const db=c.firestore();await setDoc(d(db,'customers/sponsor'),{name:'Sponsor',accountStatus:'active',referralCode:'MHSSPONSOR'});await setDoc(d(db,'customerReferralCodes/MHSSPONSOR'),{customerUid:'sponsor'});await setDoc(d(db,'treeSettings/public'),{enabled:true,updatedAt:Timestamp.now()})});
 const signup=async(uid,side,parent='sponsor',ok=true)=>{const db=env.authenticatedContext(uid,{email:uid+'@example.test'}).firestore(),batch=writeBatch(db),code='MHS'+uid.toUpperCase();batch.set(d(db,'customers/'+uid),{name:'Test Buyer',mobile:'9876543210',email:uid+'@example.test',shareMobile:false,referralCode:code,referredBy:'MHSSPONSOR',subscriptionStatus:'inactive',createdAt:serverTimestamp(),deliveryAddress:{house:'1',address:'Test street',area:'Test',landmark:'',pin:'231001'},termsAcceptedAt:serverTimestamp(),termsVersion:'2026-12-v2'});batch.set(d(db,'customerReferralCodes/'+code),{customerUid:uid});batch.set(d(db,'referralProfiles/'+uid),{referrerUid:'sponsor',name:'Test Buyer',planName:'Payment Pending',endAt:Timestamp.fromMillis(0),mobile:''});batch.set(d(db,'treeJoinRequests/'+uid),{parentUid:parent,side,createdAt:serverTimestamp()});await (ok?assertSucceeds(batch.commit()):assertFails(batch.commit()));return db};
 const left=await signup('left-buyer','L');const right=await signup('right-buyer','R');
 assert.equal((await getDoc(d(left,'treeJoinRequests/left-buyer'))).data().side,'L');
 assert.equal((await getDoc(d(right,'treeJoinRequests/right-buyer'))).data().side,'R');
 await assertFails(getDoc(d(left,'treeJoinRequests/right-buyer')));
 await assertFails(updateDoc(d(left,'treeJoinRequests/left-buyer'),{side:'R'}));
 await signup('forged-buyer','L','buyer-a',false);
 await signup('invalid-side','X','sponsor',false);
 await assertSucceeds(setDoc(d(admin,'treeSettings/public'),{enabled:false,updatedAt:serverTimestamp()}));
 await signup('disabled-buyer','L','sponsor',false);
 assert.equal((await getDoc(d(left,'customers/left-buyer'))).data().subscriptionStatus,'inactive');
 console.log('Local candidate rules acceptance smoke tests passed');
}finally{await env.cleanup()}

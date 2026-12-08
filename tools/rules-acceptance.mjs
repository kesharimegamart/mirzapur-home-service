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
 {const batch=writeBatch(admin);batch.set(d(admin,'shopPaymentRefs/UPI-TEST123'),{orderId:'two',createdAt:serverTimestamp()});batch.update(d(admin,'shopPurchaseRequests/two'),{status:'paid',receivedPaise:17500,stockReserved:false,...audit()});await assertSucceeds(batch.commit())}
 assert.equal(await qty(),3);
 await assertSucceeds(updateDoc(d(admin,'shopPurchaseRequests/two'),{status:'refund_review',...audit()}));
 const refund=async(key,amount,total,keys,status,expected)=>{const batch=writeBatch(admin);batch.set(d(admin,'shopRefundRefs/'+key),{orderId:'two',amountPaise:amount,createdAt:serverTimestamp()});batch.update(d(admin,'shopPurchaseRequests/two'),{status,refundPaise:total,refundKey:key,refundKeys:keys,...audit()});await (expected?assertSucceeds(batch.commit()):assertFails(batch.commit()))};
 await refund('UPI-REF001',2500,2500,['UPI-REF001'],'partially_refunded',true);
 await refund('UPI-REF002',15001,17501,['UPI-REF001','UPI-REF002'],'refunded',false);
 await refund('UPI-REF002',15000,17500,['UPI-REF001','UPI-REF002'],'refunded',true);
 assert.equal((await getDoc(d(a,'shopPurchaseRequests/two'))).data().refundPaise,17500);
 assert.equal(await qty(),3);
 console.log('Local candidate rules acceptance smoke tests passed');
}finally{await env.cleanup()}

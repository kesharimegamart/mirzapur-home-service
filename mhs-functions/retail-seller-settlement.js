import {FieldValue} from 'firebase-admin/firestore';
export const SELLER_RATES_BPS=Object.freeze([1000,300]);
const validId=v=>typeof v==='string'&&v.length>0&&v.length<=128&&!v.includes('/');
const amount=v=>{if(!Number.isSafeInteger(v)||v<0)throw Error('Invalid paise');return v};
const paise=v=>{if(typeof v!=='number'||!Number.isFinite(v)||v<0||Math.abs(Math.round(v*100)-v*100)>1e-6)throw Error('Invalid amount');return amount(Math.round(v*100))};
const ms=v=>v?.toMillis?.();
const rate=(n,bps)=>Number(BigInt(n)*BigInt(bps)/10000n);
const assert=(ok,message)=>{if(!ok)throw Error(message)};
/*
 * Actual retail sale commission candidate. No customer placement/referral tree is read.
 * Seller roles must be independently recorded for a genuine sale before payment.
 * Private review and attribution documents may only be populated by trusted back office.
 * Configuration absent or disabled = NO payouts. Not a recruitment reward.
 */
export function calculateSellerCredits({grossPaise,taxPaise,costPaise,refundPaise,sellers,buyerUid,priorDirect=null}){
 for(const n of [grossPaise,taxPaise,costPaise,refundPaise])amount(n);
 assert(validId(buyerUid)&&Array.isArray(sellers)&&sellers.length>=1&&sellers.length<=2,'Invalid seller attribution');
 assert(sellers.every(validId)&&new Set(sellers).size===sellers.length&&!sellers.includes(buyerUid),'Duplicate or self sale');
 assert(grossPaise>0&&taxPaise<grossPaise&&refundPaise===0,'Only final non-refunded sales qualify');
 const net=grossPaise-taxPaise;
 assert(costPaise<=net,'Invalid margin');
 const cap=rate(net,1300);
 const full=sellers.map((uid,i)=>({uid,level:i+1,amountPaise:rate(net,SELLER_RATES_BPS[i])}));
 const total=full.reduce((n,e)=>n+e.amountPaise,0);
 assert(total<=cap&&total<=net-costPaise,'Insufficient margin or commission cap');
 if(priorDirect){
  assert(priorDirect.uid===sellers[0]&&amount(priorDirect.amountPaise)<=full[0].amountPaise,'Prior direct credit requires review');
  full[0].amountPaise-=priorDirect.amountPaise;
 }
 return {netPaise:net,capPaise:cap,totalPaise:total,entries:full.filter(e=>e.amountPaise>0)};
}
export async function settleVerifiedServiceSale(db,paymentId){
 assert(validId(paymentId),'Invalid payment ID');
 const ref=(c,id)=>db.collection(c).doc(id);
 return db.runTransaction(async tx=>{
  const [config,review,attribution,payment,legacy,prior]=await Promise.all([
   tx.get(ref('sellerSettlementSettings','private')),tx.get(ref('verifiedServiceSaleReviews',paymentId)),
   tx.get(ref('sellerSaleAttributions',paymentId)),tx.get(ref('paymentRequests',paymentId)),
   tx.get(ref('walletLedger','ref_'+paymentId)),tx.get(ref('sellerSettlements',paymentId))
  ]);
  if(prior.exists)return {status:'already-settled'};
  if(config.data()?.enabled!==true)return {status:'disabled'};
  const cfg=config.data(),v=review.data(),a=attribution.data(),p=payment.data();
  assert(cfg.policyVersion==='retail-service-v2'&&Number.isFinite(ms(cfg.effectiveAt)),'Verified policy missing');
  assert(v?.status==='approved_final_sale'&&v.kind==='retail_service'&&v.entitlementVerified===true&&v.noPurchaseToEarn===true&&v.refundReviewComplete===true&&v.receiptVerified===true&&validId(v.reviewedBy)&&typeof v.evidenceRef==='string'&&v.evidenceRef.length>=6,'Verified retail sale review required');
  assert(p?.status==='approved'&&validId(p.customerUid)&&v.buyerUid===p.customerUid&&v.grossPaise===paise(p.amount),'Payment not verified');
  assert(Number.isFinite(ms(p.reviewedAt))&&ms(p.reviewedAt)>=ms(cfg.effectiveAt)&&Number.isFinite(ms(v.reviewedAt))&&ms(v.reviewedAt)>=ms(p.reviewedAt),'Invalid review dates');
  assert(a?.buyerUid===p.customerUid&&a.kind==='retail_service'&&a.verified===true&&Number.isFinite(ms(a.recordedAt))&&ms(a.recordedAt)<ms(p.reviewedAt)&&Array.isArray(a.sellers)&&a.sellers.length>=1&&a.sellers.length<=2,'Pre-sale seller attribution missing');
  const ids=a.sellers.map(s=>s?.uid);
  assert(ids.every(validId)&&new Set(ids).size===ids.length&&!ids.includes(p.customerUid),'Invalid seller attribution');
  assert(a.sellers.every((s,i)=>s.role===(i===0?'direct_sale':'sale_support')&&typeof s.contributionRef==='string'&&s.contributionRef.length>=6)&&new Set(a.sellers.map(s=>s.contributionRef)).size===a.sellers.length,'Distinct documented sale contributions required');
  const [reviewer,buyer,...sellers]=await Promise.all([tx.get(ref('admins',v.reviewedBy)),tx.get(ref('customers',p.customerUid)),...ids.map(uid=>tx.get(ref('verifiedSellers',uid)))]);
  assert(reviewer.data()?.active===true&&buyer.exists,'Reviewer or buyer missing');
  for(const [i,s] of sellers.entries()){
   const d=s.data();
   assert(d?.status==='active'&&d.noPurchaseRequired===true&&typeof d.agreementRef==='string'&&d.agreementRef.length>=6&&Number.isFinite(ms(d.authorizedAt))&&ms(d.authorizedAt)<=ms(a.recordedAt),'Seller not authorized at sale time');
  }
  const accounts=await Promise.all(ids.map(uid=>tx.get(ref('customers',uid))));
  assert(accounts.every(s=>s.exists&&(s.data().accountStatus||'active')==='active'),'Seller account unavailable');
  let priorDirect=null;
  if(legacy.exists){const d=legacy.data();assert(d.type==='referral_credit'&&d.paymentRequestId===paymentId&&d.sourceCustomerUid===p.customerUid,'Invalid prior direct credit');priorDirect={uid:d.customerUid,amountPaise:paise(d.amount)}}
  const calc=calculateSellerCredits({grossPaise:v.grossPaise,taxPaise:v.taxPaise,costPaise:v.costPaise,refundPaise:v.refundPaise,sellers:ids,buyerUid:p.customerUid,priorDirect});
  const destinations=calc.entries.map(e=>ref('walletLedger','sale_'+paymentId+'_'+e.level));
  const existing=await Promise.all(destinations.map(d=>tx.get(d)));assert(existing.every(d=>!d.exists),'Existing credit requires reconciliation');
  for(const [i,e] of calc.entries.entries())tx.create(destinations[i],{type:'retail_sale_credit',customerUid:e.uid,sourceCustomerUid:p.customerUid,paymentRequestId:paymentId,level:e.level,saleRole:e.level===1?'direct_sale':'sale_support',amount:e.amountPaise/100,createdAt:FieldValue.serverTimestamp(),createdBy:'verified-service-settlement',policyVersion:cfg.policyVersion});
  tx.create(ref('sellerSettlements',paymentId),{paymentId,buyerUid:p.customerUid,policyVersion:cfg.policyVersion,netPaise:calc.netPaise,totalPaise:calc.totalPaise,priorDirectPaise:priorDirect?.amountPaise||0,entries:calc.entries,createdAt:FieldValue.serverTimestamp()});
  return {status:'settled',entries:calc.entries.length};
 });
}

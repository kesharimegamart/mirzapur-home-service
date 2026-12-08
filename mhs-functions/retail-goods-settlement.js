import {FieldValue} from 'firebase-admin/firestore';
const assert=(ok,message)=>{if(!ok)throw Error(message)};
const money=n=>Number.isSafeInteger(n)&&n>=0;
const id=s=>typeof s==='string'&&s.length>0&&s.length<=128&&!s.includes('/');
const ms=t=>t?.toMillis?.();
export function calculateGoodsCommission(order,snapshot,taxes){
 assert(order.status==='delivered'&&(order.refundPaise??0)===0,'Only delivered unrefunded goods qualify');
 const lines=order.lines,rates=snapshot?.rates;
 assert(Array.isArray(lines)&&lines.length>=1&&lines.length<=5&&Array.isArray(rates)&&rates.length===lines.length&&Array.isArray(taxes)&&taxes.length===lines.length,'Missing immutable line data');
 assert(new Set(lines.map(x=>x.productId)).size===lines.length,'Duplicate product');
 assert([order.totalPaise,order.deliveryPaise,order.receivedPaise,order.payablePaise].every(money)&&order.totalPaise>0&&order.receivedPaise===order.totalPaise+order.deliveryPaise&&order.payablePaise===order.receivedPaise,'Unverified payment total');
 if(order.packageTargetPaise)assert(order.packageTargetPaise===order.totalPaise,'Package total mismatch');
 let gross=0,net=0,commission=0;
 const details=lines.map((l,i)=>{
  const p=rates[i],tax=taxes[i];
  assert(id(l.productId)&&p?.productId===l.productId&&tax?.productId===l.productId,'Product mismatch');
  assert([l.quantity,l.unitPaise,l.linePaise,p.costPaise,p.expensePaise,p.budgetBps,tax.taxPaise].every(money)&&l.quantity>=1&&l.quantity<=100&&l.unitPaise>0&&l.linePaise===l.quantity*l.unitPaise&&p.budgetBps<=10000&&tax.taxPaise<l.linePaise,'Invalid line');
  const sale=l.linePaise-tax.taxPaise,cost=BigInt(l.quantity)*(BigInt(p.costPaise)+BigInt(p.expensePaise)),credit=Number(BigInt(sale)*BigInt(p.budgetBps)/10000n);
  assert(BigInt(sale)>=cost+BigInt(credit),'Commission exceeds net margin');
  gross+=l.linePaise;net+=sale;commission+=credit;
  assert([gross,net,commission].every(money),'Total overflow');
  return {productId:l.productId,netPaise:sale,budgetBps:p.budgetBps,creditPaise:credit};
 });
 assert(gross===order.totalPaise,'Goods total mismatch');
 return {grossPaise:gross,netPaise:net,commissionPaise:commission,details};
}
// Gated, server-only direct retail seller commission candidate. No tree, membership or downline lookup.
export async function settleVerifiedGoodsSale(db,orderId){
 assert(id(orderId),'Invalid order ID');
 const ref=(c,k)=>db.collection(c).doc(k);
 return db.runTransaction(async tx=>{
  const [config,review,attribution,order,snapshot,previous]=await Promise.all([tx.get(ref('goodsSettlementSettings','private')),tx.get(ref('verifiedGoodsSaleReviews',orderId)),tx.get(ref('goodsSellerAttributions',orderId)),tx.get(ref('shopPurchaseRequests',orderId)),tx.get(ref('shopSaleSnapshots',orderId)),tx.get(ref('goodsSellerSettlements',orderId))]);
  if(previous.exists)return {status:'already-settled'};
  const cfg=config.data();if(cfg?.enabled!==true)return {status:'disabled'};
  const o=order.data(),v=review.data(),a=attribution.data(),s=snapshot.data();
  assert(cfg.policyVersion==='retail-goods-v1'&&Number.isFinite(ms(cfg.effectiveAt)),'Missing policy');
  assert(o?.status==='delivered'&&id(o.customerUid)&&id(o.paymentKey)&&Number.isFinite(ms(o.paidAt))&&Number.isFinite(ms(o.deliveredAt))&&ms(o.paidAt)>=ms(cfg.effectiveAt)&&ms(o.deliveredAt)>=ms(o.paidAt)&&ms(s?.createdAt)===ms(o.paidAt),'Verified delivery required');
  assert(v?.status==='approved_final_sale'&&v.receiptVerified===true&&v.refundReviewComplete===true&&v.noPurchaseToEarn===true&&v.buyerUid===o.customerUid&&v.grossPaise===o.totalPaise&&id(v.reviewedBy)&&Number.isFinite(ms(v.reviewedAt))&&ms(v.reviewedAt)>=ms(o.deliveredAt)&&typeof v.evidenceRef==='string'&&v.evidenceRef.length>=6,'Final sale review required');
  assert(a?.verified===true&&a.buyerUid===o.customerUid&&id(a.sellerUid)&&a.sellerUid!==o.customerUid&&Number.isFinite(ms(a.recordedAt))&&ms(a.recordedAt)<ms(o.paidAt)&&typeof a.contributionRef==='string'&&a.contributionRef.length>=6,'Independent direct seller evidence required');
  const dest=ref('walletLedger','goods_'+orderId);
  const [lock,reviewer,seller,account,buyer,credit]=await Promise.all([tx.get(ref('shopPaymentRefs',o.paymentKey)),tx.get(ref('admins',v.reviewedBy)),tx.get(ref('verifiedSellers',a.sellerUid)),tx.get(ref('customers',a.sellerUid)),tx.get(ref('customers',o.customerUid)),tx.get(dest)]);
  assert(lock.data()?.orderId===orderId&&reviewer.data()?.active===true&&buyer.exists,'Payment lock or reviewer missing');
  const ss=seller.data();assert(ss?.status==='active'&&ss.noPurchaseRequired===true&&typeof ss.agreementRef==='string'&&ss.agreementRef.length>=6&&Number.isFinite(ms(ss.authorizedAt))&&ms(ss.authorizedAt)<=ms(a.recordedAt)&&account.exists&&(account.data().accountStatus||'active')==='active','Seller not authorized');
  assert(!credit.exists,'Existing goods credit requires review');
  const calc=calculateGoodsCommission(o,s,v.lineTaxes);
  if(calc.commissionPaise>0)tx.create(dest,{type:'retail_sale_credit',saleKind:'goods',customerUid:a.sellerUid,sourceCustomerUid:o.customerUid,orderId,amount:calc.commissionPaise/100,createdAt:FieldValue.serverTimestamp(),createdBy:'verified-goods-settlement',policyVersion:cfg.policyVersion});
  tx.create(ref('goodsSellerSettlements',orderId),{orderId,sellerUid:a.sellerUid,buyerUid:o.customerUid,policyVersion:cfg.policyVersion,...calc,createdAt:FieldValue.serverTimestamp()});
  return {status:'settled',commissionPaise:calc.commissionPaise};
 });
}

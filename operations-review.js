import {reconcileDirect} from './commission-reconcile.js';
import {monthIST} from './binary-volume.js';
import {estimateShoppingBudget} from './shopping-budget-estimate.js';
import {walletSummary} from './wallet-summary.js';
// Read-only attention queue. Never writes a ledger or approves a payment.
export function reviewOperations({payments,ledger,withdrawals,orders,snapshots,joins,edges,month}){
 const placed=new Set(edges.map(x=>x.child));
 const pending=joins.filter(x=>!placed.has(x.id));
 const seen=new Set(),duplicates=new Set();
 for(const p of payments.filter(x=>x.status==='approved'&&x.method==='upi')){
  const key=String(p.utr||'').trim().toUpperCase().replace(/\s+/g,'');
  if(!key)continue;if(seen.has(key))duplicates.add(key);seen.add(key);
 }
 const check=reconcileDirect(payments,ledger,month,monthIST);
 const sale=estimateShoppingBudget(orders,new Map(),snapshots);
 const uids=new Set([...ledger,...withdrawals].map(x=>x.customerUid).filter(Boolean));
 const negative=[...uids].filter(uid=>walletSummary(ledger.filter(x=>x.customerUid===uid),withdrawals.filter(x=>x.customerUid===uid)).balance<0).length;
 return {pendingPayments:payments.filter(x=>x.status==='pending').length,pendingWithdrawals:withdrawals.filter(x=>x.status==='pending').length,pendingTree:pending.length,treeExceptions:pending.filter(x=>x.placementStatus==='review').length,shoppingRequests:orders.filter(x=>x.status==='requested').length,shoppingPaymentReview:orders.filter(x=>x.status==='payment_pending').length,refundReview:orders.filter(x=>x.status==='refund_review').length,duplicateReferences:duplicates.size,directIssues:check.issues.length,capExceeded:check.direct>check.totalCap,negativeWallets:negative,deliveredExcluded:sale.excluded,salesPaise:sale.sales,budgetPaise:sale.budget,subscriptionSalesPaise:check.sales,directPaise:check.direct,treePreviewCapPaise:duplicates.size||negative?0:check.treeBudget};
}

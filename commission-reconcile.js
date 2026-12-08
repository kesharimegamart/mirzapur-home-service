export function reconcileDirect(payments,ledger,month,monthOf){
 const approved=new Map(),all=new Map(),seen=new Set(),issues=[];
 const cents=n=>{if(typeof n!=='number'||!Number.isFinite(n)||n<0)throw Error('Invalid amount');const p=Math.round(n*100);if(!Number.isSafeInteger(p)||Math.abs(p-n*100)>1e-6)throw Error('Invalid paise');return p};
 let sales=0,direct=0,retail=0;
 for(const p of payments){if(!p.id||all.has(p.id))throw Error('Duplicate payment ID');all.set(p.id,p);if(p.status!=='approved')continue;if(!Number.isFinite(p.reviewedMs)){issues.push('Approved payment has no review date');continue}if(monthOf(p.reviewedMs)!==month)continue;const value=cents(p.amount);if(value<=0||!p.customerUid)throw Error('Invalid approved sale');approved.set(p.id,p);sales+=value;if(!Number.isSafeInteger(sales))throw Error('Sale total overflow')}
 for(const d of ledger){if(d.type==='retail_sale_credit'){const p=approved.get(d.paymentRequestId);if(p){retail+=cents(d.amount);if(!Number.isSafeInteger(retail))throw Error('Retail credit overflow')}continue}if(d.type!=='referral_credit')continue;const p=all.get(d.paymentRequestId);if(!p||p.status!=='approved'||!Number.isFinite(p.reviewedMs)){issues.push('Direct credit without verifiable approved payment');continue}if(!approved.has(d.paymentRequestId))continue;
 const value=cents(d.amount);if(!d.id||d.id!=='ref_'+d.paymentRequestId||seen.has(d.paymentRequestId)||!d.customerUid||d.customerUid===p.customerUid||d.sourceCustomerUid!==p.customerUid||value<=0){issues.push('Invalid or duplicate direct credit');continue}seen.add(d.paymentRequestId);direct+=value;if(!Number.isSafeInteger(direct))throw Error('Direct total overflow');
 }
 const reserve=Math.floor(sales/10),treeMax=Number(BigInt(sales)*15n/100n),totalCap=Number(BigInt(sales)/4n);
 const remaining=Math.max(0,totalCap-Math.max(reserve,direct)-retail);
 return {sales,direct,reserve,treeMax,totalCap,treeBudget:issues.length||retail>0?0:Math.min(treeMax,remaining),issues};
}

import {due,day,dateLabel} from './emi-model.mjs?v=emi4';
export const receiptTime=r=>typeof r.createdAt==='number'?r.createdAt:r.createdAt?.toMillis?.()??(Number.isFinite(r.createdAt?.seconds)?r.createdAt.seconds*1000:null);
export function paymentAllocation(a,r){
 const q=due(a),after=Math.max(0,Math.min(q.remaining,r.paidAfter-a.advance)),before=Math.max(0,after-r.amount);
 if(r.voidedBy||r.voided||r.correctionOf||r.correction||r.advance||!Number.isSafeInteger(r.paidAfter)||r.amount<=0||after<=before)return {count:0,first:null,last:null,applied:0};
 const completed=n=>n>=q.remaining?q.count:Math.floor(n/q.regular);
 const count=completed(after)-completed(before);
 return {count,first:Math.min(q.count-1,Math.floor(before/q.regular))+a.startDay,last:Math.min(q.count-1,Math.ceil(after/q.regular)-1)+a.startDay,applied:after-before};
}
export function paymentOptions(a,numbers=[1,5,10,20]){
 const q=due(a),paid=Math.max(0,a.paid-a.advance),first=Math.min(q.count,Math.floor(paid/q.regular));
 return numbers.map(n=>({days:n,amount:Math.max(0,Math.min(q.remaining,(first+n)*q.regular)-paid),actual:Math.min(n,q.count-first)})).filter(x=>x.amount>0);
}
export function installmentLedger(a,receipts=[],today=day()){
 const q=due(a,today),paid=Math.max(0,a.paid-a.advance);
 const payments=receipts.filter(r=>!r.voidedBy&&!r.voided&&!r.correctionOf&&!r.correction&&!r.advance&&r.amount>0&&Number.isSafeInteger(r.paidAfter)).slice().sort((x,y)=>x.paidAfter-y.paidAfter);
 return Array.from({length:q.count},(_,index)=>{
  const date=a.startDay+index,start=index*q.regular,end=Math.min(q.remaining,start+q.regular),amount=end-start,covered=Math.max(0,Math.min(amount,paid-start));
  const matched=payments.filter(r=>Math.max(0,r.paidAfter-a.advance-r.amount)<end&&r.paidAfter-a.advance>start);
  const complete=matched.find(r=>r.paidAfter-a.advance>=end),at=complete?receiptTime(complete):null;
  const state=covered>=amount?(at!==null&&day(at)<date?'early':'paid'):covered>0?'partial':date<today?'late':date===today?'today':'future';
  return {date,amount,covered,state,paidAt:at,receipts:matched.map(r=>({id:r.id,amount:Math.max(0,Math.min(end,r.paidAfter-a.advance)-Math.max(start,r.paidAfter-a.advance-r.amount)),at:receiptTime(r),collector:r.collectorName||'',method:r.method}))};
 });
}
export const ledgerStates={paid:'जमा',early:'पहले जमा',partial:'आंशिक जमा',late:'बकाया',today:'आज देय',future:'आगे'};
export function monthKey(d){return new Date(d*86400000).toISOString().slice(0,7)}
export const monthLabel=k=>new Date(k+'-01T00:00:00Z').toLocaleDateString('hi-IN',{month:'long',year:'numeric',timeZone:'UTC'});
export const allocationLabel=r=>r.first==null?'—':dateLabel(r.first)+(r.last!==r.first?' – '+dateLabel(r.last):'');

import {due,day,flatQuote,MAX} from './model.mjs';
export function collectionRow(id,a,last,today=day()){
 const q=due(a,today), paidToday=last&&!last.voidedBy&&!last.correctionOf&&!last.advance&&last.createdAt&&day(last.createdAt.toMillis())===today;
 if(q.balance===0&&!paidToday)return null;
 return {id,customerName:a.customerName||'Customer',mobile:a.customerMobile||'',area:String(a.address||'').slice(0,180),productName:a.productName,daily:q.regular,amountDue:q.dueNow,overdue:q.overdue,todayDue:Math.max(0,q.dueNow-q.overdue),paidToday:!!paidToday,collector:paidToday?last.collectorName:'',lastAmount:paidToday?last.amount:0,closed:q.balance===0,revision:a.lastReceiptId||'none'};
}
export function validPayment(a,amount,revision){
 if((a.lastReceiptId||'none')!==revision)throw Error('इस खाते में अभी नया भुगतान हुआ है। सूची रीफ्रेश करें।');
 if(!Number.isSafeInteger(amount)||amount<=0||amount>MAX||amount>a.total-a.paid)throw Error('रकम मान्य नहीं है। सही किस्त की रकम भरें या ऑफिस से संपर्क करें।');
 return a.paid+amount;
}
export function deliveryQuote(p){return flatQuote(p.cash,p.days,p.advance);}

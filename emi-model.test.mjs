import assert from 'node:assert/strict';
import {product,quote,due,day,paise,receiptAmount,reference} from './emi-model.mjs';
const p=product({name:'Machine',cash:'6000',down:'1200',p90:'6600',p120:'7200',p180:'8400',active:false});
assert.deepEqual(quote(p,180,120000),{days:180,advance:120000,total:840000,remaining:720000,regular:4000,last:4000,extra:240000});
const odd=quote({...p,prices:{p90:660001}},90,120000);assert.equal(odd.regular*89+odd.last,odd.remaining);
assert.throws(()=>quote(p,365,120000));assert.throws(()=>quote(p,90,119999));assert.throws(()=>paise('1.001'));assert.throws(()=>reference('123'));
const a={days:180,total:840000,cashPrice:600000,advance:120000,paid:360000,startDay:100};
assert.equal(due(a,159).dueNow,0);assert.equal(due(a,160).dueNow,4000);assert.equal(due(a,160).completed,60);assert.equal(due(a,279).balance,480000);assert.equal(due({...a,paid:840000},279).completed,180);assert.equal(receiptAmount(a,480000),840000);assert.throws(()=>receiptAmount(a,480001));
assert.equal(day(Date.parse('2026-12-28T18:29:59Z'))+1,day(Date.parse('2026-12-28T18:30:00Z')));
console.log('PASS: 3/4/6-month quote, rounding, down payment, due progress, exact balance, IST dates and UTR');
const {flatQuote,minimumAdvance,contractQuote}=await import('./emi-model.mjs');
for(const cash of [1000,9999,1000000,7654321,70000000]){
 for(const days of [90,120,180]){
 const q=flatQuote(cash,days);
 assert.equal(q.advance%100,0);assert(q.advance*5>=cash);assert.equal(q.total%100,0);assert.equal(q.regular%100,0);assert.equal(q.last%100,0);assert(q.last>0&&q.last<=q.regular);assert(q.count<=days);assert.equal(q.advance+q.regular*(q.count-1)+q.last,q.total);
 const a={days,cashPrice:cash,total:q.total,advance:q.advance,pricingVersion:2,paid:q.advance,startDay:100};
 assert.equal(due(a,99).dueNow,0);assert.equal(due(a,100+q.count-1).dueNow,q.remaining);assert.equal(due({...a,paid:q.total},100+q.count-1).completed,q.count);assert.equal(due(a,100).lastDay,99+q.count);
 }
}
const q2=flatQuote(1000000,180,300000);assert.equal(q2.total,1126000);assert.equal(q2.rate,18);
assert.equal(contractQuote(a).regular,4000);assert.equal(minimumAdvance(1000100),200100);
console.log('PASS: flat prices at multiple periods and balances; exact rounding and earlier finish; legacy account schedule preserved');

assert.equal(reference('  ref-555 777 '),reference('REF555777'));
assert.throws(()=>reference('123---'));
assert.throws(()=>reference('ref/555777'));

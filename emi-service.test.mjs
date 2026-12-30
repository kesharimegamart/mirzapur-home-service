import assert from 'node:assert/strict';
import {presetChoices,printFields,suggestions,readPlan} from './emi-service.mjs';
import {flatQuote,day,due} from './emi-model.mjs';
import {installmentLedger,paymentOptions} from './emi-ledger.mjs';
import {agreementData} from './emi-agreement.mjs';
const q=flatQuote(600000,180);
const sample={...q,id:'demo',productName:'Sample',customerName:'Test',cashPrice:q.cash,startDay:day()-60,paid:q.total-1000};
assert.deepEqual(presetChoices(paymentOptions(sample)),[{days:1,amount:1000,final:true}]);
assert.equal(presetChoices(paymentOptions({...sample,paid:q.advance})).length,4);
assert.deepEqual(presetChoices(paymentOptions({...sample,paid:q.total})),[]);
assert.equal(agreementData(sample,{}).agreementDate,'मूल प्रति देखें');
const fields=printFields({agreementDate:'2025-01-01',billNo:'b1',warranty:'1y',chequeNumber:'omitted',chequeAmount:'omitted'});
assert.deepEqual(Object.keys(fields),['agreementDate','billDate','billNo','warranty']);
const saved=agreementData(sample,fields);
assert.equal(saved.agreementDate,'01 Jan 2025');
assert.equal(saved.billNo,'b1');
const names=['सिलाई मशीन','फ्रिज','इन्वर्टर','वॉटर प्यूरीफायर'];
for(const s of ['फ्रिज','Fridge'])assert.deepEqual(suggestions(names,s,'all'),['फ्रिज']);
assert.deepEqual(suggestions(names,'','30'),[]);
const plan={days:120,id:'product',advance:320000,at:Date.now()};
const storage={getItem:()=>JSON.stringify(plan),removeItem:()=>{}};
assert.deepEqual(readPlan(storage),plan);
plan.at-=2000000;assert.equal(readPlan(storage),null);
let n=0;
for(const cash of [199,1200,1777,3300,5999,6000,8999,10000,23040,49999,101001,128000])for(const days of [90,120,180]){
 const quote=flatQuote(cash*100,days);
 for(const index of [-1,0,18,quote.count-1,quote.count+1])for(const paid of [quote.advance,quote.advance+Math.floor(quote.remaining*.522),quote.total]){
  const a={...quote,cashPrice:quote.cash,startDay:day()-index,paid},rows=installmentLedger(a);
  const debt=limit=>rows.filter(x=>x.date<=limit).reduce((s,x)=>s+x.amount-x.covered,0);
  const d=due(a);
  assert.equal(debt(Infinity),d.balance);assert.equal(debt(day()),d.dueNow);assert.equal(debt(day()-1),d.overdue);
  const v=presetChoices(paymentOptions(a)).map(x=>x.amount);
  assert.equal(new Set(v).size,v.length);assert(v.every(x=>x<=d.balance));n++;
 }
}
console.log('PASS:',n,'ledger & preset cases, reprints, privacy, catalog filters and login resume');

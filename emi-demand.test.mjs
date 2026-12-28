import assert from 'node:assert/strict';
import {demandEstimate,demandDetails,demandOffer,estimateFromRecord} from './emi-demand-model.mjs';
const draft={item:'Sewing machine',amount:'10000',advance:'2000',days:180,name:'Customer',mobile:'9000000000',area:'Mirzapur',details:'Model A',consent:true};
for(const [d,total,regular] of [[90,1072000,9700],[120,1096000,7500],[180,1144000,5300]]){const q=demandEstimate(draft.amount,draft.advance,d);assert.equal(q.regular*(q.count-1)+q.last+q.advance,q.total);assert.equal(q.total,total);assert.equal(q.regular,regular);assert(q.count<=d);assert(q.last<=q.regular);assert.equal(q.last%100,0);}
assert.equal(demandEstimate('10000','',180).advance,200000);
assert.throws(()=>demandEstimate('10000','1999',180));
assert.throws(()=>demandEstimate('10000','2000.01',180));
const d=demandDetails(draft,'customer');assert.equal(d.pricingVersion,2);assert.equal(d.amount,1000000);assert.equal(d.advance,200000);assert.equal(d.customerUid,'customer');assert.equal(d.consent,true);
assert.throws(()=>demandDetails({...draft,consent:false},'customer'));assert.throws(()=>demandDetails({...draft,days:181},'customer'));assert.throws(()=>demandDetails({...draft,advance:'10000'},'customer'));assert.throws(()=>demandDetails({...draft,mobile:'1234'},'customer'));assert.throws(()=>demandDetails(draft,''));
const o=demandOffer({amount:'10000',advance:'2000',days:180,note:'Final model'});assert.equal(estimateFromRecord(o,true).regular,5300);assert.equal(estimateFromRecord(d).total,1144000);
assert.equal(estimateFromRecord({amount:900000,advance:0,days:180}).regular,5000);
assert.equal(estimateFromRecord({offerTotal:990000,offerAdvance:90000,offerDays:180},true).regular,5000);
console.log('PASS: 3% per month flat, 20% minimum, whole rupees, exact payment count, old estimates unchanged, contact and consent');

import assert from 'node:assert/strict';
import {demandEstimate,demandDetails,demandOffer,estimateFromRecord} from './emi-demand-model.mjs';
const draft={item:'Sewing machine',amount:'9000',advance:'1000',days:180,name:'Customer',mobile:'9000000000',area:'Mirzapur',details:'Model A',consent:true};
for(const d of [90,120,180]){const q=demandEstimate(draft.amount,draft.advance,d);assert.equal(q.regular*(d-1)+q.last+q.advance,q.total);}
assert.equal(demandEstimate('9000','0',180).regular,5000);assert.equal(demandEstimate('9000','0',120).regular,7500);assert.equal(demandEstimate('9000','0',90).regular,10000);
const d=demandDetails(draft,'customer');assert.equal(d.status,'new');assert.equal(d.amount,900000);assert.equal(d.advance,100000);assert.equal(d.customerUid,'customer');assert.equal(d.consent,true);
assert.throws(()=>demandDetails({...draft,consent:false},'customer'));assert.throws(()=>demandDetails({...draft,days:181},'customer'));assert.throws(()=>demandDetails({...draft,advance:'9000'},'customer'));assert.throws(()=>demandDetails({...draft,mobile:'1234'},'customer'));assert.throws(()=>demandDetails(draft,''));
const o=demandOffer({amount:'9900',advance:'900',days:180,note:'Final model'});assert.equal(estimateFromRecord(o,true).regular,5000);assert.equal(estimateFromRecord(d).total,900000);
console.log('PASS: free-item demand, exact 3/4/6 period estimates, consent, contact validation, independent owner offer');

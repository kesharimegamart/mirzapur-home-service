import {reconcileDirect} from './commission-reconcile.js';
const mo=()=> '2026-12';
const p=[{id:'a',status:'approved',reviewedMs:1,customerUid:'buyer',amount:1000}];
const credit=amount=>({id:'ref_a',type:'referral_credit',paymentRequestId:'a',sourceCustomerUid:'buyer',customerUid:'seller',amount});
const tests=[[[],15000,0],[[credit(100)],15000,10000],[[credit(200)],5000,20000],[[credit(300)],0,30000],[[credit(100),credit(100)],0,10000],[[{...credit(100),sourceCustomerUid:'wrong'}],0,0]];
for(const [l,b,d] of tests){const r=reconcileDirect(p,l,'2026-12',mo);if(r.treeBudget!==b||r.direct!==d)throw Error('Reconciliation test failure');}
console.log('6 direct reconciliation tests passed');

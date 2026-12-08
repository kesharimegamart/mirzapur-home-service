import {verifyReceivedAmount} from './payment-amount.js';
const good=[["599",59900],["599.90",59990],["0.01",1],["1000000.00",100000000]],bad=[["",59900],["599.001",59900],["598",59900],["600",59900],["-1",59900],["1e3",100000],["0",0]];
for(const [x,n] of good)if(verifyReceivedAmount(x,n)!==n)throw Error('Amount test failed');
for(const [x,n] of bad){let rejected=false;try{verifyReceivedAmount(x,n)}catch{rejected=true}if(!rejected)throw Error('Invalid amount accepted')}
console.log('11 amount validation cases passed');

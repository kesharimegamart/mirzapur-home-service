import assert from 'node:assert/strict';
import {defaults,quote} from './catering-model.mjs';
import {buildCateringQuote} from './agent-catering-quote.mjs';
const ids=['chaat','tandoor'].map(station=>defaults.items.findIndex(i=>i.enabled&&i.station===station));
for(const mode of ['full','delivery','cook','staff']){
 const state={n:100,mode,ids,team:'normal',plates:'china',buffet:true,level:0};
 const q=quote(defaults,state);
 const own=buildCateringQuote(defaults,state,null,[]);
 assert.equal(own.total.total,q.total);
 const venue=buildCateringQuote(defaults,state,{platePrice:300},[{name:'DJ',price:3000},{name:'Extra Chairs × 50',price:1000}]);
 assert.equal(venue.total.total,q.total+34000);
 assert.ok(!venue.services.some(x=>/transport|ट्रांसपोर्ट|हलवाई|गैस/i.test(x)));
}
console.log('Agent catering quote matches customer pricing for all catering modes.');

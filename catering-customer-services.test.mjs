import assert from 'node:assert/strict';
import {defaults,quote} from './catering-model.mjs';
import {customerServices} from './catering-customer-services.mjs';
const ids=['chaat','tandoor'].map(station=>defaults.items.findIndex(i=>i.enabled&&i.station===station));
assert.ok(ids.every(i=>i>=0));
const full={n:100,mode:'full',ids,team:'normal',plates:'china',buffet:true,level:0};
const q=quote(defaults,full);
const visible=customerServices(q,full);
assert.equal(q.units.transport,1);
assert.equal(q.units.kitchen,1);
assert.ok(q.lines.some(([name])=>name.includes('ट्रांसपोर्ट')));
assert.ok(q.total>0);
assert.deepEqual(visible,[
 'Service Staff (Waiters) – 4','बर्तन सफाई स्टाफ – 2','Crockery – 100 Guests',
 'Live Chaat Counter','Live Tandoor Counter','Buffet Setup'
]);
const privateKeys=/transport|ट्रांसपोर्ट|हलवाई|गैस|₹|cost|profit/i;
for(const mode of ['full','delivery','cook','staff'])for(const team of ['normal','lady','mix','own'])for(const plates of ['china','paper','own'])for(const level of [0,1,2]){
 const s={...full,mode,team,plates,level},p=quote(defaults,s);
 const before=JSON.stringify(p);
 const display=customerServices(p,s).join('\n');
 assert.ok(!privateKeys.test(display),display);
 assert.equal(JSON.stringify(p),before);
 assert.equal(p.total,quote(defaults,s).total);
 if(p.women)assert.ok(display.includes('Lady Waiters – '+p.women));
 if(mode==='delivery')assert.ok(!display.includes('Live Tandoor Counter'));
 if(plates==='own')assert.ok(display.includes('बर्तन – आपके अपने'));
}
console.log('Customer service allowlist, 144 combinations; pricing unchanged.');

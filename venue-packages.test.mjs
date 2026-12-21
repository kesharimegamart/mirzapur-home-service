import assert from 'node:assert/strict';
import {serviceDefinition,includedItems,extraChoices,combinedExtraChoices,selectedServices,parseSelections,encodeSelections,bookingServiceChoices,serviceSnapshot,renderExtraChoices,quantityFor} from './venue-packages.mjs';
import {packageBreakdown,agreement} from './events-model.mjs';
const def=serviceDefinition;
const v={venuePrice:110000,platePrice:300,facilities:['4 AC Rooms','80 Chairs'],services:[
 {name:'DJ',price:3000,events:[]},
 def({name:'Chairs',included:true,quantity:100,unit:'piece',events:['Wedding']}),
 def({name:'Chairs',included:true,quantity:50,unit:'piece',events:['Birthday']}),
 def({name:'Extra Chairs',price:20,unit:'piece'}),
 def({name:'Generator',price:1200,unit:'hour'}),
 def({name:'Balloon Decoration',price:3000,unit:'fixed',events:['Birthday']}),
 def({name:'Stage Decoration',included:true,quantity:1,unit:'set',events:['Wedding']})
]};
assert.deepEqual(includedItems(v,'Wedding'),['4 AC Rooms','Chairs — 100','Stage Decoration — 1']);
assert.deepEqual(includedItems(v,'Birthday'),['4 AC Rooms','Chairs — 50']);
const choices=extraChoices(v,'Wedding');
const fresh=combinedExtraChoices(v,'Wedding',[{id:'generator',name:'Generator',category:'Utilities & Comfort',unit:'hour',price:2000,active:true}]);
assert.ok(!fresh.some(x=>/generator/i.test(x.service.name)));
assert.equal(packageBreakdown(v,'venue',100,selectedServices(fresh,parseSelections('0,3:50,4:3,master-generator:4',fresh))).total,114000);

assert.deepEqual(choices.map(x=>x.key),['0','3','4']);
assert.deepEqual(extraChoices(v,'Birthday').map(x=>x.key),['0','3','4','5']);
let selected=parseSelections('0,3:50,4:3,1:100,5:1',choices);
assert.equal(encodeSelections(selected),'0:1,3:50,4:3');
let extras=selectedServices(choices,selected);
assert.deepEqual(extras,[{name:'DJ',price:3000},{name:'Extra Chairs × 50',price:1000,serviceName:'Extra Chairs',quantity:50,unit:'piece',unitPrice:20},{name:'Generator × 3 hrs',price:3600,serviceName:'Generator',quantity:3,unit:'hour',unitPrice:1200}]);
assert.equal(packageBreakdown(v,'venue',100,extras).total,117600);
assert.equal(packageBreakdown(v,'complete',100,extras,40000).total,77600);
assert.deepEqual([...parseSelections('3:0,4:169,5:1',choices)],[]);
assert.throws(()=>serviceSnapshot(v.services[3],0));
assert.throws(()=>quantityFor(v.services[4],169));
assert.throws(()=>def({name:'Missing rate',unit:'piece',price:''}));
assert.throws(()=>def({name:'Missing quantity',included:true,unit:'piece',quantity:''}));
const restored=bookingServiceChoices(v,'Wedding',extras);
assert.deepEqual(selectedServices(restored.choices,restored.selected),extras);
const changed=structuredClone(v);changed.services[3].price=25;
const historical=bookingServiceChoices(changed,'Wedding',extras);
assert.deepEqual(selectedServices(historical.choices,historical.selected),extras);
assert(!historical.choices.some(x=>x.key==='3'));
const legacy=bookingServiceChoices(v,'Wedding',[{name:'DJ',price:2500}]);
assert.deepEqual(selectedServices(legacy.choices,legacy.selected),[{name:'DJ',price:2500}]);
const box={innerHTML:''};renderExtraChoices(box,choices,selected);
assert(!/₹|3000|1200/.test(box.innerHTML));
assert(box.innerHTML.includes('value="50"'));
renderExtraChoices(box,choices,selected,{admin:true});
assert(box.innerHTML.includes('₹3,000')&&box.innerHTML.includes('₹1,200'));
const msg=agreement({name:'Test',mobile:'9876543210',venueName:'Test venue',event:'Wedding',date:'2027-01-01',time:'11 AM',guests:100,type:'venue',amount:117600,advance:5000,facilities:includedItems(v,'Wedding'),services:extras,menu:'',status:'confirmed'},'TEST');
assert(msg.includes('INCLUDED FACILITIES')&&msg.includes('SELECTED EXTRA SERVICES')&&msg.includes('Extra Chairs × 50'));
assert(!msg.includes('₹3,000')&&!msg.includes('₹1,200')&&!msg.includes('₹1,000'));
console.log('Venue package configuration, quantities, event filters, quote totals, historical snapshots and privacy passed.');

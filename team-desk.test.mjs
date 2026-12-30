import test from 'node:test';
import assert from 'node:assert/strict';
import {balance,collectible,selectRows,receiptText,sameBill,menuMatches,mealsFit} from './team-desk.mjs';
import {packageBreakdown} from './events-model.mjs';
const b={id:'Jan12',name:'अनिल',venueId:'v',venueName:'Garden',event:'Tilak',createdByName:'Ramesh',
 mobile:'9012301000',date:'2027-01-12',days:['2027-01-12','2027-01-13'],dueDate:'2027-01-05',
 amount:60000,extras:2000,advance:20000,status:'confirmed',cost:33500,notes:'private'};
const day='2027-01-13';
test('Multi-day events, team and Hindi number searches',()=>{
 for(const q of ['+91 90123 01000','०१०००','अनिल','Tilak Garden','ramesh','13/01/2027','Jan12']){
  assert.deepEqual(selectRows([b],q,'today',day),[b],q);
 }
 assert.equal(selectRows([b],'','next',day).length,0);
 assert.equal(selectRows([b],'private','',day).length,0);
});
test('No collections on enquiries, cancellations or settled bills',()=>{
 const list=[b,{...b,status:'pending'},{...b,status:'cancelled'},{...b,advance:62000},{...b,status:'completed',dueDate:day}];
 assert.deepEqual(list.map(collectible),[true,false,false,false,true]);
 assert.deepEqual(selectRows(list,'','due',day),[b,list[4]]);
 assert.deepEqual(selectRows(list,'','late',day),[b]);assert.equal(balance(b),42000);
});
test('Reject stale payments and show receiver, paid and outstanding, no private fields',()=>{
 for(const field of ['advance','amount','extras','status','name','mobile','date','venueId'])assert.ok(!sameBill(b,{...b,[field]:'changed'}));
 assert.ok(sameBill(b,{...b,cost:1000}));
 const slip=receiptText(b,{...b,date:'2027-01-09',method:'UPI',change:12000,received:32000,recordedAt:'2027-01-09T04:55:00.000Z'},'सुनील');
 for(const text of ['सुनील','UPI','₹12,000','₹32,000','₹30,000','09/01/2027','13/01/2027'])assert.ok(slip.includes(text));
 assert.doesNotMatch(slip,/33,500|private|9012301000/);
});
test('Hindi and Roman menu search',()=>{
 for(const [n,q] of [['शाही पनीर','paneer'],['पनीर बटर मसाला','Paneer butter'],['Gulab Jamun','गुलाब जामुन'],['बटर नान','naan'],['आइसक्रीम','ice cream']])assert.ok(menuMatches(n,q));
 assert.ok(!menuMatches('दाल','paneer'));
});
test('Meal windows run from 06:00 to next 06:00',()=>{
 const dinner=[{time:'21:00',end:'01:00'}];
 assert.ok(!mealsFit('morning',dinner));assert.ok(mealsFit('evening',dinner));
 assert.ok(mealsFit('custom',dinner,'19:00','06:00'));assert.ok(!mealsFit('custom',dinner,'20:00','23:00'));
 assert.ok(mealsFit('morning',[{time:'06:00',end:'18:00'}]));
});
test('Flat venue and catering use their separate rates',()=>{
 const v={venuePrice:60000,platePrice:300};
 for(const guests of [100,200,300])assert.equal(packageBreakdown(v,'venue',guests).total,60000);
 assert.equal(packageBreakdown(v,'complete',80,[],40000).total,64000);
});

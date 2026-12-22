import assert from 'node:assert/strict';
import {serviceDays,spanTime,datesOf,joinMenus,splitMenus} from './event-days.mjs';
import {agreement,bookingMessage,slotKeys} from './events-model.mjs';
const days=serviceDays('2027-01-24',2);
assert.deepEqual(days,['2027-01-24','2027-01-25']);
assert.equal(spanTime(days,'10:00','06:00'),'2027-01-24 10:00 → 2027-01-26 06:00');
assert.deepEqual(serviceDays('2027-12-31',2),['2027-12-31','2028-01-01']);
assert.throws(()=>serviceDays('2027-02-29',2));
assert.throws(()=>serviceDays('2027-01-01',6));
assert.throws(()=>spanTime(days,'04:00','08:00'));
assert.deepEqual(datesOf({date:days[0]}),days.slice(0,1));
const menus=['दाल, चावल','कचौड़ी\nखीर'];
const b={days,date:days[0],time:spanTime(days,'10:00','06:00'),venueId:'vrindavan',venueName:'Vrindavan',menu:joinMenus(days,menus),amount:150000,advance:30000,extras:0,facilities:[],services:[],terms:[],status:'confirmed',type:'venue',slot:'full'};
assert.deepEqual(splitMenus(b),menus);
assert.equal(new Set(datesOf(b).flatMap(d=>slotKeys(b.venueId,d,b.slot))).size,4);
for(const fn of [agreement,bookingMessage]){
 const msg=fn(b,'TEST');
 for(const text of ['दाल','खीर','2027-01-26 06:00','1,20,000'])assert.ok(msg.includes(text),text);
}
console.log('Single invoice, dates, menus and messages passed');

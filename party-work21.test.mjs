import assert from 'node:assert/strict';
import {partyList,agentLedger,cash,enteredSpend} from './party-work21.mjs';
const brief=(id,date,status='confirmed')=>({id,date,status});
const briefs=[brief('Mango','2026-12-31'),brief('Unassigned','2027-01-24'),brief('EmptyBoard','2027-01-25'),brief('Sohan','2027-02-01'),brief('OldDone','2026-12-20'),brief('Cancelled','2027-01-01','cancelled')];
const task=(uid,state='pending')=>({uid,state});
const boards={EmptyBoard:{tasks:{}},Mango:{tasks:{a:task('ratan'),b:task('sohan')}},Sohan:{tasks:{c:task('sohan')}},OldDone:{tasks:{d:task('ratan','done')}},Cancelled:{tasks:{e:task('ratan')}}};
const ids=(owner,uid)=>partyList({briefs,bookings:[],boards,uid,owner}).map(b=>b.id);
assert.deepEqual(ids(false,'ratan'),['OldDone','Mango']);
assert.deepEqual(ids(false,'sohan'),['Mango','Sohan']);
assert.deepEqual(ids(false,'new'),[]);
assert.deepEqual(ids(true,'owner'),['OldDone','Mango','Sohan']);
assert.deepEqual(partyList({briefs,bookings:[],boards,uid:'owner',owner:true,allBookings:true}).map(b=>b.id),['OldDone','Mango','Unassigned','EmptyBoard','Sohan']);
boards.Mango.tasks.a.uid='sohan';
assert.deepEqual(ids(false,'ratan'),['OldDone']);
console.log('PASS only assigned parties, completed history, cancellation and reassignment');

const office={bid:'Mango',who:'ratan',name:'Ratan',actor:'admin',kind:'खर्च',amount:2280,mode:'Owner'};
const ledger=[office,{...office,who:'admin',name:'Owner',mode:'कैश'},
 {...office,kind:'एडवांस',amount:900,mode:'कैश'},
 {...office,kind:'वापसी',amount:100,mode:'कैश'},
 {...office,actor:'ratan',mode:'कैश',amount:300},
 {...office,actor:'ratan',mode:'कैश',void:true},
 {...office,who:'sohan',actor:'sohan',mode:'कैश',amount:500}];
assert.equal(enteredSpend([office],'ratan'),0);
assert.equal(enteredSpend(ledger,'ratan'),300);
assert.deepEqual(cash(agentLedger(ledger,'ratan')),{given:900,returned:100,spent:300,left:500});
assert.equal(cash(ledger).spent,5360);
assert.equal(enteredSpend([{...office,mode:'कैश'}],'ratan'),0);

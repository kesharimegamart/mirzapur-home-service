import assert from 'node:assert/strict';
import {compactCustomerId,customerEntries,matchingCustomers,customerPickerMarkup,mountCustomerPicker} from './emi-customer-picker.mjs';
const list=[
{id:'abcdefA11234567890',name:'Demo Customer',mobile:'9000000001',accountStatus:'active',deliveryAddress:{area:'Mirzapur'}},
{id:'abcdefB21234567890',name:'Demo Customer',mobile:'9000000001'},
{id:'zxy1237890',name:'Anjali',phone:'+91 9000000002'},
{id:'blocked123',name:'Blocked',accountStatus:'blocked'},
{id:'zzz3339898',name:'Another'},
{id:'zzz3338989',name:'Another'}
];
const labels=[{id:list[0].id,kind:'customer',displayId:'MHS-C0042',code:'MHS1042'},{id:list[1].id,kind:'customer',displayId:'MHS-C0043',code:'MHS1043'},{id:list[2].id,kind:'staff',displayId:'MHS-S001'}];
const entries=customerEntries(list,labels);
assert.equal(entries.length,5);
assert.equal(compactCustomerId(labels[0]),'C0042');
assert.equal(compactCustomerId(labels[2]),'');
assert.deepEqual(matchingCustomers(entries,'demo 9000000001').map(x=>x.display).sort(),['C0042','C0043']);
assert.equal(matchingCustomers(entries,'MHS-C0043')[0].id,list[1].id);
assert.equal(matchingCustomers(entries,'c0042')[0].id,list[0].id);
assert.equal(matchingCustomers(entries,'MHS1042')[0].id,list[0].id);
assert.equal(matchingCustomers(entries,'9000000002')[0].id,list[2].id);
assert.equal(matchingCustomers(entries,'mirzapur')[0].id,list[0].id);
assert.equal(matchingCustomers(entries,'blocked').length,0);
assert.equal(new Set(entries.map(e=>e.display)).size,entries.length);
assert(!customerPickerMarkup().includes('<select'));
function fake(){
 const elements=new Map(),make=()=>({value:'',hidden:false,innerHTML:'',querySelectorAll(){return[]},querySelector(){return null},blur(){},focus(){this.focused=true}});
 const get=k=>{if(!elements.has(k))elements.set(k,make());return elements.get(k)};
 const root={querySelector:get,closest:()=>({querySelector:get})};
 const results=get('[data-results]');let buttons=[];
 results.querySelectorAll=()=>{buttons=[...results.innerHTML.matchAll(/data-customer-index="(\d+)"/g)].map(m=>({dataset:{customerIndex:m[1]}}));return buttons};
 return {root,get,buttons:()=>buttons};
}
const v=fake(),p=mountCustomerPicker(v.root,entries);
assert(v.get('[data-after-customer]').hidden);
assert(v.get('.em-modal-footer').hidden);
assert.throws(()=>p.requireId(),/ग्राहक चुनें/);
v.get('#findCustomer').value='C0043';v.get('#findCustomer').oninput();assert.equal(v.buttons().length,1);v.buttons()[0].onclick();
assert.equal(p.requireId(),list[1].id);
assert(!v.get('[data-after-customer]').hidden);
assert(!v.get('.em-modal-footer').hidden);
assert(!v.get('[data-picked]').innerHTML.includes(list[1].id));
const f=fake(),locked=mountCustomerPicker(f.root,entries,{initial:list[0].id,locked:true});
assert.equal(locked.requireId(),list[0].id);
assert(f.get('[data-choose]').hidden);
assert(!f.get('[data-picked]').innerHTML.includes('बदलें'));
console.log('PASS: official short IDs, duplicate names and phones, blocked accounts, search, explicit selection, demand locked to original customer');

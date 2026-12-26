import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {initializeTestEnvironment,assertSucceeds,assertFails} from '@firebase/rules-unit-testing';
import {doc,getDoc,getDocs,collection,query,where,setDoc,updateDoc,deleteDoc,writeBatch,serverTimestamp,Timestamp} from 'firebase/firestore';
if(process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080'&&process.env.FIRESTORE_EMULATOR_HOST!=='localhost:8080')throw Error('Only local Firestore emulator allowed');
const env=await initializeTestEnvironment({projectId:'demo-mhs-acceptance',firestore:{host:'127.0.0.1',port:8080,rules:await readFile('firestore-tree-candidate.rules','utf8')}});
const d=(db,path)=>doc(db,path);
const loginTime=Math.floor(Date.now()/1000)-30;
const login=(uid,email,auth_time=loginTime)=>env.authenticatedContext(uid,{email,auth_time,firebase:{sign_in_provider:'password'}});
const claim=(db,uid,time=loginTime)=>setDoc(doc(db,'eventSessions',uid),{login:time});
const admin=login('company','owner@example.test').firestore(),a=env.authenticatedContext('buyer-a').firestore(),b=env.authenticatedContext('buyer-b').firestore(),guest=env.unauthenticatedContext().firestore();

try{
await env.clearFirestore();
const agent=login('ratan','agent@example.test').firestore(),other=login('other','other@example.test').firestore();
await env.withSecurityRulesDisabled(async ctx=>{
 const db=ctx.firestore();
 await setDoc(d(db,'admins/company'),{active:true});
 await setDoc(d(db,'eventBookings/sample'),{status:'confirmed',venueName:'Mango',event:'Party',date:'2027-01-01'});
 for(const [id,email] of [['ratan','agent@example.test'],['other','other@example.test']])
 await setDoc(d(db,'eventTeam/'+id),{active:true,name:id,email,role:'staff'});
});
await claim(admin,'company');await claim(agent,'ratan');await claim(other,'other');
const ref=db=>d(db,'eventPrep/sample'),key='t'+'a'.repeat(32);
const task={key,title:'राशन',uid:'ratan',name:'ratan',by:'company',byName:'Owner',at:serverTimestamp(),rev:1,state:'pending',note:''};
const board={members:['ratan','other'],date:'2027-01-01',place:'Mango',kind:'Party',tasks:{[key]:task},last:key};
await assertFails(setDoc(ref(agent),board));
await assertSucceeds(setDoc(ref(admin),board));
await assertFails(getDoc(ref(guest)));
await assertSucceeds(getDocs(query(collection(agent,'eventPrep'),where('members','array-contains','ratan'))));
await assertSucceeds(getDoc(ref(other)));
const change=(db,data)=>updateDoc(ref(db), 'tasks.'+key,{...task,rev:2,state:'done',by:'ratan',byName:'ratan',at:serverTimestamp(),...data},'last',key);
await assertFails(change(other,{by:'other',byName:'other'}));
await assertFails(change(agent,{title:'changed'}));
await assertSucceeds(change(agent,{}));
assert.equal((await getDoc(ref(admin))).data().tasks[key].state,'done');
await assertFails(change(agent,{state:'pending',rev:3}));
await assertSucceeds(change(admin,{state:'pending',rev:3,by:'company',byName:'Owner'}));
const receipt=db=>d(db,'eventPrep/sample/receipts/'+key);
const photo=async uid=>({sender:uid,at:serverTimestamp(),image:(await import('firebase/firestore')).Bytes.fromUint8Array(new Uint8Array([1,2,3]))});
await assertFails(setDoc(receipt(other),await photo('other')));
await assertFails(setDoc(receipt(agent),await photo('other')));
await assertSucceeds(setDoc(receipt(agent),await photo('ratan')));
await assertFails(setDoc(receipt(agent),await photo('ratan')));
await assertFails(getDoc(receipt(guest)));
await assertFails(getDoc(receipt(other)));
await assertSucceeds(getDoc(receipt(agent)));
await assertSucceeds(getDoc(receipt(admin)));
await assertFails(deleteDoc(receipt(agent)));
await assertSucceeds(deleteDoc(receipt(admin)));
console.log('PASS: private receipt ownership and deletion');
console.log('PASS: assignment, shared readiness, privacy, own completion, admin read and reopening');
}finally{await env.cleanup()}

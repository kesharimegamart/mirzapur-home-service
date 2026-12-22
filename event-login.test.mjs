import assert from 'node:assert/strict';
import {phoneEmail,loginIdentity,loginRole} from './event-login.mjs';
const email='example@example.com',member={active:true,role:'manager',email};
assert.equal(loginIdentity('  EXAMPLE@EXAMPLE.COM  '),email);
assert.equal(loginIdentity('9876543210'),phoneEmail('9876543210'));
assert.equal(loginIdentity('+91 98765 43210'),phoneEmail('9876543210'));
assert.deepEqual(loginRole({active:true},member,email),{owner:true,member:null});
assert.deepEqual(loginRole({active:false},member,email),{owner:false,member});
assert.equal(loginRole(null,{...member,active:false},email),null);
assert.equal(loginRole(null,{...member,role:'admin'},email),null);
assert.equal(loginRole(null,member,'different@example.com'),null);
assert.equal(loginRole(null,null,email),null);
assert.equal(loginRole(null,{active:true,role:'staff',email:phoneEmail('9876543210')},phoneEmail('9876543210')).owner,false);
console.log('Unified login roles and identities passed.');

import {watchDevice} from './event-device.mjs';
const sessions=new Map(),listeners=new Set();
const snap=(key,fromCache=false)=>({metadata:{fromCache},data:()=>sessions.get(key)});
const fs={
 doc:(_,col,id)=>col+'/'+id,
 async setDoc(key,value){
  sessions.set(key,value);
  for(const fn of listeners)fn();
 },
 async getDocFromServer(key){return snap(key)},
 onSnapshot(key,opts,fn){
  const notify=()=>fn(snap(key));
  listeners.add(notify);
  fn(snap(key,true));
  return ()=>listeners.delete(notify);
 }
};
const phone=(uid,auth_time)=>({uid,getIdTokenResult:async()=>({claims:{auth_time}})});
const ended=[];
const open=(user,fresh,name)=>watchDevice(fs,null,user,fresh,()=>ended.push(name));
const first=phone('agent',101),second=phone('agent',102);
const close=await open(first,true,'first');
const other=await open(phone('owner',101),true,'owner');
const active=await open(second,true,'second');
assert.deepEqual(ended,['first']);
close();
await assert.rejects(open(first,false,'restored'));
const again=await open(second,false,'refresh');
assert.equal(sessions.get('eventSessions/agent').login,102);
assert.deepEqual(ended,['first']);
other();active();again();
assert.equal(listeners.size,0);
console.log('Session takeover, restore and account isolation passed.');

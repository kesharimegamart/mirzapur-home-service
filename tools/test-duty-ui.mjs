import {startWork} from '../party-work21.mjs';
import assert from 'node:assert/strict';
class El{children=[];style={};append(x){this.children.push(x)}replaceChildren(){this.children=[]}all(){return [this,...this.children.flatMap(x=>x.all())]}}
globalThis.document={createElement:()=>new El(),addEventListener(){},removeEventListener(){},querySelectorAll:()=>[]};
globalThis.window={};globalThis.alert=x=>{throw Error(x)};
let uid='ratan',home=new El(),board={tasks:{}},calls={};
for(let i=1;i<6;i++)board.tasks[i]={key:String(i),uid:i==5?'other':uid,title:'item'+i,state:'pending',rev:1,at:1};
const render=()=>calls.eventPrep({metadata:{},docs:[{id:'b',data:()=>board}]});
let f={collection:(db,n)=>n,doc:(col,id)=>col,serverTimestamp:()=>2,onSnapshot:(q,o,fn)=>{calls[q]=fn;return ()=>{}},runTransaction:async(db,fn)=>fn({get:async q=>({data:()=>q=='eventPrep'?board:{closed:false}}),update:(q,update)=>{board.tasks[update.last]=update['tasks.'+update.last];render()}})};
const stop=startWork({db:{},f,uid,name:'Ratan',owner:false,home,bookings:()=>[{id:'b',date:'2027-01-01',venueName:'Mango'}],today:()=> '2026-12-27'});
try{
render();const button=home.all().find(x=>x.textContent?.includes('स्वीकार करें (4)'));assert(button);
assert(!home.all().some(x=>x.textContent?.includes('item5')));
await button.onclick();
assert.equal(Object.values(board.tasks).filter(t=>t.state==='working'&&t.acceptedAt===2).length,4);
assert.equal(board.tasks[5].state,'pending');
assert(!home.all().some(x=>x.textContent?.includes('स्वीकार करें')));
console.log('PASS one click 4, unrelated task untouched')
}finally{stop()}

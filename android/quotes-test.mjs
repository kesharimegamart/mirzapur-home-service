import {defaults} from '../catering-model.mjs';
import assert from 'node:assert/strict';
globalThis.window=globalThis;
let stored='';
globalThis.localStorage={setItem:(k,v)=>stored=v,getItem:()=>stored};
let config={verify:{ok:true},eventSlots:[],businessSettings:{whatsappEnabled:true,serviceWhatsApp:'919876543210'},eventVenues:[{id:'v',fields:{name:'Venue',ready:true,platePrice:200,venuePrice:30000}}],cateringConfig:{config:{json:JSON.stringify({...defaults,premium:true,royal:true})}}};
globalThis.fetch=async path=>({json:async()=>config[path.split('/').pop()]});
async function start(name){
 window.loaded=false;window.freeze=false;await import('./out/assets/engine.mjs?run='+name);
 for(let j=0;j<100&&!window.loaded;j++)await new Promise(r=>setTimeout(r,2));
 assert(window.loaded);return catalog();
}
let c=await start('online');assert(c.live&&c.menu&&!c.cached);assert.equal(c.venues[0].name,'Venue');
const p={id:'v',date:'2027-01-01',food:true,n:100,event:'Wedding',meals:[{ids:[0,1],n:100,time:'21:00',end:'23:00',type:'Dinner'}],extra:{},level:0};
const online=preview(p);assert(online.total>0);await verify(p);assert(checked.ok);
console.log(comparePackages(p));assert(comparePackages(p).options.length>0);
config.eventSlots.push({id:'v_2027-01-01_evening',fields:{booked:true}});await verify(p);assert(checked.error);
p.id='';const total=preview(p).total;assert(total>0);
config.verify={unavailable:true,code:'NETWORK'};c=await start('offline');assert(c.cached&&!c.ready&&!c.live);assert(!preview(p).canSend);assert.equal(preview(p).total,total);
stored=JSON.stringify({...JSON.parse(stored),when:Date.now()-8*86400000});c=await start('expired');assert(!c.cached&&!c.menu);assert.equal(preview(p).total,0);
console.log('PASS: live quote, locked slot, cached price, offline send block and stale price expiry');
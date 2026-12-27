const {readFileSync}=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
let fn,handlers={},notice=[],opened=[];
const self={location:{origin:'https://fixture.invalid'},registration:{showNotification:(...args)=>{notice.push(args);return Promise.resolve()}},clients:{openWindow:url=>{opened.push(url);return Promise.resolve()}},addEventListener:(type,handler)=>handlers[type]=handler,skipWaiting:()=>Promise.resolve()};
vm.runInNewContext(readFileSync(path.join(__dirname,'../team-notify.js'),'utf8'),{self,URL,importScripts:()=>{},firebase:{initializeApp(){},messaging:()=>({onBackgroundMessage:cb=>fn=cb})}});
(async()=>{
 await fn({data:{kind:'test',text:'Test notification'}});
 assert.equal(notice.length,1);assert.equal(notice[0][0],'Mirzapur · वेबसाइट टेस्ट');assert.equal(notice[0][1].silent,false);
 assert.equal(notice[0][1].data.mhsLocalPath,'/event-admin.html');
 await fn({data:{kind:'duty',text:'Accept tasks'}});assert.equal(notice[1][1].tag,'team-duty');
 await fn({data:{}});assert.equal(notice.length,2);
 handlers.notificationclick({notification:{data:notice[0][1].data,close(){}},stopImmediatePropagation(){},waitUntil:p=>p});
 assert.equal(opened[0],'https://fixture.invalid/event-admin.html');
 console.log('PASS background worker displays test and duty notification, opens team login on tap');
})().catch(err=>{console.error(err);process.exit(1)});

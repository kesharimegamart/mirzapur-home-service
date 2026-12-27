import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import {getMessaging} from 'firebase-admin/messaging';
import {onDocumentWritten,onDocumentCreated} from 'firebase-functions/v2/firestore';
import {onSchedule} from 'firebase-functions/v2/scheduler';
import {dutyPlan} from './duty-policy.js';
const region='asia-south1',opts={region,maxInstances:3};
const day=t=>new Date(t+19800000).toISOString().slice(0,10);
const ref=(c,id)=>getFirestore().collection(c).doc(id);
async function role(uid,login){
 const [session,admin,member]=await Promise.all(['eventSessions','admins','eventTeam'].map(c=>ref(c,uid).get()));
 if(!Number.isInteger(login)||session.data()?.login!==login)return '';
 return admin.data()?.active===true?'owner':member.data()?.active===true?'agent':'';
}
// Preserve any pending test across a refresh of the same registered device.
export const eventDutyDevice=onCall({...opts,enforceAppCheck:true},async req=>{
 const uid=req.auth?.uid,login=req.auth?.token?.auth_time,{token,enabled,platform,test=false}=req.data||{};
 const access=uid?await role(uid,login):'';
 if(!access)throw new HttpsError('permission-denied','Active team login required');
 if(!['web','android'].includes(platform)||typeof token!=='string'||token.length<32||token.length>4096||typeof enabled!=='boolean'||typeof test!=='boolean'||test&&(!enabled||platform!=='web'))throw new HttpsError('invalid-argument','Invalid device');
 const d=ref('eventDutyDevices',uid+'-'+platform);
 if(!enabled){await getFirestore().runTransaction(async tx=>{if((await tx.get(d)).data()?.token===token)tx.delete(d)});return {ok:true,backgroundVersion:31}}
 const now=Date.now();
 const registration=await getFirestore().runTransaction(async tx=>{
  const prior=(await tx.get(d)).data()||{},same=prior.uid===uid&&prior.token===token&&prior.login===login&&prior.platform===platform;
  const row=same?{...prior,uid,login,platform,token}:{uid,login,platform,token};
  if(test){
   if(!same||!(row.testAt>now)&&now-(row.testRequestedAt||0)>=60000){
    row.testAt=now+15000;row.testRequestedAt=now;row.testResult='queued';
   }else if(!(row.testAt>now))throw new HttpsError('resource-exhausted','Wait one minute before another test');
  }
  tx.set(d,row);
  return {needSeed:row.seedVersion!==31||test,testScheduled:test&&row.testAt>now,testResult:row.testResult||''};
 });
 if(registration.needSeed){
  await seedExisting(uid,access);
  await getFirestore().runTransaction(async tx=>{
   const fresh=(await tx.get(d)).data();
   if(fresh?.token===token&&fresh.login===login)tx.update(d,{seedVersion:31});
  });
 }
 return {ok:true,backgroundVersion:31,testScheduled:registration.testScheduled,testResult:registration.testResult};
});
// Read-only inspection of existing tasks. Do not reassign, accept or alter booking records.
// Previously assigned work may pre-date the Cloud Function deployment.
async function seedExisting(uid,access){
 let q=getFirestore().collection('eventPrep');
 if(access==='agent')q=q.where('members','array-contains',uid);
 const found=await q.get();
 for(const snap of found.docs){
  const tasks=Object.values(snap.data().tasks||{});
  if(!tasks.some(t=>t.state==='pending'&&t.name!=='Owner'&&(access==='owner'||t.uid===uid)))continue;
  const due=ref('eventDutyQueue',snap.id);
  await getFirestore().runTransaction(async tx=>{
   if((await tx.get(due)).exists)return;
   const active=await readState(tx,snap.id);
   if(!active||!Object.values(active).some(t=>t.state==='pending'&&t.name!=='Owner'&&(access==='owner'||t.uid===uid)))return;
   tx.set(due,{next:Date.now(),buckets:{},notified:{}});
  });
 }
}
async function sendOne(device,kind,text,id,roleFilter=''){
 const {uid,login,token,platform}=device;
 const r=await role(uid,login);
 if(!r||roleFilter&&r!==roleFilter)return 'inactive';
 const data={kind,text,id:String(id),uid,login:String(login)};
 try{
  await getMessaging().send({token,data,...(platform==='web'?{webpush:{headers:{TTL:'120',Urgency:'high'}}}:{android:{priority:'high',ttl:120000}})});
  return 'sent';
 }catch(e){
  if(e.code==='messaging/registration-token-not-registered'){
   const d=ref('eventDutyDevices',uid+'-'+platform);
   await getFirestore().runTransaction(async tx=>{
    const row=(await tx.get(d)).data();if(row?.token===token&&row.login===login)tx.delete(d);
   }).catch(()=>{});
   return 'expired';
  }
  console.warn('Duty delivery',e.code||'unknown');return 'failed';
 }
}
async function push(target,kind,text,id){
 const devices=await getFirestore().collection('eventDutyDevices').get();
 await Promise.all(devices.docs.map(async snap=>{
  const d=snap.data();
  if(Array.isArray(target)&&!target.includes(d.uid))return;
  await sendOne(d,kind,text,id,target==='owners'?'owner':'');
 }));
}
// Test only the browser that asked for it. Claimed once, so cron retries cannot duplicate it.
async function sendDueTests(now){
 const due=await getFirestore().collection('eventDutyDevices').where('testAt','<=',now).orderBy('testAt').limit(40).get();
 await Promise.all(due.docs.map(async doc=>{
  const row=await getFirestore().runTransaction(async tx=>{
   const r=(await tx.get(doc.ref)).data();
   if(!r||r.platform!=='web'||!Number.isFinite(r.testAt)||r.testAt>now)return null;
   tx.update(doc.ref,{testAt:FieldValue.delete(),testResult:'sending'});return r;
  });
  if(!row)return;
  const result=await sendOne(row,'test','यह वेबसाइट का बैकग्राउंड टेस्ट नोटिफिकेशन है।','test-'+row.testRequestedAt);
  await getFirestore().runTransaction(async tx=>{
   const r=(await tx.get(doc.ref)).data();
   if(r?.token===row.token&&r.login===row.login&&r.testRequestedAt===row.testRequestedAt)tx.update(doc.ref,{testResult:result,testSentAt:Date.now()});
  });
 }));
}
const trigger=document=>({...opts,document});
async function readState(tx,bid){
 const [prep,booking,closing]=await Promise.all(['eventPrep','eventBookings','eventClosing'].map(c=>tx.get(ref(c,bid))));
 const b=booking.data();
 if(!prep.exists||!b||['completed','cancelled'].includes(b.status)||closing.data()?.closed||(b.days?.at(-1)||b.date)<day(Date.now()))return null;
 return prep.data().tasks;
}
async function refresh(bid,id){
 const due=ref('eventDutyQueue',bid);
 const plan=await getFirestore().runTransaction(async tx=>{
  const tasks=await readState(tx,bid),old=(await tx.get(due)).data()||{},p=dutyPlan(tasks,Date.now(),old);
  if(Number.isFinite(p.next))tx.set(due,{next:p.next,buckets:p.buckets,notified:p.notified});
  else tx.delete(due);
  return p;
 });
 if(plan.repeat.length)await push(plan.repeat,'duty','काम स्वीकार करना बाकी है।',id);
 if(plan.escalate.length)await push('owners','duty','15 मिनट से काम की स्वीकृति बाकी है।',id);
}
export const eventDutyChange=onDocumentWritten(trigger('eventPrep/{bid}'),async e=>{
 const before=e.data.before.data()?.tasks||{},after=e.data.after.data(),bid=e.params.bid;
 await refresh(bid,e.id);
 const key=after?.last,t=after?.tasks[key];if(!t)return;
 const fresh=await getFirestore().runTransaction(tx=>readState(tx,bid));
 if(fresh?.[key]?.rev!==t.rev)return;
 if(t.state==='pending'&&t.name!=='Owner')await push([t.uid],'duty','नया काम मिला है। स्वीकार करें।',e.id);
 if(t.state==='working'&&before[key]?.state==='pending')await push('owners','accepted','एजेंट ने काम स्वीकार किया।',e.id);
 if(t.state==='done'&&before[key]?.state!=='done')await push('owners','complete','टीम ने काम पूरा किया।',e.id);
});
export const eventDutyClock=onSchedule({...opts,schedule:'* * * * *',timeZone:'Asia/Kolkata',maxInstances:1},async e=>{
 await sendDueTests(Date.now()).catch(e=>console.warn('Background test queue',e.code||'unknown'));
 const q=await getFirestore().collection('eventDutyQueue').where('next','<=',Date.now()).orderBy('next').limit(80).get();
 for(const doc of q.docs)await refresh(doc.id,doc.id+'-'+e.scheduleTime);
});
export const eventDutyBooking=onDocumentWritten(trigger('eventBookings/{bid}'),async e=>{
 const a=e.data.before.data(),b=e.data.after.data();
 if(!b||b.status==='cancelled'||b.status==='completed'){await ref('eventDutyQueue',e.params.bid).delete();return}
 if(!a||a.status!==b.status&&b.status==='confirmed')await push('all','booking','नई बुकिंग आई है। रिकॉर्ड देखें।',e.id);
 if(b.advance>(a?.advance||0))await push('owners','payment','बुकिंग में भुगतान जुड़ा है।',e.id);
});
export const eventDutyExpense=onDocumentCreated(trigger('eventLedger/{entry}'),async e=>{
 if(e.data.data().kind==='खर्च')await push('owners','expense','नया खर्च दर्ज हुआ। पार्टी का हिसाब देखें।',e.id);
});
export const eventDutyReceipt=onDocumentCreated(trigger('eventLedger/{entry}/receipts/{key}'),async e=>push('owners','receipt','नया बिल अपलोड हुआ।',e.id));
export const eventDutyNear=onSchedule({...opts,schedule:'0 9 * * *',timeZone:'Asia/Kolkata'},async e=>{
 const q=await getFirestore().collection('eventPrep').where('date','in',[day(Date.now()),day(Date.now()+86400000)]).get();
 for(const doc of q.docs){
  const tasks=await getFirestore().runTransaction(tx=>readState(tx,doc.id));
  const ids=[...new Set(Object.values(tasks||{}).filter(t=>t.state!=='done').map(t=>t.uid))];
  if(ids.length){await push(ids,'near','पार्टी नजदीक है। बाकी काम देखें।',doc.id+e.scheduleTime);await push('owners','near','आगामी पार्टी की तैयारी बाकी है।',doc.id+e.scheduleTime)}
 }
});


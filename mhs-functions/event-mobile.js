import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import {getAuth} from 'firebase-admin/auth';
import {randomUUID} from 'node:crypto';
export const updateEventAgentMobile=onCall({region:'asia-south1',enforceAppCheck:true,maxInstances:2},async req=>{
 const actor=req.auth?.uid,login=req.auth?.token?.auth_time;
 if(!actor||!Number.isInteger(login)) throw new HttpsError('unauthenticated','Login required');
 const {uid,mobile,previous,name,contactEmail,active,canConfirm}=req.data||{};
 if(typeof uid!=='string'||!uid||uid.length>128||uid.includes('/')||uid===actor||typeof mobile!=='string'||!/^[6-9][0-9]{9}$/.test(mobile)||typeof name!=='string'||!name.trim()||name.length>80||typeof contactEmail!=='string'||contactEmail.length>200||typeof active!=='boolean'||typeof canConfirm!=='boolean')throw new HttpsError('invalid-argument','Invalid agent');
 const db=getFirestore(),auth=getAuth(),ref=db.doc('eventTeam/'+uid),lock=db.doc('eventMobileLocks/'+uid),key=randomUUID(),email=mobile+'@agent.mhs.invalid';
 async function check(tx){
 const [o,s,a,m,l]=await Promise.all(['admins/'+actor,'eventSessions/'+actor,'admins/'+uid,'eventTeam/'+uid,'eventMobileLocks/'+uid].map(p=>tx.get(db.doc(p))));
 if(o.data()?.active!==true||s.data()?.login!==login||a.exists||!['manager','staff'].includes(m.data()?.role))throw new HttpsError('permission-denied','Owner only');
 if((m.data().mobile||'')!==previous)throw new HttpsError('aborted','Refresh team');
 if(l.exists&&l.data().key!==key&&l.data().until>Date.now())throw new HttpsError('aborted','Retry later');
 return m.data().email;
 }
 const old=await db.runTransaction(async tx=>{const before=await check(tx);tx.set(lock,{key,until:Date.now()+120000});return before});
 let changed=false;
 try{
 const target=await auth.getUser(uid);
 if(target.email!==old&&target.email!==email)throw new HttpsError('failed-precondition','Login mismatch');
 if(target.email!==email){await auth.updateUser(uid,{email,emailVerified:false});changed=true}
 await auth.revokeRefreshTokens(uid);
 await db.runTransaction(async tx=>{
 if(await check(tx)!==old)throw new HttpsError('aborted','Refresh');
 tx.update(ref,{name:name.trim(),email,mobile,contactEmail,active,canConfirm,updatedBy:actor,updatedAt:FieldValue.serverTimestamp()});
 tx.delete(db.doc('eventSessions/'+uid));tx.delete(lock);
 });
 return {ok:true};
 }catch(e){
 if(changed&&(await ref.get()).data()?.email===old)await auth.updateUser(uid,{email:old});
 if(e.code==='auth/email-already-exists')throw new HttpsError('already-exists','Mobile already in use');
 throw e;
 }finally{await db.runTransaction(async tx=>{if((await tx.get(lock)).data()?.key===key)tx.delete(lock)}).catch(()=>{})}
});

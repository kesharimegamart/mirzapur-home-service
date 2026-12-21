import {onCall,HttpsError} from 'firebase-functions/v2/https';
import {getFirestore} from 'firebase-admin/firestore';
import {getAuth} from 'firebase-admin/auth';
// Only a recently authenticated active Owner may reset a registered agent.
export const resetEventAgentPassword=onCall({region:'asia-south1',enforceAppCheck:true,maxInstances:2},async req=>{
 const ownerUid=req.auth?.uid,authTime=req.auth?.token?.auth_time;
 if(!ownerUid||typeof authTime!=='number'||Date.now()/1000-authTime>300)throw new HttpsError('unauthenticated','Reauthenticate as Owner.');
 const {uid,password}=req.data||{};
 if(typeof uid!=='string'||uid.length<1||uid.length>128||uid.includes('/')||uid===ownerUid||typeof password!=='string'||password.length<8||password.length>128)throw new HttpsError('invalid-argument','Invalid reset request.');
 const db=getFirestore(),[owner,member,targetAdmin]=await Promise.all([db.doc('admins/'+ownerUid).get(),db.doc('eventTeam/'+uid).get(),db.doc('admins/'+uid).get()]);
 if(owner.data()?.active!==true||!member.exists||targetAdmin.exists||!['manager','staff'].includes(member.data()?.role))throw new HttpsError('permission-denied','Agent reset denied.');
 const auth=getAuth(),target=await auth.getUser(uid);
 if(target.email!==member.data().email)throw new HttpsError('failed-precondition','Agent identity mismatch.');
 await auth.updateUser(uid,{password});await auth.revokeRefreshTokens(uid);
 return {ok:true};
});

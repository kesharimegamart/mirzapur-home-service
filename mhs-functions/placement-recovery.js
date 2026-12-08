// Bounded, server-only recovery of missed free registration events.
import {FieldPath,FieldValue} from 'firebase-admin/firestore';
import {processJoin,PlacementError} from './auto-placement.js';
export async function markException(db,uid){
 const request=db.collection('treeJoinRequests').doc(uid),state=db.collection('treeState').doc('current');
 await db.runTransaction(async tx=>{
  const [j,s]=await Promise.all([tx.get(request),tx.get(state)]);
  if(!j.exists||(s.data()?.edges||[]).some(e=>e.child===uid)||j.data().placementStatus==='review')return;
  // Owner/admin can read this generic status; clients cannot modify the request.
  tx.update(request,{placementStatus:'review',placementCheckedAt:FieldValue.serverTimestamp()});
 });
}
export async function reconcilePending(db,limit=20){
 if(!Number.isInteger(limit)||limit<1||limit>20)throw Error('Invalid recovery batch');
 const cfg=db.collection('treeSettings').doc('public'),cursorRef=db.collection('treeAutomationInternal').doc('recovery');
 if((await cfg.get()).data()?.enabled!==true)return {status:'disabled',scanned:0,placed:0,exceptions:0,retry:0};
 const [cursor,state]=await Promise.all([cursorRef.get(),db.collection('treeState').doc('current').get()]);
 const last=cursor.data()?.after;
 let q=db.collection('treeJoinRequests').orderBy(FieldPath.documentId()).limit(limit);
 if(typeof last==='string'&&last.length>0&&!last.includes('/'))q=q.startAfter(last);
 const rows=await q.get(),placedIds=new Set((state.data()?.edges||[]).map(e=>e.child));
 const result={status:'ok',scanned:rows.size,placed:0,exceptions:0,retry:0};
 for(const row of rows.docs){
  if(placedIds.has(row.id))continue;
  try{
   const r=await processJoin(db,row.id);
   if(r.status==='placed')result.placed++;
   if(r.status==='disabled')return {...result,status:'disabled'};
  }catch(e){
   if(e instanceof PlacementError){await markException(db,row.id);result.exceptions++}
   else result.retry++;
  }
 }
 // Resume from next ID; wrap at end so older missed/temporarily blocked requests are revisited.
 await cursorRef.set({after:rows.size===limit?rows.docs.at(-1).id:null,updatedAt:FieldValue.serverTimestamp()});
 return result;
}

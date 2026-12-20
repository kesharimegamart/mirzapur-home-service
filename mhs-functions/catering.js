import {onCall,HttpsError} from 'firebase-functions/v2/https'
import {getFirestore,FieldValue} from 'firebase-admin/firestore'
import {compile} from './catering-pricing.js'
export const publishCatering=onCall({region:'asia-south1',maxInstances:2},async req=>{
 const uid=req.auth?.uid,db=getFirestore()
 if(!uid||!(await db.doc('admins/'+uid).get()).data()?.active)throw new HttpsError('permission-denied','Admin only')
 const {draft,revision}=req.data
 let catalogue
 try{catalogue=compile(draft)}catch{throw new HttpsError('invalid-argument','Check prices and menu')}
 const pub=db.doc('cateringConfig/public'),priv=db.doc('cateringConfig/private')
 await db.runTransaction(async tx=>{
  const current=await tx.get(pub)
  if((current.data()?.updatedAt?.toMillis()??0)!==revision)throw new HttpsError('aborted','Refresh before saving')
  // Firestore rejects nested arrays. Keep the complete, versioned tables encoded.
  tx.set(priv,{config:{json:JSON.stringify(draft)},updatedAt:FieldValue.serverTimestamp()})
  tx.set(pub,{config:{open:catalogue.open,json:JSON.stringify(catalogue)},updatedAt:FieldValue.serverTimestamp()})
 })
 return {ok:true}
})

import {FieldValue} from 'firebase-admin/firestore';
export async function initializeFreeCustomer(db,uid){
 if(typeof uid!=='string'||!uid||uid.includes('/')||uid.length>128)throw Error('Invalid customer identity');
 const d=(c,id)=>db.collection(c).doc(id),stamp=()=>FieldValue.serverTimestamp();
 return db.runTransaction(async tx=>{
  const [customer,join,label,counter,view]=await Promise.all([tx.get(d('customers',uid)),tx.get(d('treeJoinRequests',uid)),tx.get(d('accountLabels',uid)),tx.get(d('identityCounters','customer')),tx.get(d('treeViews',uid))]);
  if(!customer.exists||(customer.data().accountStatus||'active')!=='active')return 'unavailable';
  // Side placement owns ID allocation and tree publication atomically.
  if(join.exists)return 'branch-request';
  const legacy=customer.data().referralCode;if(legacy!=='MHS'+uid.toUpperCase())return 'invalid-code';
  const map=await tx.get(d('customerReferralCodes',legacy));if(map.data()?.customerUid!==uid)return 'invalid-routing';
  let rootId=label.data()?.displayId;
  if(label.exists&&(label.data().kind!=='customer'||!/^MHS-C[0-9]{4,8}$/.test(rootId||'')))throw Error('Invalid existing label');
  if(!label.exists){
   const n=(counter.exists?Number(counter.data().last):0)+1;
   if(!Number.isSafeInteger(n)||n<1||n>99999999)throw Error('Invalid identity counter');
   const code='MHS'+String(1000+n);rootId='MHS-C'+String(n).padStart(4,'0');
   const alias=d('shortCodes',code);if((await tx.get(alias)).exists)throw Error('Identity collision');
   tx.set(d('identityCounters','customer'),{last:n});tx.create(d('accountLabels',uid),{kind:'customer',displayId:rootId,code,number:n,createdAt:stamp()});tx.create(alias,{kind:'customer',legacyCode:legacy});
  }
  // Tree retired: customer labels and short codes only; never create a new tree view.
  return 'ready';
 });
}

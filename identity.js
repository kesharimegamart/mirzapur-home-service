import {doc,getDoc,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
export const officialRegister=(code)=>'https://gomirzapurhomeservice.com/register.html?ref='+encodeURIComponent(code);
export function promoMessage(code){return ['🏠 *MIRZAPUR HOME SERVICE*','आपकी पसंद की दुकान से सामान, सीधे आपके घर तक!','','🛒 किराना • फल व सब्जियाँ • स्टेशनरी • मेडिकल सामान','🛵 Monthly plans ₹399 से (वर्तमान प्लान वेबसाइट पर देखें)','','🎁 *Registration Code: '+code+'*','👇 अपनी Customer ID बनाएँ:',officialRegister(code),'','📍 Mirzapur, Uttar Pradesh','Powered by Keshari Wholesale'].join('\n')}
export async function readLabel(db,uid){const s=await getDoc(doc(db,'accountLabels',uid));return s.exists()?s.data():null}
export async function assignLabel(db,uid,kind,legacyCode){
 if(!['staff','customer'].includes(kind)||!legacyCode)throw Error('Invalid identity');
 return runTransaction(db,async tx=>{
  const ref=doc(db,'accountLabels',uid),counter=doc(db,'identityCounters',kind);
  const previous=await tx.get(ref);if(previous.exists()){const d=previous.data();if(d.kind!==kind)throw Error('Account role conflict');return d}
  const seq=await tx.get(counter);const number=(seq.exists()?Number(seq.data().last):0)+1;
  if(!Number.isSafeInteger(number)||number<1||number>99999999)throw Error('Invalid identity counter');
  const id=kind==='staff'?'MHS-S'+String(number).padStart(3,'0'):'MHS-C'+String(number).padStart(4,'0');
  const code=kind==='staff'?'S'+String(number).padStart(3,'0'):'MHS'+String(1000+number);
  const alias=doc(db,'shortCodes',code),aliasSnap=await tx.get(alias);
  if(aliasSnap.exists())throw Error('Short code collision: contact support team');
  const data={kind,displayId:id,code,number};
  tx.set(counter,{last:number});tx.set(ref,{...data,createdAt:serverTimestamp()});tx.set(alias,{legacyCode,kind});
  return data;
 })
}
export async function resolveCode(db,code){if(!/^(?:MHS[0-9]+|S[0-9]+)$/.test(code))return code;const s=await getDoc(doc(db,'shortCodes',code));if(!s.exists())throw Error('Referral / Staff Code not found.');const d=s.data();if(!d.legacyCode)throw Error('Invalid code.');return d.legacyCode}
export async function recordSeen(db,uid,profile){if((profile.lastSeenAt?.toMillis?.()||0)>Date.now()-86400000)return;const {updateDoc}=await import('https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js');await updateDoc(doc(db,'customers',uid),{lastSeenAt:serverTimestamp()})}

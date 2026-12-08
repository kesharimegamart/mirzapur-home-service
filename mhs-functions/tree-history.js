import {FieldValue} from 'firebase-admin/firestore';
import {createHash} from 'node:crypto';
// Private, append-only audit evidence. No wallet, payment, or placement mutations.
export function revisionKey(time){
 if(!time||!Number.isSafeInteger(time.seconds)||!Number.isInteger(time.nanoseconds)||time.nanoseconds<0||time.nanoseconds>=1e9)throw Error('Missing revision timestamp');
 return String(time.seconds)+'_'+String(time.nanoseconds).padStart(9,'0');
}
export function checkedEdges(edges){
 if(!Array.isArray(edges)||edges.length>1000)throw Error('Invalid tree size');
 const slots=new Map(),parents=new Map();
 const out=edges.map(e=>{
  if(!e||typeof e.parent!=='string'||typeof e.child!=='string'||!e.parent||!e.child||e.parent===e.child||!['L','R'].includes(e.side)||!/^MHS-C[0-9]{4,8}$/.test(e.parentId||'')||!/^MHS-C[0-9]{4,8}$/.test(e.childId||''))throw Error('Invalid historical edge');
  const sides=slots.get(e.parent)||new Set();if(sides.has(e.side)||parents.has(e.child))throw Error('Duplicate historical placement');sides.add(e.side);slots.set(e.parent,sides);parents.set(e.child,e.parent);
  return {parent:e.parent,child:e.child,side:e.side,parentId:e.parentId,childId:e.childId};
 });
 for(const uid of parents.keys()){const visited=new Set();for(let p=uid;p;p=parents.get(p)){if(visited.has(p))throw Error('Historical cycle');visited.add(p)}}
 return out;
}
export async function archiveTreeRevision(db,before,after){
 if(!after?.exists)throw Error('Tree deletion requires review');
 const version=revisionKey(after.updateTime),previous=before?.exists?revisionKey(before.updateTime):null,edges=checkedEdges(after.data().edges);
 const contentHash=createHash('sha256').update(JSON.stringify({previous,edges})).digest('hex');
 const ref=db.collection('treeHistory').doc(version);
 return db.runTransaction(async tx=>{
  const existing=await tx.get(ref);
  if(existing.exists){if(existing.data().contentHash!==contentHash)throw Error('Conflicting tree revision');return 'duplicate'}
  tx.create(ref,{version,previous,asOf:after.updateTime,edges,contentHash,capturedAt:FieldValue.serverTimestamp()});
  return 'recorded';
 });
}

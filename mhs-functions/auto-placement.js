import {findPlacement} from './tree-placement.js';
import {FieldValue} from 'firebase-admin/firestore';
const stamp=()=>FieldValue.serverTimestamp();
const good=id=>typeof id==='string'&&/^MHS-C[0-9]{4,8}$/.test(id);
const validUid=id=>typeof id==='string'&&id.length>0&&id.length<=128&&!id.includes('/');
class PlacementError extends Error{}
const fail=m=>{throw new PlacementError(m)};
function makeView(edges,uid,id){const nodes=[],seen=new Set([uid]),queue=[{uid,id,level:0}];for(let i=0;i<queue.length;i++){const p=queue[i];if(p.level>=8)continue;for(const side of ['L','R']){const e=edges.find(e=>e.parent===p.uid&&e.side===side);if(!e)continue;if(seen.has(e.child))fail('Invalid cycle');seen.add(e.child);const n={id:e.childId,parentId:p.id,side,level:p.level+1};nodes.push(n);queue.push({uid:e.child,id:e.childId,level:n.level})}}return {rootId:id,nodes}}
function affected(edges,e){const list=[{uid:e.child,id:e.childId},{uid:e.parent,id:e.parentId}];let p=e.parent;for(let n=1;n<8;n++){const a=edges.find(x=>x.child===p);if(!a)break;list.push({uid:a.parent,id:a.parentId});p=a.parent}return list}
const active=s=>s.exists&&(s.data().accountStatus||'active')==='active';
export async function processJoin(db,uid,trail=[]){
 if(!validUid(uid)||trail.includes(uid)||trail.length>=64)fail('Referral dependency invalid');
 const ref=(c,id)=>db.collection(c).doc(id),state=ref('treeState','current'),request=ref('treeJoinRequests',uid);
 // Resolve earlier pending ancestor first, even if delivery order is reversed.
 const initial=await request.get();if(!initial.exists)return {status:'missing'};
 const sponsor=initial.data().parentUid,side=initial.data().side;
 if(!validUid(sponsor)||sponsor===uid||!['L','R'].includes(side))fail('Invalid request');
 const [before,ancestor]=await Promise.all([state.get(),ref('treeJoinRequests',sponsor).get()]);
 if((before.data()?.edges||[]).some(e=>e.child===uid))return {status:'already-placed'};
 if(ancestor.exists&&!(before.data()?.edges||[]).some(e=>e.child===sponsor))await processJoin(db,sponsor,[...trail,uid]);
 return db.runTransaction(async tx=>{
  const [cfg,ss,j,c,p,r,aj,cl,pl,seq]=await Promise.all([tx.get(ref('treeSettings','public')),tx.get(state),tx.get(request),tx.get(ref('customers',uid)),tx.get(ref('customers',sponsor)),tx.get(ref('referralProfiles',uid)),tx.get(ref('treeJoinRequests',sponsor)),tx.get(ref('accountLabels',uid)),tx.get(ref('accountLabels',sponsor)),tx.get(ref('identityCounters','customer'))]);
  const edges=ss.data()?.edges||[];
  if(!Array.isArray(edges))fail('Invalid tree state');
  if(edges.some(e=>e.child===uid))return {status:'already-placed'};
  if(cfg.data()?.enabled!==true)return {status:'disabled'};
  if(!j.exists||j.data().parentUid!==sponsor||j.data().side!==side||!active(c)||!active(p)||r.data()?.referrerUid!==sponsor)fail('Referral or account not verified');
  const legacy=c.data().referredBy;
  if(typeof legacy!=='string'||!/^MHS[A-Z0-9_-]{1,29}$/.test(legacy)||p.data().referralCode!==legacy)fail('Invalid referral code');
  const routing=await tx.get(ref('customerReferralCodes',legacy));
  if(routing.data()?.customerUid!==sponsor)fail('Referral routing mismatch');
  if(aj.exists&&!edges.some(e=>e.child===sponsor))throw Error('Parent placement pending');
  let pos;try{pos=findPlacement(edges,sponsor,uid,side)}catch(e){fail(e.message)}
  let number=seq.exists?Number(seq.data().last):0;if(!Number.isSafeInteger(number)||number<0||number>99999999)fail('Invalid identity counter');
  const identities=[];
  async function label(id,snapshot,customer){
   if(snapshot.exists){const d=snapshot.data();if(d.kind!=='customer'||!good(d.displayId))fail('Invalid account label');return d.displayId}
   if(++number>99999999)fail('Identity capacity reached');
   const code='MHS'+String(1000+number),displayId='MHS-C'+String(number).padStart(4,'0'),alias=ref('shortCodes',code),legacyCode=customer.data().referralCode;
   if(typeof legacyCode!=='string'||legacyCode!=='MHS'+id.toUpperCase())fail('Customer identity not verified');
   const old=await tx.get(alias);if(old.exists)fail('Short code collision');
   identities.push({id,code,displayId,number,alias,legacyCode});return displayId;
  }
  const parentId=await label(sponsor,pl,p),childId=await label(uid,cl,c);
  let destId=parentId;
  if(pos.parent!==sponsor){const [dl,dc]=await Promise.all([tx.get(ref('accountLabels',pos.parent)),tx.get(ref('customers',pos.parent))]);if(!active(dc)||dl.data()?.kind!=='customer'||!good(dl.data()?.displayId))fail('Placement account unavailable');destId=dl.data().displayId}
  const edge={parent:pos.parent,child:uid,side:pos.side,parentId:destId,childId},next=[...edges,edge];
  const views=affected(next,edge).map(a=>({uid:a.uid,data:makeView(next,a.uid,a.id)}));
  // No writes until every identity, placement and view has been validated.
  if(identities.length)tx.set(ref('identityCounters','customer'),{last:number});
  for(const x of identities){tx.create(ref('accountLabels',x.id),{kind:'customer',displayId:x.displayId,code:x.code,number:x.number,createdAt:stamp()});tx.create(x.alias,{kind:'customer',legacyCode:x.legacyCode})}
  tx.set(state,{edges:next,updatedAt:stamp()});
  for(const v of views)tx.set(ref('treeViews',v.uid),{...v.data,updatedAt:stamp()});
  return {status:'placed',depth:pos.depth};
 });
}
export {PlacementError};

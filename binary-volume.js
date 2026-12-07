// Read-only business-volume calculation. Not a payout engine.
// Integer paise, eight placement levels per customer. No joining credits.
export function monthIST(ms){return new Date(ms+19800000).toISOString().slice(0,7)}
export function volumeReport(customers,edges,payments,month){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('Invalid month');
 if(!Array.isArray(edges)||edges.length>1000)throw Error('Placement tree unavailable or pilot limit exceeded');
 const ids=new Set(customers.map(c=>c.uid)),children=new Map(),parents=new Map(),own=new Map(),seenPayments=new Set();
 let missing=0,excluded=0,approved=0;
 function add(a,b){const n=a+b;if(!Number.isSafeInteger(n))throw Error('Volume exceeds safe range');return n}
 for(const e of edges){
  if(!ids.has(e.parent)||!ids.has(e.child)||e.parent===e.child||!['L','R'].includes(e.side)||parents.has(e.child))throw Error('Invalid placement record');
  const k=children.get(e.parent)||{};if(k[e.side])throw Error('Duplicate side');k[e.side]=e.child;children.set(e.parent,k);parents.set(e.child,e.parent);
 }
 for(const uid of ids){let p=uid;const visited=new Set();while(p){if(visited.has(p))throw Error('Placement cycle');visited.add(p);p=parents.get(p)}}
 for(const p of payments){
  if(p.status!=='approved')continue;
  if(!p.id||seenPayments.has(p.id))throw Error('Duplicate payment record');seenPayments.add(p.id);
  if(!Number.isFinite(p.reviewedMs)){missing++;continue}
  if(monthIST(p.reviewedMs)!==month)continue;
  if(!ids.has(p.customerUid)||typeof p.amount!=='number'||!Number.isFinite(p.amount)||p.amount<=0){excluded++;continue}
  const n=Math.round(p.amount*100);if(!Number.isSafeInteger(n)||n<=0||Math.abs(p.amount*100-n)>1e-6){excluded++;continue}
  own.set(p.customerUid,add(own.get(p.customerUid)||0,n));approved++;
 }
 function branch(uid,side){
  const root=children.get(uid)?.[side],levels=Array.from({length:8},()=>({count:0,paise:0}));let todo=root?[root]:[];
  for(let i=0;i<8&&todo.length;i++){const next=[];for(const p of todo){levels[i].count++;levels[i].paise=add(levels[i].paise,own.get(p)||0);const ch=children.get(p)||{};if(ch.L)next.push(ch.L);if(ch.R)next.push(ch.R)}todo=next}
  return {levels,count:levels.reduce((s,l)=>s+l.count,0),paise:levels.reduce((s,l)=>add(s,l.paise),0)};
 }
 const rows=customers.map(c=>{const left=branch(c.uid,'L'),right=branch(c.uid,'R'),matched=Math.min(left.paise,right.paise);
 return {...c,ownPaise:own.get(c.uid)||0,left,right,matched,matchedCombined:add(matched,matched),leftExcess:left.paise-matched,rightExcess:right.paise-matched,placed:parents.has(c.uid),hasChildren:children.has(c.uid)}});
 return {rows,missing,excluded,approved,unplaced:rows.filter(r=>!r.placed&&!r.hasChildren).length};
}

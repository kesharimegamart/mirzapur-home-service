import {volumeReport} from './binary-volume.js';
// Nominal 10% on matched volume; monthly tree pool capped at 15% of approved gross sales.
// Read-only simulation; no balances, settlement or entitlement.
export const MATCH_BPS=1000;
function sum(a,b){const v=a+b;if(!Number.isSafeInteger(v)||v<0)throw Error('Invalid volume');return v}
export function matchMonth(left,right,openingLeft=0,openingRight=0){
 for(const v of [left,right,openingLeft,openingRight])if(!Number.isSafeInteger(v)||v<0)throw Error('Invalid volume');
 const l=sum(left,openingLeft),r=sum(right,openingRight),m=Math.min(l,r),combined=sum(m,m);
 return {openingLeft,openingRight,matched:m,matchedCombined:combined,leftExcess:l-m,rightExcess:r-m,nominalPaise:Math.floor(combined/10)};
}
function months(from,to){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(from)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(to)||from>to)throw Error('Invalid simulation period');
 let y=Number(from.slice(0,4)),m=Number(from.slice(5)),out=[];
 while(true){const k=String(y).padStart(4,'0')+'-'+String(m).padStart(2,'0');if(k>to)break;out.push(k);if(out.length>12)throw Error('Simulation maximum 12 months');if(++m===13){m=1;y++}}
 return out;
}
// Largest remainder allocation, deterministic UID tie-break. Integer arithmetic.
export function allocatePool(rows,sales,treeLimit=null){
 if(!Number.isSafeInteger(sales)||sales<0)throw Error('Invalid sales');
 const standardBudget=Number(BigInt(sales)*15n/100n),directReserve=Math.floor(sales/10);
 if(treeLimit!==null&&(!Number.isSafeInteger(treeLimit)||treeLimit<0))throw Error('Invalid tree limit');
 const treeBudget=treeLimit===null?standardBudget:Math.min(standardBudget,treeLimit);
 const total=rows.reduce((a,r)=>sum(a,r.nominalPaise),0),target=Math.min(total,treeBudget);
 const ranked=rows.map((r,i)=>{const weight=BigInt(r.nominalPaise)*BigInt(target),den=BigInt(total||1);return {i,uid:r.uid,amount:Number(weight/den),remainder:weight%den}});
 let spare=target-ranked.reduce((a,r)=>sum(a,r.amount),0);
 ranked.sort((a,b)=>a.remainder===b.remainder?(a.uid<b.uid?-1:a.uid>b.uid?1:0):a.remainder>b.remainder?-1:1);
 for(const r of ranked)if(spare>0&&r.amount<rows[r.i].nominalPaise){r.amount++;spare--}
 if(spare!==0)throw Error('Allocation incomplete');
 const amounts=new Map(ranked.map(r=>[r.i,r.amount]));
 return {rows:rows.map((r,i)=>({...r,previewPaise:amounts.get(i)})),treeBudget,directReserve,nominalTotal:total,preview:target,unusedTreeBudget:treeBudget-target};
}
export function simulateMatching(customers,edges,payments,from,to){
 const carry=new Map();let report=null,cumulativeSales=0,cumulativePreview=0;
 for(const month of months(from,to)){
  const next=volumeReport(customers,edges,payments,month);
  next.rows=next.rows.map(r=>{const prior=carry.get(r.uid)||{leftExcess:0,rightExcess:0};const result=matchMonth(r.left.paise,r.right.paise,prior.leftExcess,prior.rightExcess);carry.set(r.uid,result);return {...r,...result}});
  const sales=next.rows.reduce((s,r)=>sum(s,r.ownPaise),0),allocation=allocatePool(next.rows,sales),preview=allocation.preview;
  cumulativeSales=sum(cumulativeSales,sales);cumulativePreview=sum(cumulativePreview,preview);
  report={...next,...allocation,month,from,sales,preview,cumulativeSales,cumulativePreview};
 }
 return report;
}

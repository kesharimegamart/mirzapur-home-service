import {volumeReport} from './binary-volume.js';
// Proposed 5% on both matched legs, rounded down to a whole paisa.
// Read-only simulation; no balances, settlement or entitlement.
export const MATCH_BPS=500;
function sum(a,b){const v=a+b;if(!Number.isSafeInteger(v)||v<0)throw Error('Invalid volume');return v}
export function matchMonth(left,right,openingLeft=0,openingRight=0){
 for(const v of [left,right,openingLeft,openingRight])if(!Number.isSafeInteger(v)||v<0)throw Error('Invalid volume');
 const l=sum(left,openingLeft),r=sum(right,openingRight),m=Math.min(l,r),combined=sum(m,m);
 return {openingLeft,openingRight,matched:m,matchedCombined:combined,leftExcess:l-m,rightExcess:r-m,previewPaise:Math.floor(combined/20)};
}
function months(from,to){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(from)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(to)||from>to)throw Error('Invalid simulation period');
 let y=Number(from.slice(0,4)),m=Number(from.slice(5)),out=[];
 while(true){const k=String(y).padStart(4,'0')+'-'+String(m).padStart(2,'0');if(k>to)break;out.push(k);if(out.length>12)throw Error('Simulation maximum 12 months');if(++m===13){m=1;y++}}
 return out;
}
export function simulateMatching(customers,edges,payments,from,to){
 const carry=new Map();let report=null,cumulativeSales=0,cumulativePreview=0;
 for(const month of months(from,to)){
  const next=volumeReport(customers,edges,payments,month);
  next.rows=next.rows.map(r=>{const prior=carry.get(r.uid)||{leftExcess:0,rightExcess:0};const result=matchMonth(r.left.paise,r.right.paise,prior.leftExcess,prior.rightExcess);carry.set(r.uid,result);return {...r,...result}});
  const sales=next.rows.reduce((s,r)=>sum(s,r.ownPaise),0),preview=next.rows.reduce((s,r)=>sum(s,r.previewPaise),0);
  cumulativeSales=sum(cumulativeSales,sales);cumulativePreview=sum(cumulativePreview,preview);
  report={...next,month,from,sales,preview,cumulativeSales,cumulativePreview};
 }
 return report;
}

import {createHash} from 'node:crypto';
import {matchMonth,allocatePool} from '../binary-matching.js';
// Offline, synthetic-only rehearsal. Never connects to Firebase or real wallets.
const money=n=>{if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid paise');return n};
const add=(a,b)=>money(a+b);
const id=x=>typeof x==='string'&&/^TEST-[A-Z0-9-]{1,80}$/.test(x);
function graph(edges,people){
 const parents=new Map(),slots=new Set();
 for(const e of edges){
  if(!people.has(e.parent)||!people.has(e.child)||e.parent===e.child||!['L','R'].includes(e.side)||parents.has(e.child)||slots.has(e.parent+':'+e.side))throw Error('Invalid test tree');
  parents.set(e.child,e);slots.add(e.parent+':'+e.side)
 }
 for(const uid of people){const seen=new Set();for(let p=uid;p;p=parents.get(p)?.parent){if(seen.has(p))throw Error('Tree cycle');seen.add(p)}}
 return parents;
}
export function rehearse({period,customers,revisions,sales,through}){
 if(!/^TEST-\d{4}-(0[1-9]|1[0-2])$/.test(period)||!Number.isSafeInteger(through)||through<=0)throw Error('Synthetic period required');
 const people=new Set(customers);if(people.size!==customers.length||customers.some(x=>!id(x)))throw Error('Only unique synthetic customer IDs');
 const history=[...revisions].sort((a,b)=>a.at-b.at);
 if(!history.length||history[0].previous!==null)throw Error('Missing test history baseline');
 const revIds=new Set();
 for(const [i,r] of history.entries()){
  if(!id(r.id)||revIds.has(r.id)||!Number.isSafeInteger(r.at)||r.at<0||r.at>through||(i&&(r.at<=history[i-1].at||r.previous!==history[i-1].id)))throw Error('Incomplete tree history');
  revIds.add(r.id);r.graph=graph(r.edges,people);
 }
 let total=0,direct=0,cap=0;const seen=new Set(),vol=new Map(customers.map(uid=>[uid,{L:0,R:0}]));
 for(const s of [...sales].sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id))){
  if(!id(s.id)||seen.has(s.id)||!people.has(s.buyer)||!Number.isSafeInteger(s.at)||s.at<history[0].at||s.at>through)throw Error('Unverifiable or duplicate test sale');
  seen.add(s.id);
  if(s.kind!=='retail_goods'||s.delivered!==true||s.testOnly!==true)throw Error('Only delivered synthetic retail sales');
  const gross=money(s.goodsPaise),tax=money(s.taxPaise),refund=money(s.refundPaise),cost=money(s.costPaise),credit=money(s.directPaise),budget=money(s.budgetPaise);
  if(tax>gross||refund>gross-tax||cost>gross-tax-refund)throw Error('Unreconciled synthetic sale');
  const net=gross-tax-refund;
  if(credit>budget||budget>net-cost||budget>Math.floor(net/4))throw Error('Invalid sale budget');
  total=add(total,net);direct=add(direct,credit);cap=add(cap,budget);
  // Exclude any refunded order from matching until its final eligibility is reviewed.
  if(refund!==0||net===0){if(credit||budget)throw Error('Refund requires zero test budget');continue}
  const version=history.findLast(r=>r.at<=s.at);let child=s.buyer;
  for(let i=0;i<8;i++){const edge=version.graph.get(child);if(!edge)break;const v=vol.get(edge.parent);v[edge.side]=add(v[edge.side],net);child=edge.parent}
 }
 const directReserve=Math.floor(total/10),limit=Math.max(0,cap-Math.max(direct,directReserve)),rows=customers.map(uid=>({uid,...matchMonth(vol.get(uid).L,vol.get(uid).R)}));
 const allocation=allocatePool(rows,total,limit);
 const entries=allocation.rows.filter(r=>r.previewPaise>0).map(r=>({id:period+':'+r.uid,uid:r.uid,amountPaise:r.previewPaise,type:'TEST_ONLY'})).sort((a,b)=>a.id.localeCompare(b.id));
 const fingerprint=createHash('sha256').update(JSON.stringify({period,through,total,direct,cap,entries,history:history.map(({id,previous,at,edges})=>({id,previous,at,edges})),sales:[...sales].sort((a,b)=>a.id.localeCompare(b.id))})).digest('hex');
 return {period,through,total,direct,cap,entries,fingerprint,treePreview:allocation.preview,testOnly:true};
}
// In-memory test settlement, deterministic replay; production ledger is not supported.
export function postTestRun(state,run){
 if(run.testOnly!==true||!/^TEST-\d{4}-\d{2}$/.test(run.period)||run.entries.some(e=>!id(e.uid)||e.type!=='TEST_ONLY'||!Number.isSafeInteger(e.amountPaise)||e.amountPaise<=0))throw Error('Synthetic settlement only');
 const old=state.runs.get(run.period);
 if(old){if(old!==run.fingerprint)throw Error('Conflicting test rerun');return 'duplicate'}
 const ids=new Set();for(const e of run.entries){if(ids.has(e.id)||state.credits.has(e.id))throw Error('Duplicate test credit');ids.add(e.id)}
 for(const e of run.entries)state.credits.set(e.id,{...e});
 state.runs.set(run.period,run.fingerprint);return 'posted-test-only';
}

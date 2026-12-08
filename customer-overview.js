import {walletSummary,walletSum} from './wallet-summary.js';
import {matchMonth,allocatePool} from './binary-matching.js';
// Read-only company report. No database access or settlement.
export function customerOverview(customers,edges,ledger,withdrawals){
 const people=new Map(customers.map(c=>[c.uid,c]));
 if(people.size!==customers.length)throw Error('Duplicate customer');
 const children=new Map(),parents=new Map();
 for(const e of edges){
  if(!people.has(e.parent)||!people.has(e.child)||e.parent===e.child||!['L','R'].includes(e.side)||parents.has(e.child))throw Error('Invalid tree');
  const sides=children.get(e.parent)||{};if(sides[e.side])throw Error('Duplicate position');sides[e.side]=e.child;children.set(e.parent,sides);parents.set(e.child,e.parent);
 }
 for(const uid of people.keys()){const visited=new Set();for(let p=uid;p;p=parents.get(p)){if(visited.has(p))throw Error('Tree cycle');visited.add(p)}}
 const creditsBy=new Map(),withdrawalsBy=new Map();
 for(const [list,map] of [[ledger,creditsBy],[withdrawals,withdrawalsBy]])for(const d of list){const group=map.get(d.customerUid)||[];group.push(d);map.set(d.customerUid,group)}
 const accounts=new Map(customers.map(c=>{const w=walletSummary(creditsBy.get(c.uid)||[],withdrawalsBy.get(c.uid)||[]);return [c.uid,{earned:w.earned,balance:w.balance,paid:walletSum(w.withdrawals.filter(x=>x.status==='paid')),pending:walletSum(w.withdrawals.filter(x=>x.status!=='paid'))}]}));
 function node(uid){const c=people.get(uid);return c?{uid,name:c.name,label:c.label,wallet:accounts.get(uid)}:null}
 function view(root,focus=root){if(!people.has(root)||!people.has(focus))throw Error('Unknown customer');let depth=0,p=focus;while(p!==root){p=parents.get(p);if(!p||++depth>8)throw Error('Outside customer tree')};const sides=children.get(focus)||{};return {focus:node(focus),depth,parent:depth?parents.get(focus):null,left:depth<8?node(sides.L):null,right:depth<8?node(sides.R):null}}
 return {accounts,view};
}
// Synthetic case only: no customer IDs, no writes, no real sale.
export function testMatching(left,right,sales){
 const result=matchMonth(left,right);const pool=allocatePool([{uid:'synthetic',nominalPaise:result.nominalPaise}],sales);
 return {...result,treeBudget:pool.treeBudget,directReserve:pool.directReserve,previewPaise:pool.preview,totalPreviewPaise:pool.preview+pool.directReserve};
}

// All money values are integer paise. Never modify/delete the original amount.
const valid=n=>Number.isSafeInteger(n)&&n>=0;
export function officeAdjustment(old,c,corrected,version){
 if(!old||!c||!valid(old.amount)||!valid(corrected)||!valid(c.received)||!valid(c.handed)||c.handed>c.received)throw Error('नकद खाता सही नहीं है।');
 const previous=old.correctedTo??old.amount,v=old.correctionVersion||0;
 if(version!==v||!valid(previous))throw Error('जमा बदल गई है। फिर खोलें।');
 const delta=corrected-previous,handed=c.handed+delta;
 if(!delta||!valid(handed)||handed>c.received)throw Error('सुधार के बाद जमा रकम सीमा में होनी चाहिए और बदलाव शून्य नहीं हो सकता।');
 return {delta,handed,version:v+1};
}
export function receiptReversal(id,r,a,c,viaAgent,method='cash'){
 if(!a||!r||r.advance||!['cash','upi'].includes(method)||r.method!==method||r.voidedBy||r.correctionOf||r.amount<=0||!valid(r.amount)||a.lastReceiptId!==id||a.paid!==r.paidAfter||a.paid-r.amount<a.advance)throw Error('केवल अंतिम वास्तविक किस्त रसीद रद्द कर सकते हैं।');
 const paid=a.paid-r.amount;
 if(!viaAgent)return {paid};
 if(!c||!valid(c.received)||!valid(c.handed)||c.received-r.amount<c.handed)throw Error('पहले एजेंट की ऑफिस जमा का मिलान करें।');
 return {paid,received:c.received-r.amount};
}
export function dailyTotals(receipts,handovers){
 let customerCash=0,customerUpi=0,officeCash=0,officeOnline=0;
 const agents=new Map(),agent=id=>{if(!agents.has(id))agents.set(id,{staffUid:id,collected:0,cashGiven:0,onlineGiven:0});return agents.get(id);};
 for(const r of receipts){
  if(!Number.isSafeInteger(r.amount)||!['cash','upi'].includes(r.method))throw Error('रसीद जाँचें।');
  if(r.method==='cash'){customerCash+=r.amount;if(!r.advance&&r.collectorUid)agent(r.collectorUid).collected+=r.amount;}else customerUpi+=r.amount;
 }
 for(const r of handovers){
  if(!Number.isSafeInteger(r.amount)||!r.staffUid)throw Error('जमा जाँचें।');
  if(r.id.startsWith('online_v12_')){officeOnline+=r.amount;agent(r.staffUid).onlineGiven+=r.amount;}else{officeCash+=r.amount;agent(r.staffUid).cashGiven+=r.amount;}
 }
 return {customerCash,customerUpi,officeCash,officeOnline,byCollector:[...agents.values()].sort((a,b)=>a.staffUid.localeCompare(b.staffUid)),receiptCount:receipts.length,handoverCount:handovers.length};
}

export function dayAgentBalances(cashRows,todayReceipts,todayHandovers,laterReceipts,laterHandovers){
 const sum=(rows,fn)=>rows.filter(fn).reduce((n,r)=>n+r.amount,0);
 return cashRows.map(c=>{
  const isReceipt=r=>r.collectorUid===c.id&&r.method==='cash'&&!r.advance;
  const isOffice=r=>r.staffUid===c.id;
  const collected=sum(todayReceipts,isReceipt),sent=todayHandovers.filter(isOffice);
  const online=sum(sent,x=>x.id.startsWith('online_v12_')),given=sum(sent,()=>true);
  const closing=c.received-c.handed-sum(laterReceipts,isReceipt)+sum(laterHandovers,isOffice),opening=closing-collected+given;
  if(!valid(opening)||!valid(closing))throw Error('एजेंट का पुराना हिसाब पहले मिलाएँ।');
  return {staffUid:c.id,opening,collected,cashGiven:given-online,onlineGiven:online,closing};
 }).sort((a,b)=>a.staffUid.localeCompare(b.staffUid));
}


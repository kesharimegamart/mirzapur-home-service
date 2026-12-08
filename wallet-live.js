import {walletSummary} from './wallet-summary.js';
// Read-only. Never creates credits. Ignore cache-only or pending snapshots.
export function watchWalletPair(subscribe,render,unavailable){
 let active=true,failed=false;const latest=[null,null],stops=[];
 const receive=(i,s)=>{
  if(!active||failed)return;
  latest[i]=s.metadata.fromCache||s.metadata.hasPendingWrites?null:s.docs.map(d=>d.data());
  if(!latest[0]||!latest[1]){unavailable('waiting');return}
  try{render(walletSummary(latest[0],latest[1]),latest[1])}catch(e){unavailable('error')}
 };
 const error=()=>{if(!active||failed)return;failed=true;unavailable('error')};
 try{for(const [i,name] of ['walletLedger','withdrawalRequests'].entries())stops.push(subscribe(name,s=>receive(i,s),error))}catch(e){error()}
 return ()=>{active=false;for(const stop of stops)stop()};
}

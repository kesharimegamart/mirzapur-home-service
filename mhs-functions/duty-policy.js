export function dutyPlan(tasks,now,prior={}){
 const buckets={},notified={},escalate=[],repeat=[];
 let next=Infinity;
 for(const t of Object.values(tasks||{})){
  if(t.state!=='pending'||!t.uid||t.name==='Owner'||!t.at?.toMillis)continue;
  const age=Math.max(0,now-t.at.toMillis()),slot=Math.floor(age/300000),id=t.key+'-'+t.rev;
  if(slot>=3){notified[id]=true;if(!prior.notified?.[id])escalate.push(id)}
  if(slot>0&&slot>(prior.buckets?.[id]||0))repeat.push(t.uid);
  buckets[id]=slot;next=Math.min(next,now+300000-age%300000);
 }
 return {next,buckets,notified,escalate,repeat:[...new Set(repeat)]};
}

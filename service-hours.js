// Opening hours are local Indian time; matching Firestore rules use server time.
export const defaultHours=Object.freeze({enabled:true,openMinute:0,closeMinute:0});
export function serviceOpen(config=defaultHours,now=Date.now()){
 const {enabled,openMinute:o,closeMinute:c}=config;
 if(enabled!==true||![o,c].every(n=>Number.isInteger(n)&&n>=0&&n<1440))return false;
 const t=new Date(now),m=(t.getUTCHours()*60+t.getUTCMinutes()+330)%1440;
 return o===c||(o<c?m>=o&&m<c:m>=o||m<c);
}
export const timeText=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
export function serviceStatus(c,now=Date.now()){
 if(!c)return 'Service status unavailable';
 if(c.enabled!==true)return 'Service temporarily closed';
 const hours=c.openMinute===c.closeMinute?'24 hours':timeText(c.openMinute)+' – '+timeText(c.closeMinute)+' IST';
 return (serviceOpen(c,now)?'Open':'Closed')+' · '+hours;
}

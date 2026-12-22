// A service day ends at 06:00 the next morning. UTC math keeps local dates stable.
export function serviceDays(date,count){
 if(!Number.isInteger(count)||count<1||count>5||!/^\d{4}-\d\d-\d\d$/.test(date))throw Error('तारीख और दिन जाँचें।');
 const t=Date.parse(date+'T00:00:00Z');
 if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==date)throw Error('तारीख जाँचें।');
 return Array.from({length:count},(_,i)=>new Date(t+i*86400000).toISOString().slice(0,10));
}
export const datesOf=b=>b.days||[b.date];
export const rangeLabel=b=>b.days?b.date+' – '+b.days.at(-1)+' ('+b.days.length+' दिन)':b.date;
export function spanTime(days,start,end){
 if(![start,end].every(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t))||start<'06:00')throw Error('शुरुआत सुबह 6 बजे या उसके बाद रखें।');
 const finish=end<='06:00'?serviceDays(days.at(-1),2)[1]:days.at(-1);
 return days[0]+' '+start+' → '+finish+' '+end;
}
export function splitMenus(b){
 const menus=[b.menu||''];
 for(const day of (b.days||[]).slice(1)){
  const last=menus.pop(),mark='\n--- '+day+' ---\n',index=last.indexOf(mark);
  menus.push(index<0?last:last.slice(0,index),index<0?'':last.slice(index+mark.length));
 }
 return menus;
}
export function joinMenus(days,menus){
 const value=days.map((day,i)=>(i?'\n--- '+day+' ---\n':'')+(menus[i]||'')).join('');
 if(value.length>7000)throw Error('सभी दिनों का मेन्यू मिलाकर 7000 अक्षरों तक रखें।');
 return value;
}

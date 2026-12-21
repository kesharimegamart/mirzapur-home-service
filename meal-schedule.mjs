import {quote,labels} from './catering-model.mjs?v=5';
const types=['Breakfast','Lunch','Evening Snacks','Dinner','Other'];
const times={'Breakfast':['07:00','09:00'],'Lunch':['12:00','15:00'],'Evening Snacks':['17:00','19:00'],'Dinner':['21:00','23:00'],'Other':['16:00','17:00']};
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const timeOK=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const serviceDay=t=>(Number(t.slice(0,2))*60+Number(t.slice(3))-360+1440)%1440;
export const mealTime=t=>{if(!timeOK(t))return '—';const [h,m]=t.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+' '+(h<12?'AM':'PM')+(h<6?' (next day)':'')};
const endOffset=t=>t==='06:00'?1440:serviceDay(t);
export const validMealRange=m=>timeOK(m.time)&&timeOK(m.end)&&m.time!==m.end&&endOffset(m.end)>serviceDay(m.time);
export const mealRange=m=>mealTime(m.time)+' – '+(m.end==='06:00'?'6:00 AM (next day)':mealTime(m.end));
export const mealHeading=m=>m.type+' · '+mealRange(m)+' · '+m.n+' guests';
export function validMeals(meals,eventGuests,mode){
 return mode==='staff'||meals.length>0&&meals.every(m=>types.includes(m.type)&&validMealRange(m)&&Number.isSafeInteger(m.n)&&m.n>=1&&m.n<=eventGuests&&m.ids.length>0);
}
export function menuLines(c,meals){
 return [...meals].sort((a,b)=>serviceDay(a.time)-serviceDay(b.time)).flatMap(m=>[mealHeading(m),...c.groups.flatMap((g,i)=>{const items=m.ids.map(j=>c.items[j]).filter(x=>x?.enabled&&x.group===i).map(x=>x.name);return items.length?[g+' — '+items.join(', ')]:[]})]);
}
// Food and consumables are charged every serving. Reusable staff/equipment,
// transport, kitchen team and package upgrade are sized once for peak demand.
export function scheduledQuote(c,s,meals){
 if(s.mode==='staff'||!meals?.length)return quote(c,s);
 const qs=meals.map(m=>quote(c,{...s,n:m.n,ids:m.ids}));
 if(qs.length===1)return qs[0];
 const units={},lines=[];
 for(const key of Object.keys(labels)){
  const counts=qs.map(q=>q.units[key]||0);
  const count=['paper','gas'].includes(key)?counts.reduce((a,b)=>a+b,0):Math.max(...counts);
  if(!count)continue;
  units[key]=count;
  let price=count*c.rates[key];
  if(key==='kitchen')price=Math.max(...qs.map(q=>q.lines.find(([name])=>name===labels.kitchen)?.[1]||0));
  lines.push([labels[key]+(count>1?' × '+count:''),price]);
 }
 const food=qs.flatMap(q=>q.food),subtotal=qs.reduce((a,q)=>a+q.subtotal,0),base=subtotal+lines.reduce((a,l)=>a+l[1],0);
 const eligible=qs.some(q=>q.eligible),options=[0,1,2].map(k=>Math.max(...qs.filter(q=>q.eligible).map(q=>q.options[k]),0));
 const level=eligible&&((s.level===1&&c.premium)||(s.level===2&&c.royal))?s.level:0;
 const wait=(units.waiter||0)+(units.lady||0);
 return {lines,units,food,subtotal,base,eligible,options,level,total:Math.ceil(base+options[level]-1e-7),wait,women:level?wait:units.lady||0,cleaning:units.cleaner||0};
}
export function mountMealSchedule(root,{changed,added}){
 let rows=[{type:'Dinner',time:times.Dinner[0],end:times.Dinner[1],n:'',ids:[]}],active=0,last={};
 const current=()=>rows[active],snapshot=n=>rows.map(m=>({...m,n:m.n===''?n:Number(m.n),ids:[...m.ids]}));
 function paint(n){
  const m=current();
  const selection=rows.map((r,i)=>'<option value="'+i+'" '+(i===active?'selected':'')+'>'+escape(r.type)+' · '+mealRange(r)+(r.ids.length?' ✓':'')+'</option>').join('');
  root.innerHTML='<div class="meal-switch"><label><span class="meal-count">Meal '+(active+1)+' of '+rows.length+'</span><select data-meal-switch aria-label="Select meal">'+selection+'</select></label><button type="button" data-meal-add '+(rows.length>=6?'disabled':'')+'>+ Add Meal</button></div><div class="meal-fields"><label>Meal<select data-meal-type>'+types.map(t=>'<option '+(t===m.type?'selected':'')+'>'+t+'</option>').join('')+'</select></label><label class="meal-from">From<input aria-label="Meal start time" type="time" data-meal-time value="'+escape(m.time)+'"></label><label class="meal-to">To<input aria-label="Meal end time" type="time" data-meal-end value="'+escape(m.end)+'"></label><label class="meal-guests">Guests<input aria-label="Meal guests" type="number" inputmode="numeric" min="1" max="'+n+'" data-meal-guests value="'+escape(m.n===''?n:m.n)+'"></label></div>'+(rows.length>1?'<button type="button" data-meal-remove>Remove this meal</button>':'');
 }
 root.addEventListener('click',e=>{
  if(e.target.closest('[data-meal-add]')&&rows.length<6){
   const type=types.find(t=>!rows.some(r=>r.type===t))||'Other';
   rows.push({type,time:times[type][0],end:times[type][1],n:'',ids:[]});active=rows.length-1;added?.();paint(last.n);changed(true);
  }else if(e.target.closest('[data-meal-remove]')&&rows.length>1){
   rows.splice(active,1);active=Math.min(active,rows.length-1);paint(last.n);changed(true);
  }
 });
 root.addEventListener('input',e=>{
  const t=e.target,m=current();
  if(t.matches('[data-meal-time]'))m.time=t.value;
  else if(t.matches('[data-meal-end]'))m.end=t.value;
  else if(t.matches('[data-meal-guests]'))m.n=t.value===''?'0':t.value;
  else return;
  const option=root.querySelector('[data-meal-switch]')?.options[active];if(option)option.textContent=m.type+' · '+mealRange(m)+(m.ids.length?' ✓':'');
  changed(false);
 });
 root.addEventListener('change',e=>{
  const t=e.target,m=current();
  if(t.matches('[data-meal-switch]')){active=Number(t.value);paint(last.n);changed(true);return}
  if(t.matches('[data-meal-type]')){m.type=t.value;[m.time,m.end]=times[m.type];}
  else return;
  paint(last.n);changed(false);
 });
 return {
  sync(n,type){const first=rows[0];const next={n,type};if(last.type!==type&&types.includes(type)){first.type=type;[first.time,first.end]=times[type]}if(!root.childElementCount||last.n!==n||last.type!==type)paint(n);last=next;},
  get ids(){return current().ids},set ids(ids){current().ids=[...ids];const option=root.querySelector('[data-meal-switch]')?.options[active];if(option)option.textContent=current().type+' · '+mealRange(current())+(ids.length?' ✓':'')},
  get count(){return rows.length},snapshot,
  clear(){for(const row of rows)row.ids=[]},
  remap(old,next){for(const row of rows){const names=row.ids.map(i=>old.items[i]?.name);row.ids=next.items.flatMap((x,i)=>x.enabled&&names.includes(x.name)?[i]:[])}paint(last.n)}
 };
}

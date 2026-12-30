// Booking list and receipts only use fields shared with the active team.
export function normal(value){
 return String(value??'').normalize('NFKC').toLowerCase().trim()
  .replace(/[०-९]/g,n=>String(n.charCodeAt(0)-2406)).replace(/\s+/g,' ');
}
export const total=b=>Number(b.amount||0)+Number(b.extras||0);
export const balance=b=>total(b)-Number(b.advance||0);
export const collectible=b=>['confirmed','completed'].includes(b.status)&&balance(b)>0;
export const displayDate=iso=>String(iso||'').split('-').reverse().join('/');
export const sameBill=(shown,b)=>['advance','amount','extras','date','name','mobile','status','venueId'].every(k=>shown[k]===b[k]);
export function selectRows(rows,raw,filter,day){
 const query=normal(raw),mobile=query.replace(/[+()\s.-]/g,'').replace(/^91(?=\d{10}$)/,'');
 const byDue=filter==='due'||filter==='late';
 return rows.filter(b=>{
  const days=b.days||[b.date];
  if(byDue){
   if(!collectible(b)||filter==='late'&&!(b.dueDate&&b.dueDate<day))return false;
  }else if(filter==='today'){
   if(b.status!=='confirmed'||!days.includes(day))return false;
  }else if(filter==='next'){
   if(b.status!=='confirmed'||!(b.date>day))return false;
  }else if(filter&&b.status!==filter)return false;
  if(!query||/^\d+$/.test(mobile)&&normal(b.mobile).includes(mobile))return true;
  const text=normal([b.name,b.mobile,b.venueName,b.event,b.id,b.createdByName,...days,...days.map(displayDate)].join(' '));
  return query.split(' ').every(term=>text.includes(term));
 }).sort((a,b)=>byDue?(a.dueDate||'9999').localeCompare(b.dueDate||'9999')||a.date.localeCompare(b.date):
  filter==='next'?a.date.localeCompare(b.date):b.date.localeCompare(a.date));
}
export function receiptText(b,h,receiver){
 return ['MIRZAPUR CATERING & EVENTS','भुगतान रसीद',b.name+' • '+b.venueName,
 'कार्यक्रम '+displayDate(b.date)+(b.days?.length>1?' – '+displayDate(b.days.at(-1)):''),
 'भुगतान '+displayDate(h.date)+' • '+h.method,'अभी जमा '+rs(h.change),
 'कुल रकम '+rs(total(h)),'कुल जमा '+rs(h.received),'उस समय बकाया '+rs(total(h)-h.received),
 'रकम ली • '+receiver,'बुकिंग '+b.id,'संदर्भ '+String(h.recordedAt||'').replace(/\D/g,'')].join('\n');
}
const rs=value=>'₹'+Number(value).toLocaleString('en-IN');
const synonyms=['पनीर paneer panir','बटर butter','मसाला masala','शाही shahi','मटर matar','कड़ाही कढ़ाई कढाई kadai kadhai','दाल dal daal','फ्राई fry','तड़का तड़का tadka','मखनी makhani','नान naan nan','रोटी roti','तंदूरी tandoori','चावल rice chawal','जीरा jeera jira','पुलाव pulao','सलाद salad','पापड़ पापड़ papad','पूरी puri poori','आलू aloo alu','दम dum','फुल्की fulki','चाट chaat chat','चाय tea chai','कॉफी कॉफ़ी coffee','गुलाब gulab','जामुन jamun','राजभोग rajbhog','रसगुल्ला rasgulla','आइसक्रीम आइस-क्रीम icecream','नूडल्स noodles','मंचूरियन manchurian','सूप soup','छोले chole chhole','भटूरे bhature','मिक्स mix','वेज veg','पानी pani water','कचौड़ी kachori','दही dahi','रायता raita','मिठाई mithai sweet','पकौड़ी pakodi pakora'].map(line=>line.split(' '));
const lookup=new Map(synonyms.flatMap(group=>group.map(k=>[normal(k),group.map(normal)])));
const itemKey=x=>normal(x).replace(/ice cream|आइस क्रीम/g,m=>m.replace(' ',''));
export function menuMatches(name,term){
 const text=itemKey(name);
 return itemKey(term).split(' ').every(q=>(lookup.get(q)||[q]).some(v=>text.includes(v)));
}
const minutes=t=>((Number(t?.slice(0,2))*60+Number(t?.slice(3))+1080)%1440);
export function mealsFit(slot,meals,start,end){
 const [from,to]=slot==='custom'?[minutes(start),end==='06:00'?1440:minutes(end)]:
  slot==='morning'?[0,720]:slot==='evening'?[720,1440]:[0,1440];
 return meals.every(m=>minutes(m.time)>=from&&(m.end==='06:00'?1440:minutes(m.end))<=to);
}

export const MAX_ITEMS=12;
export const COLLECTION='homeServicePackages';
const clean=(s)=>typeof s==='string'?s.trim():'';
export function normalizePackage(input){
 const name=clean(input.name),price=Number(input.price),validityDays=Number(input.validityDays);
 if(!name||name.length>100)throw Error('पैकेज का सही नाम डालें।');
 if(!Number.isInteger(price)||price<1||price>1000000)throw Error('सही कीमत डालें (₹1–10,00,000)।');
 if(!Number.isInteger(validityDays)||validityDays<1||validityDays>365)throw Error('वैधता 1 से 365 दिन होनी चाहिए।');
 if(!Array.isArray(input.items)||input.items.length<1||input.items.length>MAX_ITEMS)throw Error('1 से 12 आइटम जोड़ें।');
 const items=input.items.map((r,i)=>{
  const name=clean(r.name),quantity=clean(r.quantity),day=clean(r.day);
  if(!name||name.length>100||!quantity||quantity.length>60||!day||day.length>100)throw Error('आइटम '+(i+1)+': नाम, मात्रा और डिलीवरी दिन सही लिखें।');
  return {name,quantity,day};
 });
 return {name,price,validityDays,items,active:input.active===true};
}
export function publicPackages(docs){
 return docs.flatMap(d=>{try{const p=normalizePackage(d);return p.active?[{id:d.id,...p}]:[];}catch{return [];}});
}
export function packageEnquiry(p){
 return ['Mirzapur Home Service — पैकेज पूछताछ',p.name,'₹'+p.price+' / '+p.validityDays+' दिन',...p.items.map(i=>i.name+' · '+i.quantity+' · '+i.day),'कृपया उपलब्धता और भुगतान की जानकारी दें।'].join('\n');
}

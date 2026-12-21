// One direct selling-rate list, shared by both Catering Quote builders.
// An empty or zero rate is deliberately unpublished, never a free extra.
export const MASTER_UNITS={fixed:'Per Event',piece:'Per Piece',person:'Per Person',hour:'Per Hour',set:'Per Set'};
const presets=[
 ['chairs','Extra Chairs','piece','Furniture'],['vip-chairs','VIP Chairs','piece','Furniture'],['tables','Extra Tables','piece','Furniture'],['sofas','Sofa Seating','set','Furniture'],['table-covers','Table Covers','piece','Furniture'],['chair-covers','Chair Covers','piece','Furniture'],
 ['coffee-machine','Coffee Machine','set','Food & Live Counters'],['dosa-tawa','Dosa Tawa','set','Food & Live Counters'],['chaat-counter','Extra Live Chaat Counter','set','Food & Live Counters'],['tandoor','Extra Tandoor Setup','set','Food & Live Counters'],['ice-cream-counter','Ice Cream Counter','set','Food & Live Counters'],['juice-counter','Juice / Mocktail Counter','set','Food & Live Counters'],['popcorn-machine','Popcorn Machine','set','Food & Live Counters'],['tea-counter','Tea Counter','set','Food & Live Counters'],['water-station','Water Station','set','Food & Live Counters'],
 ['waiters','Extra Waiters','person','Staff & Equipment'],['lady-waiters','Extra Lady Waiters','person','Staff & Equipment'],['helpers','Extra Helpers','person','Staff & Equipment'],['cleaners','Extra Cleaning Staff','person','Staff & Equipment'],['crockery','Extra Crockery','person','Staff & Equipment'],['buffet','Extra Buffet Counter','set','Staff & Equipment'],['halwai','Extra Halwai','person','Staff & Equipment'],['gas','Gas Stove / Bhatti','set','Staff & Equipment'],['utensils','Extra Cooking Utensils','set','Staff & Equipment'],
 ['dj','DJ & Sound System','fixed','Decoration & Event'],['stage','Stage Decoration','fixed','Decoration & Event'],['balloon','Balloon Decoration','fixed','Decoration & Event'],['engagement-stage','Engagement Stage Decoration','fixed','Decoration & Event'],['flowers','Flower Decoration','fixed','Decoration & Event'],['lighting','Decorative Lighting','fixed','Decoration & Event'],['sound-mic','Sound & Mic','set','Decoration & Event'],['photo','Photography','fixed','Decoration & Event'],
 ['generator','Generator','hour','Utilities & Comfort'],['heater','Room / Outdoor Heater','piece','Utilities & Comfort'],['cooler','Air Cooler','piece','Utilities & Comfort'],['fan','Pedestal Fan','piece','Utilities & Comfort'],['gazebo','Gazebo / Canopy','set','Utilities & Comfort'],['carpet','Carpet / Floor Mat','set','Utilities & Comfort'],['ac-room','Extra AC Guest Room','piece','Utilities & Comfort']
];
export const MASTER_PRESETS=presets.map(([id,name,unit,category])=>({id,name,unit,category,price:null,active:true}));
export const masterKey=name=>{
 let s=String(name||'').toLowerCase().normalize('NFKC').replace(/^\d+\s+/,'').replace(/^extra\s+/,'').replace(/[^a-z0-9\u0900-\u097f]+/g,' ').trim();
 const alias={'dj':'dj sound system','d j':'dj sound system','dj sound':'dj sound system','chair':'chairs','normal chair':'chairs','normal chairs':'chairs','vip chair':'vip chairs','table':'tables','waiter':'waiters','lady waiter':'lady waiters','helper':'helpers','balloon stage':'balloon decoration','balloon stage decoration':'balloon decoration','baloon decoration':'balloon decoration','stage':'stage decoration','engagement stage':'engagement stage decoration','generator set':'generator','coffee counter':'coffee machine','dosa counter':'dosa tawa','dosha tawa':'dosa tawa','ac guest rooms':'ac guest room','ac rooms':'ac guest room','ac room':'ac guest room'};
 return alias[s]||s;
};
export function validateMasterServices(rows){
 if(!Array.isArray(rows)||rows.length>150)throw Error('Maximum 150 master service items.');
 const ids=new Set(),names=new Set();
 return rows.map(r=>{
  const id=String(r.id||'').trim(),name=String(r.name||'').trim(),category=String(r.category||'Other Services').trim(),unit=r.unit,active=r.active!==false;
  const price=r.price==null||String(r.price).trim()===''?null:Number(r.price);
  const key=masterKey(name);
  if(!/^[a-z0-9-]{1,60}$/.test(id)||ids.has(id)||!name||name.length>100||/[\r\n]/.test(name)||!key||names.has(key)||!category||category.length>60||!Object.hasOwn(MASTER_UNITS,unit)||price!==null&&(!Number.isSafeInteger(price)||price<0||price>10000000))throw Error('Check item name, duplicate, unit or rate: '+name);
  ids.add(id);names.add(key);return {id,name,category,unit,price,active};
 });
}
export function adminMasterServices(saved){
 if(!Array.isArray(saved))return structuredClone(MASTER_PRESETS);
 const valid=validateMasterServices(saved);
 // Presets are merged on first open, not seeded to Firebase silently.
 const names=new Set(valid.map(x=>masterKey(x.name))),ids=new Set(valid.map(x=>x.id));
 return [...valid,...MASTER_PRESETS.filter(x=>!ids.has(x.id)&&!names.has(masterKey(x.name)))];
}
export function publicMasterServices(saved){
 if(!Array.isArray(saved))return [];
 return validateMasterServices(saved).filter(x=>x.active&&x.price>0);
}
export async function saveMasterServices(fs,db,rows,revision){
 const masterServices=validateMasterServices(rows),publicServices=publicMasterServices(masterServices);
 const pubRef=fs.doc(db,'cateringConfig','public'),privRef=fs.doc(db,'cateringConfig','private');
 await fs.runTransaction(db,async tx=>{
  const [pub,priv]=await Promise.all([tx.get(pubRef),tx.get(privRef)]);
  if(!pub.exists()||!priv.exists())throw Error('Live catering menu must be set up first.');
  const a=pub.data(),b=priv.data(),v=a.updatedAt?.toMillis();
  if(v!==revision||b.updatedAt?.toMillis()!==v)throw Error('Rates changed in another window. Reload and try again.');
  const p=JSON.parse(a.config.json),d=JSON.parse(b.config.json);
  const publicJson=JSON.stringify({...p,masterServices:publicServices}),privateJson=JSON.stringify({...d,masterServices});
  if(new TextEncoder().encode(publicJson).length>490000||new TextEncoder().encode(privateJson).length>490000)throw Error('Catalogue is too large.');
  const stamp=fs.serverTimestamp();
  tx.set(pubRef,{config:{...a.config,json:publicJson},updatedAt:stamp});
  tx.set(privRef,{config:{...b.config,json:privateJson},updatedAt:stamp});
 });
}

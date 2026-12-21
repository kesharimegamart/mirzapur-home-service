import {isGeneratorService} from './generator-policy.mjs?v=1';
import {publicMasterServices,masterKey} from './master-services.mjs?v=1';
// Extends the existing venue.services list. Old fixed-price services and
// venue-wide facilities remain valid, and booking snapshots keep agreed rates.
import {escape as E,serviceApplies,money,readFacility} from './events-model.mjs?v=11';
export const SERVICE_UNITS={fixed:'Per Event',piece:'Per Piece',person:'Per Person',hour:'Per Hour',set:'Per Set'};
export const SERVICE_PRESETS=[
 ['DJ & Sound System','fixed'],['Stage Decoration','fixed'],['Balloon Decoration','fixed'],
 ['Engagement Stage Decoration','fixed'],['Chairs','piece'],['Extra Chairs','piece'],['VIP Chairs','piece'],
 ['Tables','piece'],['AC Guest Rooms','piece'],['AC Hall','piece'],['Helpers','person'],
 ['Waiters','person'],['Generator','hour'],['Lighting','fixed'],['Crockery','person'],
 ['Buffet Counter','set'],['Flower Decoration','fixed'],['Sound & Mic','fixed']
];
export const unitOf=s=>Object.hasOwn(SERVICE_UNITS,s?.unit)?s.unit:'fixed';
export const maxQuantity=s=>unitOf(s)==='fixed'?1:unitOf(s)==='hour'?168:100000;
const unitSuffix={piece:'',person:' people',hour:' hrs',set:' sets'};
export function quantityFor(s,value=1){
 if(unitOf(s)==='fixed')return 1;
 const n=Number(value);
 if(String(value).trim()===''||!Number.isSafeInteger(n)||n<1||n>maxQuantity(s))throw Error('Enter a valid quantity for '+s.name+'.');
 return n;
}
export function serviceDefinition({name,price,events=[],unit='fixed',included=false,quantity=1}){
 name=String(name||'').trim();
 if(!name||name.length>150||/[\r\n]/.test(name)||!Object.hasOwn(SERVICE_UNITS,unit))throw Error('Check service name and unit.');
 const result={name,price:0,events:[...new Set(events)],unit};
 if(included){
  result.included=true;result.unit=unit==='fixed'?'piece':unit;result.quantity=quantityFor(result,quantity);
 }else{
  if(String(price??'').trim()===''||!Number.isSafeInteger(Number(price))||Number(price)<0)throw Error('Enter charge for '+name+'.');
  result.price=Number(price);
  if(!Number.isSafeInteger(result.price*maxQuantity(result)))throw Error('Charge is too large.');
 }
 return result;
}
export function includedItems(v,event){
 const base=(v?.facilities||[]).filter(x=>typeof x==='string'&&x.trim()&&!isGeneratorService(x));
 const scoped=(v?.services||[]).filter(s=>s?.included===true&&serviceApplies(s,event)&&!isGeneratorService(s.name)).map(s=>{
  const qty=quantityFor({...s,unit:unitOf(s)==='fixed'?'piece':s.unit},s.quantity||1);
  return s.name+(unitOf(s)==='hour'?' (hours)':'')+' — '+qty;
 });
 const nameKey=x=>readFacility(x).name.toLowerCase().trim();
 const scopedNames=new Set(scoped.map(nameKey));
 return [...new Set([...base.filter(x=>!scopedNames.has(nameKey(x))),...scoped])];
}
export function extraChoices(v,event){
 return (v?.services||[]).flatMap((s,i)=>s&&s.included!==true&&typeof s.name==='string'&&Number.isSafeInteger(Number(s.price))&&Number(s.price)>0&&serviceApplies(s,event)?[{key:String(i),service:s}]:[]);
}
export function combinedExtraChoices(v,event,master=[]){
 const local=extraChoices(v,event).filter(x=>!isGeneratorService(x.service.name)),used=new Set(local.map(x=>masterKey(x.service.name)));
 const included=new Set(includedItems(v,event).map(x=>masterKey(readFacility(x).name)));
 let shared=[];try{shared=publicMasterServices(master)}catch{}
 for(const s of shared){
  if(isGeneratorService(s.name))continue;
  const key=masterKey(s.name);
  if(used.has(key)||s.unit==='fixed'&&included.has(key))continue;
  used.add(key);local.push({key:'master-'+s.id,service:s});
 }
 return local;
}
export function serviceSnapshot(s,qty=1){
 const n=quantityFor(s,qty),rate=Number(s.price),price=n*rate;
 if(s.included===true||!Number.isSafeInteger(rate)||rate<0||!Number.isSafeInteger(price))throw Error('Invalid extra service rate.');
 if(unitOf(s)==='fixed')return {name:s.name,price};
 return {name:s.name+' × '+n+(unitSuffix[unitOf(s)]||''),price,serviceName:s.name,quantity:n,unit:unitOf(s),unitPrice:rate};
}
export function selectedServices(choices,selection){
 if(!selection)throw Error('Check selected quantities.');
 return choices.filter(x=>selection.has(x.key)).map(x=>x.historic?structuredClone(x.historic):serviceSnapshot(x.service,selection.get(x.key)));
}
// Legacy links extras=0,1 still work. New links carry index:quantity.
export function parseSelections(value,choices){
 const selected=new Map();
 for(const token of String(value||'').split(',')){
  const m=token.match(/^(\d+|master-[a-z0-9-]{1,60})(?::(\d+))?$/);
  if(!m)continue;
  const choice=choices.find(x=>x.key===m[1]);
  if(!choice)continue;
  try{selected.set(choice.key,quantityFor(choice.service,m[2]||1))}catch{}
 }
 return selected;
}
export const encodeSelections=selection=>[...selection].map(([k,n])=>k+':'+n).join(',');
// Historic bookings retain their exact service names, quantities and rates even
// when a venue price or the catalogue has subsequently changed.
export function bookingServiceChoices(v,event,saved=[],master=[]){
 const choices=combinedExtraChoices(v,event,master),selected=new Map();
 saved.forEach((s,i)=>{
  const match=choices.find(x=>!selected.has(x.key)&&(s.serviceName
   ?x.service.name===s.serviceName&&unitOf(x.service)===s.unit&&Number(x.service.price)===s.unitPrice
   :unitOf(x.service)==='fixed'&&x.service.name===s.name&&Number(x.service.price)===Number(s.price)));
  if(match){try{selected.set(match.key,quantityFor(match.service,s.quantity||1));return}catch{}}
  // If the rate changed, hide the corresponding new option: no accidental
  // double charge when editing a historic agreement.
  const obsolete=choices.findIndex(x=>masterKey(x.service.name)===masterKey(s.serviceName||s.name)&&!selected.has(x.key));
  if(obsolete>=0)choices.splice(obsolete,1);
  const key='saved-'+i;
  choices.push({key,service:{name:s.name,price:s.price,unit:'fixed'},historic:s});
  selected.set(key,1);
 });
 return {choices:[...selected.keys()].map(k=>choices.find(x=>x.key===k)).concat(choices.filter(x=>!selected.has(x.key))),selected};
}
export function renderExtraChoices(box,choices,selected=new Map(),{admin=false}={}){
 box.innerHTML=choices.map(({key,service:s,historic})=>{
  const unit=unitOf(s),on=selected.has(key),multi=unit!=='fixed',qty=selected.get(key)||1;
  const rate=admin?' <small class="extra-rate">'+E(money(s.price))+(multi?' / '+E(SERVICE_UNITS[unit].replace('Per ','')):'')+(historic?' · saved rate':'')+'</small>':'';
  return '<div class="extra-choice"><label class="extra-name"><input type="checkbox" data-extra-key="'+E(key)+'" '+(on?'checked':'')+'><span>'+E(s.name)+rate+'</span></label>'+
   (multi?'<label class="extra-quantity"><span>'+E(unit==='hour'?'Hours':unit==='person'?'People':unit==='set'?'Sets':'Qty')+'</span><input type="number" min="1" max="'+maxQuantity(s)+'" step="1" inputmode="numeric" data-extra-qty="'+E(key)+'" aria-label="'+E(s.name)+' quantity" value="'+qty+'" '+(on?'required':'disabled')+'></label>':'')+'</div>';
 }).join('');
}
export function updateExtraInput(box,target){
 if(!target.hasAttribute('data-extra-key'))return;
 const row=target.closest('.extra-choice'),qty=row?.querySelector('[data-extra-qty]');
 if(qty){qty.disabled=!target.checked;qty.required=target.checked;if(!qty.value)qty.value='1'}
}
export function readSelections(box,choices){
 const result=new Map();
 for(const el of box.querySelectorAll('[data-extra-key]:checked')){
  const choice=choices.find(x=>x.key===el.dataset.extraKey);
  if(!choice)continue;
  const qty=el.closest('.extra-choice').querySelector('[data-extra-qty]');
  try{result.set(choice.key,quantityFor(choice.service,qty?qty.value:1))}catch{return null}
 }
 return result;
}

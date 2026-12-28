const norm=v=>String(v??'').normalize('NFKC').toLowerCase().trim();
export function compactCustomerId(label){
 const full=String(label?.displayId||'');
 return /^MHS-C\d{4,8}$/.test(full)?full.slice(4):'';
}
export function customerEntries(customers, labels=[]){
 const registered=new Map(labels.filter(l=>l.kind==='customer'&&compactCustomerId(l)).map(l=>[l.id,l]));
 const active=customers.filter(c=>c.id&&(c.accountStatus||'active')==='active');
 return active.map(c=>{
  const label=registered.get(c.id),code=compactCustomerId(label);
  let n=6;
  while(n<c.id.length&&active.some(other=>other.id!==c.id&&other.id.slice(0,n)===c.id.slice(0,n)))n++;
  const display=code||'#'+c.id.slice(0,n);
  const name=String(c.name||'ग्राहक'),mobile=String(c.mobile||c.phone||'');
  const area=String(c.deliveryAddress?.area||c.area||'');
  return {id:c.id,name,mobile,area,display,official:!!code,search:norm([name,mobile,mobile.replace(/\D/g,''),area,c.id,display,label?.displayId,label?.code].filter(Boolean).join(' '))};
 }).sort((a,b)=>a.name.localeCompare(b.name,'hi')||a.display.localeCompare(b.display));
}
export function matchingCustomers(entries,query){
 const terms=norm(query).split(/\s+/).filter(Boolean);
 return entries.filter(e=>terms.every(t=>e.search.includes(t)));
}
export const customerPickerMarkup=()=>'<section class="customer-picker" aria-label="ग्राहक चुनें"><input type="hidden" id="customer"><div class="customer-pick-selected" data-picked hidden></div><div data-choose><label class="em-field customer-search"><span>ग्राहक चुनें</span><input id="findCustomer" type="search" placeholder="नाम, मोबाइल या ग्राहक ID" autocomplete="off" enterkeyhint="search"></label><div class="customer-pick-results" data-results aria-label="ग्राहक सूची"></div><p class="customer-count" data-count aria-live="polite"></p><button type="button" class="em-btn light wide em-compact" data-more hidden>और ग्राहक देखें</button></div></section>';
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const person=e=>'<div class="customer-person"><strong>'+escape(e.name)+'</strong><span>'+escape(e.mobile||'मोबाइल दर्ज नहीं')+(e.area?' · '+escape(e.area):'')+'</span></div><span class="customer-id" title="'+(e.official?'ग्राहक ID':'रिकॉर्ड संदर्भ')+'">'+escape(e.display)+'</span>';
export function mountCustomerPicker(root, entries, {initial='',locked=false,onChange=()=>{}}={}){
 const input=root.querySelector('#findCustomer'),hidden=root.querySelector('#customer'),choose=root.querySelector('[data-choose]'),picked=root.querySelector('[data-picked]'),results=root.querySelector('[data-results]'),count=root.querySelector('[data-count]'),more=root.querySelector('[data-more]');
 const dialog=root.closest('dialog'),rest=dialog.querySelector('[data-after-customer]'),footer=dialog.querySelector('.em-modal-footer'),body=dialog.querySelector('.em-modal-body');
 let selected=entries.find(e=>e.id===initial)||null,limit=6;
 const error=()=>{input.focus();throw Error('पहले सही ग्राहक चुनें।');};
 function draw(){
  const found=matchingCustomers(entries,input.value);
  results.innerHTML=found.slice(0,limit).map((e,i)=>'<button type="button" class="customer-option" data-customer-index="'+i+'">'+person(e)+'</button>').join('')||'<p class="customer-empty">कोई ग्राहक नहीं मिला।</p>';
  count.textContent=found.length?Math.min(found.length,limit)+' / '+found.length+' ग्राहक':'';
  more.hidden=found.length<=limit;
  results.querySelectorAll('[data-customer-index]').forEach(b=>b.onclick=()=>{
   const next=found[Number(b.dataset.customerIndex)];
   if(!next)return;
   selected=next;input.blur();render(true);if(body)body.scrollTop=0;
  });
 }
 function render(notify=false){
  hidden.value=selected?.id||'';
  choose.hidden=!!selected||locked;
  picked.hidden=!selected;
  if(selected){
   picked.innerHTML=person(selected)+(locked?'<small class="customer-picked-caption">रिक्वेस्ट का ग्राहक</small>':'<button type="button" class="customer-change">बदलें</button>');
   const change=picked.querySelector('.customer-change');
   if(change)change.onclick=()=>{selected=null;render(true);input.focus();};
  }else if(!locked){draw();}
  if(rest)rest.hidden=!selected;
  if(footer)footer.hidden=!selected;
  if(notify)onChange(selected);
 }
 input.oninput=()=>{limit=6;draw()};
 input.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
 more.onclick=()=>{limit+=12;draw()};
 render();
 return {requireId:()=>selected&&entries.some(e=>e.id===selected.id)?selected.id:error()};
}

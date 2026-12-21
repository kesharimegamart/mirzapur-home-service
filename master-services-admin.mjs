import {GENERATOR_NOTICE,isGeneratorService} from './generator-policy.mjs?v=1';
import {MASTER_UNITS,adminMasterServices,validateMasterServices,saveMasterServices} from './master-services.mjs?v=1';
import {escape as E} from './events-model.mjs?v=13-offsite';

export function mountMasterServices(root,{fs,db,onSaved,authorized=()=>true}){
 let rows=[],revision=null,dirty=false,busy=false,loaded=false,opened=new Set(),session=0;
 root.innerHTML='<div class="panel ms-editor"><div class="section-head"><h2>Master Service Rates</h2><span class="sub" id="msCount"></span></div><p class="sub">Enter selling rates in ₹. Blank, zero or disabled items stay hidden. Existing venue-specific rates take priority.</p><p class="sub">'+E(GENERATOR_NOTICE)+' · billed separately, not an automatic add-on.</p><div class="ms-tools"><input type="search" id="msSearch" placeholder="Search items" aria-label="Search service rates"><select id="msFilter" aria-label="Rate status"><option value="">All Items</option><option value="priced">Priced</option><option value="unpriced">Not Priced</option></select><button class="secondary" type="button" id="msAdd" disabled>+ Add Item</button></div><div id="msRows"></div><p id="msStatus" class="status" role="status">Loading service rates…</p><div class="ms-save"><button type="button" id="msSave" disabled>Save Rates</button><button type="button" class="secondary" id="msReload">Reload</button></div></div>';
 const $=id=>root.querySelector('#'+id);
 const isLive=x=>!isGeneratorService(x.name)&&x.active!==false&&Number.isSafeInteger(Number(x.price))&&Number(x.price)>0;
 const options=(unit)=>Object.entries(MASTER_UNITS).map(([k,v])=>'<option value="'+k+'" '+(unit===k?'selected':'')+'>'+E(v)+'</option>').join('');
 function message(s,err=false){$('msStatus').textContent=s;$('msStatus').classList.toggle('error',err)}
 function state(){const n=rows.filter(isLive).length;$('msCount').textContent=n+' priced';$('msSave').disabled=!loaded||busy||!dirty;$('msAdd').disabled=!loaded||busy;$('msReload').disabled=busy}
 function render(){
  const term=$('msSearch').value.trim().toLowerCase(),filter=$('msFilter').value;
  for(const d of $('msRows').querySelectorAll('details')){if(d.open)opened.add(d.dataset.group);else opened.delete(d.dataset.group)}
  const groups=new Map();
  rows.forEach((r,i)=>{
   if(isGeneratorService(r.name))return;
   if(term&&!(r.name+' '+r.category).toLowerCase().includes(term)||filter==='priced'&&!isLive(r)||filter==='unpriced'&&isLive(r))return;
   const group=r.category||'Other Services';if(!groups.has(group))groups.set(group,[]);
   groups.get(group).push({r,i});
  });
  $('msRows').innerHTML=[...groups].map(([cat,items],idx)=>'<details class="ms-group" data-group="'+E(cat)+'" '+(term||filter||opened.has(cat)||!opened.size&&idx===0?'open':'')+'><summary>'+E(cat)+' <span>'+items.filter(({r})=>isLive(r)).length+' priced</span></summary>'+items.map(({r,i})=>'<div class="ms-row" data-index="'+i+'"><label class="ms-name"><span>Item</span><input aria-label="Item name" data-ms="name" maxlength="100" value="'+E(r.name)+'"></label><label><span>Rate ₹</span><input data-ms="price" aria-label="'+E(r.name||'New item')+' rate" type="number" inputmode="numeric" min="0" max="10000000" step="1" placeholder="Not set" value="'+E(r.price??'')+'"></label><label><span>Charge Unit</span><select data-ms="unit">'+options(r.unit)+'</select></label><label class="ms-active"><input type="checkbox" data-ms="active" '+(r.active!==false?'checked':'')+'> Available <small data-ms-badge>'+ (isLive(r)?'Visible':'Hidden')+'</small></label>'+ (r.id.startsWith('custom-')?'<button type="button" class="secondary ms-remove" data-ms-remove="'+i+'">Remove custom item</button>':'')+'</div>').join('')+'</details>').join('')||'<p class="sub">'+(loaded?'No matching items.':'Loading…')+'</p>';
  state();
 }
 async function load(){
  if(!authorized())return;const token=++session;busy=true;loaded=false;state();message('Loading service rates…');
  try{
   const [pub,priv]=await Promise.all(['public','private'].map(id=>fs.getDocFromServer(fs.doc(db,'cateringConfig',id))));
   if(token!==session||!authorized())return;
   if(!pub.exists()||!priv.exists())throw Error('Live catering menu must be set up first.');
   revision=pub.data().updatedAt?.toMillis();if(revision==null||priv.data().updatedAt?.toMillis()!==revision)throw Error('Catering configuration is out of sync. Reload before changing rates.');
   rows=adminMasterServices(JSON.parse(priv.data().config.json).masterServices);
   loaded=true;dirty=false;render();message('Only priced items will appear in quotes.');
  }catch(err){if(token===session&&authorized())message(err.message||'Unable to load service rates.',true)}
  finally{if(token===session){busy=false;state()}}
 }
 $('msSearch').oninput=render;$('msFilter').onchange=render;
 $('msRows').oninput=e=>{
  const t=e.target,key=t.dataset.ms,row=t.closest('[data-index]');if(!key||!row||busy)return;
  const r=rows[Number(row.dataset.index)];r[key]=key==='active'?t.checked:key==='price'?t.value:t.value;dirty=true;
  row.querySelector('[data-ms-badge]').textContent=isLive(r)?'Visible':'Hidden';state();message('Unsaved changes');
 };
 $('msRows').onclick=e=>{const b=e.target.closest('[data-ms-remove]');if(!b||busy)return;rows.splice(Number(b.dataset.msRemove),1);dirty=true;render();message('Unsaved changes')};
 $('msAdd').onclick=()=>{
  if(rows.length>=150)return message('Maximum 150 items.',true);
  rows.unshift({id:'custom-'+crypto.randomUUID().replaceAll('-','').slice(0,20),name:'',unit:'set',category:'Other Services',price:null,active:true});dirty=true;
  $('msSearch').value='';$('msFilter').value='';opened.add('Other Services');render();
  $('msRows').querySelector('[data-index="0"] [data-ms="name"]')?.focus();message('Enter a name and rate.');
 };
 $('msReload').onclick=()=>{if(!dirty||confirm('Discard unsaved rate changes?'))load()};
 $('msSave').onclick=async()=>{
  if(!loaded||busy||!authorized())return;
  try{
   const validated=validateMasterServices(rows);busy=true;state();$('msRows').inert=true;message('Saving rates…');
   await saveMasterServices(fs,db,validated,revision);if(!authorized())return;
   dirty=false;await load();message('Rates saved. New quotes use these rates.');onSaved?.();
  }catch(err){if(authorized())message(err.message||'Unable to save rates.',true)}
  finally{busy=false;$('msRows').inert=false;state()}
 };
 load();return {dispose(){session++},get dirty(){return dirty}};
}

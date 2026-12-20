import {defaults,labels,quote} from './catering-model.mjs?v=5'
const $=id=>document.getElementById(id),val=id=>$(id).value
const money=n=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2})
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const names=['Standard','Premium','Royal']
const upgrades=['मौजूदा व्यवस्था','सभी वेटर लेडीज • बेहतर क्रॉकरी, बुफे और टेबल कवर • चुने हुए पेय की वेलकम सर्विंग','Premium के साथ फूलों की सजावट और इवेंट सुपरवाइजर']
const state={ids:[],team:'normal',plates:'china',buffet:true,level:0}
let c=defaults,groups=c.groups,step=0,q,phone='',online=false,db,fs,auth,submitted=''
const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
$('date').min=today()
const row=(title,value)=>'<div class="row"><span>'+esc(title)+'</span><b>'+esc(value)+'</b></div>'
const button=(label,action,active=false)=>'<button data-do="'+action+'" class="'+(active?'active':'')+'">'+label+'</button>'
const toggle=(arr,x)=>arr.includes(x)?arr.filter(v=>v!==x):[...arr,x]
function menu(){
 $('menu').hidden=state.mode==='staff'
 $('range').textContent=c.items.filter(x=>x.enabled).length+' विकल्प • कोई भी श्रेणी खोलें और पसंद के आइटम चुनें।'
 $('picked').textContent='चुने हुए ('+state.ids.length+')'
 if($('items').childElementCount){if(onlyPicked)filterItems();return}
 $('items').innerHTML=groups.map((name,g)=>{
 const rows=c.items.map((x,i)=>x.enabled&&x.group===g?'<label><input type="checkbox" value="'+i+'" '+(state.ids.includes(i)?'checked':'')+'>'+esc(x.name)+'</label>':'').join('')
 return rows?'<details class="category" '+(g===0?'open':'')+'><summary><small>'+String(g+1).padStart(2,'0')+'</small>'+esc(name)+'<span id="count'+g+'"></span></summary>'+rows+'</details>':''
 }).join('')
 if(onlyPicked||val('find'))filterItems()
}
let onlyPicked=false
const simple=t=>t.normalize('NFD').toLowerCase().replace(/[़\s]/g,'')
function filterItems(){
 const term=simple(val('find'))
 let count=0
 for(const section of $('items').children){
  let visible=0
  for(const label of section.querySelectorAll('label')){
   const input=label.firstElementChild
   label.hidden=(onlyPicked&&!input.checked)||!simple(label.textContent).includes(term)
   if(!label.hidden)visible++
  }
  count+=visible
  section.hidden=!visible
  if(onlyPicked||term){
   section.dataset.before??=String(section.open)
   section.open=!!visible
  }else if(section.dataset.before!==undefined){
   section.open=section.dataset.before==='true'
   delete section.dataset.before
  }
 }
 $('empty').hidden=count>0
 $('empty').textContent=onlyPicked?'कोई चयन नहीं मिला। सभी विकल्प देखने के लिए चुने हुए बटन को फिर दबाएँ।':'यह आइटम नहीं मिला। दूसरा नाम खोजें।'
}
$('find').oninput=filterItems
$('picked').onclick=()=>{
 onlyPicked=!onlyPicked
 $('find').value=''
 $('picked').setAttribute('aria-pressed',String(onlyPicked))
 filterItems()
}
$('items').onchange=e=>{
 state.ids=toggle(state.ids,Number(e.target.value))
 $('notice').textContent=''
 render()
}
function chosen(){
 return groups.flatMap((name,g)=>{
 const items=q.food.filter(x=>x.group===g).map(x=>x.name)
 return items.length?[name+' — '+items.join(', ')]:[]
 })
}
function arrangements(){
 const services=[]
 if(q.wait>q.women)services.push('नॉर्मल वेटर × '+(q.wait-q.women))
 if(q.women)services.push('लेडीज वेटर × '+q.women)
 if(q.cleaning)services.push('बर्तन सफाई × '+q.cleaning)
 for(const [key,count] of Object.entries(q.units)){
 if(['waiter','lady','cleaner','gas'].includes(key))continue
 services.push(labels[key].split(' /')[0]+' × '+count)
 }
 if(state.plates==='own')services.push('अपने बर्तन')
 if(state.team==='own'&&['full','staff'].includes(state.mode))services.push('अपने वेटर')
 return services
}
function services(){
 const serve=['full','staff'].includes(state.mode)
 const select=(id,label,opts)=>'<label>'+label+'<select data-field="'+id+'">'+Object.entries(opts).map(([v,t])=>'<option value="'+v+'" '+(state[id]===v?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
 const box=(k,txt,on)=>'<label class="choice"><input type="checkbox" data-box="'+k+'" '+(on?'checked':'')+'>'+txt+'</label>'
 $('services').innerHTML=select('plates','प्लेट और बर्तन',{own:'अपने बर्तन',paper:'डिस्पोजेबल',...(serve?{china:'क्रॉकरी'}:{})})+
 (serve?select('team','वेटर',{normal:'नॉर्मल',lady:'लेडीज',mix:'दोनों मिक्स',own:'अपने वेटर'})+box('buffet','बुफे काउंटर',state.buffet):'')
 $('crew').innerHTML=arrangements().map(t=>'<span>'+esc(t)+'</span>').join('')
}
function summary(){
 return ['MHS • अनुमानित कोटेशन',val('event')+' • '+val('date')+' '+val('time')+' • '+val('meal'),val('place'),state.n+' मेहमान • '+$('mode').selectedOptions[0].text,
 ...chosen(),...arrangements(),names[q.level]+' • '+upgrades[q.level],
 'कुल '+money(q.total)+' • प्रति व्यक्ति '+money(q.total/state.n),'उपलब्धता और रेट की पुष्टि बाकी है।'].join('\n')
}
function review(){
 const budget=+val('budget'),over=budget?q.total-budget:0
 const list=values=>values.map(t=>'<div class="line">'+esc(t)+'</div>').join('')
 $('bill').innerHTML='<h2>आपका मेन्यू और बिल</h2><p>'+esc([val('event'),val('date'),val('time'),val('meal'),val('place'),$('mode').selectedOptions[0].text].join(' • '))+'</p>'+
 row('मेहमान',state.n)+row('चुने हुए आइटम',q.food.length)+list(chosen())+
 '<h3>शामिल व्यवस्था</h3>'+list(arrangements())+'<p>'+names[q.level]+' • '+upgrades[q.level]+'</p>'+
 row('प्रति व्यक्ति',money(q.total/state.n))+row('कुल अनुमानित बिल',money(q.total))+
 (over>0?'<p class="warn">बजट से '+money(over)+' अधिक। मेन्यू या सर्विस बदल सकते हैं।</p>':'')+button('मेन्यू बदलें','step 1')
 $('upgrade').innerHTML=!q.eligible||!(c.premium||c.royal)?(state.mode==='full'?'<p>अपग्रेड के लिए हमारी क्रॉकरी, वेटर व बुफे चुनें।</p>':''):
 '<section class="panel"><h2>सर्विस अपग्रेड</h2><p>खाने का मेन्यू वही रहेगा। पहले से चुने लेडीज वेटर का अंतर घटाया गया है।</p>'+names.map((name,i)=>i===1&&!c.premium||i===2&&!c.royal?'':button((q.level===i?'✓ ':'')+name+' • +'+money(q.options[i])+'<span>'+upgrades[i]+'</span><span>'+money(q.options[i]/state.n)+' अतिरिक्त प्रति व्यक्ति</span>','level '+i,i===q.level)).join('')+'</section>'
}
function render(){
 state.n=Number(val('guests'))||c.minimum;state.mode=val('mode')
 q=quote(c,state);state.level=q.level
 $('min').textContent='कम से कम '+c.minimum+' मेहमान • संख्या के साथ रेट बदलेंगे।'
 $('guests').min=c.minimum
 $('steps').innerHTML=['1 पार्टी','2 मेन्यू','3 बिल'].map((t,i)=>button(t,'step '+i,step===i)).join('')
 ;['details','builder','review'].forEach((id,i)=>$(id).hidden=i!==step)
 if(step===1){
 menu();services()
 groups.forEach((_,g)=>{
 const el=$('count'+g),n=q.food.filter(x=>x.group===g).length
 if(el)el.textContent=n?'✓ '+n+' चुने':c.items.filter(x=>x.enabled&&x.group===g).length+' विकल्प'
 })
 }else {
 $('items').replaceChildren();onlyPicked=false;$('find').value='';$('empty').hidden=true
 $('picked').setAttribute('aria-pressed','false')
 }
 if(step!==2){$('bill').replaceChildren();$('upgrade').replaceChildren();$('feedback').textContent=''}
 if(step===2)review()
 $('amount').innerHTML=step===2?'<b>'+money(q.total)+'</b>'+state.n+' लोग • '+money(q.total/state.n)+'/प्लेट':step===1?'<b>'+state.n+' मेहमान</b>'+(state.mode==='staff'?'सर्विस चुनें':q.food.length+' आइटम चुने'):'<b>अपनी पसंद से चुनें</b>कोई फिक्स पैकेज नहीं'
 $('next').textContent=['आगे बढ़ें →','बिल देखें →',online&&auth?.currentUser?'रिक्वेस्ट भेजें':phone?'WhatsApp →':'कोटेशन कॉपी'][step]
 $('notice').textContent=!c.open?'अभी बुकिंग बंद है।':step===2?'मेन्यू, मेहमानों की संख्या और कारीगरों की जरूरत के अनुसार टीम अंतिम रकम की पुष्टि करेगी।':''
}
function go(i){
 if(i>0){
 $('date').min=today()
 $('date').setCustomValidity(c.closedDates.split(',').map(x=>x.trim()).includes(val('date'))&&val('date')?'यह तारीख उपलब्ध नहीं है।':'')
 if(!$('details').checkValidity()||!Number.isSafeInteger(+val('guests'))){step=0;render();$('details').reportValidity();return}
 }
 if(i===2&&(!q.food.length&&state.mode!=='staff'||state.mode==='staff'&&q.lines.length<2)){
 step=1;render();$('notice').textContent='कम से कम एक आइटम या सर्विस चुनें।';$('notice').scrollIntoView();return}
 step=i;render();if(i===0)scrollTo(0,0);else $('steps').scrollIntoView()
}
$('details').oninput=()=>{$('date').setCustomValidity('');render()}
$('details').onsubmit=e=>{e.preventDefault();go(1)}
$('mode').onchange=()=>{
 state.plates=['full','staff'].includes(val('mode'))?'china':'own'
 if(val('mode')==='staff')state.ids=[]
 state.level=0;render()
}
$('services').onchange=({target:t})=>{
 if(t.dataset.field)state[t.dataset.field]=t.value
 else if(t.dataset.box==='buffet')state.buffet=t.checked

 state.level=0;render()
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-do]')?.dataset.do
 if(!action)return
 const [key,v]=action.split(' '),i=+v
 if(key==='step')return go(i)
 if(key==='level')state.level=i
 render()
})
$('print').onclick=()=>window.print()
async function copy(text){
 try{await navigator.clipboard.writeText(text);$('feedback').textContent='कॉपी हो गया।'}
 catch{$('feedback').textContent=text}
}
$('copy').onclick=()=>copy(summary())
$('contact').onsubmit=e=>e.preventDefault()
$('next').onclick=async()=>{
 if(step<2)return go(step+1)
 if(!c.open||!$('contact').reportValidity())return
 const message=summary()+'\n'+val('customer')+' • '+val('phone')
 if(message===submitted){$('feedback').textContent='यह रिक्वेस्ट मिल चुकी है।';return}
 if(online&&auth.currentUser){
 $('next').disabled=true
 try{
 const ref=await fs.addDoc(fs.collection(db,'cateringRequests'),{uid:auth.currentUser.uid,summary:message,status:'pending',createdAt:fs.serverTimestamp()})
 submitted=message;$('feedback').textContent='रिक्वेस्ट मिली • ID '+ref.id+' • टीम की पुष्टि बाकी है।';return
 }catch{$('feedback').textContent='ऑनलाइन सेव नहीं हुआ। WhatsApp पर भेजें।';online=false;render();return}
 finally{$('next').disabled=false}
 }
 if(phone)location.href='https://wa.me/'+phone+'?text='+encodeURIComponent(message)
 else await copy(message)
}
render()
async function connect(){
 try{
 ;({auth,db}=await import('./firebase-config.js'))
 fs=await import('https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js')
 const get=(col,id)=>fs.getDocFromServer(fs.doc(db,col,id))
 get('businessSettings','public').then(s=>{
 const d=s.data()
 if(d?.whatsappEnabled===true)phone=/^[1-9]\d{7,14}$/.test(d.serviceWhatsApp)?d.serviceWhatsApp:'918810916070'
 render()
 }).catch(()=>{})
 const snap=await get('cateringConfig','public')
 if(snap.exists()){
 if(!snap.data().config.json)return
 const fresh=JSON.parse(snap.data().config.json);groups=fresh.groups
 const picked=state.ids.map(i=>c.items[i].name)
 c=fresh;online=true;$('items').replaceChildren()
 state.ids=c.items.flatMap((x,i)=>x.enabled&&picked.includes(x.name)?[i]:[])
 if(step)go(1);else render()
 }
 }catch{render()}
}
connect()

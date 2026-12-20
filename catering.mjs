import {defaults,groups,labels,quote,dish} from './catering-model.mjs'
const $=id=>document.getElementById(id),val=id=>$(id).value
const money=n=>'₹'+n.toLocaleString('en-IN',{maximumFractionDigits:2})
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const names=['Standard','Premium','Royal']
const upgrades=['मौजूदा व्यवस्था','सभी वेटर लेडीज • बेहतर क्रॉकरी, बुफे और टेबल कवर • चुने हुए पेय की वेलकम सर्विंग','Premium के साथ फूलों की सजावट और इवेंट सुपरवाइजर']
const state={ids:[],team:'normal',plates:'china',buffet:true,extras:[],level:0}
let c=defaults,step=0,filter=-1,q,phone='',online=false,db,fs,auth,submitted=''
const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
$('date').min=today()
const row=(title,value)=>'<div class="row"><span>'+esc(title)+'</span><b>'+esc(value)+'</b></div>'
const button=(label,action,active=false)=>'<button data-do="'+action+'" class="'+(active?'active':'')+'">'+label+'</button>'
const toggle=(arr,x)=>arr.includes(x)?arr.filter(v=>v!==x):[...arr,x]
function photo(el,x){
 if(/^https:\/\/[a-z0-9.\-_/:%?&=+~]+$/i.test(x.url)){
 el.style.backgroundImage='url("'+x.url+'")';el.style.backgroundSize='cover';el.style.backgroundPosition='center'
 }else el.style.backgroundPosition=(x.photo%6)*20+'% '+Math.floor(x.photo/6)*50+'%'
}
function menu(){
 $('menu').hidden=state.mode==='staff'
 $('filters').innerHTML=['सभी',...groups,'चुने हुए ('+state.ids.length+')'].map((g,i)=>button(g,'filter '+(i-1),filter===i-1)).join('')
 $('items').innerHTML=c.items.map((x,i)=>{
 const selected=state.ids.includes(i)
 if(!x.enabled||!(filter===-1||filter===x.group||filter===groups.length&&selected))return ''
 return '<article class="tile"><button class="photo" aria-label="'+esc(x.name)+' देखें" data-do="zoom '+i+'"></button><strong>'+esc(x.name)+'</strong><div>'+money(dish(x,state.n,c)/state.n)+button(selected?'✓ हटाएँ':'+ जोड़ें','item '+i,selected)+'</div></article>'
 }).join('')||'<p>इसमें अभी कोई आइटम नहीं है।</p>'
 document.querySelectorAll('.photo[data-do]').forEach(el=>photo(el,c.items[el.dataset.do.split(' ')[1]]))
}
function services(){
 const serve=['full','staff'].includes(state.mode)
 const select=(id,label,opts)=>'<label>'+label+'<select data-field="'+id+'">'+Object.entries(opts).map(([v,t])=>'<option value="'+v+'" '+(state[id]===v?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
 const box=(k,txt,on)=>'<label class="choice"><input type="checkbox" data-box="'+k+'" '+(on?'checked':'')+'>'+txt+'</label>'
 $('services').innerHTML=select('plates','प्लेट और बर्तन',{own:'अपने बर्तन',paper:'डिस्पोजेबल • '+money(c.rates.paper),...(serve?{china:'क्रॉकरी • '+money(c.rates.china)}:{})})+
 (serve?select('team','वेटर',{normal:'नॉर्मल',lady:'लेडीज',mix:'दोनों मिक्स',own:'अपने वेटर'})+box('buffet','बुफे काउंटर',state.buffet):'')+
 ['extra','royalExtra'].map(k=>box(k,labels[k]+' • '+money(c.rates[k]),state.extras.includes(k))).join('')
 $('crew').innerHTML=q.lines.map(([a,b])=>row(a,money(b))).join('')
}
function summary(){
 const note=state.level?' • '+upgrades[q.level]:''
 return ['MHS • अनुमानित कोटेशन',val('event')+' • '+val('date')+' '+val('time')+' • '+val('meal'),val('place'),state.n+' मेहमान • '+$('mode').selectedOptions[0].text,
 ...q.food.map(x=>x.name+' '+money(dish(x,state.n,c))),...q.lines.map(([a,b])=>a+' '+money(b)),
 names[q.level]+' +'+money(q.options[q.level])+note,
 'अंतिम स्टाफ • नॉर्मल '+(q.wait-q.women)+', लेडीज '+q.women+', सफाई '+q.cleaning,
 'कुल '+money(q.total)+' • प्रति व्यक्ति '+money(q.total/state.n),'उपलब्धता और रेट की पुष्टि बाकी है।'].join('\n')
}
function review(){
 const budget=+val('budget'),over=budget?q.total-budget:0
 const staff='नॉर्मल '+(q.wait-q.women)+' • लेडीज '+q.women+' • सफाई '+q.cleaning
 $('bill').innerHTML='<h2>अनुमानित बिल</h2><p>'+esc([val('event'),val('date'),val('time'),val('meal'),val('place'),$('mode').selectedOptions[0].text].join(' • '))+'</p>'+
 q.food.map(x=>row(x.name,money(dish(x,state.n,c)))).join('')+row('खाना • '+state.n+' मेहमान',money(q.subtotal))+
 '<h3>बेस सर्विस</h3>'+q.lines.map(([a,b])=>row(a,money(b))).join('')+row('बेस बिल',money(q.base))+
 row(names[q.level],'+'+money(q.options[q.level]))+'<p>'+upgrades[q.level]+'</p><p>अंतिम स्टाफ • '+staff+'</p>'+row('कुल • '+money(q.total/state.n)+' प्रति व्यक्ति',money(q.total))+
 (over>0?'<p class="warn">बजट से '+money(over)+' अधिक</p>'+suggestions():'')+button('मेन्यू बदलें','step 1')
 $('upgrade').innerHTML=!q.eligible||!(c.premium||c.royal)?(state.mode==='full'?'<p>अपग्रेड के लिए हमारी क्रॉकरी, वेटर व बुफे चुनें।</p>':''):
 '<section class="panel"><h2>सर्विस अपग्रेड</h2><p>खाने का मेन्यू वही रहेगा। पहले से चुने लेडीज वेटर का अंतर घटाया गया है।</p>'+names.map((name,i)=>i===1&&!c.premium||i===2&&!c.royal?'':button((q.level===i?'✓ ':'')+name+' • +'+money(q.options[i])+'<span>'+upgrades[i]+'</span><span>'+money(q.options[i]/state.n)+' अतिरिक्त प्रति व्यक्ति</span>','level '+i,i===q.level)).join('')+'</section>'
}
function suggestions(){
 let opts=[]
 if(q.level)opts.push(['Standard रखें',q.options[q.level]])
 if(state.plates==='china'&&!q.level)opts.push(['डिस्पोजेबल चुनें',q.total-quote(c,{...state,plates:'paper'}).total])
 if(q.food.length>1)for(const id of state.ids)opts.push([c.items[id].name+' हटाएँ',q.total-quote(c,{...state,ids:toggle(state.ids,id)}).total])
 return opts.filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([a,b])=>row(a,money(b)+' बचत')).join('')
}
function render(){
 state.n=Number(val('guests'))||c.minimum;state.mode=val('mode')
 q=quote(c,state);state.level=q.level
 $('min').textContent='कम से कम '+c.minimum+' मेहमान • संख्या के साथ रेट बदलेंगे।'
 $('guests').min=c.minimum
 $('steps').innerHTML=['1 पार्टी','2 मेन्यू','3 बिल'].map((t,i)=>button(t,'step '+i,step===i)).join('')
 ;['details','builder','review'].forEach((id,i)=>$(id).hidden=i!==step)
 if(step===1){menu();services()}
 if(step===2)review()
 $('amount').innerHTML=step?'<b>'+money(q.total)+'</b>'+state.n+' लोग • '+money(q.total/state.n)+'/प्लेट':'<b>अपनी पसंद से चुनें</b>कोई फिक्स पैकेज नहीं'
 $('next').textContent=['आगे बढ़ें →','बिल देखें →',online&&auth?.currentUser?'रिक्वेस्ट भेजें':phone?'WhatsApp →':'कोटेशन कॉपी'][step]
 $('notice').textContent=!c.open?'अभी बुकिंग बंद है।':!online?'यह शुरुआती अनुमान है। अंतिम रेट टीम से जाँचें।':''
}
function go(i){
 if(i>0){
 $('date').min=today()
 $('date').setCustomValidity(c.closedDates.split(',').map(x=>x.trim()).includes(val('date'))&&val('date')?'यह तारीख उपलब्ध नहीं है।':'')
 if(!$('details').checkValidity()||!Number.isSafeInteger(+val('guests'))){step=0;render();$('details').reportValidity();return}
 }
 if(i===2&&(!q.food.length&&state.mode!=='staff'||state.mode==='staff'&&q.lines.length<2)){
 step=1;render();$('notice').textContent='कम से कम एक आइटम या सर्विस चुनें।';$('notice').scrollIntoView();return}
 step=i;render();scrollTo(0,0)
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
 else state.extras=toggle(state.extras,t.dataset.box)
 state.level=0;render()
}
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-do]')?.dataset.do
 if(!action)return
 const [key,v]=action.split(' '),i=+v
 if(key==='step')return go(i)
 if(key==='zoom'){
 $('zoom').innerHTML='<div class="photo"></div><h3>'+esc(c.items[i].name)+'</h3>'
 photo($('zoom').firstChild,c.items[i]);document.querySelector('dialog').showModal();return}
 if(key==='item')state.ids=toggle(state.ids,i)
 if(key==='filter')filter=i
 if(key==='level')state.level=i
 render()
})
$('close').onclick=()=>document.querySelector('dialog').close()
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
 c=snap.data().config;online=true;state.ids=[];state.level=0;go(0)
 }
 }catch{render()}
}
connect()

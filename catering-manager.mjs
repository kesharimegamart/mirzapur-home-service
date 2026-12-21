import {mountEventNavigation} from './event-navigation.mjs?v=1'
import {publishConfig,initialDraft} from './catering-sync.mjs?v=2-master'
import {defaults,labels} from './catering-model.mjs?v=5'
const $=id=>document.getElementById(id),esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const rupee=x=>'₹'+Number(x).toLocaleString('en-IN',{maximumFractionDigits:2})
const paths={home:'M3 10 12 3l9 7v11h-6v-7H9v7H3Z',menu:'M4 3v7q3 4 6 0V3M7 3v18M19 3q-6 4-5 11h5M19 3v18',book:'M3 5h18v16H3ZM7 3v4m10-4v4M3 10h18M8 15l3 3 5-5',cost:'M4 20h16M6 16v-4m6 4V4m6 12V8',more:'M4 6h16M4 12h16M4 18h16M9 4v4m7 2v4m-9 2v4',category:'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',upgrade:'M2 6l5 4 5-7 5 7 5-4-3 13H5ZM5 16h14',staff:'M7 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM2 21q0-7 6-7t6 7m1-17q7 4 0 8m1 2q6 1 6 7'}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const links={home:'Dashboard',menu:'Menu',book:'Catering Bookings',cost:'Profit',more:'Settings',category:'Categories',staff:'Staff Costs',upgrade:'Upgrades'}
const action=(cmd,txt,cls='')=>'<button type="button" data-cmd="'+cmd+'" class="'+cls+'">'+txt+'</button>'
const field=(name,id,v,type='number',extra='min="0" step="0.01" required')=>'<label>'+name+'<input type="'+type+'" id="'+id+'" value="'+esc(v)+'" '+extra+'></label>'
const tick=(text,id,on)=>'<label><input id="'+id+'" type="checkbox" '+(on?'checked':'')+'>'+text+'</label>'
const opts=(list,id)=>list.map((t,i)=>'<option value="'+i+'" '+(i===id?'selected':'')+'>'+esc(t)+'</option>').join('')
const n=id=>Number($(id).value),val=id=>$(id).value.trim()
const card=(name,body,control='')=>'<section class="card"><div class="bar"><h2>'+name+'</h2>'+control+'</div>'+body+'</section>'
const tiles=arr=>'<div class="metrics">'+arr.map(([a,b])=>'<div class="metric"><small>'+a+'</small><strong>'+b+'</strong></div>').join('')+'</div>'
const shortcuts=keys=>'<div class="shortcuts">'+keys.map(([k,t])=>action('go:'+k,'<i>'+icon(k)+'</i>'+links[k]+'<small>'+t+'</small>','shortcut')).join('')+'</div>'
let c,base,db,fs,auth,publish,bridge,version=0,rows=[],demo=false,dirty=false,page='home',timer,submit,offline=false
const tell=t=>{clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=t;timer=setTimeout(()=>$('toast').hidden=true,4000)}
function change(){
 dirty=true;$('savebar').hidden=false;$('dirty').textContent=demo?'डेमो बदलाव':offline?'केवल ड्राफ्ट':'बदलाव बाकी हैं'
}
const dt=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
const confirmed=r=>['confirmed','completed'].includes(r.status)
const date=r=>r.summary.match(/\d{4}-\d{2}-\d{2}/)?.[0]||''
function dashboard(){
 const active=rows.filter(confirmed),total=active.reduce((s,x)=>s+x.amount,0)
 const metrics=tiles([['Today',active.filter(x=>date(x)===dt()).length],['Upcoming',active.filter(x=>date(x)>dt()&&x.status==='confirmed').length],['Confirmed Billing',rupee(total)],['Target Margin',c.margin+'%']])
 return metrics+'<div class="bar"><h2>Manage Catering</h2><small>'+c.items.filter(x=>x.enabled).length+' उपलब्ध आइटम</small></div>'+
 shortcuts([['menu','आइटम जोड़ें और बदलें'],['category','क्रम और नाम बदलें'],['staff','हलवाई, वेटर और सामान'],['upgrade','Premium और Royal'],['book',rows.filter(r=>r.status==='pending').length+' new requests'],['cost','खर्च और रिपोर्ट'],['more','तारीख और सर्विस']])+
 card('New Enquiries',bookings(rows.filter(x=>x.status==='pending').slice(0,3)),action('new','+ पूछताछ','primary'))
}
function render(next=page){
 page=next
 $('nav').innerHTML=Object.keys(links).slice(0,5).map(k=>action('go:'+k,icon(k)+(k==='book'?'Bookings':links[k]),k===page?'on':'')).join('')
 const view={
 home:dashboard,menu:()=>card('Catering Menu','<div class="filters"><input id="search" type="search" placeholder="Search items" aria-label="आइटम खोजें"><select id="filter" aria-label="श्रेणी"><option value="-1">All Categories</option>'+opts(c.groups,-2)+'</select></div><div id="list"></div>',action('edit:-1','+ Add Item','primary')),
 category:()=>card('Category',c.groups.map((g,i)=>'<div class="entry"><div>'+esc(g)+'<small>'+c.items.filter(x=>x.group===i).length+' आइटम</small></div>'+action('category:'+i,'बदलें')+'</div>').join(''),action('category:-1','+ जोड़ें','primary')),
 book:()=>card('सभी बुकिंग','<p>WhatsApp पर मिली पूछताछ यहाँ दर्ज करें। एडवांस मिलने पर स्थिति कन्फर्म करें।</p>'+bookings(rows),action('new','+ पूछताछ','primary')),
 cost:()=>card('बिक्री पर मुनाफा',field('Target Margin %','margin',c.margin,'number','min="0" max="99" step="0.01"')+field('कुल अनुमानित लागत ₹','estimate',60000)+'<div id="calc"></div>'+action('margin','मार्जिन रखें','primary'))+
 card('Booking Report',report()),
 staff:()=>card('Staff & Equipment',Object.entries(labels).filter(([k])=>k!=='kitchen').map(([k,t])=>'<div class="entry"><div>'+t+'<small>'+rupee(c.rates[k])+'</small></div>'+action('charge:'+k,'बदलें')+'</div>').join(''))+table('labour','हलवाई टीम',['मेहमान','कुल लागत ₹'])+table('staff','सर्विस टीम',['मेहमान','वेटर','क्लीनर']),
 upgrade:()=>card('Service Upgrades',tick('Premium','premium',c.premium)+tick('Royal','royal',c.royal))+table('upgrades','अतिरिक्त लागत',['मेहमान','Premium ₹','Royal ₹']),
 more:()=>card('Catering Settings',tick('कैटरिंग चालू','open',c.open)+field('न्यूनतम मेहमान','minimum',c.minimum,'number','min="1" required')+field('तैयारी का स्थिर हिस्सा %','share',c.share,'number','min="0" max="80" required')+field('बंद तारीखें • YYYY-MM-DD, YYYY-MM-DD','closedDates',c.closedDates,'text','')+action('settings','बदलाव रखें','primary'))+shortcuts([['category','नाम और क्रम'],['upgrade','सर्विस'],['staff','खर्च']])
 }
 $('page').innerHTML=view[page]()
 if(page==='menu')list()
 if(page==='cost'){$('margin').oninput=$('estimate').oninput=calc;calc()}
 if(page==='upgrade')for(const k of ['premium','royal'])$(k).onchange=()=>{c[k]=$(k).checked;change()}
}
function list(){
 const term=val('search').normalize().toLowerCase(),g=n('filter')
 $('list').innerHTML=c.items.map((x,i)=>g>=0&&x.group!==g||!x.name.normalize().toLowerCase().includes(term)?'':'<div class="entry"><div><b>'+esc(x.name)+'</b><small>'+esc(c.groups[x.group])+' · '+rupee(x.rate)+'</small></div>'+action('toggle:'+i,x.enabled?'चालू':'बंद','pill '+(x.enabled?'live':''))+action('edit:'+i,'बदलें')+'</div>').join('')||'<p>कोई आइटम नहीं मिला।</p>'
 $('search').oninput=$('filter').onchange=list
}
function calc(){
 const m=n('margin'),cost=n('estimate')
 if(!val('margin')||m<0||m>99||cost<0){$('calc').textContent='सही लागत और मार्जिन भरें।';return}
 const bill=Math.ceil(cost*100/(100-m)-1e-7)
 $('calc').innerHTML='<div class="line">बिल <b>'+rupee(bill)+'</b></div><div class="line">अनुमानित मुनाफा <b>'+rupee(bill-cost)+'</b></div><p>यह लक्ष्य है। वास्तविक मुनाफा दर्ज किए खर्च से निकलेगा।</p>'
}
function report(){
 const done=rows.filter(confirmed)
 const billed=done.reduce((s,r)=>s+r.amount,0),paid=done.reduce((s,r)=>s+r.advance,0)
 const tracked=done.filter(r=>Number.isFinite(r.cost))
 return tiles([['कुल रकम',rupee(billed)],['जमा',rupee(paid)],['बाकी',rupee(billed-paid)],['दर्ज मुनाफा',tracked.length?rupee(tracked.reduce((s,r)=>s+r.amount-r.cost,0)):'—']])+'<p>'+tracked.length+' / '+done.length+' बुकिंग का खर्च दर्ज है।</p>'
}
function table(key,title,heads){
 const cols='style="grid-template-columns:repeat('+heads.length+',1fr) 44px"'
 return card(title,'<div class="tableRow" '+cols+'>'+heads.map(t=>'<b>'+t+'</b>').join('')+'</div>'+c[key].map((row,i)=>'<div class="tableRow" '+cols+'>'+row.map((v,j)=>'<input aria-label="'+heads[j]+' '+(i+1)+'" type="number" min="0" value="'+v+'" data-cell="'+[key,i,j].join(':')+'">').join('')+action('remove:'+key+':'+i,'×')+'</div>').join('')+action('append:'+key,'+ नई पंक्ति','tint'))
}
function modal(title,html,save){
 $('title').textContent=title;$('fields').innerHTML=html;$('invalid').textContent='';submit=save;$('modal').showModal()
}
$('cancel').onclick=()=>$('modal').close()
$('edit').onsubmit=async e=>{
 e.preventDefault()
 const btn=$('edit').querySelector('.primary')
 if(btn.disabled)return
 btn.disabled=true;$('cancel').disabled=true
 try{
 const stored=await submit()
 $('modal').close()
 if(stored==='stored'){render('book');tell(demo?'डेमो में दर्ज हुआ':'पूछताछ सेव हुई');return}
 change();if(page==='menu')list();else render()
 }catch(err){$('invalid').textContent=err.message}
 finally{btn.disabled=false;$('cancel').disabled=false}
}
$('modal').oncancel=e=>{if($('cancel').disabled)e.preventDefault()}
function newBooking(){
 modal('New Enquiries',field('कार्यक्रम की तारीख','day',dt(),'date','required')+
 field('ग्राहक का नाम','partyName','','text','maxlength="80" required')+
 field('मोबाइल','mobile','','tel','inputmode="tel" maxlength="10" pattern="[6-9][0-9]{9}" required')+
 '<label>WhatsApp मैसेज या मेन्यू और पता<textarea rows="5" maxlength="8900" required id="notes"></textarea></label>'+
 '<div class="split">'+field('तय बिल ₹','total',0,'number','required min="0"')+field('एडवांस ₹','deposit',0,'number','required min="0"')+'</div>'+tick('एडवांस मिल गया • कन्फर्म करें','confirmParty',false),async()=>{
 const amount=n('total'),advance=n('deposit'),confirm=$('confirmParty').checked
 check(val('partyName')&&val('notes'),'नाम और विवरण भरें।')
 check(advance<=amount&&(!confirm||advance>0),'बिल और एडवांस जाँचें।')
 const summary=val('day')+' • '+val('partyName')+' • '+val('mobile')+'\n'+val('notes')
 const entry={summary,amount,advance,status:confirm?'confirmed':'pending'}
 let id='DEMO-'+(rows.length+1)
 if(!demo){
 check(!offline,'Firebase उपलब्ध नहीं है।')
 const saved=bridge?await bridge.create(entry):await fs.addDoc(fs.collection(db,'cateringRequests'),{...entry,uid:auth.currentUser.uid,createdAt:fs.serverTimestamp()})
 id=saved.id
 }
 rows.unshift({...entry,id})
 return 'stored'
 })
}
function check(ok,message){if(!ok)throw Error(message)}
function edit(i,isGroup){
 const a=isGroup?c.groups:c.items
 const x=i<0?{name:'',rate:0,group:isGroup?0:Math.max(0,n('filter')),station:'',enabled:true,kitchen:true}:isGroup?{name:a[i]}:a[i]
 const max=a.length+(i<0?1:0)
 const body=field('नाम','name',x.name,'text','required maxlength="60"')+(isGroup?'':'<label>Category<select id="group">'+opts(c.groups,x.group)+'</select></label>'+field('प्रति व्यक्ति लागत ₹ • 100 मेहमान','rate',x.rate)+'<label>अतिरिक्त कारीगर<select id="station">'+opts(['कोई नहीं','तंदूर','चाट'],['','tandoor','chaat'].indexOf(x.station))+'</select></label>'+tick('हलवाई चाहिए','kitchen',x.kitchen)+tick('उपलब्ध','enabled',x.enabled))+
 field(isGroup?'क्रम':'पूरे मेन्यू में क्रम','position',i<0?max:i+1,'number','required min="1" max="'+max+'"')+(i>=0?action('delete:'+i,'हटाएँ','danger'):'')
 modal(i<0?'नया जोड़ें':'विवरण बदलें',body,()=>{
 const name=val('name'),pos=n('position')-1
 check(name&&!a.some((v,j)=>i!==j&&(isGroup?v:v.name).trim().normalize()===name.normalize()),'अलग नाम डालें।')
 const old=[...c.groups]
 const value=isGroup?name:{name,rate:n('rate'),group:n('group'),station:['','tandoor','chaat'][n('station')],enabled:$('enabled').checked,kitchen:$('kitchen').checked}
 if(i>=0)a.splice(i,1)
 a.splice(pos,0,value)
 if(isGroup)c.items.forEach(v=>v.group=v.group===i?pos:a.indexOf(old[v.group]))
 else{$('filter').value='-1';$('search').value=''}
 })
}
const stages={pending:'नई',accepted:'स्वीकृत',confirmed:'कन्फर्म',completed:'पूरी हुई',rejected:'अस्वीकृत'}
function bookings(arr){
 if(!arr.length)return '<p>अभी कोई बुकिंग नहीं है।</p>'
 return arr.map(r=>'<details><summary>'+esc(date(r)||r.id)+' · '+esc(stages[r.status])+' · '+rupee(r.amount||0)+'</summary><small>'+esc(r.id)+'</small><pre>'+esc(r.summary)+'</pre><div class="split">'+field('तय बिल','bill'+r.id,r.amount||0)+field('जमा रकम','paid'+r.id,r.advance||0)+'</div>'+field('कुल खर्च • निजी','cost'+r.id,r.cost??'','number','min="0"')+'<div class="bar"><select aria-label="स्थिति" id="state'+r.id+'">'+Object.entries(stages).map(([k,t])=>'<option value="'+k+'" '+(r.status===k?'selected':'')+'>'+t+'</option>').join('')+'</select>'+action('booking:'+r.id,'अपडेट','primary')+'</div></details>').join('')
}
async function booking(id){
 const r=rows.find(x=>x.id===id)
 const data={status:val('state'+id),amount:n('bill'+id),advance:n('paid'+id)}
 const cost=val('cost'+id)===''?null:n('cost'+id)
 check([data.amount,data.advance,cost??0].every(x=>Number.isSafeInteger(x)&&x>=0)&&data.advance<=data.amount,'रकम जाँचें।')
 check(!confirmed(data)||data.amount>0&&data.advance>0,'कन्फर्म करने के लिए बिल और जमा रकम भरें।')
 if(!demo){
 check(!offline,'कनेक्शन जाँचें।')
 if(bridge)await bridge.update(id,data,cost)
 else{const batch=fs.writeBatch(db);batch.update(fs.doc(db,'cateringRequests',id),data);batch.set(fs.doc(db,'cateringCosts',id),{cost});await batch.commit()}
 }
 Object.assign(r,data,{cost});render();tell(demo?'डेमो अपडेट हुआ':'बुकिंग अपडेट हुई')
}
document.onchange=e=>{
 const cell=e.target.dataset.cell
 if(!cell)return
 const [key,i,j]=cell.split(':')
 c[key][i][j]=e.target.value===''?-1:Number(e.target.value);change()
}
document.onclick=async e=>{
 const cmd=e.target.closest('[data-cmd]')?.dataset.cmd
 if(!cmd)return
 const [op,arg,pos]=cmd.split(':'),i=Number(arg)
 try{
 if(op==='go'){render(arg);scrollTo(0,0)}
 if(op==='edit'||op==='category')edit(i,op==='category')
 if(op==='toggle'){c.items[i].enabled=!c.items[i].enabled;change();list()}
 if(op==='charge')modal(labels[arg],field('लागत ₹','value',c.rates[arg]),()=>c.rates[arg]=n('value'))
 if(op==='delete'){
 if(page==='category'&&(c.groups.length===1||c.items.some(x=>x.group===i))){$('invalid').textContent='पहले इसके आइटम दूसरी Category में भेजें।';return}
 if(!confirm('इसे मेन्यू से हटाएँ?'))return
 if(page==='category'){c.groups.splice(i,1);c.items.forEach(x=>{if(x.group>i)x.group--})}
 else c.items.splice(i,1)
 $('modal').close();change();render()
 }
 if(op==='margin'){check(val('margin')&&$('margin').checkValidity(),'0 से 99 तक मार्जिन भरें');c.margin=n('margin');change()}
 if(op==='settings'){
 check($('minimum').checkValidity()&&$('share').checkValidity(),'न्यूनतम मेहमान और प्रतिशत जाँचें')
 const dates=val('closedDates')
 check(!dates||dates.split(',').every(x=>/^\d{4}-\d\d-\d\d$/.test(x.trim())&&Number.isFinite(Date.parse(x.trim()))),'तारीख YYYY-MM-DD में भरें')
 Object.assign(c,{minimum:n('minimum'),share:n('share'),open:$('open').checked,closedDates:dates});change()
 }
 if(op==='append'){
 const last=c[arg].at(-1);c[arg].push([last[0]+100,...last.slice(1)]);change();render()
 }
 if(op==='remove'&&c[arg].length>2&&confirm('पंक्ति हटाएँ?')){c[arg].splice(+pos,1);change();render()}
 if(op==='new')newBooking()
 if(op==='booking')await booking(arg)
 }catch(err){tell(err.message)}
}
function reset(){dirty=false;$('savebar').hidden=true;base=structuredClone(c)}
$('undo').onclick=()=>{c=structuredClone(base);reset();render()}
$('save').onclick=async()=>{
 try{
 for(const k of ['labour','staff','upgrades'])check(c[k].every((r,i)=>r.every((v,j)=>Number.isSafeInteger(v)&&v>=0&&(!i|| (j===0?v>c[k][i-1][j]:v>=c[k][i-1][j])))&&r[0]>0&&(k!=='upgrades'||r[1]<=r[2])),'स्टाफ और अपग्रेड की पंक्तियाँ बढ़ते क्रम में जाँचें।')
 if(!demo){
 check(!offline,'सर्वर कनेक्शन के बिना बदलाव प्रकाशित नहीं होंगे।')
 $('save').disabled=true;$('workspace').inert=true;$('undo').disabled=true
 await publish({draft:c,revision:version})
 dirty=false;sessionStorage.setItem('cateringSaved','1');location.reload();return
 }
 reset();tell('डेमो में बदलाव रखे गए। लाइव साइट नहीं बदली।')
 }catch(err){tell(err.code==='aborted'?'दूसरे एडमिन ने बदलाव किए हैं। पेज दोबारा खोलें।':err.code?'सेव नहीं हुआ। Firebase कनेक्शन जाँचें।':err.message)}
 finally{$('save').disabled=false;$('workspace').inert=false;$('undo').disabled=false}
}
function show(){
 if(document.body.classList.contains('admin-panel')&&!demo){$('globalAdminLinks').hidden=false;mountEventNavigation($('mobileNavigation'),{owner:true,current:'catering',onNavigate:p=>{if(p!=='catering')location.assign('event-admin.html?tab='+encodeURIComponent(p))}})}reset();$('gate').hidden=true;$('workspace').hidden=false
 $('identity').textContent=demo?'डेमो • अभ्यास के लिए':auth.currentUser.email||'Admin'
 $('info').textContent=demo?'नमूना डेटा • यहाँ बदलाव सिर्फ इस पेज पर रहेंगे।':offline?'Firebase उपलब्ध नहीं है। अनुमानित रेट का ड्राफ्ट देख सकते हैं। लाइव सेव बंद है।':version?'लाइव • मेन्यू जुड़ा है':'लाइव कनेक्शन • पहली बार सेव करने से पहले अनुमानित लागत जाँचें।'
 render('home')
}
$('demo').onclick=()=>{
 demo=true
 c={...structuredClone(defaults),margin:25,groups:['पेय','मुख्य भोजन','मिठाई'],items:['नींबू पानी','मिक्स वेज','रसगुल्ला'].map((name,group)=>({name,group,station:'',enabled:true,kitchen:group===1,rate:10+group*5})),labour:[[50,3000],[100,5000]],upgrades:[[50,1000,2000],[100,1800,3500]]}
 rows=[{summary:dt()+' • उदाहरण • 50 मेहमान',id:'DEMO-01',status:'pending',amount:20000},{summary:dt()+' • उदाहरण • 100 मेहमान',id:'DEMO-02',status:'confirmed',amount:40000,advance:10000,cost:30000}]
 show()
}
function gateError(message){$('gateTitle').textContent='Catering Manager';$('status').textContent=message;$('gateActions').hidden=false}
async function start(){
 if(location.hash==='#demo'){$('demo').click();return}
 try{
 // Embedded pages must reuse the parent admin's authenticated app. No sign-in or persistence reset in the iframe.
 if(new URLSearchParams(location.search).get('embed')==='1'&&window.parent!==window){
  try{if(window.parent.location.origin===location.origin)bridge=window.parent.mhsCateringSession}catch{}
 }
 if(bridge){({auth,db,fs}=bridge)}
 else{const session=await import('./company-session.js');fs=await import('https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js');auth=session.auth;db=session.db;await auth.authStateReady()}
 const u=auth.currentUser
 if(!u||!(await fs.getDocFromServer(fs.doc(db,'admins',u.uid))).data()?.active){gateError('मुख्य Admin Dashboard में लॉगिन करें।');return}
 if(demo)return
 auth.onAuthStateChanged(v=>{if(v?.uid!==u.uid){$('workspace').hidden=true;$('gate').hidden=false;gateError('Login again in the main Admin Dashboard.')}})
 const draft=initialDraft(defaults)
 try{
 publish=bridge?values=>bridge.publish(values):values=>publishConfig(fs,db,values)
 const [pub,priv,book,cost]=await Promise.all(['public','private'].map(k=>fs.getDocFromServer(fs.doc(db,'cateringConfig',k))).concat(['cateringRequests','cateringCosts'].map(k=>fs.getDocsFromServer(fs.collection(db,k)))))
 if(demo)return
 version=pub.data()?.updatedAt?.toMillis()??0
 if(priv.exists()!==pub.exists()||priv.exists()&&(!priv.data().config.json||priv.data().updatedAt.toMillis()!==version))throw Error('Migration needed')
 c=priv.exists()?JSON.parse(priv.data().config.json):draft
 const map=new Map(cost.docs.map(d=>[d.id,d.data().cost]))
 rows=book.docs.map(d=>({...d.data(),id:d.id,cost:map.get(d.id)})).sort((a,b)=>b.createdAt.seconds-a.createdAt.seconds)
 }catch{if(demo)return;offline=true;c=draft}
 if(!demo){
 show()
 if(!offline&&sessionStorage.getItem('cateringSaved')){sessionStorage.removeItem('cateringSaved');tell('लाइव मेन्यू सेव हुआ।')}
 }
 }catch{gateError('Admin session unavailable. Refresh the main dashboard.');}
}
window.addEventListener('beforeunload',e=>{if(dirty&&!demo){e.preventDefault();e.returnValue=''}});
start()


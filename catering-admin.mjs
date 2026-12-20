import {defaults,labels,groups} from './catering-model.mjs'
const $=id=>document.getElementById(id)
let c=structuredClone(defaults),ref,fs,db,version
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;')
const input=(name,key,v,type='number',more='required min="0"')=>'<label>'+name+'<input type="'+type+'" id="'+key+'" value="'+esc(v)+'" '+more+'></label>'
const check=(name,key,v)=>'<label><input type="checkbox" id="'+key+'" '+(v?'checked':'')+'>'+name+'</label>'
function food(x,i){
 const el=document.createElement('details')
 const opts=(arr,key)=>Object.entries(arr).map(([k,t])=>'<option value="'+k+'" '+(String(key)===k?'selected':'')+'>'+t+'</option>').join('')
 el.innerHTML='<summary>'+esc(x.name||'नया आइटम')+'</summary>'+check('उपलब्ध','on'+i,x.enabled)+input('नाम','name'+i,x.name,'text','required maxlength="55"')+input('रेट','rate'+i,x.rate)+input('फोटो','url'+i,x.url,'url','pattern="https://.+" '+(i>=18?'required':''))+
 '<label>श्रेणी<select id="group'+i+'">'+opts(groups,x.group)+'</select></label><label>कारीगर<select id="station'+i+'">'+opts({'':'सामान्य',chaat:'चाट',tandoor:'तंदूर'},x.station)+'</select></label>'
 $('food').append(el);return el
}
function show(){
 $('editor').hidden=false
 $('options').innerHTML=check('बुकिंग चालू','open',c.open)+check('Premium','premium',c.premium)+check('Royal','royal',c.royal)+input('न्यूनतम मेहमान','minimum',c.minimum,'number','required min="1"')+input('स्थिर तैयारी खर्च % • बाकी प्रति व्यक्ति','share',c.share,'number','required min="0" max="80"')+input('बंद तारीखें • YYYY-MM-DD, YYYY-MM-DD','closedDates',c.closedDates,'text','')
 c.items.forEach(food)
 $('rates').innerHTML=Object.keys(labels).map(k=>input(labels[k],'r'+k,c.rates[k])).join('')
 for(const k of ['staff','upgrades'])$(k).value=c[k].map(r=>r.join(', ')).join('\n')
}
$('add').onclick=()=>{
 const item={name:'',rate:0,enabled:true,group:0,station:'',url:'',photo:0}
 food(item,c.items.push(item)-1).open=true
}
$('form').oninput=()=>$('margin').textContent='अनुमानित मुनाफा ₹'+(Number($('sale').value)-Number($('cost').value))
$('form').addEventListener('invalid',e=>{for(let el=e.target;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true},true)
function rows(k){
 const a=$(k).value.trim().split('\n').map(line=>line.split(',').map(x=>/^\d+$/.test(x.trim())?Number(x):NaN))
 if(a.length<2||a.some((r,i)=>r.length!==3||r.some(x=>!Number.isSafeInteger(x))||!r[0]||i&&r[0]<=a[i-1][0]||k==='upgrades'&&(r[2]<r[1]||i&&(r[1]<a[i-1][1]||r[2]<a[i-1][2]))))throw Error(k+' की पंक्तियाँ जाँचें')
 return a
}
$('form').onsubmit=async e=>{
 e.preventDefault();$('save').disabled=true
 try{
 for(const k of ['open','premium','royal'])c[k]=$(k).checked
 for(const k of ['minimum','share'])c[k]=Number($(k).value)
 c.closedDates=$('closedDates').value
 if(c.closedDates&&c.closedDates.split(',').some(x=>!/^\d{4}-\d\d-\d\d$/.test(x.trim())))throw Error('तारीख जाँचें')
 for(const k of ['staff','upgrades'])c[k]=rows(k)
 for(const k of Object.keys(labels))c.rates[k]=Number($('r'+k).value)
 c.items.forEach((x,i)=>{
 for(const k of ['name','url','station','group','rate'])x[k]=['group','rate'].includes(k)?Number($(k+i).value):$(k+i).value.trim()
 x.enabled=$('on'+i).checked
 if(x.url&&!/^https:\/\/[a-z0-9.\-_/:%?&=+~]+$/i.test(x.url))throw Error('फोटो लिंक जाँचें')
 })
 await fs.runTransaction(db,async tx=>{
 const s=await tx.get(ref)
 if(s.data()?.updatedAt?.toMillis()!==version)throw Error('डेटा बदला है। पेज दोबारा खोलें।')
 tx.set(ref,{config:c,updatedAt:fs.serverTimestamp()})
 })
 location.reload()
 }catch(err){$('msg').textContent=err.message;$('save').disabled=false}
}
async function bookings(){
 const list=await fs.getDocs(fs.query(fs.collection(db,'cateringRequests'),fs.orderBy('createdAt','desc'),fs.limit(100)))
 if(list.empty)$('requests').textContent='अभी कोई रिक्वेस्ट नहीं है।'
 list.forEach(s=>{
 const d=s.data(),el=document.createElement('details')
 el.innerHTML='<summary>'+esc(s.id)+' • '+esc(d.status)+'</summary><p style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(d.summary)+'</p><form>'+input('तय रकम ₹','amount'+s.id,d.amount||0)+input('एडवांस ₹','advance'+s.id,d.advance||0)+'<select>'+['pending','accepted','confirmed','rejected','completed'].map(k=>'<option '+(k===d.status?'selected':'')+'>'+k+'</option>').join('')+'</select><p></p><button>अपडेट</button></form>'
 const form=el.querySelector('form'),note=form.querySelector('p')
 const amount=()=>Number($('amount'+s.id).value),advance=()=>Number($('advance'+s.id).value)
 form.oninput=()=>note.textContent='बाकी ₹'+(amount()-advance())
 form.onsubmit=async e=>{
 e.preventDefault()
 const status=form.querySelector('select').value
 if(advance()>amount()||status==='confirmed'&&!advance()){note.textContent='एडवांस जाँचें';return}
 try{await fs.updateDoc(s.ref,{status,amount:amount(),advance:advance()});el.querySelector('summary').textContent=s.id+' • '+status;form.oninput()}catch{note.textContent='सेव नहीं हुआ'}
 }
 $('requests').append(el);form.oninput()
 })
}
try{
 const session=await import('./company-session.js')
 fs=await import('https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js')
 db=session.db
 const user=session.auth.currentUser
 if(!user||!(await fs.getDocFromServer(fs.doc(db,'admins',user.uid))).data()?.active)throw Error('पहले Admin Login करें।')
 ref=fs.doc(db,'cateringConfig','public')
 const snap=await fs.getDocFromServer(ref)
 version=snap.data()?.updatedAt?.toMillis()
 if(snap.exists())c=snap.data().config
 $('status').textContent=snap.exists()?'सेव किए रेट':'पहले रेट जाँचें और सेव करें।'
 show();await bookings()
}catch(err){$('status').textContent=err.code==='permission-denied'?'कैटरिंग के Firebase नियम प्रकाशित करना बाकी है।':err.message}

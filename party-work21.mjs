const catalog=["किराना","सब्जी","पनीर","दूध और दही","मिठाई","आइसक्रीम","हलवाई","वेटर","लेडीज वेटर","सफाई","DJ","स्टेज","फूल","बैलून","टेंट","लाइट","जनरेटर","डीजल","गैस","तंदूर","बर्तन","कॉफी मशीन","कुर्सी","टेबल","सोफा","पानी","डिस्पोजल","गाड़ी","सामान वापसी"];
const keyOf=t=>t.normalize().replace(/\s+/g,'').toLowerCase();
const rupees=n=>'₹'+n.toLocaleString('en-IN');
function add(parent,tag,label='',cls=''){
 const el=document.createElement(tag);el.textContent=label;el.className=cls;parent.append(el);return el;
}
function btn(p,label,fn){
 const b=add(p,'button',label);b.type='button';
 b.onclick=async()=>{if(b.disabled)return;b.disabled=true;try{await fn()}catch(err){alert(err.code||err.message||'दोबारा कोशिश करें')}finally{b.disabled=false}};
 return b;
}
function field(p,h,type='text'){const i=add(p,'input');i.type=type;i.placeholder=h;i.setAttribute('aria-label',h);return i}
function check(p,title){const l=add(p,'label','','taskline'),c=field(l,title,'checkbox');add(l,'span',title);return c}
function box(title){
 const d=add(document.body,'dialog','','work20'),bar=add(d,'div','','taskline');
 add(bar,'strong',title);btn(bar,'बंद करें',()=>d.close());d.onclose=()=>d.remove();d.showModal();return d;
}
async function jpeg(file){
 const img=await createImageBitmap(file),canvas=document.createElement('canvas');
 const k=Math.min(1,1400/Math.max(img.width,img.height));canvas.width=img.width*k;canvas.height=img.height*k;
 canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close();
 for(let q=.86;q>.22;q-=.12){const blob=await new Promise(done=>canvas.toBlob(done,'image/jpeg',q));if(blob&&blob.size<=300000)return new Uint8Array(await blob.arrayBuffer())}
 throw Error('छोटी फोटो चुनें');
}
export function partyList({briefs,bookings,boards,uid,owner,allBookings=false}){
 return [...new Map([...briefs,...bookings].map(b=>[b.id,b])).values()].filter(b=>b.status!=='cancelled'&&(allBookings||Object.values(boards[b.id]?.tasks||{}).some(t=>owner||t.uid===uid))).sort((a,b)=>a.date.localeCompare(b.date));
}
export function startWork({db,f,uid,owner,name,home,records,bookings,today}){
 let alive=true,briefs=[],boards={},stops=[],closeBoard=()=>{};
 const col=n=>f.collection(db,'event'+n),ref=(n,id)=>f.doc(col(n),id),stamp=f.serverTimestamp;
 const tasks=b=>Object.values(boards[b.id]?.tasks||{});
 const read=async q=>(await f.getDocsFromServer(q)).docs.map(d=>({...d.data(),id:d.id}));
 const watch=(q,fn)=>f.onSnapshot(q,{includeMetadataChanges:true},s=>{if(alive&&!s.metadata.fromCache&&!s.metadata.hasPendingWrites)fn(s)},()=>{if(alive)home.textContent='तैयारी उपलब्ध नहीं। लॉगिन जाँचें।'});
 let closedIds=new Set(),accepting=false;
 const clock=at=>at?.toDate?.().toLocaleString('hi-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
 const age=t=>Math.max(0,Date.now()-(t.at?.toMillis?.()||Date.now()));
 async function accept(b,list){
  if(accepting)return;
  accepting=true;
  try{
   const board=ref('Prep',b.id);
   for(const shown of list){
    if(!alive)return;
    await f.runTransaction(db,async tx=>{
     if((await tx.get(ref('Closing',b.id))).data()?.closed)throw Error('पार्टी बंद है');
     const t=(await tx.get(board)).data()?.tasks?.[shown.key];
     if(!t||t.uid!==uid||t.state!=='pending'||t.rev!==shown.rev)return;
     tx.update(board,{['tasks.'+t.key]:{...t,by:uid,byName:name,at:stamp(),assignedAt:t.assignedAt||t.at,acceptedAt:stamp(),rev:t.rev+1,state:'working'},last:t.key});
    });
   }
  }finally{accepting=false}
 }
 function ready(parent,b,list){
  const pending=list.filter(t=>t.state==='pending'&&t.uid===uid);
  if(!pending.length||closedIds.has(b.id)||b.date<today()||b.status==='completed')return;
  add(parent,'small',pending.map(t=>t.title).join(' · '));
  btn(parent,'✓ स्वीकार करें ('+pending.length+')',()=>accept(b,pending));
 }
 function cards(){
  home.replaceChildren();const heading=add(home,'div','','taskline');add(heading,'strong',owner?'पार्टी की तैयारी':'मेरे काम');
  if(owner){const shortcut=add(heading,'button','＋ पार्टी चुनें');shortcut.type='button';shortcut.dataset.page='records';}
  const all=partyList({briefs,bookings:bookings(),boards,uid,owner:true,allBookings:true});
  const list=partyList({briefs,bookings:bookings(),boards,uid,owner});
  const past=document.createElement('details');add(past,'summary',owner?'पुरानी पार्टियाँ':'पूरे काम और पुरानी पार्टियाँ');
  for(const b of list){
   const ts=tasks(b).filter(t=>owner||t.uid===uid),remaining=ts.filter(t=>t.state!=='done');
   const done=ts.length-remaining.length;
   const row=add(b.date<today()||(!owner&&!remaining.length)?past:home,'div','','taskline');
   const info=add(row,'div',b.venueName+' · '+b.date.split('-').reverse().join('-'));
   add(info,'small',b.guests+' मेहमान · '+done+' पूरे · '+remaining.length+' बाकी');
   if(!closedIds.has(b.id)&&b.date>=today()){
    ready(info,b,ts);
    if(owner){const late=ts.filter(t=>t.uid!==uid&&t.state==='pending'&&age(t)>=900000);
     if(late.length){const warn=add(info,'small','15 मिनट से स्वीकृति बाकी • '+late.map(t=>t.name+' — '+t.title).join(', '));warn.style.color='#a71935';}}
   }
   btn(row,owner?'तैयारी':'मेरे काम',()=>open(b));
  }
  if(!list.length)add(home,'p',owner?'अभी किसी पार्टी में काम नहीं सौंपे गए। पार्टी चुनकर काम सौंपें।':'अभी आपको कोई काम नहीं सौंपा गया।');
  if(past.children.length>1)home.append(past);
  if(records){
   records.replaceChildren();
   if(!owner&&all.length){
    const overview=add(records,'details');add(overview,'summary','सभी पार्टियाँ देखें');
    for(const b of all){
     const item=add(overview,'details');add(item,'summary',b.venueName+' · '+b.date.split('-').reverse().join('-'));
     add(item,'small',b.guests+' मेहमान · '+b.event+' · '+(b.time||'')+' · '+(b.status==='confirmed'?'पक्की':b.status==='completed'?'पूरी':'लंबित'));
     add(item,'div',String(b.menu||'').replace(/^Pricing:.*$/m,'')).style.whiteSpace='pre-line';
     if(tasks(b).some(t=>t.uid===uid))btn(item,'मेरे काम',()=>open(b));
    }
   }
  }
 }
 function open(b){
  if(!owner&&!tasks(b).some(t=>t.uid===uid))return;
  closeBoard();const d=box(b.venueName+' · '+b.date.split('-').reverse().join('-'));
  const id=b.id,board=ref('Prep',id),lock=ref('Closing',id);
  const menu=add(d,'details');add(menu,'summary',b.guests+' मेहमान · मेन्यू');add(menu,'div',b.menu||'—').style.whiteSpace='pre-line';
  const root=add(d,'div','तैयारी लोड हो रही है…'),opened=new Set([uid]);let ledger,closed,ts;
  const bills=f.query(col('Ledger'),f.where('bid','==',id),...(owner?[]:[f.where('who','==',uid)]));
  const off=[watch(board,s=>{ts=Object.values(s.data()?.tasks||{});paint()}),watch(lock,s=>{closed=!!s.data()?.closed;paint()}),watch(bills,s=>{ledger=s.docs.map(x=>({...x.data(),id:x.id})).filter(x=>!x.void);paint()})];
  closeBoard=()=>{off.forEach(stop=>stop());if(d.open)d.close()};d.onclose=()=>{off.forEach(stop=>stop());d.remove()};
  function sum(rows,k='खर्च'){return rows.reduce((n,r)=>n+(r.kind===k?r.amount:0),0)}
  function paint(){
   if(!ledger||closed===undefined||!ts)return;
   root.replaceChildren();const shown=owner?ts:ts.filter(t=>t.uid===uid);if(!owner&&!shown.length){add(root,'p','इस पार्टी में अब आपका कोई काम नहीं है।');return;}const done=shown.filter(t=>t.state==='done').length;
   const top=add(root,'div','','taskline');add(top,'b',done+' पूरे · '+(shown.length-done)+' बाकी');
   if(!closed)ready(root,b,shown);if(owner&&!closed)btn(top,'＋ काम सौंपें',()=>assign());
   const bar=add(root,'progress');bar.max=shown.length||1;bar.value=done;
   const total=sum(ledger)+(owner?Number(b.cost||0):0);
   const info=add(root,'div','','taskline');
   add(info,'strong',(owner?'खर्च ':'मेरा खर्च ')+rupees(total)+(owner?' · मुनाफा '+rupees(b.amount+(b.extras||0)-total):''));
   btn(info,'हिसाब',()=>history());
   if(owner&&!closed){const tools=add(root,'div','','taskline');btn(tools,'＋ खर्च',()=>entry());btn(tools,'एडवांस',()=>transfer());}
   const groups=new Map();
   for(const t of [...shown].sort((a,b)=>Number(b.uid===uid)-Number(a.uid===uid)||Number(a.state==='done')-Number(b.state==='done'))){
    if(!groups.has(t.uid))groups.set(t.uid,[]);groups.get(t.uid).push(t);
   }
   for(const [who,list] of groups){
    const g=add(root,'details');g.open=opened.has(who);g.ontoggle=()=>g.open?opened.add(who):opened.delete(who);
    add(g,'summary',list[0].name+(who===uid?' · मेरे काम':'')+'   '+list.filter(t=>t.state==='done').length+'/'+list.length+' पूरे');
    const allow=owner||uid===who;
    if(allow){
     const rows=ledger.filter(r=>r.who===who),adv=sum(rows,'एडवांस'),bal=adv-rows.reduce((n,r)=>n+(!['बजट','एडवांस'].includes(r.kind)&&!['Owner','उधार'].includes(r.mode)&&r.name!=='Owner'?r.amount:0),0);
     add(g,'small','खर्च '+rupees(sum(rows))+' · एडवांस '+rupees(adv)+(bal<0?' · देना ':' · शेष ')+rupees(Math.abs(bal)));
    }
    for(const t of list){
     const r=add(g,'div','','taskline'),done=t.state==='done';
     if(allow&&!closed&&!done&&(owner||t.state==='working'))btn(r,'☐',()=>update(t,true)).ariaLabel=t.title+' पूरा करें';
     const caption=add(r,'span',(done?'✓ ':'')+t.title+(t.note?' · '+t.note:''));
     const status=add(caption,'small',done?'पूरा हुआ':t.state==='working'?'✓ स्वीकार किया':'स्वीकृति बाकी');
     status.style.color=done?'#146343':t.state==='working'?'#235486':'#924500';
     const log=add(caption,'details');add(log,'summary','समय');
     if(t.assignedAt||t.state==='pending')add(log,'small','सौंपा • '+clock(t.assignedAt||t.at));
     if(t.acceptedAt||t.state==='working')add(log,'small','स्वीकार • '+clock(t.acceptedAt||t.at));
     if(done)add(log,'small','पूरा • '+clock(t.at)+' · '+t.byName);
     if(!closed&&who===uid&&!done&&t.state==='pending')btn(r,'स्वीकार',()=>accept(b,[t]));
     if(!allow)continue;
     const total=sum(ledger.filter(x=>x.key===t.key));
     if(total)btn(r,rupees(total),()=>history(t));
     if(!closed)btn(r,'＋ ₹',()=>entry(t)).ariaLabel=t.title+' खर्च जोड़ें';
     if(owner&&!closed)btn(r,done?'खोलें':'बदलें',()=>done?update(t,false):assign(t));
    }
   }
  }
  async function update(t,finish,expense){
   await f.runTransaction(db,async tx=>{
    if((await tx.get(lock)).data()?.closed)throw Error('पार्टी बंद है');
    if(t){
     const old=(await tx.get(board)).data()?.tasks[t.key];
     if(!old||old.uid!==t.uid||old.rev!==t.rev)throw Error('काम बदल गया है। दोबारा खोलें।');
     if(finish!=null)tx.update(board,{['tasks.'+t.key]:{...old,rev:old.rev+1,...(!finish?{acceptedAt:null,assignedAt:stamp()}:{}),state:finish?'done':'pending',by:uid,byName:name,at:stamp()},last:t.key});
    }
    if(expense)tx.set(expense.ref,expense.data);
   });
  }
  async function team(){return [{id:uid,name:'Owner'},...await read(f.query(col('Team'),f.where('active','==',true)))]}
  async function assign(swap){
   const people=(await team()).filter(m=>m.id!==swap?.uid),custom=await read(col('Catalog'));if(!alive||!d.open)return;
   if(!people.length)throw Error('दूसरा एजेंट उपलब्ध नहीं');
   const w=box(swap?swap.title:'काम सौंपें'),select=add(w,'select');
   people.forEach(m=>add(select,'option',m.name).value=m.id);
   const old=add(w,'p'),choices=add(w,'div','','workchoices');
   select.onchange=()=>{old.textContent='पहले से सौंपे · '+(ts.filter(t=>t.uid===select.value).map(t=>t.title).join(' • ')||'कोई नहीं')};select.onchange();
   const taken=new Set(ts.map(t=>keyOf(t.title))),inputs=[];
   if(!swap)for(const title of [...catalog,...custom.map(t=>t.title)])if(!taken.has(keyOf(title))){taken.add(keyOf(title));inputs.push([title,check(choices,title)])}
   const extra=field(w,'अन्य काम');extra.hidden=!!swap;extra.maxLength=80;
   btn(w,'सौंपें',async()=>{
    const person=people.find(m=>m.id===select.value),picked=swap?[swap.title]:inputs.filter(x=>x[1].checked).map(x=>x[0]);
    if(extra.value.trim())picked.push(extra.value.trim());
    if(!picked.length)throw Error('काम चुनें');
    for(const title of picked){
     const key=swap?.key||'t'+crypto.randomUUID().replaceAll('-','');
     await f.runTransaction(db,async tx=>{
      const all=(await tx.get(board)).data()?.tasks||{},fresh=(await tx.get(ref('Bookings',id))).data();
      if(!fresh||fresh.status==='cancelled'||(await tx.get(lock)).data()?.closed)throw Error('पार्टी बंद है');
      if(swap?all[key]?.rev!==swap.rev:Object.values(all).some(t=>keyOf(t.title)===keyOf(title)))throw Error(title+' पहले से सौंपा या बदल चुका है। सूची दोबारा खोलें।');
      all[key]={...(swap||{key,title,note:'',state:'pending'}),assignedAt:stamp(),acceptedAt:null,state:'pending',uid:person.id,name:person.name,rev:(swap?.rev||0)+1,by:uid,byName:'Owner',at:stamp()};
      const members=[...new Set(Object.values(all).map(t=>t.uid))];
      if(swap)tx.update(board,{['tasks.'+key]:all[key],last:key,members});
      else tx.set(board,{tasks:all,last:key,members,place:fresh.venueName,date:fresh.date,kind:fresh.event});
     });
    }
    w.close();
   });
  }
  async function transfer(){
   const people=(await team()).filter(x=>x.id!==uid);if(!alive||!d.open)return;
   const w=box('एजेंट चुनें');for(const p of people)btn(w,p.name,()=>{w.close();entry(null,p)});
  }
  async function attach(r,file){
   const bytes=await jpeg(file);
   await f.setDoc(f.doc(ref('Ledger',r.id),'receipts','bill'),{image:f.Bytes.fromUint8Array(bytes),at:stamp(),sender:uid});
  }
  function entry(t,person){
   const kind=person?'एडवांस':'खर्च',w=box((t?.title||person?.name||'पार्टी')+' · '+kind);
   const amount=field(w,'रकम ₹','number');amount.inputMode='numeric';amount.focus();
   const title=!t&&!person?field(w,'काम का नाम'):null;
   const mode=add(w,'select');
   for(const m of person?['कैश','ऑनलाइन']:[...(owner?['Owner']:[]),'कैश','ऑनलाइन','उधार'])add(mode,'option',m);
   const note=field(w,'विवरण (वैकल्पिक)');note.maxLength=200;
   const photo=person?null:field(add(w,'label','बिल फोटो (वैकल्पिक)'),'फोटो','file');if(photo)photo.accept='image/*';
   const done=t&&t.state!=='done'&&(owner||t.state==='working')?check(w,'काम भी पूरा हुआ'):null;
   const row=f.doc(col('Ledger'));
   btn(w,'सेव करें',async()=>{
    const n=Number(amount.value),label=t?.title||title?.value.trim()||'';
    if(!Number.isSafeInteger(n)||n<1||n>100000000)throw Error('सही रकम भरें');
    if(!person&&(!label||label.length>80))throw Error('काम का नाम भरें (80 अक्षर तक)');
    const file=photo?.files[0];
    await update(t,done?.checked?true:null,{ref:row,data:{bid:id,key:t?.key||'',title:person?kind:label,who:person?.id||t?.uid||uid,name:person?.name||t?.name||name,actor:uid,author:name,kind,mode:mode.value,amount:n,note:note.value.trim(),at:stamp(),photo:!!file,void:false}});
    w.close();
    if(file)try{await attach(row,file)}catch{alert('रकम सेव है। हिसाब में बिल फिर जोड़ें।')}
   });
  }
  function history(t){
   const w=box(t?.title||'पार्टी का हिसाब');
   for(const r of ledger.filter(x=>!t||t.key===x.key).sort((a,b)=>b.at?.seconds-a.at?.seconds)){
    const line=add(w,'div','','taskline');const text=add(line,'div',r.title+' · '+r.kind+' '+rupees(r.amount));
    add(text,'small',r.name+' · '+r.mode+' · दर्ज '+r.author+' · '+(r.at?.toDate().toLocaleString('hi-IN')||'')+' '+r.note);
    if(r.photo&&(owner||r.actor===uid))btn(line,'बिल',async()=>{
     const snap=await f.getDocFromServer(f.doc(ref('Ledger',r.id),'receipts','bill'));
     if(!alive||!w.open)return;
     if(snap.exists()){
      const view=box('बिल फोटो');add(view,'img').src='data:image/jpeg;base64,'+snap.data().image.toBase64();
     }else if(r.actor===uid){
      const file=field(w,'फिर चुनें','file');file.accept='image/*';
      file.onchange=async()=>{if(file.files.length)try{await attach(r,file.files[0]);file.remove()}catch{alert('फोटो सेव नहीं हुई')}};file.click();
     }else alert('फोटो आना बाकी है');
    });
   }
  }
 }
 const reminders=new Map();
 function remind(){
  if(!alive)return;
  const active=new Set();
  for(const b of partyList({briefs,bookings:bookings(),boards,uid,owner})){
   if(closedIds.has(b.id)||b.date<today()||b.status==='completed')continue;
   const pending=tasks(b).filter(t=>t.state==='pending'&&(owner?t.uid!==uid&&age(t)>=900000:t.uid===uid));
   if(!pending.length)continue;
   active.add(b.id);
   const version=pending.map(t=>t.key+'-'+t.rev).sort().join(','),previous=reminders.get(b.id);
   if(version===previous?.version&&(owner||Date.now()-previous.sent<300000))continue;
   previous?.notice?.close();
   if(window.Notification?.permission!=='granted'||!localStorage.getItem('duty-local-'+uid))continue;
   const data={version,sent:Date.now()};reminders.set(b.id,data);
   try{
    const n=new Notification('Mirzapur Catering',{body:owner?'15 मिनट से स्वीकृति बाकी है।':'काम स्वीकार करें ('+pending.length+')',tag:'work-'+b.id,renotify:true});
    n.onclick=()=>{window.focus();if(alive)open(b);n.close()};data.notice=n;
   }catch{}
  }
  for(const [id,val] of reminders)if(!active.has(id)){val.notice?.close();reminders.delete(id)}
 }
 stops.push(()=>{for(const v of reminders.values())v.notice?.close()});
 let lastMinute=Math.floor(Date.now()/60000);
 const ticker=setInterval(()=>{remind();const now=Math.floor(Date.now()/60000);if(alive&&now!==lastMinute){lastMinute=now;if(owner&&Object.values(boards).some(b=>Object.values(b.tasks||{}).some(t=>t.state==='pending')))cards()}},15000);
 stops.push(()=>clearInterval(ticker),watch(col('Closing'),s=>{closedIds=new Set(s.docs.filter(d=>d.data().closed).map(d=>d.id));cards()}));
 stops.push(watch(col('Brief'),s=>{briefs=s.docs.map(d=>({...d.data(),id:d.id}));cards()}));
 stops.push(watch(col('Prep'),s=>{boards=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));cards();remind()}));cards();
 const click=e=>{const id=e.target.closest('[data-work]')?.dataset.work,b=bookings().find(x=>x.id===id);if(b&&alive)open(b)};
 document.addEventListener('click',click);
 return ()=>{alive=false;document.removeEventListener('click',click);stops.forEach(stop=>stop());closeBoard();document.querySelectorAll('dialog.work20').forEach(w=>w.remove());home.replaceChildren();records?.replaceChildren()};
}

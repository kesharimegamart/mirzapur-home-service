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
const incidental=r=>r.note?.startsWith('[अन्य] ');
// A task assignee is not necessarily the person paying the bill.
export function officeExpense(r){
 return r.kind==='खर्च'&&(r.mode==='Owner'||r.name==='Owner');
}
export function agentLedger(rows,uid){
 return rows.filter(r=>r.who===uid&&!officeExpense(r));
}
export function enteredSpend(rows,uid){
 return cash(agentLedger(rows,uid).filter(r=>r.actor?r.actor===uid:r.author!=='Owner')).spent;
}
export function cash(rows){
 const x={given:0,returned:0,spent:0,left:0};
 for(const r of rows){
  if(r.void)continue;
  if(r.kind==='एडवांस'){x.given+=r.amount;x.left+=r.amount;continue}
  if(r.kind==='खर्च')x.spent+=r.amount;
  if(r.kind==='वापसी')x.returned+=r.amount;
  if(['खर्च','वापसी','उधार चुकाया'].includes(r.kind)&&!['Owner','उधार'].includes(r.mode)&&r.name!=='Owner')x.left-=r.amount;
 }
 return x;
}
const label=v=>(v<0?'देना है ':'शेष ')+rupees(Math.abs(v));
export function partyList({briefs,bookings,boards,uid,owner,allBookings=false}){
 return [...new Map([...briefs,...bookings].map(b=>[b.id,b])).values()].filter(b=>b.status!=='cancelled'&&(allBookings||Object.values(boards[b.id]?.tasks||{}).some(t=>owner||t.uid===uid))).sort((a,b)=>a.date.localeCompare(b.date));
}
export function startWork({db,f,uid,owner,name,home,records,bookings,today,metrics,walletRoot,toolsRoot,expenseButton,onSection,onCosts,onPending}){
 let alive=true,briefs=[],boards={},stops=[],closeBoard=()=>{};
 const col=n=>f.collection(db,'event'+n),ref=(n,id)=>f.doc(col(n),id),stamp=f.serverTimestamp;
 const tasks=b=>Object.values(boards[b.id]?.tasks||{});
 const read=async q=>(await f.getDocsFromServer(q)).docs.map(d=>({...d.data(),id:d.id}));
 const watch=(q,fn,failed)=>f.onSnapshot(q,{includeMetadataChanges:true},s=>{if(alive&&!s.metadata.fromCache&&!s.metadata.hasPendingWrites)fn(s)},()=>{if(alive){if(failed)failed();else home.textContent='तैयारी उपलब्ध नहीं। लॉगिन जाँचें।'}});
 let accounts=[],expanded=new Set(),ledgerReady=false,prepReady=false,ledgerError=false,prepError=false,closingReady=false;
 const lastDay=b=>b.endDate||b.days?.at?.(-1)||b.date;
 const active=b=>b.status!=='completed'&&!closedIds.has(b.id)&&lastDay(b)>=today();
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
 function ready(parent,b,list,compact=false){
  const pending=list.filter(t=>t.state==='pending'&&t.uid===uid);
  if(!pending.length||closedIds.has(b.id)||!active(b))return;
  if(!compact)add(parent,'small',pending.map(t=>t.title).join(' · '));
  const button=btn(parent,'✓ स्वीकार करें ('+pending.length+')',()=>accept(b,pending));if(compact)button.className='accept29';
 }
 const quoteKey='team-quotes28-'+uid;
 function saved(){try{return JSON.parse(localStorage.getItem(quoteKey)||'[]')}catch{return []}}
 function quotes(){
  const w=box('कोटेशन व फॉलो-अप');
  add(w,'small','यह ड्राफ्ट इसी ब्राउज़र में रहेगा। बुकिंग अलग से कन्फर्म करें।');
  const title=field(w,'ग्राहक या पार्टी का नाम'),guests=field(w,'मेहमान','number'),rate=field(w,'प्रति प्लेट ₹','number'),extra=field(w,'अन्य रकम ₹','number'),menu=add(w,'textarea');menu.placeholder='मेन्यू और सेवाएँ';
  add(w,'small','दोबारा संपर्क की तारीख');const date=field(w,'तारीख','date'),sum=add(w,'strong');
  const total=()=>Number(guests.value)*Number(rate.value)+Number(extra.value);
  for(const i of [guests,rate,extra])i.oninput=()=>sum.textContent='कुल '+rupees(total());
  btn(w,'ड्राफ्ट सेव करें',()=>{
   if(!title.value.trim()||!Number.isSafeInteger(+guests.value)||guests.value<1||!(rate.value>0)||extra.value<0||!Number.isFinite(total()))throw Error('नाम, मेहमान और रेट जाँचें');
   const record={id:crypto.randomUUID(),title:title.value,guests:guests.value,rate:rate.value,extra:extra.value,menu:menu.value,date:date.value,total:total()};
   localStorage.setItem(quoteKey,JSON.stringify([record,...saved()]));cards();w.close();quotes();
  });
  for(const item of saved()){
   const el=add(w,'details');add(el,'summary',item.title+' · '+rupees(item.total)+' · '+(item.date||''));
   add(el,'p',item.menu);add(el,'small',item.guests+' × ₹'+item.rate+' + ₹'+(item.extra||0));
   btn(el,'इसी से नया बनाएँ',()=>{for(const [i,k] of [[title,'title'],[guests,'guests'],[rate,'rate'],[extra,'extra'],[menu,'menu'],[date,'date']])i.value=item[k];rate.oninput();title.focus()});
   if(item.date)btn(el,'संपर्क हो गया',()=>{localStorage.setItem(quoteKey,JSON.stringify(saved().map(x=>x.id===item.id?{...x,date:''}:x)));el.remove();cards()});
  }
 }
 function cards(){
  home.replaceChildren();walletRoot?.replaceChildren();toolsRoot?.replaceChildren();const heading=add(home,'div','','section29');add(heading,'strong',owner?'पार्टी की तैयारी':'मेरे काम');
  if(owner){const shortcut=add(heading,'button','＋ पार्टी चुनें');shortcut.type='button';shortcut.dataset.page='records';}
  if(toolsRoot)add(toolsRoot,'strong','रिपोर्ट और फॉलो-अप');const tools=add(toolsRoot||home,'div','','taskline');
  const follow=saved().filter(x=>x.date&&x.date<=today()).length;
  btn(tools,'कोटेशन व फॉलो-अप'+(follow?' · '+follow+' बाकी':''),()=>quotes());
  if(owner)btn(tools,'महीने का हिसाब',()=>{
   const w=box('महीने का हिसाब'),months=new Map();
   for(const b of bookings()){
    if(b.status==='cancelled')continue;
    const key=b.date.slice(0,7),x=months.get(key)||{sales:0,cost:0,paid:0,final:true};
    x.sales+=Number(b.amount||0)+Number(b.extras||0);x.paid+=Number(b.advance||0);
    x.cost+=Number(b.cost||0)+cash(accounts.filter(r=>r.bid===b.id)).spent;
    x.final=x.final&&closedIds.has(b.id);months.set(key,x);
   }
   for(const k of [...months.keys()].sort().reverse()){
    const x=months.get(k),el=add(w,'div','','wallet28'),net=x.sales-x.cost;
    add(el,'strong',k+' · '+(x.final?'अंतिम':'अनुमानित')+' मुनाफा '+rupees(net));
    add(el,'small','बिल '+rupees(x.sales)+' · जमा '+rupees(x.paid)+' · बाकी '+rupees(x.sales-x.paid));
    add(el,'small','खर्च '+rupees(x.cost)+(x.sales?' · मार्जिन '+(100*net/x.sales).toFixed(1)+'%':''));
    if(x.sales&&net<.4*x.sales)add(el,'small','मार्जिन 40% से कम');
   }
  });
  const members=new Map(),memberNames=new Map();
  if(prepReady&&ledgerReady)for(const board of Object.values(boards))for(const task of Object.values(board.tasks||{}))if(task.uid!==uid&&owner||!owner&&task.uid===uid){members.set(task.uid,[]);memberNames.set(task.uid,task.name)}
  for(const r of accounts)if(!r.void&&!officeExpense(r)&&r.name!=='Owner'&&(owner||r.who===uid)){
   if(!members.has(r.who))members.set(r.who,[]);members.get(r.who).push(r);memberNames.set(r.who,r.name);
  }
  if(walletRoot||members.size){
   const wallet=add(walletRoot||home,'div','','wallet28');let held=0,due=0;
   const title=add(wallet,'strong');
   for(const [person,entries] of members){
    const x=cash(entries);held+=Math.max(0,x.left);due+=Math.max(0,-x.left);
    const row=add(wallet,'details');row.open=expanded.has(person);row.ontoggle=()=>row.open?expanded.add(person):expanded.delete(person);
    add(row,'summary',(owner?memberNames.get(person):'मेरा हिसाब')+' · '+label(x.left));
    add(row,'small','मिले '+rupees(x.given)+' · खर्च '+rupees(x.spent)+' · वापसी '+rupees(x.returned));
    for(const id of new Set(entries.map(r=>r.bid))){
     const b=[...bookings(),...briefs].find(b=>b.id===id);if(!b)continue;
     const part=entries.filter(r=>r.bid===id);
     const line=add(row,'div','','taskline');add(line,'span',b.venueName+' · '+b.date+' · '+label(cash(part).left));
     btn(line,'लेनदेन',()=>{const w=box(b.venueName);for(const r of part.slice().sort((a,b)=>b.at?.seconds-a.at?.seconds)){
      const el=add(w,'div','','wallet28');add(el,'strong',(incidental(r)?r.note.slice(7):r.title)+' · '+rupees(r.amount));add(el,'small',r.author+' · '+r.mode+' · '+clock(r.at));
     }});
    }
   }
   title.textContent=!ledgerReady?(ledgerError?'हिसाब उपलब्ध नहीं':'हिसाब लोड हो रहा है…'):owner?'टीम के पास '+rupees(held)+' · देना है '+rupees(due):'मेरा नकद हिसाब';if(ledgerReady&&!members.size)add(wallet,'small','अभी कोई लेनदेन दर्ज नहीं है।');
  }
  const all=partyList({briefs,bookings:bookings(),boards,uid,owner:true,allBookings:true});
  const list=partyList({briefs,bookings:bookings(),boards,uid,owner});
  const current=list.filter(active),pendingCount=current.reduce((n,b)=>n+tasks(b).filter(t=>(owner||t.uid===uid)&&t.state!=='done').length,0);
  if(metrics){
   const bs=bookings().filter(b=>b.status!=='cancelled'),num=(b,k)=>Number(b[k]||0),sum=k=>bs.reduce((n,b)=>n+num(b,k),0),mine=cash(agentLedger(accounts,uid));
   const due=bs.filter(b=>['confirmed','completed'].includes(b.status)).reduce((n,b)=>n+Math.max(0,num(b,'amount')+num(b,'extras')-num(b,'advance')),0);
   const todayN=bs.filter(b=>b.status==='confirmed'&&b.date<=today()&&lastDay(b)>=today()).length;
   const data=owner?[
    ['जमा रकम',rupees(sum('advance'))],['बकाया',rupees(due)],['पक्की / पूरी',bs.filter(b=>['confirmed','completed'].includes(b.status)).length],['दर्ज खर्च',ledgerReady?rupees(sum('cost')+cash(accounts).spent):'—']
   ]:[ [mine.left<0?'मुझे मिलना है':'मेरे पास शेष',ledgerReady?rupees(Math.abs(mine.left)):'—'],['मेरे बाकी काम',prepReady?pendingCount:'—'],['मेरा दर्ज खर्च',ledgerReady?rupees(enteredSpend(accounts,uid)):'—'],['आज की बुकिंग',todayN]];
   metrics.replaceChildren();
   for(const [i,[t,v]] of data.entries()){
    const dest=(owner?['','due','','walletHome']:['walletHome','workHome','walletHome','today'])[i];
    const el=add(metrics,dest?'button':'div','','metric');add(el,'span',t);add(el,'strong',String(v));
    if(dest){el.type='button';if(dest.endsWith('Home'))el.onclick=()=>onSection?onSection(dest):document.getElementById(dest)?.scrollIntoView({block:'center',behavior:'smooth'});else el.dataset.filter45=dest}
   }
  }
  const past=document.createElement('details');add(past,'summary',owner?'पूरी / पुरानी पार्टियाँ':'पूरे काम और पुरानी पार्टियाँ');
  const more=document.createElement('details');add(more,'summary','और पार्टियाँ');
  let visible=0;
  for(const b of list){
   const ts=tasks(b).filter(t=>owner||t.uid===uid),remaining=ts.filter(t=>t.state!=='done');
   const done=ts.length-remaining.length,old=!active(b)||!remaining.length;
   const row=add(old?past:visible++<3?home:more,'div','','job29');
   const header=add(row,'div','','job29-head');
   const info=add(header,'div',b.name||b.venueName);
   add(info,'small',(b.name?b.venueName+' · ':'')+b.date.split('-').reverse().join('/'));
   add(info,'small',b.guests+' मेहमान · '+done+' पूरे · '+remaining.length+' बाकी');
   btn(header,owner?'तैयारी ›':'मेरे काम ›',()=>open(b));
   const bar=add(row,'progress');bar.max=ts.length||1;bar.value=done;bar.setAttribute?.('aria-label','तैयारी');
   if(!old){
    if(!owner){
     const pending=remaining.filter(t=>t.state!=='working');
     const started=remaining.filter(t=>t.state==='working');
     if(pending.length)add(row,'small',pending.map(t=>t.title).join(' · '),'tasknames29');
     if(started.length){
      const quick=add(row,'div','','task-costs');
      for(const t of started.slice(0,2))btn(quick,'＋ खर्च · '+t.title,()=>open(b,{task:t.key}));
      if(started.length>2)btn(quick,'सभी कामों में खर्च जोड़ें',()=>open(b,{choose:true}));
     }
    }
    ready(row,b,ts,true);
    if(owner){
     const grouped=new Map();
     for(const t of remaining){if(!grouped.has(t.uid))grouped.set(t.uid,[]);grouped.get(t.uid).push(t)}
     const delayed=remaining.filter(t=>t.uid!==uid&&t.state==='pending'&&age(t)>=900000);
     if(delayed.length)add(row,'small',delayed.length+' काम · 15 मिनट से स्वीकृति बाकी','late28');
     for(const [id,jobs] of grouped){
      const g=add(row,'details'),k=b.id+id;g.open=expanded.has(k);g.ontoggle=()=>g.open?expanded.add(k):expanded.delete(k);
      const n=jobs.filter(t=>t.state==='pending').length;
      add(g,'summary',jobs[0].name+' · '+jobs.length+' बाकी'+(n?' · '+n+' स्वीकार बाकी':''));
      add(g,'small',jobs.map(t=>t.title).join(' · '));
     }
    }
   }
  }
  if(!prepReady)add(home,'p',prepError?'तैयारी उपलब्ध नहीं। दोबारा लॉगिन करके देखें।':'तैयारी लोड हो रही है…');
  else if(!visible)add(home,'p',owner?'अभी कोई बाकी तैयारी नहीं है।':'अभी आपका कोई बाकी काम नहीं है।','sub');
  if(more.children.length>1)home.append(more);
  if(past.children.length>1)home.append(past);
  if(expenseButton)expenseButton.onclick=()=>{
   const eligible=(owner?all:list).filter(b=>!closedIds.has(b.id)&&b.status!=='cancelled');
   if(eligible.length===1){open(eligible[0],{choose:true});return}
   const w=box('खर्च के लिए पार्टी चुनें');
   if(!eligible.length){add(w,'p','अभी कोई खुली पार्टी नहीं है।');return}
   const find=field(w,'नाम, मोबाइल या जगह खोजें','search');
   const results=add(w,'div','','pick45');
   const paint=()=>{
    results.replaceChildren();
    const q=find.value.trim().toLowerCase();
    const matches=eligible.filter(b=>[b.name,b.venueName,b.mobile,b.date].join(' ').toLowerCase().includes(q));
    if(!matches.length)add(results,'p','कोई पार्टी नहीं मिली।');
    for(const b of matches)btn(results,(b.name?b.name+' · ':'')+b.venueName+' · '+b.date.split('-').reverse().join('/'),()=>{w.close();open(b,{choose:true})});
   };
   find.oninput=paint;paint();
  };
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
 function open(b,expenseIntent=null){
  if(!owner&&!tasks(b).some(t=>t.uid===uid))return;
  closeBoard();const d=box((b.name?b.name+' · ':'')+b.venueName+' · '+b.date.split('-').reverse().join('-'));
  d.classList.add('prep-page');
  d.setAttribute('aria-label','पार्टी की तैयारी');
  const head=d.firstElementChild,back=head.querySelector('button');
  back.textContent='‹ वापस';head.prepend(back);
  const id=b.id,board=ref('Prep',id),lock=ref('Closing',id);
  const menu=add(d,'details');add(menu,'summary',b.guests+' मेहमान · मेन्यू');add(menu,'div',b.menu||'—').style.whiteSpace='pre-line';
  btn(menu,'खरीद सूची',()=>{
   const w=box('अनुमानित खरीद सूची');add(w,'small','मात्रा हलवाई से पक्की करें।');
   const lines=[];
   for(const [pattern,title,grams] of [["paneer|पनीर", "पनीर", "65"], ["rice|chawal|चावल|राइस|बिरयानी|biryani", "चावल", "55"], ["dal |daal|दाल", "दाल", "35"], ["आलू|aloo|potato", "आलू", "70"], ["पूरी|puri|roti|रोटी|paratha|पराठ", "आटा", "85"], ["naan|नान|भटूर|bhatur", "मैदा", "80"], ["chole|छोले|चना", "चना", "55"], ["noodle|नूडल|चाउमीन", "नूडल्स", "50"], ["soup|सूप", "सूप मिक्स", "10"], ["coffee|कॉफी|tea|चाय", "दूध (लीटर)", "90"], ["दही|raita|रायता|curd", "दही", "70"], ["salad|सलाद", "सलाद की सब्जी", "60"], ["mix veg|मिक्स वेज", "मिक्स सब्जी", "90"], ["gulab jamun|गुलाब जामुन", "गुलाब जामुन (पीस)", "2000"], ["ice cream|आइसक्रीम", "आइसक्रीम (लीटर)", "100"]]){
    let used=false,count=0,group=b.guests;
    for(const line of String(b.menu||'').split('\n')){
     const match=line.match(/([0-9]+)\s+(guests|मेहमान)\s*$/i);
     if(match){group=Number(match[1]);used=false;continue}
     if(!used&&new RegExp(pattern,'i').test(line)){used=true;count+=Number(group)}
    }
    if(count)lines.push(title+(title.includes('(')?'':' (kg)')+' · '+(count*grams/1000).toFixed(2));
   }
   const area=add(w,'textarea');area.rows=10;area.placeholder='अन्य सामान और मात्रा';area.value=lines.join('\n');
   btn(w,'कॉपी करें',async()=>{await navigator.clipboard.writeText(area.value);add(w,'small','कॉपी हो गया')});
  });
  const root=add(d,'div','तैयारी लोड हो रही है…'),opened=new Set([uid]);let ledger,closed,ts,archive=[];
  const bills=f.query(col('Ledger'),f.where('bid','==',id),...(owner?[]:[f.where('who','==',uid)]));
  const off=[watch(board,s=>{ts=Object.values(s.data()?.tasks||{});paint()}),watch(lock,s=>{closed=!!s.data()?.closed;paint()}),watch(bills,s=>{const all=s.docs.map(x=>({...x.data(),id:x.id}));archive=owner?all:agentLedger(all,uid);ledger=archive.filter(x=>!x.void);paint()})];
  closeBoard=()=>{off.forEach(stop=>stop());if(d.open)d.close()};d.onclose=()=>{off.forEach(stop=>stop());d.remove()};
  function sum(rows,k='खर्च'){return rows.reduce((n,r)=>n+(r.kind===k?r.amount:0),0)}
  function paint(){
   if(!ledger||closed===undefined||!ts)return;
   root.replaceChildren();const shown=owner?ts:ts.filter(t=>t.uid===uid);if(!owner&&!shown.length){add(root,'p','इस पार्टी में अब आपका कोई काम नहीं है।');return;}const done=shown.filter(t=>t.state==='done').length;
   const top=add(root,'div','','taskline');const working=shown.filter(t=>t.state==='working').length;
   const stats=add(top,'div','','prep-stats');
   for(const [title,count] of [['बाकी',shown.length-working-done],['जारी',working],['पूरे',done]]){
    const stat=add(stats,'span',title);add(stat,'b',String(count));
   }
   if(!closed)ready(root,b,shown);if(owner&&!closed)btn(top,'＋ काम सौंपें',()=>assign());
   const bar=add(root,'progress');bar.max=shown.length||1;bar.value=done;
   const total=sum(ledger)+(owner?Number(b.cost||0):0);
   const info=add(root,'div','','taskline');
   add(info,'strong',(owner?'खर्च ':'मेरा खर्च ')+rupees(total)+(owner?(closed?' · फाइनल मुनाफा ':' · अभी तक का मुनाफा ')+rupees(b.amount+(b.extras||0)-total):''));
   btn(info,'हिसाब',()=>history());
   if(owner&&!closed){const tools=add(root,'div','','taskline');btn(tools,'＋ खर्च',()=>entry());btn(tools,'पैसा दें',()=>transfer());btn(tools,'वापसी',()=>transfer(true));btn(tools,'उधार चुकाएँ',()=>transfer(false,true));}
   if(!owner&&!closed&&shown.length)btn(info,'＋ अन्य खर्च',()=>entry(shown[0],null,'खर्च',true));
   if(owner)btn(info,closed?'हिसाब Unlock करें':'हिसाब Lock करें',async()=>{if(confirm(closed?'फिर खोलें?':'खर्च, बकाया और एजेंट की रकम जाँच ली?'))await f.setDoc(lock,{closed:!closed,at:stamp(),by:uid})});
   const groups=new Map();
   for(const t of [...shown].sort((a,b)=>Number(b.uid===uid)-Number(a.uid===uid)||Number(a.state==='done')-Number(b.state==='done'))){
    if(!groups.has(t.uid))groups.set(t.uid,[]);groups.get(t.uid).push(t);
   }
   for(const [who,list] of groups){
    const g=add(root,'details');g.open=opened.has(who);g.ontoggle=()=>g.open?opened.add(who):opened.delete(who);
    add(g,'summary',list[0].name+(who===uid?' · मेरे काम':'')+'   '+list.filter(t=>t.state==='done').length+'/'+list.length+' पूरे');
    const allow=owner||uid===who;
    if(allow){
     const rows=who===uid&&owner?ledger.filter(r=>r.who===who):agentLedger(ledger,who),adv=sum(rows,'एडवांस'),bal=adv-rows.reduce((n,r)=>n+(!['बजट','एडवांस'].includes(r.kind)&&!['Owner','उधार'].includes(r.mode)&&r.name!=='Owner'?r.amount:0),0);
     add(g,'small','खर्च '+rupees(sum(rows))+' · एडवांस '+rupees(adv)+(bal<0?' · देना ':' · शेष ')+rupees(Math.abs(bal)));
    }
    for(const t of list){
     const r=add(g,'article','','job31'),done=t.state==='done',working=t.state==='working';
     r.dataset.state=t.state;
     const line=add(r,'div','','job-head');
     add(line,'strong',t.title);add(line,'span',done?'✓ पूरा हुआ':working?'काम जारी':'बाकी');
     const amount=sum(ledger.filter(x=>!incidental(x)&&x.key===t.key));
     add(r,'small','खर्च '+rupees(amount));
     if(owner&&!closed){
      const edit=btn(r,t.note?'✎ नोट बदलें':'＋ नोट लिखें',()=>editTaskNote(t));
      edit.style.cssText='float:right;width:auto;min-height:36px;padding:5px 12px;background:#f8e6e8;color:#83152c;border:0;border-radius:12px;font-size:14px';
     }
     if(t.note)add(r,'p',t.note).style.cssText='clear:both;white-space:pre-wrap;overflow-wrap:anywhere';
     add(r,'div').style.clear='both';
     const log=add(r,'details');add(log,'summary','समय और विवरण');add(log,'small','जिम्मेदारी · '+t.name);
     if(t.assignedAt||t.state==='pending')add(log,'small','सौंपा • '+clock(t.assignedAt||t.at));
     if(t.acceptedAt||working)add(log,'small','स्वीकार • '+clock(t.acceptedAt||t.at));
     add(log,'small','आखिरी बदलाव • '+clock(t.at)+' · '+t.byName+' · संशोधन '+t.rev);
     const actions=add(r,'div','','job-actions');
     if(!closed&&!done){
      if(!working&&who===uid)btn(actions,'स्वीकार',()=>accept(b,[t]));
      if(owner||working)btn(actions,'✓ पूरा करें',()=>review(t,true));
     }
     if(!closed&&owner&&done)btn(actions,'फिर खोलें',()=>review(t,false));
     if(!closed)btn(actions,'＋ खर्च',()=>entry(t));
     btn(actions,closed?'हिसाब देखें':'एडिट / हिसाब',()=>{
      const w=box(t.title+' · '+t.name);
      add(w,'p','कुल खर्च '+rupees(amount));
      if(!closed&&owner&&!done)btn(w,'जिम्मेदारी बदलें',()=>{w.close();return assign(t)});
      if(!closed&&owner&&done)btn(w,'समय सुधारने के लिए फिर खोलें',()=>{w.close();review(t,false)});
      if(!closed&&!done&&(owner||working))btn(w,'समय और नोट भरें · पूरा करें',()=>{w.close();review(t,true)});
      if(!closed&&!owner&&done)add(w,'small','काम दोबारा खोलने या पुरानी रकम सुधारने के लिए Admin से संपर्क करें।');
      if(!closed)btn(w,'छूटा खर्च / बिल जोड़ें',()=>{w.close();entry(t)});
      btn(w,'खर्च और पुराने बिल देखें',()=>{w.close();history(t)});
     });
    }
   }
   // Resolve a shortcut only once, after all fresh assignment, closing and ledger snapshots arrive.
   if(expenseIntent&&d.open){
    const intent=expenseIntent;expenseIntent=null;
    if(closed)return;
    if(owner){entry();return}
    const mine=shown.filter(t=>t.uid===uid&&t.state==='working');
    if(intent.task){
     const match=mine.find(t=>t.key===intent.task);
     if(match)entry(match);
    }else if(mine.length===1)entry(mine[0]);
    else if(mine.length>1){
     const pick=box('खर्च किस काम का है?');
     for(const task of mine)btn(pick,task.title,()=>{
      const latest=ts.find(t=>t.key===task.key&&t.uid===uid&&t.state==='working');
      pick.close();if(!closed&&latest&&d.open)entry(latest);
     });
    }
   }
  }
  function editTaskNote(t){
   const w=box(t.title+' · नोट');
   const prefix=(t.note||'').match(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2} · /)?.[0]||'';
   const input=add(w,'textarea');
   input.rows=4;input.maxLength=200-prefix.length;input.value=(t.note||'').slice(prefix.length);
   input.placeholder='इस काम के लिए निर्देश लिखें';input.setAttribute('aria-label','काम का नोट');
   input.style.cssText='width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:12px;border-radius:12px;border:1px solid #dbcaca';
   add(w,'small','यह नोट टीम को दिखेगा। ग्राहक की निजी जानकारी न लिखें।');
   btn(w,'नोट सेव करें',async()=>{
    const value=prefix+input.value.trim();
    if(value!==(t.note||''))await update(t,null,null,value);
    w.close();
   });
   input.focus();
  }
  function review(t,finish){
   const w=box(t.title+' · '+(finish?'पूरा करें':'फिर खोलें'));
   add(w,'p',t.name+' · '+(finish?'जाँचकर सेव करें':'काम फिर बाकी दिखेगा। खर्च और बिल सुरक्षित रहेंगे।'));
   const when=finish?field(add(w,'label','काम पूरा होने का समय (भारत)'),'समय','datetime-local'):null;
   const now=()=>new Date(Date.now()+19800000).toISOString().slice(0,16);
   if(when)when.value=now();
   const note=field(add(w,'label','नोट (वैकल्पिक)'),'काम का विवरण');
   note.value=(t.note||'').replace(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2} · /,'');
   add(w,'small','यह नोट टीम को दिखेगा। ग्राहक की निजी जानकारी न लिखें।');
   btn(w,finish?'पूरा होने की पुष्टि करें':'दोबारा खोलें',async()=>{
    if(when&&(!when.value||when.value>now()))throw Error('सही समय चुनें');
    const memo=(when?when.value.replace('T',' ')+' · ':'')+note.value.trim();
    if(memo.length>200)throw Error('नोट छोटा करें');
    await update(t,finish,null,memo);w.close();
   });
  }
  async function update(t,finish,expense,memo){
   await f.runTransaction(db,async tx=>{
    if((await tx.get(lock)).data()?.closed)throw Error('पार्टी बंद है');
    if(t){
     const old=(await tx.get(board)).data()?.tasks[t.key];
     if(!old||old.uid!==t.uid||old.rev!==t.rev)throw Error('काम बदल गया है। दोबारा खोलें।');
     if(owner&&finish==null&&memo!=null&&!expense){
      if(memo.length>200)throw Error('नोट छोटा करें');
      tx.update(board,{['tasks.'+t.key]:{...old,note:memo,rev:old.rev+1,by:uid,byName:name,at:stamp()},last:t.key});
     }
     if(finish!=null)tx.update(board,{['tasks.'+t.key]:{...old,note:memo??old.note,rev:old.rev+1,...(!finish?{acceptedAt:null,assignedAt:stamp()}:{}),state:finish?'done':'pending',by:uid,byName:name,at:stamp()},last:t.key});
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
  async function transfer(back=false,debt=false){
   const people=(await team()).filter(x=>x.id!==uid);if(!alive||!d.open)return;
   const w=box('एजेंट चुनें');for(const p of people)btn(w,p.name,()=>{w.close();entry(null,p,debt?'उधार चुकाया':back?'वापसी':'एडवांस')});
  }
  async function attach(r,file){
   const bytes=await jpeg(file);
   await f.setDoc(f.doc(ref('Ledger',r.id),'receipts','bill'),{image:f.Bytes.fromUint8Array(bytes),at:stamp(),sender:uid});
  }
  function entry(t,person,kind='खर्च',other=false){
   const w=box(other?'अन्य खर्च':(t?.title||person?.name||'पार्टी')+' · '+kind);
   w.classList.add('expense-entry');
   add(w,'small',(b.name||b.venueName)+' · '+b.date.split('-').reverse().join('/'));
   if(owner&&!person)add(w,'small','ऑफिस का खर्च · एजेंट के हिसाब से नहीं कटेगा।');
   const amount=field(w,'रकम ₹','number');amount.inputMode='numeric';amount.focus();
   const title=!t&&!person?field(w,'काम का नाम'):null;
   const mode=add(w,'select');mode.setAttribute('aria-label','भुगतान का तरीका');
   for(const m of person?['कैश','ऑनलाइन']:[...(owner?['Owner']:[]),'कैश','ऑनलाइन','उधार'])add(mode,'option',m==='Owner'?'ऑफिस':m).value=m;
   const note=field(w,other?'खर्च का नाम':'विवरण (वैकल्पिक)');note.maxLength=other?120:200;
   const photo=person?null:field(add(w,'label','बिल फोटो (वैकल्पिक)'),'फोटो','file');if(photo)photo.accept='image/*';
   const done=!other&&t&&t.state!=='done'&&(owner||t.state==='working')?check(w,'काम भी पूरा हुआ'):null;
   const row=f.doc(col('Ledger'));
   btn(w,'सेव करें',async()=>{
    const n=Number(amount.value),label=t?.title||title?.value.trim()||'';
    if(!Number.isSafeInteger(n)||n<1||n>100000000)throw Error('सही रकम भरें');
    if(!person&&(!label||label.length>80))throw Error('काम का नाम भरें (80 अक्षर तक)');
    if(other&&!note.value.trim())throw Error('खर्च का नाम लिखें');const file=photo?.files[0];
    await update(t,done?.checked?true:null,{ref:row,data:{bid:id,key:t?.key||'',title:person?kind:label,who:person?.id||uid,name:person?.name||name,actor:uid,author:name,kind,mode:mode.value,amount:n,note:(other?'[अन्य] ':'')+note.value.trim(),at:stamp(),photo:!!file,void:false}});
    w.close();
    if(file)try{await attach(row,file)}catch{alert('रकम सेव है। हिसाब में बिल फिर जोड़ें।')}
   });
  }
  function correct(r){
   const w=box('खर्च सुधारें · '+r.title);
   add(w,'p',r.name+' · पहले '+rupees(r.amount));
   const amt=field(add(w,'label','सही रकम ₹'),'सही रकम','number');amt.value=r.amount;
   const mode=add(add(w,'label','भुगतान का तरीका'),'select');
   for(const m of ['Owner','कैश','ऑनलाइन','उधार'])add(mode,'option',m==='Owner'?'ऑफिस':m).value=m;
   mode.value=r.mode;
   const note=field(add(w,'label','विवरण'),'विवरण');note.value=r.note||'';note.maxLength=200;
   const file=field(add(w,'label','नया बिल (वैकल्पिक)'),'बिल','file');file.accept='image/*';
   add(w,'small','पुरानी एंट्री और उसका बिल हिस्ट्री में रहेंगे। केवल सही खर्च जुड़ेगा।');
   const next=f.doc(col('Ledger')),old=ref('Ledger',r.id);
   btn(w,'सुधार सेव करें',async()=>{
    const n=Number(amt.value),memo=note.value.trim(),photo=file.files[0];
    if(!Number.isSafeInteger(n)||n<1||n>100000000||!mode.value)throw Error('रकम और तरीका जाँचें');
    if(incidental(r)!==incidental({note:memo}))throw Error('अन्य खर्च का प्रकार नहीं बदल सकते');
    if(!photo&&r.amount===n&&r.mode===mode.value&&r.note===memo){w.close();return}
    await f.runTransaction(db,async tx=>{
     const current=(await tx.get(old)).data();
     if(!current||current.void||!owner||current.kind!=='खर्च'||current.bid!==id||current.amount!==r.amount||(await tx.get(lock)).data()?.closed)throw Error('हिसाब बदल गया या बंद है।');
     tx.update(old,{void:true,voidAt:stamp(),voidBy:uid});
     tx.set(next,{...current,...(mode.value==='Owner'?{who:uid,name}:{}),void:false,amount:n,mode:mode.value,note:memo,actor:uid,author:name,photo:!!photo,at:stamp()});
    });
    w.close();if(photo)try{await attach(next,photo)}catch{alert('रकम सेव है। हिसाब में बिल फिर जोड़ें।')}
   });
  }
  function history(t){
   const w=box(t?.title||'पार्टी का हिसाब');
   for(const r of archive.filter(x=>!t||(!incidental(x)&&t.key===x.key)).sort((a,b)=>b.at?.seconds-a.at?.seconds)){
    const line=add(w,'div','','taskline');const text=add(line,'div',(incidental(r)?'अन्य खर्च':r.title)+' · '+r.kind+' '+rupees(r.amount));
    if(r.void)add(text,'small','रद्द · कुल में शामिल नहीं · '+clock(r.voidAt)+' · Admin');
    if(!closed&&owner&&!r.void&&r.kind==='खर्च')btn(line,'खर्च सुधारें',()=>{w.close();correct(r)});
    add(text,'small',(officeExpense(r)?'ऑफिस':r.name)+' · '+r.mode+' · दर्ज '+r.author+' · '+(r.at?.toDate().toLocaleString('hi-IN')||'')+' '+r.note);
    if(r.photo&&(owner||(!r.void&&r.actor===uid)))btn(line,'बिल',async()=>{
     const snap=await f.getDocFromServer(f.doc(ref('Ledger',r.id),'receipts','bill'));
     if(!alive||!w.open)return;
     if(snap.exists()){
      const view=box('बिल फोटो');add(view,'img').src='data:image/jpeg;base64,'+snap.data().image.toBase64();
     }else if(!r.void&&r.actor===uid){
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
  const notifying=new Set(),voiceKeys=[];
  for(const b of partyList({briefs,bookings:bookings(),boards,uid,owner})){
   if(closedIds.has(b.id)||!active(b))continue;
   const pending=tasks(b).filter(t=>t.state==='pending'&&(owner?t.uid!==uid&&age(t)>=900000:t.uid===uid));
   if(!pending.length)continue;
   notifying.add(b.id);
   voiceKeys.push(...pending.map(t=>b.id+":"+t.key+":"+t.rev));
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
  for(const [id,val] of reminders)if(!notifying.has(id)){val.notice?.close();reminders.delete(id)}
  if(prepReady&&closingReady)onPending?.(voiceKeys);
 }
 stops.push(()=>{for(const v of reminders.values())v.notice?.close()});
 let lastMinute=Math.floor(Date.now()/60000);
 const ticker=setInterval(()=>{remind();const now=Math.floor(Date.now()/60000);if(alive&&now!==lastMinute){lastMinute=now;if(owner&&Object.values(boards).some(b=>Object.values(b.tasks||{}).some(t=>t.state==='pending')))cards()}},15000);
 stops.push(()=>clearInterval(ticker),watch(col('Closing'),s=>{closedIds=new Set(s.docs.filter(d=>d.data().closed).map(d=>d.id));closingReady=true;cards();remind();onCosts?.()},()=>{closingReady=false;onPending?.([]);onCosts?.()}));
 stops.push(watch(col('Brief'),s=>{briefs=s.docs.map(d=>({...d.data(),id:d.id}));cards()}));
 stops.push(watch(col('Prep'),s=>{boards=Object.fromEntries(s.docs.map(d=>[d.id,d.data()]));prepReady=true;prepError=false;cards();remind();onCosts?.()},()=>{prepReady=false;prepError=true;onPending?.([]);cards()}));cards();
 if(f.where)stops.push(watch(owner?col('Ledger'):f.query(col('Ledger'),f.where('who','==',uid)),s=>{const all=s.docs.map(d=>d.data());accounts=owner?all:agentLedger(all,uid);ledgerReady=true;ledgerError=false;cards();onCosts?.()},()=>{ledgerReady=false;ledgerError=true;accounts=[];cards();onCosts?.()}));
 const click=e=>{const id=e.target.closest('[data-work]')?.dataset.work,b=bookings().find(x=>x.id===id);if(b&&alive)open(b)};
 document.addEventListener('click',click);
 const cleanup=()=>{alive=false;document.removeEventListener('click',click);stops.forEach(stop=>stop());closeBoard();document.querySelectorAll('dialog.work20').forEach(w=>w.remove());home.replaceChildren();records?.replaceChildren();metrics?.replaceChildren();walletRoot?.replaceChildren();toolsRoot?.replaceChildren();if(expenseButton)expenseButton.onclick=null};if(owner)cleanup.costs=id=>{
  if(!alive||!ledgerReady)return {error:ledgerError};
  const party=accounts.filter(r=>r.bid===id&&!r.void);
  const items=party.filter(r=>r.kind==='खर्च');
  const jobs=Object.values(boards[id]?.tasks||{});
  const people=new Map();
  for(const job of jobs)if(job.uid!==uid)people.set(job.uid,job.name);
  for(const r of party)if(r.who&&r.who!==uid&&r.name!=='Owner'&&!officeExpense(r))people.set(r.who,r.name);
  const agents=Array.from(people,([person,name])=>({name,...cash(agentLedger(party,person))}));
  const pending=prepReady?jobs.filter(job=>job.state!=='done').length:null;
  return {ready:true,items,agents,pending,closingReady,spent:cash(items).spent,closed:closingReady&&closedIds.has(id)};
 };
 cleanup.refresh=cards;cleanup.canWork=id=>alive&&(owner||tasks({id}).some(t=>t.uid===uid));return cleanup;
}


import {booked} from './events-model.mjs?v=8';
export function venueMonth(field,state){
 let month,dialog;
 function paint(){
  const {venue,slots,ready,closed}=state();
  if(!venue){dialog.close();return}
  dialog.replaceChildren();
  const title=document.createElement('strong');title.textContent=venue.name;dialog.append(title);
  function button(parent,label,click,bg='#fff1e8',color='#801636'){
   const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=click;
   b.style.cssText='width:100%;min-width:0;min-height:44px;padding:3px 0;white-space:pre-line;border:0;border-radius:9px;font:bold 12px/1.4 system-ui;background:'+bg+';color:'+color;parent.append(b);return b
  }
  const nav=document.createElement('div');nav.style.cssText='display:grid;grid-template-columns:44px 1fr 44px;align-items:center;text-align:center;margin:12px 0';dialog.append(nav);
  const move=n=>{month.setMonth(month.getMonth()+n);paint()};
  button(nav,'‹',()=>move(-1));const heading=document.createElement('b');heading.textContent=month.toLocaleDateString('hi-IN',{year:'numeric',month:'long'});nav.append(heading);button(nav,'›',()=>move(1));
  const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;text-align:center;margin-bottom:12px;font:13px system-ui';dialog.append(grid);
  if(!ready||!venue.ready){grid.style.display='block';grid.textContent='अभी उपलब्धता नहीं मिली। कनेक्शन जाँचें।'}
  else{
   for(const d of ['रवि','सोम','मंगल','बुध','गुरु','शुक्र','शनि']){const x=document.createElement('span');x.textContent=d;grid.append(x)}
   const y=month.getFullYear(),m=month.getMonth()+1;
   for(let i=0;i<month.getDay();i++)grid.append(document.createElement('span'));
   for(let i=1;i<=new Date(y,m,0).getDate();i++){
    const day=[y,String(m).padStart(2,'0'),String(i).padStart(2,'0')].join('-'),busy=booked(slots,venue.id,day,'full'),blocked=closed?.includes(day);
    const b=button(grid,i+'\n'+(busy?'BOOK':blocked?'':'FREE'),()=>{const s=state();if(!s.ready||s.venue?.id!==venue.id||booked(s.slots,venue.id,day,'full')||s.closed?.includes(day))return paint();field.value=day;dialog.close();for(const name of ['input','change'])field.dispatchEvent(new Event(name,{bubbles:true}))},busy?'#ffe0e2':'#daf5e6',busy?'#991c31':'#13583a');
    b.disabled=busy||blocked||day<field.min;if(blocked||day<field.min)b.style.opacity='.42';if(day===field.value)b.style.outline='2px solid #9a6522'
   }
  }
  button(dialog,'बंद करें',()=>dialog.close())
 }
 function show(e){
  if(!state().venue)return;
  e.preventDefault();if(dialog?.open)return;
  dialog=document.createElement('dialog');dialog.setAttribute('aria-label','वेन्यू की उपलब्धता');dialog.style.cssText='box-sizing:border-box;width:min(96vw,420px);max-width:96vw;padding:14px;border:0;border-radius:20px;color:#41182a;background:#fffdfa;margin:auto;max-height:90dvh;overflow:auto';document.body.append(dialog);dialog.onclose=e=>e.target.remove();
  const [y,m]=(field.value||field.min).split('-').map(Number);month=new Date(y,m-1,1);paint();dialog.showModal()
 }
 field.addEventListener('click',show);field.addEventListener('keydown',e=>{if(['Enter',' ','ArrowDown'].includes(e.key))show(e)});
 return ()=>{const active=!!state().venue;field.type=active?'text':'date';field.readOnly=active;if(dialog?.open)paint()}
}

// A shared mobile-first navigation for the event and catering administration pages.
const icons={
 home:'M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z',
 booking:'M12 5v14M5 12h14',
 calendar:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M8 15h1m6 0h1',
 records:'M8 4H5v17h14V4h-3M9 4V2h6v4H9zM8 11h8m-8 5h8',
 more:'M4 6h16M4 12h16M4 18h16',
 venues:'M3 21h18M5 21V9l7-6 7 6v12M9 21v-7h6v7',
 extras:'M4 5h16v14H4zM8 9h8m-8 4h8m-8 4h4',
 quote:'M3 5v5a3 3 0 0 0 6 0V5M6 5v16m12-16c-3 0-5 4-5 8h5m0-8v16',
 catering:'M3 5v5a3 3 0 0 0 6 0V5M6 5v16m12-16c-3 0-5 4-5 8h5m0-8v16',
 team:'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M13 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0zm6 14v-2a4 4 0 0 0-3-4m0-11a3 3 0 0 1 0 6',
 settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm-2-5h4l.5 3 2 .9 2.5-1.5 2 3.4-2 2.2v2l2 2.2-2 3.4-2.5-1.5-2 .9-.5 3h-4l-.5-3-2-.9L5 18.6l-2-3.4 2-2.2v-2L3 8.8l2-3.4 2.5 1.5 2-.9z'
};
const primary=[['home','Home'],['booking','Booking'],['calendar','Calendar'],['records','Records']];
const extra=[['venues','Venues'],['catering','Catering'],['team','Team'],['settings','Settings']];
const svg=key=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[key]+'"/></svg>';
function button(key,label,type='app-nav-button'){
 return '<button type="button" class="'+type+(key==='booking'?' app-nav-book':'')+'" data-nav-target="'+key+'" '+(key==='more'?'aria-haspopup="dialog" aria-expanded="false"':'')+'>'+svg(key)+'<span>'+label+'</span></button>';
}
export function mountEventNavigation(root,{owner,onNavigate,current='home',quotes=false}){
 if(!root)return {setCurrent(){}};
 const tabs=quotes&&!owner?[...primary.slice(0,2),['quote','Catering'],...primary.slice(2)]:primary;
 const options=quotes&&owner?[['quote','Catering Quote'],['extras','Service Rates'],...extra]:extra;
 root.innerHTML='<nav class="app-bottom-nav" aria-label="Main navigation">'+tabs.map(x=>button(...x)).join('')+(owner?button('more','More'):'')+'</nav>'+(owner?'<dialog class="app-more-sheet" aria-labelledby="appMoreTitle"><div class="app-more-header"><h2 id="appMoreTitle">More</h2><button type="button" class="app-more-close" aria-label="Close menu">×</button></div><div class="app-more-grid">'+options.map(x=>button(...x,'app-more-option')).join('')+'</div></dialog>':'');
 if(quotes){
  const labels={home:'होम',booking:'बुकिंग',calendar:'कैलेंडर',records:'सूची',quote:'कोटेशन',more:'और',extras:'सर्विस रेट',venues:'जगहें',catering:'कैटरिंग',team:'टीम',settings:'सेटिंग'};
  for(const item of root.querySelectorAll('[data-nav-target]'))item.querySelector('span').textContent=labels[item.dataset.navTarget];
  if(owner)root.querySelector('h2').textContent='अन्य काम';
 }
 const sheet=root.querySelector('.app-more-sheet'),more=root.querySelector('[data-nav-target="more"]');
 function setCurrent(page){
  root.querySelectorAll('[data-nav-target]').forEach(b=>{
   const key=b.dataset.navTarget,active=key===page||(key==='more'&&options.some(x=>x[0]===page));
   b.classList.toggle('app-active',active);
   if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
 }
 function close(){if(sheet?.open)sheet.close()}
 sheet?.addEventListener('close',()=>{more?.setAttribute('aria-expanded','false');more?.focus()});
 sheet?.addEventListener('click',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
 root.onclick=e=>{
  if(e.target.closest('.app-more-close')){close();return}
  const b=e.target.closest('[data-nav-target]');if(!b)return;
  const key=b.dataset.navTarget;
  if(key==='more'){if(sheet?.open)close();else{sheet?.showModal();more.setAttribute('aria-expanded','true')}return}
  if(!owner&&!tabs.some(x=>x[0]===key))return;
  close();onNavigate(key);
 };
 root.hidden=false;setCurrent(current);
 return {setCurrent};
}

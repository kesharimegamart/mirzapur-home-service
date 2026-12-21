import {VENUES,escape,money,safeMedia,rateReady} from './events-model.mjs?v=5';
const el=document.getElementById('venueCards');
function render(items){el.innerHTML=items.filter(v=>v.active).map(v=>{const m=v.media?.find(x=>x.kind==='image'&&safeMedia(x.url));const prices=[rateReady(v,'venue')?money(v.venuePrice)+' Venue Only':'',rateReady(v,'complete')?'+'+money(v.platePrice)+'/guest with Catering':''].filter(Boolean);return '<article class="card venue-card '+(m?'':'no-photo')+'">'+(m?'<img class="photo" src="'+escape(m.url)+'" alt="'+escape(v.name)+'" loading="lazy">':'')+'<div class="body"><h3>'+escape(v.name)+'</h3><p>'+escape(v.address)+'</p><p class="rate">'+(prices.join(' · ')||'Rate on request')+'</p><a class="button" href="event-booking.html?venue='+encodeURIComponent(v.id)+'">View Venue</a></div></article>'}).join('')||'<p>No venues available.</p>'}
render(VENUES);
try{
 const {db}=await import('./firebase-config.js');const f=await import('https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js');
 const [vs,cfg]=await Promise.allSettled([f.getDocsFromServer(f.query(f.collection(db,'eventVenues'),f.where('active','==',true))),f.getDocFromServer(f.doc(db,'businessSettings','public'))]);
 if(vs.status==='fulfilled')render(vs.value.docs.map(d=>({...d.data(),id:d.id})));
 const c=cfg.status==='fulfilled'?cfg.value.data():null;if(c?.whatsappEnabled&&/^[1-9]\d{7,14}$/.test(c.serviceWhatsApp)){const a=document.getElementById('waLink');a.href='https://wa.me/'+c.serviceWhatsApp;a.hidden=false}
}catch(e){console.warn('Venue catalogue not yet available',e.code)}


const mobileNav=document.querySelector('.mobile-nav');mobileNav?.addEventListener('click',e=>{if(e.target.closest('a'))mobileNav.open=false});

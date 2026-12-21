import {VENUES,escape,money,safeMedia,rateReady} from './events-model.mjs?v=5';
const el=document.getElementById('venueCards');
const Ecap=n=>escape(Number(n).toLocaleString('en-IN'));
function render(items){el.innerHTML=items.filter(v=>v.active).map(v=>{const m=v.media?.find(x=>x.kind==='image'&&safeMedia(x.url));const rent=rateReady(v,'venue')?money(v.venuePrice):'On request';return '<article class="card venue-card '+(m?'':'no-photo')+'">'+(m?'<img class="photo" src="'+escape(m.url)+'" alt="'+escape(v.name)+'" loading="lazy">':'')+'<div class="body"><h3>'+escape(v.name)+'</h3><p class="venue-address">'+escape(v.address)+'</p><p class="rate">'+rent+' <small>Venue Only</small></p>'+(v.capacity>0?'<p class="venue-capacity">Up to '+Ecap(v.capacity)+' guests</p>':'')+'<div class="venue-actions"><a class="button" href="event-booking.html?venue='+encodeURIComponent(v.id)+'">View Venue</a><a class="button secondary" href="catering.html?venue='+encodeURIComponent(v.id)+'">With Catering</a></div></div></article>'}).join('')||'<p>No venues available.</p>'}
if(!el.querySelector('.venue-card'))render(VENUES);
const mobileNav=document.querySelector('.mobile-nav');mobileNav?.addEventListener('click',e=>{if(e.target.closest('a'))mobileNav.open=false});

// Keep the current section clear on the bottom navigation.
function highlightNav(){const venue=location.hash==='#venues';document.querySelectorAll('.mobile-bottom a').forEach((a,i)=>{if((i===0&&!venue)||(i===1&&venue))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}window.addEventListener('hashchange',highlightNav);highlightNav();

try{
 const {db}=await import('./firebase-config.js');const f=await import('https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js');
 // A delayed settings read must not hold up fresh venue details.
 await Promise.allSettled([
   f.getDocsFromServer(f.query(f.collection(db,'eventVenues'),f.where('active','==',true))).then(vs=>render(vs.docs.map(d=>({...d.data(),id:d.id})))),
   f.getDocFromServer(f.doc(db,'businessSettings','public')).then(cfg=>{const c=cfg.data();if(c?.whatsappEnabled&&/^[1-9]\d{7,14}$/.test(c.serviceWhatsApp)){const a=document.getElementById('waLink');a.href='https://wa.me/'+c.serviceWhatsApp;a.hidden=false}})
 ]);
}catch(e){console.warn('Venue catalogue not yet available',e.code)}



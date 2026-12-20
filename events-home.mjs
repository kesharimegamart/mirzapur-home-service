import {VENUES,escape,money,safeMedia} from './events-model.mjs';
const el=document.getElementById('venueCards');
function render(items){el.innerHTML=items.filter(v=>v.active).map(v=>{const m=v.media?.find(x=>x.kind==='image'&&safeMedia(x.url));return '<article class="card">'+(m?'<img class="photo" src="'+escape(m.url)+'" alt="'+escape(v.name)+'" loading="lazy">':'<div class="placeholder">Venue gallery • enquiry for photos</div>')+'<div class="body"><h3>'+escape(v.name)+'</h3><p>'+escape(v.address)+'</p><p>'+ (v.ready?'Venue '+money(v.venuePrice)+' · '+money(v.platePrice)+'/plate':'रेट और उपलब्धता की पुष्टि करें')+'</p><a class="button" href="event-booking.html?venue='+encodeURIComponent(v.id)+'">Venue देखें</a></div></article>'}).join('')||'<p>अभी कोई Venue प्रकाशित नहीं है।</p>'}
render(VENUES);
try{
 const {db}=await import('./firebase-config.js');const f=await import('https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js');
 const [vs,cfg]=await Promise.allSettled([f.getDocsFromServer(f.query(f.collection(db,'eventVenues'),f.where('active','==',true))),f.getDocFromServer(f.doc(db,'businessSettings','public'))]);
 if(vs.status==='fulfilled')render(vs.value.docs.map(d=>({...d.data(),id:d.id})));
 const c=cfg.status==='fulfilled'?cfg.value.data():null;if(c?.whatsappEnabled&&/^[1-9]\d{7,14}$/.test(c.serviceWhatsApp)){const a=document.getElementById('waLink');a.href='https://wa.me/'+c.serviceWhatsApp;a.hidden=false}
}catch(e){console.warn('Venue catalogue not yet available',e.code)}

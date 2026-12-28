import {db} from './firebase-config.js';
import {collection,doc,query,where,getDocsFromServer,getDocFromServer} from 'https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js';
import {COLLECTION,publicPackages,packageEnquiry} from './home-package-model.mjs?v=1';
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=text;return x;};
const planIds=new Set(['monthly','quarterly','halfyearly','yearly']);
const money=n=>'₹'+n.toLocaleString('en-IN');
let contact='918810916070';
function renderMembership(plans){
 const root=$('deliveryPlans');root.replaceChildren();
 for(const p of Array.isArray(plans)?plans:[]){
  if(!planIds.has(p.id)||typeof p.name!=='string'||!Number.isInteger(p.price)||p.price<1||!Number.isInteger(p.days)||p.days<1||!Number.isInteger(p.services)||p.services<1)continue;
  const card=el('article','hs-plan');card.append(el('h3','',p.name),el('strong','',money(p.price)),el('p','',p.days+' दिन · '+p.services+' सर्विस'));
  const a=el('a','','Select Plan');a.href='register.html?plan='+encodeURIComponent(p.id);card.append(a);root.append(card);
 }
 $('deliveryStatus').textContent=root.children.length?'':'मौजूदा प्लान देखने के लिए View Plans चुनें।';
}
function renderPackages(docs){
 const packages=publicPackages(docs),root=$('customPackageList');root.replaceChildren();
 for(const p of packages){
  const card=el('article','hs-package');card.append(el('h3','',p.name),el('div','package-price',money(p.price)),el('div','package-duration',p.validityDays+' दिन'));
  const ul=el('ul');for(const i of p.items)ul.append(el('li','',i.name+' · '+i.quantity+' · '+i.day));
  const link=el('a','hs-button','पूछताछ करें');link.href='https://wa.me/'+contact+'?text='+encodeURIComponent(packageEnquiry(p));
  card.append(ul,link);root.append(card);
 }
 $('customPackages').hidden=!packages.length;
}
const settings=getDocFromServer(doc(db,'businessSettings','public')).then(s=>{
 const d=s.data()||{};if(d.whatsappEnabled&&/^[1-9]\d{7,14}$/.test(d.serviceWhatsApp))contact=d.serviceWhatsApp;
 renderMembership(d.plans);
}).catch(()=>{$('deliveryStatus').textContent='प्लान देखने के लिए View Plans चुनें।';});
const catalog=getDocsFromServer(query(collection(db,COLLECTION),where('active','==',true))).then(s=>s.docs.map(d=>({id:d.id,...d.data()}))).catch(()=>[]);
const [,packages]=await Promise.all([settings,catalog]);renderPackages(packages);

import {contractQuote, flatQuote, money, dateLabel, day, paise, PRICING_VERSION} from './emi-model.mjs?v=emi4';

// Registered seller details supplied by the proprietor; used only in the agreement print.
export const AGREEMENT_SELLER=Object.freeze({
 brand:'MIRZAPUR HOME SERVICE',
 firm:'M/S KESHARI WHOLESALE',
 proprietor:'VINAY KUMAR KESHARI',
 gstin:'09BUAPK6065L1Z9',
 address:'00, JUGUL SONAR KI GALI, Bharuhana, Mirzapur, Uttar Pradesh, 231001',
 website:'gomirzapurhomeservice.com'
});
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const blank='________________';
const txt=(v,max=120)=>String(v??'').trim().slice(0,max);
export const isoDay=d=>new Date(d*86400000).toISOString().slice(0,10);
const readDate=(v,label,required=false)=>{const s=txt(v,10);if(!s&&!required)return '';const d=Date.parse(s+'T00:00:00Z')/86400000;if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isSafeInteger(d)||isoDay(d)!==s)throw Error(label+' सही भरें।');return dateLabel(d);};
export function deliveryAddress(c){const a=c?.deliveryAddress;if(typeof a==='string')return txt(a,500);if(a&&typeof a==='object')return txt([a.house,a.area,a.address,a.landmark,a.pin].filter(Boolean).join(', '),500);return txt(c?.address||c?.area,500);}
export function agreementCode(id){return 'MHS-A-'+String(id||'').replace(/[^a-zA-Z0-9]/g,'').slice(0,12).toUpperCase();}
export async function deliveryAccountId(uid,token){const buffer=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(uid+':'+token));return Array.from(new Uint8Array(buffer),b=>b.toString(16).padStart(2,'0')).join('');}
export function agreementData(a,details={},opts={}){
 const q=contractQuote(a),isNew=opts.isNew===true,created=day(),start=a.startDay;
 if(!Number.isSafeInteger(start))throw Error('पहली किस्त की तारीख सही भरें।');
 if(isNew&&(start<created||start>created+30))throw Error('पहली किस्त आज से अगले 30 दिन के बीच रखें।');
 if(!a.id||!txt(a.customerName)||!txt(a.productName))throw Error('ग्राहक और सामान की जानकारी भरें।');
 if(isNew&&!txt(a.address))throw Error('ग्राहक का पूरा डिलीवरी पता भरें।');
 if(isNew&&!/^(?:\+?91[- ]?)?[6-9]\d{9}$/.test(txt(a.customerMobile).replace(/\s/g,'')))throw Error('ग्राहक की ID में सही मोबाइल नंबर दर्ज करें।');
 const count=q.count??a.days;
 const currentRate=a.pricingVersion===PRICING_VERSION&&(()=>{try{return flatQuote(a.cashPrice,a.days,a.advance).total===a.total;}catch{return false;}})();
 const chequeNumber=txt(details.chequeNumber,24),chequeBank=txt(details.chequeBank,70),raw=txt(details.chequeAmount,20);
 const chequeAmount=raw?paise(raw):null;
 if(chequeAmount!==null&&chequeAmount<=0)throw Error('चेक की राशि सही भरें।');
 if(isNew&&chequeAmount!==null&&chequeAmount>q.remaining)throw Error('चेक की राशि मूल शेष देय रकम से अधिक नहीं हो सकती।');
 const agreementDate=readDate(details.agreementDate||(isNew?isoDay(created):''),'समझौता दिनांक',isNew)||'मूल प्रति देखें';
 const billDate=readDate(details.billDate,'बिल दिनांक');
 const chequeDate=readDate(details.chequeDate,'चेक दिनांक');
 return {
  code:agreementCode(a.id),agreementDate,customerCode:txt(opts.customerCode,30),customerName:txt(a.customerName,100),mobile:txt(a.customerMobile,30),address:txt(a.address,500),product:txt(a.productName,100),serial:txt(a.serial,100),
  billNo:txt(details.billNo,60),billDate,chequeBank,chequeNumber,chequeAmount,chequeDate,warranty:txt(details.warranty,120),
  method:details.method==='upi'?'UPI':details.method==='cash'?'नकद':'दर्ज रिकॉर्ड अनुसार',
  first:dateLabel(start),lastDay:dateLabel(start+count-1),days:a.days,months:a.days/30,cash:a.cashPrice,advance:a.advance,extra:a.total-a.cashPrice,total:a.total,remaining:q.remaining,regular:q.regular,last:q.last,count,
  isNew,currentRate,docs:{identity:!!a.docs?.identity,cheque:!!a.docs?.cheque,photos:!!a.docs?.photos},delivered:!!details.delivered
 };
}
const line=(label,value,cls='')=>'<div class="agr-cell '+cls+'"><span>'+h(label)+'</span><b>'+h(value===''||value==null?blank:value)+'</b></div>';
const check=(label,checked)=>'<span><b class="agr-check">'+(checked?'✓':'□')+'</b> '+h(label)+'</span>';
export function agreementMarkup(d){
 const s=AGREEMENT_SELLER;
 const pricing=d.currentRate?'नकद कीमत का न्यूनतम 20% एडवांस; शेष नकद कीमत पर चुनी अवधि के लिए 3% प्रति माह फ्लैट अतिरिक्त शुल्क।':'किस्त, एडवांस और कुल कीमत ऊपर दर्ज मूल समझौते के अनुसार हैं।';
 const ownership=d.isNew?'पूरा भुगतान होने पर सामान का स्वामित्व ग्राहक को हस्तांतरित होगा।':'पूर्व हस्ताक्षरित समझौते की स्वामित्व संबंधी शर्तें यथावत रहेंगी।';
 return '<article class="agr-doc"><header class="agr-head"><h1>'+h(s.brand)+'</h1><p><b>'+h(s.firm)+'</b> · Proprietor: '+h(s.proprietor)+'<br>GSTIN: '+h(s.gstin)+'<br>'+h(s.address)+'</p><h2>किस्तों पर सामान बिक्री समझौता'+(d.isNew?'':' · खाते की प्रति')+'</h2></header><div class="agr-meta"><span>समझौता नं. <b>'+h(d.code)+'</b></span><span>समझौता दिनांक <b>'+h(d.agreementDate)+'</b></span></div>'+(d.isNew?'':'<p>प्रति प्रिंट की तारीख '+h(dateLabel(day()))+'</p>')
 +'<h3>ग्राहक और सामान</h3><div class="agr-grid">'+line('ग्राहक का नाम',d.customerName)+line('ग्राहक ID / मोबाइल',[d.customerCode,d.mobile].filter(Boolean).join(' · '))+line('डिलीवरी पता',d.address,'full')+line('सामान / मॉडल',d.product+(d.serial?' · '+d.serial:''))+line('बिक्री बिल नं. / दिनांक',[d.billNo,d.billDate].filter(Boolean).join(' · '))+'</div>'
 +'<h3>किस्त का पूरा हिसाब</h3><div class="agr-grid">'+line(d.isNew?'नकद कीमत (GST सहित)':'दर्ज नकद कीमत',money(d.cash))+line('एडवांस / माध्यम',money(d.advance)+' · '+d.method)+line('अवधि',d.months+' माह')+line('अतिरिक्त शुल्क',money(d.extra))+line(d.isNew?'कुल कीमत (GST सहित)':'दर्ज कुल कीमत',money(d.total),'important')+line('एडवांस के बाद कुल देय',money(d.remaining),'important')+line('रोज की किस्त',money(d.regular),'important')+line('कुल किस्तें / अंतिम किस्त',d.count+' / '+money(d.last))+line('पहली किस्त',d.first)+line('अंतिम किस्त की तारीख',d.lastDay)+'</div>'
 +'<h3>दस्तावेज व सिक्योरिटी चेक</h3><div class="agr-checks">'+check('मास्क्ड आधार / अन्य मान्य ID',d.docs.identity)+check('दो फोटो',d.docs.photos)+check('भरा हुआ चेक',d.docs.cheque)+'</div><div class="agr-grid">'+line('बैंक / चेक नंबर',[d.chequeBank,d.chequeNumber].filter(Boolean).join(' · '))+line('चेक राशि / दिनांक',[d.chequeAmount===null?'':money(d.chequeAmount),d.chequeDate].filter(Boolean).join(' · '))+'</div><div class="agr-checks">'+check('सामान व बिक्री बिल प्राप्त',d.delivered)+'</div>'
 +'<h3>नियम एवं शर्तें</h3><ol class="agr-terms"><li><b>बिक्री:</b> यह वास्तविक सामान की किस्तों पर बिक्री है, नकद ऋण नहीं। '+h(pricing)+' '+h(ownership)+'</li><li><b>भुगतान:</b> कंपनी UPI या अधिकृत एजेंट को भुगतान कर रसीद लें। एक साथ कई किस्तें या पूरा बकाया जमा कर सकते हैं; अलग पूर्व भुगतान शुल्क नहीं।</li><li><b>वसूली:</b> समय पर किस्त देना ग्राहक की जिम्मेदारी है। भुगतान न होने पर लिखित नोटिस देकर विक्रेता कानून के अनुसार बकाया वसूली और चेक संबंधी कार्रवाई कर सकेगा। खाली चेक नहीं; वास्तविक देय बकाया के अनुरूप ही उपयोग। पूरा भुगतान होने पर चेक लौटाया/रद्द होगा।</li><li><b>वारंटी:</b> संबंधित निर्माता की लागू शर्तों के अनुसार अधिकृत सर्विस सेंटर से सेवा लें। '+(d.warranty?'विवरण: '+h(d.warranty)+'। ':'')+'विक्रेता के वैधानिक दायित्व और उपभोक्ता अधिकार सुरक्षित हैं।</li><li><b>सहमति:</b> पहचान व फोटो का उपयोग सुरक्षित सत्यापन व खाते तक सीमित है। आधार के विकल्प में अन्य मान्य पहचान स्वीकार की जा सकती है।</li></ol>'
 +(d.isNew?'':'<p class="agr-copy">यह खाते की मुद्रित प्रति है; पुरानी हस्ताक्षरित शर्तें या पहले से दर्ज जमा/बकाया नहीं बदलते।</p>')
 +'<p class="agr-accept">मैंने सामान, कुल कीमत और किस्तों की शर्तें समझ ली हैं। दोनों पक्ष एक-एक हस्ताक्षरित प्रति रखें।</p><div class="agr-sign"><div>ग्राहक हस्ताक्षर</div><div>विक्रेता हस्ताक्षर / मुहर</div><div>गवाह (यदि हो)</div></div><footer>'+h(s.website)+' · केवल समझौता, GST बिक्री बिल अलग है।</footer></article>';
}
export function printAgreement(d){
 document.querySelector('#emiPrint')?.remove();const el=document.createElement('section');el.id='emiPrint';el.className='agreement-print';el.innerHTML=agreementMarkup(d);document.body.append(el);
 window.addEventListener('afterprint',()=>{if(el.isConnected)el.remove();},{once:true});
 window.print();
}

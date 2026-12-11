// Formatting only. Firestore document IDs and stored request fields remain unchanged.
export function formatDeliveryAddress(a){
 if(!a||typeof a!=='object')return '—';
 return ['house','address','area','landmark','pin'].map(k=>String(a[k]??'').trim()).filter(Boolean).join(', ')||'—';
}
const clean=v=>String(v??'').replace(/[\r\n]+/g,' ').trim();
// Short display reference only; original document ID remains authoritative.
export function serviceReference(id,paid){
 const value=String(id??'').trim();
 if(!value)return '—';
 return 'MHS-'+(paid?'S':'P')+'-'+value.slice(0,10).toUpperCase();
}
export function requestActionUrl(type,id){const types={single:'s',membership:'m',shopping:'o'};if(!Object.hasOwn(types,type)||typeof id!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(id))throw Error('Invalid request reference');return 'https://gomirzapurhomeservice.com/r/?'+types[type]+'='+encodeURIComponent(id)}
export function serviceWhatsAppMessage({requestId,customerId,customerName,paid,fee,planRemaining,shop1,items1,weight,address,description,existing=false,status='pending'}){
 const plan=Number.isSafeInteger(planRemaining)&&planRemaining>=0?String(planRemaining):'—';
 const lines=['*MIRZAPUR HOME SERVICE*',paid?'🛵 *Single Delivery*':'🛒 *Membership Delivery*','',
 '*Request:* '+serviceReference(requestId,paid),
 '*Status:* '+(status==='accepted'?'Accepted':status==='pending'?'Pending':'Check request'),
 '', '▶ *Accept / Manage Request*',requestActionUrl(paid?'single':'membership',requestId),
 '', '*Customer:* '+(clean(customerName)||'—'),...(customerId?['*Customer ID:* '+clean(customerId)]:[]),
 '*Shop:* '+(clean(shop1)||'—'),
 ...(description?['*Items:* '+clean(description)]:['*Items:* '+(clean(items1)||'सूची WhatsApp पर भेजें'),'*Weight:* '+(weight?weight+' kg':'पुष्टि बाकी')]),
 '*Address:* '+formatDeliveryAddress(address),'',
 paid?'*Delivery fee:* ₹'+fee+' (सामान अलग)':'*Delivery:* Membership Plan',
 ...(!paid||plan!=='—'?['*Plan services left:* '+plan]:[]),
 ...(paid&&Number(plan)>0?['Plan services बाकी हैं; शुल्क की पुष्टि करें।']:[]),
 '',existing?'Existing request · नया ऑर्डर नहीं':'Confirmation pending · भुगतान की पुष्टि बाकी'];
 return lines.join('\n');
}

export function shoppingSupportUrl(cfg,orderId,status){if(cfg?.whatsappEnabled!==true||!/^[1-9][0-9]{7,14}$/.test(cfg.serviceWhatsApp||'')||typeof orderId!=='string'||!orderId||orderId.length>128||/[\r\n]/.test(orderId))return null;const text='Mirzapur Home Service — Shopping सहायता\nOrder ID: '+orderId+'\nस्थिति: '+String(status||'').replace(/[\r\n]/g,' ').slice(0,100)+'\nकृपया इस ऑर्डर की जानकारी दें।';return 'https://wa.me/'+cfg.serviceWhatsApp+'?text='+encodeURIComponent(text)}

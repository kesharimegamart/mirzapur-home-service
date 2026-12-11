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
export function requestActionUrl(type,id){if(!['membership','single','shopping'].includes(type)||typeof id!=='string'||! /^[A-Za-z0-9_-]{1,128}$/.test(id))throw Error('Invalid request reference');return 'https://gomirzapurhomeservice.com/request-action.html?type='+type+'&id='+encodeURIComponent(id)}
export function serviceWhatsAppMessage({requestId,customerId,customerName,paid,fee,planRemaining,shop1,items1,weight,address}){
 const lines=['*MIRZAPUR HOME SERVICE*',paid?'🛵 *SINGLE DELIVERY REQUEST*':'🛒 *SUBSCRIPTION SERVICE REQUEST*','',
 '*Customer:* '+(clean(customerName)||'—'),'*Customer ID:* '+(clean(customerId)||'ID pending'),
 '*प्लान की बची सर्विस (Request के समय):* '+(Number.isSafeInteger(planRemaining)&&planRemaining>=0?String(planRemaining):'कोई सक्रिय प्लान नहीं'),
 ...(paid&&Number.isSafeInteger(planRemaining)&&planRemaining>0?['⚠️ ग्राहक के पास प्लान सर्विस बाकी है; Single Delivery की पुष्टि कर लें।']:[]),
 '', '*Shop:* '+clean(shop1),'सामान: '+(String(items1??'').trim()||'सूची इसी चैट में भेजेंगे')];
 lines.push('','*वजन:* '+(weight?weight+' किलो':'WhatsApp पर बताएँगे'),'*डिलीवरी पता:* '+formatDeliveryAddress(address),'',paid?'*Delivery Charge: ₹'+fee+'* (सामान की कीमत अलग)':'*Delivery:* Subscription Plan के अंतर्गत','*Status:* हमारी टीम की पुष्टि बाकी','*Request ID:* '+serviceReference(requestId,paid),'','कृपया पर्चा या सामान की सूची इसी चैट में भेजें।');
 lines.push('','*Admin: Verify / Accept / Delivery Completed*',requestActionUrl(paid?'single':'membership',requestId));
 return lines.join('\n');
}

export function shoppingSupportUrl(cfg,orderId,status){if(cfg?.whatsappEnabled!==true||!/^[1-9][0-9]{7,14}$/.test(cfg.serviceWhatsApp||'')||typeof orderId!=='string'||!orderId||orderId.length>128||/[\r\n]/.test(orderId))return null;const text='Mirzapur Home Service — Shopping सहायता\nOrder ID: '+orderId+'\nस्थिति: '+String(status||'').replace(/[\r\n]/g,' ').slice(0,100)+'\nकृपया इस ऑर्डर की जानकारी दें।';return 'https://wa.me/'+cfg.serviceWhatsApp+'?text='+encodeURIComponent(text)}

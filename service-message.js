// Formatting only. Firestore document IDs and stored request fields remain unchanged.
export function formatDeliveryAddress(a){
 if(!a||typeof a!=='object')return '—';
 return ['house','address','area','landmark','pin'].map(k=>String(a[k]??'').trim()).filter(Boolean).join(', ')||'—';
}
const clean=v=>String(v??'').replace(/[\r\n]+/g,' ').trim();
export function serviceWhatsAppMessage({requestId,customerId,customerName,paid,fee,shop1,items1,shop2,items2,weight,address}){
 const lines=['*MIRZAPUR HOME SERVICE*',paid?'🛵 *SINGLE DELIVERY REQUEST*':'🛒 *SUBSCRIPTION SERVICE REQUEST*','',
 '*Customer:* '+(clean(customerName)||'—'),'*Customer ID:* '+(clean(customerId)||'ID pending'),
 '', '*Shop 1:* '+clean(shop1),'सामान: '+(String(items1??'').trim()||'सूची इसी चैट में भेजेंगे')];
 if(shop2)lines.push('','*Shop 2:* '+clean(shop2),'सामान: '+(String(items2??'').trim()||'सूची इसी चैट में भेजेंगे'));
 lines.push('','*वजन:* '+(weight?weight+' किलो':'WhatsApp पर बताएँगे'),'*डिलीवरी पता:* '+formatDeliveryAddress(address),'',paid?'*Delivery Charge: ₹'+fee+'* (सामान की कीमत अलग)':'*Delivery:* Subscription Plan के अंतर्गत','*Status:* हमारी टीम की पुष्टि बाकी','*Request ID:* '+requestId,'','कृपया पर्चा या सामान की सूची इसी चैट में भेजें।');
 return lines.join('\n');
}

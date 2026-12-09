// Formatting only. Firestore document IDs and stored request fields remain unchanged.
export function formatDeliveryAddress(a){
 if(!a||typeof a!=='object')return '—';
 return ['house','address','area','landmark','pin'].map(k=>String(a[k]??'').trim()).filter(Boolean).join(', ')||'—';
}
const clean=v=>String(v??'').replace(/[\r\n]+/g,' ').trim();
export function serviceWhatsAppMessage({requestId,customerId,customerName,paid,fee,planRemaining,shop1,items1,weight,address}){
 const hasPlan=Number.isSafeInteger(planRemaining)&&planRemaining>=0;
 const lines=['*MIRZAPUR HOME SERVICE*',paid?'*Single Delivery • ₹'+fee+'*':'*Plan Delivery*','',
 '*Customer:* '+(clean(customerName)||'—')+' ('+(clean(customerId)||'ID pending')+')',
 '*Plan Balance:* '+(hasPlan?planRemaining+' सर्विस':'कोई सक्रिय प्लान नहीं')];
 if(paid&&hasPlan&&planRemaining>0)lines.push('⚠️ प्लान सर्विस बाकी है। शुल्क की पुष्टि करें।');
 lines.push('*Shop:* '+clean(shop1),'*Address:* '+formatDeliveryAddress(address));
 const items=String(items1??'').trim();
 if(items)lines.push('*सामान:* '+items);
 else lines.push('सामान की सूची इसी चैट में भेजें।');
 if(weight)lines.push('*वजन:* '+weight+' किलो');
 if(paid)lines.push('सामान की कीमत अलग।');
 lines.push('*Status:* Pending confirmation','*Request ID:* '+requestId);
 return lines.join('\n');
}

export function shoppingSupportUrl(cfg,orderId,status){if(cfg?.whatsappEnabled!==true||!/^[1-9][0-9]{7,14}$/.test(cfg.serviceWhatsApp||'')||typeof orderId!=='string'||!orderId||orderId.length>128||/[\r\n]/.test(orderId))return null;const text='Mirzapur Home Service — Shopping सहायता\nOrder ID: '+orderId+'\nस्थिति: '+String(status||'').replace(/[\r\n]/g,' ').slice(0,100)+'\nकृपया इस ऑर्डर की जानकारी दें।';return 'https://wa.me/'+cfg.serviceWhatsApp+'?text='+encodeURIComponent(text)}

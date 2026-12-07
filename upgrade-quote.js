// Shared upgrade calculation; approval verifies against server-stamped request date.
export function upgradeQuote(customer,plan,plans,at){
 const old=plans.find(p=>p.id===customer.subscriptionPlanId);
 const order=['monthly','quarterly','halfyearly','yearly'];
 const end=customer.subscriptionEndAt?.toMillis?.()||0;
 if(customer.subscriptionStatus!=='active'||end<=at||!old||order.indexOf(plan.id)<=order.indexOf(old.id)||plan.price<=old.price)throw Error('Upgrade के लिए ऊँचा और अधिक कीमत वाला Active Plan चुनें।');
 const price=customer.subscriptionPurchasePrice,days=customer.subscriptionPurchasedDays;
 if(!Number.isSafeInteger(price)||price<=0||!Number.isSafeInteger(days)||days<=0||!customer.lastApprovedRequestId)throw Error('पुराने भुगतान की पूरी जानकारी नहीं है। हमारी सहायता टीम से संपर्क करें।');
 const left=Math.ceil((end-at)/86400000);
 if(left>days)throw Error('पुराने Plan में कई paid periods की validity जुड़ी है। सही credit के लिए हमारी टीम द्वारा समीक्षा जरूरी है; अभी Renewal ही उपलब्ध है।');
 const credit=Math.min(plan.price-1,Math.floor(price*left/days));
 return {amount:plan.price-credit,credit,left,baseRequestId:customer.lastApprovedRequestId};
}

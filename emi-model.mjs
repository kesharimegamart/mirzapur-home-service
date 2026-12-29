export const C={catalog:'mhsEmiCatalogV1',costs:'mhsEmiCostV1',applications:'mhsEmiApplicationV1',accounts:'mhsEmiAccountV1',accountCosts:'mhsEmiAccountCostV1',receipts:'mhsEmiReceiptV1',claims:'mhsEmiClaimV1',utr:'mhsEmiUtrV1',cash:'mhsEmiCashV1',handover:'mhsEmiHandoverV1'};
export const DAYS=[90,120,180];
export const MAX=100000000;
export const money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2}).format((Number(n)||0)/100);
export const paise=v=>{if(!/^\d+(\.\d{1,2})?$/.test(String(v).trim()))throw Error('सही रकम भरें (दो दशमलव तक)।');const n=Math.round(Number(v)*100);if(!Number.isSafeInteger(n)||n<0||n>MAX)throw Error('रकम सीमा से बाहर है।');return n;};
export const rupees=n=>(Number(n)||0)/100;
const clean=(s,max,required=true)=>{s=String(s??'').trim();if((required&&!s)||s.length>max)throw Error('नाम / विवरण जाँचें।');return s;};
export function product(input){const p={name:clean(input.name,100),model:clean(input.model,100,false),warranty:clean(input.warranty,120,false),cash:paise(input.cash),down:paise(input.down),prices:{p90:paise(input.p90),p120:paise(input.p120),p180:paise(input.p180)},photo:String(input.photo||''),active:input.active===true};if(p.cash<=0||p.down<0||DAYS.some(d=>p.prices['p'+d]<p.cash||p.prices['p'+d]<=p.down||p.prices['p'+d]-p.down<d))throw Error('हर प्लान कुल नकद कीमत से कम नहीं, और एडवांस से अधिक होना चाहिए।');if(p.photo.length>350000||p.photo&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.photo))throw Error('फोटो दोबारा चुनें।');if(p.active&&!p.photo)throw Error('शो करने से पहले सामान की फोटो जोड़ें।');return p;}
export function quote(p,days,advance){if(!DAYS.includes(days))throw Error('केवल 3, 4 या 6 महीने।');const total=p.prices['p'+days];if(!Number.isSafeInteger(total)||!Number.isSafeInteger(advance)||advance<p.down||total-advance<days)throw Error('एडवांस जाँचें।');const remaining=total-advance,regular=Math.floor(remaining/days),last=remaining-regular*(days-1);return{days,advance,total,remaining,regular,last,extra:total-p.cash};}
export const PRICING_VERSION=2;
export const RATE_PER_MONTH=3;
export const minimumAdvance=cash=>Math.ceil(cash/500)*100;
export function roundedSchedule(days,advance,total,cash){
 if(!DAYS.includes(days)||![advance,total,cash].every(Number.isSafeInteger)||advance<0||total<=advance||total>MAX||total%100||advance%100)throw Error('किस्त की रकम जाँचें।');
 const remaining=total-advance,regular=Math.ceil(remaining/(days*100))*100,count=Math.ceil(remaining/regular),last=remaining-regular*(count-1);
 return {days,advance,total,remaining,regular,last,extra:total-cash,count,cash,pricingVersion:PRICING_VERSION};
}
export function flatQuote(cash,days,advance=minimumAdvance(cash)){
 if(!DAYS.includes(days))throw Error('केवल 3, 4 या 6 महीने।');
 if(!Number.isSafeInteger(cash)||cash<100||cash>MAX)throw Error('सही नकद कीमत भरें।');
 if(!Number.isSafeInteger(advance)||advance%100||advance<minimumAdvance(cash)||advance>=cash)throw Error('कम से कम '+money(minimumAdvance(cash))+' एडवांस (20%) रखें; रकम पूरे रुपये में और नकद कीमत से कम हो।');
 const rate=RATE_PER_MONTH*(days/30);
 const total=Math.ceil((cash*100+(cash-advance)*rate)/10000)*100;
 if(total>MAX)throw Error('कुल बिक्री मूल्य सीमा से बाहर है।');
 return {...roundedSchedule(days,advance,total,cash),rate};
}
export const contractQuote=a=>a.pricingVersion===PRICING_VERSION?roundedSchedule(a.days,a.advance,a.total,a.cashPrice):quote({prices:{['p'+a.days]:a.total},down:0,cash:a.cashPrice},a.days,a.advance);
export const day=(date=Date.now())=>Math.floor((Number(date)+19800000)/86400000);
export const dateLabel=d=>new Date(d*86400000).toLocaleDateString('en-IN',{timeZone:'UTC',day:'2-digit',month:'short',year:'numeric'});
export function due(a,today=day()){const q=contractQuote(a),count=q.count??a.days;const dueCount=Math.max(0,Math.min(count,today-a.startDay+1));const installmentPaid=Math.max(0,a.paid-a.advance);const scheduled=dueCount===count?q.remaining:dueCount*q.regular;return {...q,count,balance:a.total-a.paid,completed:a.paid===a.total?count:Math.min(count-1,Math.floor(installmentPaid/q.regular)),dueNow:Math.max(0,scheduled-installmentPaid),overdue:Math.max(0,(today-a.startDay>=count?q.remaining:Math.max(0,dueCount-1)*q.regular)-installmentPaid),lastDay:a.startDay+count-1};}
export function receiptAmount(a,amount){if(!Number.isSafeInteger(amount)||amount<=0||amount>a.total-a.paid)throw Error('भुगतान बाकी रकम से ज्यादा या शून्य नहीं हो सकता।');return a.paid+amount;}
export const reference=v=>{const s=String(v||'').trim().toUpperCase().replace(/[\s-]/g,'');if(!/^[A-Z0-9]{6,50}$/.test(s))throw Error('सही बैंक UTR / Reference भरें।');return s;};


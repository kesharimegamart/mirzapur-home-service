import {paise,quote,flatQuote,minimumAdvance,roundedSchedule,PRICING_VERSION} from './emi-model.mjs?v=flat3';
export const DEMANDS='mhsEmiDemandV1';
export const DEMAND_STATES={new:'नई मांग',contacted:'बात हो गई',quoted:'कीमत भेजी गई',closed:'बंद'};
export function demandEstimate(amount,advance,days){
 const cash=paise(amount),down=advance===''?minimumAdvance(cash):paise(advance);
 return flatQuote(cash,days,down);
}
const str=(s,min,max,label)=>{s=String(s??'').trim();if(s.length<min||s.length>max)throw Error(label+' सही भरें।');return s;};
export function demandDetails(input,uid){
 if(input.consent!==true)throw Error('संपर्क की अनुमति दें।');
 if(!uid)throw Error('आवेदन भेजने के लिए Customer Login करें।');
 const q=demandEstimate(input.amount,input.advance,Number(input.days));
 const mobile=String(input.mobile??'').replace(/\s/g,'');
 if(!/^[6-9]\d{9}$/.test(mobile))throw Error('10 अंकों का सही मोबाइल नंबर भरें।');
 return {customerUid:uid,item:str(input.item,2,100,'सामान का नाम'),details:str(input.details,0,300,'जानकारी'),name:str(input.name,2,100,'नाम'),mobile,area:str(input.area,2,180,'मोहल्ला / पता'),amount:q.cash,advance:q.advance,days:q.days,pricingVersion:PRICING_VERSION,consent:true,status:'new'};
}
export function demandOffer(input){const q=demandEstimate(input.amount,input.advance,Number(input.days));return {offerTotal:q.total,offerCash:q.cash,offerPricingVersion:PRICING_VERSION,offerAdvance:q.advance,offerDays:q.days,offerNote:str(input.note,0,300,'जानकारी'),status:'quoted'};}
export function estimateFromRecord(record,offer=false){const total=offer?record.offerTotal:record.amount,advance=offer?record.offerAdvance:record.advance,days=offer?record.offerDays:record.days;if(offer&&record.offerPricingVersion===PRICING_VERSION)return roundedSchedule(days,advance,total,record.offerCash);if(!offer&&record.pricingVersion===PRICING_VERSION)return flatQuote(record.amount,days,advance);return quote({cash:total,down:0,prices:{['p'+days]:total}},days,advance);}

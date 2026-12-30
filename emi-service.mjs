// Minimal reference details for repeat prints. Do not persist cheque data or customer details.
export function printFields(d={}) {
 const field=(key,size)=>typeof d[key]==='string'?d[key].trim().slice(0,size):'';
 return {agreementDate:field('agreementDate',10),billDate:field('billDate',10),billNo:field('billNo',60),warranty:field('warranty',120)};
}
export function presetChoices(options){
 const result=new Map();
 for(const choice of options||[]){
  const {amount,days,actual}=choice;
  if(!Number.isSafeInteger(amount)||amount<=0||!Number.isInteger(days)||days<=0)continue;
  const count=Number.isInteger(actual)&&actual>0?Math.min(days,actual):days;
  const old=result.get(amount);
  result.set(amount,{days:Math.min(count,old?.days??count),amount,final:!!old||count<days});
 }
 return [...result.values()];
}
export function suggestions(names,query,budget){
 if(budget!=='all')return [];
 const search=query.trim().toLowerCase();
 const aliases=['sewing machine silai सिलाई','fridge refrigerator frij फ्रिज','inverter इन्वर्टर इनवर्टर','water purifier ro वाटर पानी'];
 return names.filter((name,i)=>(name+' '+(aliases[i]||'')).toLowerCase().includes(search));
}
export function readPlan(storage){
 try{
  const key='mhs:emi:plan',v=JSON.parse(storage.getItem(key)||'null');
  storage.removeItem(key);
  if(v && typeof v.id==='string' && [90,120,180].includes(v.days) && Number.isSafeInteger(v.advance) && v.advance>0 && Date.now()-v.at>=0 && Date.now()-v.at<1800000)return v;
 }catch{}
 return null;
}

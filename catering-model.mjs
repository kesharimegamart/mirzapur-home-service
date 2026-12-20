export const groups=['पेय','स्टार्टर','मुख्य भोजन','रोटी और चावल','साथ में','मिठाई']
export const defaults={
 minimum:50,open:true,closedDates:'',premium:true,royal:true,
 items:[
 ['मिंट शिकंजी',0,18],['कॉफी',0,16],['टमाटर सूप',0,15],['पनीर टिक्का',1,35],['वेज स्प्रिंग रोल',1,24],['वेज चाउमीन',1,20],['गोलगप्पे',1,18,'chaat'],['पनीर बटर मसाला',2,45],['मिक्स वेज',2,25],['दाल फ्राई',2,18],['जीरा राइस',3,15],['बटर नान',3,24,'tandoor'],['पूरी',3,16],['सलाद',4,8],['बूंदी रायता',4,12],['गुलाब जामुन',5,20],['वनीला आइसक्रीम',5,20],['पानी की बोतल',0,10]
 ].map(([name,group,rate,station=''],photo)=>({name,group,rate,photo,station,url:'',enabled:true})),
 rates:{transport:800,kitchen:2500,tandoor:1500,chaat:1200,waiter:600,lady:900,cleaner:500,china:15,paper:6,buffet:1500,extra:2000,royalExtra:2000},
 staff:[[50,2,1],[100,4,2],[201,5,2],[301,6,3],[401,8,3]],
 upgrades:[[50,2000,4000],[100,3000,6000],[150,4000,8000],[200,5000,10000],[300,7000,14000],[500,10000,20000],[1000,18000,36000]],
 photos:{},share:20
}
export const labels={transport:'ट्रांसपोर्ट',kitchen:'हलवाई टीम',tandoor:'तंदूर और कारीगर',chaat:'चाट काउंटर',waiter:'नॉर्मल वेटर',lady:'लेडीज वेटर',cleaner:'बर्तन सफाई',china:'क्रॉकरी / प्लेट',paper:'डिस्पोजेबल / प्लेट',buffet:'बुफे काउंटर',extra:'बैलून सजावट',royalExtra:'टेबल और कुर्सियाँ / 50'}
export function staff(n,c){
 const [start,w,h]=c.staff.filter(row=>row[0]<=n).at(-1)||c.staff[0]
 const more=start===c.staff.at(-1)[0]?Math.max(0,Math.floor((n-start)/100)):0
 return [w+2*more,h+more]
}
function tier(n,rows,k){
 let i=rows.findIndex(r=>r[0]>=n)
 if(i===0)return rows[0][k]
 if(i<0)i=rows.length-1
 const a=rows[i-1],b=rows[i]
 return Math.round(a[k]+(b[k]-a[k])*(n-a[0])/(b[0]-a[0]))
}
// Spread a share of 100-person prep charges over the group, without price cliffs.
export const dish=(item,n,c)=>Math.round(item.rate*(n+(100-n)*c.share/100))
export function quote(c,s){
 const {n,mode,plates,team}=s,r=c.rates,lines=[],units={}
 const add=(key,count=1)=>{if(count){units[key]=count;lines.push([labels[key]+(count>1?' × '+count:''),count*r[key]])}}
 const food=s.ids.map(i=>c.items[i]).filter(x=>x?.enabled)
 const serving=mode==='full'||mode==='staff'
 const stations=new Set(food.map(x=>x.station))
 const [w,h]=staff(n,c)
 const wait=serving&&team!=='own'?w:0
 const women=team==='lady'?wait:team==='mix'?Math.ceil(wait/2):0
 const cleaning=serving&&plates==='china'?h:0
 if(food.length||serving){
 add('transport')
 if(food.length&&mode!=='delivery')add('kitchen',Math.ceil(n/200))
 if(mode!=='delivery')for(const key of ['chaat','tandoor'])if(stations.has(key))add(key,Math.ceil(n/200))
 add('waiter',wait-women);add('lady',women);add('cleaner',cleaning)
 if(plates==='china'||plates==='paper')add(plates,n)
 if(serving&&s.buffet)add('buffet',Math.ceil(n/200))
 for(const key of ['extra','royalExtra'])if(s.extras.includes(key))add(key,key==='extra'?1:Math.ceil(n/50))
 }
 const subtotal=food.reduce((sum,x)=>sum+dish(x,n,c),0)
 const base=subtotal+lines.reduce((sum,l)=>sum+l[1],0)
 const eligible=mode==='full'&&wait>0&&plates==='china'&&s.buffet&&food.length>0
 const options=[0,...[1,2].map(k=>Math.max(0,tier(n,c.upgrades,k)-women*Math.max(0,r.lady-r.waiter)))]
 const level=eligible&&((s.level===1&&c.premium)||(s.level===2&&c.royal))?s.level:0
 const total=base+options[level]
 return {lines,units,food,subtotal,base,eligible,options,level,total,wait,women:level?wait:women,cleaning}
}

export const groups=['वेलकम ड्रिंक','सूप','स्टार्टर','चाइनीज़','चाट काउंटर','मुख्य भोजन','रोटी और नान','चावल और दाल','सलाद और रायता','मिठाई','आइसक्रीम','पानी']
export const defaults={
 version:3,kitchenMinimum:10000,minimum:50,open:true,closedDates:'',premium:true,royal:true,
 items:[
 ['मिंट शिकंजी',0,18],['कॉफी',0,16],['टमाटर सूप',1,15],['पनीर टिक्का',2,35],['वेज स्प्रिंग रोल',2,24],['वेज चाउमीन',3,20],['गोलगप्पे',4,18,'chaat'],['पनीर बटर मसाला',5,45],['मिक्स वेज',5,25],['दाल फ्राई',7,18],['जीरा राइस',7,15],['बटर नान',6,24,'tandoor'],['पूरी',6,16],['सलाद',8,8],['बूंदी रायता',8,12],['गुलाब जामुन',9,20],['वनीला आइसक्रीम',10,20],['पानी की बोतल 500 ml',11,10],
 ['वर्जिन मोजिटो',0,30],['कोल्ड ड्रिंक',0,20],['जलजीरा',0,12],['फ्रेश लाइम सोडा',0,22],['चाय',0,12],['स्वीट कॉर्न सूप',1,20],['वेज मंचाऊ सूप',1,22],
 ['वेज कटलेट',2,18],['हरा भरा कबाब',2,25],['हनी चिली पोटैटो',2,25],['चिली पनीर',3,35],['वेज मंचूरियन',3,24],['फ्राइड राइस',3,20],
 ['आलू टिक्की',4,22,'chaat'],['दही भल्ला',4,22,'chaat'],['पापड़ी चाट',4,20,'chaat'],['शाही पनीर',5,45],['कड़ाही पनीर',5,45],['दम आलू',5,23],['मटर मशरूम',5,32],['छोले',5,20],
 ['तंदूरी रोटी',6,18,'tandoor'],['बटर रोटी',6,20,'tandoor'],['सादी रोटी',6,14],['वेज पुलाव',7,22],['सादा चावल',7,12],['दाल मखनी',7,25],['दाल तड़का',7,20],
 ['मिक्स रायता',8,14],['पापड़',8,5],['अचार',8,3],['रसमलाई',9,30],['गाजर का हलवा',9,25],['रसगुल्ला',9,18],['बटरस्कॉच आइसक्रीम',10,25],['चॉकलेट आइसक्रीम',10,25],['पानी का डिस्पेंसर',11,5],
 ["ब्लू लगून", 0, 28],
 ["आम पन्ना", 0, 18],
 ["ठंडाई", 0, 28],
 ["गुलाब शरबत", 0, 16],
 ["बेल शरबत", 0, 20],
 ["तरबूज जूस", 0, 22],
 ["मिक्स फ्रूट जूस", 0, 26],
 ["मीठी लस्सी", 0, 25],
 ["मसाला छाछ", 0, 18],
 ["कोल्ड कॉफी", 0, 28],
 ["बादाम शेक", 0, 32],
 ["मैंगो शेक", 0, 30],
 ["मसाला चाय", 0, 14],
 ["केसर दूध", 0, 30],
 ["हॉट एंड सॉर सूप", 1, 20],
 ["वेज क्लियर सूप", 1, 18],
 ["क्रीम ऑफ मशरूम", 1, 25],
 ["पालक सूप", 1, 20],
 ["लेमन कोरिएंडर सूप", 1, 20],
 ["वेज नूडल सूप", 1, 22],
 ["मलाई पनीर टिक्का", 2, 40, "tandoor"],
 ["अचारी पनीर टिक्का", 2, 38, "tandoor"],
 ["सोया चाप", 2, 30, "tandoor"],
 ["मशरूम टिक्का", 2, 35, "tandoor"],
 ["दही के शोले", 2, 28],
 ["वेज सीख कबाब", 2, 28],
 ["पनीर पकोड़ा", 2, 30],
 ["मिक्स पकोड़ा", 2, 18],
 ["मिनी समोसा", 2, 15],
 ["फ्रेंच फ्राइज", 2, 20],
 ["क्रिस्पी कॉर्न", 2, 24],
 ["चीज़ बॉल्स", 2, 28],
 ["वेज सैंडविच", 2, 20],
 ["ढोकला", 2, 16],
 ["कॉर्न टिक्की", 2, 22],
 ["हक्का नूडल्स", 3, 22],
 ["शेज़वान नूडल्स", 3, 24],
 ["शेज़वान फ्राइड राइस", 3, 24],
 ["चिली मशरूम", 3, 30],
 ["चिली बेबी कॉर्न", 3, 28],
 ["गोभी मंचूरियन", 3, 22],
 ["स्टीम मोमोज", 3, 24],
 ["फ्राइड मोमोज", 3, 26],
 ["क्रिस्पी वेज", 3, 24],
 ["पनीर 65", 3, 32],
 ["टमाटर चाट", 4, 24, "chaat"],
 ["मटर चाट", 4, 20, "chaat"],
 ["दही पूरी", 4, 22, "chaat"],
 ["भेलपूरी", 4, 16, "chaat"],
 ["सेव पूरी", 4, 18, "chaat"],
 ["राज कचौड़ी", 4, 30, "chaat"],
 ["पालक पत्ता चाट", 4, 22, "chaat"],
 ["पाव भाजी", 4, 28, "chaat"],
 ["चना जोर गरम", 4, 14, "chaat"],
 ["फ्रूट चाट", 4, 25, "chaat"],
 ["पनीर दो प्याज़ा", 5, 44],
 ["मटर पनीर", 5, 40],
 ["पालक पनीर", 5, 42],
 ["पनीर लबाबदार", 5, 48],
 ["पनीर भुर्जी", 5, 44],
 ["पनीर पसंदा", 5, 50],
 ["मलाई कोफ्ता", 5, 40],
 ["वेज कोफ्ता", 5, 32],
 ["नवरतन कोरमा", 5, 38],
 ["वेज जालफ्रेजी", 5, 32],
 ["कड़ाही मशरूम", 5, 36],
 ["आलू गोभी", 5, 22],
 ["आलू मटर", 5, 20],
 ["जीरा आलू", 5, 18],
 ["भिंडी मसाला", 5, 25],
 ["बैंगन का भरता", 5, 24],
 ["कढ़ी पकौड़ा", 5, 22],
 ["राजमा मसाला", 5, 24],
 ["लौकी कोफ्ता", 5, 24],
 ["बनारसी दम आलू", 5, 26],
 ["सोया चाप मसाला", 5, 32],
 ["बाटी चोखा", 5, 35],
 ["सादा नान", 6, 22, "tandoor"],
 ["गार्लिक नान", 6, 26, "tandoor"],
 ["मिस्सी रोटी", 6, 22, "tandoor"],
 ["लच्छा पराठा", 6, 22],
 ["तवा पराठा", 6, 18],
 ["आलू पराठा", 6, 22],
 ["पनीर कुलचा", 6, 28, "tandoor"],
 ["मटर कचौड़ी", 6, 20],
 ["दाल कचौड़ी", 6, 18],
 ["भटूरा", 6, 18],
 ["रूमाली रोटी", 6, 20],
 ["वेज बिरयानी", 7, 30],
 ["कश्मीरी पुलाव", 7, 30],
 ["मटर पुलाव", 7, 20],
 ["पनीर पुलाव", 7, 28],
 ["लेमन राइस", 7, 18],
 ["दाल पंचमेल", 7, 22],
 ["चना दाल", 7, 18],
 ["अरहर दाल", 7, 18],
 ["दाल पालक", 7, 20],
 ["मूंग दाल", 7, 18],
 ["हरी सलाद", 8, 10],
 ["कचूमर सलाद", 8, 10],
 ["रशियन सलाद", 8, 24],
 ["अंकुरित सलाद", 8, 16],
 ["खीरा रायता", 8, 12],
 ["अनानास रायता", 8, 18],
 ["फ्रूट रायता", 8, 20],
 ["सादा दही", 8, 12],
 ["पुदीना चटनी", 8, 5],
 ["इमली चटनी", 8, 5],
 ["मसाला पापड़", 8, 8],
 ["मूंग दाल हलवा", 9, 28],
 ["सूजी हलवा", 9, 16],
 ["जलेबी", 9, 18],
 ["रबड़ी जलेबी", 9, 32],
 ["मालपुआ", 9, 24],
 ["खीर", 9, 22],
 ["फिरनी", 9, 24],
 ["शाही टुकड़ा", 9, 28],
 ["कलाकंद", 9, 26],
 ["काजू कतली", 9, 32],
 ["मोतीचूर लड्डू", 9, 18],
 ["चमचम", 9, 22],
 ["काला जामुन", 9, 22],
 ["लौंगलता", 9, 24],
 ["मलाई गिलौरी", 9, 30],
 ["स्ट्रॉबेरी आइसक्रीम", 10, 24],
 ["मैंगो आइसक्रीम", 10, 24],
 ["केसर पिस्ता आइसक्रीम", 10, 30],
 ["राजभोग आइसक्रीम", 10, 30],
 ["चॉकलेट चिप आइसक्रीम", 10, 28],
 ["मलाई कुल्फी", 10, 24],
 ["कुल्फी फालूदा", 10, 35],
 ["केसर कुल्फी", 10, 28],
 ["पानी की बोतल 250 ml", 11, 6],
 ["पानी की बोतल 1 लीटर", 11, 16],
 ["मटका पानी", 11, 4],
 ["पुदीना और नींबू पानी का डिस्पेंसर", 11, 8]
 ].map(([name,group,rate,station=''])=>({name,group,rate,station,enabled:true})),
 rates:{gas:0,transport:800,kitchen:2500,tandoor:1500,chaat:1200,waiter:600,lady:900,cleaner:500,china:15,paper:6,buffet:1500},
 staff:[[50,2,1],[100,4,2],[201,5,2],[301,6,3],[401,8,3]],
 upgrades:[[50,2000,4000],[100,3000,6000],[150,4000,8000],[200,5000,10000],[300,7000,14000],[500,10000,20000],[1000,18000,36000]],
 share:20
}
export function normalize(config){
 const {extra,royalExtra,...rates}=config.rates
 const items=config.items.map(({photo,url,...x},i)=>({...x,group:config.version>=2?x.group:defaults.items[i]?.group??[0,2,5,6,8,9][x.group]}))
 // Append only new options so that saved item and private cost indices stay stable.
 if(config.version!==3){
  const known=new Set(items.map(x=>x.name))
  for(const x of defaults.items.slice(55))if(!known.has(x.name))items.push({...x})
 }
 return {...config,kitchenMinimum:config.kitchenMinimum??10000,version:3,items,rates}
}
export const labels={transport:'ट्रांसपोर्ट',kitchen:'हलवाई टीम',tandoor:'तंदूर और कारीगर',chaat:'चाट काउंटर',gas:'गैस',waiter:'नॉर्मल वेटर',lady:'लेडीज वेटर',cleaner:'बर्तन सफाई',china:'क्रॉकरी / प्लेट',paper:'डिस्पोजेबल / प्लेट',buffet:'बुफे काउंटर'}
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
 // One minimum per on-site event. Retain the existing incremental team rate above 200.
 const needsKitchen=mode!=='delivery'&&mode!=='staff'&&food.some(x=>x.group>=1&&x.group<=9)
 if(needsKitchen){
  const teams=Math.ceil(n/200)
  units.kitchen=teams
  lines.push([labels.kitchen,Math.max(c.kitchenMinimum??10000,r.kitchen)+(teams-1)*r.kitchen])
 }
 if(needsKitchen&&r.gas)add('gas',Math.ceil(n/200))
 if(mode!=='delivery')for(const key of ['chaat','tandoor'])if(stations.has(key))add(key,Math.ceil(n/200))
 add('waiter',wait-women);add('lady',women);add('cleaner',cleaning)
 if(plates==='china'||plates==='paper')add(plates,n)
 if(serving&&s.buffet)add('buffet',Math.ceil(n/200))
 }
 const subtotal=food.reduce((sum,x)=>sum+dish(x,n,c),0)
 const base=subtotal+lines.reduce((sum,l)=>sum+l[1],0)
 const eligible=mode==='full'&&wait>0&&plates==='china'&&s.buffet&&food.length>0
 const options=[0,...[1,2].map(k=>Math.max(0,tier(n,c.upgrades,k)-women*Math.max(0,r.lady-r.waiter)))]
 const level=eligible&&((s.level===1&&c.premium)||(s.level===2&&c.royal))?s.level:0
 const total=Math.round(base+options[level])
 return {lines,units,food,subtotal,base,eligible,options,level,total,wait,women:level?wait:women,cleaning}
}

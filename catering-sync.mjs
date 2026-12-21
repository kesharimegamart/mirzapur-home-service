import {compile} from './catering-pricing.mjs?v=2-master'

export async function publishConfig(fs,db,{draft,revision}){
 const publicRef=fs.doc(db,'cateringConfig','public')
 const privateRef=fs.doc(db,'cateringConfig','private')
 const catalogue=compile(draft)
 const config={open:catalogue.open,json:JSON.stringify(catalogue)}
 const privateConfig={json:JSON.stringify(draft)}
 if(new TextEncoder().encode(privateConfig.json).length>490000)throw Error('मेन्यू का आकार बहुत बड़ा है।')
 await fs.runTransaction(db,async tx=>{
  const current=await tx.get(publicRef)
  if((current.data()?.updatedAt?.toMillis()??0)!==revision){
   throw Object.assign(Error('कैटलॉग बदल गया है।'),{code:'aborted'})
  }
  tx.set(privateRef,{config:privateConfig,updatedAt:fs.serverTimestamp()})
  tx.set(publicRef,{config,updatedAt:fs.serverTimestamp()})
 })
}
export function initialDraft(defaults){
 const c=structuredClone(defaults)
 const estimate=v=>Math.round(v*60)/100
 c.margin=40
 c.items.forEach(x=>x.rate=estimate(x.rate))
 for(const k of Object.keys(c.rates))c.rates[k]=estimate(c.rates[k])
 for(const key of ['labour','upgrades'])c[key]=c[key].map(r=>r.map((x,i)=>i?estimate(x):x))
 return c
}


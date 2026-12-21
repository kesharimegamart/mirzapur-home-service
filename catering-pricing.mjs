import {publicMasterServices} from './master-services.mjs?v=1';
// Only the admin-side publisher reads the cost catalogue.
export function selling(cost,margin){
 if(!Number.isFinite(cost)||cost<0||!Number.isFinite(margin)||margin<0||margin>=100)throw Error('Invalid pricing')
 return Math.ceil(cost*10000/(100-margin)-1e-7)/100
}
export function compile(c){
 const {margin}=c,price=v=>selling(v,margin)
 if(!c.groups.length||c.items.some(x=>!c.groups[x.group]||!x.name.trim()))throw Error('Invalid menu')
 const items=c.items.map(({name,group,station,enabled,kitchen,rate})=>({name,group,station,enabled,kitchen,rate:price(rate)}))
 const rates=Object.fromEntries(Object.entries(c.rates).map(([k,v])=>[k,price(v)]))
 const labour=c.labour.map(([n,v])=>[n,price(v)])
 const upgrades=c.upgrades.map(([n,p,r])=>[n,price(p),price(r)])
 return {version:5,masterServices:publicMasterServices(c.masterServices),groups:c.groups,items,rates,labour,upgrades,staff:c.staff,share:c.share,minimum:c.minimum,open:c.open,closedDates:c.closedDates,premium:c.premium,royal:c.royal}
}


import assert from 'node:assert/strict'
import {quote,defaults as c,normalize,staff,dish} from './catering-model.mjs'
const sample={mode:'full',team:'normal',plates:'china',ids:[7,11,9],n:200,buffet:true,extras:[],level:0}
const get=opts=>quote(c,{...sample,...opts})
for(const [n,w,h,p] of [[50,2,1,2000],[100,4,2,3000],[200,4,2,5000],[300,5,2,7000],[500,8,3,10000],[1000,18,8,18000]]){
 assert.deepEqual(staff(n,c),[w,h])
 assert.equal(get({n,level:1}).total-get({n}).total,p)
 assert.equal(get({n,level:1}).women,w)
 assert.equal(get({n,level:2}).total-get({n}).total,2*p)
}
assert.equal(get({team:'lady',level:1}).total,get({level:1}).total)
assert.equal(get({team:'mix',level:1}).total,get({level:1}).total)
assert.equal(get({mode:'delivery',plates:'own',level:2}).level,0)
assert.equal(get({plates:'paper'}).cleaning,0)
assert.equal(get({plates:'own',team:'own'}).wait,0)
for(let n=50;n<1100;n++){
 assert.ok(get({n}).total<=get({n:n+1}).total)
 assert.ok(dish(c.items[7],n,c)/n>dish(c.items[7],n+1,c)/(n+1))
}
console.log('Catering checks passed')
assert.equal(c.items.length,191)
assert.deepEqual([...new Set(c.items.map(x=>x.group))].sort((a,b)=>a-b),Array.from({length:12},(_,i)=>i))
assert.equal(get({ids:[30],mode:'delivery',plates:'own'}).food.length,1)
assert.equal(get({ids:[6,31,32]}).units.chaat,1)
assert.equal(get({ids:[11,39]}).units.tandoor,1)

assert.equal(new Set(c.items.map(i=>i.name)).size,c.items.length)
const old={...c,version:2,items:c.items.slice(0,55),rates:{...c.rates,extra:2000}}
assert.deepEqual(normalize(normalize(old)),c)
assert.equal(get({extras:['extra','royalExtra']}).total,get({}).total)
const kitchen=opts=>get(opts).lines.find(([label])=>label==='हलवाई टीम')?.[1]??0
assert.equal(kitchen({n:50}),10000)
assert.equal(kitchen({n:200}),10000)
assert.equal(kitchen({n:201}),12500)
assert.equal(kitchen({n:50,mode:'staff',ids:[]}),0)
assert.equal(kitchen({n:50,ids:[17]}),0)
assert.equal(kitchen({n:50,mode:'delivery'}),0)
const early=quote({...c,kitchenMinimum:2500},{...sample,n:50})
assert.equal(get({n:50}).total-early.total,7500)

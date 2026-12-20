import assert from 'node:assert/strict'
import {defaults} from './catering-model.mjs'
import {initialDraft,publishConfig} from './catering-sync.mjs'
const store=new Map()
let stamp=0
const fs={doc:(_,collection,id)=>collection+'/'+id,
 serverTimestamp:()=>({toMillis:()=>stamp}),
 runTransaction:async(_,fn)=>{
 const writes=[]
 await fn({get:async key=>({data:()=>store.get(key)}),set:(k,v)=>writes.push([k,v])})
 for(const [k,v] of writes)store.set(k,v)
 stamp++
 }}
const draft=initialDraft(defaults)
draft.items[1].rate=18
await publishConfig(fs,{}, {draft,revision:0})
const inspect=k=>JSON.parse(store.get('cateringConfig/'+k).config.json)
assert.equal(inspect('public').items[1].rate,30)
assert.equal(inspect('private').items[1].rate,18)
assert.equal(inspect('private').margin,40)
assert.ok(!('margin' in inspect('public')))
assert.equal(inspect('public').items.length,191)
await assert.rejects(publishConfig(fs,{}, {draft,revision:0}),{code:'aborted'})
console.log('Catering sync tests passed')

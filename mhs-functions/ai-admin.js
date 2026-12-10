import {timingSafeEqual,createHash} from 'node:crypto';
import {getFirestore,FieldValue,FieldPath} from 'firebase-admin/firestore';
import {onRequest} from 'firebase-functions/v2/https';
import {defineSecret} from 'firebase-functions/params';

const secret=defineSecret('MHS_AI_ADMIN_KEY');
const hash=s=>createHash('sha256').update(s).digest();
const isObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const integer=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const str=(x,max)=>typeof x==='string'&&x.length<=max;
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const textField=(x,max)=>str(x,max)&&x.trim().length>0;
const image=x=>str(x,500)&&(x===''||(/^https:\/\//i.test(x)&&!/[\s\u0000-\u001f]/.test(x)));
const stamp=()=>FieldValue.serverTimestamp();
const revision=s=>s.updateTime?s.updateTime.seconds+':'+s.updateTime.nanoseconds:'';
const moneyFields={mrpPaise:{type:'integer',minimum:1,maximum:100000000},pricePaise:{type:'integer',minimum:1,maximum:100000000}};
const editable={name:{type:'string',minLength:1,maxLength:100},category:{type:'string',minLength:1,maxLength:80},...moneyFields,description:{type:'string',maxLength:2000},imageUrl:{type:'string',maxLength:500,description:'User-approved HTTPS product photo URL; empty string removes it.'},availableQty:{type:'integer',minimum:0,maximum:1000000},maxPerOrder:{type:'integer',minimum:1,maximum:100},active:{type:'boolean'},quickDelivery:{type:'boolean'}};
const pagination={limit:{type:'integer',minimum:1,maximum:50},afterId:{type:'string',maxLength:128}};
const schema=(properties,required=[])=>({type:'object',properties,required,additionalProperties:false});
const readOnly={readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false};
const write={readOnlyHint:false,destructiveHint:true,idempotentHint:false,openWorldHint:false};
const tools=[
 {name:'list_catalog',description:'List MHS catalog items, prices in paise, stock, category and revision. Includes draft items.',inputSchema:schema(pagination),annotations:readOnly},
 {name:'get_product',description:'Read one MHS catalog product and current revision before editing.',inputSchema:schema({productId:{type:'string'}},['productId']),annotations:readOnly},
 {name:'create_product',description:'Create a new draft catalog product with zero commission budget. Require owner approval before using. Prices in paise; no automatic publication. Idempotent using requestId.',inputSchema:schema({...editable,requestId:{type:'string',description:'Unique ID for this operation; reuse on retry.'}},['requestId','name','category','mrpPaise','pricePaise','availableQty','maxPerOrder']),annotations:{...write,idempotentHint:true}},
 {name:'update_product',description:'Update one approved product. Read current revision first; fails on concurrent changes. No payments, wallet, or commission edits. Prices in paise. Require owner approval.',inputSchema:schema({productId:{type:'string'},expectedRevision:{type:'string'},changes:schema(editable)},['productId','expectedRevision','changes']),annotations:write},
 {name:'list_order_summaries',description:'Read shopping order summaries with masked order references, status, totals and delivery schedule, without customer identity or payment references.',inputSchema:schema({limit:pagination.limit}),annotations:readOnly}
];
const byName=new Map(tools.map(t=>[t.name,t]));
function checkKeys(x,keys){assert(isObject(x)&&Object.keys(x).every(k=>keys.includes(k)),'Invalid arguments')}
function validate(p){
 assert(textField(p.name,100)&&textField(p.category,80),'Name/category required');
 assert(p.kind==='product','Only retail products supported');
 assert(integer(p.mrpPaise,1,100000000)&&integer(p.pricePaise,1,p.mrpPaise),'Invalid price');
 assert(str(p.description,2000)&&(image(p.imageUrl)||(str(p.imageUrl,65000)&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.imageUrl))),'Invalid description or photo URL');
 assert(integer(p.availableQty,0,1000000)&&integer(p.maxPerOrder,1,100),'Invalid quantity');
 assert(typeof p.active==='boolean'&&typeof p.quickDelivery==='boolean','Invalid visibility or delivery type');
}
function product(s){const p=s.data();return {id:s.id,revision:revision(s),name:p.name,category:p.category,kind:p.kind,mrpPaise:p.mrpPaise,pricePaise:p.pricePaise,description:p.description,imageUrl:typeof p.imageUrl==='string'&&p.imageUrl.startsWith('https://')?p.imageUrl:'',availableQty:p.availableQty,maxPerOrder:p.maxPerOrder,active:p.active===true,quickDelivery:p.quickDelivery===true}}
const iso=t=>t?.toDate?.()?.toISOString?.()||null;
function orderSummary(s){const p=s.data();return {orderReference:'MHS-'+hash(s.id).toString('hex').slice(0,12).toUpperCase(),status:p.status,totalPaise:p.totalPaise,deliveryPaise:p.deliveryPaise??null,payablePaise:p.payablePaise??null,createdAt:iso(p.createdAt),items:(p.lines||[]).map((l,i)=>({productId:l.productId,name:p.itemNames?.[i]||'',quantity:l.quantity,linePaise:l.linePaise,deliveryAt:iso(p.deliverySchedule?.find(v=>v.productId===l.productId)?.eta),deliveryStatus:p.deliverySchedule?.find(v=>v.productId===l.productId)?.status||null}))}}
async function page(db,collection,args,mapper){const limit=args.limit??25;assert(integer(limit,1,50),'Invalid limit');let q=db.collection(collection).orderBy(FieldPath.documentId());if(args.afterId!==undefined){assert(id(args.afterId),'Invalid cursor');q=q.startAfter(args.afterId)}const snap=await q.limit(limit+1).get();const rows=snap.docs.slice(0,limit);return {items:rows.map(mapper),nextAfterId:snap.docs.length>limit?rows.at(-1).id:null}}
export async function catalogAction(db,name,args){
 const spec=byName.get(name);assert(spec,'Unknown tool');checkKeys(args,Object.keys(spec.inputSchema.properties));for(const k of spec.inputSchema.required)assert(Object.hasOwn(args,k),'Missing '+k);
 if(name==='list_catalog')return page(db,'shopProducts',args,product);
 if(name==='list_order_summaries'){const n=args.limit??25;assert(integer(n,1,50),'Invalid limit');const s=await db.collection('shopPurchaseRequests').orderBy('createdAt','desc').limit(n).get();return {items:s.docs.map(orderSummary)}}
 const pub=db.collection('shopProducts'),priv=db.collection('shopProductPrivate'),audit=db.collection('privateAiAdminAudit');
 if(name==='get_product'){assert(id(args.productId),'Invalid ID');const s=await pub.doc(args.productId).get();assert(s.exists,'Product not found');return product(s)}
 if(name==='create_product'){
  assert(id(args.requestId),'Invalid request ID');
  assert(args.active!==true,'New products must be drafts; publish separately');
  assert(args.imageUrl===undefined||image(args.imageUrl),'Use an HTTPS photo URL');
  const p={kind:'product',description:'',imageUrl:'',quickDelivery:false,...Object.fromEntries(Object.entries(args).filter(([k])=>k!=='requestId')),active:false};validate(p);
  const key='ai_'+hash(args.requestId).toString('hex').slice(0,40),ref=pub.doc(key),log=audit.doc(key);
  const fingerprint=hash(JSON.stringify(Object.keys(p).sort().map(k=>[k,p[k]]))).toString('hex');
  await db.runTransaction(async tx=>{const [s,a]=await Promise.all([tx.get(ref),tx.get(log)]);if(a.exists){assert(s.exists&&a.data().fingerprint===fingerprint,'Request ID already used');return}assert(!s.exists,'Product ID collision');tx.create(ref,{...p,updatedAt:stamp()});tx.create(priv.doc(key),{costPaise:p.pricePaise,expensePaise:0,budgetBps:0,updatedAt:stamp()});tx.create(log,{action:'create_product',productId:key,fingerprint,createdAt:stamp()})});
  return {created:true,product:product(await ref.get()),note:'Draft. Cost placeholder equals selling price; confirm actual costing in admin before profit reporting.'};
 }
 assert(name==='update_product'&&id(args.productId)&&textField(args.expectedRevision,80),'Invalid revision or product ID');checkKeys(args.changes,Object.keys(editable));assert(Object.keys(args.changes).length>0,'No changes');assert(args.changes.imageUrl===undefined||image(args.changes.imageUrl),'Use an HTTPS photo URL');const ref=pub.doc(args.productId),costRef=priv.doc(args.productId),log=audit.doc();
 await db.runTransaction(async tx=>{const [s,c]=await Promise.all([tx.get(ref),tx.get(costRef)]);assert(s.exists&&c.exists,'Product or costing missing');assert(revision(s)===args.expectedRevision,'Product changed; fetch again');const old=s.data(),cost=c.data();const merged={...old,quickDelivery:old.quickDelivery===true,...args.changes};validate(merged);
 assert(integer(cost.costPaise,0,100000000)&&integer(cost.expensePaise,0,100000000)&&integer(cost.budgetBps,0,10000),'Invalid existing costing');
 assert(BigInt(merged.pricePaise)*10000n>=BigInt(cost.costPaise+cost.expensePaise)*10000n+BigInt(merged.pricePaise)*BigInt(cost.budgetBps),'Selling price violates existing cost/budget; review costing in Admin');
 tx.update(ref,{...args.changes,updatedAt:stamp()});tx.create(log,{action:'update_product',productId:ref.id,fields:Object.keys(args.changes),createdAt:stamp()})});
 return {updated:true,product:product(await ref.get())};
}
const versions=['2025-03-26','2025-06-18','2025-11-25'];
export const mhsAiAdmin=onRequest({region:'asia-south1',maxInstances:2,concurrency:10,timeoutSeconds:60,secrets:[secret]},async(req,res)=>{
 res.set('Cache-Control','no-store');
 const key=secret.value(),auth=req.get('authorization')||'';
 if(!key||key.length<32||!auth.startsWith('Bearer ')||!timingSafeEqual(hash(auth.slice(7)),hash(key))){res.set('WWW-Authenticate','Bearer');return res.status(401).json({error:'Unauthorized'})}
 if(req.method!=='POST'){res.set('Allow','POST');return res.status(405).end()}
 const q=req.body;if(!isObject(q)||q.jsonrpc!=='2.0'||typeof q.method!=='string')return res.status(400).json({jsonrpc:'2.0',id:null,error:{code:-32600,message:'Invalid Request'}});
 if(!Object.hasOwn(q,'id'))return res.status(202).end();
 if(q.id!==null&&typeof q.id!=='string'&&typeof q.id!=='number')return res.status(400).end();
 const answer=result=>res.json({jsonrpc:'2.0',id:q.id,result});
 if(q.method==='initialize')return answer({protocolVersion:versions.includes(q.params?.protocolVersion)?q.params.protocolVersion:versions.at(-1),capabilities:{tools:{listChanged:false}},serverInfo:{name:'mhs-ai-admin',version:'0.1.0'}});
 if(q.method==='ping')return answer({});
 if(q.method==='tools/list')return answer({tools});
 if(q.method==='tools/call'){try{const result=await catalogAction(getFirestore(),q.params?.name,q.params?.arguments??{});return answer({content:[{type:'text',text:JSON.stringify(result)}]})}catch(e){const message=e instanceof Error&&typeof e.code==='undefined'?e.message:'Operation unavailable; check admin settings';return answer({isError:true,content:[{type:'text',text:message}]})}}
 return res.json({jsonrpc:'2.0',id:q.id,error:{code:-32601,message:'Method not found'}});
});

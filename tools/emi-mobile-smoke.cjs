const {chromium}=require("playwright"),fs=require('fs'),assert=require('assert');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
for(const owner of [true,false]){
const page=await browser.newPage({viewport:{width:340,height:700}});page.setDefaultTimeout(2600);
page.on('pageerror',e=>console.log('PAGE',e.message));page.on('dialog',async d=>{console.log(d.message());await d.dismiss()});
await page.route('https://test.invalid/**',route=>route.fulfill({contentType:'text/html',body:'<button data-work="demo">Open</button><div id="work"></div>'}));await page.goto('https://test.invalid/');
for(const x of fs.readFileSync('event-admin.html','utf8').matchAll(/<style>([\s\S]*?)<\/style>/g))await page.addStyleTag({content:x[1]});
await page.addScriptTag({content:fs.readFileSync('party-work21.mjs','utf8').replaceAll('export function','function')});
await page.evaluate(owner=>{
let task={key:'water',uid:'u',name:'Test',title:'पानी',rev:2,state:'working',note:''},b={id:'demo',date:'2027-01-01',venueName:'Demo',guests:50,amount:1500};
window.store={'eventPrep/demo':{tasks:{water:task}},'eventClosing/demo':{closed:false},'eventLedger/base':{bid:'demo',who:'u',key:'water',title:'पानी',amount:400,kind:'खर्च',name:'Test',mode:'कैश',note:'',void:false}};
let subs=[];const snap=k=>({data:()=>store[k],id:k.split('/')[1]});
let f={collection:(_,s)=>s,doc:(s,k)=>s+'/'+(k||'other'),query:s=>s,where:()=>{},serverTimestamp:()=>({seconds:1,toDate:()=>new Date()}),onSnapshot:(k,o,fn)=>{subs.push(()=>fn({...snap(k),metadata:{},docs:Object.keys(store).filter(x=>x.startsWith(k+'/')).map(snap)}));subs.at(-1)();return ()=>{}},runTransaction:async(db,fn)=>{await fn({get:snap,update:(k,obj)=>{for(let [key,val] of Object.entries(obj)){if(key.startsWith('tasks.'))store[k].tasks.water=val;else store[k][key]=val}},set:(k,val)=>store[k]=val});subs.forEach(cb=>cb())}};
startWork({f,uid:'u',owner,name:'Test',bookings:()=>[b],today:()=>b.date,home:document.querySelector('#work')});
},owner);
let click=name=>page.getByRole('button',{name,exact:true}).last().click();
await click("Open");
for(const width of [320,360,390,430]){
 await page.setViewportSize({width,height:700});
 const size=await page.locator('dialog.prep-page').evaluate(d=>[d.offsetWidth,d.offsetHeight,d.scrollWidth<=d.clientWidth]);
 assert.deepEqual(size,[width,700,true]);
}
await click('✓ पूरा करें');assert.equal(await page.evaluate(()=>store['eventPrep/demo'].tasks.water.state),'working');await click('पूरा होने की पुष्टि करें');assert.equal(await page.evaluate(()=>store['eventPrep/demo'].tasks.water.state),'done');
assert.equal(await page.getByText('फिर खोलें',{exact:true}).count(),owner?1:0);
if(owner){await click('फिर खोलें');await click('दोबारा खोलें');assert.equal(await page.evaluate(()=>store['eventPrep/demo'].tasks.water.state),'pending');await click('हिसाब');await click('खर्च सुधारें');await page.getByPlaceholder('सही रकम').fill('350');await click('सुधार सेव करें');assert(await page.evaluate(()=>store['eventLedger/base'].void&&store['eventLedger/other'].amount===350));assert.equal(await page.evaluate(()=>store['eventLedger/other'].void),false);await page.locator('dialog').first().getByText(/खर्च ₹350/).first().waitFor();}
console.log('PASS',owner);await page.close()}
}finally{await browser.close()}
})()

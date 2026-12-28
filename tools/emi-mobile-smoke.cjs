const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..');
const customers=[{id:'demoaaA100000000001',name:'Demo Customer',mobile:'9000000001',accountStatus:'active',deliveryAddress:{area:'Mirzapur'}},{id:'demoaaB200000000002',name:'Demo Customer',mobile:'9000000001',accountStatus:'active'},{id:'demoaaC300000000003',name:'Legacy Customer',mobile:'9000000002'},{id:'blocked400000000000',name:'Blocked Customer',accountStatus:'blocked'}];
const labels=customers.slice(0,2).map((c,i)=>({id:c.id,kind:'customer',displayId:'MHS-C004'+(i+2),code:'MHS104'+(i+2)}));
const type={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
const auth='export const auth={app:{options:{}},currentUser:location.pathname.includes("admin")?{uid:"owner-fixture"}:null};export const db={};';
const data=`const cs=${JSON.stringify(customers)},labels=${JSON.stringify(labels)};
 export const get=async(db,c,id)=>c==='admins'?{id,name:'Owner',active:true}:c==='staff'?{id,name:'Agent',status:'active'}:c==='accountLabels'?labels.find(l=>l.id===id):null;
 export const list=async(db,c)=>c==='customers'?cs:c==='accountLabels'?labels:[];
 export const applyFor=async()=>{throw Error('Unexpected live write')};`;
const remote={
 'firebase-auth.js':'export const onAuthStateChanged=(a,f)=>queueMicrotask(()=>f(a.currentUser));export const getAuth=a=>({app:a,currentUser:{uid:"staff-fixture"}});export const setPersistence=async()=>{};export const browserSessionPersistence={};export const signOut=async()=>{};export const signInWithEmailAndPassword=async()=>{};',
 'firebase-app.js':'export const getApps=()=>[];export const initializeApp=(options,name)=>({options,name});',
 'firebase-firestore.js':'export const getFirestore=()=>({});export const doc=(...args)=>args;export const collection=(...args)=>args;export const getDocFromServer=async()=>({data:()=>null});export const getDocsFromServer=async()=>({docs:[]});export const query=(...args)=>args;export const where=(...args)=>args;export const serverTimestamp=()=>null;export const setDoc=async()=>{throw Error("Unexpected write")};export const runTransaction=async()=>{throw Error("Unexpected write")};',
 'firebase-functions.js':'export const getFunctions=()=>({});export const httpsCallable=(f,name)=>async()=>{if(name!=="emiSharedListV3")throw Error("Unexpected write");return {data:{rows:[{id:"demo-sale",customerName:"Fixture Agent Customer",mobile:"9000000003",productName:"Fridge",area:"Mirzapur",amountDue:3200,todayDue:3200,overdue:0}],today:[]}}};'
};
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});try{
 const context=await browser.newContext({viewport:{width:360,height:720},isMobile:true,hasTouch:true,deviceScaleFactor:2});
 await context.route('**/*',async route=>{const u=new URL(route.request().url()),file=path.basename(u.pathname);if(u.host!=='emi-fixture.local'){if(remote[file])return route.fulfill({body:remote[file],contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'}});return route.abort();}
 const stub={'firebase-config.js':auth,'company-session.js':auth,'app-check.js':'export const enableAppCheck=()=>{};','emi-data.mjs':data}[file];if(stub)return route.fulfill({body:stub,contentType:'text/javascript'});
 const p=path.resolve(root,'.'+u.pathname);if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return route.fulfill({status:404,body:''});return route.fulfill({path:p,contentType:type[path.extname(p)]||'application/octet-stream'});
 });
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const sizes=[320,360,390,430];
 async function fits(){for(const w of sizes){await page.setViewportSize({width:w,height:720});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`Page overflows at ${w}px`);}}
 const url='https://emi-fixture.local/';
 await page.goto(url+'home-service.html');
 for(const [w,h] of [[320,568],[360,640],[390,650],[430,740]]){
  await page.setViewportSize({width:w,height:h});
  const b=await page.evaluate(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right}};return {main:rect('.hs-main'),nav:rect('.hs-bottom'),head:rect('.hs-header'),amount:rect('#hd-amount'),advance:rect('#hd-advance'),picks:rect('.picks'),plans:rect('.hd-plans'),body:document.body.scrollHeight,docWidth:document.documentElement.scrollWidth,w:innerWidth,h:innerHeight}}); 
  console.log('Home screen',w,h,JSON.stringify(b));
  assert(b.docWidth<=w+1,'Horizontal overflow');
  assert(b.nav.bottom<=h+1&&b.main.bottom<=b.nav.top+1&&b.main.top>=b.head.bottom-1,'Viewport rows overlap');
  assert(b.amount.bottom<=b.nav.top+1&&b.advance.bottom<=b.nav.top+1,'Amount fields below initial visible screen');
  assert(b.picks.right<=w+1,'Product cards overflow');
  if(w===390&&process.env.EMI_SCREENSHOT)await page.screenshot({path:process.env.EMI_SCREENSHOT});
 }
 await page.setViewportSize({width:390,height:650});
 await page.locator('[data-pick="फ्रिज"]').click();await page.locator('#hd-amount').fill('20000');assert.equal(await page.locator('#hd-advance').inputValue(),'4000');assert.match(await page.locator('#hd-180').innerText(),/105/);await page.locator('.request>summary').click();assert(await page.locator('#hd-name').isVisible());assert(await page.locator('.hs-bottom').isVisible());await page.locator('#hd-name').click();await page.setViewportSize({width:390,height:355});assert(!(await page.locator('.hs-bottom').isVisible()),'Keyboard should free navigation space');await page.setViewportSize({width:390,height:650});await page.locator('#hd-name').blur();assert(await page.locator('.hs-bottom').isVisible());await page.locator('#hd-submit').scrollIntoViewIfNeeded();assert(await page.locator('#hd-submit').evaluate(e=>e.getBoundingClientRect().bottom<=document.querySelector('.hs-bottom').getBoundingClientRect().top+1),'Submit covered by navigation');await fits();
 await page.goto(url+'installment-admin.html');await page.locator('#newApplication').click();assert(await page.locator('#findCustomer').isVisible());assert.equal(await page.locator('#customer').inputValue(),'');assert(!(await page.locator('#itemName').isVisible()));assert(!(await page.locator('#modalForm button[type=submit]').isVisible()));assert.equal(await page.locator('#modal select#customer').count(),0);
 for(const w of sizes){await page.setViewportSize({width:w,height:720});let b=await page.locator('#modal').boundingBox();assert(Math.abs(b.width-w)<2,`dialog width ${b.width} at ${w}px`);assert(Math.abs(b.height-720)<2);}
 await page.locator('#findCustomer').fill('9000000001');assert.equal(await page.locator('.customer-option').count(),2);assert.match(await page.locator('.customer-pick-results').innerText(),/C0042/);assert.match(await page.locator('.customer-pick-results').innerText(),/C0043/);await page.locator('.customer-option').filter({hasText:'C0043'}).click();assert.equal(await page.locator('#customer').inputValue(),customers[1].id);assert(await page.locator('#itemName').isVisible());assert(await page.locator('#modalForm button[type=submit]').isVisible());await page.locator('#sale').fill('20000');assert.equal(await page.locator('#advance').inputValue(),'4000');await page.locator('.customer-change').click();assert.equal(await page.locator('#customer').inputValue(),'');await page.locator('#findCustomer').fill('MHS-C0042');await page.locator('.customer-option').click();assert.equal(await page.locator('#customer').inputValue(),customers[0].id);await page.locator('#dismiss').click();assert(!(await page.locator('#modal').isVisible()));await fits();
 await page.goto(url+'installment-staff.html');await page.locator('#staffRows [data-collect]').waitFor();await fits();await page.locator('#staffRows [data-collect]').click();assert(await page.locator('#modal').isVisible());assert(await page.locator('#modalForm button[type=submit]').isVisible());await page.locator('#dismiss').click();assert.equal(errors.length,0,errors.join('\n'));console.log('PASS: phone widths 320–430px, full-screen delivery, explicit customer choice, duplicate identity, exact quote, customer request and agent payment dialog');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

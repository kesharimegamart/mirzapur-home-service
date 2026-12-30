const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..');
const customers=[{id:'demoaaA100000000001',name:'Demo Customer',mobile:'9000000001',accountStatus:'active',deliveryAddress:{area:'Mirzapur'}},{id:'demoaaB200000000002',name:'Demo Customer',mobile:'9000000001',accountStatus:'active'},{id:'demoaaC300000000003',name:'Legacy Customer',mobile:'9000000002'},{id:'blocked400000000000',name:'Blocked Customer',accountStatus:'blocked'}];
const labels=customers.slice(0,2).map((c,i)=>({id:c.id,kind:'customer',displayId:'MHS-C004'+(i+2),code:'MHS104'+(i+2)}));
const type={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
const auth='export const auth={app:{options:{}},currentUser:location.pathname.includes("admin")?{uid:"owner-fixture"}:location.pathname.includes("installments")?{uid:"demoaaA100000000001"}:null};export const db={};';
const start=Math.floor((Date.now()+19800000)/86400000);
const fixtureAccount={id:'demo-sale',customerUid:customers[0].id,customerName:customers[0].name,customerMobile:customers[0].mobile,productName:'Demo Fridge',cashPrice:600000,total:686400,paid:184000,advance:120000,days:180,pricingVersion:2,startDay:start,lastReceiptId:'fixture-receipt',docs:{identity:true,cheque:true,photos:true,agreement:true}};
const fixtureReceipt={id:'fixture-receipt',accountId:'demo-sale',customerUid:customers[0].id,amount:64000,paidAfter:184000,method:'cash',collectorName:'Demo Agent',createdAt:{seconds:Math.floor(Date.now()/1000)}};
const data=`const account=${JSON.stringify(fixtureAccount)},receipt=${JSON.stringify(fixtureReceipt)},cs=${JSON.stringify(customers)},labels=${JSON.stringify(labels)};
 export const get=async(db,c,id)=>c==='mhsEmiPrintV1'?{id,agreementDate:'2025-02-14',billNo:'INV-1',warranty:'Demo warranty',billDate:'2025-02-14'}:c==='admins'?{id,name:'Owner',active:true}:c==='staff'?{id,name:'Agent',status:'active'}:c==='accountLabels'?labels.find(l=>l.id===id):c==='customers'?cs.find(x=>x.id===id):null;
 export const list=async(db,c)=>c==='customers'?cs:c==='accountLabels'?labels:c==='staff'?[{id:'staff-fixture',name:'Demo Agent',status:'active'}]:c==='mhsEmiCashV1'?[{id:'staff-fixture',received:1000000,handed:950000}]:c==='mhsEmiHandoverV1'?[{id:'cash_fixture',staffUid:'staff-fixture',amount:950000,createdAt:{seconds:Math.floor(Date.now()/1000)}}]:c==='mhsEmiAccountV1'?[account]:c==='mhsEmiReceiptV1'?[receipt]:[];
 export const applyFor=async()=>{throw Error('Unexpected live write')};`;
const remote={
 'firebase-auth.js':'export const onAuthStateChanged=(a,f)=>queueMicrotask(()=>f(a.currentUser));export const getAuth=a=>({app:a,currentUser:{uid:"staff-fixture"}});export const setPersistence=async()=>{};export const browserSessionPersistence={};export const signOut=async()=>{};export const signInWithEmailAndPassword=async()=>{};',
 'firebase-app.js':'export const getApps=()=>[];export const initializeApp=(options,name)=>({options,name});',
 'firebase-firestore.js':'export const onSnapshot=()=>()=>{};export const getFirestore=()=>({});export const doc=(...args)=>args;export const collection=(...args)=>args;export const getDocFromServer=async()=>({data:()=>null});export const getDocsFromServer=async()=>({docs:[]});export const query=(...args)=>args;export const where=(...args)=>args;export const limit=n=>n;export const serverTimestamp=()=>null;export const setDoc=async()=>{throw Error("Unexpected write")};export const runTransaction=async()=>{throw Error("Unexpected write")};',
 'firebase-functions.js':'export const getFunctions=()=>({});export const httpsCallable=(f,name)=>async(data)=>{if(name==="emiAgentLimitV5"&&data.action==="read")return {data:{limit:1000000,version:1}};if(name==="emiCloseDayV5"&&data.action==="read")return {data:{closed:false}};if(name!=="emiSharedListV4")throw Error("Unexpected write");return {data:{rows:[{id:"demo-sale",customerName:"Fixture Agent Customer",mobile:"9000000003",productName:"Fridge",area:"Mirzapur",amountDue:3200,todayDue:3200,overdue:0,daily:3200,customerCode:"C0042",revision:"fixture-receipt",options:[{days:1,actual:1,amount:3200},{days:5,actual:5,amount:16000},{days:10,actual:10,amount:32000},{days:20,actual:20,amount:64000}]}],today:[]}}};'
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
 assert(fs.readFileSync(path.join(root,'index.html'),'utf8').includes('installment-request.html'),'Public installment link missing');
 assert(fs.readFileSync(path.join(root,'home-service.html'),'utf8').includes('url=./'),'Dormant home service should redirect');
 await page.goto(url+'installment-request.html');
 for(const [w,h] of [[320,568],[360,640],[390,650],[430,740]]){
  await page.setViewportSize({width:w,height:h});
  const b=await page.evaluate(()=>{const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right}};return {main:rect('.hs-main'),nav:rect('.hs-bottom'),head:rect('.hs-header'),amount:rect('#hd-amount'),advance:rect('#hd-advance'),picks:rect('.picks'),plans:rect('.hd-plans'),body:document.body.scrollHeight,docWidth:document.documentElement.scrollWidth,w:innerWidth,h:innerHeight}}); 
  console.log('Home screen',w,h,JSON.stringify(b));
  assert(b.docWidth<=w+1,'Horizontal overflow');
  assert(b.nav.bottom<=h+1&&b.main.bottom<=b.nav.top+1&&b.main.top>=b.head.bottom-1,'Viewport rows overlap');
  assert(b.amount.bottom<=b.nav.top+1&&b.advance.bottom<=b.nav.top+1,'Amount fields below initial visible screen');
  assert(b.picks.right<=w+1,'Product cards overflow');
  if(w===390&&process.env.EMI_SCREENSHOT)await page.screenshot({path:process.env.EMI_SCREENSHOT});
  const team=page.locator('#emi-team summary');
  await team.tap();
  for(const href of ['installment-admin.html','installment-staff.html']){
   const entry=page.locator('#emi-team a[href="'+href+'"]');
   await entry.waitFor({state:'visible',timeout:3000});
   await entry.tap({trial:true});
   const box=await entry.boundingBox();
   assert(box.height>=44 && box.x>=0 && box.x+box.width<=w+1 && box.y+box.height<=b.nav.top+1,'Team login hidden at '+w);
  }
  await team.tap();
  await page.locator('.hs-main').evaluate(el=>el.scrollTop=0);
 }
 await page.setViewportSize({width:390,height:650});
 await page.locator('[data-pick="फ्रिज"]').click();await page.locator('#hd-amount').fill('20000');assert.equal(await page.locator('#hd-advance').inputValue(),'4000');assert.match(await page.locator('#hd-180').innerText(),/105/);await page.locator('.request>summary').click();assert(await page.locator('#hd-name').isVisible());assert(await page.locator('.hs-bottom').isVisible());await page.locator('#hd-name').click();await page.setViewportSize({width:390,height:355});assert(!(await page.locator('.hs-bottom').isVisible()),'Keyboard should free navigation space');await page.setViewportSize({width:390,height:650});await page.locator('#hd-name').blur();assert(await page.locator('.hs-bottom').isVisible());await page.locator('#hd-submit').scrollIntoViewIfNeeded();assert(await page.locator('#hd-submit').evaluate(e=>e.getBoundingClientRect().bottom<=document.querySelector('.hs-bottom').getBoundingClientRect().top+1),'Submit covered by navigation');await fits();
 await page.goto(url+'installments.html');
 await page.locator('#search').fill('फ्रिज');
 assert.equal(await page.locator('.em-options div a').count(),1);
 await page.locator('[data-budget="30"]').click();
 assert.equal(await page.locator('.em-options div a').count(),0);
 await page.locator('nav a').first().click();
 await page.waitForURL(url+'installment-request.html');
 await page.goto(url+'installment-admin.html');
 await page.locator('#adminDesk').waitFor();
 await fits();
 await page.locator('#newApplication').click();assert(await page.locator('#findCustomer').isVisible());assert.equal(await page.locator('#customer').inputValue(),'');assert(!(await page.locator('#itemName').isVisible()));assert(!(await page.locator('#modalForm button[type=submit]').isVisible()));assert.equal(await page.locator('#modal select#customer').count(),0);
 for(const w of sizes){await page.setViewportSize({width:w,height:720});let b=await page.locator('#modal').boundingBox();assert(Math.abs(b.width-w)<2,`dialog width ${b.width} at ${w}px`);assert(Math.abs(b.height-720)<2);}
 await page.locator('#findCustomer').fill('9000000001');assert.equal(await page.locator('.customer-option').count(),2);assert.match(await page.locator('.customer-pick-results').innerText(),/C0042/);assert.match(await page.locator('.customer-pick-results').innerText(),/C0043/);await page.locator('.customer-option').filter({hasText:'C0043'}).click();assert.equal(await page.locator('#customer').inputValue(),customers[1].id);assert(await page.locator('#itemName').isVisible());assert(await page.locator('#modalForm button[type=submit]').isVisible());await page.locator('#sale').fill('20000');assert.equal(await page.locator('#advance').inputValue(),'4000');await page.locator('.customer-change').click();assert.equal(await page.locator('#customer').inputValue(),'');await page.locator('#findCustomer').fill('MHS-C0042');await page.locator('.customer-option').click();assert.equal(await page.locator('#customer').inputValue(),customers[0].id);
 await page.locator('#itemName').fill('Demo Machine');await page.locator('#serial').fill('MODEL-123');await page.locator('#sale').fill('6000');await page.locator('#cost').fill('4321');assert.equal(await page.locator('#address').inputValue(),'Mirzapur');await page.locator('#period').selectOption('180');await page.locator('#agrBill').fill('B-123');await page.locator('#agrBank').fill('Demo Bank');await page.locator('#agrCheque').fill('000012');await page.locator('#agrChequeAmount').fill('5664');await page.locator('#method').selectOption('upi');await page.locator('#check0').check();await page.locator('#check1').check();await page.locator('#check2').check();
 await page.evaluate(()=>window.print=()=>{window.printCalled=true});await page.locator('#prepareAgreement').click();await page.waitForFunction(()=>window.printCalled===true);const agreement=await page.locator('#emiPrint').textContent();for(const v of ['09BUAPK6065L1Z9','C0042','Demo Machine','MODEL-123','₹6,864','₹5,664','₹32','000012','B-123','UPI','ग्राहक हस्ताक्षर'])assert(agreement.includes(v),v);assert(!agreement.includes('4,321'),'Private cost must never print');assert(!(await page.locator('#check3').isChecked()),'Printing is not signature confirmation');await page.locator('#check3').check();await page.locator('#agrBill').fill('B-124');assert(!(await page.locator('#check3').isChecked()),'Changed agreement invalidates signature confirmation');
 await page.emulateMedia({media:'print'});assert(await page.locator('#emiPrint').isVisible());assert(!(await page.locator('#modal').isVisible()));const pdf=await page.pdf({format:'A4',preferCSSPageSize:true,printBackground:true,...(process.env.AGREEMENT_PDF?{path:process.env.AGREEMENT_PDF}:{})});const pages=(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length;assert.equal(pages,1,'Agreement must fit a single A4 sheet');await page.emulateMedia({media:'screen'});await page.evaluate(()=>document.querySelector('#emiPrint')?.remove());
 await page.locator('#dismiss').click();assert(!(await page.locator('#modal').isVisible()));await fits();
 await page.locator('#nav-accounts').click();
 await page.locator('#accountRows [data-open]').first().click();
 await page.locator('#agreement').click();
 await page.locator('#agrDate').waitFor();
 assert.equal(await page.locator('#agrDate').inputValue(),'2025-02-14');
 assert.equal(await page.locator('#agrBill').inputValue(),'INV-1');
 assert.equal(await page.locator('#agrWarranty').inputValue(),'Demo warranty');
 assert(await page.locator('#agrDate').evaluate(e=>e.readOnly));
 assert.equal(await page.locator('#agrCheque').inputValue(),'');
 await page.locator('#dismiss').click();
 await page.locator('#nav-cash').click();await page.locator('[data-cash="staff-fixture"]').click();await page.locator('#handoverAmount').fill('400');assert.match(await page.locator('#cashPreview').innerText(),/100/);await page.locator('#dismiss').click();await page.locator('[data-guard="staff-fixture"]').click();assert.equal(await page.locator('#allowedCash').inputValue(),'10000');await page.locator('#dismiss').click();await page.locator('summary').filter({hasText:'जमा का विवरण'}).click();await page.locator('[data-fix-office="cash_fixture"]').click();assert.equal(await page.locator('#officeCorrected').inputValue(),'9500');await page.locator('#dismiss').click();await fits();
 await page.goto(url+'installment-staff.html');await page.locator('#staffRows [data-collect]').waitFor();await fits();await page.locator('#staffRows [data-collect]').click();assert(await page.locator('#modal').isVisible());assert(await page.locator('#modalForm button[type=submit]').isVisible());await page.locator('[data-preset="64000"]').click();assert.equal(await page.locator('#amount').inputValue(),'640');await page.locator('#dismiss').click();await page.goto(url+'installments.html?tab=account');await page.locator('#ownProfile').click();assert(await page.locator('.em-profile-hero').isVisible());assert(!(await page.getByText('No active plan').count()));await page.locator('#nav').getByText('मेरी किस्तें').click();await page.locator('[data-open]').first().click();assert(await page.locator('.em-calendar').isVisible());await page.locator('[data-day]').first().click();assert(await page.locator('#calendarDetail').isVisible());assert.match(await page.locator('#view').innerText(),/राशि प्राप्त की[\s\S]*Demo Agent/);await page.locator('[data-print]').first().click();assert(await page.locator('.receipt-poster').isVisible());assert.match(await page.locator('.receipt-poster').innerText(),/राशि प्राप्त की[\s\S]*Demo Agent/);await page.locator('#dismiss').click();await page.evaluate(()=>window.print=()=>{});await page.locator('#statement').click();assert(await page.locator('#emiPrint').count());assert.match(await page.locator('#emiPrint').innerText(),/राशि प्राप्त की[\s\S]*Demo Agent/);await fits();assert.equal(errors.length,0,errors.join('\n'));console.log('PASS: phone widths 320–430px, full-screen delivery, explicit customer choice, duplicate identity, exact quote, customer request and agent payment dialog');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

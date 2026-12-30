const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..');
const mock=[
 {id:'mango',name:'The Mango Tree',address:'Dharupur, near Reliance petrol pump, Mirzapur',ready:true,active:true,venuePrice:60000,platePrice:300,capacity:300,minGuests:50,facilities:['6 Guest Rooms','1 Swimming Pool','2 Gardens'],services:[{name:'DJ',price:3000,events:[]},{name:'Chairs',price:0,included:true,unit:'piece',quantity:100,events:['Birthday']},{name:'Extra Chairs',price:20,unit:'piece',events:[]},{name:'Generator',price:1200,unit:'hour',events:['Birthday']}],events:['Birthday','Wedding','Meeting'],terms:[],media:[{kind:'image',url:'https://fixture.local/photo.webp'}]},
 {id:'ridhbhav',name:'RIDHBHAV PALACE',address:'Baghel ki Gali, Wellesleyganj, near Hindu Balika School, Mirzapur',ready:true,active:true,venuePrice:15000,platePrice:200,capacity:300,minGuests:50,facilities:['AC Hall'],services:[],events:['Birthday','Wedding','Meeting'],terms:[],media:[]},
 {id:'vrindavan',name:'Vrindavan Garden',address:'Chunar Road, opposite Binani College, Bharuhna, Mirzapur',ready:true,active:true,venuePrice:110000,platePrice:300,capacity:800,minGuests:100,facilities:['4 AC Rooms'],services:[],events:['Birthday','Wedding','Meeting'],terms:[],media:[]}
];
const adminAppMock='export const initializeApp=()=>({});export const deleteApp=async()=>{};';
const adminAuthMock='export const signInWithEmailAndPassword=async()=>{};export const signOut=async()=>{};export const getAuth=()=>({});export const setPersistence=async()=>{};export const inMemoryPersistence={};export const createUserWithEmailAndPassword=async()=>{};export const deleteUser=async()=>{};export const EmailAuthProvider={};export const reauthenticateWithCredential=async()=>{};export const updatePassword=async()=>{};';
const sessionMock='const u={getIdTokenResult:async()=>({claims:{auth_time:123}}),uid:"fixture-user",email:"fixture@example.invalid"};export const db={};export const auth={currentUser:u,onAuthStateChanged:cb=>queueMicrotask(()=>cb(u))};';
const sdk=(defaults)=>`
 const venues=${JSON.stringify(mock)},records=[],staffRecords=[],admin=location.pathname.endsWith('event-admin.html'),agent=new URLSearchParams(location.search).get('role')==='agent';
 const team={active:true,role:'manager',name:'Test Agent',email:'fixture@example.invalid',canConfirm:true};
 const master=[{id:'generator',name:'Generator',category:'Utilities & Comfort',unit:'hour',price:2000,active:true},{id:'coffee-machine',name:'Coffee Machine',category:'Food & Live Counters',unit:'set',price:2500,active:true},{id:'dosa-tawa',name:'Dosa Tawa',category:'Food & Live Counters',unit:'set',price:null,active:true},{id:'heater',name:'Room / Outdoor Heater',category:'Utilities & Comfort',unit:'piece',price:0,active:true},{id:'fan',name:'Pedestal Fan',category:'Utilities & Comfort',unit:'piece',price:1500,active:false}];
 const original=${JSON.stringify(defaults)};
 const configs={public:{config:{open:true,json:JSON.stringify({...original,masterServices:master})},updatedAt:{toMillis:()=>100}},private:{config:{json:JSON.stringify({...original,margin:40,masterServices:master})},updatedAt:{toMillis:()=>100}}};

 export const collection=(db,id)=>({col:id,id});export const query=q=>q;export const where=()=>{};
 export const doc=(db,col,id)=>db.col?{col:db.col,id:col||'test-booking'}:{col,id};
 const ist=new Date(Date.now()+19800000),bookDay=new Date(Date.UTC(ist.getUTCFullYear(),ist.getUTCMonth()+1,15)).toISOString().slice(0,10);
 const occupied=[{id:'mango_'+bookDay+'_morning',booked:true,bookingId:'fixture-existing-booking'}];
 export const getDocsFromServer=async q=>({metadata:{fromCache:false},docs:(q.col==='eventVenues'?venues:q.col==='eventBookings'?records:q.col==='eventStaffBookings'?staffRecords:q.col==='eventSlots'?occupied:q.col==='homeServicePackages'?[{id:'fixture-live',name:'Test Custom Package',price:599,validityDays:30,items:[{name:'Test Item',quantity:'1',day:'Monday'}],active:true},{id:'fixture-inactive',name:'Hidden Package',price:100,validityDays:30,items:[{name:'Item',quantity:'1',day:'Monday'}],active:false}]:[]).map(v=>({id:v.id,data:()=>v}))});
 const value=q=>q.col==="eventSessions"&&q.id==="fixture-user"?{login:123}:q.col==='businessSettings'?{whatsappEnabled:true,serviceWhatsApp:'918810916070',plans:[{id:'monthly',name:'Test Delivery Plan',price:399,days:30,services:6}]}:q.col==='admins'&&!agent?{active:true}:q.col==='eventTeam'&&agent?team:q.col==='cateringConfig'&&(q.id==='public'||admin&&!agent)?configs[q.id]:undefined;
 export const getDocFromServer=async q=>({exists:()=>value(q)!==undefined,data:()=>value(q),metadata:{fromCache:false}});
 export const onSnapshot=(q,...args)=>{const cb=args.find(x=>typeof x==='function');((q.col==="eventSessions"||q.col==="eventTeam")&&q.id==='fixture-user'?getDocFromServer(q):getDocsFromServer(q)).then(cb);return ()=>{}};
 export const serverTimestamp=()=>null;
 export const setDoc=async(ref,data)=>{window.__mockVenueSaved=data;const v={...data,id:ref.id},i=venues.findIndex(x=>x.id===ref.id);if(i>=0)venues[i]=v;else venues.push(v)};
 export const runTransaction=async(db,fn)=>{const writes=[];await fn({get:async ref=>({data:()=>value(ref),exists:()=>value(ref)!==undefined}),set:(ref,data)=>writes.push({ref,data}),delete:()=>{}});if(writes.some(w=>w.ref.col==='cateringConfig')){window.__mockConfigWrites=writes;for(const {ref,data} of writes)configs[ref.id]={...data,updatedAt:{toMillis:()=>101}};}else window.__mockBookingWrites=writes;for(const {ref,data} of writes){if(ref.col==='eventBookings')records.push({...data,id:ref.id});if(ref.col==='eventStaffBookings')staffRecords.push({...data,id:ref.id})}};
 `;
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
 const result=[];
 const {defaults,quote}=await import('../catering-model.mjs');const sdkMock=sdk(defaults);
 const {scheduledQuote}=await import('../meal-schedule.mjs');
 const ids=['chaat','tandoor'].map(station=>defaults.items.findIndex(i=>i.enabled&&i.station===station));
 const expected=quote(defaults,{n:100,mode:'full',ids,team:'normal',plates:'china',buffet:true,level:0});
 const costWords=/transport|ट्रांसपोर्ट|हलवाई|गैस|internal cost|profit/i;
 for(const width of [320,360,390,430,600,768,1280]){
 const context=await browser.newContext({viewport:{width,height:width>700?850:760},isMobile:width<=600,hasTouch:width<=600,deviceScaleFactor:1});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{window.__mockCopiedQuote=text;}}}));
 await page.route('**/*',async route=>{
 const u=new URL(route.request().url());
 if(u.hostname==='www.gstatic.com'&&u.pathname.endsWith('firebase-app.js'))return route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:adminAppMock});
 if(u.hostname==='www.gstatic.com'&&u.pathname.endsWith('firebase-auth.js'))return route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:adminAuthMock});
 if(u.hostname==='mhs.local'&&u.pathname.endsWith('/event-login-session.mjs'))return route.fulfill({contentType:'text/javascript',body:sessionMock});
 if(u.hostname==='mhs.local'&&u.pathname.endsWith('/app-check.js'))return route.fulfill({contentType:'text/javascript',body:'export const enableAppCheck=()=>{};'});
 if(u.hostname==='www.gstatic.com'&&u.pathname.endsWith('firebase-firestore.js'))return route.fulfill({status:200,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:sdkMock});
 if(u.pathname.endsWith('/firebase-config.js')&&u.hostname==='mhs.local')return route.fulfill({contentType:'text/javascript',body:'export const db={};'});
 if(u.hostname==='fixture.local'&&u.pathname==='/photo.webp')return route.fulfill({contentType:'image/webp',...(fs.existsSync(path.join(root,'banquet.webp'))?{path:path.join(root,'banquet.webp')}:{body:''})});
 if(u.hostname!=='mhs.local')return route.abort();
 const name=u.pathname==='/'?'index.html':u.pathname.slice(1);
 const file=path.join(root,name);
 if(!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:'not found'});
 const ext=path.extname(file);return route.fulfill({path:file,contentType:{'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp'}[ext]||'text/plain'});
 });
 const check=async(name)=>{
 const dim=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,overflow:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1&&getComputedStyle(e).position!=='fixed'&&!e.closest('.media')}).slice(0,4).map(e=>e.id||e.className||e.tagName)}));
 assert.ok(dim.scroll<=dim.width+1,name+' '+width+' overflow '+JSON.stringify(dim));assert.equal(errors.length,0,name+' '+width+' '+errors.join(';'));
 };
 // Render the real account markup using mock visible states; no customer data or login required.
 const accountPreview='http://mhs.local/customer-account.html?theme-preview=1';
 await page.route(accountPreview,route=>route.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(root,'customer-account.html'),'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'')}));
 await page.goto(accountPreview,{waitUntil:'load'});
 await page.evaluate(()=>{document.getElementById('accountLoader').hidden=true;document.getElementById('loginPanel').classList.remove('hide')});
 assert.equal(await page.locator('.mhs-account-brand img').getAttribute('src'),'events-logo.svg?v=4');
 assert.equal(await page.locator('meta[name="theme-color"]').getAttribute('content'),'#a71935');
 assert.match(await page.locator('header').evaluate(e=>getComputedStyle(e).backgroundImage),/rgb\(101, 17, 35\)/);
 assert.equal(await page.locator('#registerLink').evaluate(e=>getComputedStyle(e).color),'rgb(255, 255, 255)');
 await check('customer login red theme');
 await page.evaluate(()=>{
   document.getElementById('loginPanel').classList.add('hide');document.getElementById('accountPanel').classList.remove('hide');
   document.getElementById('customerGreeting').textContent='नमस्ते, Test Customer Name';
   document.getElementById('customerDisplayId').textContent='MHS-TEST';
   document.getElementById('customerNoticeReopen').hidden=false;document.getElementById('customerPushOffer').hidden=false;document.getElementById('homePlan').textContent='No active plan';
   for(const sel of ['#requestPanel','#validitySummary','#referralPanel','#paymentHistory','#serviceHistory','#accountDetails','#addressPanel','#accountTools']){const el=document.querySelector(sel);if(el)(['#validitySummary','#paymentHistory','#serviceHistory'].includes(sel)?el.closest('.dash-card'):el)?.classList.add('tab-off');}
   const nav=document.getElementById('mobileNav');for(const label of ['Home','Service','Plan','Referral','History','Profile']){const b=document.createElement('button');b.setAttribute('aria-pressed',String(label==='Home'));const i=document.createElement('span');i.className='nav-symbol';i.textContent='⌂';b.append(i,label);nav.append(b);}
 });
 assert.match(await page.locator('.customer-hero').evaluate(e=>getComputedStyle(e).backgroundImage),/rgb\(101, 17, 35\)/);
 assert.equal(await page.locator('#customerPushEnable').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(167, 25, 53)');
 assert.equal(await page.locator('#accountPanel').evaluate(e=>getComputedStyle(e).paddingLeft),'0px');
 assert.equal(await page.locator('.home-quick > :is(a,button)').count(),6);
 assert.equal(await page.locator('.member-cta').getAttribute('href'),'payment-request.html');
 assert.equal(await page.locator('#mobileNav').evaluate(e=>getComputedStyle(e).position),width<=650?'fixed':'static');
 if(width<=650){
  const bar=await page.locator('#mobileNav').boundingBox();
  assert.ok(bar.height>=50 && bar.height<=75 && Math.abs(bar.y+bar.height-page.viewportSize().height)<2,JSON.stringify(bar));
  await page.locator('#quickService').click({trial:true,timeout:3000});
  await page.locator('.member-cta').click({trial:true,timeout:3000});
 }
 await check('customer dashboard red theme');
 await page.unroute(accountPreview);
 if(width===390){
  // First paint remains usable even if the catalogue module and banner images fail.
  const blockModule='**/events-home.mjs?*',blockImages='**/*-mobile.webp';
  await page.route(blockModule,r=>r.abort());
  await page.route(blockImages,r=>r.abort());
  await page.goto('http://mhs.local/',{waitUntil:'domcontentloaded'});
  assert.equal(await page.locator('#venueCards .venue-card').count(),3);
  assert.ok(!(await page.locator('#venueCards').innerText()).includes('Loading venues'));
  assert.ok(!(await page.locator('#venueCards').innerText()).includes('₹'));
  for(const selector of ['.hero','.catering-feature-card']){
   const css=await page.locator(selector).evaluate(e=>({color:getComputedStyle(e).backgroundColor,image:getComputedStyle(e).backgroundImage}));
   assert.equal(css.color,'rgb(101, 17, 35)');
   assert.ok(!css.image.includes('url('),css.image);
  }
  assert.equal(await page.locator('.hero-menu-button').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(167, 25, 53)');
  await check('homepage without photos or catalogue script');
  await page.unroute(blockModule);await page.unroute(blockImages);
 }
 await page.goto('http://mhs.local/',{waitUntil:'domcontentloaded'});await page.locator('#venueCards .venue-card').first().waitFor();await page.getByText('₹60,000',{exact:false}).waitFor();await check('home');
 const layout=await page.evaluate(()=>({header:Math.round(document.querySelector('.customer-top').getBoundingClientRect().height),hero:Math.round(document.querySelector('.hero').getBoundingClientRect().height),venuesTop:Math.round(document.querySelector('#venues').getBoundingClientRect().top),navHeight:Math.round(document.querySelector('.mobile-bottom').getBoundingClientRect().height),firstVenueHeight:Math.round(document.querySelector('.venue-card').getBoundingClientRect().height)}));
 assert.equal(await page.locator('#venueCards .venue-card').count(),3);assert.equal(await page.locator('.hero .actions a').count(),2);
 if(width<=600){assert.ok(layout.header<=60);assert.ok(layout.hero<=240);assert.ok(layout.venuesTop<430);await page.locator('.mobile-nav summary').click();assert.ok(await page.locator('.mobile-nav[open]').count());await page.locator('.mobile-nav summary').click();}
 
 // The retired Home Service page redirects to Catering. Keep coverage for both configurations.
 const homeService=page.locator('.service-switch a[href="home-service.html"]');
 if(await homeService.count()){
  await page.locator('.service-switch a[href="home-service.html"]').click();
  await page.waitForURL('**/home-service.html');
  assert.equal(await page.locator('.hs-actions a').count(),4);
  assert.equal(await page.locator('.hs-login').innerText(),'Customer Login');
  assert.equal(await page.locator('.hs-login').getAttribute('href'),'customer-account.html');
  assert.equal(await page.locator('.service-switch a[aria-current="page"]').innerText(),'Home Service');
  await page.locator('#deliveryPlans .hs-plan').first().waitFor();
  assert.match(await page.locator('#deliveryPlans').innerText(),/Test Delivery Plan/);
  await page.locator('#customPackageList .hs-package').first().waitFor();
  assert.equal(await page.locator('#customPackageList .hs-package').count(),1);
  assert.match(await page.locator('#customPackageList').innerText(),/Test Custom Package/);
  assert.ok(!(await page.locator('#customPackageList').innerText()).includes('Hidden Package'));
  await check('home service packages');
  await page.locator('.service-switch a[href="./"]').click();
 }else{
  assert.equal(await page.locator('.service-switch a[aria-current="page"]').getAttribute('href'),'./');
  assert.equal(await page.locator('.service-switch a[href="installment-request.html"]').count(),1);
  assert.ok(await page.locator('a[href="event-admin.html"]:visible').count());
  await page.goto('http://mhs.local/home-service.html',{waitUntil:'domcontentloaded'});
 }
 await page.waitForURL('http://mhs.local/');
 await page.getByText('₹60,000',{exact:false}).waitFor();
 await page.locator('.venue-card').first().getByRole('link',{name:'हॉल / लॉन देखें'}).click();await page.locator('#venue option').first().waitFor({state:'attached'});await page.waitForFunction(()=>document.querySelector('#venue').value==='mango');await page.getByText('Capacity: 300 guests',{exact:true}).waitFor();await check('booking');
 assert.equal(await page.locator('#date').getAttribute('type'),'hidden');assert.equal(await page.locator('input[type=date]').count(),0);
 await page.locator('#datePick').click();const customerPicker=page.locator('dialog[aria-label="वेन्यू की उपलब्धता"][open]');
 await customerPicker.locator('[data-status="FREE"]').first().waitFor();
 await customerPicker.getByRole('button',{name:'›',exact:true}).click();
 const bookedDay=customerPicker.locator('[data-status="BOOK"]');assert.equal(await bookedDay.count(),1);assert.equal(await bookedDay.getAttribute('disabled'),'');
 const freeDay=customerPicker.locator('[data-status="FREE"]').first();const iso=await freeDay.getAttribute('data-date');assert.ok(iso);await check('calendar');
 await freeDay.click();assert.equal(await page.locator('#date').inputValue(),iso);assert.equal(await page.locator('#dateLabel').innerText(),iso.split('-').reverse().join('/'));
 assert.equal(await customerPicker.count(),0);
 
 await page.goto('http://mhs.local/catering.html',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'आगे बढ़ें →'}).waitFor();await check('catering');
 await page.locator('#date').fill(new Date(Date.now()+86400000*30).toISOString().slice(0,10));await page.locator('#next').click();await page.locator('#place').fill('Test event location');
 await page.locator('#steps button').first().click();await page.locator('#next').click();
 assert.equal(await page.locator('#place').inputValue(),'Test event location');await page.locator('#next').click();await page.getByRole('heading',{name:'Select Menu',exact:true}).waitFor();await check('menu builder');
 for(const i of ids){
  await page.locator('#find').fill(defaults.items[i].name);
  await page.locator('#items input[value="'+i+'"]').check();
 }
 await page.locator('#find').fill('');
 let body=await page.locator('#crew').innerText();
 assert.ok(!costWords.test(body),body);
 assert.match(body,/Service Staff \(Waiters\) – 4/);
 assert.match(body,/Crockery – 100 Guests/);
 await page.locator('#next').click();
 await page.getByRole('heading',{name:'Your Menu & Quote'}).waitFor();
 body=await page.locator('#bill').innerText();
 assert.ok(!costWords.test(body),body);
 for(const label of ['बर्तन सफाई स्टाफ – 2','Live Chaat Counter','Live Tandoor Counter','Buffet Setup'])assert.ok(body.includes(label),label);
 assert.ok(body.includes('₹'+expected.total.toLocaleString('en-IN')),body);
 assert.match(body,/Generator Charges: ₹1,000\/hour/);
 await check('customer quote');
 await page.locator('#venueExtrasBox summary').waitFor();
 assert.equal(await page.locator('#venueExtrasBox').getAttribute('open'),null);
 assert.ok(await page.locator('#venueExtras [data-extra-key="master-coffee-machine"]').isHidden());
 assert.ok((await page.locator('#venueExtrasBox').boundingBox()).height<=66);
 await check('compact collapsed extras');
 if(width===390){
  // Customer master extras are optional, positive and available at the final step.
  await page.locator('#venueExtrasBox summary').click();
  await page.locator('#venueExtras [data-extra-key="master-coffee-machine"]').waitFor();
  assert.equal(await page.locator('#venueExtras [data-extra-key="master-dosa-tawa"]').count(),0);
  assert.equal(await page.locator('#venueExtras [data-extra-key="master-generator"]').count(),0);
  assert.equal(await page.locator('#venueExtras [data-extra-key="master-heater"]').count(),0);
  assert.equal(await page.locator('#venueExtras [data-extra-key="master-fan"]').count(),0);
  assert.ok(!(await page.locator('#venueExtras').innerText()).includes('₹'));
  await page.locator('#venueExtras [data-extra-key="master-coffee-machine"]').check();
  await page.locator('#venueExtras [data-extra-qty="master-coffee-machine"]').fill('2');
  assert.ok((await page.locator('#amount').innerText()).includes('₹'+(expected.total+5000).toLocaleString('en-IN')));
  await page.locator('#venueExtras [data-extra-qty="master-coffee-machine"]').fill('');
  assert.ok(await page.locator('#next').isDisabled());
  await page.locator('#venueExtras [data-extra-qty="master-coffee-machine"]').fill('2');
  await page.locator('#venueExtrasBox summary').click();
  assert.equal(await page.locator('#venueExtrasCount').innerText(),'1 selected');
  assert.ok(await page.locator('#venueExtras [data-extra-qty="master-coffee-machine"]').isHidden());
  assert.ok((await page.locator('#amount').innerText()).includes('₹'+(expected.total+5000).toLocaleString('en-IN')));
  await page.locator('#copy').click();
  assert.match(await page.evaluate(()=>window.__mockCopiedQuote),/Coffee Machine × 2 sets/);
  await page.locator('#venueExtrasBox summary').click();
  assert.equal(await page.locator('#venueExtras [data-extra-qty="master-coffee-machine"]').inputValue(),'2');
  await page.locator('#venueExtras [data-extra-key="master-coffee-machine"]').uncheck();
  // Copy and WhatsApp use the same summary() text. Verify it without external navigation.
  await page.locator('#copy').click();
  const sharedQuote=await page.evaluate(()=>window.__mockCopiedQuote||document.querySelector('#feedback').textContent);
  assert.ok(!costWords.test(sharedQuote),sharedQuote);
  assert.ok(sharedQuote.includes('Crockery – 100 Guests'));
  assert.match(sharedQuote,/Generator Charges: ₹1,000\/hour/);
  assert.ok(sharedQuote.includes('Total Package Estimate: ₹'+expected.total.toLocaleString('en-IN')));
  // Multi-meal customer: keep each menu independent, and charge shared setup once.
  await page.getByRole('button',{name:'Edit Menu'}).click();
  await page.locator('#mealSchedule [data-meal-add]').click();
  assert.equal(await page.locator('#mealSchedule [data-meal-type]').inputValue(),'Breakfast');
  await page.locator('#mealSchedule [data-meal-guests]').fill('50');
  await page.locator('#mealSchedule [data-meal-time]').fill('07:00');
  await page.locator('#mealSchedule [data-meal-end]').fill('09:00');
  await page.locator('#next').click();assert.ok(await page.locator('#builder').isVisible());
  await page.locator('#find').fill(defaults.items[ids[0]].name);await page.locator('#items input[value="'+ids[0]+'"]').check();
  await page.locator('#mealSchedule [data-meal-switch]').selectOption('0');
  assert.equal(await page.locator('#items input:checked').count(),2);
  await page.locator('#mealSchedule [data-meal-switch]').selectOption('1');
  assert.equal(await page.locator('#items input:checked').count(),1);
  await check('compact multi-meal menu');
  await page.locator('#mealSchedule [data-meal-end]').fill('07:00');
  await page.locator('#next').click();assert.ok(await page.locator('#builder').isVisible());
  await page.locator('#mealSchedule [data-meal-end]').fill('09:00');
  await page.locator('#next').click();
  const multiExpected=scheduledQuote(defaults,{n:100,mode:'full',ids,team:'normal',plates:'china',buffet:true,level:0},[{type:'Dinner',time:'21:00',end:'23:00',n:100,ids},{type:'Breakfast',time:'07:00',end:'09:00',n:50,ids:[ids[0]]}]);
  assert.match(await page.locator('#bill').innerText(),/Breakfast · 7:00 AM – 9:00 AM · 50 guests/);
  assert.match(await page.locator('#bill').innerText(),/Dinner · 9:00 PM – 11:00 PM · 100 guests/);
  assert.ok((await page.locator('#amount').innerText()).includes('₹'+multiExpected.total.toLocaleString('en-IN')));
  await page.locator('#copy').click();assert.match(await page.evaluate(()=>window.__mockCopiedQuote),/Breakfast · 7:00 AM – 9:00 AM · 50 guests/);
  await check('multi-meal customer quote');
  // Venue-only quote, event-specific included count and quantity handoff to menu.
  await page.goto('http://mhs.local/event-booking.html?venue=mango',{waitUntil:'domcontentloaded'});
  await page.locator('#servicesDisclosure summary').waitFor();
  assert.equal(await page.locator('#servicesDisclosure').getAttribute('open'),null);
  await page.locator('#servicesDisclosure summary').click();
  await page.locator('#services [data-extra-key="2"]').waitFor();
  await page.locator('#facilityDisclosure summary').click();
  assert.match(await page.locator('#facility').innerText(),/Chairs — 100/);
  await page.locator('#services [data-extra-key="2"]').check();
  await page.locator('#services [data-extra-qty="2"]').fill('50');
  await page.locator('#services [data-extra-key="0"]').check();
  assert.match(await page.locator('#prices').innerText(),/₹64,000/);
  assert.match(await page.locator('#prices').innerText(),/Generator Charges: ₹1,000\/hour/);
  assert.ok(!(await page.locator('#services').innerText()).includes('₹'));
  assert.equal(await page.locator('#services [data-extra-key="3"]').count(),0);
  assert.equal(await page.locator('#services [data-extra-key="master-generator"]').count(),0);
  await page.locator('#servicesDisclosure summary').click();
  assert.equal(await page.locator('#servicesCount').innerText(),'2 selected');
  assert.match(await page.locator('#prices').innerText(),/₹64,000/);
  assert.match(await page.locator('#prices').innerText(),/Generator Charges: ₹1,000\/hour/);
  await check('venue quantity');
  await page.locator('#servicesDisclosure summary').click();
  await page.locator('#event').selectOption('Wedding');
  assert.ok(!(await page.locator('#facility').innerText()).includes('Chairs — 100'));
  assert.equal(await page.locator('#services [data-extra-key="3"]').count(),0);
  await page.locator('#event').selectOption('Birthday');
  await page.locator('#services [data-extra-key="2"]').check();await page.locator('#services [data-extra-qty="2"]').fill('50');
  await page.locator('#services [data-extra-key="0"]').check();
  await page.locator('#type').selectOption('complete');
  await page.locator('#enquire').click();await page.locator('#next').click();
  await page.locator('#next').click();
  await page.getByRole('heading',{name:'Select Menu',exact:true}).waitFor();
  for(const i of ids){await page.locator('#find').fill(defaults.items[i].name);await page.locator('#items input[value="'+i+'"]').check()}
  await page.locator('#next').click();
  await page.getByRole('heading',{name:'Your Menu & Quote'}).waitFor();
  await page.locator('#venueExtrasBox summary').waitFor();
  assert.equal(await page.locator('#venueExtrasBox').getAttribute('open'),null);
  assert.equal(await page.locator('#venueExtrasCount').innerText(),'2 selected');
  await page.locator('#venueExtrasBox summary').click();
  await page.locator('#venueExtras [data-extra-qty="2"]').waitFor();
  assert.equal(await page.locator('#venueExtras [data-extra-qty="2"]').inputValue(),'50');
  assert.ok(await page.locator('#venueExtras [data-extra-key="0"]').isChecked());
  body=await page.locator('#bill').innerText();
  assert.match(body,/Chairs — 100/);assert.match(body,/Extra Chairs × 50/);
  assert.ok(body.includes('₹'+(expected.total+34000).toLocaleString('en-IN')),body);
  await page.locator('#copy').click();
  const packageQuote=await page.evaluate(()=>window.__mockCopiedQuote||document.querySelector('#feedback').textContent);
  assert.match(packageQuote,/Extra Chairs × 50/);assert.ok(!packageQuote.includes('₹20'));
  await check('catering package quote');
  // Owner's venue editor: add a real quantity and a separate priced item using only a local mock.
  await page.goto('http://mhs.local/event-admin.html?tab=venues&role=owner',{waitUntil:'domcontentloaded'});
  await page.locator('[data-venue="mango"]').waitFor();
  await page.locator('[data-venue="mango"]').click();
  await page.locator('#vIncludedPreset').selectOption('AC Hall');await page.locator('#addIncluded').click();
  await page.locator('#vIncludedRows .service-row').last().locator('[data-field="quantity"]').fill('2');
  await page.locator('#vExtraPreset').selectOption('Tables');await page.locator('#addService').click();
  await page.locator('#vServiceRows .service-row').last().locator('[data-field="price"]').fill('50');
  await page.locator('#saveVenue').click();
  await page.waitForFunction(()=>!!window.__mockVenueSaved);
  const savedVenue=await page.evaluate(()=>window.__mockVenueSaved);
  assert.ok(savedVenue.services.some(s=>s.name==='AC Hall'&&s.included&&s.quantity===2&&s.price===0));
  assert.ok(savedVenue.services.some(s=>s.name==='Tables'&&s.unit==='piece'&&s.price===50));
  assert.ok(savedVenue.facilities.includes('6 Guest Rooms'));
  // Master settings are owner-only; existing menu/config remains untouched.
  await page.goto('http://mhs.local/event-admin.html?tab=extras&role=owner',{waitUntil:'domcontentloaded'});
  await page.locator('#msSearch').waitFor();
  await page.locator('#msSearch').fill('Dosa Tawa');
  const dosa=page.locator('#msRows input[data-ms="price"]');await dosa.waitFor();
  assert.equal(await dosa.inputValue(),'');await dosa.fill('1800');
  await page.locator('#msSave').click();
  await page.waitForFunction(()=>!!window.__mockConfigWrites);
  const configWrites=await page.evaluate(()=>window.__mockConfigWrites);
  const published=JSON.parse(configWrites.find(w=>w.ref.id==='public').data.config.json);
  assert.equal(published.items.length,defaults.items.length);
  assert.ok(published.masterServices.some(x=>x.id==='dosa-tawa'&&x.price===1800));
  assert.ok(!published.masterServices.some(x=>['heater','fan'].includes(x.id)));
  await check('master owner editor');
  // Agent can quote, negotiate, save and retain original/actual amounts without owner access.
  await page.goto('http://mhs.local/event-admin.html?role=agent');
  await page.locator('#metrics .metric').first().waitFor();
  assert.equal(await page.locator('[data-owner]:visible').count(),0);
  assert.equal(await page.locator('#home h1').innerText(),'नमस्ते, Test Agent');
  assert.equal(await page.locator('#metrics .metric').count(),4);
  assert.match(await page.locator('#metrics').innerText(),/मेरे पास शेष/);
  assert.match(await page.locator('#metrics').innerText(),/मेरे बाकी काम/);
  assert.doesNotMatch(await page.locator('#metrics').innerText(),/बकाया|मुनाफा|जमा रकम/);
  assert.ok((await page.locator('#workHome').boundingBox()).y<(await page.locator('#qrHome').boundingBox()).y);
  await page.locator('#openProfile').click();
  assert.ok(await page.locator('#quickLogout').isVisible());
  assert.ok(await page.locator('#changePassword').isVisible());
  await page.locator('[data-close29="profile29"]').click();
  await page.locator('#openNotice').click();
  assert.ok(await page.locator('#dutyBell').isVisible());
  await page.locator('[data-close29="notice29"]').click();
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(e=>/agent-catering-quote|master-services-admin/.test(e.name))),false);
  await check('agent dashboard');
  if(width<=600){
   await page.locator('#deskViews [data-desk="cash"]').click();
   assert.ok(await page.locator('#walletHome').isVisible());
   assert.ok(await page.locator('#workHome').isHidden());
   await page.locator('#deskViews [data-desk="schedule"]').click();
   assert.ok(await page.locator('#schedulePanel').isVisible());
   await page.locator('#home [data-page="booking"]').click();
   await page.locator('#bName').fill('Test mobile');
   await page.locator('#bMobile').fill('+91 98765 10001');
   await page.locator('[data-jump="amountPanel"]').click();
   await page.locator('#bAdvance').fill('5000');
   await page.locator('[data-nav-target="calendar"]').click();
   await page.locator('[data-nav-target="home"]').click();
   assert.equal(await page.locator('#startLabel').innerText(),'बुकिंग जारी रखें');
   await page.locator('[data-nav-target="booking"]').click();
   assert.equal(await page.locator('#bName').inputValue(),'Test mobile');
   assert.equal(await page.locator('#bMobile').inputValue(),'9876510001');
   assert.equal(await page.locator('#bAdvance').inputValue(),'5000');
   assert.equal(await page.evaluate(()=>!!window.__mockBookingWrites),false);
   await page.locator('[data-nav-target="home"]').click();
   await check('team mobile shortcuts and in-page draft');
  }
  for(const selector of ['#homeSearch45','#quickPay45','#quickExpenses','#exit45']){
   assert.ok(await page.locator(selector).isVisible(),selector);
  }
  await page.locator('#quickPay45').click();
  assert.equal(await page.locator('#filter').inputValue(),'due');
  assert.equal(await page.locator('#records [data-filter45="due"]').getAttribute('aria-pressed'),'true');
  await check('agent payment list');
  await page.goto('http://mhs.local/event-admin.html?tab=booking&role=agent',{waitUntil:'domcontentloaded'});
  await page.locator('#booking:not([hidden])').waitFor();
  await page.locator('#bVenue').selectOption('mango');
  assert.ok(await page.locator('[data-page="venues"][data-owner]').first().isHidden());
  await page.locator('#bServices').locator('..').locator('summary').click();
  await page.locator('#bServices [data-extra-key="2"]').check();
  await page.locator('#bServices [data-extra-qty="2"]').fill('50');
  await page.locator('#bServices [data-extra-key="0"]').check();
  assert.match(await page.locator('#bServices').innerText(),/₹20/);
  assert.equal(await page.locator('#bOriginal').inputValue(),'64000');
  assert.equal(await page.locator('#bAmount').inputValue(),'64000');
  await page.locator('#bType').selectOption('complete');
  await page.locator('#menuTerms > summary').click();
  await page.locator('#bMenu').fill(ids.map(i=>defaults.items[i].name).join('\n'));
  await page.locator('#calculateMenuQuote').click();
  await page.waitForFunction(n=>Number(document.querySelector('#bOriginal').value)===n,expected.total+34000);
  const quoted=expected.total+34000,final=quoted-1000;
  await page.locator('#bAmount').fill(String(final));
  assert.match(await page.locator('#negotiatedAdjustment').innerText(),/₹1,000/);
  await page.locator('#bName').fill('Test Customer');await page.locator('#bMobile').fill('9876543210');await page.locator('#bAdvance').fill('5000');
  await page.locator('#bStatus').selectOption('confirmed');
  await page.locator('#saveBooking').click();
  await page.waitForFunction(()=>!!window.__mockBookingWrites);
  const writes=await page.evaluate(()=>window.__mockBookingWrites);
  const booking=writes.find(w=>w.ref.col==='eventBookings').data;
  assert.equal(booking.original,quoted);assert.equal(booking.amount,final);assert.equal(booking.advance,5000);
  assert.equal(booking.createdByName,'Test Agent');assert.equal(booking.status,'confirmed');
  assert.ok(booking.facilities.includes('Chairs — 100'));assert.ok(booking.facilities.includes('Generator: Not included; extra ₹1000/hour'));assert.ok(booking.services.some(s=>s.name==='Extra Chairs × 50'&&s.price===1000));
  assert.equal(writes.filter(w=>w.ref.col==='eventSlots').length,2);
  const projection=writes.find(w=>w.ref.col==='eventStaffBookings').data;
  assert.ok(!Object.hasOwn(projection,'cost')&&!Object.hasOwn(projection,'original'));assert.equal(projection.amount,final);

  for(const [role,count] of [['owner',2],['agent',5]]){
   await page.goto('http://mhs.local/event-admin.html?tab=booking&role='+role);
   await page.locator('#booking:not([hidden])').waitFor();
   await page.locator('#bVenue').selectOption('mango');
   await page.locator('#bDate').evaluate(el=>{if(el.type!=='text'||!el.readOnly)throw Error('Native picker active');el.value='2032-02-28';el.dispatchEvent(new Event('change',{bubbles:true}))});
   await page.locator('#bDate').click();
   const picker=page.locator('#venueDatePicker[open]');
   await picker.locator('[data-iso="2032-02-28"]').waitFor({timeout:5000});
   assert.equal(await picker.locator('button[data-iso]').count(),29);
   assert.ok((await picker.locator('button[data-iso] small').allTextContents()).every(x=>x==='FREE'||x==='BOOK'));
   await picker.locator('[data-step="1"]').click();
   assert.equal(await picker.locator('[data-iso]').count(),31);
   await picker.locator('[data-step="-1"]').click();
   await picker.locator('[data-iso="2032-02-28"]').click();
   assert.equal(await picker.count(),0);
   await page.locator('#bDays').selectOption(String(count));
   await page.locator('#spanPanel summary').click();
   await page.locator('#menuDay0').fill('Day one tea');
   await page.locator('#menuDay1').fill('Day two dinner');
   await page.locator('#bName').fill('Span Test');await page.locator('#bMobile').fill('9876543210');
   await page.locator('#bAmount').fill('150000');await page.locator('#bAdvance').fill('30000');
   await page.locator('#bStatus').selectOption('confirmed');
   await check('multi-day '+role);
   await page.locator('#saveBooking').click();
   await page.waitForFunction(()=>!!window.__mockBookingWrites);
   const written=await page.evaluate(()=>window.__mockBookingWrites);
   const main=written.filter(w=>w.ref.col==='eventBookings');
   assert.equal(main.length,1);assert.equal(main[0].data.days.length,count);
   assert.equal(main[0].data.amount-main[0].data.advance,120000);
   assert.equal(written.filter(w=>w.ref.col==='eventSlots').length,count*2);
   const message=await page.locator('#agreementText').textContent();
   assert.match(message,/Day two dinner/);assert.match(message,/2032-02-29/);
  }
  // Full native agent wizard: same catalogue/estimate as customer, with optional location.
  for(const own of [false,true]){
   await page.goto('http://mhs.local/event-admin.html?tab=quote&role=agent',{waitUntil:'domcontentloaded'});
   await page.locator('#aqNext').waitFor();
   await page.locator('#aqVenue').selectOption(own?'':'mango');
   await page.locator('#aqEvent').selectOption('Birthday');
   await page.locator('#aqName').fill('Quote Customer');await page.locator('#aqMobile').fill('9876543210');
   if(own)await page.locator('#aqAddress').fill('Test Customer Address');
   await check('agent quote details');
   await page.locator('#aqNext').click();
   for(const i of ids){await page.locator('#aqSearch').fill(defaults.items[i].name);await page.locator('#aqItems [data-item="'+i+'"]').check()}
   let baseQuote=expected;
   if(!own){
    await page.locator('#aqMealSchedule [data-meal-add]').click();
    await page.locator('#aqMealSchedule [data-meal-guests]').fill('50');
    await page.locator('#aqSearch').fill(defaults.items[ids[0]].name);await page.locator('#aqItems [data-item="'+ids[0]+'"]').check();
    await page.locator('#aqMealSchedule [data-meal-switch]').selectOption('0');assert.equal(await page.locator('#aqItems input:checked').count(),2);
    baseQuote=multiExpected;await check('agent multi-meal');
   }
   await check('agent menu');
   await page.locator('#aqNext').click();await page.locator('#aqReview:not([hidden])').waitFor();
   assert.equal(await page.locator('#aqAdditional').getAttribute('open'),null);
   await page.locator('#aqAdditional summary').click();
   if(!own){
    await page.locator('#aqExtras [data-extra-key="2"]').check();await page.locator('#aqExtras [data-extra-qty="2"]').fill('50');
    await page.locator('#aqExtras [data-extra-key="0"]').check();
   }
   assert.ok(await page.locator('[data-page="extras"][data-owner]').first().isHidden());
   assert.equal(await page.locator('#aqExtras [data-extra-key="master-dosa-tawa"]').count(),0);
   assert.equal(await page.locator('#aqExtras [data-extra-key="master-generator"]').count(),0);
   assert.ok(!(await page.locator('#aqExtras').innerText()).includes('₹'));
   await page.locator('#aqExtras [data-extra-key="master-coffee-machine"]').check();
   await page.locator('#aqExtras [data-extra-qty="master-coffee-machine"]').fill('2');
   const original=baseQuote.total+(own?0:34000)+5000;
   assert.match(await page.locator('#aqTotal').innerText(),new RegExp('₹'+original.toLocaleString('en-IN')));
   assert.match(await page.locator('#aqReview').innerText(),/Generator Charges: ₹1,000\/hour/);
   assert.ok(!costWords.test(await page.locator('#aqReview').innerText()));
   await page.locator('#aqAdditional summary').click();
   assert.equal(await page.locator('#aqExtrasCount').innerText(),(own?1:3)+' selected');
   assert.ok(await page.locator('#aqExtras [data-extra-qty="master-coffee-machine"]').isHidden());
   assert.match(await page.locator('#aqTotal').innerText(),new RegExp('₹'+original.toLocaleString('en-IN')));
   assert.match(await page.locator('#aqReview').innerText(),/Generator Charges: ₹1,000\/hour/);
   await page.locator('#aqCopy').click();await page.waitForFunction(()=>typeof window.__mockCopiedQuote==='string');
   assert.ok((await page.evaluate(()=>window.__mockCopiedQuote)).includes('Total Package Estimate: ₹'+original.toLocaleString('en-IN')));
   await check('agent native quote');
   await page.locator('#aqNext').click();await page.locator('#booking:not([hidden])').waitFor();
   assert.equal(await page.locator('#bVenue').inputValue(),own?'customer-location':'mango');
   assert.equal(await page.locator('#bName').inputValue(),'Quote Customer');
   assert.equal(await page.locator('#bMobile').inputValue(),'9876543210');
   assert.equal(await page.locator('#bOriginal').inputValue(),String(original));
   assert.equal(await page.locator('#bGeneratorRate').inputValue(),'1000');
   await page.locator('#bAmount').fill(String(original-1000));await page.locator('#bAdvance').fill('5000');
   await page.locator('#bStatus').selectOption('confirmed');
   await page.locator('#saveBooking').click();await page.waitForFunction(()=>!!window.__mockBookingWrites);
   const quoteWrites=await page.evaluate(()=>window.__mockBookingWrites);
   const qBooking=quoteWrites.find(w=>w.ref.col==='eventBookings').data;
   assert.equal(qBooking.original,original);assert.equal(qBooking.amount,original-1000);assert.ok(qBooking.services.some(s=>s.name==='Coffee Machine × 2 sets'&&s.price===5000));
   assert.ok(qBooking.facilities.some(x=>x.includes('Waiters')));
   assert.ok(qBooking.facilities.includes('Generator: Not included; extra ₹1000/hour'));
   assert.equal(quoteWrites.filter(w=>w.ref.col==='eventSlots').length,own?0:2);
   if(own)assert.equal(qBooking.address,'Test Customer Address');else{assert.match(qBooking.menu,/Breakfast · 7:00 AM – 9:00 AM · 50 guests/);assert.match(qBooking.menu,/Dinner · 9:00 PM – 11:00 PM · 100 guests/);assert.match(qBooking.notes,/Multi-Meal Catering/)}
  }
  assert.equal(errors.length,0,errors.join(';'));

 }
 
 result.push({width,...layout,pageErrors:errors.length});await context.close();
 }
 await browser.close();console.log(JSON.stringify(result,null,2));
})().catch(e=>{console.error(e);process.exit(1)});

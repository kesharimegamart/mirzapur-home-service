const {chromium}=require('playwright');
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..');
const mock=[
 {id:'mango',name:'The Mango Tree',address:'Dharupur, near Reliance petrol pump, Mirzapur',ready:true,active:true,venuePrice:60000,platePrice:300,capacity:300,minGuests:50,facilities:['6 Guest Rooms','1 Swimming Pool','2 Gardens'],services:[{name:'DJ',price:3000,events:[]}],events:['Birthday','Wedding','Meeting'],terms:[],media:[{kind:'image',url:'https://fixture.local/photo.webp'}]},
 {id:'ridhbhav',name:'RIDHBHAV PALACE',address:'Baghel ki Gali, Wellesleyganj, near Hindu Balika School, Mirzapur',ready:true,active:true,venuePrice:15000,platePrice:200,capacity:300,minGuests:50,facilities:['AC Hall'],services:[],events:['Birthday','Wedding','Meeting'],terms:[],media:[]},
 {id:'vrindavan',name:'Vrindavan Garden',address:'Chunar Road, opposite Binani College, Bharuhna, Mirzapur',ready:true,active:true,venuePrice:110000,platePrice:300,capacity:800,minGuests:100,facilities:['4 AC Rooms'],services:[],events:['Birthday','Wedding','Meeting'],terms:[],media:[]}
];
const sdkMock=`const venues=${JSON.stringify(mock)}; export const collection=(db,id)=>({id});export const query=(q)=>q;export const where=()=>{};export const doc=(db,id,key)=>({id,key});export const getDocsFromServer=async q=>({docs:q.id==='eventVenues'?venues.map(v=>({id:v.id,data:()=>v})):[]});export const getDocFromServer=async q=>({exists:()=>q.id==='businessSettings',data:()=>q.id==='businessSettings'?{whatsappEnabled:true,serviceWhatsApp:'918810916070'}:{}});export const onSnapshot=(q,cb)=>{getDocsFromServer(q).then(cb);return ()=>{}};`;
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const result=[];
 for(const width of [320,360,390,430,600,768,1280]){
 const context=await browser.newContext({viewport:{width,height:width>700?850:760},isMobile:width<=600,hasTouch:width<=600,deviceScaleFactor:1});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',async route=>{
 const u=new URL(route.request().url());
 if(u.hostname==='www.gstatic.com'&&u.pathname.endsWith('firebase-firestore.js'))return route.fulfill({status:200,contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:sdkMock});
 if(u.pathname.endsWith('/firebase-config.js')&&u.hostname==='mhs.local')return route.fulfill({contentType:'text/javascript',body:'export const db={};'});
 if(u.hostname==='fixture.local'&&u.pathname==='/photo.webp')return route.fulfill({contentType:'image/webp',path:path.join(root,'banquet.webp')});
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
 await page.goto('http://mhs.local/',{waitUntil:'domcontentloaded'});await page.locator('#venueCards .venue-card').first().waitFor();await page.getByText('₹60,000',{exact:false}).waitFor();await check('home');
 const layout=await page.evaluate(()=>({header:Math.round(document.querySelector('.customer-top').getBoundingClientRect().height),hero:Math.round(document.querySelector('.hero').getBoundingClientRect().height),venuesTop:Math.round(document.querySelector('#venues').getBoundingClientRect().top),navHeight:Math.round(document.querySelector('.mobile-bottom').getBoundingClientRect().height),firstVenueHeight:Math.round(document.querySelector('.venue-card').getBoundingClientRect().height)}));
 assert.equal(await page.locator('#venueCards .venue-card').count(),3);assert.equal(await page.locator('.hero .actions a').count(),2);
 if(width<=600){assert.ok(layout.header<=60);assert.ok(layout.hero<=240);assert.ok(layout.venuesTop<430);await page.locator('.mobile-nav summary').click();assert.ok(await page.locator('.mobile-nav[open]').count());await page.locator('.mobile-nav summary').click();}
 
 await page.locator('.venue-card').first().getByRole('link',{name:'View Venue'}).click();await page.locator('#venue option').first().waitFor({state:'attached'});await page.waitForFunction(()=>document.querySelector('#venue').value==='mango');await page.getByText('Capacity: 300 guests',{exact:true}).waitFor();await check('booking');
 assert.equal(await page.locator('.customer-calendar').getAttribute('open'),null);await page.locator('.customer-calendar summary').click();assert.ok(await page.locator('.customer-calendar[open]').count());assert.ok(await page.locator('#calendar .day').count()>20);await check('calendar');
 await page.locator('.customer-calendar summary').click();
 
 await page.goto('http://mhs.local/catering.html',{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'Continue →'}).waitFor();await check('catering');
 await page.locator('#date').fill(new Date(Date.now()+86400000*30).toISOString().slice(0,10));await page.locator('#place').fill('Test event location');await page.locator('#next').click();await page.getByRole('heading',{name:'Select Menu',exact:true}).waitFor();await check('menu builder');
 
 result.push({width,...layout,pageErrors:errors.length});await context.close();
 }
 await browser.close();console.log(JSON.stringify(result,null,2));
})().catch(e=>{console.error(e);process.exit(1)});

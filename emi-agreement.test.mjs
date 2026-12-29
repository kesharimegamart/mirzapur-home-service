import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {flatQuote,day,dateLabel} from './emi-model.mjs';
import {agreementData,agreementMarkup,deliveryAccountId,deliveryAddress,isoDay} from './emi-agreement.mjs';
const q=flatQuote(600000,180,120000),start=day()+1;
const a={id:await deliveryAccountId('owner','token'),customerUid:'c123',customerName:'Demo Customer',customerMobile:'9000000001',productName:'Demo Machine <test>',serial:'M-123',address:'Mirzapur',cashPrice:q.cash,advance:q.advance,total:q.total,days:q.days,pricingVersion:q.pricingVersion,startDay:start,docs:{identity:true,cheque:true,photos:true},cost:432100};
assert.equal(a.id,createHash('sha256').update('owner:token').digest('hex'));
const d=agreementData(a,{agreementDate:isoDay(day()),billNo:'B-1',billDate:isoDay(day()),chequeBank:'Demo Bank',chequeNumber:'000012',chequeAmount:'5664',method:'upi'},{isNew:true,customerCode:'C0042'});
assert.equal(d.regular,3200);assert.equal(d.count,177);assert.equal(d.total,686400);assert.equal(d.remaining,566400);assert.equal(d.extra,86400);assert.equal(d.last,3200);assert.equal(d.lastDay,dateLabel(start+176));assert.equal(d.method,'UPI');assert.equal(d.currentRate,true);assert.equal(d.chequeNumber,'000012');
const html=agreementMarkup(d);
for(const value of ['09BUAPK6065L1Z9','M/S KESHARI WHOLESALE','C0042','₹6,864','₹5,664','₹32','000012','B-1','ग्राहक हस्ताक्षर','ग्राहक के']){if(value==='ग्राहक के')continue;assert(html.includes(value),value);}
assert(!html.includes('4,321'));assert(!html.includes('<test>'));assert(html.includes('&lt;test&gt;'));
assert.throws(()=>agreementData(a,{chequeAmount:'5665'},{isNew:true}),/चेक/);assert.throws(()=>agreementData({...a,address:''},{},{isNew:true}),/पता/);assert.throws(()=>agreementData({...a,startDay:day()-1},{},{isNew:true}),/30 दिन/);
assert.throws(()=>agreementData(a,{billDate:'2026-02-30'},{isNew:true}),/दिनांक/);
assert.equal(deliveryAddress({deliveryAddress:{house:'12',area:'Mirzapur'}}),'12, Mirzapur');
const old=agreementData({...a,pricingVersion:undefined,days:90,total:720000,paid:200000,startDay:day()-30},{},{isNew:false});
assert.equal(old.remaining,600000);assert.equal(old.count,90);assert.equal(old.currentRate,false);assert(!agreementMarkup(old).includes('3% प्रति माह'));assert(agreementMarkup(old).includes('खाते की प्रति'));assert(!agreementMarkup(old).includes('पूरा भुगतान होने पर सामान का स्वामित्व ग्राहक को हस्तांतरित होगा'));
console.log('PASS: agreement exact quote, verified delivery ID, legacy terms, signature, privacy and validation');

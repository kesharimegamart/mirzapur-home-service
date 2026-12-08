import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
if(!['127.0.0.1:8080','localhost:8080'].includes(process.env.FIRESTORE_EMULATOR_HOST))throw Error('Only local emulator allowed');
const collections=Object.fromEntries(['customers','staff','staffCodes','staffMonths','staffSales','staffLeads','staffAttendance','paymentRequests','serviceRequests','singleDeliveryRequests','walletLedger','withdrawalRequests','referralProfiles','accountLabels','shortCodes','customerReferralCodes'].map(n=>[n,[]]));
collections.customers.push({id:'restore-fixture',data:{name:'Synthetic customer',active:true,amount:8500,items:[1,'two'],createdAt:{seconds:1796688000,nanoseconds:123456789}}});
collections.walletLedger.push({id:'restore-credit',data:{customerUid:'restore-fixture',amount:12.75,type:'referral_credit'}});
const snapshot={schema:1,complete:true,startedAt:'2026-12-08T00:00:00Z',completedAt:'2026-12-08T00:01:00Z',collections,settings:Object.fromEntries(['businessSettings/public','deliverySettings/public','identityCounters/customer','identityCounters/staff','companyNotices/customers','companyNotices/staff'].map(n=>[n,null]))};
const dir=await mkdtemp(join(tmpdir(),'mhs-restore-test-')),file=join(dir,'synthetic.json');
const run=(...args)=>spawnSync(process.execPath,['tools/restore-rehearsal.mjs',file,...args],{encoding:'utf8',env:process.env});
const root='http://127.0.0.1:8080/v1/projects/demo-mhs-restore/databases/(default)/documents/';
const read=path=>fetch(root+path,{headers:{Authorization:'Bearer owner'},redirect:'error'});
try{
 await writeFile(file,JSON.stringify(snapshot));
 const dry=run();assert.equal(dry.status,0,dry.stderr);assert.equal((await read('customers/restore-fixture')).status,404);
 const applied=run('--emulator-write');assert.equal(applied.status,0,applied.stderr);
 const customer=await read('customers/restore-fixture');assert.equal(customer.status,200);const fields=(await customer.json()).fields;
 assert.equal(fields.name.stringValue,'Synthetic customer');assert.equal(fields.active.booleanValue,true);assert.equal(fields.amount.integerValue,'8500');assert.equal(fields.items.arrayValue.values[1].stringValue,'two');// Firestore stores timestamp precision to microseconds, truncating sub-microsecond digits.
 assert.equal(fields.createdAt.timestampValue,'2026-12-08T00:00:00.123456Z');
 const credit=await read('walletLedger/restore-credit');assert.equal(credit.status,200);assert.equal((await credit.json()).fields.amount.doubleValue,12.75);
 snapshot.collections.customers[0].data.name='Overwrite attempt';await writeFile(file,JSON.stringify(snapshot));
 assert.notEqual(run('--emulator-write').status,0,'Overwrite must fail');
 assert.equal((await (await read('customers/restore-fixture')).json()).fields.name.stringValue,'Synthetic customer');
 console.log('Synthetic restore round-trip and create-only protection passed');
}finally{await rm(dir,{recursive:true,force:true})}

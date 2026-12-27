import {initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {onDocumentCreated,onDocumentWritten} from 'firebase-functions/v2/firestore';
import {onSchedule} from 'firebase-functions/v2/scheduler';
import {logger} from 'firebase-functions';
import {processJoin,PlacementError} from './auto-placement.js';
import {markException,reconcilePending} from './placement-recovery.js';
import {initializeFreeCustomer} from './initialize-customer.js';
import {archiveTreeRevision} from './tree-history.js';
initializeApp();
const db=getFirestore();
// This event handler never accepts public HTTP requests and never writes payments or wallets.
export const autoPlaceFreeRegistration=onDocumentCreated({region:'asia-south1',document:'treeJoinRequests/{uid}',retry:true,maxInstances:3,timeoutSeconds:120},async event=>{
 try{const result=await processJoin(db,event.params.uid);logger.info('Free placement result',{status:result.status,depth:result.depth||0});}
 catch(e){if(e instanceof PlacementError){await markException(db,event.params.uid);logger.warn('Placement needs exception review',{reason:e.message});return}throw e}
});

// Optional production scheduler; no work while side registration is disabled.
export const recoverFreeRegistrations=onSchedule({region:'asia-south1',schedule:'every 30 minutes',timeZone:'Asia/Kolkata',maxInstances:1,concurrency:1,timeoutSeconds:300},async()=>{const result=await reconcilePending(db);logger.info('Free registration recovery',result)});

// Plain free registrations also get an ID and their own empty tree without admin work.
export const initializeFreeRegistration=onDocumentCreated({region:'asia-south1',document:'customers/{uid}',retry:true,maxInstances:3,timeoutSeconds:120},async event=>{const result=await initializeFreeCustomer(db,event.params.uid);logger.info('Free customer initialization',{status:result})});

// Preserve each future committed placement revision for historical sales reconciliation.
export const recordTreeHistory=onDocumentWritten({region:'asia-south1',document:'treeState/current',retry:true,maxInstances:3,timeoutSeconds:120},async event=>{
 const result=await archiveTreeRevision(db,event.data?.before,event.data?.after);logger.info('Tree history capture',{status:result});
});

export {mhsPushDevice,mhsPushNewCustomer,mhsPushPayment,mhsPushPlanDelivery,mhsPushSingleDelivery,mhsPushShopping,mhsPushShopOrder,mhsPushWithdrawal,mhsPushNotice} from './push-notifications.js';

export {mhsLargeShopping} from './large-shopping.js';

export {mhsAiAdmin} from './ai-admin.js';
export {publishCatering} from './catering.js';

export {resetEventAgentPassword} from './event-team.js';

export {updateEventAgentMobile} from './event-mobile.js';

export {eventDutyDevice,eventDutyChange,eventDutyClock,eventDutyBooking,eventDutyExpense,eventDutyReceipt,eventDutyNear} from './event-duty.js';

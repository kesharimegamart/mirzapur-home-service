import {initializeApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {onDocumentCreated} from 'firebase-functions/v2/firestore';
import {logger} from 'firebase-functions';
import {processJoin,PlacementError} from './auto-placement.js';
initializeApp();
const db=getFirestore();
// This event handler never accepts public HTTP requests and never writes payments or wallets.
export const autoPlaceFreeRegistration=onDocumentCreated({document:'treeJoinRequests/{uid}',retry:true,maxInstances:3,timeoutSeconds:120},async event=>{
 try{const result=await processJoin(db,event.params.uid);logger.info('Free placement result',{status:result.status,depth:result.depth||0});}
 catch(e){if(e instanceof PlacementError){logger.warn('Placement needs exception review',{reason:e.message});return}throw e}
});

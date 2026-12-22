// Only explicit sign-in advances the session. Restore and reconnect are read-only.
export async function watchDevice(fs,db,account,fresh,expired){
 const ref=fs.doc(db,'eventSessions',account.uid);
 const login=(await account.getIdTokenResult()).claims.auth_time;
 if(!Number.isInteger(login))throw Error('Please sign in again.');
 if(fresh)await fs.setDoc(ref,{login});
 const current=await fs.getDocFromServer(ref);
 if(current.data()?.login!==login)throw Error('सेशन समाप्त हो गया। फिर से लॉगिन करें।');
 return fs.onSnapshot(ref,{includeMetadataChanges:true},snap=>{
  if(!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites&&snap.data()?.login!==login)expired();
 },expired);
}

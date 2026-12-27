(async()=>{
 try{
  const r=await fetch('/android-release.json',{cache:'no-store',credentials:'omit'});
  if(!r.ok)return;
  const data=await r.json(),code=data.versionCode;
  if(data.package!=='com.mirzapur.catering.nativeapp'||!Number.isSafeInteger(code)||code<26)return;
  for(const a of document.querySelectorAll('a[data-apk]'))a.href='/downloads/Mirzapur-Catering-v'+code+'.apk';
  for(const span of document.querySelectorAll('[data-apk-version]'))span.textContent='V'+code;
  if(Number.isSafeInteger(data.bytes)&&data.bytes>0)for(const s of document.querySelectorAll('[data-apk-size]'))s.textContent=(data.bytes/1048576).toFixed(1)+' MB';
 }catch{}
})();
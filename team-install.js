// Installation is optional and separate from Firebase sign-in and notifications.
(()=>{
 let offer=null,installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 const triggers=()=>document.querySelectorAll('[data-team-install]');
 const hide=()=>{installed=true;offer=null;triggers().forEach(b=>b.hidden=true)};
 window.addEventListener('beforeinstallprompt',e=>{
  if(installed)return;
  e.preventDefault();offer=e;
 });
 window.addEventListener('appinstalled',hide);
 function ready(){
  const help=document.getElementById('teamInstallHelp');
  if(installed){hide();return}
  const apple=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  document.getElementById('teamInstallHow').textContent=apple?
   'Safari में शेयर बटन दबाएँ। “Add to Home Screen” चुनें और फिर “Add” दबाएँ।':
   'फोन पर Chrome का मेन्यू (⋮) खोलें। “होम स्क्रीन पर जोड़ें” या “Add to Home screen” चुनें। फिर “Install” या “Add” दबाएँ।';
  triggers().forEach(button=>{
   button.hidden=false;
   button.onclick=async()=>{
    const available=offer;
    if(available){
     offer=null;
     try{
      await available.prompt();
      const result=await available.userChoice;
      if(result?.outcome==='accepted')hide();
      return;
     }catch{}
    }
    if(!help.open)help.showModal();
   };
  });
  document.getElementById('teamHelpClose').onclick=()=>help.close();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});
 else ready();
})();

(() => {
  // Leave activation to the browser after open forms and tabs close.
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: '/', updateViaCache: 'none'
    }).catch(error => console.warn('MHS offline screen unavailable', error));
  }
  const slot = document.querySelector('[data-mhs-install]');
  const buttons = slot ? [slot.querySelector('button')] : [...document.querySelectorAll('[data-team-install]')];
  if (!buttons.length || navigator.standalone || matchMedia('(display-mode: standalone)').matches) return;
  const ua = navigator.userAgent;
  const android = /Android/i.test(ua);
  const embedded = android && /; wv\)|Instagram|FBAN|FBAV|ChatGPT/i.test(ua);
  const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const path = slot ? (location.pathname === '/installment-request.html' ? location.pathname : '/') : '/event-admin.html';
  const url = location.origin + path + '?install=2';
  let offer, help, action;
  const ready = () => {
    if (!help) return;
    action.hidden = !offer;
    help.querySelector('p').textContent = offer ? 'अब नीचे Install दबाएँ।' :
      ios ? 'Safari में शेयर → Add to Home Screen → Add चुनें।' :
      android ? 'Chrome में ऊपर ⋮ दबाएँ → Add to Home screen → Install चुनें। अगर केवल शॉर्टकट दिखे तो नीचे का लिंक कॉपी करके सीधे Chrome में खोलें।' :
      'Chrome में एड्रेस बार का Install आइकन देखें या यह लिंक फोन के Chrome में खोलें।';
  };
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer=e; ready(); });
  window.addEventListener('appinstalled', () => {
    offer=null;
    if (help?.open) help.close();
    for (const b of buttons) b.hidden=true;
    if (slot) slot.hidden=true;
  });
  function guide(){
    if (!help) {
      help=document.createElement('dialog');
      help.style.cssText='border:none;border-radius:20px;width:min(85vw,340px);padding:20px;background:white;color:#421420;font:16px/1.55 system-ui;box-sizing:border-box;margin:auto';
      help.innerHTML='<strong>फोन में ऐप जोड़ें</strong><p></p><button type="button" hidden>Install</button><a>Chrome में खोलें ↗</a><input readonly aria-label="ऐप लिंक" style="width:100%;box-sizing:border-box;margin:12px 0"><button type="button">लिंक कॉपी करें</button> <button type="button">बंद करें</button>';
      const [install,copy,close]=help.querySelectorAll('button');
      action=install;
      install.onclick=run;
      const link=help.querySelector('a');
      link.hidden=!android;
      if(android) link.href='intent://'+location.host+path+'?install=2#Intent;scheme=https;package=com.android.chrome;end';
      const input=help.querySelector('input');
      input.value=url;
      copy.onclick=async()=>{
        try {await navigator.clipboard.writeText(url);copy.textContent='कॉपी हो गया';}
        catch {input.select();copy.textContent='लिंक दबाकर कॉपी करें';}
      };
      close.onclick=()=>help.close();
      for(const b of [install,copy,close]) b.style.cssText='padding:10px;border:0;border-radius:12px;color:white;background:#891c34;margin:3px;font:14px system-ui';
      document.body.append(help);
    }
    ready();
    if(!help.open) help.showModal();
  }
  async function run(){
    if(!offer) return guide();
    const promptEvent=offer;
    offer=null;
    if(help?.open) help.close();
    try {
      await promptEvent.prompt();
      await promptEvent.userChoice;
    } catch {guide();}
  }
  if(slot) slot.hidden=false;
  for(const b of buttons){
    b.hidden=false;
    if(embedded) b.textContent='Chrome में इंस्टॉल करें';
    b.onclick=run;
  }
})();

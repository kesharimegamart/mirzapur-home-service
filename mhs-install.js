(() => {
  // Leave activation to the browser after open forms and tabs close.
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: '/', updateViaCache: 'none'
    }).catch(error => console.warn('MHS offline screen unavailable', error));
  }
  const slot = document.querySelector('[data-mhs-install]');
  if (!slot || navigator.standalone || matchMedia('(display-mode: standalone)').matches ||
      /; wv\)/i.test(navigator.userAgent)) return;
  let offer;
  const button = slot.querySelector('button');
  const hide = () => { slot.hidden = true; offer = null; };
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    offer = event;
  });
  window.addEventListener('appinstalled', hide);
  button.onclick = async () => {
    const promptEvent = offer;
    offer = null;
    if (promptEvent) {
      button.disabled = true;
      try {
        await promptEvent.prompt();
        if ((await promptEvent.userChoice).outcome === 'accepted') hide();
        return;
      } catch { /* Offer manual instructions below. */ }
      finally { button.disabled = false; }
    }
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    alert(ios ? 'Safari में शेयर दबाएँ → Add to Home Screen → Add।' :
      'Chrome में ⋮ मेन्यू खोलें और Install app या Add to Home screen चुनें। विकल्प न मिले तो इंटरनेट और पहले से इंस्टॉल ऐप चेक करें।');
  };
  slot.hidden = false;
})();

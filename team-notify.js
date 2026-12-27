// Public Firebase web configuration; never include service-account or private VAPID keys.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('notificationclick',event=>{
 const path=event.notification.data?.mhsLocalPath;
 if(!['/event-admin.html'].includes(path))return;
 event.stopImmediatePropagation();event.notification.close();
 event.waitUntil(self.clients.openWindow(new URL(path,self.location.origin).href));
});
importScripts('https://www.gstatic.com/firebasejs/12.6.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.6.0/firebase-messaging-compat.js');
firebase.initializeApp({
  apiKey: "AIzaSyDGXWy58rwbPYrp1pyT4E-BY-k7V80mBsI",
  authDomain: "mirzapur-home-service.firebaseapp.com",
  projectId: "mirzapur-home-service",
  storageBucket: "mirzapur-home-service.firebasestorage.app",
  messagingSenderId: "1016787889015",
  appId: "1:1016787889015:web:c98e6d2d05f1739797cf72",
  measurementId: "G-CN05SM258B"
});
firebase.messaging().onBackgroundMessage(({data})=>{
 if(data?.text)return self.registration.showNotification(data.kind==='test'?'Mirzapur · वेबसाइट टेस्ट':'Mirzapur Catering',{body:data.text,tag:'team-'+data.kind,renotify:true,silent:false,vibrate:[120,80,120],data:{mhsLocalPath:'/event-admin.html'}});
});


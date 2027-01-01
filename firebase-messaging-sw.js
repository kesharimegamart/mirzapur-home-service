// Public Firebase web configuration; never include service-account or private VAPID keys.
self.addEventListener('notificationclick',event=>{
 const path=event.notification.data?.mhsLocalPath;
 if(!['/admin.html','/login.html','/orders.html'].includes(path))return;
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
firebase.messaging();

// Network only. Never store account data or queue payment requests.
const mhsPages = new Set(['/', '/index.html', '/app.html', '/event-admin.html',
  '/catering.html', '/event-booking.html', '/catering-admin.html',
  '/installment-request.html', '/installments.html', '/installment-admin.html',
  '/installment-staff.html', '/customer-account.html', '/login.html',
  '/orders.html', '/admin.html', '/notifications.html']);
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !mhsPages.has(url.pathname)) return;
  event.respondWith(fetch(request).catch(() => new Response(
    `<!doctype html><html lang="hi"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Mirzapur Home Service</title>
    <body style="background:#fff9ef;color:#64162a;text-align:center;font:16px system-ui;padding:18vh 5%">
    <strong>MIRZAPUR HOME SERVICE</strong><h2>इंटरनेट कनेक्शन चेक करें</h2>
    <p>पेमेंट या बुकिंग दोबारा करने से पहले उसका स्टेटस चेक करें।</p>
    <a style="display:inline-block;padding:12px 22px;color:white;background:#891c34;border-radius:30px" href="">फिर कोशिश करें</a></body></html>`,
    {status:503, headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}}
  )));
});

'use strict';
const form=document.querySelector('#serviceEnquiry');
const choice=document.querySelector('#serviceChoice');
const shubh=document.querySelector('#shubh');
document.querySelectorAll('[data-service]').forEach(link=>{
  link.addEventListener('click',()=>{
    if([...choice.options].some(o=>o.value===link.dataset.service))choice.value=link.dataset.service;
    if(link.hash==='#shubh')shubh.open=true;
  });
});
form.addEventListener('submit',event=>{
  event.preventDefault();
  if(!form.reportValidity())return;
  const fields=new FormData(form);
  const text=['Mirzapur Home Service — नई पूछताछ','सर्विस: '+fields.get('service'),'नाम: '+fields.get('name'),'इलाका / पता: '+fields.get('area'),'जरूरत: '+(fields.get('details')||'कृपया संपर्क करें')].join('\n');
  // The visitor reviews and sends the enquiry in WhatsApp. No automatic message,
  // database write, payment or booking confirmation is made by this page.
  window.location.href='https://wa.me/918810916070?text='+encodeURIComponent(text);
});

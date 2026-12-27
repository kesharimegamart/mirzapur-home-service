// Foreground voice reminders are independent of browser push registration.
// The user must enable voice and interact with the current page before playback.
const GAP=300000;
export function voiceDue(keys,last,now,owner=false){
 if(!keys.length)return false;
 if(keys.some(k=>!last.keys.includes(k)))return true;
 return !owner&&now-last.at>=GAP;
}
export function startDutyVoice({uid,owner,button,off,status,indicator}){
 const pref='duty-voice-30-'+uid,history=pref+(owner?'-owner':'-agent');
 function get(k){try{return localStorage.getItem(k)}catch{return null}}
 function put(k,v){try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}}
 function read(){try{const h=JSON.parse(get(history)||'null');if(h&&Array.isArray(h.keys)&&Number.isFinite(h.at))return h}catch{}return {keys:[],at:0}}
 let enabled=get(pref)==='1',unlocked=false,active=true,current=[],speaking=false,auto=false,serial=0,last=read();
 const engine=window.speechSynthesis,Supported=!!engine&&typeof window.SpeechSynthesisUtterance==='function';
 function render(){
  button.textContent=enabled?'🔊 आवाज़ फिर सुनें':'🔊 आवाज़ चालू व टेस्ट करें';
  off.hidden=!enabled;button.disabled=!Supported;
  if(indicator){indicator.textContent=current.length?String(current.length):'';indicator.hidden=!current.length}
 }
 function remember(){last={keys:[...current],at:Date.now()};put(history,JSON.stringify(last))}
 function halt(){serial++;if(speaking)try{engine.cancel()}catch{}speaking=false;auto=false}
 function speak(test=false){
  if(!active||!enabled||!Supported||speaking||!test&&(!unlocked||document.visibilityState!=='visible'||!voiceDue(current,last,Date.now(),owner)))return;
  const n=current.length;
  let voices=[];try{voices=engine.getVoices()}catch{}
  const hindi=voices.filter(v=>/^hi(?:-|_|$)/i.test(v.lang)),choice=hindi.find(v=>/^hi[-_]in$/i.test(v.lang)&&v.localService)||hindi.find(v=>v.localService)||hindi.find(v=>/^hi[-_]in$/i.test(v.lang))||hindi[0];
  if(voices.length&&!choice){status.textContent='फोन की टेक्स्ट-टू-स्पीच सेटिंग में हिंदी भाषा डाउनलोड करें।';unlocked=false;return}
  const msg=n?(owner?'कुछ काम पंद्रह मिनट से स्वीकार नहीं हुए हैं।':'आपके '+n+' काम स्वीकार करना बाकी है। कृपया स्वीकार करें।'):'यह आपकी आवाज़ की टेस्ट सूचना है।';
  const u=new SpeechSynthesisUtterance(msg);
  u.lang='hi-IN';if(choice)u.voice=choice;u.rate=.95;u.pitch=1;u.volume=1;
  const token=++serial;auto=!test;speaking=true;
  u.onstart=()=>{if(active&&token===serial){remember();status.textContent='✓ हिंदी आवाज़ चालू है';}};
  u.onend=()=>{if(active&&token===serial){speaking=false;auto=false;status.textContent='✓ हिंदी आवाज़ चालू है';}};
  u.onerror=()=>{if(active&&token===serial){speaking=false;auto=false;unlocked=false;status.textContent='आवाज़ नहीं बज सकी। मीडिया वॉल्यूम व हिंदी भाषा जाँचें, फिर टेस्ट करें।';}};
  try{engine.speak(u);setTimeout(()=>{if(active&&speaking&&token===serial){halt();unlocked=false;status.textContent='आवाज़ की पुष्टि नहीं हुई। फिर टेस्ट करें।'}},20000)}
  catch{speaking=false;auto=false;unlocked=false;status.textContent='इस ब्राउज़र में आवाज़ नहीं चल सकी। Chrome या APK में खोलें।'}
 }
 function interaction(e){
  if(!enabled||!Supported||unlocked||e?.target?.closest?.('#voiceTest30,#voiceOff30'))return;
  unlocked=true;speak();
 }
 function visibility(){if(document.visibilityState==='visible')speak()}
 document.addEventListener('pointerdown',interaction);document.addEventListener('keydown',interaction);document.addEventListener('visibilitychange',visibility);
 button.onclick=()=>{if(!Supported)return;enabled=true;unlocked=true;put(pref,'1');halt();render();speak(true)};
 off.onclick=()=>{enabled=false;unlocked=false;put(pref,null);halt();render();status.textContent='आवाज़ बंद है।'};
 status.textContent=Supported?(enabled?'आवाज़ चालू है। सुनने के लिए टेस्ट करें।':'आवाज़ बंद है। चालू करके सुनें।'):'इस ब्राउज़र में बोलने की सुविधा नहीं है। APK इस्तेमाल करें।';
 render();
 return {
  update(keys){
   if(!active)return;
   current=[...new Set(keys)].sort();render();
   if(!current.length){if(auto)halt();if(last.keys.length){last={keys:[],at:0};put(history,null)}return}
   // Removing an accepted task must not itself trigger another voice.
   if(last.keys.length){const kept=last.keys.filter(k=>current.includes(k));if(kept.length!==last.keys.length){last={...last,keys:kept};put(history,JSON.stringify(last))}}
   if(enabled&&unlocked&&document.visibilityState==='visible')speak();
  },
  dispose(){active=false;halt();document.removeEventListener('pointerdown',interaction);document.removeEventListener('keydown',interaction);document.removeEventListener('visibilitychange',visibility);button.onclick=off.onclick=null;if(indicator){indicator.hidden=true;indicator.textContent=''}status.textContent='';}
 };
}

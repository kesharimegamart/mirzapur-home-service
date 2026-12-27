package com.mirzapur.catering;
import android.app.*;
import android.content.*;
import android.os.*;
import android.widget.*;
import androidx.work.*;
import com.google.firebase.firestore.*;
import com.google.firebase.auth.*;
import com.google.firebase.functions.FirebaseFunctions;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.android.gms.tasks.Tasks;
import java.util.*;
import java.util.concurrent.TimeUnit;

final class Duty {
 final TeamActivity a; Duty(TeamActivity a){this.a=a;}
 LinearLayout banner; final Set<String> expanded=new HashSet<>(); TextView delivery; String state="सूचना जाँच रहे हैं…"; void report(String id,String label){if(id.equals(uid)){state=label;if(delivery!=null)delivery.setText(label);}}
 final Handler handler=new Handler(Looper.getMainLooper());
 ListenerRegistration listener; List<DocumentSnapshot> docs=new ArrayList<>();
 String uid; boolean binding=false,loaded=false;
 final Runnable tick=new Runnable(){public void run(){if(uid==null)return;paint();handler.postDelayed(this,15000);}};
 static boolean enabled(Context c,String u){return c.getSharedPreferences("prefs17",0).getBoolean("notify-"+u,false);}
 void stop(){loaded=false;expanded.clear();delivery=null;state="सूचना जाँच रहे हैं…";binding=false;handler.removeCallbacks(tick);if(listener!=null)listener.remove();uid=null;docs.clear();banner=null;}
 void start(){
  stop();uid=a.user.getUid();String id=uid;
  Query q=a.db.collection("eventPrep");if(!a.owner)q=q.whereArrayContains("members",uid);
  listener=q.addSnapshotListener(MetadataChanges.INCLUDE,(s,e)->{
   if(!id.equals(uid)||s==null||s.getMetadata().isFromCache()||s.getMetadata().hasPendingWrites())return;
   docs=new ArrayList<>(s.getDocuments());loaded=true;paint();a.renderDashboard29();
  });
  handler.post(tick);if(enabled(a,id))opt(true);
 }
 void opt(boolean on){
  String id=uid;if(id==null)return;
  if(on&&binding)return;binding=on;
  if(!on){WorkManager.getInstance(a).cancelUniqueWork("duty-"+id);((NotificationManager)a.getSystemService(Context.NOTIFICATION_SERVICE)).cancelAll();}
  FirebaseMessaging.getInstance().getToken().addOnSuccessListener(t->{
   if(id.equals(uid)&&on==enabled(a,id))FirebaseFunctions.getInstance("asia-south1").getHttpsCallable("eventDutyDevice").call(a.map("token",t,"enabled",on,"platform","android")).addOnSuccessListener(v->{if(on)report(id,((NotificationManager)a.getSystemService(Context.NOTIFICATION_SERVICE)).areNotificationsEnabled()?"✓ सर्वर से जुड़ा · सूचनाएँ चालू":"फोन सेटिंग में सूचना की अनुमति दें");}).addOnFailureListener(e->{binding=false;report(id,"सर्वर से संपर्क नहीं हुआ · फिर जाँचें");});
  }).addOnFailureListener(e->{binding=false;report(id,"फोन पंजीकरण विफल · फिर जाँचें");});
  if(on){paint();DutyVoice.prepare(a,ok->{if(id.equals(uid)&&enabled(a,id)){if(ok)paint();}});}
 }
 static String lastDay(DocumentSnapshot event){Object days=event.get("days");return days instanceof List&&!((List)days).isEmpty()?String.valueOf(((List)days).get(((List)days).size()-1)):String.valueOf(event.get("date"));}
 static boolean pending(Map t,String uid,boolean owner){
  return "pending".equals(t.get("state"))&&(owner?!"Owner".equals(t.get("name")):uid.equals(t.get("uid")));
 }
 static long age(Map t){
  Object x=t.get("at");return x instanceof com.google.firebase.Timestamp?Math.max(0,System.currentTimeMillis()-((com.google.firebase.Timestamp)x).toDate().getTime()):0;
 }
 void paint(){
  if(uid==null||a.user==null)return;
  boolean show=banner!=null&&banner.isAttachedToWindow();
  if(show){banner.removeAllViews();banner.setVisibility(8);}
  boolean wait=false;
  for(DocumentSnapshot d:docs){
   DocumentSnapshot event=null;for(DocumentSnapshot b:a.bookings)if(b.getId().equals(d.getId()))event=b;
   if(event==null)continue;
   if(a.ops.closed.contains(d.getId())||lastDay(event).compareTo(a.today())<0||"cancelled".equals(event.getString("status"))||"completed".equals(event.getString("status"))){remind(a,d,uid,a.owner,false);continue;}
   Map tasks=(Map)d.get("tasks");if(tasks==null)continue;
   List<Map> group=new ArrayList<>();List<String> titles=new ArrayList<>();
   for(Object x:tasks.values()){Map t=(Map)x;if(!pending(t,uid,a.owner))continue;wait=true;
    if(a.owner&&age(t)<900000)continue;
    group.add(t);titles.add((a.owner?t.get("name")+" • ":"")+t.get("title"));
   }
   if(show&&!group.isEmpty()){
    banner.setVisibility(0);a.text(banner,(a.owner?"15 मिनट से स्वीकार नहीं हुआ • ":"नया काम • ")+a.str(event,"venueName")+" · "+a.indian(a.str(event,"date")),15,a.RED,true);
    if(a.owner){
     Map<String,List<String>> people=new LinkedHashMap<>();
     for(Map t:group)people.computeIfAbsent(String.valueOf(t.get("uid")),k->new ArrayList<>()).add(String.valueOf(t.get("title")));
     Set<String> seen=new HashSet<>();
     for(Map t:group){String who=String.valueOf(t.get("uid"));if(!seen.add(who))continue;
      List<String> names=people.get(who);String label=t.get("name")+"  ·  "+names.size()+" काम";
      TextView line=a.text(banner,label+"   ＋",15,a.INK,true);line.setMinHeight(a.dp(44));line.setGravity(16);
      TextView body=a.text(banner,android.text.TextUtils.join(" · ",names),14,a.MUTE,false);
      String key=d.getId()+who;body.setVisibility(expanded.contains(key)?0:8);if(expanded.contains(key))line.setText(label+"   −");
      line.setOnClickListener(v->{if(!expanded.add(key))expanded.remove(key);paint();});
     }
    }else a.text(banner,android.text.TextUtils.join(" · ",titles),14,a.INK,false);
    if(!a.owner){String who=uid;a.button(banner,"✓ स्वीकार करें ("+group.size()+")",()->a.prep.accept(d,group,who),true);}
   }
   long delay=remind(a,d,uid,a.owner,true);if(a.owner&&delay>0)later(a,uid,Math.min(300,(int)(delay/1000)+1));
  }
  if(wait&&enabled(a,uid)&&!a.owner)later(a,uid,300);
 }
 static boolean accept(FirebaseFirestore db,String uid,String name,String bid,String key,long rev)throws Exception{
  DocumentReference ref=db.collection("eventPrep").document(bid);
  return Tasks.await(db.runTransaction(tx->{
   DocumentSnapshot doc=tx.get(ref),lock=tx.get(db.collection("eventClosing").document(bid));
   if(Boolean.TRUE.equals(lock.getBoolean("closed"))||!doc.exists())return false;
   Map old=(Map)doc.get("tasks."+key);
   if(old==null||!pending(old,uid,false)||((Number)old.get("rev")).longValue()!=rev)return false;
   Map t=new HashMap(old);t.put("state","working");t.put("rev",rev+1);t.put("by",uid);t.put("byName",name);
   if(!t.containsKey("assignedAt"))t.put("assignedAt",old.get("at"));
   t.put("acceptedAt",FieldValue.serverTimestamp());t.put("at",FieldValue.serverTimestamp());
   tx.update(ref,"tasks."+key,t,"last",key);return true;
  }),25,TimeUnit.SECONDS);
 }
 static void later(Context c,String uid,int seconds){
  OneTimeWorkRequest w=new OneTimeWorkRequest.Builder(TeamPush.Check.class).setInputData(new Data.Builder().putString("uid",uid).putBoolean("cycle",true).build()).setInitialDelay(seconds,TimeUnit.SECONDS).setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build();
  WorkManager.getInstance(c).enqueueUniqueWork("duty-"+uid,ExistingWorkPolicy.KEEP,w);
 }
 static long remind(Context c,DocumentSnapshot d,String uid,boolean owner,boolean active){
  if(!enabled(c,uid))return 0;
  String bid=d.getId();NotificationManager nm=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
  if(!nm.areNotificationsEnabled())return 0;
  int number=(uid+"duty"+bid).hashCode();
  Map tasks=(Map)d.get("tasks");long soon=Long.MAX_VALUE;
  TreeMap<String,String> entries=new TreeMap<>();
  if(active&&tasks!=null)for(Object o:tasks.values()){
   Map t=(Map)o;if(!pending(t,uid,owner))continue;
   long ms=age(t);if(owner&&ms<900000){soon=Math.min(soon,900000-ms);continue;}
   if(!owner)soon=Math.min(soon,300000-ms%300000);
   entries.put(t.get("key")+":"+t.get("rev"),(owner?t.get("name")+" • ":"")+t.get("title"));
  }
  long next=soon==Long.MAX_VALUE?0:soon;
  if(entries.isEmpty()){nm.cancel(number);return next;}
  String ver=android.text.TextUtils.join(",",entries.keySet());SharedPreferences prefs=c.getSharedPreferences("duty27-"+uid,0);
  long now=System.currentTimeMillis();
  boolean voice=DutyVoice.ready(c);if(ver.equals(prefs.getString(bid,""))&&voice==prefs.getBoolean("voice/"+bid,false)&&(owner||now-prefs.getLong("at/"+bid,0)<295000))return next;
  Notification.Builder b=DutyVoice.builder(c);
  Intent open=new Intent(c,TeamActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP);
  int flags=PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE;
  PendingIntent pi=PendingIntent.getActivity(c,number,open,flags);
  String msg=android.text.TextUtils.join(" · ",entries.values());
  b.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle((owner?"15 मिनट से स्वीकृति बाकी • ":"नया काम • ")+d.getString("place")).setContentText(msg).setStyle(new Notification.BigTextStyle().bigText(msg)).setContentIntent(pi).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PRIVATE);
  if(!owner){
   Intent action=new Intent(c,TeamPush.Accept.class).putExtra("uid",uid).putExtra("bid",bid).putExtra("tasks",ver);
   action.setData(android.net.Uri.parse("mhs://accept/"+android.net.Uri.encode(bid)+"/"+ver.hashCode()));
   PendingIntent target=c.getSharedPreferences("prefs17",0).getBoolean("lock-"+uid,false)?pi:PendingIntent.getBroadcast(c,number,action,flags);
   b.addAction(android.R.drawable.checkbox_on_background,"स्वीकार करें ("+entries.size()+")",target);
  }
  try{nm.notify(number,b.build());prefs.edit().putString(bid,ver).putLong("at/"+bid,now).putBoolean("voice/"+bid,voice).apply();}catch(SecurityException ignored){}
  return next;
 }
}

package com.mirzapur.catering;
import android.app.*;
import java.util.HashMap;
import android.content.*;
import android.os.Build;
import androidx.work.*;
import com.google.firebase.auth.*;
import com.google.firebase.firestore.*;
import com.google.android.gms.tasks.Tasks;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.text.SimpleDateFormat;

public final class Alerts extends Worker {
 public Alerts(Context c,WorkerParameters p){super(c,p);}
 static void schedule(Context c,String id){
  PeriodicWorkRequest job=new PeriodicWorkRequest.Builder(Alerts.class,30,TimeUnit.MINUTES)
   .setInputData(new Data.Builder().putString("uid",id).build())
   .setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build();
  WorkManager.getInstance(c).enqueueUniquePeriodicWork("mce-"+id,ExistingPeriodicWorkPolicy.KEEP,job);
 }
 static void cancel(Context c,String id){WorkManager.getInstance(c).cancelUniqueWork("mce-"+id);}
 static void notifyOnce(Context c,String id,String item,String stamp,String message){
  SharedPreferences pref=c.getSharedPreferences("prefs17",0);
  if(!pref.getBoolean("notify-"+id,false)||stamp.equals(pref.getString(id+item,"")))return;
  if(Build.VERSION.SDK_INT>=33&&c.checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0)return;
  NotificationManager nm=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
  if(!nm.areNotificationsEnabled())return;
  if(Build.VERSION.SDK_INT>=26)nm.createNotificationChannel(new NotificationChannel("events","कार्यक्रम",NotificationManager.IMPORTANCE_DEFAULT));
  Notification.Builder b=Build.VERSION.SDK_INT>=26?new Notification.Builder(c,"events"):new Notification.Builder(c);
  PendingIntent link=PendingIntent.getActivity(c,41,new Intent(c,TeamActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
  nm.notify((id+item).hashCode(),b.setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("Mirzapur Catering").setContentText(message).setVisibility(Notification.VISIBILITY_PRIVATE).setContentIntent(link).setAutoCancel(true).build());
  pref.edit().putString(id+item,stamp).apply();
 }
 public Result doWork(){
  Context c=getApplicationContext();String uid=getInputData().getString("uid");
  try{
   Catalogue.init();FirebaseUser u=FirebaseAuth.getInstance().getCurrentUser();
   if(u==null||!u.getUid().equals(uid)||!c.getSharedPreferences("prefs17",0).getBoolean("notify-"+uid,false))return Result.success();
   FirebaseFirestore db=FirebaseFirestore.getInstance();
   boolean owner=Boolean.TRUE.equals(Tasks.await(db.collection("admins").document(uid).get(Source.SERVER),20,TimeUnit.SECONDS).getBoolean("active"));
   Query q=db.collection("eventPrep");if(!owner)q=q.whereArrayContains("members",uid);
   long latest=0;int pending=0;
   for(DocumentSnapshot doc:Tasks.await(q.get(Source.SERVER),25,TimeUnit.SECONDS)){
    for(Object value:((Map)doc.get("tasks")).values()){
     Map task=(Map)value;if(!owner&&!uid.equals(task.get("uid")))continue;
     if(!"done".equals(task.get("state")))pending++;
     latest=Math.max(latest,((com.google.firebase.Timestamp)task.get("at")).toDate().getTime());
    }
   }
   if(owner){
    Map<String,Long> budgets=new HashMap<>(),costs=new HashMap<>(),when=new HashMap<>();
    for(DocumentSnapshot d:Tasks.await(db.collection("eventLedger").get(Source.SERVER),25,TimeUnit.SECONDS)){
     if(Boolean.TRUE.equals(d.getBoolean("void")))continue;
     String k=d.getString("bid")+":"+d.getString("key");long t=d.getTimestamp("at").toDate().getTime();
     if("बजट".equals(d.getString("kind"))&&when.getOrDefault(k,0L)<t){when.put(k,t);budgets.put(k,d.getLong("amount"));}
     if("खर्च".equals(d.getString("kind")))costs.put(k,costs.getOrDefault(k,0L)+d.getLong("amount"));
    }
    for(String k:budgets.keySet())if(costs.getOrDefault(k,0L)>budgets.get(k))notifyOnce(c,uid,"budget"+k,""+costs.get(k),"एक काम का खर्च बजट से ज्यादा है। हिसाब देखें।");
   }
   if(latest>0)notifyOnce(c,uid,"prep",""+latest,"तैयारी अपडेट हुई • "+pending+" काम बाकी");
   SimpleDateFormat df=new SimpleDateFormat("yyyy-MM-dd",Locale.US);df.setTimeZone(TimeZone.getTimeZone("Asia/Kolkata"));String day=df.format(new Date());
   SharedPreferences p=c.getSharedPreferences("follow-"+uid,0);
   for(String bid:p.getAll().keySet()){
    long when=p.getLong(bid,0);if(when<=System.currentTimeMillis())notifyOnce(c,uid,"follow"+bid,""+when,"ग्राहक से बात करने का समय हो गया है।");
   }
   SharedPreferences due=c.getSharedPreferences("debt-"+uid,0);
   int count=0;for(Object date:due.getAll().values())if(date.toString().compareTo(day)<=0)count++;
   if(count>0)notifyOnce(c,uid,"due",day,count+" बुकिंग का भुगतान जाँचें।");
   return Result.success();
  }catch(Exception e){return Result.success();}
 }
}

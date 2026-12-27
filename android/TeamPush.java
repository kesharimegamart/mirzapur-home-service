package com.mirzapur.catering;
import android.app.*;
import android.content.*;
import androidx.work.*;
import com.google.firebase.auth.*;
import com.google.firebase.firestore.*;
import com.google.firebase.messaging.*;
import com.google.android.gms.tasks.Tasks;
import java.util.*;
import java.util.concurrent.TimeUnit;
public final class TeamPush extends FirebaseMessagingService {
 public void onMessageReceived(RemoteMessage msg){
  Map<String,String> data=msg.getData();String uid=data.get("uid");if(uid==null||!Duty.enabled(this,uid))return;
  Data.Builder b=new Data.Builder();for(String k:new String[]{"uid","login","kind","id","text"})if(data.containsKey(k))b.putString(k,data.get(k));
  queue(this,b.build());
 }
 static void queue(Context c,Data data){WorkManager.getInstance(c).enqueue(new OneTimeWorkRequest.Builder(Check.class).setInputData(data).build());}
 public static final class Accept extends BroadcastReceiver{
  public void onReceive(Context c,Intent i){
   String uid=i.getStringExtra("uid");if(uid==null)return;
   if(((KeyguardManager)c.getSystemService(Context.KEYGUARD_SERVICE)).isDeviceLocked()||c.getSharedPreferences("prefs17",0).getBoolean("lock-"+uid,false)){
    c.startActivity(new Intent(c,TeamActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));return;
   }
   queue(c,new Data.Builder().putString("uid",uid).putString("bid",i.getStringExtra("bid")).putString("tasks",i.getStringExtra("tasks")).build());
  }
 }
 public static final class Check extends Worker{
  public Check(Context c,WorkerParameters p){super(c,p);}
  DocumentSnapshot get(FirebaseFirestore db,String col,String id)throws Exception{return Tasks.await(db.collection(col).document(id).get(Source.SERVER),18,TimeUnit.SECONDS);}
  public Result doWork(){
   Context c=getApplicationContext();Data data=getInputData();String uid=data.getString("uid"),bid=data.getString("bid");
   try{
    Catalogue.init();FirebaseUser u=FirebaseAuth.getInstance().getCurrentUser();
    if(u==null||!u.getUid().equals(uid)||!Duty.enabled(c,uid))return Result.success();
    FirebaseFirestore db=FirebaseFirestore.getInstance();
    Long login=get(db,"eventSessions",uid).getLong("login");
    if(login==null||login!=Tasks.await(u.getIdToken(false)).getAuthTimestamp()||data.getString("login")!=null&&!login.toString().equals(data.getString("login")))return Result.success();
    boolean owner=Boolean.TRUE.equals(get(db,"admins",uid).getBoolean("active"));
    DocumentSnapshot member=owner?null:get(db,"eventTeam",uid);
    if(!owner&&!Boolean.TRUE.equals(member.getBoolean("active")))return Result.success();
    if(bid!=null&&!owner){if(c.getSharedPreferences("prefs17",0).getBoolean("lock-"+uid,false))return Result.success();
     int accepted=0;for(String item:data.getString("tasks").split(",")){String[] pair=item.split(":");if(Duty.accept(db,uid,member.getString("name"),bid,pair[0],Long.parseLong(pair[1])))accepted++;}
     ((NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE)).cancel((uid+"duty"+bid).hashCode());final int count=accepted;new android.os.Handler(android.os.Looper.getMainLooper()).post(()->android.widget.Toast.makeText(c,count>0?count+" काम स्वीकार हुए":"काम बदल गया है। सूची जाँचें।",android.widget.Toast.LENGTH_LONG).show());
    }
    String msg=data.getString("text");
    if(msg!=null&&!msg.isEmpty()&&!"duty".equals(data.getString("kind")))Alerts.notifyOnce(c,uid,"push"+data.getString("kind"),data.getString("id"),msg);
    Query q=db.collection("eventPrep").whereGreaterThanOrEqualTo("date",new java.text.SimpleDateFormat("yyyy-MM-dd",Locale.US){{setTimeZone(TimeZone.getTimeZone("Asia/Kolkata"));}}.format(new Date()));
    long next=Long.MAX_VALUE;
    for(DocumentSnapshot d:Tasks.await(q.get(Source.SERVER),25,TimeUnit.SECONDS)){
     String id=d.getId();if(!owner&&!((List)d.get("members")).contains(uid))continue;
     Map tasks=(Map)d.get("tasks");boolean active=false;
     for(Object t:tasks.values())if(Duty.pending((Map)t,uid,owner)){active=true;break;}
     if(active){DocumentSnapshot ev=get(db,owner?"eventBookings":"eventStaffBookings",id);active=ev.exists()&&!"cancelled".equals(ev.getString("status"))&&!"completed".equals(ev.getString("status"))&&!Boolean.TRUE.equals(get(db,"eventClosing",id).getBoolean("closed"));}
     long delay=Duty.remind(c,d,uid,owner,active);if(delay>0)next=Math.min(next,delay);
    }
    if(next!=Long.MAX_VALUE){
     OneTimeWorkRequest nextCheck=new OneTimeWorkRequest.Builder(Check.class).setInputData(new Data.Builder().putString("uid",uid).putBoolean("cycle",true).build()).setInitialDelay(Math.max(15,next/1000+1),TimeUnit.SECONDS).setConstraints(new Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()).build();
     WorkManager.getInstance(c).enqueueUniqueWork("duty-"+uid,data.getBoolean("cycle",false)?ExistingWorkPolicy.APPEND_OR_REPLACE:ExistingWorkPolicy.KEEP,nextCheck);
    }
    return Result.success();
   }catch(Exception e){if(bid!=null)Alerts.notifyOnce(c,uid,"acceptError",""+System.currentTimeMillis(),"स्वीकृति की पुष्टि नहीं हुई। ऐप में बाकी काम जाँचें।");return bid==null&&getRunAttemptCount()<3?Result.retry():Result.success();}
  }
 }
}

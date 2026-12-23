package com.mirzapur.catering;

import android.webkit.WebResourceResponse;
import com.google.android.gms.tasks.Tasks;
import com.google.firebase.appcheck.FirebaseAppCheck;
import com.google.firebase.appcheck.playintegrity.PlayIntegrityAppCheckProviderFactory;
import com.google.firebase.firestore.*;
import java.io.ByteArrayInputStream;
import java.util.concurrent.TimeUnit;
import java.util.*;
import org.json.*;

final class Catalogue {
 private static FirebaseFirestore db;
 static synchronized void init(){
  if(db!=null)return;
  FirebaseAppCheck.getInstance().installAppCheckProviderFactory(PlayIntegrityAppCheckProviderFactory.getInstance());
  db=FirebaseFirestore.getInstance();
 }
 static WebResourceResponse reply(String value){
  WebResourceResponse r=new WebResourceResponse("application/json","UTF-8",new ByteArrayInputStream(value.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
  r.setResponseHeaders(Collections.singletonMap("Cache-Control","no-store"));
  return r;
 }
 private static com.google.android.gms.tasks.Task<com.google.firebase.appcheck.AppCheckToken> pending;
 private static synchronized com.google.android.gms.tasks.Task<com.google.firebase.appcheck.AppCheckToken> token(){
  if(pending==null||pending.isComplete())pending=FirebaseAppCheck.getInstance().getAppCheckToken(false);
  return pending;
 }
 static WebResourceResponse failure(String code){
  android.util.Log.w("Catalogue","Read status: "+code);
  return reply("{\"unavailable\":true,\"code\":"+JSONObject.quote(code)+"}");
 }
 static WebResourceResponse read(String path){
  if("verify".equals(path)){
   try{
    Tasks.await(token(),13,TimeUnit.SECONDS);
    return reply("{\"ok\":true}");
   }catch(Exception ex){
    String code="APP_CHECK";
    for(Throwable e=ex;e!=null;e=e.getCause()){
     String msg=String.valueOf(e.getMessage()).toLowerCase(Locale.ROOT);
     if(e instanceof java.util.concurrent.TimeoutException)code="TIMEOUT";
     if(e instanceof java.io.IOException)code="NETWORK";
     if(msg.contains("403"))code="APP_403";
     if(msg.contains("400"))code="APP_400";
     if(msg.contains("too many")||msg.contains("throttl"))code="RETRY_LATER";
     if(msg.contains("api_key")||msg.contains("api key"))code="API_KEY";
     if(msg.contains("play store")||msg.contains("play services"))code="PLAY_SERVICES";
     if(msg.contains("cloud project")||msg.contains("cloud_project"))code="CLOUD_PROJECT";
     java.util.regex.Matcher match=java.util.regex.Pattern.compile("integrity api error \\((-?[0-9]+)\\)").matcher(msg);
     if(match.find())code="PLAY_"+match.group(1);
    }
    return failure(code);
   }
  }
  try{
   if("cateringConfig".equals(path)||"businessSettings".equals(path)){
    DocumentSnapshot d=Tasks.await(db.collection(path).document("public").get(Source.SERVER),14,TimeUnit.SECONDS);
    if(!d.exists())return reply("{}");
    JSONObject data=new JSONObject();
    if("businessSettings".equals(path)){
     data.put("serviceWhatsApp",d.getString("serviceWhatsApp"));
     data.put("whatsappEnabled",d.getBoolean("whatsappEnabled"));
    }else data.put("config",new JSONObject().put("json",d.getString("config.json")));
    return reply(data.toString());
   }
   boolean slots="eventSlots".equals(path);
   if(!slots&&!"eventVenues".equals(path))return reply("{}");
   Query q=db.collection(path);
   if(!slots)q=q.whereEqualTo("active",true);
   JSONArray rows=new JSONArray();
   for(DocumentSnapshot d:Tasks.await(q.get(Source.SERVER),14,TimeUnit.SECONDS)){
    JSONObject data=new JSONObject();
    if(slots)data.put("booked",Boolean.TRUE.equals(d.getBoolean("booked")));
    else for(String key:new String[]{"name","address","media","services","capacity","events","terms","facilities","minGuests","ready","active","venuePrice","platePrice"})data.put(key,JSONObject.wrap(d.get(key)));
    rows.put(new JSONObject().put("id",d.getId()).put("fields",data));
   }
   return reply(rows.toString());
  }catch(Exception ex){
   Throwable e=ex.getCause()==null?ex:ex.getCause();
   String code=e instanceof FirebaseFirestoreException?((FirebaseFirestoreException)e).getCode().name():e.getClass().getSimpleName();
   return failure(code);
  }
 }
}

/** Month view backed by fresh server reads; never labels an unverified date as free. */
final class BookingCalendar {
 static final int RED=0xffa71935,INK=0xff292124,MUTE=0xff74686a,FREE=0xffe7f5ec,GREEN=0xff17664a,FULL=0xfffde5e8,GRAY=0xfff0edef,WHITE=0xffffffff;
 static final java.util.TimeZone ZONE=java.util.TimeZone.getTimeZone("Asia/Kolkata");
 interface Chosen {void pick(String date,boolean booked);}
 private final android.app.Activity activity; private final String venueId,title;private final boolean browse;private final Chosen callback;private android.app.Dialog dialog;private android.widget.LinearLayout content,grid;private android.widget.TextView heading,state;private java.util.Calendar month;private int generation;private java.util.Map<String,Boolean> dates;private final String selected;
 BookingCalendar(android.app.Activity a,String venue,String title,String initial,boolean browse,Chosen cb){activity=a;venueId=venue;this.title=title;this.browse=browse;callback=cb;selected=initial;month=java.util.Calendar.getInstance(ZONE);try{java.text.SimpleDateFormat f=new java.text.SimpleDateFormat("yyyy-MM-dd",java.util.Locale.US);f.setTimeZone(ZONE);month.setTime(f.parse(initial));}catch(Exception ignored){}month.set(java.util.Calendar.DAY_OF_MONTH,1);}
 int dp(int n){return Math.round(n*activity.getResources().getDisplayMetrics().density);}
 String format(java.util.Calendar c,String pattern,java.util.Locale loc){java.text.SimpleDateFormat f=new java.text.SimpleDateFormat(pattern,loc);f.setTimeZone(ZONE);return f.format(c.getTime());}
 android.graphics.drawable.GradientDrawable bg(int color,int radius){android.graphics.drawable.GradientDrawable d=new android.graphics.drawable.GradientDrawable();d.setColor(color);d.setCornerRadius(dp(radius));return d;}
 android.widget.LinearLayout column(){android.widget.LinearLayout x=new android.widget.LinearLayout(activity);x.setOrientation(1);return x;}
 android.widget.LinearLayout row(){android.widget.LinearLayout x=new android.widget.LinearLayout(activity);x.setGravity(android.view.Gravity.CENTER_VERTICAL);return x;}
 android.widget.TextView label(String text,int size,int color,boolean bold){android.widget.TextView t=new android.widget.TextView(activity);t.setText(text);t.setTextSize(size);t.setTextColor(color);t.setTypeface(android.graphics.Typeface.DEFAULT,bold?1:0);t.setGravity(android.view.Gravity.CENTER);return t;}
 android.widget.TextView control(String name,java.lang.Runnable action){android.widget.TextView t=label(name,18,RED,true);t.setBackground(bg(0xffffedf0,12));t.setMinHeight(dp(46));t.setMinWidth(dp(46));t.setOnClickListener(v->action.run());return t;}
 void show(){dialog=new android.app.Dialog(activity);dialog.requestWindowFeature(android.view.Window.FEATURE_NO_TITLE);content=column();content.setPadding(dp(16),dp(18),dp(16),dp(16));content.setBackground(bg(WHITE,22));android.widget.TextView titleText=label(title,18,INK,true);titleText.setGravity(android.view.Gravity.START);content.addView(titleText,-1,dp(38));android.widget.LinearLayout top=row();content.addView(top,-1,dp(54));android.widget.TextView previous=control("‹",()->change(-1));previous.setContentDescription("पिछला महीना");top.addView(previous,dp(46),dp(44));heading=label("",18,INK,true);top.addView(heading,new android.widget.LinearLayout.LayoutParams(0,dp(48),1));android.widget.TextView next=control("›",()->change(1));next.setContentDescription("अगला महीना");top.addView(next,dp(46),dp(44));if(!venueId.isEmpty()){android.widget.LinearLayout legend=row();content.addView(legend,-1,dp(35));for(String[] item:new String[][]{{"खाली","green"},{"बुक है","red"},{"पुष्टि बाकी","gray"}}){int color=item[1].equals("green")?GREEN:item[1].equals("red")?RED:MUTE;int fill=item[1].equals("green")?FREE:item[1].equals("red")?FULL:GRAY;android.widget.TextView badge=label(item[0],12,color,true);badge.setBackground(bg(fill,8));android.widget.LinearLayout.LayoutParams lp=new android.widget.LinearLayout.LayoutParams(0,dp(28),1);lp.setMargins(dp(2),0,dp(2),0);legend.addView(badge,lp);}}
 state=label("",12,MUTE,false);content.addView(state,-1,dp(33));grid=column();content.addView(grid,-1,-2);android.widget.LinearLayout footer=row();footer.setPadding(0,dp(14),0,0);content.addView(footer,-1,-2);android.widget.TextView refresh=control("फिर जाँचें",this::load);footer.addView(refresh,new android.widget.LinearLayout.LayoutParams(0,dp(46),1));android.widget.TextView close=control("बंद करें",()->dialog.dismiss());android.widget.LinearLayout.LayoutParams cp=new android.widget.LinearLayout.LayoutParams(0,dp(46),1);cp.leftMargin=dp(10);footer.addView(close,cp);dialog.setContentView(content);dialog.getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(android.graphics.Color.TRANSPARENT));dialog.show();dialog.getWindow().setLayout(Math.min(activity.getResources().getDisplayMetrics().widthPixels-dp(22),dp(460)),-2);dialog.setOnDismissListener(d->generation++);load();}
 void change(int n){month.add(java.util.Calendar.MONTH,n);load();}
 void load(){int token=++generation;dates=null;render();if(venueId.isEmpty()){state.setText("कार्यक्रम के लिए तारीख चुनें");return;}state.setText("लाइव तारीखें जाँच रहे हैं…");String prefix=venueId+"_"+format(month,"yyyy-MM",java.util.Locale.US)+"-";FirebaseFirestore db=FirebaseFirestore.getInstance();db.collection("eventVenues").document(venueId).get(Source.SERVER).addOnSuccessListener(venue->{if(token!=generation||!dialog.isShowing())return;if(!venue.exists()||!Boolean.TRUE.equals(venue.getBoolean("active"))||!Boolean.TRUE.equals(venue.getBoolean("ready"))){state.setText("यह वेन्यू अभी बुकिंग के लिए प्रकाशित नहीं है");return;}db.collection("eventSlots").whereGreaterThanOrEqualTo(FieldPath.documentId(),prefix).whereLessThan(FieldPath.documentId(),prefix+"~").get(Source.SERVER).addOnSuccessListener(result->{if(token!=generation||!dialog.isShowing())return;dates=new java.util.HashMap<>();for(DocumentSnapshot doc:result.getDocuments()){String id=doc.getId();if(id.startsWith(prefix)&&id.length()>=venueId.length()+11&&Boolean.TRUE.equals(doc.getBoolean("booked")))dates.put(id.substring(venueId.length()+1,venueId.length()+11),true);}render();state.setText("लाइव उपलब्धता · चुने हुए वेन्यू की");}).addOnFailureListener(e->{if(token!=generation||!dialog.isShowing())return;state.setText("लाइव जानकारी नहीं मिली · फिर जाँचें");render();});}).addOnFailureListener(e->{if(token!=generation||!dialog.isShowing())return;state.setText("वेन्यू की लाइव पुष्टि नहीं मिली · फिर जाँचें");render();});}
 void render(){grid.removeAllViews();heading.setText(format(month,"MMMM yyyy",new java.util.Locale("hi","IN")));android.widget.LinearLayout weekdays=row();grid.addView(weekdays,-1,dp(32));for(String d:new String[]{"रवि","सोम","मंगल","बुध","गुरु","शुक्र","शनि"})weekdays.addView(label(d,11,MUTE,true),new android.widget.LinearLayout.LayoutParams(0,-1,1));int offset=month.get(java.util.Calendar.DAY_OF_WEEK)-1,days=month.getActualMaximum(java.util.Calendar.DAY_OF_MONTH);String today=format(java.util.Calendar.getInstance(ZONE),"yyyy-MM-dd",java.util.Locale.US),base=format(month,"yyyy-MM",java.util.Locale.US);for(int r=0;r<(offset+days+6)/7;r++){android.widget.LinearLayout line=row();grid.addView(line,-1,dp(47));for(int i=0;i<7;i++){int num=r*7+i-offset+1;android.widget.TextView cell;if(num<1||num>days){cell=label("",13,MUTE,false);}else{String day=base+String.format(java.util.Locale.US,"-%02d",num);boolean past=!browse&&day.compareTo(today)<0,known=venueId.isEmpty()||dates!=null,booked=dates!=null&&Boolean.TRUE.equals(dates.get(day));int color=past?0xffaca6a4:!known?MUTE:booked?RED:GREEN;int fill=past?0xfff5f3f2:!known?GRAY:booked?FULL:FREE;cell=label(""+num,16,color,true);android.graphics.drawable.GradientDrawable b=bg(fill,9);if(day.equals(selected))b.setStroke(dp(2),RED);cell.setBackground(b);cell.setContentDescription(day+(!known?" पुष्टि बाकी":booked?" बुक है":" खाली"));final boolean enabled=!past&&known&&(browse||!booked);cell.setOnClickListener(v->{if(enabled){dialog.dismiss();callback.pick(day,booked);}else android.widget.Toast.makeText(activity,past?"पुरानी तारीख":booked?"यह तारीख बुक है":"लाइव उपलब्धता की पुष्टि बाकी है",android.widget.Toast.LENGTH_SHORT).show();});}android.widget.LinearLayout.LayoutParams p=new android.widget.LinearLayout.LayoutParams(0,-1,1);p.setMargins(dp(2),dp(2),dp(2),dp(2));line.addView(cell,p);}}}
}

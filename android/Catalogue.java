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

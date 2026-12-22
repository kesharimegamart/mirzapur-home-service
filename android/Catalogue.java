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
 static WebResourceResponse read(String path){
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
   android.util.Log.w("Catalogue","Server read failed: "+code);
   return reply("{\"unavailable\":true}");
  }
 }
}
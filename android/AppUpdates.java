package com.mirzapur.catering;
import android.app.*;
import android.content.*;
import android.net.Uri;
import android.widget.Toast;
import java.net.*;
import java.io.*;
import org.json.JSONObject;

final class AppUpdates {
 private static final String BASE="https://gomirzapurhomeservice.com/";
 private static final java.util.Set<Activity> pending=java.util.Collections.newSetFromMap(new java.util.WeakHashMap<Activity,Boolean>());
 static String version(Activity a){
  try{return "V"+a.getPackageManager().getPackageInfo(a.getPackageName(),0).versionName;}catch(Exception e){return "";}
 }
 private static void notify(Activity a,String msg){Toast.makeText(a,msg,Toast.LENGTH_LONG).show();}
 static void check(Activity a,boolean manual){
  SharedPreferences pref=a.getSharedPreferences("appRelease",0);
  long elapsed=System.currentTimeMillis()-pref.getLong("checked",0);
  if(!manual&&elapsed>=0&&elapsed<6*3600000L)return;
  if(!pending.add(a)){if(manual)notify(a,"अपडेट की जाँच चल रही है");return;}
  if(manual)notify(a,"नया वर्ज़न जाँच रहे हैं…");
  new Thread(()->{
   int latest=-1;HttpURLConnection c=null;
   try{
    c=(HttpURLConnection)new URL(BASE+"android-release.json?t="+System.currentTimeMillis()/60000).openConnection();
    c.setConnectTimeout(6000);c.setReadTimeout(7000);c.setInstanceFollowRedirects(false);c.setUseCaches(false);
    if(c.getResponseCode()!=200)throw new IOException();
    try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
     byte[] buf=new byte[512];int n;
     while((n=in.read(buf))!=-1){if(out.size()+n>4096)throw new IOException();out.write(buf,0,n);}
     JSONObject info=new JSONObject(out.toString("UTF-8"));
     if(a.getPackageName().equals(info.getString("package")))latest=info.getInt("versionCode");
    }
   }catch(Exception ignored){}finally{if(c!=null)c.disconnect();}
   final int code=latest;
   a.runOnUiThread(()->{
    pending.remove(a);
    if(a.isFinishing()||a.isDestroyed()||!a.hasWindowFocus())return;
    if(code<=0){if(manual)notify(a,"अपडेट नहीं जाँच सके। इंटरनेट देखकर फिर कोशिश करें।");return;}
    int installed;
    try{installed=a.getPackageManager().getPackageInfo(a.getPackageName(),0).versionCode;}catch(Exception e){return;}
    pref.edit().putLong("checked",System.currentTimeMillis()).apply();
    if(code<=installed){if(manual)notify(a,"आपका ऐप अपडेट है • "+version(a));return;}
    new AlertDialog.Builder(a).setTitle("नया अपडेट उपलब्ध है • V"+code)
      .setMessage("डाउनलोड के बाद APK खोलें और Update दबाएँ। पुराना ऐप न हटाएँ।")
      .setNegativeButton("बाद में",null).setPositiveButton("डाउनलोड करें",(d,i)->{
       try{a.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(BASE+"downloads/Mirzapur-Catering-v"+code+".apk")));}
       catch(ActivityNotFoundException ex){notify(a,"डाउनलोड के लिए ब्राउज़र खोलें।");}
      }).show();
   });
  },"release-check").start();
 }
}

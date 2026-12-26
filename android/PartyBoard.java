package com.mirzapur.catering;
import android.app.*;
import android.widget.*;
import android.view.*;
import android.content.res.ColorStateList;
import com.google.firebase.firestore.*;
import java.util.*;
import java.text.SimpleDateFormat;

final class PartyBoard {
 final TeamActivity a;
 ListenerRegistration listener;
 final int green=0xff126448;
 PartyBoard(TeamActivity a){this.a=a;}
 void stop(){if(listener!=null)listener.remove();listener=null;}
 String v(Map m,String k){Object x=m.get(k);return x==null?"":x.toString();}
 String stamp(Map m){
  Object x=m.get("at");if(!(x instanceof com.google.firebase.Timestamp))return "";
  SimpleDateFormat f=new SimpleDateFormat("dd MMM, h:mm a",Locale.ENGLISH);
  f.setTimeZone(TimeZone.getTimeZone("Asia/Kolkata"));return f.format(((com.google.firebase.Timestamp)x).toDate());
 }
 void watch(LinearLayout host,DocumentSnapshot booking,boolean summary){
  stop();int token=a.epoch;String uid=a.user.getUid();
  Query q=a.db.collection("eventPrep");
  if(!a.owner)q=q.whereArrayContains("members",uid);
  if(booking!=null)q=q.whereEqualTo(FieldPath.documentId(),booking.getId());
  a.text(host,"तैयारी की स्थिति लोड हो रही है…",13,a.MUTE,false);
  listener=q.addSnapshotListener(MetadataChanges.INCLUDE,(snap,err)->{
   if(token!=a.epoch||a.user==null||!uid.equals(a.user.getUid()))return;
   host.removeAllViews();
   if(err!=null||snap==null||snap.getMetadata().isFromCache()){
    a.text(host,err!=null?"तैयारी उपलब्ध नहीं • अनुमति या कनेक्शन जाँचें":"सर्वर से पुष्टि बाकी है",13,a.MUTE,false);return;
   }
   if(snap.getMetadata().hasPendingWrites()){a.text(host,"सेव हो रहा है…",14,a.MUTE,false);return;}
   List<DocumentSnapshot> docs=new ArrayList<>(snap.getDocuments());
   docs.sort((x,y)->a.str(x,"date").compareTo(a.str(y,"date")));
   int total=0,done=0,mine=0;String recent="";long latest=0;
   for(DocumentSnapshot d:docs){
    Map tasks=(Map)d.get("tasks");if(tasks==null)continue;
    int count=0;
    for(Object x:tasks.values()){
     Map t=(Map)x;if("done".equals(t.get("state")))count++;
     else if(uid.equals(t.get("uid")))mine++;
     Object at=t.get("at");
     if(at instanceof com.google.firebase.Timestamp){
      long time=((com.google.firebase.Timestamp)at).toDate().getTime();
      if(time>latest){latest=time;recent=a.str(d,"place")+" • "+v(t,"title")+" • "+label(v(t,"state"))+" · "+v(t,"byName")+" · "+stamp(t);}
     }
    }
    total+=tasks.size();done+=count;
    if(summary)continue;
    LinearLayout c=a.card(host);
    a.text(c,a.str(d,"place")+"  ·  "+a.indian(a.str(d,"date")),17,a.INK,true);
    a.text(c,a.str(d,"kind")+"  ·  #"+d.getId().substring(0,Math.min(7,d.getId().length())),12,a.MUTE,false);
    int pct=100*count/Math.max(1,tasks.size());
    a.text(c,pct+"% तैयार    •    "+count+" पूरे    •    "+(tasks.size()-count)+" बाकी",15,green,true);
    ProgressBar bar=new ProgressBar(a,null,android.R.attr.progressBarStyleHorizontal);
    bar.setProgressTintList(ColorStateList.valueOf(green));bar.setProgress(pct);c.addView(bar,-1,a.dp(12));
    ArrayList<Map> sorted=new ArrayList<>();for(Object x:tasks.values())sorted.add((Map)x);
    sorted.sort(Comparator.comparingInt((Map t)->"done".equals(t.get("state"))?2:uid.equals(t.get("uid"))?0:1).thenComparing(t->v(t,"title")));
    for(Map t:sorted){
     boolean complete="done".equals(t.get("state"));
     LinearLayout row=a.card(c);
     a.text(row,v(t,"title"),16,a.INK,true);
     a.text(row,v(t,"name")+"  ·  "+label(v(t,"state")),14,complete?green:a.RED,true);
     if(!v(t,"note").isEmpty())a.text(row,v(t,"note"),14,a.INK,false);
     a.text(row,"अपडेट • "+v(t,"byName")+" · "+stamp(t),12,a.MUTE,false);
     if(!complete&&(a.owner||uid.equals(t.get("uid")))){
      if("pending".equals(t.get("state")))a.button(row,"काम शुरू करें",()->change(d,t,"working"),false);
      a.button(row,"✓ काम पूरा हुआ",()->change(d,t,"done"),true);
     }
     if(a.owner||uid.equals(t.get("uid")))a.button(row,"बिल की फोटो • जोड़ें या देखें",()->a.desk.receipt(d,v(t,"key")),false);
     if(complete&&a.owner)a.button(row,"दोबारा खोलें",()->change(d,t,"pending"),false);
    }
   }
   if(summary){
    a.text(host,"इवेंट की तैयारी   •   "+done+"/"+total+" पूरे   ·   "+(total-done)+" बाकी",15,a.INK,true);
    if(!recent.isEmpty())a.text(host,recent,13,a.MUTE,false);
    if(!a.owner)a.text(host,"मेरे बचे काम • "+mine,14,a.RED,true);
   }else if(docs.isEmpty())a.text(host,"अभी कोई काम नहीं सौंपा गया",14,a.MUTE,false);
  });
 }
 String label(String s){return "done".equals(s)?"✓ पूरा":"working".equals(s)?"काम जारी":"बाकी";}
 void home(){
  LinearLayout c=a.card(a.main);
  a.button(c,a.owner?"पार्टी की तैयारी देखें  ›":"मेरे काम और पार्टी की तैयारी  ›",()->open(null),false);
  LinearLayout box=new LinearLayout(a);box.setOrientation(1);c.addView(box);watch(box,null,true);
 }
 void open(DocumentSnapshot b){
  a.page("पार्टी की तैयारी",true);a.text(a.main,"बाकी काम पहले दिखेंगे • नाम पर अपनी ड्यूटी जाँचें",13,a.MUTE,false);
  if(a.owner){
   if(b==null)a.button(a.main,"＋ बुकिंग चुनकर काम सौंपें",a::records,true);
   else a.button(a.main,"＋ नया काम सौंपें",()->assign(b),true);
  }
  LinearLayout host=new LinearLayout(a);host.setOrientation(1);a.main.addView(host);watch(host,b,false);
 }
 EditText input(String hint,int limit){
  EditText e=new EditText(a);e.setHint(hint);e.setTextColor(a.INK);e.setHintTextColor(a.MUTE);e.setTextSize(16);
  e.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(limit)});return e;
 }
 void change(DocumentSnapshot d,Map t,String state){
  EditText note=input("नोट (वैकल्पिक) • खर्च या ग्राहक विवरण न लिखें",200);note.setText(v(t,"note"));
  new AlertDialog.Builder(a).setTitle(v(t,"title")+" • "+label(state)).setView(note).setNegativeButton("वापस",null)
   .setPositiveButton("सेव करें",(dialog,which)->save(d.getReference(),null,t,state,a.value(note))).show();
 }
 void duty(DocumentSnapshot b){
  if(!a.owner){open(b);return;}
  String[] roles={"हलवाई","वेटर","सफाई","राशन","डेकोरेशन","लाइट व जनरेटर","अन्य"};
  new AlertDialog.Builder(a).setTitle("ड्यूटी चुनें").setItems(roles,(d,i)->{open(b);assign(b,roles[i]+" • ");}).show();
 }
 void assign(DocumentSnapshot b){assign(b,"");}
 void assign(DocumentSnapshot b,String initial){
  a.run("टीम की सूची आ रही है…",()->a.await(a.db.collection("eventTeam").whereEqualTo("active",true).get(Source.SERVER)).getDocuments(),team->{
   a.status.setVisibility(View.GONE);
   List<String> ids=new ArrayList<>(),names=new ArrayList<>();ids.add(a.user.getUid());names.add("Owner");
   for(DocumentSnapshot m:team){ids.add(m.getId());names.add(a.str(m,"name"));}
   LinearLayout form=a.card(new LinearLayout(a));
   ((ViewGroup)form.getParent()).removeView(form);
   EditText task=input("काम • जैसे राशन लाना",80);form.addView(task);task.setText(initial);task.setSelection(task.length());task.setHint("काम, संख्या और समय");
   Spinner who=new Spinner(a);who.setAdapter(new ArrayAdapter<String>(a,android.R.layout.simple_spinner_dropdown_item,names));form.addView(who,-1,a.dp(52));
   a.text(form,"इस पार्टी की टीम को सभी काम और नोट दिखेंगे।",13,a.MUTE,false);
   AlertDialog box=new AlertDialog.Builder(a).setTitle("काम सौंपें").setView(form).setNegativeButton("वापस",null).setPositiveButton("सौंपें",null).show();
   box.getButton(-1).setOnClickListener(v->{
    if(a.value(task).isEmpty()){task.setError("काम लिखें");return;}
    int i=who.getSelectedItemPosition();String key="t"+UUID.randomUUID().toString().replace("-","");
    box.dismiss();save(a.db.collection("eventPrep").document(b.getId()),b,a.map("key",key,"title",a.value(task),"uid",ids.get(i),"name",names.get(i)),"pending","");
   });
  });
 }
 @SuppressWarnings("unchecked")
 void save(DocumentReference ref,DocumentSnapshot booking,Map old,String state,String note){
  String uid=a.user.getUid(),name=a.owner?"Owner":a.memberName;
  a.run("सेव हो रहा है…",()->{
   a.requireSession();
   return a.await(a.db.runTransaction(tx->{
    DocumentSnapshot doc=tx.get(ref);String key=v(old,"key");
    Map<String,Object> tasks=doc.exists()?new HashMap<>((Map<String,Object>)doc.get("tasks")):new HashMap<>();
    Map<String,Object> update=new HashMap<>(old);
    if(booking!=null){
     DocumentSnapshot fresh=tx.get(booking.getReference());
     if(!fresh.exists()||"cancelled".equals(fresh.getString("status")))throw new IllegalStateException("Inactive event");
     List<String> members=new ArrayList<>();if(doc.exists())members.addAll((List<String>)doc.get("members"));
     for(String id:new String[]{v(old,"uid"),fresh.getString("createdByUid")})if(id!=null&&!members.contains(id))members.add(id);
     update.put("rev",1L);
     update.putAll(a.map("state",state,"note",note,"by",uid,"byName",name,"at",FieldValue.serverTimestamp()));tasks.put(key,update);tx.set(ref,a.map("members",members,"tasks",tasks,"date",a.str(fresh,"date"),"place",a.str(fresh,"venueName"),"kind",a.str(fresh,"event"),"last",key));
    }else{
     if(!old.equals(tasks.get(key)))throw new IllegalStateException("Changed");
     update.put("rev",((Number)old.get("rev")).longValue()+1);
    }
    update.putAll(a.map("state",state,"note",note,"by",uid,"byName",name,"at",FieldValue.serverTimestamp()));
    if(booking!=null)return true;
    else tx.update(ref,"tasks."+key,update,"last",key);
    return true;
   }));
  },ok->{a.status.setVisibility(View.GONE);Toast.makeText(a,"अपडेट सेव हुआ",Toast.LENGTH_SHORT).show();});
 }
}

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
 Runnable current; ListenerRegistration listener;
 final int green=0xff126448;
 PartyBoard(TeamActivity a){this.a=a;}
 void stop(){current=null;if(listener!=null)listener.remove();listener=null;}
 String v(Map m,String k){Object x=m.get(k);return x==null?"":x.toString();}
 String stamp(Map m){
  Object x=m.get("at");if(!(x instanceof com.google.firebase.Timestamp))return "";
  SimpleDateFormat f=new SimpleDateFormat("dd MMM, h:mm a",Locale.ENGLISH);
  f.setTimeZone(TimeZone.getTimeZone("Asia/Kolkata"));return f.format(((com.google.firebase.Timestamp)x).toDate());
 }
 void watch(LinearLayout host,DocumentSnapshot booking,boolean summary){
  stop();int token=a.epoch;String uid=a.user.getUid();
  Query q=a.db.collection("eventPrep");
  if(!a.owner&&booking==null)q=q.whereArrayContains("members",uid);
  if(booking!=null)q=q.whereEqualTo(FieldPath.documentId(),booking.getId());
  a.text(host,"तैयारी की स्थिति लोड हो रही है…",13,a.MUTE,false);
  listener=q.addSnapshotListener(MetadataChanges.INCLUDE,(snap,err)->{
   if(token!=a.epoch||a.user==null||!uid.equals(a.user.getUid()))return;
   current=null;host.removeAllViews();
   if(err!=null||snap==null||snap.getMetadata().isFromCache()){
    a.text(host,err!=null?"तैयारी उपलब्ध नहीं • अनुमति या कनेक्शन जाँचें":"सर्वर से पुष्टि बाकी है",13,a.MUTE,false);return;
   }
   if(snap.getMetadata().hasPendingWrites()){a.text(host,"सेव हो रहा है…",14,a.MUTE,false);return;}
   List<DocumentSnapshot> docs=new ArrayList<>(snap.getDocuments());
   docs.sort((x,y)->a.str(x,"date").compareTo(a.str(y,"date")));
   int total=0,done=0,mine=0;String recent="";long latest=0;
   for(DocumentSnapshot d:docs){
    Map tasks=(Map)d.get("tasks");if(tasks==null||tasks.isEmpty())continue;
    if(!a.owner){boolean found=false;for(Object x:tasks.values())if(uid.equals(((Map)x).get("uid"))){found=true;break;}if(!found)continue;}
    int count=0,visible=0;
    for(Object x:tasks.values()){
     Map t=(Map)x;if(summary&&!a.owner&&!uid.equals(t.get("uid")))continue;visible++;if("done".equals(t.get("state")))count++;
     else if(uid.equals(t.get("uid")))mine++;
     Object at=t.get("at");
     if(at instanceof com.google.firebase.Timestamp){
      long time=((com.google.firebase.Timestamp)at).toDate().getTime();
      if(time>latest){latest=time;recent=a.str(d,"place")+" • "+v(t,"title")+" • "+label(v(t,"state"))+" · "+v(t,"byName")+" · "+stamp(t);}
     }
    }
    total+=visible;done+=count;
    if(summary)continue;
    int finished=count;if(booking!=null)current=()->draw(host,d,booking,uid,tasks,finished);draw(host,d,booking,uid,tasks,count);
   }
   if(summary){
    a.text(host,"इवेंट की तैयारी   •   "+done+"/"+total+" पूरे   ·   "+(total-done)+" बाकी",15,a.INK,true);
    if(!recent.isEmpty())a.text(host,recent,13,a.MUTE,false);
    if(!a.owner)a.text(host,"मेरे बचे काम • "+mine,14,a.RED,true);
   }else if(total==0)a.text(host,"अभी कोई काम नहीं सौंपा गया",14,a.MUTE,false);
  });
 }
 String label(String s){return "done".equals(s)?"✓ पूरा":"working".equals(s)?"काम जारी":"बाकी";}
 final Map<String,Boolean> openGroups=new HashMap<>();
 TextView cell(LinearLayout r,String title,int width,int color,Runnable action){
  TextView x=a.text(r,title,14,color,true);x.setGravity(width==0?19:17);
  x.setMinimumHeight(a.dp(46));x.setLayoutParams(new LinearLayout.LayoutParams(a.dp(width),-2,width==0?1:0));
  if(action!=null)x.setOnClickListener(v->action.run());return x;
 }
 void draw(LinearLayout host,DocumentSnapshot d,DocumentSnapshot booking,String uid,Map tasks,int count){
  LinearLayout c=a.card(host);
  DocumentSnapshot target=booking;
  if(target==null){a.text(c,a.str(d,"place")+" · "+a.indian(a.str(d,"date")),16,a.INK,true);
   for(DocumentSnapshot item:a.ops.briefs)if(item.getId().equals(d.getId()))target=item;}
  final DocumentSnapshot party=target;
  boolean unlocked=!a.ops.closed.contains(d.getId());
  int pct=100*count/Math.max(1,tasks.size());
  a.text(c,pct+"% तैयार   ·   "+count+" पूरे   ·   "+(tasks.size()-count)+" बाकी",14,green,true);
  ProgressBar bar=new ProgressBar(a,null,android.R.attr.progressBarStyleHorizontal);bar.setProgressTintList(ColorStateList.valueOf(green));bar.setProgress(pct);c.addView(bar);
  List<Map> sorted=new ArrayList<>();for(Object t:tasks.values())sorted.add((Map)t);
  sorted.sort(Comparator.comparingInt((Map t)->uid.equals(t.get("uid"))?0:1).thenComparing(t->v(t,"name")).thenComparingInt(t->"done".equals(t.get("state"))?1:0).thenComparing(t->v(t,"title")));
  Map<String,List<Map>> groups=new LinkedHashMap<>();for(Map t:sorted)groups.computeIfAbsent(v(t,"uid"),k->new ArrayList<>()).add(t);
  for(String id:groups.keySet()){
   List<Map> list=groups.get(id);boolean mine=uid.equals(id),allowed=a.owner||mine;
   int done=0;for(Map t:list)if("done".equals(t.get("state")))done++;
   String tag=d.getId()+"/"+id;
   String title=v(list.get(0),"name")+(mine?" · मेरे काम":"")+"    "+done+"/"+list.size()+" पूरे";
   TextView head=a.text(c,"",16,a.RED,true);head.setBackgroundColor(0xfffbefef);head.setGravity(19);head.setMinimumHeight(a.dp(48));
   LinearLayout body=a.ops.stack();c.addView(body);
   Runnable show=()->{boolean on=openGroups.getOrDefault(tag,mine);body.setVisibility(on?0:8);head.setText((on?"  ▾  ":"  ▸  ")+title);};
   head.setOnClickListener(v->{openGroups.put(tag,body.getVisibility()!=0);show.run();});show.run();
   if(allowed){long adv=0,spent=0,bal=0;for(DocumentSnapshot r:a.ops.rows)if(id.equals(r.get("who"))&&d.getId().equals(r.get("bid"))&&!Boolean.TRUE.equals(r.get("void"))){
    bal+=a.ops.balance(r);if("एडवांस".equals(r.get("kind")))adv+=a.num(r,"amount");if("खर्च".equals(r.get("kind")))spent+=a.num(r,"amount");}
    a.text(body,"खर्च "+a.money(spent)+(adv!=0||bal!=0?" · एडवांस "+a.money(adv)+" · "+a.ops.balanceLabel(bal):""),13,a.MUTE,false);}
   for(Map t:list){
    boolean doneNow="done".equals(t.get("state"));
    LinearLayout row=a.band(body);row.setGravity(16);
    if(allowed&&unlocked&&!doneNow){CheckBox check=new CheckBox(a);check.setContentDescription(v(t,"title")+" पूरा करें");row.addView(check,a.dp(42),a.dp(48));
     check.setOnClickListener(x->{check.setChecked(false);save(d.getReference(),null,t,"done",v(t,"note"));});}
    else cell(row,doneNow?"✓":"•",36,doneNow?green:a.RED,null);
    cell(row,v(t,"title")+("working".equals(t.get("state"))?" · जारी":""),0,doneNow?green:a.INK,null);
    if(allowed&&party!=null){
     long sum=0;for(DocumentSnapshot r:a.ops.rows)if(d.getId().equals(r.get("bid"))&&v(t,"key").equals(r.get("key"))&&"खर्च".equals(r.get("kind"))&&!Boolean.TRUE.equals(r.get("void")))sum+=a.num(r,"amount");
     if(sum>0)cell(row,a.money(sum),75,green,()->a.ops.book(party,t));
     if(unlocked)cell(row,"＋ ₹",50,a.RED,()->a.ops.entry(party,t,"खर्च")).setContentDescription(v(t,"title")+" खर्च जोड़ें");
     cell(row,"⋮",38,a.INK,()->{
      PopupMenu m=new PopupMenu(a,row);Menu menu=m.getMenu();
      menu.add("खर्च और बिल").setOnMenuItemClickListener(i->{a.ops.book(party,t);return true;});
      if(unlocked&&"pending".equals(t.get("state")))menu.add("काम शुरू करें").setOnMenuItemClickListener(i->{change(d,t,"working");return true;});
      if(a.owner&&unlocked&&!doneNow)menu.add("जिम्मेदारी बदलें").setOnMenuItemClickListener(i->{a.ops.choose(party,t,Collections.emptyList(),"");return true;});
      if(a.owner&&unlocked&&doneNow)menu.add("दोबारा खोलें").setOnMenuItemClickListener(i->{change(d,t,"pending");return true;});
      menu.add("पुरानी बिल फोटो").setOnMenuItemClickListener(i->{a.desk.receipt(d,v(t,"key"));return true;});
      menu.add(v(t,"byName")+" · "+stamp(t)).setEnabled(false);m.show();
     });
    }
    if(!v(t,"note").isEmpty())a.text(body,v(t,"note"),13,a.MUTE,false);
   }
  }
 }
 void home(){
  LinearLayout c=a.card(a.main);
  a.button(c,a.owner?"पार्टी की तैयारी देखें  ›":"मेरे काम  ›",()->open(null),false);
  LinearLayout box=new LinearLayout(a);box.setOrientation(1);c.addView(box);watch(box,null,true);
 }
 void open(DocumentSnapshot b){
  if(!a.owner&&b!=null&&!a.ops.hasMine(b)){a.line("इस पार्टी में आपको कोई काम नहीं सौंपा गया");return;}
  a.page("पार्टी की तैयारी",true);
  if(b==null){if(a.owner)a.button(a.main,"＋ बुकिंग चुनकर काम सौंपें",a::records,true);}
  else{
   a.text(a.main,a.str(b,"venueName")+" · "+a.indian(a.str(b,"date")),17,a.INK,true);
   LinearLayout r=a.band(a.main);
   if(a.owner&&!a.ops.closed.contains(b.getId())){a.quick(r,"＋ काम सौंपें",()->a.ops.choose(b,null,Collections.emptyList(),""));a.quick(r,"पुराने काम",()->a.ops.repeat(b));}
   a.quick(r,a.owner?"हिसाब":"मेरे खर्च",()->a.ops.book(b,null));
   if(!a.owner)a.fold(a.main,"मेन्यू",a.publicMenu(b));
  }
  LinearLayout host=new LinearLayout(a);host.setOrientation(1);a.main.addView(host);watch(host,b,false);
  if(b!=null){
   int token=a.epoch;Query bills=a.ops.col("Ledger").whereEqualTo("bid",b.getId());if(!a.owner)bills=bills.whereEqualTo("who",a.user.getUid());
   a.ops.live=bills.addSnapshotListener((snap,err)->{
    if(token!=a.epoch||snap==null||snap.getMetadata().isFromCache())return;
    a.ops.rows=new ArrayList<>(a.ops.rows);a.ops.rows.removeIf(r->b.getId().equals(r.get("bid")));a.ops.rows.addAll(snap.getDocuments());
    if(current!=null){host.removeAllViews();current.run();}
   });
  }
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
  a.ops.choose(b,null,Collections.emptyList(),"");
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

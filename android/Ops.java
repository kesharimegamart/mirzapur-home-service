package com.mirzapur.catering;
import android.app.*;
import android.widget.*;
import android.view.*;
import android.content.*;
import com.google.firebase.firestore.*;
import java.util.*;

@SuppressWarnings({"unchecked","rawtypes"})
final class Ops {
 final TeamActivity a;
 Ops(TeamActivity x){a=x;}
 String uid(){return a.user.getUid();}
 String s(DocumentSnapshot b,String k){return a.str(b,k);}
 long n(DocumentSnapshot b,String k){return a.num(b,k);}
 String money(long x){return a.money(x);}
 CollectionReference col(String name){return a.db.collection("event"+name);}
 List<DocumentSnapshot> all(Query q)throws Exception{return a.await(q.get(Source.SERVER)).getDocuments();}
 List<DocumentSnapshot> rows=new ArrayList<>(),briefs=new ArrayList<>(),boards=new ArrayList<>();
 Set<String> closed=new HashSet<>(); boolean ready=false,ledgerReady=false;
 Map<String,Object> brief(Map<String,Object> b){
  Map<String,Object> x=new HashMap<>();
  for(String k:new String[]{"date","event","guests","venueName","status","time"})x.put(k,b.containsKey(k)?b.get(k):"");
  String menu=String.valueOf(b.getOrDefault("menu","")).replaceAll("(?im)^.*(pricing:|₹|[0-9]{10}|@|rs[.]|amount:|rate:).*$","").trim();
  x.put("menu",menu.length()>20000?"":menu);return x;
 }
 void syncBrief(String id,Map<String,Object> data)throws Exception{a.await(col("Brief").document(id).set(brief(data)));}
 void refresh()throws Exception{
  ready=false;ledgerReady=false;rows=all(a.owner?col("Ledger"):col("Ledger").whereEqualTo("who",uid()));ledgerReady=true;boards=all(col("Prep"));
  closed=new HashSet<>();for(DocumentSnapshot d:all(col("Closing")))if(Boolean.TRUE.equals(d.getBoolean("closed")))closed.add(d.getId());
  briefs=all(col("Brief"));
  {
   Map<String,Map> seen=new HashMap<>();for(DocumentSnapshot b:briefs)seen.put(b.getId(),b.getData());
   for(DocumentSnapshot b:a.bookings){if(!b.contains("guests")||!b.contains("venueName")||!b.contains("event"))continue;
    Map<String,Object> x=brief(b.getData());if(!x.equals(seen.get(b.getId())))try{a.await(col("Brief").document(b.getId()).set(x));}catch(Exception ex){android.util.Log.w("Ops","Brief sync pending");}
   }
   if(a.owner)briefs=new ArrayList<>(a.bookings);else briefs=all(col("Brief"));
  }
  briefs.sort(Comparator.comparing(b->s(b,"date")));ready=true;
 }
 Map<String,Map> tasks(String id){
  for(DocumentSnapshot b:(a.duty.loaded?a.duty.docs:boards))if(id.equals(b.getId())&&b.get("tasks") instanceof Map)return (Map)b.get("tasks");return Collections.emptyMap();
 }
 boolean hasMine(DocumentSnapshot b){for(Map t:tasks(b.getId()).values())if(uid().equals(t.get("uid")))return true;return false;}
 int mineCount(DocumentSnapshot b,boolean done){int n=0;for(Map t:tasks(b.getId()).values())if(uid().equals(t.get("uid"))&&(done=="done".equals(t.get("state"))))n++;return n;}
 long cost(DocumentSnapshot b){
  long x=n(b,"cost");for(DocumentSnapshot r:rows)if(b.getId().equals(s(r,"bid"))&&!"".equals(s(r,"kind"))&&"खर्च".equals(s(r,"kind"))&&!Boolean.TRUE.equals(r.getBoolean("void")))x+=n(r,"amount");return x;
 }
 String progress(DocumentSnapshot b){
  int done=0,mine=0,total=tasks(b.getId()).size();
  for(Map t:tasks(b.getId()).values())if("done".equals(t.get("state")))done++;else if(uid().equals(t.get("uid")))mine++;
  if(!a.owner){int d=mineCount(b,true),p=mineCount(b,false);return d+" पूरे · "+p+" बाकी";}
  return closed.contains(b.getId())?"हिसाब बंद":total==0?"काम नहीं सौंपे":done*100/total+"% तैयार  ·  "+done+"/"+total+" पूरे"+(mine>0?"  ·  मेरे बाकी "+mine:"");
 }
 void controls(LinearLayout c,DocumentSnapshot b){
  a.text(c,progress(b),13,a.MUTE,true);
  LinearLayout r=a.band(c);a.quick(r,a.owner?"तैयारी व काम":"मेरे काम",()->a.prep.open(b));a.quick(r,a.owner?"हिसाब":"मेरे खर्च",()->book(b,null));
 }
 void byAgent(LinearLayout c,String period){
  Set<String> ids=new HashSet<>();for(DocumentSnapshot b:a.bookings)if(a.desk.active(b)&&s(b,"date").startsWith(period))ids.add(b.getId());
  Map<String,long[]> totals=new LinkedHashMap<>();Map<String,String> names=new HashMap<>();
  for(DocumentSnapshot r:rows)if(ids.contains(s(r,"bid"))&&!Boolean.TRUE.equals(r.getBoolean("void"))){
   String id=s(r,"who");names.put(id,s(r,"name"));long[] values=totals.computeIfAbsent(id,k->new long[2]);values[0]+=balance(r);if("खर्च".equals(s(r,"kind")))values[1]+=n(r,"amount");
  }
  StringBuilder summary=new StringBuilder();
  totals.forEach((id,t)->summary.append(names.get(id)).append(" · काम का खर्च ").append(money(t[1])).append("Owner".equals(names.get(id))?"":" · "+balanceLabel(t[0])).append("\n"));
  if(summary.length()>0)a.fold(c,"नाम के अनुसार",summary.toString());
 }
 boolean extra(DocumentSnapshot d){return s(d,"note").startsWith("[अन्य] ");}
 void wallet(LinearLayout c){
  Map<String,long[]> sums=new LinkedHashMap<>(); Map<String,String> labels=new HashMap<>();
  for(DocumentSnapshot d:rows){
   if(Boolean.TRUE.equals(d.getBoolean("void"))||"Owner".equals(s(d,"name")))continue;
   String id=s(d,"who");labels.put(id,s(d,"name"));long[] x=sums.computeIfAbsent(id,k->new long[4]);
   x[0]+=balance(d);String k=s(d,"kind");if("एडवांस".equals(k))x[1]+=n(d,"amount");if("खर्च".equals(k))x[2]+=n(d,"amount");if("वापसी".equals(k))x[3]+=n(d,"amount");
  }
  if(sums.isEmpty())return;
  long held=0,due=0;for(long[] x:sums.values()){held+=Math.max(0,x[0]);due+=Math.max(0,-x[0]);}
  if(a.owner)a.text(c,"टीम के पास "+money(held)+"  ·  देना है "+money(due),16,a.INK,true);
  sums.forEach((id,x)->a.fold(c,(a.owner?labels.get(id):"मेरा हिसाब")+" · "+balanceLabel(x[0]),"मिले "+money(x[1])+" · खर्च "+money(x[2])+" · वापसी "+money(x[3])));
 }
 void other(DocumentSnapshot b){
  for(Map t:tasks(b.getId()).values())if(uid().equals(t.get("uid"))){entry(b,t,"अन्य खर्च");return;}
  a.line("पहले इस पार्टी में काम लें");
 }
 void home(){
  LinearLayout c=a.card(a.main);
  a.button(c,a.owner?"पार्टी की तैयारी  ›":"मेरे काम  ›",()->parties(false),true);if(a.owner)a.button(c,"महीने और साल का हिसाब",a.desk::reports,false);
  wallet(c);
  long bal=0;int pending=0;Set<String> shown=new HashSet<>();
  for(DocumentSnapshot b:briefs)if(!"cancelled".equals(s(b,"status"))&&!closed.contains(b.getId())){
   for(Map t:tasks(b.getId()).values())if((a.owner||uid().equals(t.get("uid")))&&!"done".equals(t.get("state"))){
    pending++;if(shown.add(b.getId())&&shown.size()<=4){a.text(c,s(b,"venueName")+" · "+a.indian(s(b,"date"))+" · "+n(b,"guests")+" मेहमान",14,a.INK,true);controls(c,b);}
   }
  }
  if(!a.owner){for(DocumentSnapshot d:rows)if(!Boolean.TRUE.equals(d.getBoolean("void")))bal+=balance(d);
   a.text(c,"मेरे बाकी काम "+pending+"    ·    "+balanceLabel(bal),14,a.RED,true);}
 }
 void parties(){parties(false);}
 void parties(boolean readOnly){
  a.page(readOnly?"सभी पार्टियाँ":a.owner?"पार्टी की तैयारी":"मेरे काम",true);a.run("बुकिंग देख रहे हैं…",()->{a.fetch();return true;},ok->{
   a.status.setVisibility(8);if(a.owner&&!readOnly)a.button(a.main,"＋ पार्टी चुनें",a::records,false);EditText find=a.input(a.main,"जगह या तारीख खोजें","",1);LinearLayout list=stack();a.main.addView(list);
   Runnable render=()->{list.removeAllViews();for(int phase=0;phase<2;phase++)for(DocumentSnapshot b:briefs){
    if("cancelled".equals(s(b,"status"))||(!readOnly&&(a.owner?tasks(b.getId()).isEmpty():!hasMine(b)))||((s(b,"date").compareTo(a.today())<0||(!a.owner&&!readOnly&&mineCount(b,false)==0))?1:0)!=phase||!(s(b,"venueName")+" "+s(b,"date")+" "+s(b,"event")).toLowerCase().contains(a.value(find).toLowerCase()))continue;
    LinearLayout c=a.card(list);a.text(c,s(b,"venueName")+" · "+a.indian(s(b,"date")),17,a.INK,true);
    a.text(c,s(b,"event")+" · "+n(b,"guests")+" मेहमान · "+s(b,"time"),14,a.MUTE,false);
    a.fold(c,"मेन्यू",a.publicMenu(b));if(!readOnly||a.owner||hasMine(b))controls(c,b);
   }if(list.getChildCount()==0)a.text(list,readOnly?"कोई पार्टी नहीं मिली":"अभी कोई काम नहीं सौंपा गया",14,a.MUTE,false);};a.changes(find,render);render.run();
  });
 }
 LinearLayout stack(){LinearLayout l=new LinearLayout(a);l.setOrientation(1);return l;}
 Spinner spinner(LinearLayout l,List<String> data){Spinner p=new Spinner(a);p.setAdapter(new ArrayAdapter<String>(a,android.R.layout.simple_spinner_dropdown_item,data));l.addView(p,-1,a.dp(50));return p;}
 ScrollView scroll(LinearLayout l){ScrollView sv=new ScrollView(a);sv.addView(l);return sv;}
 List<DocumentSnapshot> team()throws Exception{return all(col("Team").whereEqualTo("active",true));}
 String norm(String t){return java.text.Normalizer.normalize(t,java.text.Normalizer.Form.NFC).replaceAll("\\s+","").toLowerCase(Locale.ROOT);}
 void choose(DocumentSnapshot b,Map swap,List<String> copy,String note){
  a.run("टीम और काम…",()->{refresh();return Arrays.asList(team(),all(col("Catalog")));},lists->{
   a.status.setVisibility(8);LinearLayout l=stack();l.setPadding(32,10,32,16);
   List<String> ids=new ArrayList<>(),names=new ArrayList<>();ids.add(uid());names.add("Owner");
   for(DocumentSnapshot m:lists.get(0)){ids.add(m.getId());names.add(s(m,"name"));}
   Spinner who=spinner(l,names);List<CheckBox> checks=new ArrayList<>();
   if(swap==null){
    Set<String> titles=new LinkedHashSet<>(copy);
    Map<String,DocumentSnapshot> custom=new HashMap<>();
    for(DocumentSnapshot d:lists.get(1)){titles.add(s(d,"title"));custom.put(s(d,"title"),d);}
    titles.addAll(Arrays.asList("किराना","सब्जी","पनीर","दूध और दही","मिठाई","आइसक्रीम","हलवाई","वेटर","लेडीज वेटर","सफाई","DJ","स्टेज","फूल","बैलून","टेंट","लाइट","जनरेटर","डीजल","गैस","तंदूर","बर्तन","कॉफी मशीन","कुर्सी","टेबल","सोफा","पानी","डिस्पोजल","गाड़ी","सामान वापसी"));
    TextView assigned=a.text(l,"",14,0xff17664a,true);
    Set<String> used=new HashSet<>();for(Map t:tasks(b.getId()).values())used.add(norm(t.get("title").toString()));
    who.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){
     public void onNothingSelected(AdapterView<?> w){}
     public void onItemSelected(AdapterView<?> w,View view,int i,long id){
      List<String> old=new ArrayList<>();for(Map t:tasks(b.getId()).values())if(ids.get(i).equals(t.get("uid")))old.add(t.get("title").toString());
      assigned.setText(old.isEmpty()?"अभी कोई काम नहीं":"पहले से सौंपे ("+old.size()+") · "+android.text.TextUtils.join(" • ",old));
     }
    });
    a.text(l,"नए काम चुनें",14,a.RED,true);
    for(String title:titles){
     if(!used.add(norm(title)))continue;
     CheckBox cb=new CheckBox(a);cb.setText(title);cb.setChecked(copy.contains(title));cb.setTextColor(a.INK);checks.add(cb);l.addView(cb);
     if(custom.containsKey(title))cb.setOnLongClickListener(v->{editTitle(custom.get(title));return true;});
    }
   }
   if(swap!=null){int old=ids.indexOf(swap.get("uid"));if(old>=0){ids.remove(old);names.remove(old);((ArrayAdapter)who.getAdapter()).notifyDataSetChanged();}if(ids.isEmpty()){a.line("दूसरा एजेंट उपलब्ध नहीं");return;}}
   EditText extra=a.prep.input("अन्य काम • Catalogue में सहेजें",80);if(swap==null)l.addView(extra);
   AlertDialog box=new AlertDialog.Builder(a).setTitle(swap==null?"काम सौंपें":String.valueOf(swap.get("title"))).setView(scroll(l)).setPositiveButton("सौंपें",null).setNegativeButton("वापस",null).show();
   box.getButton(-1).setOnClickListener(v->{
    int i=who.getSelectedItemPosition();Set<String> picked=new LinkedHashSet<>();for(CheckBox cb:checks)if(cb.isChecked())picked.add(cb.getText().toString());
    String more=a.value(extra);if(!more.isEmpty()){
     for(Map t:tasks(b.getId()).values())if(norm(more).equals(norm(t.get("title").toString()))){extra.setError("पहले से सौंपा गया");return;}
     picked.add(more);
    }
    if(swap==null&&picked.isEmpty()){extra.setError("काम चुनें");return;}
    box.dismiss();String me=uid(),person=ids.get(i),name=names.get(i);
    a.run("काम सौंप रहे हैं…",()->{
     a.requireSession();DocumentReference ref=col("Prep").document(b.getId());
     if(!more.isEmpty())a.await(col("Catalog").document(UUID.nameUUIDFromBytes(more.getBytes("UTF-8")).toString()).set(a.map("title",more)));
     if(swap!=null)picked.add(swap.get("title").toString());
     boolean skipped=false;for(String title:picked){
      String key=swap==null?"t"+UUID.randomUUID().toString().replace("-",""):swap.get("key").toString();
      boolean added=a.await(a.db.runTransaction(tx->{
       DocumentSnapshot board=tx.get(ref),fresh=tx.get(col("Bookings").document(b.getId())),lock=tx.get(col("Closing").document(b.getId()));
       if(Boolean.TRUE.equals(lock.getBoolean("closed")))throw new IllegalStateException();
       Map<String,Map> ts=board.exists()?new HashMap<>((Map)board.get("tasks")):new HashMap<>();
       if(swap==null){for(Map t:ts.values())if(norm(title).equals(norm(t.get("title").toString())))return false;}
       else if(!swap.equals(ts.get(key)))throw new IllegalStateException();
       Map t=swap==null?a.map("key",key,"title",title,"state","pending","note",note):new HashMap(swap);
       t.remove("acceptedAt");t.put("assignedAt",FieldValue.serverTimestamp());t.put("state","pending");t.putAll(a.map("uid",person,"name",name,"by",me,"byName","Owner","rev",swap==null?1L:((Number)swap.get("rev")).longValue()+1,"at",FieldValue.serverTimestamp()));ts.put(key,t);
       Set<String> members=new LinkedHashSet<>();for(Map q:ts.values())members.add(q.get("uid").toString());
       if(swap!=null)tx.update(ref,"tasks."+key,t,"members",new ArrayList<>(members),"last",key);
       else tx.set(ref,a.map("tasks",ts,"last",key,"members",new ArrayList<>(members),"place",s(fresh,"venueName"),"kind",s(fresh,"event"),"date",s(fresh,"date")));
       return true;
      }));if(!added)skipped=true;
     }refresh();return skipped;
    },skipped->{a.prep.open(b);if(skipped)Toast.makeText(a,"पहले से सौंपे काम दोबारा नहीं जुड़े",1).show();});
   });
  });
 }
 void editTitle(DocumentSnapshot d){
  EditText e=a.prep.input("काम",80);e.setText(s(d,"title"));
  new AlertDialog.Builder(a).setTitle("अपने Catalogue में बदलें").setView(e).setPositiveButton("सेव",(x,i)->{if(!a.value(e).isEmpty())d.getReference().update("title",a.value(e));}).setNegativeButton("हटाएँ",(x,i)->d.getReference().delete()).show();
 }
 void repeat(DocumentSnapshot b){
  List<String> names=new ArrayList<>();List<DocumentSnapshot> opts=new ArrayList<>();
  for(DocumentSnapshot p:boards)if(!p.getId().equals(b.getId())){names.add(s(p,"place")+" · "+a.indian(s(p,"date")));opts.add(p);}
  if(opts.isEmpty()){a.line("दूसरी पार्टी की तैयारी अभी नहीं मिली");return;}
  new AlertDialog.Builder(a).setTitle("पुराने काम चुनें").setItems(names.toArray(new String[0]),(x,i)->{
   List<String> titles=new ArrayList<>();for(Map t:tasks(opts.get(i).getId()).values())titles.add(t.get("title").toString());choose(b,null,titles,"");
  }).show();
 }
 long balance(DocumentSnapshot r){
  long x=n(r,"amount");String k=s(r,"kind"),m=s(r,"mode");
  if("एडवांस".equals(k))return x;
  if("बजट".equals(k)||"उधार".equals(m)||"Owner".equals(m)||"Owner".equals(s(r,"name")))return 0;
  return -x;
 }
 String balanceLabel(long v){return v<0?"देना है "+money(-v):"पास बाकी "+money(v);}
 ListenerRegistration live;
 void stop(){if(live!=null)live.remove();live=null;}
 void book(DocumentSnapshot b,Map task){
  a.page(task==null?"पार्टी का हिसाब":task.get("title").toString(),true);
  a.run("हिसाब ला रहे हैं…",()->{a.requireSession();refresh();return a.owner?a.await(col("Bookings").document(b.getId()).get(Source.SERVER)):b;},fresh->{
   int token=a.epoch;Query q=col("Ledger").whereEqualTo("bid",b.getId());if(!a.owner)q=q.whereEqualTo("who",uid());
   live=q.addSnapshotListener(MetadataChanges.INCLUDE,(snap,err)->{
    if(token!=a.epoch)return;
    if(err!=null||snap==null){a.line("हिसाब उपलब्ध नहीं है");return;}
    if(snap.getMetadata().isFromCache()||snap.getMetadata().hasPendingWrites())return;
    rows=new ArrayList<>(rows);rows.removeIf(d->b.getId().equals(s(d,"bid")));rows.addAll(snap.getDocuments());
    a.status.setVisibility(8);a.main.removeAllViews();a.main.addView(a.status);render(fresh,task,new ArrayList<>(snap.getDocuments()));
   });
  });
 }
 void render(DocumentSnapshot b,Map task,List<DocumentSnapshot> list){
  String id=b.getId();boolean lock=closed.contains(id);long spent=0,debt=0,budget=0;Map<String,Long> balances=new LinkedHashMap<>(),groups=new LinkedHashMap<>();Map<String,String> labels=new HashMap<>();
  list.sort((x,y)->y.getTimestamp("at").compareTo(x.getTimestamp("at")));
  for(DocumentSnapshot d:list){
   if(Boolean.TRUE.equals(d.getBoolean("void")))continue;
   String who=s(d,"who"),title=extra(d)?s(d,"note").substring(7):s(d,"title"),k=s(d,"kind");long amount=n(d,"amount");
   labels.put(who,s(d,"name"));if(!"Owner".equals(s(d,"name")))balances.put(who,balances.getOrDefault(who,0L)+balance(d));
   if(task!=null&&(extra(d)||!s(d,"key").equals(task.get("key"))))continue;
   if(k.equals("खर्च")){spent+=amount;groups.put(title,groups.getOrDefault(title,0L)+amount);if(s(d,"mode").equals("उधार"))debt+=amount;}
   if(k.equals("उधार चुकाया"))debt-=amount;
   if(k.equals("बजट")&&budget==0)budget=amount;
  }
  LinearLayout c=a.card(a.main);a.text(c,s(b,"venueName")+"  ·  "+a.indian(s(b,"date")),17,a.INK,true);
  if(a.owner&&task==null){
   long sales=n(b,"amount")+n(b,"extras"),cost=cost(b),profit=sales-cost;
   a.text(c,"बिल "+money(sales)+"  ·  बाकी "+money(sales-n(b,"advance")),14,a.MUTE,false);
   a.text(c,"खर्च "+money(cost)+"  ·  जमा "+money(n(b,"advance")),15,a.INK,true);
   a.text(c,(lock?"अंतिम":"अनुमानित")+" मुनाफा "+money(profit)+(sales>0?"  ·  "+String.format(Locale.US,"%.1f%%",100.0*profit/sales):""),19,profit<0?a.RED:0xff17664a,true);
   if(sales>0&&profit*100<40*sales)a.text(c,"मार्जिन 40% से कम",14,a.RED,true);
   if(!lock&&n(b,"cost")>0)a.button(c,"पुराने खर्च शामिल हैं · "+money(n(b,"cost")),()->a.expenses(b),false);
   for(String t:groups.keySet())a.text(c,t+"    "+money(groups.get(t)),14,a.INK,false);
  }else a.text(c,"दर्ज खर्च  "+money(spent),19,a.INK,true);
  if(debt!=0)a.text(c,"उधार शेष  "+money(debt),15,a.RED,true);
  if(task!=null&&budget>0)a.text(c,"बजट "+money(budget)+(spent>budget?" · ज्यादा "+money(spent-budget):""),14,spent>budget?a.RED:a.MUTE,true);
  if(task==null)for(String person:balances.keySet())a.text(c,labels.get(person)+"  ·  "+balanceLabel(balances.get(person)),15,a.INK,true);
  if(!lock){
   if(!a.owner&&task==null)a.button(c,"＋ अन्य खर्च",()->other(b),false);a.button(c,"＋ खर्च जोड़ें",()->{if(task==null&&!a.owner)selectTask(b);else entry(b,task,"खर्च");},true);
   if(a.owner){
    String[] opts=task==null?new String[]{"एडवांस","वापसी","उधार चुकाया"}:new String[]{"बजट","उधार चुकाया"};
    a.button(c,task==null?"एडवांस / वापसी / उधार":"बजट / उधार",()->new AlertDialog.Builder(a).setItems(opts,(x,i)->entry(b,task,opts[i])).show(),false);
   }
  }
  a.button(c,"तैयारी व काम",()->a.prep.open(b),false);
  if(a.owner&&task==null)a.button(c,lock?"हिसाब फिर खोलें":"पार्टी बंद करें",()->close(b,lock),false);
  for(DocumentSnapshot d:list){
   if(task!=null&&(extra(d)||!s(d,"key").equals(task.get("key"))))continue;
   boolean voided=Boolean.TRUE.equals(d.getBoolean("void"));LinearLayout r=a.card(a.main);
   a.text(r,(voided?"रद्द · ":"")+(extra(d)? "अन्य खर्च":s(d,"title"))+" · "+s(d,"kind")+"  "+money(n(d,"amount")),16,voided?a.MUTE:a.INK,true);
   a.text(r,"जिम्मेदारी "+s(d,"name")+" · "+("Owner".equals(s(d,"mode"))?"भुगतान Owner":s(d,"mode"))+" · दर्ज "+s(d,"author"),13,a.MUTE,false);
   a.text(r,a.prep.stamp(d.getData())+"  "+s(d,"note"),13,a.MUTE,false);
   if(Boolean.TRUE.equals(d.getBoolean("photo"))&&(a.owner||uid().equals(s(d,"actor"))))a.button(r,"बिल फोटो",()->a.desk.receipt(d,"bill"),false);
   if(!voided&&a.owner&&!lock&&"खर्च".equals(s(d,"kind")))a.button(r,"खर्च सुधारें",()->correct(d),false);
   if(!voided&&a.owner&&!lock)a.text(r,"गलत एंट्री रद्द करें",14,a.RED,true).setOnClickListener(v->new AlertDialog.Builder(a).setMessage("यह एंट्री हिसाब से हटेगी। रिकॉर्ड रहेगा।").setNegativeButton("वापस",null).setPositiveButton("रद्द करें",(x,i)->a.run("सेव…",()->a.await(d.getReference().update("void",true,"voidBy",uid(),"voidAt",FieldValue.serverTimestamp())),ok->a.status.setVisibility(8))).show());
  }
 }
 void correct(DocumentSnapshot old){
  LinearLayout pane=stack();
  a.text(pane,s(old,"title")+" · "+money(n(old,"amount"))+" · "+s(old,"name"),16,a.INK,true);
  EditText amt=a.input(pane,"सही रकम ₹",String.valueOf(n(old,"amount")),2);
  List<String> modes=Arrays.asList("Owner","कैश","ऑनलाइन","उधार");
  Spinner method=spinner(pane,modes);method.setSelection(Math.max(0,modes.indexOf(s(old,"mode"))));
  EditText note=a.input(pane,"विवरण",s(old,"note"),1);
  a.text(pane,"पुरानी एंट्री और उसका बिल हिस्ट्री में रहेंगे।",13,a.MUTE,false);
  AlertDialog dlg=new AlertDialog.Builder(a).setTitle("खर्च सुधारें").setView(scroll(pane)).setNegativeButton("वापस",null).setPositiveButton("सुधार सेव करें",null).show();
  dlg.getButton(-1).setOnClickListener(v->{
   long amount=a.parse(amt);String memo=a.value(note),mode=method.getSelectedItem().toString();
   if(amount<1||amount>100000000){amt.setError("रकम जाँचें");return;}
   if(memo.length()>200||memo.startsWith("[अन्य] ")!=extra(old)){note.setError("विवरण जाँचें");return;}
   if(amount==n(old,"amount")&&memo.equals(s(old,"note"))&&mode.equals(s(old,"mode"))){dlg.dismiss();return;}
   String actor=uid();DocumentReference next=col("Ledger").document();
   Map<String,Object> data=new HashMap<>(old.getData());data.putAll(a.map("amount",amount,"mode",mode,"note",memo,"actor",actor,"author","Owner","at",FieldValue.serverTimestamp(),"photo",false));
   dlg.dismiss();a.run("सुधार सेव हो रहा है…",()->{a.requireSession();return a.await(a.db.runTransaction(tx->{
    DocumentSnapshot current=tx.get(old.getReference());
    if(!old.getData().equals(current.getData()))throw new IllegalStateException("Changed");
    tx.update(old.getReference(),"void",true,"voidBy",actor,"voidAt",FieldValue.serverTimestamp());tx.set(next,data);return true;
   }));},ok->a.status.setVisibility(8));
  });
 }
 void close(DocumentSnapshot b,boolean lock){
  new AlertDialog.Builder(a).setTitle(lock?"हिसाब फिर खोलें?":"पार्टी बंद करें?").setMessage(progress(b)+(lock?"":"\nबिल, बकाया और एडवांस जाँच लें। नया खर्च जोड़ने के लिए फिर खोलना होगा।")).setNegativeButton("वापस",null).setPositiveButton("जारी रखें",(x,i)->a.run("सेव…",()->a.await(col("Closing").document(b.getId()).set(a.map("closed",!lock,"at",FieldValue.serverTimestamp(),"by",uid()))),ok->book(b,null))).show();
 }
 void selectTask(DocumentSnapshot b){
  List<Map> opts=new ArrayList<>();List<String> names=new ArrayList<>();
  for(Map t:tasks(b.getId()).values())if(uid().equals(t.get("uid"))){opts.add(t);names.add(t.get("title").toString());}
  if(opts.isEmpty()){a.line("इस पार्टी में आपको कोई काम नहीं मिला");return;}
  new AlertDialog.Builder(a).setTitle("काम चुनें").setItems(names.toArray(new String[0]),(x,i)->entry(b,opts.get(i),"खर्च")).show();
 }
 void entry(DocumentSnapshot b,Map task,String kind){
  a.run("नई एंट्री…",()->a.owner&&task==null?team():Collections.<DocumentSnapshot>emptyList(),members->{
   a.status.setVisibility(8);LinearLayout l=stack();l.setPadding(32,6,32,12);
   EditText amt=a.input(l,"रकम ₹","",2);
   boolean other=kind.equals("अन्य खर्च"),expense=other||kind.equals("खर्च"),transfer=kind.equals("एडवांस")||kind.equals("वापसी");
   List<String> names=new ArrayList<>(),ids=new ArrayList<>();
   if(task!=null){names.add(task.get("name").toString());ids.add(task.get("uid").toString());}
   else {if(!transfer){names.add("Owner");ids.add(uid());}for(DocumentSnapshot d:members){ids.add(d.getId());names.add(s(d,"name"));}}
   if(names.isEmpty()){a.line("पहले एजेंट जोड़ें");return;}
   Spinner person=spinner(l,names);person.setVisibility(task==null?0:8);
   EditText title=a.input(l,"काम",task==null?(transfer?kind:""):task.get("title").toString(),1);if(other)title.setVisibility(8);title.setEnabled(task==null&&!transfer);
   List<String> modes=new ArrayList<>(Arrays.asList("कैश","ऑनलाइन"));if(expense)modes.add("उधार");if(a.owner&&!transfer)modes.add(0,"Owner");
   if(!kind.equals("बजट"))a.text(l,transfer?"लेनदेन":a.owner?"Owner = मैंने दिया · कैश/ऑनलाइन = जिम्मेदार व्यक्ति ने दिया":"भुगतान",13,a.MUTE,false);
   Spinner mode=spinner(l,modes);if(kind.equals("बजट"))mode.setVisibility(8);
   EditText note=a.input(l,other?"खर्च का नाम":"विवरण (वैकल्पिक)","",1);
   CheckBox finish=new CheckBox(a);finish.setText("काम भी पूरा हुआ");if(!other&&expense&&task!=null&&(a.owner||"working".equals(task.get("state")))&&!"done".equals(task.get("state")))l.addView(finish);
   CheckBox photo=new CheckBox(a);photo.setText("सेव करके बिल फोटो चुनें");if(expense)l.addView(photo);
   AlertDialog box=new AlertDialog.Builder(a).setTitle(kind).setView(scroll(l)).setPositiveButton("सेव करें",null).setNegativeButton("वापस",null).show();
   DocumentReference ref=col("Ledger").document();int page=a.epoch;
   box.getButton(-1).setOnClickListener(v->{
    if(page!=a.epoch||a.busy)return;
    long amount=a.parse(amt);if(amount<=0||amount>100000000){amt.setError("रकम जाँचें");return;}
    if(a.value(title).isEmpty()||title.length()>80){title.setError("काम लिखें (80 अक्षर तक)");return;}
    if(other&&(a.value(note).isEmpty()||note.length()>120)){note.setError("खर्च का नाम लिखें (120 अक्षर तक)");return;}if(note.length()>200){note.setError("200 अक्षर तक");return;}
    int i=person.getSelectedItemPosition();boolean attach=photo.isChecked();
    Map<String,Object> data=a.map("bid",b.getId(),"key",task==null?"":task.get("key"),"title",a.value(title),"who",ids.get(i),"name",names.get(i),"actor",uid(),"author",a.owner?"Owner":a.memberName,"mode",mode.getSelectedItem().toString(),"amount",amount,"kind",other?"खर्च":kind,"at",FieldValue.serverTimestamp(),"void",false,"note",(other?"[अन्य] ":"")+a.value(note),"photo",attach);
    boolean mark=finish.isChecked();
    box.dismiss();a.run("सेव हो रहा है…",()->{a.requireSession();
     if(task==null)a.await(ref.set(data));else a.await(a.db.runTransaction(tx->{
      DocumentReference board=col("Prep").document(b.getId());String key=task.get("key").toString();
      Map old=(Map)tx.get(board).get("tasks."+key);
      if(old==null||!old.get("uid").equals(task.get("uid"))||!Objects.equals(old.get("rev"),task.get("rev")))throw new IllegalStateException("Changed");
      if(mark&&!"done".equals(old.get("state"))){
       Map updated=new HashMap(old);updated.putAll(a.map("state","done","by",data.get("actor"),"byName",data.get("author"),"at",FieldValue.serverTimestamp(),"rev",((Number)old.get("rev")).longValue()+1));
       tx.update(board,"tasks."+key,updated,"last",key);
      }
      tx.set(ref,data);return true;
     }));return true;},ok->{
     a.status.setVisibility(8);Toast.makeText(a,"एंट्री सेव हुई",0).show();
     if(attach){a.desk.pending=ref.collection("receipts").document("bill");a.desk.token=a.epoch;try{a.startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE),823);}catch(Exception e){a.line("बिल फोटो से दोबारा चुनें");}}
    });
   });
  });
 }
}


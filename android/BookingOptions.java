package com.mirzapur.catering;

import android.app.*;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.text.*;
import android.view.*;
import android.widget.*;
import com.google.firebase.firestore.DocumentSnapshot;
import org.json.*;
import java.util.*;
import java.text.Normalizer;

/** Native booking controls backed by the public catalogue and the existing booking snapshot format. */
final class BookingOptions {
 static final String UT="Kitchen Utensil: ";
 static final String[] UTENSILS={"भगोना","कड़ाही","परात","पतीला","ढक्कन","कलछुल","झारा","बाल्टी","टब","गैस भट्ठी","गैस सिलेंडर","चकला-बेलन","सर्विंग डोंगा","ट्रे","छलनी","चाकू","चॉपिंग बोर्ड","चिमटा","चम्मच","पानी का ड्रम","मसाला डिब्बा","जग"};
 static final String[] PRESETS={"AC Guest Rooms","AC Hall","Chairs","Tables","VIP Chairs","Helpers","Waiters","Lady Waiters","Halwai","Dinner Plates","Quarter Plates","Bowls","Water Glasses","Spoons","Serving Bowls","Buffet Counters","Stage","Lighting","Crockery"};
 static final String[] EVENTS={"Birthday","Wedding","Tilak","Engagement","Anniversary","God Bharai","Meeting","Other","Bhandara"};
 final TeamActivity a; final OwnerTools o; final JSONObject catalogue; final EditText facilities,menu,terms,notes;
 final ArrayList<Map<String,Object>> selected;
 final TextView facilitiesCount,utensilsCount,extraCount,menuCount,generatorCount,termsCount;
 DocumentSnapshot venue; String event=""; List<String> defaults=new ArrayList<>();
 Runnable onChange=()->{}; Runnable menuChanged=()->{};
 BookingOptions(TeamActivity a,LinearLayout card,JSONObject cat,EditText facilities,EditText menu,EditText terms,EditText notes,ArrayList<Map<String,Object>> selected){
  this.a=a;this.o=a.tools;catalogue=cat;this.facilities=facilities;this.menu=menu;this.terms=terms;this.notes=notes;this.selected=selected;
  facilitiesCount=section(card,"शामिल सुविधाएँ","वेन्यू के पैकेज से",()->editFacilities(false));
  utensilsCount=section(card,"किचन के बर्तन","लिस्ट से चुनें और मात्रा भरें",()->editFacilities(true));
  extraCount=section(card,"अतिरिक्त सेवाएँ","सेट किए गए रेट और मात्रा",this::editExtras);
  generatorCount=section(card,"जनरेटर","शामिल / अतिरिक्त शुल्क",this::generator);
  menuCount=section(card,"मेन्यू चुनें","लाइव मेन्यू की श्रेणियाँ",this::editMenu);
  termsCount=section(card,"बुकिंग नियम","वेन्यू के सुरक्षित नियम",()->editText("बुकिंग नियम",terms));
  section(card,"विशेष निर्देश","वैकल्पिक",()->editText("विशेष निर्देश",notes));
  refresh();
 }
 TextView section(LinearLayout p,String title,String desc,Runnable action){
  LinearLayout r=a.card(p);r.setOrientation(0);r.setGravity(Gravity.CENTER_VERTICAL);r.setPadding(a.dp(7),a.dp(5),a.dp(7),a.dp(5));LinearLayout left=new LinearLayout(a);left.setOrientation(1);r.addView(left,new LinearLayout.LayoutParams(0,-2,1));a.text(left,title,15,a.INK,true);a.text(left,desc,11,a.MUTE,false);
  TextView count=a.text(r,"",12,a.RED,true);count.setPadding(a.dp(4),0,a.dp(6),0);a.text(r,"›",21,a.RED,true);r.setContentDescription(title);r.setOnClickListener(v->{if(!a.busy)action.run();});return count;
 }
 static String nameOf(String x){return x.replaceFirst("^(.+?) — [0-9]+$","$1").replaceFirst("^[0-9]+ (.+)$","$1");}
 static String quantityOf(String x){if(x.matches("^.+? — [0-9]+$"))return x.substring(x.lastIndexOf(" — ")+3);if(x.matches("^[0-9]+ .+"))return x.substring(0,x.indexOf(' '));return "";}
 static boolean generatorName(String x){return x.toLowerCase(Locale.ROOT).contains("generator")||x.contains("जनरेटर")||x.contains("जेनरेटर");}
 static String key(String name){
  String k=Normalizer.normalize(name,Normalizer.Form.NFKC).toLowerCase(Locale.ROOT).replaceFirst("^\\d+\\s+","").replaceFirst("^extra\\s+","").replaceAll("[^a-z0-9\\u0900-\\u097f]+"," ").trim();
  String[][] aliases={{"dj","dj sound system"},{"d j","dj sound system"},{"dj sound","dj sound system"},{"chair","chairs"},{"normal chair","chairs"},{"normal chairs","chairs"},{"vip chair","vip chairs"},{"table","tables"},{"waiter","waiters"},{"lady waiter","lady waiters"},{"helper","helpers"},{"balloon stage","balloon decoration"},{"balloon stage decoration","balloon decoration"},{"baloon decoration","balloon decoration"},{"stage","stage decoration"},{"engagement stage","engagement stage decoration"},{"generator set","generator"},{"coffee counter","coffee machine"},{"dosa counter","dosa tawa"},{"dosha tawa","dosa tawa"},{"ac guest rooms","ac guest room"},{"ac rooms","ac guest room"},{"ac room","ac guest room"}};
  for(String[] x:aliases)if(x[0].equals(k))return x[1];return k;
 }
 boolean applies(Map<String,Object> row,String event){Object es=row.get("events");if(es instanceof List){List<?> list=(List<?>)es;return list.isEmpty()||list.contains(event);}String e=o.val(row,"event");return e.isEmpty()||e.equals(event);}
 String[] events(DocumentSnapshot v,String historic){LinkedHashSet<String> choices=new LinkedHashSet<>();if(v!=null)choices.addAll(o.lines(o.join(v.get("events"))));if(choices.isEmpty())choices.addAll(Arrays.asList(EVENTS));if(historic!=null&&!historic.isEmpty())choices.add(historic);return choices.toArray(new String[0]);}
 List<String> included(DocumentSnapshot v,String e){
  if(v==null)return new ArrayList<>();LinkedHashMap<String,String> base=new LinkedHashMap<>();
  for(String s:o.lines(o.join(v.get("facilities"))))if(!generatorName(s))base.put(nameOf(s).toLowerCase(Locale.ROOT).trim(),s);
  for(Map<String,Object> row:o.objects(v.get("services")))if(o.bool(row,"included",false)&&applies(row,e)&&!generatorName(o.val(row,"name"))){
   String n=o.val(row,"name")+("hour".equals(o.val(row,"unit"))?" (hours)":"");if(!n.trim().isEmpty())base.put(n.toLowerCase(Locale.ROOT).trim(),n+" — "+Math.max(1,o.n(row,"quantity",1)));
  }return new ArrayList<>(base.values());
 }
 void setContext(DocumentSnapshot next,String e,boolean historic,boolean changeVenue){
  List<String> nextDefaults=included(next,e);
  if(!historic){
   ArrayList<String> rows=new ArrayList<>();
   for(String s:o.lines(facilities))if((s.startsWith(UT)||s.startsWith("Generator: "))||(!defaults.contains(s)&&(!changeVenue||!s.isEmpty())))rows.add(s);
   for(String s:nextDefaults)if(rows.stream().noneMatch(x->!x.startsWith(UT)&&nameOf(x).equalsIgnoreCase(nameOf(s))))rows.add(s);
   if(next!=null&&rows.stream().noneMatch(x->x.startsWith("Generator: ")))rows.add("Generator: Not included; extra ₹1000/hour");
   facilities.setText(TextUtils.join("\n",rows));
   if(!event.equals(e))selected.clear();
   if(changeVenue){terms.setText(TextUtils.join("\n",a.mergeTerms(next==null?Collections.emptyList():o.lines(o.join(next.get("terms"))))));selected.clear();}
  }
  venue=next;event=e;defaults=nextDefaults;refresh();
 }
 void refresh(){
  int n=0,u=0;String g="सेट नहीं";for(String s:o.lines(facilities)){if(s.startsWith(UT))u++;else if(s.startsWith("Generator: "))g=s.contains("Not included")?"अलग शुल्क":"शामिल";else n++;}
  facilitiesCount.setText(n+" चुनी");utensilsCount.setText(u+" चुने");extraCount.setText(selected.size()+" चुनी");menuCount.setText(o.lines(menu).size()+" चुने");generatorCount.setText(g);termsCount.setText(o.lines(terms).size()+" नियम");
 }
 static class Row {String name,qty,original;boolean checked;Row(String name,String qty,String original,boolean checked){this.name=name;this.qty=qty;this.original=original;this.checked=checked;}Row copy(){return new Row(name,qty,original,checked);}}
 LinearLayout dialogBody(){LinearLayout l=new LinearLayout(a);l.setOrientation(1);l.setPadding(a.dp(12),a.dp(6),a.dp(12),a.dp(12));return l;}
 ScrollView scroll(LinearLayout l){ScrollView sv=new ScrollView(a);sv.setFillViewport(false);sv.addView(l);return sv;}
 void fail(String message){Toast.makeText(a,message,Toast.LENGTH_LONG).show();}
 void editFacilities(boolean utensils){
  LinkedHashMap<String,Row> choices=new LinkedHashMap<>();List<String> saved=o.lines(facilities);String prefix=utensils?UT:"";
  for(String raw:saved){if(raw.startsWith("Generator: ")||raw.startsWith(UT)!=utensils)continue;String s=utensils?raw.substring(UT.length()):raw;choices.put(nameOf(s).toLowerCase(Locale.ROOT),new Row(nameOf(s),quantityOf(s),s,true));}
  if(utensils)for(String s:UTENSILS)choices.putIfAbsent(s.toLowerCase(Locale.ROOT),new Row(s,"",null,false));
  else{for(String s:defaults)if(!s.startsWith(UT))choices.putIfAbsent(nameOf(s).toLowerCase(Locale.ROOT),new Row(nameOf(s),quantityOf(s),s,false));for(String s:PRESETS)choices.putIfAbsent(s.toLowerCase(Locale.ROOT),new Row(s,"",null,false));}
  LinearLayout content=dialogBody(),list=new LinearLayout(a);list.setOrientation(1);a.text(content,utensils?"बर्तन चुनें · मात्रा अनिवार्य":"सुविधा चुनें · मात्रा वैकल्पिक",12,a.MUTE,false);content.addView(list);
  Runnable render=()->{list.removeAllViews();for(Row row:choices.values()){LinearLayout line=a.band(list);line.setGravity(Gravity.CENTER_VERTICAL);CheckBox cb=new CheckBox(a);cb.setText(row.name);cb.setTextSize(14);cb.setTextColor(a.INK);cb.setButtonTintList(ColorStateList.valueOf(a.RED));cb.setChecked(row.checked);line.addView(cb,new LinearLayout.LayoutParams(0,a.dp(47),1));
   EditText qty=new EditText(a);qty.setTextSize(14);qty.setInputType(2);qty.setSingleLine();qty.setHint("Qty");qty.setText(row.qty);qty.setGravity(Gravity.CENTER);qty.setEnabled(row.checked);qty.setBackground(a.bg(0xfff6ede9,9));line.addView(qty,a.dp(70),a.dp(40));cb.setOnCheckedChangeListener((v,on)->{row.checked=on;qty.setEnabled(on);if(on&&utensils&&row.qty.isEmpty())qty.setText("1");});watch(qty,()->row.qty=a.value(qty));
  }};render.run();
  EditText custom=a.input(content,utensils?"अन्य बर्तन (वैकल्पिक)":"अन्य सुविधा (वैकल्पिक)","",1);a.button(content,"＋ अन्य नाम जोड़ें",()->{String n=a.value(custom);if(n.isEmpty()||n.length()>150||n.contains("\n")){fail("नाम जाँचें");return;}Row r=choices.computeIfAbsent(n.toLowerCase(Locale.ROOT),k->new Row(n,utensils?"1":"",null,true));r.checked=true;custom.setText("");render.run();},false);
  AlertDialog d=new AlertDialog.Builder(a).setTitle(utensils?"किचन के बर्तन":"शामिल सुविधाएँ").setView(scroll(content)).setNegativeButton("वापस",null).setPositiveButton("लागू करें",null).create();d.setOnShowListener(v->{d.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_HIDDEN);d.getButton(-1).setOnClickListener(w->{try{ArrayList<String> out=new ArrayList<>();for(String s:saved)if(s.startsWith("Generator: ")||s.startsWith(UT)!=utensils)out.add(s);for(Row r:choices.values())if(r.checked){String qty=r.qty.trim();if(utensils&&qty.isEmpty()||!qty.isEmpty()&&(!qty.matches("[0-9]+")||Long.parseLong(qty)<1||Long.parseLong(qty)>100000))throw new IllegalArgumentException("हर चुने सामान की सही मात्रा भरें।");String s=r.original!=null&&quantityOf(r.original).equals(qty)?r.original:r.name+(qty.isEmpty()?"":" — "+Long.parseLong(qty));out.add(prefix+s);}if(out.size()>100)throw new IllegalArgumentException("अधिकतम 100 सुविधाएँ रखें।");facilities.setText(TextUtils.join("\n",out));refresh();d.dismiss();}catch(Exception e){fail(e.getMessage());}});});d.show();
 }
 void watch(EditText e,Runnable action){e.addTextChangedListener(new TextWatcher(){public void beforeTextChanged(CharSequence s,int a,int c,int f){}public void onTextChanged(CharSequence s,int a,int b,int c){action.run();}public void afterTextChanged(Editable e){}});}
 static class Extra {Map<String,Object> raw,historic;boolean checked;String qty="1";Extra(Map<String,Object> raw){this.raw=raw;}}
 String unit(Map<String,Object> row){String u=o.val(row,"unit");return Arrays.asList("piece","person","hour","set").contains(u)?u:"fixed";}
 ArrayList<Extra> extras(){
  LinkedHashMap<String,Extra> choices=new LinkedHashMap<>();if(venue!=null)for(Map<String,Object> r:o.objects(venue.get("services")))if(!o.bool(r,"included",false)&&applies(r,event)&&o.n(r,"price",0)>0&&!generatorName(o.val(r,"name")))choices.put(key(o.val(r,"name")),new Extra(r));
  Set<String> included=new HashSet<>();for(String s:defaults)included.add(key(nameOf(s)));
  JSONArray master=catalogue==null?null:catalogue.optJSONArray("masterServices");if(master!=null)for(int i=0;i<master.length();i++){JSONObject j=master.optJSONObject(i);if(j==null||!j.optBoolean("active",true)||j.optLong("price",0)<=0||generatorName(j.optString("name")))continue;String k=key(j.optString("name"));if(choices.containsKey(k)||j.optString("unit").equals("fixed")&&included.contains(k))continue;choices.put(k,new Extra(a.map("name",j.optString("name"),"price",j.optLong("price"),"unit",j.optString("unit"))));}
  for(Map<String,Object> s:selected){String k=key(o.val(s,"serviceName").isEmpty()?o.val(s,"name"):o.val(s,"serviceName"));Extra x=choices.get(k);boolean match=x!=null&&((o.val(s,"serviceName").isEmpty()&&unit(x.raw).equals("fixed")&&o.val(x.raw,"name").equals(o.val(s,"name"))&&o.n(x.raw,"price",0)==o.n(s,"price",-1))||(!o.val(s,"serviceName").isEmpty()&&o.val(x.raw,"name").equals(o.val(s,"serviceName"))&&unit(x.raw).equals(o.val(s,"unit"))&&o.n(x.raw,"price",0)==o.n(s,"unitPrice",-1)));if(!match){x=new Extra(a.map("name",o.val(s,"name"),"price",o.n(s,"price",0),"unit","fixed"));x.historic=s;choices.put(k,x);}x.checked=true;x.qty=""+o.n(s,"quantity",1);}
  return new ArrayList<>(choices.values());
 }
 void editExtras(){
  ArrayList<Extra> rows=extras();LinearLayout l=dialogBody();if(rows.isEmpty())a.text(l,catalogue==null?"लाइव मास्टर रेट नहीं मिले।":"इस कार्यक्रम में कोई रेट वाली अतिरिक्त सेवा सेट नहीं है।",14,a.MUTE,false);
  for(Extra x:rows){LinearLayout r=a.band(l);r.setGravity(Gravity.CENTER_VERTICAL);CheckBox check=new CheckBox(a);String u=unit(x.raw);check.setText(o.val(x.raw,"name")+"\n"+a.money(o.n(x.raw,"price",0))+(u.equals("fixed")?"":" / "+u)+(x.historic!=null?" · पुराना रेट":""));check.setTextSize(13);check.setTextColor(a.INK);check.setButtonTintList(ColorStateList.valueOf(a.RED));check.setChecked(x.checked);r.addView(check,new LinearLayout.LayoutParams(0,-2,1));EditText q=new EditText(a);q.setInputType(2);q.setTextSize(14);q.setText(x.qty);q.setGravity(17);q.setEnabled(x.checked);q.setBackground(a.bg(0xfff6ede9,8));if(!u.equals("fixed"))r.addView(q,a.dp(68),a.dp(42));check.setOnCheckedChangeListener((v,b)->{x.checked=b;q.setEnabled(b);});watch(q,()->x.qty=a.value(q));}
  AlertDialog d=new AlertDialog.Builder(a).setTitle("अतिरिक्त सेवाएँ").setView(scroll(l)).setNegativeButton("वापस",null).setPositiveButton("लागू करें",null).create();d.setOnShowListener(v->{d.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_HIDDEN);d.getButton(-1).setOnClickListener(w->{try{ArrayList<Map<String,Object>> out=new ArrayList<>();for(Extra x:rows)if(x.checked){if(x.historic!=null){out.add(x.historic);continue;}String u=unit(x.raw),n=o.val(x.raw,"name");long rate=o.n(x.raw,"price",0),qty=u.equals("fixed")?1:Long.parseLong(x.qty);if(qty<1||qty>(u.equals("hour")?168:100000))throw new IllegalArgumentException("सेवाओं की मात्रा जाँचें");long price=Math.multiplyExact(rate,qty);out.add(u.equals("fixed")?a.map("name",n,"price",price):a.map("name",n+" × "+qty+(u.equals("person")?" people":u.equals("hour")?" hrs":u.equals("set")?" sets":""),"price",price,"serviceName",n,"quantity",qty,"unit",u,"unitPrice",rate));}if(out.size()>100)throw new IllegalArgumentException("अधिकतम 100 सेवाएँ रखें।");selected.clear();selected.addAll(out);refresh();onChange.run();d.dismiss();}catch(Exception e){fail("मात्रा और रेट जाँचें।");}});});d.show();
 }
 void generator(){
  String old="";for(String s:o.lines(facilities))if(s.startsWith("Generator: "))old=s;LinearLayout l=dialogBody();String mode=old.isEmpty()?"नहीं बताया":old.contains("Not included")?"अलग शुल्क":"पैकेज में शामिल";Spinner m=o.spinner(l,"व्यवस्था",new String[]{"नहीं बताया","पैकेज में शामिल","अलग शुल्क"},mode);
  String h=old.matches("^Generator: [0-9.]+ hours included.*")?old.substring(11,old.indexOf(" hours included")):"";String rate=old.matches(".*extra ₹[0-9]+/hour$")?old.substring(old.indexOf("extra ₹")+7,old.lastIndexOf("/hour")):"1000";EditText hours=a.input(l,"शामिल घंटे",h,8194),extra=a.input(l,"अतिरिक्त ₹ / घंटा",rate,2);new AlertDialog.Builder(a).setTitle("जनरेटर की व्यवस्था").setView(l).setNegativeButton("वापस",null).setPositiveButton("लागू करें",(d,i)->{try{ArrayList<String> out=new ArrayList<>(o.lines(facilities));out.removeIf(x->x.startsWith("Generator: "));if(m.getSelectedItemPosition()!=0){String s="Generator: Not included";if(m.getSelectedItemPosition()==1){double n=o.decimal(hours,.25,168);if(Math.round(n*4)!=n*4)throw new Exception();s="Generator: "+(n==(long)n?String.valueOf((long)n):String.valueOf(n))+" hours included";}String r=a.value(extra);if(!r.isEmpty()){if(!r.matches("[0-9]+")||Long.parseLong(r)>1000000000)throw new Exception();s+="; extra ₹"+Long.parseLong(r)+"/hour";}out.add(s);}facilities.setText(TextUtils.join("\n",out));refresh();}catch(Exception e){fail("जनरेटर के घंटे और रेट जाँचें");}}).show();
 }
 void editText(String title,EditText target){LinearLayout l=dialogBody();EditText area=o.multi(l,title,a.value(target));new AlertDialog.Builder(a).setTitle(title).setView(l).setNegativeButton("वापस",null).setPositiveButton("लागू करें",(d,i)->{target.setText(a.value(area));refresh();}).show();}
 void editMenu(){editDayMenu(menu,()->{refresh();menuChanged.run();});}
 void editDayMenu(EditText target,Runnable applied){
  JSONArray items=catalogue==null?null:catalogue.optJSONArray("items"),groups=catalogue==null?null:catalogue.optJSONArray("groups");if(items==null||groups==null){fail("लाइव मेन्यू नहीं मिला। दोबारा लोड करें।");return;}
  LinkedHashSet<String> picked=new LinkedHashSet<>(o.lines(target));LinearLayout l=dialogBody();EditText search=a.input(l,"व्यंजन खोजें","",1);TextView count=a.text(l,"",13,a.RED,true);LinearLayout list=new LinearLayout(a);list.setOrientation(1);l.addView(list);
  HashSet<Integer> opened=new HashSet<>();Runnable render=()->{list.removeAllViews();String q=a.value(search).toLowerCase(Locale.ROOT);count.setText(picked.size()+" चयन  ·  "+TextUtils.join(" • ",picked));for(int g=0;g<groups.length();g++){final int group=g;ArrayList<String> names=new ArrayList<>();for(int k=0;k<items.length();k++){JSONObject item=items.optJSONObject(k);if(item==null||!item.optBoolean("enabled",true)||item.optInt("group")!=g)continue;String n=item.optString("name");if(!n.isEmpty()&&(n.toLowerCase(Locale.ROOT).contains(q)||groups.optString(g).toLowerCase(Locale.ROOT).contains(q)))names.add(n);}if(names.isEmpty())continue;LinearLayout block=a.card(list);TextView title=a.text(block,groups.optString(g)+"  ·  "+names.size()+"  ›",15,a.RED,true);LinearLayout inner=new LinearLayout(a);inner.setOrientation(1);block.addView(inner);inner.setVisibility(!q.isEmpty()||opened.contains(g)?View.VISIBLE:View.GONE);title.setOnClickListener(v->{boolean on=inner.getVisibility()!=View.VISIBLE;inner.setVisibility(on?View.VISIBLE:View.GONE);if(on)opened.add(group);else opened.remove(group);});for(String n:names){CheckBox b=new CheckBox(a);b.setText(n);b.setTextSize(14);b.setChecked(picked.contains(n));b.setTextColor(a.INK);b.setButtonTintList(ColorStateList.valueOf(a.RED));inner.addView(b,new LinearLayout.LayoutParams(-1,a.dp(42)));b.setOnCheckedChangeListener((v,on)->{if(on)picked.add(n);else picked.remove(n);count.setText(picked.size()+" चयन  ·  "+TextUtils.join(" • ",picked));});}}};render.run();watch(search,render);
  a.button(l,"चुने व्यंजन हटाएँ",()->{picked.clear();render.run();},false);
  AlertDialog d=new AlertDialog.Builder(a).setTitle("मेन्यू चुनें").setView(scroll(l)).setNegativeButton("वापस",null).setPositiveButton("लागू करें",(v,i)->{target.setText(TextUtils.join("\n",picked));applied.run();}).create();d.setOnShowListener(v->d.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_HIDDEN));d.show();
 }
}

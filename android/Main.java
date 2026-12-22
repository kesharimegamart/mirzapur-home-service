package com.mirzapur.catering;
import com.mirzapur.catering.nativeapp.R;
import android.app.*;
import android.content.*;
import android.content.res.ColorStateList;
import android.graphics.*;
import android.graphics.drawable.*;
import android.net.Uri;
import android.os.*;
import android.print.*;
import android.provider.CalendarContract;
import android.text.*;
import android.view.*;
import android.view.inputmethod.InputMethodManager;
import android.webkit.*;
import android.widget.*;
import org.json.*;
import java.io.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;
import java.text.SimpleDateFormat;
import java.text.NumberFormat;

public class Main extends Activity {
 static final String BASE="https://gomirzapurhomeservice.com/", LOCAL=BASE+"__native/";
 static final int RED=0xff9c1731,INK=0xff321822,MUTE=0xff765d5a,CREAM=0xfffff9f2,GOLD=0xfff2cd83,WHITE=-1,GREEN=0xff17664a;
 static final String[] types={"Breakfast","Lunch","Evening Snacks","Dinner","Other"},from={"07:00","12:00","17:00","21:00","16:00"},to={"09:00","15:00","19:00","23:00","17:00"};
 FrameLayout root; LinearLayout shell,body; ScrollView scroll; WebView engine,web;
 JSONObject cat,v,info; int screen,epoch,level,meal; boolean food; String event,day,name="",mobile="",address=""; int guests=100;
 final ExecutorService pool=Executors.newFixedThreadPool(3);
 final ArrayList<Meal> meals=new ArrayList<>();
 final HashMap<String,Integer> extra=new HashMap<>();
 final TimeZone zone=TimeZone.getTimeZone("Asia/Kolkata");
 interface Result {void accept(JSONObject o);}
 static class Meal {int type=3,n=0; String start="21:00",end="23:00"; Set<Integer> ids=new LinkedHashSet<>();}
 int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
 String today(){SimpleDateFormat f=new SimpleDateFormat("yyyy-MM-dd",Locale.US);f.setTimeZone(zone);return f.format(new Date());}
 Calendar date(){Calendar c=Calendar.getInstance(zone);c.set(Integer.parseInt(day.substring(0,4)),Integer.parseInt(day.substring(5,7))-1,Integer.parseInt(day.substring(8)),12,0);return c;}
 String pretty(){SimpleDateFormat f=new SimpleDateFormat("dd MMM yyyy",new Locale("hi","IN"));f.setTimeZone(zone);return f.format(date().getTime());}
 String money(long n){return "₹"+NumberFormat.getIntegerInstance(new Locale("en","IN")).format(n);}
 String id(){return v==null?"":v.optString("id");}
 JSONArray arr(JSONObject o,String k){JSONArray a=o.optJSONArray(k);return a==null?new JSONArray():a;}
 String[] strings(JSONArray a){String[] s=new String[a.length()];for(int i=0;i<s.length;i++)s[i]=a.optString(i);return s;}
 void toast(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
 GradientDrawable fill(int color,int r){GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(dp(r));return d;}
 void put(LinearLayout l,View w,int h,int top){LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,h);p.topMargin=dp(top);l.addView(w,p);}
 LinearLayout box(LinearLayout parent,int color,int pad,int top){
  LinearLayout l=new LinearLayout(this);l.setOrientation(1);l.setBackground(fill(color,19));int p=dp(pad);l.setPadding(p,p,p,p);put(parent,l,-2,top);return l;
 }
 TextView txt(LinearLayout l,String s,int size,int color,int gap){
  TextView t=new TextView(this);t.setText(s);t.setTextColor(color);t.setTextSize(size);t.setLineSpacing(dp(2),1);if(size>=18)t.setTypeface(Typeface.DEFAULT_BOLD);put(l,t,-2,gap);return t;
 }
 TextView action(LinearLayout l,String s,boolean primary,Runnable r){
  TextView t=txt(l,s,16,primary?WHITE:RED,10);t.setGravity(Gravity.CENTER);t.setTypeface(Typeface.DEFAULT_BOLD);
  t.setMinHeight(dp(50));t.setPadding(dp(10),dp(10),dp(10),dp(10));t.setBackground(new RippleDrawable(ColorStateList.valueOf(0x30d19470),fill(primary?RED:0xffffede4,14),null));
  t.setFocusable(true);t.setOnClickListener(w->r.run());return t;
 }
 EditText field(LinearLayout l,String hint,String value,boolean numeric){
  txt(l,hint,14,MUTE,12);EditText t=new EditText(this);t.setSingleLine();t.setTextSize(17);t.setTextColor(INK);t.setInputType(numeric?2:1);t.setText(value);t.setBackgroundTintList(ColorStateList.valueOf(RED));put(l,t,dp(52),0);return t;
 }
 void watch(EditText t,java.util.function.Consumer<String> f){t.addTextChangedListener(new TextWatcher(){public void beforeTextChanged(CharSequence s,int i,int n,int a){} public void onTextChanged(CharSequence s,int i,int b,int c){f.accept(s.toString().trim());}public void afterTextChanged(Editable e){}});}
 int num(String s){try{return Integer.parseInt(s);}catch(Exception e){return 0;}}
 void page(int n,String label){
  epoch++;screen=n;((InputMethodManager)getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(root.getWindowToken(),0);root.removeAllViews();
  shell=new LinearLayout(this);shell.setOrientation(1);root.addView(shell);
  LinearLayout bar=new LinearLayout(this);bar.setGravity(Gravity.CENTER_VERTICAL);bar.setBackgroundColor(CREAM);put(shell,bar,dp(62),0);
  ImageView logo=new ImageView(this);logo.setImageResource(n==0?R.drawable.logo:android.R.drawable.ic_menu_revert);if(n!=0)logo.setColorFilter(RED);logo.setPadding(dp(8),dp(8),dp(8),dp(8));bar.addView(logo,dp(56),dp(56));logo.setContentDescription(n==0?"Mirzapur":"वापस");logo.setOnClickListener(x->onBackPressed());
  TextView title=new TextView(this);title.setText(label);title.setTextColor(INK);title.setTextSize(18);title.setTypeface(Typeface.DEFAULT_BOLD);bar.addView(title,new LinearLayout.LayoutParams(0,-2,1));
  TextView home=new TextView(this);home.setText(n==0?"↻":"होम");home.setTextSize(n==0?27:16);home.setTextColor(RED);home.setGravity(17);bar.addView(home,dp(60),-1);home.setOnClickListener(x->{if(n==0)load();else leave();});
  scroll=new ScrollView(this);shell.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));body=new LinearLayout(this);body.setOrientation(1);body.setPadding(dp(17),dp(3),dp(17),dp(26));scroll.addView(body);body.setFocusableInTouchMode(true);body.requestFocus();scroll.setAlpha(.3f);scroll.animate().alpha(1).setDuration(190);
 }
 void foot(String s,Runnable r){LinearLayout l=box(shell,WHITE,10,0);action(l,s,true,r);}
 @Override public void onCreate(Bundle b){
  super.onCreate(b);Catalogue.init();root=new FrameLayout(this);root.setBackgroundColor(CREAM);
  root.setOnApplyWindowInsetsListener((view,w)->{view.setPadding(w.getSystemWindowInsetLeft(),w.getSystemWindowInsetTop(),w.getSystemWindowInsetRight(),w.getSystemWindowInsetBottom());return w;});
  getWindow().getDecorView().setSystemUiVisibility(8192);getWindow().setStatusBarColor(CREAM);getWindow().setSoftInputMode(16);setContentView(root);
  load();if("team".equals(getIntent().getAction()))staff();
 }
 void query(String code,Result r){
  int token=epoch;engine.evaluateJavascript("(()=>{try{return ("+code+")}catch(e){return {error:String(e)}}})()",s->{
   if(token!=epoch||isDestroyed())return;
   try{r.accept(new JSONObject(s));}catch(Exception ex){toast("जानकारी लोड नहीं हुई। फिर कोशिश करें।");}
  });
 }
 void load(){
  page(0,"Mirzapur Catering");txt(body,"आपके लिए वेन्यू और मेन्यू ला रहे हैं…",17,RED,30);put(body,new ProgressBar(this),dp(48),24);
  if(engine!=null)engine.destroy();engine=new WebView(this);engine.getSettings().setJavaScriptEnabled(true);engine.getSettings().setDomStorageEnabled(true);engine.getSettings().setAllowFileAccess(false);
  engine.setWebViewClient(new WebViewClient(){
   public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest req){
    Uri u=req.getUrl();if(!u.toString().startsWith(LOCAL))return Catalogue.reply("{}");
    if(u.toString().startsWith(LOCAL+"data/"))return Catalogue.read(u.getLastPathSegment());
    String file=u.getLastPathSegment();if(file==null||!file.matches("[a-z-]+\\.mjs|start.html"))return Catalogue.reply("{}");
    try{return new WebResourceResponse(file.endsWith("html")?"text/html":"text/javascript","UTF-8",getAssets().open(file));}catch(Exception e){return Catalogue.reply("{}");}
   }
  });
  engine.loadUrl(LOCAL+"start.html");poll(0);
 }
 void poll(int i){
  int token=epoch;root.postDelayed(()->{if(epoch!=token)return;
   query("({ok:!!window.loaded,has:!!window.catalog})",o->{
    if(o.optBoolean("ok")||i>=118&&o.optBoolean("has")){query("catalog()",a->{cat=a;home();});}
    else if(i>=123){page(0,"Mirzapur Catering");action(body,"दोबारा लोड करें",true,this::load);}
    else poll(i+1);
   });},250);
 }
 void hero(String file,String title,String sub){
  FrameLayout frame=new FrameLayout(this);put(body,frame,dp(216),5);frame.setBackground(fill(INK,22));frame.setClipToOutline(true);
  ImageView im=new ImageView(this);im.setScaleType(ImageView.ScaleType.CENTER_CROP);frame.addView(im,-1,-1);
  try(InputStream in=getAssets().open(file)){im.setImageBitmap(BitmapFactory.decodeStream(in));}catch(Exception ignored){}
  LinearLayout over=new LinearLayout(this);over.setOrientation(1);over.setGravity(80);over.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,new int[]{0x05000000,0xe52d0710}));over.setPadding(dp(17),0,dp(15),dp(18));frame.addView(over,-1,-1);
  txt(over,sub,13,GOLD,0).setLetterSpacing(.09f);txt(over,title,25,WHITE,4).setTypeface(Typeface.SERIF,1);
 }
 void home(){
  page(0,"Mirzapur Catering");hero("feast-mobile.webp","आपकी दावत, आपकी पसंद","MIRZAPUR   /   CATERING & EVENTS");
  String code=cat.optString("status","");
  if(!code.isEmpty()){
   boolean net=code.contains("NETWORK")||code.contains("TIMEOUT")||code.contains("UNAVAILABLE");
   String reason=net?"कनेक्शन नहीं मिला। इंटरनेट जाँचें।":code.startsWith("MENU")?"लाइव मेन्यू नहीं मिला।":code.startsWith("VENUE")?"वेन्यू लोड नहीं हुए।":code.startsWith("DATES")?"तारीख की पुष्टि नहीं हुई।":code.startsWith("CONTACT")?"संपर्क नंबर लोड नहीं हुआ।":code.equals("RETRY_LATER")?"कुछ देर बाद फिर कोशिश करें।":"ऐप का सत्यापन नहीं हुआ।";
   txt(body,reason+"  ·  "+code,14,RED,8);
   action(body,"वेबसाइट पर लाइव बुकिंग देखें  ↗",false,()->open(new Intent(Intent.ACTION_VIEW,Uri.parse(BASE))));
  }
  action(body,cat.optBoolean("menu")?"मेरी जगह पर कैटरिंग   →":"मेरी जगह पर कैटरिंग · नमूना",true,()->begin(null,true));
  txt(body,cat.optBoolean("live")?"गार्डन और हॉल":"गार्डन और हॉल · नमूना",22,INK,24);JSONArray a=arr(cat,"venues");
  for(int i=0;i<a.length();i++){
   JSONObject u=a.optJSONObject(i);LinearLayout card=box(body,WHITE,14,14);
   ImageView photo=new ImageView(this);photo.setScaleType(ImageView.ScaleType.CENTER_CROP);photo.setBackground(fill(CREAM,14));photo.setClipToOutline(true);photo.setVisibility(8);put(card,photo,dp(175),0);
   query("({url:photo("+JSONObject.quote(u.optString("id"))+")})",o->image(photo,o.optString("url")));
   txt(card,u.optString("name"),21,INK,7);txt(card,u.optString("address"),14,MUTE,3);
   if(u.optInt("capacity")>0)txt(card,"अधिकतम "+u.optInt("capacity")+" मेहमान",14,MUTE,4);
   if(u.optLong("rent")>0)txt(card,money(u.optLong("rent"))+"  ·  सिर्फ वेन्यू",17,RED,9);
   action(card,"वेन्यू और कैटरिंग",true,()->begin(u,true));action(card,"सिर्फ वेन्यू",false,()->begin(u,false));
  }
  action(body,"कॉल करें   ·   8810916070",false,()->open(new Intent(Intent.ACTION_DIAL,Uri.parse("tel:+918810916070"))));
  action(body,"टीम लॉगिन",false,this::staff);
 }
 void image(ImageView im,String url){
  if(url.isEmpty())return;int token=epoch;
  pool.execute(()->{try{
   byte[] bytes;
   if(url.startsWith("data:image/"))bytes=android.util.Base64.decode(url.substring(url.indexOf(',')+1),0);
   else{if(!url.startsWith("https://"))return;HttpURLConnection h=(HttpURLConnection)new URL(url).openConnection();h.setConnectTimeout(6000);h.setReadTimeout(6000);h.setInstanceFollowRedirects(false);
    try(InputStream in=h.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] buf=new byte[8192];int k;while((k=in.read(buf))>0){out.write(buf,0,k);if(out.size()>5000000)return;}bytes=out.toByteArray();}finally{h.disconnect();}}
   BitmapFactory.Options p=new BitmapFactory.Options();p.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(bytes,0,bytes.length,p);p.inJustDecodeBounds=false;p.inSampleSize=1;while(Math.max(p.outWidth,p.outHeight)/p.inSampleSize>1400)p.inSampleSize*=2;
   Bitmap b=BitmapFactory.decodeByteArray(bytes,0,bytes.length,p);if(b!=null)runOnUiThread(()->{if(token==epoch){im.setImageBitmap(b);im.setVisibility(0);}});
  }catch(Exception ignored){}});
 }

 void begin(JSONObject venue,boolean catering){
  v=venue;food=catering;extra.clear();meals.clear();meals.add(new Meal());level=meal=0;day=today();guests=100;event=arr(v==null?cat:v,"events").optString(0,"Other");details();
 }
 void choose(String title,String[] options,java.util.function.IntConsumer f){new AlertDialog.Builder(this).setTitle(title).setItems(options,(d,i)->f.accept(i)).show();}
 void details(){
  page(1,"कार्यक्रम की जानकारी");info=null;
  txt(body,v==null?"आपकी जगह पर कैटरिंग":v.optString("name"),22,INK,9);
  if(v==null)watch(field(body,"कार्यक्रम का पता",address,false),s->address=s);
  String[] options=strings(arr(v==null?cat:v,"events"));
  action(body,event+"   ▾",false,()->choose("कार्यक्रम",options,i->{event=options[i];extra.clear();details();}));
  action(body,pretty()+"   ·   तारीख बदलें",false,()->{
   Calendar c=date();DatePickerDialog dlg=new DatePickerDialog(this,(x,y,m,d)->{day=String.format(Locale.US,"%04d-%02d-%02d",y,m+1,d);details();},c.get(1),c.get(2),c.get(5));dlg.getDatePicker().setMinDate(System.currentTimeMillis()-60000);dlg.show();
  });
  int min=food?Math.max(cat.optInt("minimum",50),v==null?1:v.optInt("min",1)):1,max=v==null?0:v.optInt("capacity");
  TextView status=txt(body,"",15,GREEN,8);
  watch(field(body,"मेहमान  ·  कम से कम "+min+(max>0?"  /  अधिकतम "+max:""),""+guests,true),s->guests=num(s));
  watch(field(body,"आपका नाम",name,false),s->name=s);watch(field(body,"मोबाइल नंबर",mobile,true),s->mobile=s);
  query("info("+JSONObject.quote(id())+","+JSONObject.quote(event)+","+JSONObject.quote(day)+")",a->{
   if(a.has("error")){toast("वेन्यू की जानकारी नहीं मिली");return;}info=a;
   if(v!=null){boolean busy=a.optBoolean("busy");status.setText(busy?"बुक है · दूसरी तारीख चुनें":a.optBoolean("known")?"खाली है · पूरा दिन":"उपलब्धता की पुष्टि बाकी है");if(busy||!a.optBoolean("known"))status.setTextColor(RED);}
   else status.setVisibility(8);
   if(arr(a,"included").length()>0)txt(body,"पैकेज में शामिल",18,INK,16);
   for(String s:strings(arr(a,"included")))txt(body,"✓  "+s,15,GREEN,5);
   JSONArray list=arr(a,"extras");
   if(list.length()>0)action(body,"अतिरिक्त सामान  ·  "+extra.size()+" चुने",false,()->extras(list));
   if(v!=null)action(body,"बुकिंग के नियम",false,()->new AlertDialog.Builder(this).setTitle("बुकिंग के नियम").setMessage(TextUtils.join("\n\n",strings(arr(a,"terms")))).setPositiveButton("ठीक है",null).show());
  });
  foot(food?"आगे  ·  मेन्यू चुनें   →":"अनुमान देखें   →",()->{
   if(info==null||day.compareTo(today())<0||info.optBoolean("busy")){toast("तारीख और उपलब्धता जाँचें");return;}
   if(guests<min||guests>100000||max>0&&guests>max){toast("मेहमानों की संख्या जाँचें");return;}
   if(name.length()<2||!mobile.matches("[6-9][0-9]{9}")||v==null&&address.length()<3){toast("नाम, दस अंकों का मोबाइल और पता जाँचें");return;}
   if(food)menu();else quote();
  });
 }
 void extras(JSONArray list){
  page(5,"अतिरिक्त सामान");final HashMap<String,Integer> copy=new HashMap<>(extra);
  for(int i=0;i<list.length();i++){JSONObject s=list.optJSONObject(i);String k=s.optString("key");String unit=s.optString("unit");
   if(unit.equals("fixed")){CheckBox b=new CheckBox(this);b.setText(s.optString("name"));b.setChecked(copy.containsKey(k));b.setOnCheckedChangeListener((w,on)->{if(on)copy.put(k,1);else copy.remove(k);});put(body,b,-2,8);}
   else watch(field(body,s.optString("name")+"  ·  "+unit,copy.containsKey(k)?""+copy.get(k):"",true),str->{if(str.isEmpty())copy.remove(k);else copy.put(k,num(str));});
  }
  foot("सेव करें",()->{for(Integer n:copy.values())if(n<1||n>100000){toast("मात्रा जाँचें");return;}extra.clear();extra.putAll(copy);details();});
 }
 void time(Meal m,boolean end){String[] t=(end?m.end:m.start).split(":");new TimePickerDialog(this,(x,h,min)->{String s=String.format(Locale.US,"%02d:%02d",h,min);if(end)m.end=s;else m.start=s;menu();},num(t[0]),num(t[1]),false).show();}
 void menu(){
  page(2,"अपना मेन्यू चुनें");Meal m=meals.get(meal);
  if(!cat.optBoolean("menu"))txt(body,"नमूना मेन्यू · लाइव रेट नहीं मिले",15,RED,4);
  if(meals.size()>1){String[] labels=new String[meals.size()];for(int i=0;i<labels.length;i++)labels[i]=(i+1)+" · "+types[meals.get(i).type]+"  ("+meals.get(i).ids.size()+")";
   action(body,"भोजन बदलें  ·  "+labels[meal],false,()->choose("भोजन",labels,i->{meal=i;menu();}));}
  LinearLayout top=box(body,WHITE,12,9);
  action(top,types[m.type]+"   ▾",true,()->choose("भोजन का समय",types,i->{m.type=i;m.start=from[i];m.end=to[i];menu();}));
  action(top,m.start+"  –  "+m.end+"    समय बदलें",false,()->choose("समय",new String[]{"शुरू","समाप्त"},i->time(m,i==1)));
  watch(field(top,"इस भोजन के मेहमान",String.valueOf(m.n==0?guests:m.n),true),s->m.n=s.isEmpty()?-1:num(s));
  JSONArray items=arr(cat,"items"),groups=arr(cat,"groups");
  EditText find=field(body,"व्यंजन खोजें","",false);LinearLayout dishes=box(body,WHITE,12,10);
  TextView total=txt(body,"",16,RED,10);Runnable count=()->total.setText(m.ids.size()+" व्यंजन चुने");count.run();
  java.util.function.Consumer<String> render=q->{
   dishes.removeAllViews();for(int g=0;g<groups.length();g++){
    boolean first=true;for(int i=0;i<items.length();i++){
     JSONObject item=items.optJSONObject(i);if(item.optInt("group")!=g||!item.optString("name").toLowerCase().contains(q.toLowerCase()))continue;
     if(first){txt(dishes,groups.optString(g),19,RED,14);first=false;}
     int key=item.optInt("i");CheckBox b=new CheckBox(this);b.setButtonTintList(ColorStateList.valueOf(RED));b.setText("  "+item.optString("name"));b.setTextSize(16);b.setTextColor(INK);b.setChecked(m.ids.contains(key));b.setOnCheckedChangeListener((w,on)->{if(on)m.ids.add(key);else m.ids.remove(key);count.run();});put(dishes,b,-2,1);
    }
   }if(dishes.getChildCount()==0)txt(dishes,"कोई व्यंजन नहीं मिला",16,MUTE,6);
  };render.accept("");watch(find,render);
  if(meals.size()<6)action(body,"＋ एक और भोजन जोड़ें",false,()->{meals.add(new Meal());meal=meals.size()-1;menu();});
  if(meals.size()>1)action(body,"यह भोजन हटाएँ",false,()->{meals.remove(meal);meal=0;menu();});
  if(cat.optBoolean("premium")||cat.optBoolean("royal")){
   ArrayList<String> modes=new ArrayList<>();modes.add("Standard");if(cat.optBoolean("premium"))modes.add("Premium");if(cat.optBoolean("royal"))modes.add("Royal");
   action(body,"पैकेज  ·  "+new String[]{"Standard","Premium","Royal"}[level],false,()->choose("पैकेज",modes.toArray(new String[0]),i->{level=i==0?0:modes.get(i).equals("Royal")?2:1;menu();}));
  }
  foot("अनुमान देखें   →",this::quote);
 }
 String payload(){
  try{JSONArray rows=new JSONArray();for(Meal m:meals)rows.put(new JSONObject().put("ids",new JSONArray(m.ids)).put("n",m.n==0?guests:m.n).put("time",m.start).put("end",m.end).put("type",types[m.type]));
   return new JSONObject().put("id",id()).put("date",day).put("event",event).put("n",guests).put("food",food).put("level",level).put("meals",rows).put("extra",new JSONObject(extra)).toString();
  }catch(Exception e){throw new IllegalStateException(e);}
 }
 void quote(){
  String p=payload();query("preview("+p+")",a->{
   if(a.has("error")){toast(a.optString("error"));return;}
   page(3,"आपका अनुमान");LinearLayout card=box(body,RED,18,8);
   String value=a.optLong("total")>0?money(a.optLong("total")):"रेट की पुष्टि बाकी";
   txt(card,"कुल अनुमानित खर्च",15,GOLD,0);txt(card,value,29,WHITE,2);
   String desc=event+"  ·  "+pretty()+"\n"+(v==null?address:v.optString("name")+" · पूरा दिन")+"\n"+guests+" मेहमान\n"+name+"  ·  "+mobile;
   txt(body,desc,17,INK,15);String lines=TextUtils.join("\n",strings(arr(a,"lines")));
   if(!lines.isEmpty())txt(box(body,WHITE,15,12),lines,16,INK,0);
   String note="यह केवल अनुरोध है। बुकिंग की पुष्टि टीम करेगी।"+(v!=null?"\nजनरेटर ₹1,000 प्रति घंटा, उपयोग के अनुसार अलग।":"");
   txt(body,note,14,MUTE,14);
   String msg="Mirzapur Catering & Events\nबुकिंग अनुरोध\n"+desc+"\n"+lines+"\nअनुमान: "+value+"\n"+note;
   if(a.optLong("total")>0)action(body,"अनुमान शेयर करें",false,()->open(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,msg),"शेयर करें")));
   action(body,"कैलेंडर में याद दिलाएँ",false,()->{Calendar d=date();d.add(5,-1);if(d.getTimeInMillis()<System.currentTimeMillis())d=date();open(new Intent(Intent.ACTION_INSERT,CalendarContract.Events.CONTENT_URI).putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME,d.getTimeInMillis()).putExtra(CalendarContract.Events.TITLE,event+" · "+pretty()+" की बुकिंग जाँचें"));});
   if(a.optBoolean("canSend"))foot("WhatsApp पर अनुरोध भेजें",()->{if(day.compareTo(today())<0){toast("नई तारीख चुनें");return;}engine.evaluateJavascript("void verify("+p+")",null);check(0,a.optString("phone"),msg);});
   else action(body,"उपलब्धता के लिए कॉल करें",true,()->open(new Intent(Intent.ACTION_DIAL,Uri.parse("tel:+918810916070"))));
  });
 }
 void check(int n,String phone,String msg){int token=epoch;root.postDelayed(()->{if(epoch!=token)return;query("window.checked||{}",a->{if(a.optBoolean("ok"))open(new Intent(Intent.ACTION_VIEW,Uri.parse("https://wa.me/"+phone+"?text="+Uri.encode(msg))));else if(a.has("error")||n>65)toast(a.optString("error","इंटरनेट जाँचें"));else check(n+1,phone,msg);});},250);}
 void open(Intent i){try{startActivity(i);}catch(Exception e){toast("इस काम के लिए ऐप नहीं मिला");}}


 void staff(){
  page(4,"टीम लॉगिन");shell.removeView(scroll);web=new WebView(this);shell.addView(web,new LinearLayout.LayoutParams(-1,0,1));
  WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  web.setWebChromeClient(new WebChromeClient(){
   public boolean onJsConfirm(WebView w,String u,String m,JsResult r){new AlertDialog.Builder(Main.this).setMessage(m).setPositiveButton("हाँ",(d,i)->r.confirm()).setNegativeButton("नहीं",(d,i)->r.cancel()).setOnCancelListener(d->r.cancel()).show();return true;}
  });
  web.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest req){
    if(!req.isForMainFrame())return false;
    Uri u=req.getUrl();String path=u.getPath();
    if("mceprint".equals(u.getScheme())&&w.getUrl()!=null&&w.getUrl().startsWith(BASE)){((PrintManager)getSystemService(PRINT_SERVICE)).print("Mirzapur",w.createPrintDocumentAdapter("Mirzapur"),null);return true;}
    if(u.toString().startsWith(BASE)){
     if("/".equals(path)||"/index.html".equals(path)){leave();return true;}
     return !Arrays.asList("/event-admin.html","/catering-admin.html","/notifications.html","/catering.html","/event-booking.html").contains(path);
    }
    if("https".equals(u.getScheme())||"tel".equals(u.getScheme())||"whatsapp".equals(u.getScheme()))open(new Intent(Intent.ACTION_VIEW,u));return true;
   }
   public void onPageFinished(WebView w,String url){
    if(!url.startsWith(BASE))return;
    w.evaluateJavascript("document.querySelectorAll('a[href=\"admin.html\"]').forEach(a=>a.remove());window.print=()=>{location.href='mceprint://pdf'};window.open=u=>{if(u&&u!=='about:blank')location.assign(u);return u==='about:blank'?{location:{replace:x=>location.assign(x)},close:()=>{}}:null}",null);
   }
  });web.loadUrl(BASE+"event-admin.html");
 }
 void leave(){
  if(web!=null){shell.removeView(web);web.stopLoading();web.destroy();web=null;}
  name=mobile=address="";meals.clear();extra.clear();if(cat==null)load();else home();
 }
 @Override public void onBackPressed(){
  if(screen==4&&web!=null&&web.canGoBack()){web.goBack();return;}
  if(screen==3&&food)menu();else if(screen==3||screen==2||screen==5)details();else if(screen!=0)leave();else super.onBackPressed();
 }
 @Override protected void onDestroy(){epoch++;pool.shutdownNow();if(engine!=null)engine.destroy();if(web!=null){shell.removeView(web);web.destroy();}super.onDestroy();}
}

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
 static final int RED=0xff921938,INK=0xff29191d,MUTE=0xff77676a,CREAM=0xfffffaf6,GOLD=0xfff2cd83,WHITE=-1,GREEN=0xff17664a;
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
  LinearLayout l=new LinearLayout(this);l.setOrientation(1);l.setBackground(fill(color,14));int p=dp(pad);l.setPadding(p,p,p,p);put(parent,l,-2,top);return l;
 }
 TextView txt(LinearLayout l,String s,int size,int color,int gap){
  TextView t=new TextView(this);t.setText(s);t.setTextColor(color);t.setTextSize(size>20?size-3:size>=15?size-1:size);t.setLineSpacing(dp(2),1);if(size>=18)t.setTypeface(Typeface.DEFAULT_BOLD);put(l,t,-2,gap);return t;
 }
 TextView action(LinearLayout l,String s,boolean primary,Runnable r){
  TextView t=txt(l,s,14,primary?WHITE:RED,5);t.setGravity(Gravity.CENTER);t.setTypeface(Typeface.DEFAULT_BOLD);
  t.setMinHeight(dp(42));t.setPadding(dp(10),dp(8),dp(10),dp(8));t.setBackground(new RippleDrawable(ColorStateList.valueOf(0x30d19470),fill(primary?RED:0xffffede4,14),null));
  t.setFocusable(true);t.setOnClickListener(w->r.run());return t;
 }
 EditText field(LinearLayout l,String hint,String value,boolean numeric){
  txt(l,hint,14,MUTE,12);EditText t=new EditText(this);t.setSingleLine();t.setTextSize(15);t.setTextColor(INK);t.setInputType(numeric?2:1);t.setText(value);t.setPadding(dp(13),0,dp(13),0);GradientDrawable input=fill(WHITE,12);input.setStroke(dp(1),0xffe9d7d5);t.setBackground(input);put(l,t,dp(44),4);return t;
 }
 void watch(EditText t,java.util.function.Consumer<String> f){t.addTextChangedListener(new TextWatcher(){public void beforeTextChanged(CharSequence s,int i,int n,int a){} public void onTextChanged(CharSequence s,int i,int b,int c){f.accept(s.toString().trim());}public void afterTextChanged(Editable e){}});}
 int num(String s){try{return Integer.parseInt(s);}catch(Exception e){return 0;}}
 void page(int n,String label){
  epoch++;screen=n;((InputMethodManager)getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(root.getWindowToken(),0);root.removeAllViews();
  shell=new LinearLayout(this);shell.setOrientation(1);root.addView(shell);
  LinearLayout bar=new LinearLayout(this);bar.setGravity(Gravity.CENTER_VERTICAL);bar.setBackground(new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,new int[]{0xffffe8d1,0xffffdfe5}));put(shell,bar,dp(54),0);
  FrameLayout back=icon("back",RED,WHITE,23,44);LinearLayout.LayoutParams bp=new LinearLayout.LayoutParams(dp(44),dp(44));bp.setMargins(dp(10),0,dp(10),0);bar.addView(back,bp);tap(back,"वापस",this::onBackPressed);
  TextView title=new TextView(this);title.setText(label);title.setTextColor(INK);title.setTextSize(17);title.setMaxLines(2);title.setTypeface(Typeface.DEFAULT_BOLD);bar.addView(title,new LinearLayout.LayoutParams(0,-2,1));
  TextView home=new TextView(this);home.setText(n==0?"↻":"होम");home.setTextSize(n==0?27:16);home.setTextColor(RED);home.setGravity(17);bar.addView(home,dp(60),-1);home.setOnClickListener(x->{if(n==0)load();else leave();});
  scroll=new ScrollView(this);shell.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));body=new LinearLayout(this);body.setOrientation(1);body.setPadding(dp(14),dp(6),dp(14),dp(20));scroll.addView(body);body.setFocusableInTouchMode(true);body.requestFocus();scroll.setAlpha(.3f);scroll.animate().alpha(1).setDuration(190);
 }
 void foot(String s,Runnable r){LinearLayout l=box(shell,WHITE,8,0);l.setElevation(dp(7));action(l,s,true,r);}
 @Override public void onResume(){super.onResume();AppUpdates.check(this,false);}
 @Override public void onCreate(Bundle b){
  super.onCreate(b);Catalogue.init();root=new FrameLayout(this);root.setBackgroundColor(CREAM);
  root.setOnApplyWindowInsetsListener((view,w)->{view.setPadding(w.getSystemWindowInsetLeft(),w.getSystemWindowInsetTop(),w.getSystemWindowInsetRight(),w.getSystemWindowInsetBottom());return w;});
  getWindow().getDecorView().setSystemUiVisibility(8192);getWindow().setStatusBarColor(CREAM);getWindow().setSoftInputMode(16);setContentView(root);
  load();if(b==null&&!getIntent().getBooleanExtra("team_quote",false)&&("team".equals(getIntent().getAction())||com.google.firebase.auth.FirebaseAuth.getInstance().getCurrentUser()!=null))staff();
 }
 void query(String code,Result r){
  int token=epoch;engine.evaluateJavascript("(()=>{try{return ("+code+")}catch(e){return {error:String(e)}}})()",s->{
   if(token!=epoch||isDestroyed())return;
   try{r.accept(new JSONObject(s));}catch(Exception ex){toast("जानकारी लोड नहीं हुई। फिर कोशिश करें।");}
  });
 }
 void load(){
  generation++;waiting=true;tabIndex=0;cat=null;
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
  int token=generation;root.postDelayed(()->{if(token!=generation||screen!=0||isDestroyed())return;
   engine.evaluateJavascript("({ok:!!window.loaded,has:!!window.catalog})",response->{
    if(token!=generation||screen!=0||isDestroyed())return;
    JSONObject o;try{o=new JSONObject(response);}catch(Exception e){o=new JSONObject();}
    if(o.optBoolean("ok")||i>=118&&o.optBoolean("has")){engine.evaluateJavascript("catalog()",str->{if(token!=generation||screen!=0||isDestroyed())return;try{cat=new JSONObject(str);waiting=false;home();prefillTeamQuote();}catch(Exception e){toast("फिर लोड करें");}});}
    else if(o.optBoolean("has")&&cat==null){query("catalog(false)",a->{cat=a;home();poll(i+1);});}
    else if(i>=123){page(0,"Mirzapur Catering");action(body,"दोबारा लोड करें",true,this::load);}
    else poll(i+1);
   });},250);
 }

 int generation=0;int tabIndex=0;String chosenDay="";boolean waiting=false;
 final int SLATE=0xff221e20, GREY=0xff736e70, PAPER=0xfffaf9f7;
 LinearLayout row(LinearLayout parent,int top){
  LinearLayout l=new LinearLayout(this);l.setGravity(Gravity.CENTER_VERTICAL);put(parent,l,-2,top);return l;
 }
 LinearLayout col(LinearLayout parent,int left){
  LinearLayout c=new LinearLayout(this);c.setOrientation(1);LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(0,-2,1);p.leftMargin=dp(left);parent.addView(c,p);return c;
 }
 TextView label(LinearLayout parent,String s,int sz,int color,boolean bold){
  TextView t=txt(parent,s,sz,color,0);t.setTypeface(Typeface.create("sans-serif-medium",0),bold?1:0);t.setIncludeFontPadding(false);return t;
 }
 View glyph(String kind,int color,int size){
  View i=new View(this){
   protected void onDraw(Canvas g){
    super.onDraw(g);float scale=getWidth()/24f;g.scale(scale,scale);Paint p=new Paint(1);p.setColor(color);p.setStyle(Paint.Style.STROKE);p.setStrokeCap(Paint.Cap.ROUND);p.setStrokeJoin(Paint.Join.ROUND);p.setStrokeWidth(1.75f);
    Path a=new Path();
    switch(kind){
     case "home": a.moveTo(3,10);a.lineTo(12,2.8f);a.lineTo(21,10);a.lineTo(21,21);a.lineTo(14.5f,21);a.lineTo(14.5f,14);a.lineTo(9.5f,14);a.lineTo(9.5f,21);a.lineTo(3,21);a.close();break;
     case "food": g.drawArc(3,6,21,24,180,180,false,p);g.drawLine(2,16,22,16,p);g.drawLine(5,20,19,20,p);g.drawLine(12,3,12,6,p);g.drawLine(10,3,14,3,p);break;
     case "date":g.drawRoundRect(3,5,21,21,3,3,p);g.drawLine(3,10,21,10,p);g.drawLine(8,3,8,7,p);g.drawLine(16,3,16,7,p);g.drawLine(8,15,11,18,p);g.drawLine(11,18,16,13,p);break;
     case "search":g.drawCircle(10,10,6,p);g.drawLine(14.5f,14.5f,21,21,p);break;
     case "wedding":g.drawCircle(8.5f,14,6,p);g.drawCircle(15.5f,14,6,p);a.moveTo(5,6);a.lineTo(8,2);a.lineTo(11,6);a.close();break;
     case "birthday":g.drawRoundRect(3,12,21,21,2,2,p);g.drawLine(3,16,21,16,p);for(int k=6;k<=18;k+=6){g.drawLine(k,11,k,7,p);g.drawLine(k,4,k,3,p);}break;
     case "engagement":g.drawCircle(12,15,6,p);a.moveTo(7,7);a.lineTo(9,3);a.lineTo(15,3);a.lineTo(17,7);a.lineTo(12,11);a.close();break;
     case "more":for(int x=5;x<=19;x+=7)g.drawCircle(x,12,1.3f,p);break;
     case "drink":a.moveTo(5,5);a.lineTo(7,21);a.lineTo(17,21);a.lineTo(19,5);a.close();g.drawLine(6,10,18,10,p);g.drawLine(12,5,15,1,p);break;
     case "bowl":g.drawArc(2,2,22,22,0,180,false,p);g.drawLine(2,12,22,12,p);g.drawLine(7,22,17,22,p);for(int x=8;x<=16;x+=4)g.drawLine(x,4,x,8,p);break;
     case "bread":g.drawRoundRect(3,5,21,19,6,6,p);for(int x=8;x<20;x+=5)g.drawLine(x,8,x-2,12,p);break;
     case "dessert":g.drawArc(5,2,19,14,180,180,false,p);a.moveTo(5,8);a.lineTo(12,22);a.lineTo(19,8);a.close();break;
     case "list":g.drawRoundRect(5,3,19,21,2,2,p);for(int y=8;y<=16;y+=4)g.drawLine(9,y,15,y,p);break;
     case "phone":a.moveTo(4,3);a.lineTo(8,3);a.lineTo(10,8);a.lineTo(7.5f,10);a.quadTo(9.5f,14.5f,14,16.5f);a.lineTo(16,14);a.lineTo(21,16);a.lineTo(21,20);a.quadTo(21,22,16,21);a.quadTo(5,18,3,7);a.quadTo(2.6f,3,4,3);break;
     case "heart":case "liked":if(kind.equals("liked"))p.setStyle(Paint.Style.FILL);a.moveTo(12,21);a.cubicTo(9,18,2,13,2,8);a.cubicTo(2,2,9,1,12,6);a.cubicTo(15,1,22,2,22,8);a.cubicTo(22,13,15,18,12,21);a.close();break;
     case "profile":g.drawCircle(12,7,4,p);g.drawArc(4,13,20,29,180,180,false,p);break;
     case "back":a.moveTo(15,5);a.lineTo(8,12);a.lineTo(15,19);break;
     case "arrow":g.drawLine(4,12,20,12,p);a.moveTo(14,6);a.lineTo(20,12);a.lineTo(14,18);break;
     case "mango":p.setStrokeWidth(1.1f);g.drawLine(12,21,12,9,p);g.drawLine(8,21,16,21,p);for(int k=0;k<5;k++){g.save();g.rotate((k-2)*49,12,10);Path leaf=new Path();leaf.moveTo(12,10);leaf.quadTo(7,6,12,1.5f);leaf.quadTo(17,6,12,10);g.drawPath(leaf,p);g.restore();}break;
     case "vrindavan":p.setStrokeWidth(1.1f);for(int k=-1;k<=1;k++){g.save();g.rotate(43*k,12,19);Path petal=new Path();petal.moveTo(12,19);petal.quadTo(4,12,12,3);petal.quadTo(20,12,12,19);g.drawPath(petal,p);g.restore();}g.drawLine(5,21,19,21,p);break;
     default:p.setStrokeWidth(1.25f);g.drawLine(2,21,22,21,p);g.drawLine(3,18,3,9,p);g.drawLine(21,18,21,9,p);g.drawLine(1,9,5,9,p);g.drawLine(19,9,23,9,p);g.drawLine(3,5,3,7,p);g.drawLine(21,5,21,7,p);a.moveTo(6,21);a.lineTo(6,10);a.quadTo(6,6,12,3);a.quadTo(18,6,18,10);a.lineTo(18,21);a.moveTo(9,21);a.lineTo(9,15);a.quadTo(9,12,12,11);a.quadTo(15,12,15,15);a.lineTo(15,21);g.drawLine(12,1,12,3,p);
    }g.drawPath(a,p);
   }
  };i.setLayoutParams(new LinearLayout.LayoutParams(dp(size),dp(size)));return i;
 }
 FrameLayout icon(String kind,int color,int bg,int size,int diameter){
  FrameLayout f=new FrameLayout(this);f.setBackground(fill(bg,diameter));f.addView(glyph(kind,color,size),new FrameLayout.LayoutParams(dp(size),dp(size),17));f.setLayoutParams(new LinearLayout.LayoutParams(dp(diameter),dp(diameter)));return f;
 }
 void tap(View item,String hint,Runnable task){
  item.setContentDescription(hint);item.setFocusable(true);item.setOnClickListener(x->task.run());item.setForeground(new RippleDrawable(ColorStateList.valueOf(0x20902133),null,fill(WHITE,16)));
 }
 void tile(LinearLayout parent,String file,String heading,String sub,int left,Runnable task){
  FrameLayout f=new FrameLayout(this);LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(0,dp(124),1);p.leftMargin=dp(left);parent.addView(f,p);f.setBackground(fill(INK,21));f.setClipToOutline(true);
  ImageView im=new ImageView(this);im.setScaleType(ImageView.ScaleType.CENTER_CROP);f.addView(im,-1,-1);try(InputStream in=getAssets().open(file)){im.setImageBitmap(BitmapFactory.decodeStream(in));}catch(Exception ignored){}
  LinearLayout overlay=new LinearLayout(this);overlay.setOrientation(1);overlay.setGravity(Gravity.BOTTOM);overlay.setPadding(dp(13),0,dp(8),dp(14));overlay.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,new int[]{0x00000000,0x28200000,0xf42e080e}));f.addView(overlay,-1,-1);
  label(overlay,heading,19,WHITE,true);txt(overlay,sub,12,0xffffe5cb,0);
  FrameLayout arrow=icon("arrow",WHITE,0x77000000,17,32);FrameLayout.LayoutParams pos=new FrameLayout.LayoutParams(dp(32),dp(32),Gravity.RIGHT|Gravity.TOP);pos.setMargins(0,dp(10),dp(10),0);f.addView(arrow,pos);tap(f,heading,task);
 }
 void top(){
  LinearLayout bar=new LinearLayout(this);bar.setGravity(Gravity.CENTER_VERTICAL);bar.setPadding(dp(14),dp(4),dp(14),dp(4));shell.addView(bar,0,new LinearLayout.LayoutParams(-1,dp(58)));
  ImageView logo=new ImageView(this);logo.setImageResource(R.drawable.logo);bar.addView(logo,dp(38),dp(38));
  LinearLayout brand=col(bar,10);TextView title=label(brand,"Mirzapur",21,SLATE,true);title.setTypeface(Typeface.SERIF,1);
  label(brand,"CATERING & EVENTS",10,RED,true).setLetterSpacing(.04f);
  bar.setBackground(new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,new int[]{0xfffff4dc,0xffffdfda}));
  if(!getIntent().getBooleanExtra("team_quote",false)){
   TextView team=new TextView(this);team.setText("टीम लॉगिन");team.setTextColor(RED);team.setTypeface(Typeface.DEFAULT_BOLD);team.setTextSize(13);team.setGravity(17);GradientDrawable border=fill(0xfffff4ed,10);border.setStroke(dp(1),RED);team.setBackground(border);bar.addView(team,dp(78),dp(34));tap(team,"टीम लॉगिन",this::staff);
  }
 }
 void bottom(){
  LinearLayout nav=row(shell,0);nav.setBackgroundColor(WHITE);nav.setElevation(dp(9));nav.setPadding(dp(4),dp(4),dp(4),dp(4));
  String[] labels={"होम","वेन्यू","मेन्यू","अनुमान","प्रोफाइल"},icons={"home","venue","food","date","profile"};
  for(int i=0;i<labels.length;i++){int at=i;boolean active=(tabIndex==0&&i==0)||(tabIndex==4&&i==1)||(tabIndex==1&&i==2)||(tabIndex==5&&i==3)||(tabIndex==6&&i==4);int color=active?RED:GREY;LinearLayout item=col(nav,0);item.setGravity(17);item.setPadding(0,dp(6),0,dp(4));if(active)item.setBackground(fill(0xffffeeee,16));
   item.addView(glyph(icons[i],color,22));TextView text=txt(item,labels[i],12,color,2);text.setSingleLine(true);text.setGravity(17);text.setTypeface(Typeface.DEFAULT_BOLD);tap(item,labels[i],()->{tabIndex=new int[]{0,4,1,5,6}[at];home();});}
 }
 void pickDay(){
  JSONArray list=arr(cat,"venues");String[] labels=new String[list.length()];for(int i=0;i<labels.length;i++)labels[i]=titleOf(list.optJSONObject(i));if(labels.length==0){toast("वेन्यू उपलब्ध नहीं है");return;}
  choose("किस वेन्यू का कैलेंडर देखें?",labels,i->{JSONObject venue=list.optJSONObject(i);new BookingCalendar(this,venue.optString("id"),labels[i],chosenDay.isEmpty()?today():chosenDay,true,(d,b)->{day=chosenDay=d;tabIndex=2;home();}).show();});
 }
 String titleOf(JSONObject u){String name=u.optString("name");return name.equals("RIDHBHAV PALACE")?"Ridhbhav Palace":name;}
 void sheet(JSONObject u){
  Dialog dialog=new Dialog(this,android.R.style.Theme_Material_Light_Dialog_NoActionBar);ScrollView scroll=new ScrollView(this);LinearLayout list=new LinearLayout(this);list.setOrientation(1);list.setBackground(fill(WHITE,24));list.setPadding(dp(20),dp(16),dp(20),dp(22));scroll.addView(list);
  label(list,titleOf(u),23,SLATE,true);txt(list,u.optString("address"),14,GREY,5);
  if(u.optInt("capacity")>0)txt(list,"क्षमता · "+u.optInt("capacity")+" मेहमान",13,GREY,5);
  if(cat.optBoolean("live"))query("({photos:photos("+JSONObject.quote(u.optString("id"))+")})",a->{JSONArray photos=arr(a,"photos");if(photos.length()>0){HorizontalScrollView gallery=new HorizontalScrollView(this);gallery.setHorizontalScrollBarEnabled(false);LinearLayout rail=new LinearLayout(this);gallery.addView(rail);for(int i=0;i<photos.length();i++){ImageView img=new ImageView(this);img.setScaleType(ImageView.ScaleType.CENTER_CROP);img.setBackground(fill(0xffefe3df,12));img.setClipToOutline(true);LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(dp(242),dp(144));p.rightMargin=dp(8);rail.addView(img,p);image(img,photos.optString(i));}list.addView(gallery,2,new LinearLayout.LayoutParams(-1,dp(150)));}});
  if(cat.optBoolean("live"))query("({videos:videos("+JSONObject.quote(u.optString("id"))+")})",a->{JSONArray videos=arr(a,"videos");for(int i=0;i<videos.length();i++){String url=videos.optString(i);int index=i+1;action(list,"वेन्यू वीडियो "+index+" देखें",false,()->open(new Intent(Intent.ACTION_VIEW,Uri.parse(url))));}});
  if(u.optLong("rent")>0)txt(list,"सिर्फ वेन्यू  ·  "+money(u.optLong("rent")),17,RED,8);
  if(!cat.optBoolean("live"))txt(list,"लाइव किराया और उपलब्धता अभी नहीं मिले।",14,RED,8);
  TextView availability=txt(list,"महीनेवार उपलब्धता देखें",14,GREEN,8);
  action(list,"बुकिंग कैलेंडर",false,()->new BookingCalendar(this,u.optString("id"),titleOf(u),chosenDay.isEmpty()?today():chosenDay,true,(d,b)->{availability.setText(d+" · "+(b?"बुक है":"खाली है"));availability.setTextColor(b?RED:GREEN);if(!b)chosenDay=d;}).show());
  action(list,"वेन्यू और कैटरिंग",true,()->{dialog.dismiss();begin(u,true);});action(list,"सिर्फ वेन्यू",false,()->{dialog.dismiss();begin(u,false);});
  action(list,"बंद करें",false,dialog::dismiss);dialog.setContentView(scroll);dialog.show();Window w=dialog.getWindow();w.setBackgroundDrawable(new ColorDrawable(0));w.setGravity(80);w.setLayout(-1,Math.min(getResources().getDisplayMetrics().heightPixels-dp(115),dp(570)));
 }
 void venueRow(JSONObject u){
  String key=u.optString("id"),title=titleOf(u);boolean garden=key.equals("vrindavan"),mango=key.equals("mango");
  LinearLayout card=box(body,WHITE,8,8);card.setElevation(dp(2));LinearLayout strip=row(card,0);
  FrameLayout mark=new FrameLayout(this);mark.setBackground(fill(mango?0xff294b42:garden?0xff784257:0xff693125,10));mark.setClipToOutline(true);strip.addView(mark,dp(108),dp(94));
  ImageView im=new ImageView(this);im.setScaleType(ImageView.ScaleType.CENTER_CROP);mark.addView(im,-1,-1);
  try(InputStream in=getAssets().open(garden?"banquet.webp":mango?"party-evening.webp":"banquet.webp")){im.setImageBitmap(BitmapFactory.decodeStream(in));}catch(Exception e){mark.addView(glyph(key,GOLD,32),new FrameLayout.LayoutParams(dp(32),dp(32),17));}
  TextView sample=new TextView(this);sample.setText("सांकेतिक फोटो");sample.setTextSize(9);sample.setTextColor(WHITE);sample.setPadding(dp(4),dp(2),dp(4),dp(2));sample.setBackgroundColor(0xb0301118);mark.addView(sample,new FrameLayout.LayoutParams(-1,-2,Gravity.BOTTOM));
  if(cat.optBoolean("live"))query("({url:photo("+JSONObject.quote(key)+")})",o->image(im,o.optString("url"),()->sample.setVisibility(View.GONE)));
  LinearLayout copy=col(strip,10);TextView titleView=label(copy,title,17,SLATE,true);titleView.setMaxLines(2);
  String loc=mango?"धरुपुर":garden?"भरुहना":"ridhbhav".equals(key)?"वेल्सलीगंज":u.optString("address");int cap=u.optInt("capacity");
  txt(copy,loc+(cap>0?" · "+cap+" मेहमान":""),12,GREY,3).setMaxLines(2);
  if(u.optLong("rent")>0)label(copy,money(u.optLong("rent")),16,RED,true);else txt(copy,"पैकेज देखें",12,RED,2);
  if(!chosenDay.isEmpty()){TextView av=txt(copy,"उपलब्धता की पुष्टि बाकी",11,GREY,2);if(cat.optBoolean("ready")&&cat.optBoolean("live"))query("info("+JSONObject.quote(key)+",'',"+JSONObject.quote(chosenDay)+")",o->{if(o.optBoolean("busy")){av.setText("BOOK · "+chosenDay);av.setTextColor(RED);}else if(o.optBoolean("known")){av.setText("FREE · "+chosenDay);av.setTextColor(GREEN);}});}
  tap(mark,title,()->sheet(u));tap(copy,title,()->sheet(u));SharedPreferences prefs=getSharedPreferences("favourites",0);boolean selected=prefs.getBoolean(key,false);
  FrameLayout heart=icon(selected?"liked":"heart",selected?RED:0xff968c89,0,19,34);strip.addView(heart);tap(heart,selected?"पसंद से हटाएँ":"पसंद में जोड़ें",()->{boolean added=!prefs.getBoolean(key,false);prefs.edit().putBoolean(key,added).apply();home();});
  LinearLayout actions=row(card,4);action(col(actions,0),"तारीख जाँचें",false,()->new BookingCalendar(this,key,title,chosenDay.isEmpty()?today():chosenDay,true,(d,b)->{chosenDay=d;tabIndex=2;home();}).show());
  action(col(actions,6),"बुकिंग करें  ›",true,()->sheet(u));
 }
 void offline(){
  String code=cat.optString("status","");
  if(code.isEmpty())return;
  LinearLayout line=row(body,15);line.setGravity(17);TextView d=txt(col(line,0),waiting?"लाइव जानकारी आ रही है…":"लाइव जानकारी नहीं मिली  ·  "+code,12,GREY,0);
  if(!waiting){TextView retry=new TextView(this);retry.setText("फिर देखें");retry.setTextColor(RED);retry.setTextSize(14);retry.setGravity(17);line.addView(retry,dp(77),dp(44));tap(retry,"फिर देखें",this::load);action(body,"लाइव रेट और तारीख ब्राउज़र में देखें ↗",false,()->open(new Intent(Intent.ACTION_VIEW,Uri.parse(BASE+"event-booking.html"))));
   }
 }
 final Set<Integer> browseSelected=new LinkedHashSet<>();
 String groupGlyph(String name){if(name.contains("ड्रिंक")||name.contains("पानी"))return "drink";if(name.contains("सूप")||name.contains("चावल")||name.contains("दाल")||name.contains("सलाद"))return "bowl";if(name.contains("रोटी"))return "bread";if(name.contains("मिठाई")||name.contains("आइस"))return "dessert";return "food";}
 int groupBg(int g){return new int[]{0xffffe6c9,0xffe2f0e3,0xffffe3dc,0xffe2ebfa,0xffffefb9,0xfff5e2ed}[g%6];}
 int groupInk(int g){return new int[]{0xff996016,0xff246648,0xff922c28,0xff335b9b,0xff86610a,RED}[g%6];}
 EditText searchBox(LinearLayout parent){LinearLayout r=row(parent,8);r.setPadding(dp(10),0,dp(8),0);GradientDrawable d=fill(WHITE,12);d.setStroke(dp(1),0xffeadbd2);r.setBackground(d);r.addView(glyph("search",MUTE,20));EditText e=new EditText(this);e.setSingleLine(true);e.setTextSize(14);e.setTextColor(INK);e.setHint("व्यंजन खोजें");e.setHintTextColor(MUTE);e.setBackgroundColor(0);e.setPadding(dp(8),0,dp(6),0);r.addView(e,new LinearLayout.LayoutParams(0,dp(44),1));return e;}
 void selectionList(LinearLayout parent,Set<Integer> selected,TextView total){
  JSONArray items=arr(cat,"items"),groups=arr(cat,"groups");EditText find=searchBox(parent);
  HorizontalScrollView rail=new HorizontalScrollView(this);rail.setHorizontalScrollBarEnabled(false);put(parent,rail,dp(77),8);LinearLayout railRow=new LinearLayout(this);rail.addView(railRow);
  LinearLayout dishes=box(parent,0x00ffffff,0,4);HashSet<Integer> opened=new HashSet<>();HashMap<Integer,View> anchors=new HashMap<>();
  Runnable count=()->total.setText(selected.size()+" व्यंजन चुने");count.run();
  java.util.function.Consumer<String> render=q->{
   dishes.removeAllViews();anchors.clear();String term=q.toLowerCase(Locale.ROOT);
   for(int g=0;g<groups.length();g++){
    final int group=g;String groupName=groups.optString(g);ArrayList<JSONObject> matches=new ArrayList<>();int all=0,n=0;
    for(int i=0;i<items.length();i++){JSONObject item=items.optJSONObject(i);if(item==null||item.optInt("group")!=g)continue;all++;if(selected.contains(item.optInt("i")))n++;if(item.optString("name").toLowerCase(Locale.ROOT).contains(term)||groupName.toLowerCase(Locale.ROOT).contains(term))matches.add(item);}
    if(matches.isEmpty())continue;
    final int allCount=all;LinearLayout section=box(dishes,WHITE,6,5);anchors.put(group,section);LinearLayout header=row(section,0);header.setMinimumHeight(dp(42));header.addView(icon(groupGlyph(groupName),groupInk(g),groupBg(g),20,36));label(col(header,9),groupName,15,INK,true);
    TextView meta=new TextView(this);meta.setTextSize(12);meta.setTextColor(groupInk(g));meta.setTypeface(Typeface.DEFAULT_BOLD);meta.setText(n+" / "+all+"  ›");header.addView(meta,-2,-2);
    LinearLayout list=new LinearLayout(this);list.setOrientation(1);put(section,list,-2,2);list.setVisibility(!term.isEmpty()||opened.contains(group)?View.VISIBLE:View.GONE);
    tap(header,groupName,()->{boolean show=list.getVisibility()!=View.VISIBLE;list.setVisibility(show?View.VISIBLE:View.GONE);if(show)opened.add(group);else opened.remove(group);});
    for(JSONObject item:matches){int key=item.optInt("i");LinearLayout dish=row(list,2);dish.setMinimumHeight(dp(44));dish.setPadding(dp(6),0,dp(2),0);label(col(dish,0),item.optString("name"),15,INK,false);TextView add=new TextView(this);add.setGravity(Gravity.CENTER);add.setTextSize(16);add.setTypeface(Typeface.DEFAULT_BOLD);dish.addView(add,dp(44),dp(34));
     Runnable style=()->{boolean on=selected.contains(key);add.setText(on?"✓":"＋");add.setTextColor(on?WHITE:RED);GradientDrawable d=fill(on?GREEN:0xfffff4ee,9);if(!on)d.setStroke(dp(1),0xffe8b7b9);add.setBackground(d);};style.run();
     tap(dish,item.optString("name")+" चुनें",()->{if(!selected.add(key))selected.remove(key);style.run();count.run();int c=0;for(int i=0;i<items.length();i++){JSONObject x=items.optJSONObject(i);if(x!=null&&x.optInt("group")==group&&selected.contains(x.optInt("i")))c++;}meta.setText(c+" / "+allCount+"  ›");});
    }
   }if(dishes.getChildCount()==0)txt(dishes,"कोई व्यंजन नहीं मिला",15,MUTE,8);
  };
  for(int g=0;g<groups.length();g++){final int ix=g;String title=groups.optString(g);LinearLayout tile=new LinearLayout(this);tile.setOrientation(1);tile.setGravity(Gravity.CENTER);LinearLayout.LayoutParams tp=new LinearLayout.LayoutParams(dp(78),-1);tp.rightMargin=dp(6);railRow.addView(tile,tp);tile.setBackground(fill(groupBg(g),12));tile.addView(glyph(groupGlyph(title),groupInk(g),23));TextView cap=txt(tile,title,11,groupInk(g),4);cap.setGravity(17);cap.setMaxLines(2);tap(tile,title+" श्रेणी",()->{find.setText("");opened.add(ix);render.accept("");View anchor=anchors.get(ix);if(anchor!=null)anchor.post(()->scroll.smoothScrollTo(0,dishes.getTop()+anchor.getTop()));});}
  render.accept("");watch(find,render);
 }
 void menuList(){
  label(body,"कैटरिंग मेन्यू",23,SLATE,true);if(!cat.optBoolean("menu"))txt(body,"नमूना मेन्यू · लाइव रेट नहीं मिले",12,RED,4);
  TextView total=txt(body,"",13,GREEN,5);selectionList(body,browseSelected,total);
  if(tabIndex==1){LinearLayout bar=new LinearLayout(this);bar.setOrientation(1);bar.setPadding(dp(12),dp(4),dp(12),dp(5));bar.setBackgroundColor(WHITE);shell.addView(bar,shell.getChildCount()-1,new LinearLayout.LayoutParams(-1,-2));action(bar,"अपना अनुमान बनाएं  →",true,()->{if(waiting){toast("लाइव जानकारी आ रही है");return;}begin(null,true);meals.get(0).ids.addAll(browseSelected);});}
 }
 String servicePhone(){return cat!=null?cat.optString("phone",""):"";}
 void dial(){String p=servicePhone();if(p.isEmpty())p="918810916070";open(new Intent(Intent.ACTION_DIAL,Uri.parse("tel:+"+p)));}
 void nativeHero(){
  FrameLayout hero=new FrameLayout(this);hero.setBackground(fill(RED,22));hero.setClipToOutline(true);put(body,hero,dp(154),4);
  ImageView img=new ImageView(this);img.setScaleType(ImageView.ScaleType.CENTER_CROP);hero.addView(img,-1,-1);
  try(InputStream in=getAssets().open("feast-mobile.webp")){img.setImageBitmap(BitmapFactory.decodeStream(in));}catch(Exception ignored){}
  LinearLayout words=new LinearLayout(this);words.setOrientation(1);words.setGravity(Gravity.BOTTOM);words.setPadding(dp(18),dp(12),dp(18),dp(16));words.setBackground(new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,new int[]{0xf02d0714,0x992d0714,0x002d0714}));hero.addView(words,-1,-1);
  label(words,"Mirzapur Catering",22,WHITE,true);label(words,"अपनी पार्टी प्लान करें",21,GOLD,true);txt(words,cat.optInt("minimum",50)+"+ मेहमान · अपनी जगह या वेन्यू",12,0xffffdfb3,3);
  TextView go=new TextView(this);go.setText("अपना मेन्यू बनाएं  →");go.setTextColor(RED);go.setTextSize(14);go.setTypeface(Typeface.DEFAULT_BOLD);go.setGravity(17);go.setBackground(fill(0xffffd778,14));LinearLayout.LayoutParams gp=new LinearLayout.LayoutParams(dp(172),dp(38));gp.topMargin=dp(8);words.addView(go,gp);tap(go,"अपना मेन्यू बनाएं",()->begin(null,true));
 }
 void localEstimates(){
  txt(body,"मेरे अनुमान",25,INK,8);txt(body,"केवल इस फोन पर सेव किए गए अनुमान। कन्फर्म बुकिंग नहीं।",14,MUTE,6);
  JSONArray list;try{list=new JSONArray(getSharedPreferences("estimates",0).getString("items","[]"));}catch(Exception e){list=new JSONArray();}
  if(list.length()==0){LinearLayout empty=box(body,WHITE,20,18);empty.setGravity(Gravity.CENTER);empty.addView(icon("list",RED,0xffffe7de,38,76));TextView heading=txt(empty,"अभी कोई अनुमान सेव नहीं है",18,INK,12);heading.setGravity(17);txt(empty,"अपना मेन्यू चुनें और अनुमान तैयार करें।",13,MUTE,5).setGravity(17);action(empty,"＋ नया अनुमान बनाएं",true,()->begin(null,true));}
  for(int i=list.length()-1;i>=0;i--){JSONObject a=list.optJSONObject(i);if(a==null)continue;LinearLayout card=box(body,WHITE,16,12);txt(card,a.optString("event"),19,INK,0);txt(card,"स्थानीय ड्राफ्ट",12,MUTE,2);txt(card,a.optString("venue")+" · "+a.optString("date")+" · "+a.optInt("guests")+" मेहमान",14,MUTE,4);txt(card,a.optString("total"),21,RED,5);}
  if(list.length()>0)action(body,"सेव किए अनुमान हटाएं",false,()->new AlertDialog.Builder(this).setMessage("इस फोन के सभी सेव अनुमान हटाएं?").setPositiveButton("हटाएं",(d,i)->{getSharedPreferences("estimates",0).edit().clear().apply();home();}).setNegativeButton("नहीं",null).show());
 }
 void saveEstimate(String total){try{SharedPreferences p=getSharedPreferences("estimates",0);JSONArray old=new JSONArray(p.getString("items","[]")),a=new JSONArray();for(int i=Math.max(0,old.length()-29);i<old.length();i++)a.put(old.get(i));a.put(new JSONObject().put("event",event).put("venue",v==null?"आपकी जगह":v.optString("name")).put("date",day).put("guests",guests).put("total",total));p.edit().putString("items",a.toString()).apply();toast("अनुमान इस फोन पर सेव हुआ");}catch(Exception e){toast("सेव नहीं हुआ");}}
 void profile(){
  txt(body,"मेरा प्रोफाइल",25,INK,8);LinearLayout help=box(body,WHITE,18,14);txt(help,"ग्राहक सहायता",19,INK,0);action(help,"ऐप अपडेट जाँचें • "+AppUpdates.version(this),false,()->AppUpdates.check(this,true));action(help,"कॉल करें",true,this::dial);action(help,"मेरी पसंद",false,()->{tabIndex=3;home();});

 }
 void home(){
  page(0,"Mirzapur");shell.removeViewAt(0);shell.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,new int[]{0xfffff9ef,0xfffffdf9,0xfffff2ec}));top();bottom();scroll.setVerticalScrollBarEnabled(false);
  if(tabIndex==1){menuList();offline();return;}if(tabIndex==5){localEstimates();return;}if(tabIndex==6){profile();return;}
  if(tabIndex==0){
   
   
   if(!cat.optString("status","").isEmpty()){TextView st=txt(body,waiting?"लाइव जानकारी लोड हो रही है…":"लाइव जानकारी नहीं मिली · फिर कोशिश करें",12,RED,6);tap(st,"लाइव जानकारी दोबारा लोड करें",this::load);}
   nativeHero();
   if(cat.optBoolean("cached")){txt(body,"ऑफलाइन • पिछले 7 दिनों में सेव रेट से केवल ड्राफ्ट",14,RED,6);action(body,"अपनी जगह के लिए ऑफलाइन अनुमान",true,()->begin(null,true));}
   if(!getSharedPreferences("estimates",0).getString("items","[]").equals("[]"))action(body,"मेरे सेव अनुमान  ›",false,()->{tabIndex=5;home();});
   txt(body,"कार्यक्रम चुनें",16,INK,10).setTypeface(Typeface.DEFAULT_BOLD);LinearLayout eventsRow=row(body,5);
   String[] choices={"Wedding","Birthday","Engagement","Other"},names={"शादी","जन्मदिन","सगाई","अन्य"},icons={"wedding","birthday","engagement","more"};
   for(int j=0;j<choices.length;j++){final int idx=j;LinearLayout item=col(eventsRow,j==0?0:6);item.setGravity(17);item.setPadding(dp(2),dp(8),dp(2),dp(5));int ink=new int[]{0xff9e123b,0xff8a4100,0xff006053,0xff234c92}[j];item.setBackground(fill(new int[]{0xffffdce3,0xffffe8b6,0xffd8f1e7,0xffdce8fa}[j],12));item.addView(glyph(icons[j],ink,25));txt(item,names[j],12,ink,3).setGravity(17);tap(item,choices[j],()->{if(waiting){toast("जानकारी लोड हो रही है");return;}begin(null,true);event=choices[idx];details();});}

  }
  LinearLayout heading=row(body,tabIndex==0?13:9);
  label(col(heading,0),tabIndex==3?"मेरी पसंद":tabIndex==4?"वेन्यू चुनें":tabIndex==2?"उपलब्धता":"गार्डन और हॉल",21,SLATE,true);
  if(tabIndex!=3){
   TextView select=new TextView(this);select.setText(chosenDay.isEmpty()?"तारीख चुनें":chosenDay.substring(8)+"/"+chosenDay.substring(5,7)+"/"+chosenDay.substring(0,4));select.setTextSize(14);select.setTypeface(Typeface.DEFAULT_BOLD);select.setTextColor(RED);select.setGravity(17);select.setPadding(dp(11),dp(8),dp(11),dp(8));select.setBackground(fill(0xfff9e8e6,14));heading.addView(select,-2,-2);tap(select,"तारीख चुनें",this::pickDay);
  }
  JSONArray a=arr(cat,"venues");int shown=0;
  for(int i=0;i<a.length();i++){JSONObject u=a.optJSONObject(i);if(tabIndex==3&&!getSharedPreferences("favourites",0).getBoolean(u.optString("id"),false))continue;venueRow(u);shown++;}
  if(shown==0)txt(body,tabIndex==3?"वेन्यू पर दिल दबाएँ। आपकी पसंद यहाँ दिखेगी।":"अभी कोई वेन्यू नहीं मिला।",16,GREY,20);
  offline();
 } void image(ImageView im,String url){image(im,url,()->{});}
 void image(ImageView im,String url,Runnable loaded){
  if(url.isEmpty())return;int token=epoch;
  pool.execute(()->{try{
   byte[] bytes;
   if(url.startsWith("data:image/"))bytes=android.util.Base64.decode(url.substring(url.indexOf(',')+1),0);
   else{if(!url.startsWith("https://"))return;HttpURLConnection h=(HttpURLConnection)new URL(url).openConnection();h.setConnectTimeout(6000);h.setReadTimeout(6000);h.setInstanceFollowRedirects(false);
    try(InputStream in=h.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] buf=new byte[8192];int k;while((k=in.read(buf))>0){out.write(buf,0,k);if(out.size()>5000000)return;}bytes=out.toByteArray();}finally{h.disconnect();}}
   BitmapFactory.Options p=new BitmapFactory.Options();p.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(bytes,0,bytes.length,p);p.inJustDecodeBounds=false;p.inSampleSize=1;while(Math.max(p.outWidth,p.outHeight)/p.inSampleSize>1400)p.inSampleSize*=2;
   Bitmap b=BitmapFactory.decodeByteArray(bytes,0,bytes.length,p);if(b!=null)runOnUiThread(()->{if(token==epoch){im.setImageBitmap(b);im.setVisibility(0);loaded.run();}});
  }catch(Exception ignored){}});
 }

 boolean prefilled=false;
 void prefillTeamQuote(){
  Intent q=getIntent();if(prefilled||!q.getBooleanExtra("team_quote",false)||!q.getBooleanExtra("prefill",false))return;prefilled=true;
  String requested=q.getStringExtra("venueId");JSONObject venue=null;if(requested!=null&&!requested.isEmpty()){JSONArray list=arr(cat,"venues");for(int i=0;i<list.length();i++){JSONObject item=list.optJSONObject(i);if(item!=null&&requested.equals(item.optString("id")))venue=item;}if(venue==null){toast("वेन्यू अभी उपलब्ध नहीं है");return;}}
  begin(venue,q.getBooleanExtra("food",true));String d=q.getStringExtra("date");if(d!=null&&d.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}"))day=d;String e=q.getStringExtra("event");if(e!=null&&!e.isEmpty())event=e;guests=q.getIntExtra("guests",100);name=q.getStringExtra("name");mobile=q.getStringExtra("mobile");address=q.getStringExtra("address");if(name==null)name="";if(mobile==null)mobile="";if(address==null)address="";
  String menu=q.getStringExtra("menu");if(menu!=null){Set<String> names=new HashSet<>(Arrays.asList(menu.split("\\r?\\n")));JSONArray items=arr(cat,"items");for(int i=0;i<items.length();i++){JSONObject item=items.optJSONObject(i);if(item!=null&&names.contains(item.optString("name")))meals.get(0).ids.add(item.optInt("i"));}}
  details();
 }
 void begin(JSONObject venue,boolean catering){
  if(waiting){toast("जानकारी आ रही है। कुछ सेकंड में फिर चुनें।");return;}
  alternatives.saved.clear();v=venue;food=catering;extra.clear();meals.clear();meals.add(new Meal());level=meal=0;day=chosenDay.isEmpty()?today():chosenDay;guests=100;event=arr(v==null?cat:v,"events").optString(0,"Other");details();
 }
 void choose(String title,String[] options,java.util.function.IntConsumer f){new AlertDialog.Builder(this).setTitle(title).setItems(options,(d,i)->f.accept(i)).show();}
 void details(){
  page(1,"कार्यक्रम की जानकारी");info=null;
  txt(body,"1 / 3    कार्यक्रम    ›    मेन्यू    ›    अनुमान",13,RED,6);
  txt(body,v==null?"आपकी जगह पर कैटरिंग":v.optString("name"),22,INK,9);
  if(v==null)watch(field(body,"कार्यक्रम का पता",address,false),s->address=s);
  String[] options=strings(arr(v==null?cat:v,"events"));
  action(body,event+"   ▾",false,()->choose("कार्यक्रम",options,i->{event=options[i];extra.clear();details();}));
  action(body,pretty()+"   ·   बुकिंग कैलेंडर",false,()->new BookingCalendar(this,id(),v==null?"कार्यक्रम की तारीख":titleOf(v),day,false,(d,b)->{day=d;details();}).show());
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
   if(info==null||day.compareTo(today())<0||info.optBoolean("busy")||v!=null&&!info.optBoolean("known")){toast("तारीख और उपलब्धता जाँचें");return;}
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
  txt(body,"2 / 3    अपना मेन्यू चुनें",13,RED,4);
  if(!cat.optBoolean("menu"))txt(body,"नमूना मेन्यू · लाइव रेट नहीं मिले",15,RED,4);
  if(meals.size()>1){String[] labels=new String[meals.size()];for(int i=0;i<labels.length;i++)labels[i]=(i+1)+" · "+types[meals.get(i).type]+"  ("+meals.get(i).ids.size()+")";
   action(body,"भोजन बदलें  ·  "+labels[meal],false,()->choose("भोजन",labels,i->{meal=i;menu();}));}
  LinearLayout top=box(body,WHITE,8,5);LinearLayout mealBar=row(top,0);
  action(col(mealBar,0),types[m.type]+"   ▾",false,()->choose("भोजन का समय",types,i->{m.type=i;m.start=from[i];m.end=to[i];menu();}));
  action(col(mealBar,5),m.start+" – "+m.end,false,()->choose("समय",new String[]{"शुरू","समाप्त"},i->time(m,i==1)));
  watch(field(top,"इस भोजन के मेहमान",String.valueOf(m.n==0?guests:m.n),true),s->m.n=s.isEmpty()?-1:num(s));
  TextView selected=txt(body,"",14,GREEN,7);
  selectionList(body,m.ids,selected);
  action(body,"चुना मेन्यू देखें",false,()->{JSONArray items=arr(cat,"items");ArrayList<String> names=new ArrayList<>();for(int i=0;i<items.length();i++){JSONObject item=items.optJSONObject(i);if(m.ids.contains(item.optInt("i")))names.add(item.optString("name"));}new AlertDialog.Builder(this).setTitle("चुने गए व्यंजन").setMessage(names.isEmpty()?"अभी कोई व्यंजन नहीं चुना":TextUtils.join("\n",names)).setPositiveButton("ठीक है",null).show();});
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
 final Quotes alternatives=new Quotes(this);
 void quote(){
  String p=payload();query("preview("+p+")",a->{
   if(a.has("error")){toast(a.optString("error"));return;}
   page(3,"आपका अनुमान");LinearLayout card=box(body,RED,12,5);
   String value=a.optLong("total")>0?money(a.optLong("total")):"रेट की पुष्टि बाकी";
   txt(card,"3 / 3    कुल अनुमानित खर्च",15,GOLD,0);txt(card,value,23,WHITE,2);
   String desc=event+"  ·  "+pretty()+"\n"+(v==null?address:v.optString("name")+" · पूरा दिन")+"\n"+guests+" मेहमान\n"+name+"  ·  "+mobile;
   txt(box(body,WHITE,15,12),desc,15,INK,0);String lines=TextUtils.join("\n",strings(arr(a,"lines")));
   LinearLayout choices=box(body,WHITE,10,8);
   for(String line:strings(arr(a,"lines"))){
    int split=line.indexOf(" — ");
    if(split>0){
     String group=line.substring(0,split),items=line.substring(split+3);
     TextView h=txt(choices,group+"   ·   "+items.split(",").length+"   ＋",14,RED,3);
     h.setMinHeight(dp(40));h.setGravity(16);h.setTypeface(Typeface.DEFAULT_BOLD);
     TextView sub=txt(choices,items,14,INK,2);sub.setVisibility(8);
     h.setOnClickListener(x->{boolean hide=sub.getVisibility()==0;sub.setVisibility(hide?8:0);h.setText(group+"   ·   "+items.split(",").length+(hide?"   ＋":"   −"));});
    }else{
     String s=line.replace("Service Staff (Waiters)","वेटर").replace("Crockery","क्रॉकरी").replace("Guests","मेहमान").replace("Buffet Setup","बुफे").replace("Live Chaat Counter","चाट काउंटर").replace("Live Tandoor Counter","तंदूर").replace("Dinner","रात्रि भोज").replace("Lunch","दोपहर का भोजन").replace("Breakfast","नाश्ता").replace("guests","मेहमान");
     txt(choices,s,14,line.contains("·")?RED:INK,5);
    }
   }
   String note="यह केवल अनुरोध है। बुकिंग की पुष्टि टीम करेगी।"+(v!=null?"\nजनरेटर ₹1,000 प्रति घंटा, उपयोग के अनुसार अलग।":"");
   if(cat.optBoolean("cached"))txt(body,"ऑफलाइन अनुमान • ताजा रेट और तारीख की पुष्टि बाकी है।",16,RED,8);
   alternatives.display(p,desc,a);
   txt(body,note,14,MUTE,14);
   String msg=(cat.optBoolean("cached")?"ऑफलाइन अनुमान • रेट की पुष्टि बाकी\n":"")+"Mirzapur Catering & Events\nबुकिंग अनुरोध\n"+desc+"\n"+lines+"\nअनुमान: "+value+"\n"+note;
   if(!cat.optBoolean("cached")&&a.optLong("total")>0&&getIntent().getBooleanExtra("team_quote",false)){foot("इस अनुमान को बुकिंग में लें",()->{Intent result=new Intent();result.putExtra("venueId",id());result.putExtra("event",event);result.putExtra("date",day);result.putExtra("guests",guests);result.putExtra("name",name);result.putExtra("mobile",mobile);result.putExtra("address",address);result.putExtra("food",food);result.putExtra("menu",lines);result.putExtra("total",a.optLong("total"));result.putExtra("catering",a.optLong("catering"));result.putExtra("quoteSnapshot",a.toString());setResult(RESULT_OK,result);finish();});return;}
   LinearLayout quick=row(body,5);if(a.optLong("total")>0)action(col(quick,0),"सेव",false,()->saveEstimate((cat.optBoolean("cached")?"ऑफलाइन • ":"")+value));
   if(a.optLong("total")>0)action(col(quick,4),"शेयर",false,()->open(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,msg),"शेयर करें")));
   if(a.optLong("total")>0)action(col(quick,4),"PDF",false,()->printEstimate(msg));
   action(col(quick,4),"याद रखें",false,()->{Calendar d=date();d.add(5,-1);if(d.getTimeInMillis()<System.currentTimeMillis())d=date();open(new Intent(Intent.ACTION_INSERT,CalendarContract.Events.CONTENT_URI).putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME,d.getTimeInMillis()).putExtra(CalendarContract.Events.TITLE,event+" · "+pretty()+" की बुकिंग जाँचें"));});
   if(a.optBoolean("canSend")&&!cat.optBoolean("cached"))foot("WhatsApp पर अनुरोध भेजें",()->{if(day.compareTo(today())<0){toast("नई तारीख चुनें");return;}engine.evaluateJavascript("void verify("+p+")",null);check(0,a.optString("phone"),msg);});
   else action(body,"उपलब्धता के लिए कॉल करें",true,this::dial);
  });
 }
 void printEstimate(String value){
  WebView pdf=new WebView(this);pdf.getSettings().setAllowFileAccess(false);
  pdf.setWebViewClient(new WebViewClient(){boolean started;
   public void onPageFinished(WebView w,String url){if(started||isFinishing()||isDestroyed())return;started=true;
    ((PrintManager)getSystemService(PRINT_SERVICE)).print("Mirzapur Estimate",w.createPrintDocumentAdapter("Mirzapur Estimate"),new PrintAttributes.Builder().build());}
  });
  pdf.loadDataWithBaseURL(null,"<meta charset='utf-8'><style>body{font:15px/1.6 sans-serif;padding:25px;color:#342628;white-space:pre-wrap;overflow-wrap:anywhere}h2{color:#971b35;border-bottom:2px solid #daa65d}</style><h2>कैटरिंग अनुमान</h2>"+TextUtils.htmlEncode(value),"text/html","UTF-8",null);
 }
 void check(int n,String phone,String msg){int token=epoch;root.postDelayed(()->{if(epoch!=token)return;query("window.checked||{}",a->{if(a.optBoolean("ok"))open(new Intent(Intent.ACTION_VIEW,Uri.parse("https://wa.me/"+phone+"?text="+Uri.encode(msg))));else if(a.has("error")||n>65)toast(a.optString("error","इंटरनेट जाँचें"));else check(n+1,phone,msg);});},250);}
 void open(Intent i){try{startActivity(i);}catch(Exception e){toast("इस काम के लिए ऐप नहीं मिला");}}


 void staff(){if(getIntent().getBooleanExtra("team_quote",false)){toast("अनुमान बनाकर टीम बुकिंग पर वापस जाएँ");return;}startActivity(new Intent(this,TeamActivity.class));}

 void leave(){
  if(web!=null){shell.removeView(web);web.stopLoading();web.destroy();web=null;}
  name=mobile=address="";meals.clear();extra.clear();if(cat==null||waiting)load();else home();
 }
 @Override public void onBackPressed(){
  if(screen==0&&tabIndex!=0){tabIndex=0;home();return;}
  if(screen==4&&web!=null&&web.canGoBack()){web.goBack();return;}
  if(screen==3&&food)menu();else if(screen==3||screen==2||screen==5)details();else if(screen!=0)leave();else super.onBackPressed();
 }
 @Override protected void onDestroy(){epoch++;pool.shutdownNow();if(engine!=null)engine.destroy();if(web!=null){shell.removeView(web);web.destroy();}super.onDestroy();}
}



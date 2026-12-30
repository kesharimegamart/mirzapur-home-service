package com.mirzapur.catering;

import android.app.*;
import android.content.*;
import android.content.res.ColorStateList;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.net.Uri;
import android.os.*;
import android.print.*;
import android.graphics.pdf.PdfDocument;
import android.text.InputType;
import android.view.*;
import android.widget.*;
import android.webkit.*;
import org.json.*;
import com.google.android.gms.tasks.*;
import com.google.firebase.auth.*;
import com.google.firebase.firestore.*;
import java.io.*;
import java.text.*;
import java.util.*;
import java.util.concurrent.*;

public final class TeamActivity extends Activity {
 final int RED=0xff971b35,INK=0xff262024,MUTE=0xff74676b,BG=0xfffff9f2,WHITE=0xffffffff;
 final Desk desk=new Desk(this);
 DocumentSnapshot repeat;int quoteCount;
 void unlock(){
  android.app.KeyguardManager lock=(android.app.KeyguardManager)getSystemService(KEYGUARD_SERVICE);
  if(lock==null||!lock.isDeviceSecure()){expire("फोन लॉक सेट करने के बाद लॉगिन करें।");return;}
  Intent i=lock.createConfirmDeviceCredentialIntent("Mirzapur Catering","टीम पैनल खोलें");
  if(i!=null)startActivityForResult(i,826);else expire("दोबारा लॉगिन करें।");
 }
 @Override public void onRequestPermissionsResult(int code,String[] p,int[] grants){super.onRequestPermissionsResult(code,p,grants);if(code==824&&grants.length>0&&grants[0]==0)desk.enable();}
 final Ops ops=new Ops(this);
 final PartyBoard prep=new PartyBoard(this);
 String currentPage=""; OwnerTools tools;
 FirebaseAuth auth; FirebaseFirestore db; FirebaseUser user; boolean owner=false,canConfirm=false; String memberName="",role="";
 Duty duty=new Duty(this);
 long login; ListenerRegistration deviceWatch,roleWatch; LinearLayout root,main,nav; ScrollView scroll; TextView status; int epoch=0; boolean busy;
 final ExecutorService worker=Executors.newSingleThreadExecutor();
 final ArrayList<DocumentSnapshot> bookings=new ArrayList<>(),venues=new ArrayList<>();
 java.util.function.Consumer<Intent> applyQuote;
 JSONObject bookingCatalogue; WebView rateEngine;
 interface Work<T>{T run() throws Exception;} interface Done<T>{void run(T x);}
 int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
 GradientDrawable bg(int color,int r){GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(dp(r));return d;}
 String money(long n){return "₹"+NumberFormat.getIntegerInstance(new Locale("en","IN")).format(n);}
 String today(){SimpleDateFormat f=new SimpleDateFormat("yyyy-MM-dd",Locale.US);f.setTimeZone(TimeZone.getTimeZone("Asia/Kolkata"));return f.format(new Date());}
 List<String> daysOf(String first,int count)throws Exception{SimpleDateFormat f=new SimpleDateFormat("yyyy-MM-dd",Locale.US);f.setTimeZone(TimeZone.getTimeZone("Asia/Kolkata"));f.setLenient(false);Date d=f.parse(first);if(d==null||!f.format(d).equals(first)||count<1||count>5)throw new IllegalArgumentException("तारीख जाँचें");Calendar c=Calendar.getInstance(f.getTimeZone());c.setTime(d);List<String> a=new ArrayList<>();for(int n=0;n<count;n++){a.add(f.format(c.getTime()));c.add(Calendar.DATE,1);}return a;}
 String now(){SimpleDateFormat f=new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",Locale.US);f.setTimeZone(TimeZone.getTimeZone("UTC"));return f.format(new Date());}
 String str(DocumentSnapshot d,String k){String s=d.getString(k);return s==null?"":s;}
 long num(DocumentSnapshot d,String k){Long n=d.getLong(k);return n==null?0:n;}
 long parse(EditText e){try{return Long.parseLong(e.getText().toString().trim());}catch(Exception x){return -1;}}
 String value(EditText e){return e.getText().toString().trim();}
 boolean validPhone(String s){return s.matches("[6-9][0-9]{9}");}
 String identity(String raw){String s=raw.trim().toLowerCase(Locale.ROOT),p=s.replaceAll("[\\s()-]","").replaceFirst("^\\+91(?=[6-9][0-9]{9}$)","");return validPhone(p)?p+"@agent.mhs.invalid":s;}
 <T>T await(Task<T> t)throws Exception{return Tasks.await(t,25,TimeUnit.SECONDS);}
 Map<String,Object> map(Object... a){Map<String,Object> m=new HashMap<>();for(int i=0;i<a.length;i+=2)m.put((String)a[i],a[i+1]);return m;}
 @Override public void onResume(){super.onResume();AppUpdates.check(this,false);}
 @Override public void onCreate(Bundle b){super.onCreate(b);Catalogue.init();auth=FirebaseAuth.getInstance();db=FirebaseFirestore.getInstance();getWindow().setStatusBarColor(BG);getWindow().getDecorView().setSystemUiVisibility(8192);loginPage("");if(auth.getCurrentUser()!=null){if(getSharedPreferences("prefs17",0).getBoolean("lock-"+auth.getCurrentUser().getUid(),false))unlock();else connect(null,null,false);}}
 void page(String title,boolean signed){prep.stop();ops.stop();homeMetrics=homeWork=homeWallet=null;duty.banner=null;
  applyQuote=null;currentPage=title;epoch++;root=new LinearLayout(this);root.setOrientation(1);root.setBackgroundColor(BG);root.setOnApplyWindowInsetsListener((v,w)->{v.setPadding(w.getSystemWindowInsetLeft(),w.getSystemWindowInsetTop(),w.getSystemWindowInsetRight(),w.getSystemWindowInsetBottom());return w;});setContentView(root);
  LinearLayout top=new LinearLayout(this);top.setGravity(Gravity.CENTER_VERTICAL);top.setPadding(dp(14),dp(8),dp(14),dp(8));if(signed)top.setBackground(new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,new int[]{0xff64142b,0xffa92040}));else top.setBackgroundColor(WHITE);root.addView(top,new LinearLayout.LayoutParams(-1,dp(55)));
  TextView back=text(top,"‹",30,signed?WHITE:RED,true);back.setContentDescription("वापस");back.setOnClickListener(v->onBackPressed());back.setPadding(dp(6),0,dp(14),0);
  TextView titleView=text(top,title,19,signed?WHITE:INK,true);titleView.setLayoutParams(new LinearLayout.LayoutParams(0,-2,1));
  if(signed){
   TextView bell=text(top,"🔔",20,WHITE,true);bell.setContentDescription("सूचनाएँ");bell.setGravity(17);bell.setLayoutParams(new LinearLayout.LayoutParams(dp(42),dp(44)));bell.setOnClickListener(v->{if(!busy)notifications();});
   TextView profile=text(top,"प्रोफाइल",12,WHITE,true);profile.setPadding(dp(8),dp(10),dp(4),dp(10));profile.setOnClickListener(v->{if(!busy)more();});
  }
  scroll=new ScrollView(this);root.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));main=new LinearLayout(this);main.setOrientation(1);main.setPadding(dp(13),dp(6),dp(13),dp(20));scroll.addView(main);
  status=text(main,"",14,RED,false);status.setVisibility(View.GONE);
  if(signed){nav=new LinearLayout(this);nav.setBackgroundColor(WHITE);nav.setPadding(dp(4),dp(5),dp(4),dp(5));root.addView(nav,new LinearLayout.LayoutParams(-1,dp(61)));
   String[] labels={"⌂\nडैशबोर्ड","＋\nनई बुकिंग","▤\nरिकॉर्ड","▦\nकैलेंडर","⋯\nअधिक"};
   Runnable[] actions={this::dashboard,this::newBooking,this::records,this::calendar,this::more};
   for(int i=0;i<labels.length;i++){final Runnable action=actions[i];boolean active=(i==0&&title.contains("डैशबोर्ड"))||(i==1&&title.contains("नई बुकिंग"))||(i==2&&title.contains("रिकॉर्ड"))||(i==3&&title.contains("उपलब्धता"))||(i==4&&title.contains("प्रबंधन"));TextView t=text(nav,labels[i],11,active?RED:MUTE,true);t.setGravity(Gravity.CENTER);if(active)t.setBackground(bg(0xfff8e7eb,12));t.setLayoutParams(new LinearLayout.LayoutParams(0,-1,1));t.setOnClickListener(v->{if(!busy)action.run();});}
  }
 }
 void bookingProblem(String message){line(message);new AlertDialog.Builder(this).setTitle("बुकिंग सेव नहीं हुई").setMessage("• "+message).setPositiveButton("ठीक करें",null).show();}
 void line(String message){status.setVisibility(View.VISIBLE);status.setText(message);}
 TextView text(LinearLayout l,String s,int size,int color,boolean bold){TextView t=new TextView(this);t.setText(s);t.setTextSize(size>19?size-4:size>=15?size-1:size);t.setTextColor(color);t.setTypeface(Typeface.DEFAULT,bold?1:0);t.setPadding(0,dp(3),0,dp(3));l.addView(t);return t;}
 LinearLayout card(LinearLayout l){LinearLayout c=new LinearLayout(this);c.setOrientation(1);c.setPadding(dp(11),dp(9),dp(11),dp(9));GradientDrawable panel=bg(WHITE,14);panel.setStroke(dp(1),0xffefdfd5);c.setBackground(panel);LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.topMargin=dp(8);l.addView(c,p);return c;}
 TextView button(LinearLayout l,String s,Runnable action,boolean primary){TextView v=text(l,s,14,primary?WHITE:RED,true);v.setGravity(Gravity.CENTER);v.setBackground(new RippleDrawable(ColorStateList.valueOf(0x309a1935),bg(primary?RED:0xfff7e6e9,13),null));v.setFocusable(true);LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,dp(43));p.topMargin=dp(5);v.setLayoutParams(p);v.setOnClickListener(w->{if(!busy)action.run();});return v;}
 EditText input(LinearLayout l,String label,String value,int kind){text(l,label,14,MUTE,true);EditText t=new EditText(this);t.setTextSize(14);t.setTextColor(INK);t.setInputType(kind);t.setText(value);GradientDrawable border=bg(0xfffff8f4,12);border.setStroke(dp(1),0xffe7d0cf);t.setBackground(border);t.setPadding(dp(12),dp(9),dp(12),dp(9));LinearLayout.LayoutParams field=new LinearLayout.LayoutParams(-1,dp(45));field.bottomMargin=dp(5);l.addView(t,field);return t;}
 Spinner select(LinearLayout l,String label,String[] options){text(l,label,14,MUTE,true);Spinner s=new Spinner(this);ArrayAdapter<String> a=new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,options);s.setAdapter(a);GradientDrawable selectBg=bg(WHITE,10);selectBg.setStroke(dp(1),0xffe3d9d6);s.setBackground(selectBg);s.setPadding(dp(9),0,dp(8),0);LinearLayout.LayoutParams sp=new LinearLayout.LayoutParams(-1,dp(47));sp.bottomMargin=dp(8);l.addView(s,sp);return s;}
 void launch(Intent i){try{startActivity(i);}catch(Exception e){line("इस काम के लिए ऐप उपलब्ध नहीं है।");}}
 String friendly(Exception e){for(Throwable cause=e;cause!=null;cause=cause.getCause()){if(cause instanceof IllegalArgumentException&&cause.getMessage()!=null)return cause.getMessage();if(cause instanceof FirebaseFirestoreException&&cause.getMessage()!=null&&cause.getMessage().contains("बुकिंग उपलब्ध नहीं"))return cause.getMessage();}for(Throwable cause=e;cause!=null;cause=cause.getCause()){
 if(cause instanceof FirebaseAuthException)return "लॉगिन नहीं हुआ · "+((FirebaseAuthException)cause).getErrorCode();
 if(cause instanceof TimeoutException)return "समय समाप्त हुआ। रिकॉर्ड जाँचकर फिर प्रयास करें।";
 if(cause instanceof com.google.firebase.FirebaseNetworkException)return "नेटवर्क से कनेक्शन नहीं हुआ। ब्राउज़र में लॉगिन करें।";
 if(cause instanceof FirebaseFirestoreException&&((FirebaseFirestoreException)cause).getCode()==FirebaseFirestoreException.Code.PERMISSION_DENIED)return "सर्वर ने अनुमति नहीं दी (PERMISSION_DENIED)। Owner का लॉगिन, Agent की Confirm अनुमति और सुरक्षा सत्यापन जाँचें।";
 }Throwable t=e;while(t.getCause()!=null)t=t.getCause();if(t instanceof FirebaseFirestoreException){FirebaseFirestoreException.Code c=((FirebaseFirestoreException)t).getCode();if(c==FirebaseFirestoreException.Code.PERMISSION_DENIED)return "अनुमति या App Check सत्यापन नहीं हुआ। दोबारा लॉगिन करें।";if(c==FirebaseFirestoreException.Code.ABORTED)return "तारीख पहले से बुक हो सकती है या रिकॉर्ड बदल गया है। फिर जाँचें।";if(c==FirebaseFirestoreException.Code.UNAVAILABLE)return "लाइव डेटा उपलब्ध नहीं है। इंटरनेट जाँचें।";}if(t instanceof FirebaseAuthException)return "मोबाइल / ईमेल और पासवर्ड जाँचें।";if(t instanceof IllegalArgumentException)return t.getMessage();return "लाइव सिस्टम से कनेक्शन पूरा नहीं हुआ। फिर प्रयास करें।";}
 <T>void run(String note,Work<T> task,Done<T> done){if(busy)return;busy=true;line(note);final int token=epoch;worker.execute(()->{try{T x=task.run();runOnUiThread(()->{busy=false;if(!isDestroyed()&&token==epoch)done.run(x);});}catch(Exception e){runOnUiThread(()->{busy=false;if(!isDestroyed()&&token==epoch){String why=friendly(e);if(note.equals("बुकिंग सुरक्षित कर रहे हैं…"))bookingProblem(why);else line(why);}});}});}
 void loginPage(String message){page("टीम लॉगिन",false);if(!message.isEmpty())line(message);text(main,"Mirzapur Catering & Events",23,RED,true);text(main,"Admin और Agent",16,MUTE,false);LinearLayout c=card(main);EditText id=input(c,"मोबाइल / ईमेल","",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS),pw=input(c,"पासवर्ड","",129);button(c,"सुरक्षित लॉगिन",()->{if(value(id).isEmpty()||value(pw).isEmpty()){line("मोबाइल और पासवर्ड भरें");return;}String i=identity(value(id)),p=pw.getText().toString();pw.setText("");connect(i,p,true);},true);button(main,"ब्राउज़र में लॉगिन करें ↗",()->launch(new Intent(Intent.ACTION_VIEW,Uri.parse("https://gomirzapurhomeservice.com/event-admin.html"))),false);}
 void connect(String id,String password,boolean fresh){
  run("खाता और सुरक्षा जाँच रहे हैं…",()->{
   try{await(com.google.firebase.appcheck.FirebaseAppCheck.getInstance().getAppCheckToken(false));}catch(Exception failure){throw new IllegalArgumentException("सुरक्षा सत्यापन विफल। Google Play Services अपडेट करें और इंटरनेट जाँचें। फिर सुरक्षित लॉगिन करें।");}
   FirebaseUser u=fresh?await(auth.signInWithEmailAndPassword(id,password)).getUser():auth.getCurrentUser();
   try{
    if(u==null)throw new IllegalArgumentException("फिर लॉगिन करें।");
    Object claim=await(u.getIdToken(false)).getClaims().get("auth_time");if(!(claim instanceof Number))throw new IllegalArgumentException("फिर लॉगिन करें।");long stamp=((Number)claim).longValue();
    DocumentSnapshot admin=await(db.collection("admins").document(u.getUid()).get(Source.SERVER)),member=await(db.collection("eventTeam").document(u.getUid()).get(Source.SERVER));
    boolean isOwner=Boolean.TRUE.equals(admin.getBoolean("active"));String r=str(member,"role");
    if(!isOwner&&(!Boolean.TRUE.equals(member.getBoolean("active"))||!Arrays.asList("manager","staff").contains(r)||!Objects.equals(u.getEmail(),member.getString("email"))))throw new IllegalArgumentException("यह खाता अधिकृत नहीं है।");
    DocumentReference session=db.collection("eventSessions").document(u.getUid());if(fresh)await(session.set(map("login",stamp)));
    if(num(await(session.get(Source.SERVER)),"login")!=stamp)throw new IllegalArgumentException("दूसरे मोबाइल में लॉगिन सक्रिय है। फिर लॉगिन करें।");
    user=u;owner=isOwner;login=stamp;role=owner?"owner":r;memberName=owner?"Owner Admin":str(member,"name");canConfirm=owner||Boolean.TRUE.equals(member.getBoolean("canConfirm"));return true;
   }catch(Exception e){auth.signOut();user=null;throw e;}
  },x->{watch();dashboard();});
 }
 void watch(){duty.start();if(deviceWatch!=null)deviceWatch.remove();if(roleWatch!=null)roleWatch.remove();String uid=user.getUid();deviceWatch=db.collection("eventSessions").document(uid).addSnapshotListener(MetadataChanges.INCLUDE,(s,e)->{if(e!=null||(s!=null&&!s.getMetadata().isFromCache()&&!s.getMetadata().hasPendingWrites()&&num(s,"login")!=login))expire("सेशन समाप्त हुआ। फिर लॉगिन करें।");});
  roleWatch=db.collection(owner?"admins":"eventTeam").document(uid).addSnapshotListener(MetadataChanges.INCLUDE,(s,e)->{if(e!=null||(s!=null&&!s.getMetadata().isFromCache()&&!Boolean.TRUE.equals(s.getBoolean("active"))))expire("खाता सक्रिय नहीं है।");else if(!owner&&s!=null&&!s.getMetadata().isFromCache())canConfirm=Boolean.TRUE.equals(s.getBoolean("canConfirm"));});
 }
 void expire(String message){duty.stop();lastDetail=null;detailOrigin="";repeat=null;if(user!=null)Alerts.cancel(this,user.getUid());if(deviceWatch!=null)deviceWatch.remove();if(roleWatch!=null)roleWatch.remove();deviceWatch=roleWatch=null;auth.signOut();user=null;owner=false;tools=null;bookings.clear();venues.clear();ops.rows.clear();ops.boards.clear();ops.briefs.clear();ops.closed.clear();ops.ready=false;busy=false;loginPage(message);}
 void requireSession()throws Exception{FirebaseUser u=auth.getCurrentUser();if(u==null||user==null||!u.getUid().equals(user.getUid())||num(await(db.collection("eventSessions").document(u.getUid()).get(Source.SERVER)),"login")!=login)throw new IllegalArgumentException("सेशन समाप्त हुआ। फिर लॉगिन करें।");}
 void fetch()throws Exception{requireSession();Query q=owner?db.collection("eventBookings"):db.collection("eventStaffBookings");List<DocumentSnapshot> b=new ArrayList<>(await(q.get(Source.SERVER)).getDocuments());List<DocumentSnapshot> v=new ArrayList<>(await(db.collection("eventVenues").whereEqualTo("active",true).get(Source.SERVER)).getDocuments());if(owner){Map<String,DocumentSnapshot> copies=new HashMap<>();for(DocumentSnapshot c:await(db.collection("eventStaffBookings").get(Source.SERVER)).getDocuments())copies.put(c.getId(),c);for(DocumentSnapshot row:b){DocumentSnapshot c=copies.get(row.getId());if(c!=null&&java.util.Objects.equals(c.get("updatedAt"),row.get("updatedAt"))&&num(c,"advance")==num(row,"advance"))continue;Map<String,Object> clean=new HashMap<>(row.getData());for(String k:new String[]{"cost","history","original"})clean.remove(k);await(db.collection("eventStaffBookings").document(row.getId()).set(clean));}}bookings.clear();bookings.addAll(b);venues.clear();venues.addAll(v);try{ops.refresh();}catch(Exception opsError){android.util.Log.w("MHS","Party data refresh pending");}
 if(user!=null){String account=user.getUid();SharedPreferences.Editor debt=getSharedPreferences("debt-"+account,0).edit().clear();for(DocumentSnapshot item:b)if(desk.active(item)&&desk.debt(item)>0&&!str(item,"dueDate").isEmpty())debt.putString(item.getId(),str(item,"dueDate"));debt.apply();if(owner)desk.capture(account,b);}
 }
 LinearLayout homeMetrics,homeWork,homeWallet;
 void logoutTeam(){expire("लॉगआउट हो गया।");startActivity(new Intent(this,Main.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TASK));finish();}
 void notifications(){
  String id=user.getUid(),key="notify-"+id;
  boolean on=Duty.enabled(this,id);
  String label=(on?duty.state:"सूचनाएँ बंद हैं")+"\n\n"+DutyVoice.status(this);
  AlertDialog.Builder dlg=new AlertDialog.Builder(this).setTitle("काम की सूचनाएँ").setMessage(label).setNegativeButton("बंद करें",null);
  if(on)dlg.setPositiveButton("बंद करें",(d,i)->{getSharedPreferences("prefs17",0).edit().remove(key).apply();Alerts.cancel(this,id);duty.opt(false);duty.state="सूचनाएँ बंद हैं";})
    .setNeutralButton("आवाज़ जाँचें",(d,i)->{duty.binding=false;duty.opt(true);DutyVoice.test(this,msg->Toast.makeText(this,msg,Toast.LENGTH_LONG).show());});
  else dlg.setPositiveButton("चालू करें",(d,i)->{if(Build.VERSION.SDK_INT>=33&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0)requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},824);else desk.enable();});
  dlg.show();
 }
 boolean currentParty(DocumentSnapshot b){
  String st=str(b,"status");if("cancelled".equals(st)||"completed".equals(st)||ops.closed.contains(b.getId()))return false;
  Object days=b.get("days");String end=days instanceof List&&!((List<?>)days).isEmpty()?String.valueOf(((List<?>)days).get(((List<?>)days).size()-1)):str(b,"date");return end.compareTo(today())>=0;
 }
 void spendingShortcut(){
  ArrayList<DocumentSnapshot> candidates=new ArrayList<>();
  for(DocumentSnapshot b:bookings)if(!"cancelled".equals(str(b,"status"))&&!ops.closed.contains(b.getId())&&(owner||ops.hasMine(b)))candidates.add(b);
  if(candidates.isEmpty()){line("अभी खर्च जोड़ने के लिए कोई संबंधित पार्टी नहीं है।");return;}
  candidates.sort(Comparator.comparing(b->str(b,"date")));
  java.util.function.Consumer<DocumentSnapshot> pick=b->{if(owner)ops.entry(b,null,"खर्च");else ops.book(b,null);};
  if(candidates.size()==1){pick.accept(candidates.get(0));return;}
  String[] labels=new String[candidates.size()];for(int i=0;i<labels.length;i++)labels[i]=str(candidates.get(i),"venueName")+" · "+indian(str(candidates.get(i),"date"));
  new AlertDialog.Builder(this).setTitle("पार्टी चुनें").setItems(labels,(d,i)->pick.accept(candidates.get(i))).show();
 }
 void dashboard(){lastDetail=null;detailOrigin="";
  if(user==null){loginPage("");return;}page("टीम डैशबोर्ड",true);
  LinearLayout greet=card(main);greet.setBackground(new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,new int[]{0xff641429,0xff971b35}));greet.setPadding(dp(14),dp(10),dp(14),dp(10));
  LinearLayout line=band(greet);line.setGravity(Gravity.CENTER_VERTICAL);ImageView logo=new ImageView(this);logo.setImageResource(com.mirzapur.catering.nativeapp.R.drawable.logo);line.addView(logo,dp(38),dp(38));LinearLayout words=new LinearLayout(this);words.setOrientation(1);words.setPadding(dp(10),0,0,0);line.addView(words,new LinearLayout.LayoutParams(0,-2,1));text(words,"नमस्ते, "+memberName,19,WHITE,true);text(words,(owner?"संचालक":"एजेंट")+" · "+indian(today()),12,0xffffdf9c,false);
  run("लाइव बुकिंग ला रहे हैं…",()->{fetch();return true;},x->{
   status.setVisibility(View.GONE);
   homeMetrics=ops.stack();main.addView(homeMetrics);
   LinearLayout quickCard=card(main);
   LinearLayout shortcuts=band(quickCard);quick(shortcuts,"बुकिंग खोजें",this::records);quick(shortcuts,"＋ पेमेंट लें",()->showRecords(1));
   LinearLayout r=band(quickCard);quick(r,"＋ नई बुकिंग",this::newBooking);quick(r,owner?"＋ काम सौंपें":"＋ खर्च जोड़ें",owner?this::records:this::spendingShortcut);
   LinearLayout r2=band(quickCard);quick(r2,"कंपनी QR",this::companyQR);quick(r2,"कैटरिंग कोटेशन",this::startQuote);
   if(owner){LinearLayout r3=band(quickCard);quick(r3,"＋ खर्च जोड़ें",this::spendingShortcut);quick(r3,"बिजनेस रिपोर्ट",desk::reports);}
   homeWork=ops.stack();main.addView(homeWork);
   homeWallet=ops.stack();main.addView(homeWallet);
   LinearLayout list=card(main);LinearLayout heading=band(list);heading.setGravity(Gravity.CENTER_VERTICAL);TextView h=text(heading,"आने वाली बुकिंग",17,INK,true);h.setLayoutParams(new LinearLayout.LayoutParams(0,-2,1));TextView all=text(heading,"सभी देखें ›",13,RED,true);all.setPadding(dp(6),dp(10),0,dp(10));all.setOnClickListener(v->records());
   bookings.sort(Comparator.comparing(b->str(b,"date")));int shown=0;for(DocumentSnapshot b:bookings){if(!"confirmed".equals(str(b,"status"))||(!desk.today(b)&&str(b,"date").compareTo(today())<0))continue;compactBooking(list,b);if(++shown==5)break;}
   if(shown==0)text(list,"कोई आगामी कन्फर्म बुकिंग नहीं",14,MUTE,false);
   renderDashboard29();
   int token=epoch;String id=user.getUid();Query q=ops.col("Ledger");if(!owner)q=q.whereEqualTo("who",id);
   ops.live=q.addSnapshotListener(MetadataChanges.INCLUDE,(snap,err)->{
    if(token!=epoch||user==null||!id.equals(user.getUid()))return;
    if(err!=null){ops.ledgerReady=false;renderDashboard29();return;}
    if(snap==null||snap.getMetadata().isFromCache()||snap.getMetadata().hasPendingWrites())return;
    ops.rows=new ArrayList<>(snap.getDocuments());ops.ledgerReady=true;renderDashboard29();
   });
  });
 }
 void renderDashboard29(){
  if(homeMetrics==null||homeWork==null||homeWallet==null||user==null)return;
  homeMetrics.removeAllViews();homeWork.removeAllViews();homeWallet.removeAllViews();
  List<DocumentSnapshot> boards=duty.loaded?duty.docs:ops.boards;
  long paid=0,total=0,cost=0,bal=0,spent=0;int count=0,todayCount=0,pending=0;
  for(DocumentSnapshot b:bookings)if(!"cancelled".equals(str(b,"status"))){
   if(confirmedOrCompleted(b)){count++;total+=Math.max(0,remainingBill(b));}
   if(desk.today(b)&&"confirmed".equals(str(b,"status")))todayCount++;
   paid+=num(b,"advance");if(owner)cost+=ops.cost(b);
  }
  for(DocumentSnapshot r:ops.rows)if(!Boolean.TRUE.equals(r.getBoolean("void"))&&user.getUid().equals(str(r,"who"))){bal+=ops.balance(r);if("खर्च".equals(str(r,"kind")))spent+=num(r,"amount");}
  Map<String,DocumentSnapshot> byId=new HashMap<>();for(DocumentSnapshot b:bookings)byId.put(b.getId(),b);
  for(DocumentSnapshot d:boards){DocumentSnapshot b=byId.get(d.getId());if(b==null||!currentParty(b))continue;Map tasks=(Map)d.get("tasks");if(tasks==null)continue;for(Object raw:tasks.values()){Map t=(Map)raw;if((owner||user.getUid().equals(t.get("uid")))&&!"done".equals(t.get("state")))pending++;}}
  LinearLayout m1=band(homeMetrics),m2=band(homeMetrics);
  if(owner){
   metric(m1,"जमा रकम",money(paid),0xffe4f4e9,0xff146343);metric(m1,"बकाया",money(total),0xffffefd1,0xff875109);
   metric(m2,"पक्की / पूरी",""+count,0xfffce1e9,RED);metric(m2,"दर्ज खर्च",ops.ledgerReady?money(cost):"—",0xffe8eef9,0xff2d4d8a);
  }else{
   metric(m1,bal<0?"मुझे मिलना है":"मेरे पास रकम",ops.ledgerReady?money(Math.abs(bal)):"—",0xffe4f4e9,0xff146343);
   metric(m1,"बाकी काम",ops.ready||duty.loaded?""+pending:"—",0xffffefd1,0xff875109);
   metric(m2,"दर्ज खर्च",ops.ledgerReady?money(spent):"—",0xfff5e4e9,RED);metric(m2,"आज की पार्टी",""+todayCount,0xffe8eef9,0xff2d4d8a);
  }
  LinearLayout c=card(homeWork);LinearLayout title=band(c);title.setGravity(Gravity.CENTER_VERTICAL);TextView h=text(title,owner?"पार्टी की तैयारी":"मेरे काम",17,INK,true);h.setLayoutParams(new LinearLayout.LayoutParams(0,-2,1));TextView more=text(title,"सभी ›",13,RED,true);more.setPadding(dp(7),dp(10),0,dp(10));more.setOnClickListener(v->ops.parties(false));
  List<DocumentSnapshot> sorted=new ArrayList<>(boards);sorted.sort(Comparator.comparing(d->str(d,"date")));int shown=0;
  for(DocumentSnapshot d:sorted){
   DocumentSnapshot b=byId.get(d.getId());if(b==null||!currentParty(b))continue;Map tasks=(Map)d.get("tasks");if(tasks==null)continue;
   int done=0,rest=0,late=0;List<Map> accept=new ArrayList<>();List<String> names=new ArrayList<>();Map<String,List<String>> delayed=new LinkedHashMap<>();
   for(Object raw:tasks.values()){Map t=(Map)raw;if(!owner&&!user.getUid().equals(t.get("uid")))continue;if("done".equals(t.get("state")))done++;else{rest++;names.add(String.valueOf(t.get("title")));if("pending".equals(t.get("state"))&&user.getUid().equals(t.get("uid")))accept.add(t);if(owner&&Duty.pending(t,user.getUid(),true)&&Duty.age(t)>=900000){late++;delayed.computeIfAbsent(String.valueOf(t.get("name")),k->new ArrayList<>()).add(String.valueOf(t.get("title")));}}}
   if(rest==0&&(!owner||done==0))continue;
   LinearLayout item=ops.stack();item.setPadding(0,dp(9),0,dp(7));c.addView(item);
   TextView location=text(item,str(b,"name")+" · "+str(b,"venueName")+" · "+indian(str(b,"date")),16,INK,true);location.setOnClickListener(v->prep.open(b));
   text(item,num(b,"guests")+" मेहमान · "+done+" पूरे · "+rest+" बाकी",13,MUTE,false);
   if(late>0){text(item,late+" काम 15 मिनट से स्वीकार नहीं हुए",13,0xffa35d21,true);for(Map.Entry<String,List<String>> g:delayed.entrySet())text(item,g.getKey()+" · "+g.getValue().size()+" काम",13,INK,false);}
   else if(!owner&&!names.isEmpty()){TextView jobs=text(item,android.text.TextUtils.join(" · ",names),13,MUTE,false);jobs.setMaxLines(2);}
   LinearLayout acts=band(item);if(!accept.isEmpty())quick(acts,"✓ स्वीकार करें ("+accept.size()+")",()->prep.accept(d,accept,user.getUid()));quick(acts,owner?"तैयारी देखें":"काम देखें",()->prep.open(b));
   View border=new View(this);border.setBackgroundColor(0xffefe4dd);c.addView(border,-1,dp(1));
   if(++shown==3)break;
  }
  if(shown==0)text(c,ops.ready||duty.loaded?"अभी कोई आगामी काम बाकी नहीं":"तैयारी की पुष्टि बाकी है",14,MUTE,false);
  LinearLayout wallet=card(homeWallet);text(wallet,owner?"टीम का हिसाब":"मेरा हिसाब",17,INK,true);
  if(ops.ledgerReady){ops.wallet(wallet);if(ops.rows.isEmpty())text(wallet,"अभी कोई लेनदेन दर्ज नहीं है।",13,MUTE,false);}else text(wallet,"सर्वर से हिसाब की पुष्टि बाकी है",13,MUTE,false);
  if(!owner)quick(band(wallet),"लेनदेन देखें ›",this::spendingShortcut);
 }
 void compactBooking(LinearLayout parent,DocumentSnapshot b){
  LinearLayout row=band(parent);row.setGravity(Gravity.CENTER_VERTICAL);row.setPadding(0,dp(10),0,dp(10));row.setMinimumHeight(dp(60));
  LinearLayout day=ops.stack();day.setGravity(17);day.setBackground(bg(0xfff9e9eb,10));row.addView(day,dp(47),dp(49));String d=str(b,"date"),month="";try{month=new SimpleDateFormat("MMM",Locale.ENGLISH).format(new SimpleDateFormat("yyyy-MM-dd",Locale.US).parse(d));}catch(Exception ignored){}
  text(day,d.length()==10?d.substring(8):"–",18,RED,true).setGravity(17);text(day,month,10,RED,false).setGravity(17);
  LinearLayout name=ops.stack();name.setPadding(dp(9),0,dp(4),0);row.addView(name,new LinearLayout.LayoutParams(0,-2,1));text(name,str(b,"name"),15,INK,true).setMaxLines(2);text(name,str(b,"venueName")+" · "+num(b,"guests")+" मेहमान",12,MUTE,false).setMaxLines(2);
  LinearLayout right=ops.stack();right.setGravity(Gravity.END);row.addView(right);long due=num(b,"amount")+num(b,"extras")-num(b,"advance");text(right,due>0?money(due):"पूरा जमा",14,due>0?0xff875109:0xff146343,true);text(right,due>0?"पेमेंट लें ›":"विवरण ›",12,MUTE,false);
  if(due>0){right.setMinimumHeight(dp(48));right.setPadding(dp(8),dp(4),dp(8),dp(4));right.setBackground(bg(0xffe5f4ec,10));right.setOnClickListener(v->{if(!busy)payment(b);});}
  row.setFocusable(true);row.setContentDescription(str(b,"name")+" बुकिंग विवरण");row.setOnClickListener(v->detail(b));
  View border=new View(this);border.setBackgroundColor(0xffefe4dd);parent.addView(border,-1,dp(1));
 }
 LinearLayout.LayoutParams weighted(float weight,int height,int margin){LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(0,height,weight);p.setMargins(dp(margin),dp(4),dp(margin),0);return p;}
 void metric(LinearLayout parent,String title,String amount,int color,int ink){
  LinearLayout m=new LinearLayout(this);m.setOrientation(1);m.setBackground(bg(color,12));m.setPadding(dp(10),dp(7),dp(10),dp(6));parent.addView(m,weighted(1,-2,3));
  LinearLayout label=band(m);label.setGravity(Gravity.CENTER_VERTICAL);TextView titleView=text(label,title,13,ink,true);titleView.setMaxLines(2);titleView.setLayoutParams(new LinearLayout.LayoutParams(0,-2,1));
  String symbol=title.contains("बुकिंग")?"▦":title.contains("जमा")?"↓":title.contains("बकाया")?"◷":title.contains("खर्च")?"↗":"₹";TextView sign=text(label,symbol,16,ink,true);sign.setGravity(17);sign.setBackground(bg(0x22ffffff,9));sign.setLayoutParams(new LinearLayout.LayoutParams(dp(25),dp(25)));
  TextView val=text(m,amount,20,ink,true);val.setSingleLine(true);if(Build.VERSION.SDK_INT>=26)val.setAutoSizeTextTypeUniformWithConfiguration(10,19,1,2);val.setLayoutParams(new LinearLayout.LayoutParams(-1,dp(30)));
 }
 void weeklyChart(){
  LinearLayout panel=card(main);Calendar day=Calendar.getInstance(TimeZone.getTimeZone("Asia/Kolkata"));int offset=(day.get(Calendar.DAY_OF_WEEK)+5)%7;day.add(Calendar.DAY_OF_MONTH,-offset);
  SimpleDateFormat fmt=new SimpleDateFormat("yyyy-MM-dd",Locale.US);fmt.setTimeZone(day.getTimeZone());SimpleDateFormat shortDate=new SimpleDateFormat("dd MMM",Locale.ENGLISH);shortDate.setTimeZone(day.getTimeZone());
  String first=shortDate.format(day.getTime());String[] dates=new String[7];int[] counts=new int[7];int peak=1,total=0;String[] names={"सोम","मंगल","बुध","गुरु","शुक्र","शनि","रवि"};String last=first;
  for(int i=0;i<7;i++){dates[i]=fmt.format(day.getTime());last=shortDate.format(day.getTime());for(DocumentSnapshot b:bookings)if(!str(b,"status").equals("cancelled")&&str(b,"date").equals(dates[i]))counts[i]++;peak=Math.max(peak,counts[i]);total+=counts[i];day.add(Calendar.DATE,1);}
  LinearLayout title=band(panel);title.setGravity(Gravity.CENTER_VERTICAL);TextView h=text(title,"इस सप्ताह के कार्यक्रम",16,INK,true);h.setLayoutParams(new LinearLayout.LayoutParams(0,-2,1));text(title,total+" बुकिंग",13,RED,true);
  text(panel,first+" – "+last+" · प्रारंभ तारीख के अनुसार",11,MUTE,false);
  LinearLayout chart=band(panel);chart.setGravity(Gravity.BOTTOM);for(int i=0;i<7;i++){LinearLayout column=new LinearLayout(this);column.setOrientation(1);column.setGravity(Gravity.CENTER_HORIZONTAL|Gravity.BOTTOM);chart.addView(column,new LinearLayout.LayoutParams(0,dp(103),1));TextView v=text(column,""+counts[i],11,RED,true);v.setGravity(17);View bar=new View(this);int fill=dates[i].equals(today())?0xffdca64a:RED;bar.setBackground(bg(counts[i]==0?0xffe8deda:fill,5));column.addView(bar,new LinearLayout.LayoutParams(dp(18),dp(Math.max(3,counts[i]*58/peak))));TextView label=text(column,names[i],10,MUTE,false);label.setGravity(17);}
 }
 void bookingCard(LinearLayout list,DocumentSnapshot b,boolean history){
  LinearLayout c=card(list);c.setPadding(dp(8),dp(8),dp(8),dp(8));LinearLayout r=band(c);r.setGravity(Gravity.CENTER_VERTICAL);
  LinearLayout dateBox=new LinearLayout(this);dateBox.setOrientation(1);dateBox.setGravity(17);dateBox.setBackground(bg(0xfffbe7e9,10));r.addView(dateBox,dp(49),dp(59));String date=str(b,"date"),month="";try{SimpleDateFormat f=new SimpleDateFormat("yyyy-MM-dd",Locale.US);SimpleDateFormat m=new SimpleDateFormat("MMM",Locale.ENGLISH);month=m.format(f.parse(date));}catch(Exception ignored){}
  text(dateBox,date.length()==10?date.substring(8):"–",21,RED,true).setGravity(17);text(dateBox,month,11,RED,true).setGravity(17);
  LinearLayout words=new LinearLayout(this);words.setOrientation(1);words.setPadding(dp(9),0,dp(3),0);r.addView(words,new LinearLayout.LayoutParams(0,-2,1));text(words,str(b,"name"),16,INK,true).setMaxLines(2);text(words,str(b,"venueName")+" · "+str(b,"event"),12,MUTE,false).setMaxLines(2);text(words,num(b,"guests")+" मेहमान · "+indian(date),11,MUTE,false);
  long bill=num(b,"amount")+num(b,"extras"),paid=num(b,"advance");String state=str(b,"status");boolean full=bill>0&&paid>=bill;TextView tag=text(r,state.equals("cancelled")?"रद्द":full?"पूरा जमा":paid>0?"आंशिक":"बकाया",11,full?0xff17664a:RED,true);tag.setGravity(17);tag.setPadding(dp(6),dp(6),dp(6),dp(6));tag.setBackground(bg(full?0xffddf4e8:0xffffe7d8,8));text(c,"बकाया "+money(bill-paid)+"   ·   "+(state.equals("confirmed")?(paid==0?"पक्की · बिना एडवांस":"पक्की"):state.equals("completed")?"पूर्ण":state.equals("cancelled")?"रद्द":"लंबित"),12,RED,true);
  if(history&&!str(b,"createdByName").isEmpty())text(c,"बुकिंग: "+str(b,"createdByName"),11,MUTE,false);if(history&&b.get("days") instanceof List&&((List<?>)b.get("days")).size()>1)text(c,span(b),12,MUTE,false);
  if(history&&confirmedOrCompleted(b)&&remainingBill(b)>0){
   String dateDue=str(b,"dueDate");
   button(c,"पेमेंट लें · "+money(remainingBill(b))+(dateDue.isEmpty()?"":" · "+indian(dateDue)),()->payment(b),false);
  }
  if(!state.equals("cancelled"))ops.controls(c,b);c.setContentDescription(str(b,"name")+" बुकिंग विवरण");c.setFocusable(true);c.setOnClickListener(v->detail(b));
 }
 long remainingBill(DocumentSnapshot b){return num(b,"amount")+num(b,"extras")-num(b,"advance");}
 boolean confirmedOrCompleted(DocumentSnapshot b){return "confirmed".equals(str(b,"status"))||"completed".equals(str(b,"status"));}
 void records(){showRecords(0);}
 void showRecords(int initial){
  lastDetail=null;page("बुकिंग रिकॉर्ड",true);
  run("रिकॉर्ड ला रहे हैं…",()->{fetch();return true;},x->{
   status.setVisibility(View.GONE);
   EditText search=input(main,"नाम, मोबाइल, तारीख, जगह या एजेंट","",1);
   Spinner filter=select(main,"बुकिंग की स्थिति",new String[]{"सभी","बकाया","तारीख बीती","आज की पार्टी","पूछताछ","पक्की","पूरी","रद्द"});
   filter.setSelection(initial);
   if(!owner)button(main,"सभी पार्टियाँ देखें",()->ops.parties(true),false);
   TextView count=text(main,"",13,MUTE,true);
   LinearLayout list=ops.stack();main.addView(list);
   Runnable render=()->{
    list.removeAllViews();int selected=filter.getSelectedItemPosition(),matches=0;
    String q=value(search).toLowerCase(Locale.ROOT);
    for(int n=0;n<10;n++)q=q.replace((char)('०'+n),(char)('0'+n));
    String digits=q.replaceAll("[+() .-]","").replaceFirst("^91(?=[0-9]{10}$)","");
    String[] states={"pending","confirmed","completed","cancelled"};
    List<DocumentSnapshot> sorted=new ArrayList<>(bookings);
    sorted.sort((a,b)->{
     if(selected==1||selected==2){
      String da=str(a,"dueDate"),dbDay=str(b,"dueDate");
      int order=(da.isEmpty()?"9999":da).compareTo(dbDay.isEmpty()?"9999":dbDay);
      if(order!=0)return order;
     }
     return str(b,"date").compareTo(str(a,"date"));
    });
    for(DocumentSnapshot b:sorted){
     String due=str(b,"dueDate");
     if((selected==1||selected==2)&&(!confirmedOrCompleted(b)||remainingBill(b)<=0))continue;
     if(selected==2&&(due.isEmpty()||due.compareTo(today())>=0))continue;
     if(selected==3&&(!desk.today(b)||!"confirmed".equals(str(b,"status"))))continue;
     if(selected>=4&&!str(b,"status").equals(states[selected-4]))continue;
     String data=(str(b,"name")+" "+str(b,"mobile")+" "+str(b,"venueName")+" "+str(b,"event")+" "+str(b,"createdByName")+" "+span(b)+" "+indian(str(b,"date"))+" "+b.getId()+" "+String.valueOf(b.get("days"))).toLowerCase(Locale.ROOT);
     if(!data.contains(q)&&!(digits.matches("[0-9]+")&&str(b,"mobile").contains(digits)))continue;
     bookingCard(list,b,true);matches++;
    }
    count.setText(matches==0?"कोई बुकिंग नहीं मिली।":matches+" बुकिंग");
   };
   search.addTextChangedListener(new android.text.TextWatcher(){
    public void beforeTextChanged(CharSequence s,int a,int c,int f){}
    public void onTextChanged(CharSequence s,int a,int b,int c){render.run();}
    public void afterTextChanged(android.text.Editable e){}
   });
   filter.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){
    public void onItemSelected(AdapterView<?> a,View v,int pos,long id){render.run();}
    public void onNothingSelected(AdapterView<?> a){}
   });
   render.run();
  });
 }
 void calendar(){page("उपलब्धता कैलेंडर",true);run("लाइव वेन्यू और रिकॉर्ड ला रहे हैं…",()->{fetch();return true;},x->{status.setVisibility(View.GONE);if(venues.isEmpty()){text(main,"सक्रिय वेन्यू नहीं मिले।",15,MUTE,false);return;}String[] names=new String[venues.size()];for(int i=0;i<names.length;i++)names[i]=str(venues.get(i),"name");Spinner venue=select(main,"वेन्यू चुनें",names);LinearLayout result=card(main);text(result,"खाली / बुक तारीखें देखें",17,INK,true);button(main,"महीने का कैलेंडर खोलें",()->{DocumentSnapshot selected=venues.get(venue.getSelectedItemPosition());new BookingCalendar(this,selected.getId(),str(selected,"name"),today(),true,(d,b)->{result.removeAllViews();text(result,d+"  ·  "+(b?"बुक है":"खाली है"),19,b?RED:0xff17664a,true);for(DocumentSnapshot booking:bookings){Object days=booking.get("days");if(str(booking,"venueId").equals(selected.getId())&&(str(booking,"date").equals(d)||days instanceof List&&((List<?>)days).contains(d))){text(result,str(booking,"name")+" · "+str(booking,"status"),15,INK,true);button(result,"रिकॉर्ड खोलें",()->detail(booking),false);}}}).show();},true);});}
 void pickDate(EditText f){Calendar c=Calendar.getInstance(TimeZone.getTimeZone("Asia/Kolkata"));DatePickerDialog d=new DatePickerDialog(this,(v,y,m,day)->f.setText(String.format(Locale.US,"%04d-%02d-%02d",y,m+1,day)),c.get(1),c.get(2),c.get(5));d.show();}
 boolean confirmOnOpen=false;
 void newBooking(){confirmOnOpen=false;openBooking(null);}
 void startQuote(){confirmOnOpen=false;openBooking(null,true);}
 void openBooking(DocumentSnapshot existing){openBooking(existing,false);}
 void openBooking(DocumentSnapshot existing,boolean startEstimate){if(existing!=null&&!owner)return;page(existing==null?"नई बुकिंग":"बुकिंग संपादन",true);run("वेन्यू और रेट ला रहे हैं…",()->{fetch();if(existing!=null&&owner){List<DocumentSnapshot> all=await(db.collection("eventVenues").get(Source.SERVER)).getDocuments();venues.clear();venues.addAll(all);}try{DocumentSnapshot pub=await(db.collection("cateringConfig").document("public").get(Source.SERVER));String raw=pub.getString("config.json");bookingCatalogue=raw==null?null:new JSONObject(raw);}catch(Exception ex){bookingCatalogue=null;}return true;},x->{status.setVisibility(View.GONE);bookingForm(existing,startEstimate);});}
 String dueFor(String day){try{SimpleDateFormat f=new SimpleDateFormat("yyyy-MM-dd",Locale.US);f.setTimeZone(TimeZone.getTimeZone("Asia/Kolkata"));Calendar c=Calendar.getInstance(f.getTimeZone());c.setTime(f.parse(day));c.add(Calendar.DATE,-7);return f.format(c.getTime()).compareTo(today())<0?today():f.format(c.getTime());}catch(Exception e){return today();}}
 String bstr(DocumentSnapshot b,String k,String fallback){return b==null?fallback:str(b,k);}
 long bnum(DocumentSnapshot b,String k,long fallback){return b==null?fallback:num(b,k);}
 void changes(EditText f,Runnable r){f.addTextChangedListener(new android.text.TextWatcher(){public void beforeTextChanged(CharSequence s,int a,int c,int f){}public void onTextChanged(CharSequence s,int a,int b,int c){r.run();}public void afterTextChanged(android.text.Editable e){}});}
 void websiteMenuRate(JSONObject config,long guests,List<String> items,Done<Long> done){
  if(config==null){line("लाइव मेन्यू नहीं मिला। नई बुकिंग दोबारा खोलें।");return;}if(rateEngine!=null)rateEngine.destroy();int token=epoch;
  WebView w=new WebView(this);rateEngine=w;w.getSettings().setJavaScriptEnabled(true);w.getSettings().setAllowFileAccess(false);w.getSettings().setAllowContentAccess(false);
  String local="https://gomirzapurhomeservice.com/__booking_rate/";
  w.setWebViewClient(new WebViewClient(){boolean launched;
   public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){String url=req.getUrl().toString();if(url.equals(local+"index.html"))return new WebResourceResponse("text/html","UTF-8",new ByteArrayInputStream("<meta charset='utf-8'><script type='module' src='booking-rate.mjs'></script>".getBytes(java.nio.charset.StandardCharsets.UTF_8)));if(url.startsWith(local)){String file=req.getUrl().getLastPathSegment();if(file!=null&&file.matches("[a-z-]+\\.mjs"))try{return new WebResourceResponse("text/javascript","UTF-8",getAssets().open(file));}catch(Exception ignored){}}return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));}
   public void onPageFinished(WebView view,String url){if(launched)return;launched=true;waitRate(w,token,config,guests,items,done,0);}
  });w.loadUrl(local+"index.html");
 }
 void waitRate(WebView w,int token,JSONObject config,long guests,List<String> items,Done<Long> done,int step){
  if(token!=epoch||isDestroyed()||rateEngine!=w)return;w.evaluateJavascript("typeof window.bookingRate === 'function' ? window.bookingRate(JSON.parse("+JSONObject.quote(config.toString())+"),"+guests+","+new JSONArray(items).toString()+") : null",result->{if(token!=epoch||isDestroyed()||rateEngine!=w)return;if(result==null||result.equals("null")){if(step<25)main.postDelayed(()->waitRate(w,token,config,guests,items,done,step+1),200);else{line("मेन्यू रेट की गणना नहीं हुई। फिर कोशिश करें।");rateEngine=null;w.destroy();}return;}rateEngine=null;w.destroy();try{JSONObject x=new JSONObject(result);if(x.has("error")){line(x.optString("error"));return;}done.run(x.getLong("total"));}catch(Exception e){line("मेन्यू रेट की गणना नहीं हुई।");}});
 }
 void bookingForm(DocumentSnapshot existing,boolean startEstimate){DocumentSnapshot source=existing==null?repeat:null;repeat=null;if(tools==null)tools=new OwnerTools(this);OwnerTools o=tools;
  ArrayList<DocumentSnapshot> available=new ArrayList<>();for(DocumentSnapshot d:venues)if(Boolean.TRUE.equals(d.getBoolean("ready"))&&Boolean.TRUE.equals(d.getBoolean("active"))||existing!=null&&d.getId().equals(str(existing,"venueId")))available.add(d);String[] venueNames=new String[available.size()+1];venueNames[0]="ग्राहक की जगह / कैटरिंग";for(int i=0;i<available.size();i++)venueNames[i+1]=str(available.get(i),"name");
  LinearLayout intro=card(main);intro.setBackground(bg(RED,16));text(intro,existing==null?"नई पार्टी बुकिंग":str(existing,"name"),23,WHITE,true);text(intro,existing==null?"कार्यक्रम, पैकेज और भुगतान की जानकारी भरें।":span(existing)+" · "+str(existing,"status"),13,0xffffdee2,false);
  LinearLayout c=card(main);text(c,"कार्यक्रम",18,INK,true);Spinner venue=select(c,"वेन्यू",venueNames),type=select(c,"पैकेज",new String[]{"Venue + Catering","Venue Only","Custom"});int vsi=0;if(existing!=null&&!str(existing,"venueId").equals("customer-location")){vsi=-1;for(int i=0;i<available.size();i++)if(available.get(i).getId().equals(str(existing,"venueId")))vsi=i+1;if(vsi<0){line("मूल वेन्यू नहीं मिला। रिकॉर्ड बदलने से पहले वेन्यू जाँचें।");return;}}venue.setSelection(vsi);type.setSelection(existing!=null&&str(existing,"type").equals("venue")?1:existing!=null&&str(existing,"type").equals("custom")?2:0);
  EditText event=input(c,"कार्यक्रम",bstr(existing,"event","Wedding"),1),date=input(c,"तारीख",bstr(existing,"date",today()),1);date.setFocusable(false);TextView availability=text(c,"वेन्यू का लाइव कैलेंडर देखें",13,MUTE,false);Spinner days=select(c,"कितने दिन",new String[]{"1 दिन","2 दिन","3 दिन","4 दिन","5 दिन"});if(existing!=null&&existing.get("days") instanceof List)days.setSelection(Math.min(4,((List<?>)existing.get("days")).size()-1));EditText time=input(c,"कार्यक्रम का समय",bstr(existing,"time","06 AM – 06 AM"),1),guests=input(c,"मेहमान",""+bnum(existing,"guests",100),2);
  LinearLayout customer=card(main);text(customer,"ग्राहक की जानकारी",18,INK,true);EditText name=input(customer,"ग्राहक नाम",bstr(existing,"name",""),1),mobile=input(customer,"मोबाइल",bstr(existing,"mobile",""),3),address=o.multi(customer,"ग्राहक का पता",bstr(existing,"address",""));
  LinearLayout packageCard=card(main);text(packageCard,"पैकेज, मेन्यू और सुविधाएँ",18,INK,true);
  EditText menu=new EditText(this),facilities=new EditText(this),terms=new EditText(this),notes=new EditText(this);menu.setText(bstr(existing,"menu",""));facilities.setText(o.join(existing==null?null:existing.get("facilities")));terms.setText(o.join(existing==null?null:existing.get("terms")));notes.setText(bstr(existing,"notes",""));
  ArrayList<Map<String,Object>> selectedServices=o.objects(existing==null?null:existing.get("services"));
  if(existing==null&&quoteCount>0)guests.setText(String.valueOf(quoteCount));quoteCount=0;
  if(source!=null){
   name.setText(str(source,"name"));mobile.setText(str(source,"mobile"));address.setText(str(source,"address"));
   event.setText(str(source,"event"));guests.setText(String.valueOf(num(source,"guests")));menu.setText(str(source,"menu"));
   for(int j=0;j<available.size();j++)if(available.get(j).getId().equals(str(source,"venueId")))venue.setSelection(j+1);
   text(intro,"नई कॉपी • तारीख, मेन्यू और ताजा रेट जाँचें। भुगतान कॉपी नहीं हुआ।",14,WHITE,false);
  }
  final String[] quoteBasis={null};BookingOptions options=new BookingOptions(this,packageCard,bookingCatalogue,facilities,menu,terms,notes,selectedServices);
  final boolean[] applying={false},manualEstimate={existing!=null},manualAmount={existing!=null},updating={false};
  final long[] foodRate={-1};final String[] previousVenue={null},previousEvent={null};
  LinearLayout payment=card(main);text(payment,"भुगतान",18,INK,true);EditText estimate=input(payment,"मूल अनुमान ₹",existing==null?"":String.valueOf(num(existing,"original")),2),amount=input(payment,"अंतिम तय रकम ₹",existing==null?"":String.valueOf(num(existing,"amount")),2),advance=input(payment,"जमा ₹",""+bnum(existing,"advance",0),2),due=input(payment,"शेष भुगतान की तारीख",bstr(existing,"dueDate",dueFor(value(date))),1);due.setFocusable(false);button(payment,"भुगतान की तारीख चुनें",()->new BookingCalendar(this,"","भुगतान की तारीख",value(due),true,(d,b)->due.setText(d)).show(),false);String[] states=existing!=null?new String[]{"pending","confirmed","completed","cancelled"}:canConfirm?new String[]{"pending","confirmed"}:new String[]{"pending"};Spinner confirmation=o.spinner(payment,"स्थिति",states,bstr(existing,"status","pending"));if(owner)text(payment,"₹0 एडवांस पर भी Confirmed चुन सकते हैं। पूरी रकम बकाया रहेगी।",13,MUTE,false);if(!canConfirm&&existing==null)text(payment,"आपके खाते में केवल Pending बुकिंग की अनुमति है। Confirm के लिए Owner से संपर्क करें।",14,RED,true);if(confirmOnOpen){confirmation.setSelection(1);confirmOnOpen=false;}
  TextView openDates=button(c,"लाइव बुकिंग कैलेंडर",()->{int index=venue.getSelectedItemPosition();DocumentSnapshot chosen=index==0?null:available.get(index-1);new BookingCalendar(this,chosen==null?"":chosen.getId(),chosen==null?"ग्राहक की जगह":str(chosen,"name"),value(date),existing!=null,(d,b)->{date.setText(d);if(existing==null)due.setText(dueFor(d));availability.setText(d+" · "+(chosen==null?"कैटरिंग":b?"बुक है · वर्तमान रिकॉर्ड जाँचें":"खाली है"));availability.setTextColor(b?RED:0xff17664a);}).show();},false);date.setOnClickListener(z->openDates.performClick());
  TextView priceSummary=text(payment,"",13,RED,true);
  EditText catering=input(payment,"कैटरिंग अनुमान ₹","",2);catering.setHint("मेन्यू से गणना");if(existing!=null)catering.setEnabled(false);
  TextView balance=text(payment,"",16,0xff17664a,true);
  Runnable recalc=()->{
   if(updating[0]||applying[0])return;int i=venue.getSelectedItemPosition();DocumentSnapshot v=i<=0?null:available.get(i-1);long guestsValue=parse(guests),extrasTotal=0;for(Map<String,Object> service:selectedServices)extrasTotal+=o.n(service,"price",0);
   boolean venueOnly=v!=null&&type.getSelectedItemPosition()==1;long rent=v==null?0:venueOnly?num(v,"venuePrice"):Math.max(0,guestsValue)*num(v,"platePrice");
   boolean known=days.getSelectedItemPosition()==0&&(venueOnly||foodRate[0]>=0);
   long total=rent+extrasTotal+(venueOnly?0:Math.max(0,foodRate[0]));priceSummary.setText(days.getSelectedItemPosition()>0?"सभी दिनों की कुल तय रकम दर्ज करें":existing!=null?"सेव किया गया कोटेशन · "+money(Math.max(0,parse(estimate))):known?"पैकेज अनुमान "+money(total):"वेन्यू + अतिरिक्त "+money(rent+extrasTotal)+" · कैटरिंग अनुमान बाकी");
   catering.setVisibility(venueOnly?View.GONE:View.VISIBLE);
   if(existing==null){updating[0]=true;if(!manualEstimate[0])estimate.setText(known?""+total:"");if(!manualAmount[0])amount.setText(known&&total>0?""+total:manualEstimate[0]?value(estimate):"");updating[0]=false;}
   long agreed=Math.max(0,parse(amount)),paid=Math.max(0,parse(advance));balance.setText("बकाया  "+money(agreed+bnum(existing,"extras",0)-paid));
  };
  changes(estimate,()->{if(!updating[0]&&!applying[0])manualEstimate[0]=true;recalc.run();});changes(amount,()->{if(!updating[0]&&!applying[0])manualAmount[0]=true;recalc.run();});changes(advance,recalc);
  changes(catering,()->{if(!updating[0]&&!applying[0]){foodRate[0]=value(catering).isEmpty()?-1:parse(catering);quoteBasis[0]=null;recalc.run();}});
  Runnable invalidate=()->{if(applying[0])return;foodRate[0]=-1;quoteBasis[0]=null;if(existing==null){updating[0]=true;catering.setText("");updating[0]=false;}recalc.run();};
  Runnable calculate=()->{if(existing!=null){line("पुरानी बुकिंग का तय रेट सुरक्षित है।");return;}long g=parse(guests);List<String> items=o.lines(menu);String basis=value(guests)+"|"+value(menu)+"|"+value(event)+"|"+venue.getSelectedItemPosition()+"|"+value(date);websiteMenuRate(bookingCatalogue,g,items,n->{String now=value(guests)+"|"+value(menu)+"|"+value(event)+"|"+venue.getSelectedItemPosition()+"|"+value(date);if(!basis.equals(now))return;foodRate[0]=n;quoteBasis[0]=null;updating[0]=true;catering.setText(""+n);updating[0]=false;recalc.run();line("लाइव मेन्यू के रेट से अनुमान तैयार है।");});};
  options.onChange=()->{quoteBasis[0]=null;recalc.run();};options.menuChanged=()->{invalidate.run();if(existing==null&&days.getSelectedItemPosition()==0&&type.getSelectedItemPosition()!=1)calculate.run();};
  button(payment,"चुने मेन्यू से अनुमान निकालें",calculate,false);
  TextView quoteShortcut=button(packageCard,"विस्तृत कैटरिंग अनुमान  ›",()->{int i=venue.getSelectedItemPosition();DocumentSnapshot selected=i<=0?null:available.get(i-1);Intent q=new Intent(this,Main.class).putExtra("team_quote",true).putExtra("prefill",true).putExtra("venueId",selected==null?"":selected.getId()).putExtra("event",value(event)).putExtra("date",value(date)).putExtra("guests",Math.max(1,(int)parse(guests))).putExtra("name",value(name)).putExtra("mobile",value(mobile)).putExtra("address",value(address)).putExtra("food",selected==null||type.getSelectedItemPosition()!=1).putExtra("menu",value(menu));startActivityForResult(q,701);},false);
  button(packageCard,"हर दिन का अलग मेन्यू",()->{try{List<String> dates=daysOf(value(date),days.getSelectedItemPosition()+1);if(dates.size()<2){line("पहले कार्यक्रम के दिन बढ़ाएँ।");return;}String[] labels=dates.toArray(new String[0]);new AlertDialog.Builder(this).setTitle("दिन का मेन्यू चुनें").setItems(labels,(dialog,which)->{String original=value(menu);String[] parts=original.split("\\n--- [0-9]{4}-[0-9]{2}-[0-9]{2} ---\\n",-1);ArrayList<String> daily=new ArrayList<>();for(int j=0;j<dates.size();j++)daily.add(j<parts.length?parts[j]:"");EditText dayMenu=new EditText(this);dayMenu.setText(daily.get(which));options.editDayMenu(dayMenu,()->{daily.set(which,value(dayMenu));StringBuilder all=new StringBuilder();for(int j=0;j<daily.size();j++){if(j>0)all.append("\n--- ").append(dates.get(j)).append(" ---\n");all.append(daily.get(j));}menu.setText(all.toString());options.refresh();invalidate.run();});}).show();}catch(Exception e){line("तारीख जाँचें।");}},false);
  event.setFocusable(false);event.setOnClickListener(z->{int i=venue.getSelectedItemPosition();DocumentSnapshot v=i<=0?null:available.get(i-1);String[] choices=options.events(v,existing==null?"":value(event));new AlertDialog.Builder(this).setTitle("कार्यक्रम चुनें").setItems(choices,(d,j)->event.setText(choices[j])).show();});
  time.setFocusable(false);time.setOnClickListener(z->{String[] times={"6 AM – 6 PM","6 PM – 6 AM","6 AM – next day 6 AM","Custom Time"};new AlertDialog.Builder(this).setTitle("समय चुनें").setItems(times,(d,j)->{if(j<3)time.setText(times[j]);else new TimePickerDialog(this,(picker,sh,sm)->new TimePickerDialog(this,(picker2,eh,em)->time.setText(String.format(Locale.US,"Custom: %02d:%02d – %02d:%02d",sh,sm,eh,em)),18,0,false).show(),11,0,false).show();}).show();});
  Runnable context=()->{if(applying[0])return;int i=venue.getSelectedItemPosition();DocumentSnapshot v=i<=0?null:available.get(i-1);String id=v==null?"customer-location":v.getId(),e=value(event);boolean first=previousVenue[0]==null,changed=first||!id.equals(previousVenue[0]),eventChanged=first||!e.equals(previousEvent[0]);if(!changed&&!eventChanged){recalc.run();return;}if(changed){availability.setText("वेन्यू का लाइव कैलेंडर देखें");availability.setTextColor(MUTE);String[] allowed=options.events(v,existing!=null&&first?e:"");if(!Arrays.asList(allowed).contains(e)){applying[0]=true;event.setText(allowed[0]);applying[0]=false;e=value(event);}if(v==null&&type.getSelectedItemPosition()!=0)type.setSelection(0);}previousVenue[0]=id;previousEvent[0]=e;options.setContext(v,e,existing!=null&&first,changed);if(!first)invalidate.run();else recalc.run();};
  venue.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){public void onItemSelected(AdapterView<?> p,View v,int i,long id){context.run();}public void onNothingSelected(AdapterView<?> p){}});
  AdapterView.OnItemSelectedListener priceListener=new AdapterView.OnItemSelectedListener(){public void onItemSelected(AdapterView<?> p,View v,int i,long id){if(p==type&&venue.getSelectedItemPosition()==0&&i!=0){type.setSelection(0);return;}recalc.run();}public void onNothingSelected(AdapterView<?> p){}};
  type.setOnItemSelectedListener(priceListener);days.setOnItemSelectedListener(priceListener);changes(event,context);changes(guests,invalidate);changes(date,invalidate);context.run();
  applyQuote=result->{String id=result.getStringExtra("venueId");int index=0;if(id!=null&&!id.isEmpty()){index=-1;for(int n=0;n<available.size();n++)if(available.get(n).getId().equals(id)){index=n+1;break;}if(index<0){line("यह वेन्यू अब बुकिंग के लिए उपलब्ध नहीं है।");return;}}applying[0]=true;venue.setSelection(index);type.setSelection(result.getBooleanExtra("food",true)?0:1);name.setText(result.getStringExtra("name"));mobile.setText(result.getStringExtra("mobile"));address.setText(result.getStringExtra("address"));event.setText(result.getStringExtra("event"));date.setText(result.getStringExtra("date"));guests.setText(""+result.getIntExtra("guests",100));menu.setText(result.getStringExtra("menu"));estimate.setText(""+result.getLongExtra("total",0));amount.setText(""+result.getLongExtra("total",0));days.setSelection(0);due.setText(dueFor(value(date)));try{org.json.JSONObject q=new org.json.JSONObject(result.getStringExtra("quoteSnapshot"));selectedServices.clear();org.json.JSONArray services=q.optJSONArray("services");if(services!=null)for(int i=0;i<services.length();i++){org.json.JSONObject row=services.getJSONObject(i);Map<String,Object> item=new HashMap<>();for(Iterator<String> keys=row.keys();keys.hasNext();){String k=keys.next();item.put(k,row.get(k));}selectedServices.add(item);}options.refresh();quoteBasis[0]=(id==null||id.isEmpty()?"customer-location":id)+"|"+value(event)+"|"+value(guests)+"|"+value(date)+"|"+type.getSelectedItemPosition();for(String k:new String[]{"included","terms"}){org.json.JSONArray items=q.optJSONArray(k);ArrayList<String> vals=new ArrayList<>();if(items!=null)for(int j=0;j<items.length();j++)vals.add(items.optString(j));if(k.equals("included"))facilities.setText(android.text.TextUtils.join("\n",vals));else terms.setText(android.text.TextUtils.join("\n",mergeTerms(vals)));}}catch(Exception ignored){}previousVenue[0]=index==0?"customer-location":available.get(index-1).getId();previousEvent[0]=value(event);options.setContext(index==0?null:available.get(index-1),value(event),true,false);foodRate[0]=Math.max(0,result.getLongExtra("catering",-1));updating[0]=true;catering.setText(""+foodRate[0]);updating[0]=false;manualEstimate[0]=existing!=null;manualAmount[0]=existing!=null;applying[0]=false;recalc.run();line("लाइव अनुमान भर गया। एडवांस, नियम और तय अंतिम रकम जाँचें।");};
  button(main,"बुकिंग सेव करें",()->{try{int i=venue.getSelectedItemPosition();DocumentSnapshot v=i==0?null:available.get(i-1);String id=v==null?"customer-location":v.getId(),vName=v==null?"Customer Location":str(v,"name"),kind=v==null||type.getSelectedItemPosition()==0?"complete":type.getSelectedItemPosition()==1?"venue":"custom";String n=value(name),m=value(mobile),a=value(address),e=value(event),d=value(date),t=value(time),menuText=value(menu),paymentDate=value(due),state=(String)confirmation.getSelectedItem();int dayCount=days.getSelectedItemPosition()+1;List<String> span;try{span=daysOf(d,dayCount);}catch(Exception invalid){bookingProblem("पार्टी की सही तारीख चुनें।");return;}try{daysOf(paymentDate,1);}catch(Exception invalid){bookingProblem("शेष भुगतान की सही तारीख चुनें।");return;}long g=parse(guests),sum=parse(amount),original=value(estimate).isEmpty()?sum:parse(estimate),received=parse(advance),extras=bnum(existing,"extras",0);List<String> fx=o.lines(facilities),tx=o.lines(terms);if(quoteBasis[0]!=null&&!quoteBasis[0].equals(id+"|"+e+"|"+value(guests)+"|"+d+"|"+type.getSelectedItemPosition()))throw new IllegalArgumentException("कार्यक्रम की जानकारी बदल गई है। नया लाइव अनुमान बनाएं या चुनी अतिरिक्त सेवाएँ हटाकर रकम जाँचें।");List<String> missing=new ArrayList<>();
if(n.isEmpty()||n.length()>80)missing.add("ग्राहक का नाम भरें (80 अक्षर तक)।");
if(!validPhone(m))missing.add("सही 10 अंकों का मोबाइल नंबर भरें।");
if(v==null&&a.isEmpty())missing.add("ग्राहक की जगह पर पार्टी है — पूरा पता भरें।");
if(a.length()>350)missing.add("पता 350 अक्षरों तक रखें।");
if(e.isEmpty()||e.length()>100)missing.add("कार्यक्रम का नाम भरें (100 अक्षर तक)।");
if(t.isEmpty()||t.length()>80)missing.add("कार्यक्रम का समय चुनें।");
if(existing==null&&d.compareTo(today())<0)missing.add("पार्टी की तारीख आज या आगे की चुनें।");
if(existing==null&&paymentDate.compareTo(d)>0)missing.add("शेष भुगतान की तारीख पार्टी के बाद नहीं हो सकती।");
if(g<1||g>100000)missing.add("मेहमानों की सही संख्या भरें।");
else if(kind.equals("complete")&&g<50)missing.add("कैटरिंग के लिए कम से कम 50 मेहमान रखें।");
if(sum<=0)missing.add("अंतिम तय रकम ₹ भरें।");
if(original<0)missing.add("मूल अनुमान की रकम सही भरें।");
if(received<0)missing.add("जमा रकम भरें; पैसा नहीं मिला तो 0 लिखें।");
else if(sum>0&&received>sum+extras)missing.add("जमा रकम कुल बिल से अधिक नहीं हो सकती।");
else if(!owner&&Arrays.asList("confirmed","completed").contains(state)&&received==0)missing.add("बुकिंग Confirm करने के लिए एडवांस दर्ज करें। एडवांस नहीं मिला है तो Pending चुनें।");
if(menuText.length()>7000)missing.add("मेन्यू 7000 अक्षरों तक रखें।");
if(value(notes).length()>4000)missing.add("नोट 4000 अक्षरों तक रखें।");
if(fx.size()>100||tx.size()>100||selectedServices.size()>150)missing.add("सुविधाएँ, नियम या अतिरिक्त सेवाएँ कम करें।");
if(existing==null&&v!=null&&g>num(v,"capacity"))missing.add("इस वेन्यू की अधिकतम क्षमता "+num(v,"capacity")+" मेहमान है।");
if(existing==null&&v!=null&&!kind.equals("venue")&&g<num(v,"minGuests"))missing.add("इस वेन्यू में न्यूनतम "+num(v,"minGuests")+" मेहमान चाहिए।");
if(!missing.isEmpty()){bookingProblem(android.text.TextUtils.join("\n\n• ",missing));return;}
if(existing==null&&dayCount==1&&!kind.equals("venue")&&foodRate[0]>=0){long rent=v==null?0:g*num(v,"platePrice"),extraTotal=0;for(Map<String,Object> service:selectedServices)extraTotal+=o.n(service,"price",0);menuText="Pricing: Catering INR "+foodRate[0]+" | Venue INR "+rent+" | Add-ons INR "+extraTotal+"\n"+menuText;if(menuText.length()>7000)throw new IllegalArgumentException("मेन्यू बहुत लंबा है।");}if(t.startsWith("Custom: ")){String[] tm=t.substring(8).split(" – ");if(tm.length!=2||tm[0].equals(tm[1]))throw new IllegalArgumentException("शुरू और समाप्त समय जाँचें।");int start=(Integer.parseInt(tm[0].substring(0,2))*60+Integer.parseInt(tm[0].substring(3))-360+1440)%1440;int end=tm[1].equals("06:00")?1440:(Integer.parseInt(tm[1].substring(0,2))*60+Integer.parseInt(tm[1].substring(3))-360+1440)%1440;if(end<=start)throw new IllegalArgumentException("समय सुबह 6 से अगले दिन सुबह 6 के बीच रखें।");}String slot=existing!=null&&str(existing,"venueId").equals(id)&&str(existing,"date").equals(d)&&span.size()==1?str(existing,"slot"):"full";Map<String,Object> data=map("venueId",id,"venueName",vName,"type",kind,"name",n,"mobile",m,"address",a,"event",e,"date",d,"slot",slot,"time",t,"guests",g,"facilities",fx,"terms",tx,"services",selectedServices,"menu",menuText,"notes",value(notes),"original",original,"amount",sum,"advance",received,"dueDate",paymentDate,"status",state);if(span.size()>1)data.put("days",span);else if(existing!=null&&existing.get("days") instanceof List)data.put("singleDayEdit",true);new AlertDialog.Builder(this).setTitle("बुकिंग सेव करें?").setMessage(n+" · "+d+(span.size()>1?" से "+span.get(span.size()-1):"")+"\n"+vName+"\n"+money(sum+extras)+" · जमा "+money(received)).setPositiveButton("सेव करें",(dialog,w)->saveRecord(existing,data)).setNegativeButton("वापस",null).show();}catch(Exception ex){bookingProblem(ex.getMessage()==null?"जानकारी जाँचें।":ex.getMessage());}},true);
  if(startEstimate&&existing==null){int token=epoch;main.post(()->{if(epoch==token&&!busy)quoteShortcut.performClick();});}
 }
 List<String> mergeTerms(List<String> old){LinkedHashSet<String> out=new LinkedHashSet<>(old);Collections.addAll(out,"तय समय तक ही Venue का उपयोग होगा।","पूरा बकाया भुगतान कार्यक्रम से 7 दिन पहले करना होगा; कम समय में हुई बुकिंग के लिए दर्ज भुगतान तारीख मान्य होगी।","बुकिंग में दर्ज बर्तन, स्टाफ, कुर्सी, टेबल और सुविधाओं की सूची व संख्या ही मान्य होगी।","अतिरिक्त बर्तन, स्टाफ, मेहमान, समय और सुविधाओं के लिए सहमति से अतिरिक्त शुल्क लगेगा।","सामान की टूट-फूट, गुम होने या संपत्ति को नुकसान की भरपाई ग्राहक करेगा।","Generator और DJ की सुविधा बुकिंग में लिखी शर्तों के अनुसार होगी।","कैंसिलेशन और रिफंड की शर्तें बुकिंग में स्पष्ट दर्ज होंगी।","₹5,000 Security Deposit अलग से देना अनिवार्य है। कार्यक्रम पूरा होने और सामान की जाँच के बाद जमा राशि वापस की जाएगी।","कार्यक्रम से एक दिन पहले Kitchen लेने पर अतिरिक्त ₹2,000 शुल्क लगेगा।");return new ArrayList<>(out);}
 Set<String> slotKeys(Map<String,Object> b){Set<String> keys=new LinkedHashSet<>();if(b==null||"customer-location".equals(b.get("venueId"))||!Arrays.asList("confirmed","completed").contains(b.get("status")))return keys;Object raw=b.get("days");List<?> dates=raw instanceof List?(List<?>)raw:Collections.singletonList(b.get("date"));for(Object day:dates){String prefix=b.get("venueId")+"_"+day+"_";if(!"evening".equals(b.get("slot")))keys.add(prefix+"morning");if(!"morning".equals(b.get("slot")))keys.add(prefix+"evening");}return keys;}
 @SuppressWarnings("unchecked") void saveRecord(DocumentSnapshot existing,Map<String,Object> data){run("बुकिंग सुरक्षित कर रहे हैं…",()->{requireSession();boolean own=owner;if(existing!=null&&!own)throw new IllegalArgumentException("Owner अनुमति जरूरी है।");String uid=user.getUid();DocumentReference ref=existing==null?db.collection("eventBookings").document():existing.getReference();await(db.runTransaction(tx->{DocumentSnapshot fresh=existing==null?null:tx.get(ref);if(existing!=null&&(!fresh.exists()||!Objects.equals(fresh.getTimestamp("updatedAt"),existing.getTimestamp("updatedAt"))))throw new FirebaseFirestoreException("Booking changed",FirebaseFirestoreException.Code.ABORTED);Map<String,Object> old=fresh==null?null:fresh.getData(),record=new HashMap<>(data);record.put("extras",old==null?0L:num(fresh,"extras"));record.put("cost",old==null?0L:num(fresh,"cost"));record.put("extraReason",old==null?"":str(fresh,"extraReason"));record.put("createdAt",old==null?FieldValue.serverTimestamp():fresh.get("createdAt"));record.put("updatedAt",FieldValue.serverTimestamp());record.put("updatedBy",uid);if(old==null){record.put("createdByUid",uid);record.put("createdByRole",role);record.put("createdByName",memberName);}else for(String k:new String[]{"createdByUid","createdByRole","createdByName"})if(old.containsKey(k))record.put(k,old.get(k));ArrayList<Object> history=new ArrayList<>();if(old!=null&&old.get("history") instanceof List)history.addAll((List<?>)old.get("history"));if(own&&(old==null||!Objects.equals(old.get("advance"),record.get("advance"))||!Objects.equals(old.get("amount"),record.get("amount"))||!Objects.equals(old.get("status"),record.get("status"))))history.add(map("recordedAt",now(),"received",record.get("advance"),"change",((Number)record.get("advance")).longValue()-(old==null?0:num(fresh,"advance")),"amount",record.get("amount"),"extras",record.get("extras"),"status",record.get("status")));if(history.size()>500)throw new FirebaseFirestoreException("History limit",FirebaseFirestoreException.Code.ABORTED);record.put("history",history);Set<String> prior=slotKeys(old),next=slotKeys(record),all=new LinkedHashSet<>(prior);all.addAll(next);for(String key:all){DocumentSnapshot slot=tx.get(db.collection("eventSlots").document(key));if(Boolean.TRUE.equals(slot.getBoolean("booked"))&&!ref.getId().equals(slot.getString("bookingId")))throw new FirebaseFirestoreException("बुकिंग उपलब्ध नहीं: "+key.substring(key.lastIndexOf("_",key.lastIndexOf("_")-1)+1,key.lastIndexOf("_"))+" को यह वेन्यू पहले से बुक है। दूसरी तारीख चुनें।",FirebaseFirestoreException.Code.ABORTED);}for(String key:all){DocumentReference slot=db.collection("eventSlots").document(key);if(next.contains(key))tx.set(slot,map("booked",true,"bookingId",ref.getId(),"updatedAt",FieldValue.serverTimestamp()));else tx.delete(slot);}tx.set(ref,record);{Map<String,Object> projection=new HashMap<>(record);projection.remove("history");projection.remove("cost");projection.remove("original");tx.set(db.collection("eventStaffBookings").document(ref.getId()),projection);}return true;}));try{ops.syncBrief(ref.getId(),data);}catch(Exception briefError){android.util.Log.w("MHS","Team summary sync pending");}return ref.getId();},key->{records();new AlertDialog.Builder(this).setTitle("confirmed".equals(data.get("status"))?"✓ बुकिंग Confirm हो गई":"✓ बुकिंग सेव हुई").setMessage(("pending".equals(data.get("status"))?"स्थिति: Pending (अभी पक्की नहीं)\n":"स्थिति: "+data.get("status")+"\n")+"Booking ID: "+key).setPositiveButton("ठीक है",null).show();});}
 String span(DocumentSnapshot b){Object raw=b.get("days");if(raw instanceof List&&((List<?>)raw).size()>1){List<?> days=(List<?>)raw;return str(b,"date")+" से "+days.get(days.size()-1);}return str(b,"date");}
 String listed(DocumentSnapshot b,String field){Object raw=b.get(field);if(!(raw instanceof List))return "";StringBuilder x=new StringBuilder();for(Object a:(List<?>)raw){if(a instanceof String)x.append(" • ").append(a).append("\n");else if(a instanceof Map){Object n=((Map<?,?>)a).get("name");if(n!=null)x.append(" • ").append(n).append("\n");}}return x.toString();}
 String publicMenu(DocumentSnapshot b){return str(b,"menu").replaceAll("(?im)^ *Pricing:.*$","").trim();}
 String summary(DocumentSnapshot b){return "Mirzapur Catering & Events\nBooking ID: "+b.getId()+"\n"+str(b,"status").toUpperCase(Locale.ROOT)+"\n"+str(b,"name")+" · "+str(b,"mobile")+"\n"+str(b,"venueName")+" · "+str(b,"event")+(str(b,"address").isEmpty()?"":"\n"+str(b,"address"))+"\n"+span(b)+" · "+str(b,"time")+"\nमेहमान: "+num(b,"guests")+"\nकुल: "+money(num(b,"amount")+num(b,"extras"))+"\nजमा: "+money(num(b,"advance"))+"\nबकाया: "+money(num(b,"amount")+num(b,"extras")-num(b,"advance"))+"\nभुगतान: "+str(b,"dueDate")+(publicMenu(b).isEmpty()?"":"\n\nमेन्यू / सेवाएँ\n"+publicMenu(b))+(listed(b,"services").isEmpty()?"":"\n\nअतिरिक्त सेवाएँ\n"+listed(b,"services"))+(listed(b,"facilities").isEmpty()?"":"\n\nसुविधाएँ\n"+listed(b,"facilities"))+(listed(b,"terms").isEmpty()?"":"\n\nबुकिंग नियम\n"+listed(b,"terms"))+(str(b,"notes").isEmpty()?"":"\n\nविशेष निर्देश\n"+str(b,"notes"));}
 LinearLayout band(LinearLayout l){LinearLayout r=new LinearLayout(this);l.addView(r,new LinearLayout.LayoutParams(-1,-2));return r;}
 void quick(LinearLayout r,String title,Runnable action){TextView x=button(r,title,action,title.contains("＋"));LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(0,dp(45),1);p.setMargins(dp(2),dp(5),dp(2),0);x.setLayoutParams(p);}
 String indian(String d){return d!=null&&d.length()==10?d.substring(8)+"-"+d.substring(5,7)+"-"+d.substring(0,4):d;}
 void fold(LinearLayout l,String title,String value){if(value==null||value.trim().isEmpty())return;LinearLayout c=card(l);TextView h=text(c,title+"   ＋",15,RED,true),body=text(c,value.trim().replace("Kitchen Utensil: ",""),14,INK,false);h.setMinHeight(dp(32));h.setGravity(16);body.setVisibility(8);c.setOnClickListener(x->{boolean open=body.getVisibility()!=0;body.setVisibility(open?0:8);h.setText(title+(open?"   −":"   ＋"));});}
 String detailOrigin=""; DocumentSnapshot lastDetail;
 void detail(DocumentSnapshot b){
  if(currentPage.equals("बुकिंग रिकॉर्ड")||currentPage.equals("उपलब्धता कैलेंडर")||currentPage.equals("टीम डैशबोर्ड"))detailOrigin=currentPage;lastDetail=b;
  page("बुकिंग विवरण",true);LinearLayout c=card(main);String state=str(b,"status");
  if(!state.equals("cancelled")&&(owner||ops.hasMine(b)))button(main,"पार्टी की तैयारी और काम  ›",()->prep.open(b),true);
  text(c,str(b,"venueName")+"  ·  "+str(b,"event"),18,INK,true);
  text(c,state.equals("confirmed")?"✓ बुकिंग पक्की":state.equals("cancelled")?"रद्द":state.equals("completed")?"पूर्ण":"लंबित",14,state.equals("confirmed")?0xff146644:RED,true);
  text(c,span(b).replace(str(b,"date"),indian(str(b,"date")))+"  ·  "+num(b,"guests")+" मेहमान",15,INK,true);
  text(c,str(b,"time"),14,MUTE,false);
 text(c,"बुकिंग • "+(str(b,"createdByName").isEmpty()?"पुराना रिकॉर्ड":str(b,"createdByName")),13,MUTE,false);
 if(owner&&b.get("history") instanceof List)for(Object item:(List<?>)b.get("history"))if(item instanceof Map){Map h=(Map)item;if("payment".equals(h.get("kind"))){TextView row=new TextView(this);row.setTextColor(INK);c.addView(row);String actor=String.valueOf(h.get("recordedBy")),pay="₹"+h.get("change")+" • "+h.get("method")+" • "+h.get("date")+"\n"+h.get("recordedAt")+" • ";row.setText(pay+(actor.equals(user.getUid())?"Owner":actor));if(!actor.equals(user.getUid())&&!actor.contains("/"))db.collection("eventTeam").document(actor).get().addOnSuccessListener(m->{if(m.exists())row.setText(pay+str(m,"name"));});}}if(!str(b,"address").isEmpty())text(c,str(b,"address"),14,MUTE,false);
  text(c,str(b,"name")+"  ·  "+str(b,"mobile"),15,INK,true);
  TextView ref=text(c,"#"+b.getId().substring(0,Math.min(7,b.getId().length()))+"  ·  आईडी कॉपी करें",13,RED,true);
  ref.setOnClickListener(x->{((android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(android.content.ClipData.newPlainText("ID",b.getId()));Toast.makeText(this,"आईडी कॉपी हुई",0).show();});
  long sum=num(b,"amount")+num(b,"extras"),paid=num(b,"advance");LinearLayout r=band(main);
  metric(r,"कुल बिल",money(sum),0xffe6edff,INK);metric(r,"जमा",money(paid),0xffdbf5ea,0xff17664a);metric(r,"बकाया",money(sum-paid),0xffffe4da,RED);
  ProgressBar bar=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);bar.setProgress(sum>0?(int)Math.min(100,100.0*paid/sum):0);bar.setProgressTintList(ColorStateList.valueOf(0xff19835a));main.addView(bar,-1,dp(12));
  if(!str(b,"dueDate").isEmpty())text(main,"भुगतान की तारीख  ·  "+indian(str(b,"dueDate")),13,MUTE,true);
  LinearLayout row=band(main);quick(row,"कॉल",()->launch(new Intent(Intent.ACTION_DIAL,Uri.parse("tel:"+str(b,"mobile")))));quick(row,"WhatsApp",()->launch(new Intent(Intent.ACTION_VIEW,Uri.parse("https://wa.me/91"+str(b,"mobile")+"?text="+Uri.encode(summary(b))))));quick(row,"PDF",()->print(summary(b)));
  if(owner&&state.equals("pending"))button(main,"✓ बुकिंग Confirm करें",()->{confirmOnOpen=true;openBooking(b);},true);
  if(!state.equals("cancelled")&&remainingBill(b)>0)button(main,"＋ जमा रकम जोड़ें",()->payment(b),true);
  desk.booking(b);
  StringBuilder history=new StringBuilder();Object entries=b.get("history");if(entries instanceof List)for(Object obj:(List<?>)entries)if(obj instanceof Map){Map<?,?> entry=(Map<?,?>)obj;Object change=entry.get("change");if(change instanceof Number&&((Number)change).longValue()!=0){String when=String.valueOf(entry.get("recordedAt"));history.append(indian(when.substring(0,Math.min(10,when.length())))).append("   ·   ").append(money(((Number)change).longValue())).append("\n");}}fold(main,"भुगतान का इतिहास",history.toString());fold(main,"मेन्यू और सेवाएँ",publicMenu(b));fold(main,"अतिरिक्त सेवाएँ",listed(b,"services"));StringBuilder items=new StringBuilder(),fac=new StringBuilder();for(String line:listed(b,"facilities").split("\n"))(line.contains("Kitchen Utensil")?items:fac).append(line).append("\n");
  fold(main,"सुविधाएँ",fac.toString());fold(main,"किचन और बर्तन",items.toString());fold(main,"नियम",listed(b,"terms"));fold(main,"विशेष निर्देश",str(b,"notes"));
  if(owner){text(main,"दर्ज खर्च  ·  "+money(ops.cost(b)),15,MUTE,true);LinearLayout edit=band(main);quick(edit,"रकम",()->adjust(b));quick(edit,"हिसाब",()->ops.book(b,null));quick(edit,"बदलें",()->openBooking(b));}
 }
 void expenses(DocumentSnapshot booking){if(!owner)return;if(tools==null)tools=new OwnerTools(this);OwnerTools o=tools;page("खर्च और मुनाफा",true);ArrayList<Map<String,Object>> items=new ArrayList<>();boolean finalized=false;Object history=booking.get("history");if(history instanceof List)for(Object entry:(List<?>)history)if(entry instanceof Map&&"expenses".equals(((Map<?,?>)entry).get("kind"))){items=o.objects(((Map<?,?>)entry).get("items"));finalized=Boolean.TRUE.equals(((Map<?,?>)entry).get("finalized"));}if(items.isEmpty()&&num(booking,"cost")>0)items.add(map("name","Previous recorded cost","amount",num(booking,"cost")));final ArrayList<Map<String,Object>> rows=items;LinearLayout overview=card(main);text(overview,str(booking,"name"),20,INK,true);text(overview,"तय बिल "+money(num(booking,"amount"))+" · जमा "+money(num(booking,"advance")),14,MUTE,false);LinearLayout list=card(main);text(list,"वास्तविक खर्च",18,INK,true);LinearLayout entries=new LinearLayout(this);entries.setOrientation(1);list.addView(entries);LinearLayout bill=card(main);text(bill,"अतिरिक्त बिल",18,INK,true);EditText extras=input(bill,"अतिरिक्त रकम ₹",""+num(booking,"extras"),2),reason=o.multi(bill,"अतिरिक्त बिल का कारण",str(booking,"extraReason"));CheckBox complete=o.check(bill,"सभी खर्च फाइनल",finalized);TextView totals=text(overview,"",17,RED,true);Runnable calculate=()->{long cost=0;for(Map<String,Object> item:rows)cost+=o.n(item,"amount",0);long x=Math.max(0,parse(extras)),total=num(booking,"amount")+x;totals.setText("कुल खर्च "+money(cost)+"\nकुल बिल "+money(total)+"\nबकाया "+money(total-num(booking,"advance"))+"\nमुनाफा "+money(total-cost));};Runnable render=new Runnable(){public void run(){entries.removeAllViews();for(Map<String,Object> item:rows){LinearLayout p=card(entries);text(p,o.val(item,"name")+" · "+money(o.n(item,"amount",0)),15,INK,true);button(p,"बदलें",()->expenseItem(rows,item,()->{complete.setChecked(false);run();}),false);}calculate.run();}};render.run();button(list,"＋ खर्च जोड़ें",()->expenseItem(rows,null,()->{complete.setChecked(false);render.run();}),false);extras.addTextChangedListener(new android.text.TextWatcher(){public void beforeTextChanged(CharSequence s,int st,int c,int f){}public void onTextChanged(CharSequence s,int st,int b,int c){complete.setChecked(false);calculate.run();}public void afterTextChanged(android.text.Editable e){}});button(main,"खर्च सुरक्षित करें",()->{try{long extra=o.integer(extras,0,1000000000),cost=0;String explanation=value(reason);o.need(rows.size()<=60&&explanation.length()<=1000&&(extra==0||!explanation.isEmpty())&&num(booking,"amount")+extra>=num(booking,"advance"),"अतिरिक्त बिल, भुगतान और कारण जाँचें।");for(Map<String,Object> item:rows)cost+=o.n(item,"amount",0);long finalCost=cost;boolean done=complete.isChecked();run("वास्तविक खर्च सेव कर रहे हैं…",()->{requireSession();if(!owner)throw new IllegalArgumentException("Owner अनुमति जरूरी है।");await(db.runTransaction(tx->{DocumentSnapshot latest=tx.get(booking.getReference());if(!latest.exists()||!Objects.equals(latest.getTimestamp("updatedAt"),booking.getTimestamp("updatedAt")))throw new FirebaseFirestoreException("Record changed",FirebaseFirestoreException.Code.ABORTED);ArrayList<Object> h=new ArrayList<>();Object raw=latest.get("history");if(raw instanceof List)for(Object event:(List<?>)raw)if(!(event instanceof Map&&"expenses".equals(((Map<?,?>)event).get("kind"))))h.add(event);h.add(map("kind","expenses","recordedAt",now(),"items",rows,"finalized",done));if(h.size()>500)throw new FirebaseFirestoreException("History limit",FirebaseFirestoreException.Code.ABORTED);String uid=user.getUid();Map<String,Object> updates=map("cost",finalCost,"extras",extra,"extraReason",extra==0?"":explanation,"history",h,"updatedAt",FieldValue.serverTimestamp(),"updatedBy",uid);tx.update(booking.getReference(),updates);tx.update(db.collection("eventStaffBookings").document(booking.getId()),map("extras",extra,"extraReason",extra==0?"":explanation,"updatedAt",FieldValue.serverTimestamp(),"updatedBy",uid));return true;}));return true;},x->records());}catch(Exception e){line(e.getMessage());}},true);}
 void expenseItem(ArrayList<Map<String,Object>> rows,Map<String,Object> item,Runnable render){LinearLayout form=new LinearLayout(this);form.setOrientation(1);form.setPadding(dp(16),0,dp(16),dp(16));EditText name=input(form,"खर्च का नाम",item==null?"":String.valueOf(item.get("name")),1),amount=input(form,"रकम ₹",item==null?"":String.valueOf(item.get("amount")),2);AlertDialog d=new AlertDialog.Builder(this).setTitle("खर्च विवरण").setView(form).setNegativeButton("वापस",null).setNeutralButton("हटाएँ",(x,i)->{rows.remove(item);render.run();}).setPositiveButton("जोड़ें",null).create();d.setOnShowListener(v->d.getButton(-1).setOnClickListener(w->{String n=value(name);long cost=parse(amount);if(n.isEmpty()||n.length()>100||cost<0||rows.size()>=60&&item==null){line("खर्च का नाम और रकम जाँचें।");return;}Map<String,Object> next=map("name",n,"amount",cost);if(item==null)rows.add(next);else rows.set(rows.indexOf(item),next);d.dismiss();render.run();}));d.show();}
 void adjust(DocumentSnapshot booking){if(!owner)return;page("रकम और खर्च",true);text(main,str(booking,"name"),22,INK,true);EditText agreed=input(main,"अंतिम तय रकम ₹",""+num(booking,"amount"),2),cost=input(main,"पुराने खर्च ₹ • नए खर्च हिसाब में देखें",""+num(booking,"cost"),2);cost.setEnabled(false);button(main,"बदलाव सेव करें",()->{long newAmount=parse(agreed),newCost=parse(cost);if(newAmount<=0||newCost<0){line("रकम जाँचें।");return;}run("सुरक्षित बदलाव कर रहे हैं…",()->{requireSession();if(!owner)throw new IllegalArgumentException("Owner की अनुमति जरूरी है।");String uid=user.getUid();DocumentReference ref=db.collection("eventBookings").document(booking.getId());await(db.runTransaction(tx->{DocumentSnapshot old=tx.get(ref);if(!old.exists()||!Objects.equals(old.getTimestamp("updatedAt"),booking.getTimestamp("updatedAt"))||newAmount+num(old,"extras")<num(old,"advance"))throw new FirebaseFirestoreException("Booking changed",FirebaseFirestoreException.Code.ABORTED);Map<String,Object> update=map("amount",newAmount,"cost",newCost,"updatedAt",FieldValue.serverTimestamp(),"updatedBy",uid,"history",FieldValue.arrayUnion(map("recordedAt",now(),"received",num(old,"advance"),"change",0L,"amount",newAmount,"extras",num(old,"extras"),"status",str(old,"status"))));tx.update(ref,update);tx.update(db.collection("eventStaffBookings").document(booking.getId()),map("amount",newAmount,"updatedAt",FieldValue.serverTimestamp(),"updatedBy",uid));return true;}));return true;},ok->records());},true);}
 void companyQR(){companyQR(0);}
 void companyQR(long charge){
 DocumentReference ref=db.collection("eventConfig").document("upi");
 run("UPI…",()->{requireSession();return await(ref.get(Source.SERVER));},d->{
 LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);box.setPadding(32,16,32,16);
 String id=d.exists()?str(d,"vpa"):"",payee=d.exists()?str(d,"payee"):"";
 String label=payee.isEmpty()?"Mirzapur Catering":payee;
 if(!id.isEmpty())text(box,label+(charge>0?" · "+money(charge):""),20,INK,true);
 if(!id.isEmpty()){try{
 com.google.zxing.common.BitMatrix code=new com.google.zxing.qrcode.QRCodeWriter().encode("upi://pay?pa="+android.net.Uri.encode(id)+"&pn="+android.net.Uri.encode(label)+(charge>0?"&am="+charge+".00":"")+"&cu=INR",com.google.zxing.BarcodeFormat.QR_CODE,600,600);
 android.graphics.Bitmap img=android.graphics.Bitmap.createBitmap(600,600,android.graphics.Bitmap.Config.RGB_565);
 for(int y=0;y<600;y++)for(int x=0;x<600;x++)img.setPixel(x,y,code.get(x,y)?0xff000000:0xffffffff);
 ImageView view=new ImageView(this);view.setAdjustViewBounds(true);view.setImageBitmap(img);box.addView(view);
 }catch(Exception e){line("QR नहीं बना");return;}}
 text(box,id.isEmpty()?"UPI ID सेट नहीं है":id+" • भुगतान से पहले नाम जाँचें",16,INK,true);
 android.app.AlertDialog.Builder dlg=new android.app.AlertDialog.Builder(this).setTitle("कंपनी UPI").setView(box).setNegativeButton("बंद",null);
 if(owner){EditText payName=input(box,"भुगतान पाने वाले का नाम",payee,1),field=input(box,"कंपनी UPI ID",id,1);dlg.setPositiveButton("सेव",(di,which)->{String v=value(field),pn=value(payName).trim();if(pn.isEmpty()||pn.length()>80){line("नाम डालें • अधिकतम 80 अक्षर");return;}if(!v.matches("^[A-Za-z0-9._-]{2,80}@[A-Za-z0-9.-]{2,40}$")){line("UPI ID जाँचें");return;}run("सेव…",()->{requireSession();return await(ref.set(map("vpa",v,"payee",pn)));},ok->companyQR());});}android.widget.ScrollView sheet=new android.widget.ScrollView(this);sheet.addView(box);dlg.setView(sheet);dlg.show();});}
 void payment(DocumentSnapshot b){
  long due=remainingBill(b);
  if(due<=0||"cancelled".equals(str(b,"status"))){line("इस बुकिंग पर पेमेंट बाकी नहीं है।");return;}
  if(currentPage.equals("बुकिंग रिकॉर्ड")||currentPage.equals("टीम डैशबोर्ड"))lastDetail=null;
  page("जमा रकम जोड़ें",true);
  LinearLayout box=card(main);
  text(box,str(b,"name")+" · "+str(b,"mobile"),18,INK,true);
  text(box,str(b,"venueName")+" · "+indian(str(b,"date")),14,MUTE,false);
  text(box,"बकाया "+money(due),22,RED,true);
  EditText input=input(box,"अभी मिले ₹","",2);
  TextView left=text(box,"ग्राहक से मिली रकम लिखें।",15,INK,true);
  input.addTextChangedListener(new android.text.TextWatcher(){
   public void beforeTextChanged(CharSequence s,int a,int c,int f){}
   public void onTextChanged(CharSequence s,int a,int p,int c){
    long n=parse(input);left.setText(n>0&&n<=due?"इसके बाद बकाया "+money(due):"₹1 से "+money(due)+" तक भरें।");
   }
   public void afterTextChanged(android.text.Editable e){}
  });
  Spinner method=select(box,"माध्यम",new String[]{"Cash","UPI","Bank Transfer","Other"});
  LinearLayout actions=band(box);
  quick(actions,"पूरा बकाया भरें",()->input.setText(String.valueOf(due)));
  quick(actions,"UPI QR",()->{long n=parse(input);method.setSelection(1);companyQR(n>0&&n<=due?n:0);});
  EditText paymentDay=input(box,"भुगतान की तारीख",today(),1);
  paymentDay.setFocusable(false);
  paymentDay.setOnClickListener(v->new BookingCalendar(this,"","भुगतान की तारीख",value(paymentDay),true,(d,bk)->paymentDay.setText(d)).show());
  button(box,"पेमेंट सेव करें",()->{
   long amt=parse(input);
   if(amt<=0||amt>due||value(paymentDay).compareTo(today())>0){line("रकम और भुगतान की तारीख जाँचें।");return;}
   String paidDate=value(paymentDay),mode=(String)method.getSelectedItem(),receiver=owner?"ऑफिस":memberName,at=now();
   run("पेमेंट सेव कर रहे हैं…",()->{
    requireSession();boolean own=owner;String uid=user.getUid();
    DocumentReference primary=db.collection("eventBookings").document(b.getId()),projection=db.collection("eventStaffBookings").document(b.getId());
    await(db.runTransaction(tx->{
     DocumentSnapshot old=tx.get(own?primary:projection);
     if(!old.exists()||!sameBill(b,old))throw new FirebaseFirestoreException("बुकिंग उपलब्ध नहीं या बकाया बदल गया है। बुकिंग दोबारा खोलें।",FirebaseFirestoreException.Code.ABORTED);
     long prior=num(old,"advance");
     Map<String,Object> entry=map("kind","payment","recordedAt",at,"date",paidDate,"method",mode,"change",amt,"received",prior+amt,"amount",num(old,"amount"),"extras",num(old,"extras"),"status",str(old,"status"),"recordedBy",uid),change=map("advance",prior+amt,"updatedAt",FieldValue.serverTimestamp(),"updatedBy",uid);
     Map<String,Object> primaryChange=new HashMap<>(change);primaryChange.put("history",FieldValue.arrayUnion(entry));
     tx.update(primary,primaryChange);tx.update(projection,change);return true;
    }));
    return true;
   },ok->{
    lastDetail=null;
    String slip="MIRZAPUR CATERING & EVENTS\nभुगतान रसीद\n"+str(b,"name")+" · "+str(b,"venueName")+
     "\nकार्यक्रम "+indian(span(b))+"\nभुगतान "+indian(paidDate)+" · "+mode+"\nअभी जमा "+money(amt)+
     "\nकुल रकम "+money(num(b,"amount")+num(b,"extras"))+"\nकुल जमा "+money(num(b,"advance")+amt)+
     "\nउस समय बकाया "+money(due-amt)+"\nरकम ली · "+receiver+"\nबुकिंग "+b.getId()+"\nसंदर्भ "+at.replaceAll("[^0-9]","");
    page("पेमेंट सेव हो गया",true);
    TextView copy=text(card(main),slip,16,INK,false);copy.setTextIsSelectable(true);
    if(str(b,"mobile").matches("[6-9][0-9]{9}"))button(main,"WhatsApp पर रसीद भेजें",()->launch(new Intent(Intent.ACTION_VIEW,Uri.parse("https://wa.me/91"+str(b,"mobile")+"?text="+Uri.encode(slip)))),true);
    button(main,"रसीद कॉपी करें",()->{((android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(android.content.ClipData.newPlainText("रसीद",slip));line("रसीद कॉपी हो गई।");},false);
    button(main,"बुकिंग सूची",this::records,false);
   });
  },true);
 }
 boolean sameBill(DocumentSnapshot shown,DocumentSnapshot fresh){
  for(String key:new String[]{"name","mobile","date","venueId","status"})if(!str(shown,key).equals(str(fresh,key)))return false;
  for(String key:new String[]{"amount","advance","extras"})if(num(shown,key)!=num(fresh,key))return false;
  return true;
 }
 void print(String content){
  PrintManager mgr=(PrintManager)getSystemService(PRINT_SERVICE);
  mgr.print("Mirzapur booking",new PrintDocumentAdapter(){
   android.text.StaticLayout documentLayout;
   int pageCount;
   public void onLayout(PrintAttributes a,PrintAttributes b,CancellationSignal c,LayoutResultCallback cb,Bundle extras){
    if(c.isCanceled()){cb.onLayoutCancelled();return;}
    android.text.TextPaint paint=new android.text.TextPaint(Paint.ANTI_ALIAS_FLAG);paint.setColor(INK);paint.setTextSize(13);
    documentLayout=android.text.StaticLayout.Builder.obtain(content,0,content.length(),paint,515).setLineSpacing(5,1).build();
    pageCount=Math.max(1,(documentLayout.getHeight()+749)/750);
    cb.onLayoutFinished(new PrintDocumentInfo.Builder("Mirzapur-booking.pdf").setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT).setPageCount(pageCount).build(),true);
   }
   public void onWrite(PageRange[] requested,ParcelFileDescriptor fd,CancellationSignal cancellation,WriteResultCallback cb){
    PdfDocument doc=new PdfDocument();ArrayList<PageRange> written=new ArrayList<>();
    try(FileOutputStream out=new FileOutputStream(fd.getFileDescriptor())){
     for(int index=0;index<pageCount;index++){
      if(cancellation.isCanceled()){cb.onWriteCancelled();return;}
      boolean selected=false;for(PageRange range:requested)if(index>=range.getStart()&&index<=range.getEnd())selected=true;if(!selected)continue;
      PdfDocument.Page page=doc.startPage(new PdfDocument.PageInfo.Builder(595,842,index+1).create());Canvas canvas=page.getCanvas();canvas.save();canvas.clipRect(40,40,555,790);canvas.translate(40,40-index*750);documentLayout.draw(canvas);canvas.restore();Paint footer=new Paint(Paint.ANTI_ALIAS_FLAG);footer.setTextSize(10);footer.setColor(MUTE);canvas.drawText("Mirzapur Catering & Events  •  "+(index+1)+"/"+pageCount,40,820,footer);doc.finishPage(page);written.add(new PageRange(index,index));
     }
     doc.writeTo(out);cb.onWriteFinished(written.toArray(new PageRange[0]));
    }catch(Exception e){cb.onWriteFailed("PDF unavailable");}finally{doc.close();}
   }
  },null);
 }
 @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request==826){if(result==RESULT_OK)connect(null,null,false);else expire("सुरक्षा जाँच रद्द हुई।");return;}if(request==825&&result==RESULT_OK)desk.speech(data);if(request==823&&result==RESULT_OK&&data!=null&&user!=null)desk.photo(data.getData());if(request==701&&result==RESULT_OK&&data!=null&&user!=null&&applyQuote!=null)applyQuote.accept(data);if(request==702&&result==RESULT_OK&&tools!=null)tools.imageResult(data);}
 void more(){page("प्रबंधन",true);if(tools==null)tools=new OwnerTools(this);text(main,memberName,20,INK,true);shortcut(main,"काम की सूचनाएँ",Duty.enabled(this,user.getUid())?duty.state:"सूचनाएँ बंद हैं",this::notifications);shortcut(main,"आज और बकाया","कार्यक्रम और भुगतान",desk::agenda);shortcut(main,"फॉलो-अप","आने वाली याद दिलाने की तारीखें",desk::reminders);shortcut(main,"सहायक","काम और हिसाब खोजें",desk::assistant);if(owner){shortcut(main,"बिजनेस रिपोर्ट","महीने और साल का हिसाब",desk::reports);shortcut(main,"साप्ताहिक कार्यक्रम","इस सप्ताह की बुकिंग",()->{page("साप्ताहिक कार्यक्रम",true);weeklyChart();});}text(main,"कार्यक्रम प्रबंधन",17,INK,true);shortcut(main,"ऐप अपडेट जाँचें",AppUpdates.version(this),()->AppUpdates.check(this,true));shortcut(main,"कैलेंडर","बुकिंग की तारीखें",this::calendar);shortcut(main,"कैटरिंग कोटेशन","मेन्यू से अनुमान बनाएं",this::startQuote);if(owner){text(main,"Owner नियंत्रण",17,INK,true);shortcut(main,"वेन्यू","पैकेज, फोटो, नियम और रेट",tools::venueList);shortcut(main,"मेन्यू और कैटरिंग","आइटम, श्रेणी और लागत",tools::catalogue);shortcut(main,"अतिरिक्त सेवाएँ","डीजे, कुर्सी और अन्य रेट",tools::services);shortcut(main,"कैटरिंग पूछताछ","सभी अनुरोध और भुगतान",tools::requests);shortcut(main,"टीम और अनुमतियाँ","Agent",tools::team);shortcut(main,"बिजनेस सेटिंग","WhatsApp और संपर्क",tools::settings);}if(owner)shortcut(main,"सुरक्षित बैकअप","इस फोन की पिछली कॉपियाँ",desk::backups);
 String lockKey="lock-"+user.getUid();SharedPreferences pref=getSharedPreferences("prefs17",0);
 if(((KeyguardManager)getSystemService(KEYGUARD_SERVICE)).isDeviceSecure()){
 boolean locked=pref.getBoolean(lockKey,false);
 shortcut(main,locked?"फोन लॉक की जाँच हटाएँ":"फोन लॉक की जाँच चालू करें","सेव लॉगिन खोलते समय फोन का PIN या पैटर्न",()->{pref.edit().putBoolean(lockKey,!locked).apply();more();});
 }
 shortcut(main,"अपना पासवर्ड बदलें","खाता सुरक्षा",tools::ownPassword);button(main,"लॉगआउट",()->new AlertDialog.Builder(this).setTitle("लॉगआउट करें?").setNegativeButton("वापस",null).setPositiveButton("लॉगआउट",(d,i)->logoutTeam()).show(),false);}
 void shortcut(LinearLayout parent,String name,String sub,Runnable action){LinearLayout c=card(parent);c.setOrientation(0);c.setGravity(Gravity.CENTER_VERTICAL);LinearLayout icon=new LinearLayout(this);icon.setGravity(Gravity.CENTER);icon.setBackground(bg(0xfffae8ed,12));c.addView(icon,new LinearLayout.LayoutParams(dp(42),dp(42)));TextView mark=text(icon,"›",24,RED,true);LinearLayout words=new LinearLayout(this);words.setOrientation(1);words.setPadding(dp(13),0,dp(5),0);c.addView(words,new LinearLayout.LayoutParams(0,-2,1));text(words,name,17,INK,true);text(words,sub,12,MUTE,false);c.setOnClickListener(v->{if(!busy)action.run();});c.setContentDescription(name);}
 @Override public void onBackPressed(){if(user==null){if(auth.getCurrentUser()!=null||busy)moveTaskToBack(true);else finish();return;}
 if(currentPage.equals("टीम डैशबोर्ड")){moveTaskToBack(true);return;}
 if(busy)return;
 if(currentPage.equals("बुकिंग विवरण")){
  if(detailOrigin.equals("बुकिंग रिकॉर्ड")){records();return;}
  if(detailOrigin.equals("उपलब्धता कैलेंडर")){calendar();return;}
 }
 if(lastDetail!=null&&Arrays.asList("खर्च और मुनाफा","रकम और खर्च","जमा रकम जोड़ें","बुकिंग संपादन").contains(currentPage)){detail(lastDetail);return;}
 dashboard();}
 void advanced(){new AlertDialog.Builder(this).setTitle("Advanced टीम पैनल").setMessage("यह सुरक्षित मौजूदा वेबसाइट खोलेगा। अलग लॉगिन से वर्तमान ऐप सेशन समाप्त हो सकता है।").setPositiveButton("खोलें",(d,i)->launch(new Intent(Intent.ACTION_VIEW,Uri.parse("https://gomirzapurhomeservice.com/event-admin.html")))).setNegativeButton("वापस",null).show();}
 @Override protected void onDestroy(){duty.stop();prep.stop();ops.stop();epoch++;if(rateEngine!=null){rateEngine.destroy();rateEngine=null;}if(deviceWatch!=null)deviceWatch.remove();if(roleWatch!=null)roleWatch.remove();worker.shutdownNow();super.onDestroy();}
}



package com.mirzapur.catering;
import android.app.*;
import android.content.*;
import android.graphics.*;
import android.net.Uri;
import android.os.*;
import android.widget.*;
import android.view.*;
import com.google.firebase.firestore.*;
import java.util.*;
import java.io.*;
import org.json.*;
import java.text.SimpleDateFormat;
import java.security.KeyStore;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import android.security.keystore.*;

final class Desk {
 final TeamActivity a;
 Desk(TeamActivity a){this.a=a;}
 String uid(){return a.user.getUid();}
 String s(DocumentSnapshot b,String k){return a.str(b,k);}
 long debt(DocumentSnapshot b){return a.num(b,"amount")+a.num(b,"extras")-a.num(b,"advance");}
 boolean active(DocumentSnapshot b){return !"cancelled".equals(s(b,"status"));}
 void say(String t){Toast.makeText(a,t,Toast.LENGTH_LONG).show();}
 void home(){
  LinearLayout c=a.card(a.main);
  a.text(c,"आज का काम",18,a.INK,true);c.setBackground(a.bg(0xffffefd0,16));
  int count=0,late=0;long due=0;
  for(DocumentSnapshot b:a.bookings)if(active(b)){
   if(today(b))count++;
   if(debt(b)>0&&!s(b,"dueDate").isEmpty()&&s(b,"dueDate").compareTo(a.today())<=0){late++;due+=debt(b);}
  }
  a.text(c,count+" कार्यक्रम"+(a.owner?"   ·   "+late+" भुगतान बाकी   ·   "+a.money(due):""),14,a.RED,true);
  LinearLayout r=a.band(c);a.quick(r,"आज और बकाया",this::agenda);a.quick(r,"रिमाइंडर",this::reminders);
  LinearLayout b=a.band(c);a.quick(b,"सहायक",this::assistant);if(a.owner)a.quick(b,"महीने की रिपोर्ट",this::reports);
  
  String key="notify-"+uid();
  if(!a.getSharedPreferences("prefs17",0).getBoolean(key,false))a.button(c,"🔔 काम और भुगतान की सूचना चालू करें",()->{
   if(Build.VERSION.SDK_INT>=33&&a.checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0){a.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},824);return;}
   enable();
  },false);
  else {a.duty.delivery=a.text(c,a.duty.state,14,a.INK,true);a.duty.delivery.setOnClickListener(v->{a.duty.binding=false;a.duty.opt(true);});Alerts.schedule(a,uid());a.button(c,"फोन की सूचनाएँ बंद करें",()->{a.getSharedPreferences("prefs17",0).edit().remove(key).apply();Alerts.cancel(a,uid());a.duty.opt(false);a.dashboard();},false);}
 }
 boolean today(DocumentSnapshot b){return s(b,"date").equals(a.today())||b.get("days") instanceof List&&((List)b.get("days")).contains(a.today());}
 void enable(){if(a.user==null)return;a.getSharedPreferences("prefs17",0).edit().putBoolean("notify-"+uid(),true).apply();Alerts.schedule(a,uid());a.duty.opt(true);a.dashboard();}
 void agenda(){
  a.page("आज और बकाया",true);
  a.button(a.main,"तैयारी की चेकलिस्ट",()->a.prep.open(null),true);
  int n=0;
  for(DocumentSnapshot b:a.bookings)if(active(b)&&(today(b)||debt(b)>0)){
   LinearLayout c=a.card(a.main);n++;
   a.text(c,(today(b)?"आज  •  ":"")+s(b,"name")+"  ·  "+s(b,"venueName"),16,a.INK,true);
   a.text(c,a.indian(s(b,"date"))+"   ·   बाकी "+a.money(debt(b)),15,a.RED,true);
   a.button(c,"बुकिंग खोलें",()->a.detail(b),false);
   if(debt(b)>0)payment(c,b);
  }
  if(n==0)a.text(a.main,"आज कोई कार्यक्रम या बकाया नहीं है।",15,a.MUTE,false);
 }
 void payment(LinearLayout c,DocumentSnapshot b){
  a.text(c,"भुगतान की तारीख  "+a.indian(s(b,"dueDate")),13,a.MUTE,false);
  a.button(c,"WhatsApp पर भुगतान याद दिलाएँ",()->{
   String msg="नमस्ते "+s(b,"name")+" जी, "+a.indian(s(b,"date"))+" के "+s(b,"event")+" की शेष राशि "+a.money(debt(b))+" है। कृपया भुगतान की पुष्टि कर दें। धन्यवाद, Mirzapur Catering & Events";
   a.launch(new Intent(Intent.ACTION_VIEW,Uri.parse("https://wa.me/91"+s(b,"mobile")+"?text="+Uri.encode(msg))));
  },false);
 }
 void booking(DocumentSnapshot b){
  LinearLayout c=a.card(a.main);
  a.text(c,"बुकिंग के काम",17,a.INK,true);
  LinearLayout r=a.band(c);a.quick(r,"खरीद सूची",()->purchase(b));a.quick(r,"स्टाफ ड्यूटी",()->a.prep.duty(b));
  a.button(c,"इसी ग्राहक की नई बुकिंग",()->{a.repeat=b;a.newBooking();},false);
  a.button(c,"फॉलो-अप तय करें",()->schedule(b),false);
  if(active(b)&&debt(b)>0)payment(c,b);
 }
 void schedule(DocumentSnapshot b){
  Calendar day=Calendar.getInstance();day.add(Calendar.DATE,1);String id=uid();
  new DatePickerDialog(a,(v,y,m,d)->new TimePickerDialog(a,(w,h,min)->{
   day.set(y,m,d,h,min,0);day.set(Calendar.MILLISECOND,0);
   if(day.getTimeInMillis()<=System.currentTimeMillis()||a.user==null||!id.equals(uid())){say("आगे का समय चुनें");return;}
   a.getSharedPreferences("follow-"+id,0).edit().putLong(b.getId(),day.getTimeInMillis()).apply();
   say("फॉलो-अप सेव हुआ। फोन की सूचना के लिए डैशबोर्ड पर अनुमति दें।");reminders();
  },10,0,false).show(),day.get(Calendar.YEAR),day.get(Calendar.MONTH),day.get(Calendar.DATE)).show();
 }
 void reminders(){
  a.page("फॉलो-अप",true);SharedPreferences p=a.getSharedPreferences("follow-"+uid(),0);
  a.text(a.main,"इस फोन पर • इंटरनेट मिलने पर लगभग हर 30 मिनट में जाँच होगी।",13,a.MUTE,false);
  a.button(a.main,"नई पूछताछ • कैलेंडर रिमाइंडर",()->a.launch(new Intent(Intent.ACTION_INSERT,android.provider.CalendarContract.Events.CONTENT_URI).putExtra(android.provider.CalendarContract.Events.TITLE,"Catering • Follow-up").putExtra(android.provider.CalendarContract.EXTRA_EVENT_BEGIN_TIME,System.currentTimeMillis()+86400000)),false);
  ArrayList<DocumentSnapshot> list=new ArrayList<>(a.bookings);
  list.sort(Comparator.comparingLong(b->p.getLong(b.getId(),Long.MAX_VALUE)));
  for(DocumentSnapshot b:list)if(p.contains(b.getId())&&active(b)){
   LinearLayout c=a.card(a.main);long t=p.getLong(b.getId(),0);
   a.text(c,s(b,"name")+" · "+s(b,"event"),16,a.INK,true);
   a.text(c,new SimpleDateFormat("dd MMM, hh:mm a",Locale.ENGLISH).format(new Date(t)),14,t<System.currentTimeMillis()?a.RED:a.MUTE,true);
   a.button(c,"कॉल करें",()->a.launch(new Intent(Intent.ACTION_DIAL,Uri.parse("tel:"+s(b,"mobile")))),false);
   a.button(c,"समय बदलें",()->schedule(b),false);
   a.button(c,"बात हो गई",()->{p.edit().remove(b.getId()).apply();reminders();},true);
  }
  a.button(a.main,"बुकिंग चुनकर फॉलो-अप लगाएँ",a::records,false);
 }
 void reports(){
  if(!a.owner)return;a.page("कारोबार की रिपोर्ट",true);
  a.run("ताज़ा हिसाब…",()->{a.fetch();return true;},ok->{a.status.setVisibility(8);renderReports(false);});
 }
 void renderReports(boolean year){
  a.main.removeAllViews();a.main.addView(a.status);
  LinearLayout tabs=a.band(a.main);a.quick(tabs,"माह",()->renderReports(false));a.quick(tabs,"साल",()->renderReports(true));
  a.text(a.main,"कार्यक्रम की तारीख से • रद्द बुकिंग बाहर • बिल में से दर्ज खर्च घटाया गया है।",13,a.MUTE,false);
  TreeMap<String,long[]> months=new TreeMap<>(Collections.reverseOrder());
  for(DocumentSnapshot b:a.bookings)if(active(b)&&s(b,"date").length()>=7){
   long[] x=months.computeIfAbsent(s(b,"date").substring(0,year?4:7),k->new long[5]);x[0]++;x[1]+=a.num(b,"amount")+a.num(b,"extras");x[2]+=a.num(b,"advance");x[3]+=a.ops.cost(b);if(a.ops.cost(b)==0)x[4]++;
  }
  if(months.isEmpty())a.text(a.main,"कोई बुकिंग नहीं",15,a.MUTE,false);
  months.forEach((k,x)->{
   LinearLayout c=a.card(a.main);a.text(c,k+"  ·  "+x[0]+" बुकिंग",18,a.INK,true);
   a.text(c,"बिल "+a.money(x[1])+"   ·   जमा "+a.money(x[2]),14,a.INK,false);
   a.text(c,"खर्च "+a.money(x[3])+"   ·   बाकी "+a.money(x[1]-x[2]),14,a.INK,false);
   a.text(c,"अनुमानित मुनाफा  "+a.money(x[1]-x[3]),18,x[1]>=x[3]?0xff17664a:a.RED,true);
   a.ops.byAgent(c,k);
   if(x[4]>0)a.text(c,x[4]+" बुकिंग में खर्च शून्य है।",13,a.RED,false);
  });
 }
 void purchase(DocumentSnapshot b){
  a.page("खरीद सूची",true);
  String menu=s(b,"menu");long n=a.num(b,"guests");
  a.text(a.main,n+" मेहमान   ·   "+s(b,"event"),18,a.INK,true);
  a.fold(a.main,"चुना मेन्यू",menu);
  a.text(a.main,"मोटा अनुमान • दर्ज भोजन की संख्या के अनुसार। बिना संख्या वाले मेन्यू पर एक बार का अनुमान। हलवाई से मात्रा पक्की करें।",14,a.MUTE,false);
  String[][] items={{"paneer|पनीर","पनीर","65"},{"rice|chawal|चावल|राइस|बिरयानी|biryani","चावल","55"},{"dal |daal|दाल","दाल","35"},{"आलू|aloo|potato","आलू","70"},{"पूरी|puri|roti|रोटी|paratha|पराठ","आटा","85"},{"naan|नान|भटूर|bhatur","मैदा","80"},{"chole|छोले|चना","चना","55"},{"noodle|नूडल|चाउमीन","नूडल्स","50"},{"soup|सूप","सूप मिक्स","10"},{"coffee|कॉफी|tea|चाय","दूध (लीटर)","90"},{"दही|raita|रायता|curd","दही","70"},{"salad|सलाद","सलाद की सब्जी","60"},{"mix veg|मिक्स वेज","मिक्स सब्जी","90"},{"gulab jamun|गुलाब जामुन","गुलाब जामुन (पीस)","2000"},{"ice cream|आइसक्रीम","आइसक्रीम (लीटर)","100"}};
  LinearLayout c=a.card(a.main);ArrayList<EditText> lines=new ArrayList<>();
  for(String[] row:items){
   java.util.regex.Pattern product=java.util.regex.Pattern.compile(row[0],2);
   long portions=0,group=n;boolean used=false;
   for(String line:menu.split("\\n")){
    java.util.regex.Matcher m=java.util.regex.Pattern.compile("([0-9]{1,6})\\s+(guests|मेहमान)\\s*$",2).matcher(line);
    if(m.find()){group=Long.parseLong(m.group(1));used=false;continue;}
    if(!used&&product.matcher(line).find()){used=true;portions+=group;}
   }
   if(portions==0)continue;
   String unit=row[1].contains("(")?"":" (kg)";String item=row[1]+unit;
   lines.add(a.input(c,"मात्रा बदल सकते हैं",item+" • "+String.format(Locale.US,"%.2f",portions*Double.parseDouble(row[2])/1000),1));
  }
  if(lines.isEmpty())a.text(c,"मेन्यू से मात्रा नहीं मिली। नीचे सामान जोड़ें।",14,a.RED,false);
  EditText extra=a.input(c,"अन्य सामान और मात्रा","",android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_FLAG_MULTI_LINE);
  extra.getLayoutParams().height=a.dp(96);
  if(a.owner)a.button(a.main,"सूची के साथ काम सौंपें",()->{
   StringBuilder msg=new StringBuilder();for(EditText line:lines)if(!a.value(line).isEmpty())msg.append(a.value(line)).append("\n");msg.append(a.value(extra));
   if(msg.length()>200){a.line("काम के नोट में 200 अक्षर तक भेजें या लिस्ट शेयर करें");return;}
   a.ops.choose(b,null,Arrays.asList("किराना"),msg.toString());
  },false);
  a.button(a.main,"लिस्ट शेयर करें",()->{
   StringBuilder msg=new StringBuilder(a.indian(s(b,"date"))+" • "+s(b,"venueName")+" • अनुमानित खरीद सूची\n");
   for(EditText line:lines)if(!a.value(line).isEmpty())msg.append(a.value(line)).append("\n");
   a.launch(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,msg.append(a.value(extra)).toString()),"सूची भेजें"));
  },true);
 }
 EditText voiceField;int voicePage;
 void speech(Intent data){
  if(data==null||voiceField==null||voicePage!=a.epoch)return;
  ArrayList<String> words=data.getStringArrayListExtra(android.speech.RecognizerIntent.EXTRA_RESULTS);
  if(words!=null&&!words.isEmpty())voiceField.setText(words.get(0));voiceField=null;
 }
 void assistant(){
  a.page("बुकिंग सहायक",true);LinearLayout c=a.card(a.main);
  a.text(c,"नाम या मोबाइल से हिसाब खोजें। आज, कल, बकाया, खर्च, चेकलिस्ट या मेन्यू के बारे में पूछें।",14,a.MUTE,false);
  EditText q=a.input(c,"आपका सवाल","",1);
  a.button(c,"बोलकर पूछें",()->{
   voiceField=q;voicePage=a.epoch;
   Intent request=new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
    .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL,android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
    .putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE,"hi-IN")
    .putExtra(android.speech.RecognizerIntent.EXTRA_PREFER_OFFLINE,true);
   try{a.startActivityForResult(request,825);}catch(Exception e){say("फोन पर वॉइस सुविधा उपलब्ध नहीं है। सवाल लिखें।");}
  },false);
  a.text(c,"फोन की वॉइस सेवा इस्तेमाल होगी। निजी जानकारी न बोलें।",12,a.MUTE,false);
  LinearLayout results=new LinearLayout(a);results.setOrientation(1);
  a.button(c,"पूछें",()->{
   results.removeAllViews();String query=a.value(q).toLowerCase(Locale.ROOT);
   if(query.length()<2){q.setError("सवाल लिखें");return;}
   String tomorrow=new SimpleDateFormat("yyyy-MM-dd",Locale.US).format(new Date(System.currentTimeMillis()+86400000));
   int matches=0;
   for(DocumentSnapshot b:a.bookings)if(active(b)){
    String name=s(b,"name").toLowerCase(Locale.ROOT);
    boolean hit=name.length()>1&&(query.contains(name)||name.contains(query))||query.length()>=4&&s(b,"mobile").contains(query);
    for(String part:name.split(" +"))if(part.length()>=3&&query.contains(part))hit=true;
    if(hit){a.bookingCard(results,b,true);matches++;}
   }
   if(matches>0)return;
   int intent=IntentModel.predict(query);
   if(intent==0){a.prep.open(null);return;}
   if(intent==1&&a.owner){reports();return;}
   if(intent==2){java.util.regex.Matcher qty=java.util.regex.Pattern.compile("[0-9]{2,5}").matcher(query);if(qty.find())a.quoteCount=Integer.parseInt(qty.group());a.newBooking();return;}
   if(intent==3){reminders();return;}
   if(intent<4){a.text(results,"नाम या तारीख के बारे में फिर पूछें।",14,a.RED,false);return;}
   for(DocumentSnapshot b:a.bookings)if(active(b)&&(intent==4?today(b):intent==5?tomorrow.equals(s(b,"date")):debt(b)>0)){
    a.bookingCard(results,b,true);matches++;
   }
   if(matches==0)a.text(results,"ऐसी कोई बुकिंग नहीं मिली।",15,a.MUTE,false);
  },true);a.main.addView(results);
 }
 // Small offline nearest-example classifier. No booking data leaves the phone.
 static class IntentModel {
  static String[] examples={"काम तैयारी चेकलिस्ट राशन task checklist tayari kaam","मुनाफा महीने कमाई खर्च रिपोर्ट profit expense mahina report","नई कोटेशन मेन्यू quotation quote menu booking बनाओ","फॉलो रिमाइंडर reminder follow","आज आजकी today aaj","कल tomorrow kal","बकाया बाकी भुगतान payment due pending baki"};
  static int predict(String query){
   int best=-1;double high=0;
   for(int i=0;i<examples.length;i++){
    double score=0;
    for(String sample:examples[i].split(" "))for(String word:query.split("[ ?।,]+")){
     if(word.equals(sample))score+=2;
     else if(word.length()>3&&sample.length()>3){
      int hits=0;for(int j=0;j+3<=word.length();j++)if(sample.contains(word.substring(j,j+3)))hits++;
      double f=2.0*hits/(sample.length()+word.length()-4);if(f>=.65)score+=f;
     }
    }
    if(score>high){high=score;best=i;}
   }return best;
  }
 }
 SecretKey key(String id)throws Exception{
  KeyStore k=KeyStore.getInstance("AndroidKeyStore");k.load(null);
  String alias="mce17_"+id;if(k.containsAlias(alias))return (SecretKey)k.getKey(alias,null);
  KeyGenerator g=KeyGenerator.getInstance("AES","AndroidKeyStore");
  g.init(new KeyGenParameterSpec.Builder(alias,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT).setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());return g.generateKey();
 }
 File folder(String id){File dir=new File(a.getNoBackupFilesDir(),"history-"+Uri.encode(id));dir.mkdirs();return dir;}
 String backupStatus="";
 void capture(String id,List<DocumentSnapshot> list){
  try{
   File dir=folder(id);File out=new File(dir,a.today()+".bak");
   if(list.isEmpty()){backupStatus="कोई बुकिंग नहीं";return;}
   JSONArray rows=new JSONArray();for(DocumentSnapshot b:list)rows.put(new JSONObject(b.getData()).put("bookingId",b.getId()));
   Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.ENCRYPT_MODE,key(id));
   byte[] data=c.doFinal(rows.toString().getBytes("UTF-8"));
   File tmp=new File(dir,"working.tmp");try(FileOutputStream f=new FileOutputStream(tmp)){f.write(c.getIV());f.write(data);f.getFD().sync();}
   if(!tmp.renameTo(out))throw new IOException();
   File[] files=dir.listFiles((d,n)->n.endsWith(".bak"));Arrays.sort(files);
   for(int j=0;j<files.length-7;j++)files[j].delete();
   backupStatus="अंतिम कॉपी • "+a.indian(a.today());
  }catch(Exception e){backupStatus="बैकअप सेव नहीं हुआ";}
 }
 void backups(){
  if(!a.owner)return;a.page("सुरक्षित बैकअप",true);
  a.text(a.main,"Owner के रिकॉर्ड लोड होने पर इस फोन पर बुकिंग और हिसाब की कॉपी बनती है। पिछले 7 सक्रिय दिनों की कॉपी रहेगी। ऐप हटाने पर मिटेगी।",14,a.MUTE,false);
  a.text(a.main,backupStatus,15,a.RED,true);
  String id=uid();File[] fs=folder(id).listFiles((d,n)->n.endsWith(".bak"));if(fs==null)return;Arrays.sort(fs,Collections.reverseOrder());
  for(File f:fs)a.button(a.main,a.indian(f.getName().substring(0,10))+"  •  रिकॉर्ड देखें",()->a.run("बैकअप खुल रहा है…",()->{
   a.requireSession();byte[] bytes=new byte[(int)f.length()];try(DataInputStream in=new DataInputStream(new FileInputStream(f))){in.readFully(bytes);}
   Cipher c=Cipher.getInstance("AES/GCM/NoPadding");c.init(Cipher.DECRYPT_MODE,key(id),new GCMParameterSpec(128,bytes,0,12));
   return new JSONArray(new String(c.doFinal(bytes,12,bytes.length-12),"UTF-8"));
  },rows->{
   a.page("बैकअप • केवल देखें",true);
   for(int j=0;j<rows.length();j++){JSONObject b=rows.optJSONObject(j);LinearLayout card=a.card(a.main);
    a.text(card,b.optString("name")+" · "+b.optString("mobile")+" · "+a.indian(b.optString("date")),15,a.INK,true);
    a.text(card,b.optString("venueName")+" · "+b.optString("status")+"\nबिल "+a.money(b.optLong("amount")+b.optLong("extras"))+"  जमा "+a.money(b.optLong("advance"))+"  खर्च "+a.money(b.optLong("cost")),14,a.INK,false);
    a.fold(card,"मेन्यू",b.optString("menu"));a.fold(card,"हिसाब का विवरण",b.optString("history"));
   }
  }),false);
 }
 DocumentReference pending;int token;
 void receipt(DocumentSnapshot board,String key){
  DocumentReference ref=board.getReference().collection("receipts").document(key);
  a.run("बिल देख रहे हैं…",()->{a.requireSession();return a.await(ref.get(Source.SERVER));},d->{
   a.status.setVisibility(View.GONE);
   if(!d.exists()){
    if(key.equals("bill")&&!uid().equals(board.getString("actor"))){a.line("एजेंट की फोटो आना बाकी है");return;}pending=ref;token=a.epoch;
    try{a.startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE),823);}catch(Exception e){say("फोटो चुनने वाला ऐप नहीं मिला");}return;
   }
   byte[] bytes=d.getBlob("image").toBytes();ImageView image=new ImageView(a);image.setAdjustViewBounds(true);image.setImageBitmap(decode(bytes));
   AlertDialog.Builder box=new AlertDialog.Builder(a).setTitle("निजी बिल").setView(image).setPositiveButton("बंद करें",null);
   if(a.owner&&!key.equals("bill"))box.setNegativeButton("हटाएँ",(di,idx)->new AlertDialog.Builder(a).setMessage("यह बिल हटा दें?").setPositiveButton("हटाएँ",(p,i)->a.run("हटा रहे हैं…",()->{a.requireSession();a.await(ref.delete());return true;},v->a.line("बिल हट गया"))).setNegativeButton("वापस",null).show());
   box.show();
  });
 }
 Bitmap decode(byte[] bytes){
  BitmapFactory.Options opts=new BitmapFactory.Options();opts.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(bytes,0,bytes.length,opts);
  if(opts.outWidth<1||opts.outHeight<1||opts.outWidth>30000||opts.outHeight>30000)return null;
  opts.inSampleSize=1;while(Math.max(opts.outWidth,opts.outHeight)/opts.inSampleSize>1600)opts.inSampleSize*=2;
  opts.inJustDecodeBounds=false;return BitmapFactory.decodeByteArray(bytes,0,bytes.length,opts);
 }
 void photo(Uri u){
  if(u==null||pending==null||token!=a.epoch||!"content".equals(u.getScheme()))return;
  DocumentReference ref=pending;pending=null;
  a.run("फोटो तैयार हो रही है…",()->{
   ByteArrayOutputStream buf=new ByteArrayOutputStream();try(InputStream in=a.getContentResolver().openInputStream(u)){
    byte[] block=new byte[16384];int n;while((n=in.read(block))!=-1){buf.write(block,0,n);if(buf.size()>20000000)throw new IOException();}
   }
   Bitmap b=decode(buf.toByteArray());if(b==null)throw new IOException();
   for(int quality=88;quality>=28;quality-=10){buf.reset();b.compress(Bitmap.CompressFormat.JPEG,quality,buf);if(buf.size()<=300000)break;}
   if(buf.size()>300000)throw new IOException();return buf.toByteArray();
  },bytes->{
   a.status.setVisibility(View.GONE);ImageView im=new ImageView(a);im.setAdjustViewBounds(true);im.setImageBitmap(decode(bytes));
   new AlertDialog.Builder(a).setTitle("बिल Owner को भेजें?").setView(im).setNegativeButton("वापस",null).setPositiveButton("अपलोड",(d,i)->{
    if(token!=a.epoch)return;
    a.run("अपलोड हो रहा है…",()->{a.requireSession();a.await(ref.set(a.map("image",Blob.fromBytes(bytes),"sender",uid(),"at",FieldValue.serverTimestamp())));return true;},ok->a.line("बिल सुरक्षित हो गया"));
   }).show();
  });
 }
}


package com.mirzapur.catering;
import android.app.*;
import android.content.*;
import android.widget.*;
import java.util.*;
import org.json.*;

final class Quotes {
 final Main m;
 Quotes(Main m){this.m=m;}
 void display(String p,String description,JSONObject a){
  if(!m.food||a.optLong("total")<=0)return;
  LinearLayout c=m.box(m.body,m.WHITE,13,9);
  m.txt(c,"पैकेज की तुलना",18,m.INK,0);
  m.txt(c,"एक ही मेन्यू और मेहमान • अनुमानित कुल",13,m.MUTE,4);
  m.query("comparePackages("+p+")",res->{
   JSONArray options=res.optJSONArray("options");if(options==null)return;
   StringBuilder out=new StringBuilder("Mirzapur Catering & Events\n"+description+"\n");
   for(int i=0;i<options.length();i++){
    JSONObject item=options.optJSONObject(i);int level=item.optInt("level");
    String line=item.optString("title")+"   ·   "+m.money(item.optLong("total"));
    out.append("\n").append(line);
    m.action(c,line,m.level==level,()->{m.level=level;m.quote();});
   }
   if(options.length()<2)m.txt(c,"इस मेन्यू पर एक पैकेज उपलब्ध है। दूसरा अनुमान बनाने के लिए मेन्यू बदलें।",13,m.MUTE,3);
   m.action(c,"＋ इस ग्राहक के लिए दूसरा विकल्प",false,()->{save(description,a);m.menu();});
   m.action(c,"सभी सेव विकल्प देखें",false,()->list());
   if(options.length()>1)m.action(c,"पैकेज शेयर करें",false,()->share(out.toString()+"\nअंतिम रेट और तारीख की पुष्टि बाकी है।"));
  });
 }
 void share(String msg){m.open(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,msg),"कोटेशन"));}
 final ArrayList<String> saved=new ArrayList<>();
 void save(String desc,JSONObject a){
  String text="Mirzapur Catering & Events\n"+desc+"\n"+android.text.TextUtils.join("\n",m.strings(m.arr(a,"lines")))+"\nकुल अनुमान "+m.money(a.optLong("total"))+" • पुष्टि बाकी";
  if(!saved.contains(text))saved.add(text);m.toast("इस सत्र में विकल्प रखा गया");
 }
 void list(){
  if(saved.isEmpty()){m.toast("पहले दूसरा विकल्प चुनकर अनुमान रखें");return;}
  String[] labels=new String[saved.size()];for(int i=0;i<labels.length;i++)labels[i]="विकल्प "+(i+1)+" · "+saved.get(i).substring(saved.get(i).lastIndexOf("\n")+1);
  new AlertDialog.Builder(m).setTitle("इस सत्र के अनुमान").setItems(labels,(d,i)->new AlertDialog.Builder(m).setMessage(saved.get(i)).setPositiveButton("शेयर",(x,y)->share(saved.get(i))).setNeutralButton("PDF",(x,y)->m.printEstimate(saved.get(i))).setNegativeButton("वापस",null).show()).show();
 }
}

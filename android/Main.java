package com.mirzapur.catering;

import android.app.Activity;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.view.*;
import android.widget.*;

public class Main extends Activity {
    static final int RED=0xffa71935, INK=0xff401623, GOLD=0xffefcd8b;
    LinearLayout body;
    int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    TextView line(String s,int size,int color,int top){
        TextView v=new TextView(this);
        v.setText(s); v.setTextSize(size); v.setTextColor(color);
        v.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);
        p.topMargin=dp(top); body.addView(v,p);
        return v;
    }
    void link(String s, String path, boolean primary){
        TextView v=line(s,17,primary?Color.WHITE:RED,14);
        v.setTypeface(Typeface.DEFAULT_BOLD);
        v.setPadding(dp(12),dp(16),dp(12),dp(16));
        GradientDrawable bg=new GradientDrawable();
        bg.setCornerRadius(dp(16)); bg.setColor(primary?RED:Color.WHITE);
        bg.setStroke(dp(1),primary?RED:GOLD); v.setBackground(bg);
        v.setFocusable(true);
        v.setOnClickListener(view -> {
            Intent i=new Intent(Intent.ACTION_VIEW,Uri.parse("https://gomirzapurhomeservice.com/"+path));
            Bundle extras=new Bundle();
            extras.putBinder("android.support.customtabs.extra.SESSION",null);
            i.putExtras(extras).putExtra("android.support.customtabs.extra.TOOLBAR_COLOR",RED);
            try {startActivity(i);} catch(ActivityNotFoundException e){
                Toast.makeText(this,"कृपया ब्राउज़र चालू करें",Toast.LENGTH_LONG).show();
            }
        });
    }
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        ScrollView scroll=new ScrollView(this);
        scroll.setFillViewport(true); scroll.setBackgroundColor(0xfffff8f1);
        scroll.setOnApplyWindowInsetsListener((v,w)->{
            v.setPadding(w.getSystemWindowInsetLeft(),w.getSystemWindowInsetTop(),w.getSystemWindowInsetRight(),w.getSystemWindowInsetBottom());return w;
        });
        body=new LinearLayout(this); body.setOrientation(LinearLayout.VERTICAL);
        body.setGravity(Gravity.CENTER); body.setPadding(dp(24),dp(30),dp(24),dp(30));
        scroll.addView(body); setContentView(scroll);
        ImageView mark=new ImageView(this);mark.setImageResource(R.drawable.logo);
        body.addView(mark,dp(90),dp(90));
        line("Mirzapur",36,RED,12).setTypeface(Typeface.SERIF,Typeface.BOLD);
        line("CATERING & EVENTS",14,INK,0).setLetterSpacing(.14f);
        line("अपने कार्यक्रम की शुरुआत करें",18,INK,34);
        link("वेन्यू और कैटरिंग बुक करें","event-booking.html?type=complete",true);
        link("गार्डन और हॉल देखें","#venues",false);
        link("कैटरिंग मेन्यू चुनें","catering.html",false);
        link("सिर्फ वेन्यू बुक करें","event-booking.html",false);
    }
}

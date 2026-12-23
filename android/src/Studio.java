package studio.imo.forma;
import android.app.*;
import android.view.*;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;
public class Studio extends Activity{
 static final String BASE="https://appassets.androidplatform.net/";
 Roblox roblox;
 HorizontalScrollView ribbon;
 int dp(int x){return Math.round(x*getResources().getDisplayMetrics().density);}
 void hideRibbon(){
  if(ribbon==null)return;
  frame.removeView(ribbon);ribbon=null;
  view.setLayoutParams(new FrameLayout.LayoutParams(-1,-1));
 }
 void showRibbon(){
  if(ribbon!=null)return;
  int height=dp(43);
  FrameLayout.LayoutParams area=new FrameLayout.LayoutParams(-1,-1);area.topMargin=height;view.setLayoutParams(area);
  ribbon=new HorizontalScrollView(this);ribbon.setHorizontalScrollBarEnabled(false);
  ribbon.setFillViewport(true);ribbon.setBackgroundColor(0xff15161b);
  LinearLayout bar=new LinearLayout(this);bar.setGravity(Gravity.CENTER_VERTICAL);
  android.graphics.Typeface face=android.graphics.Typeface.create("sans-serif-medium",android.graphics.Typeface.NORMAL);
  ImageView icon=new ImageView(this);icon.setImageResource(R.drawable.forma);icon.setPadding(dp(5),dp(5),dp(5),dp(5));
  icon.setContentDescription("Hide ribbon");icon.setOnClickListener(v->hideRibbon());
  bar.addView(icon,new LinearLayout.LayoutParams(height,height));
  for(String label:new String[]{"Home","Model","View","Export","Roblox"}){
   TextView item=new TextView(this);item.setTypeface(face);item.setText(label);item.setGravity(Gravity.CENTER);
   item.setTextSize(android.util.TypedValue.COMPLEX_UNIT_DIP,13);
   item.setTextColor(label.equals("Roblox")?0xffff6478:0xfff7f7f8);
   item.setPadding(dp(8),0,dp(8),0);
   item.setOnClickListener(v->{
    for(int i=1;i<bar.getChildCount();i++)bar.getChildAt(i).setBackgroundColor(0);
    item.setBackgroundColor(0xff42303a);
    view.evaluateJavascript("window.formaStudioTab&&window.formaStudioTab('"+label+"')",null);
   });
   bar.addView(item,new LinearLayout.LayoutParams(-2,-1,1f));
  }
  ribbon.addView(bar,new HorizontalScrollView.LayoutParams(-2,-1));
  frame.addView(ribbon,new FrameLayout.LayoutParams(-1,height,Gravity.TOP));
 }
 @Override protected void onNewIntent(Intent incoming){
  super.onNewIntent(incoming);
  if(Intent.ACTION_VIEW.equals(incoming.getAction()))roblox.callback(incoming.getData());
 }
 Assets assets;WebView view;Updates updates;ValueCallback<Uri[]> picker;
 File temp;OutputStream stream;long count;boolean saving;
 void toast(String message){Toast.makeText(this,message,Toast.LENGTH_LONG).show();}
 InputStream streamFor(String path)throws IOException{
  if(path.equals("cover.webp")||path.equals("meadow.webp"))return getAssets().open("meadow.webp");
  if(path.equals("F-512.png"))return getResources().openRawResource(R.drawable.forma);
  InputStream installed=assets.open(path);
  return installed!=null?installed:getAssets().open(path);
 }
 FrameLayout frame;View curtain;int launchId;
 void fullscreen(){
  Window w=getWindow();
  if(android.os.Build.VERSION.SDK_INT>=30){
   w.setDecorFitsSystemWindows(false);
   WindowInsetsController ctl=w.getInsetsController();
   if(ctl!=null){
    ctl.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    ctl.hide(WindowInsets.Type.systemBars());
   }
  }else{
   w.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
  }
 }
 @Override public void onWindowFocusChanged(boolean focused){
  super.onWindowFocusChanged(focused);if(focused)fullscreen();
 }
 void setupDisplay(){
  Window w=getWindow();WindowManager.LayoutParams attr=w.getAttributes();
  attr.layoutInDisplayCutoutMode=android.os.Build.VERSION.SDK_INT>=30?3:WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
  w.setAttributes(attr);
  frame=new FrameLayout(this);frame.setBackgroundColor(0xff0d0d11);
  frame.addView(view,new FrameLayout.LayoutParams(-1,-1));
  frame.setOnApplyWindowInsetsListener((v,i)->{
   int l=0,t=0,r=0,b=0;
   if(android.os.Build.VERSION.SDK_INT>=30){
    android.graphics.Insets safe=i.getInsets(WindowInsets.Type.displayCutout()|WindowInsets.Type.systemGestures()|WindowInsets.Type.ime()|WindowInsets.Type.captionBar());
    l=safe.left;t=safe.top;r=safe.right;b=safe.bottom;
   }else{
    DisplayCutout cut=i.getDisplayCutout();
    if(cut!=null){l=cut.getSafeInsetLeft();r=cut.getSafeInsetRight();t=cut.getSafeInsetTop();b=cut.getSafeInsetBottom();}
    if(android.os.Build.VERSION.SDK_INT>=29){
     android.graphics.Insets edge=i.getSystemGestureInsets();
     l=Math.max(l,edge.left);r=Math.max(r,edge.right);b=Math.max(b,edge.bottom);
    }
    b=Math.max(b,i.getSystemWindowInsetBottom());
   }
   v.setPadding(l,t,r,b);
   return android.os.Build.VERSION.SDK_INT>=30?WindowInsets.CONSUMED:i.consumeSystemWindowInsets().consumeDisplayCutout();
  });
  setContentView(frame);fullscreen();frame.requestApplyInsets();
 }
 void clearCurtain(){
  launchId++;
  if(curtain!=null){frame.removeView(curtain);curtain=null;}
 }
 void opening(){
  clearCurtain();
  LinearLayout box=new LinearLayout(this);box.setOrientation(LinearLayout.VERTICAL);
  box.setGravity(Gravity.CENTER);box.setBackgroundColor(0xff101116);
  box.setClickable(true);box.setPadding(36,16,36,16);
  TextView title=new TextView(this);title.setText("Opening Forma…");title.setTextColor(0xffffffff);
  title.setGravity(Gravity.CENTER);title.setTextSize(18);box.addView(title);
  ProgressBar bar=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
  bar.setIndeterminate(true);bar.setIndeterminateTintList(android.content.res.ColorStateList.valueOf(0xffff435f));
  box.addView(bar,new LinearLayout.LayoutParams(Math.min(720,(int)(view.getWidth()*.72)),-2));
  curtain=box;frame.addView(box,new FrameLayout.LayoutParams(-1,-1));
  int id=launchId;
  view.postDelayed(()->watchOpen(id),350);
  frame.postDelayed(()->{
   if(id!=launchId)return;
   title.setText("The editor is taking longer than expected.");
   bar.setVisibility(View.GONE);
   Button retry=new Button(this);retry.setText("Return to sign-in");
   retry.setOnClickListener(v->{clearCurtain();view.loadUrl(BASE+"index.html?retry=1");});
   box.addView(retry);Button wait=new Button(this);wait.setText("Show editor");
   wait.setOnClickListener(v->clearCurtain());box.addView(wait);
  },20000);
 }
 void watchOpen(int id){
  if(id!=launchId||isDestroyed())return;
  view.evaluateJavascript("(function(){if(!document.body||document.getElementById('forma-login')||document.readyState==='loading')return false;return Array.from(document.querySelectorAll('canvas,button,svg,img,input,[role=button],iframe')).some(function(n){return n.offsetWidth>0&&n.offsetHeight>0})||document.body.innerText.trim().length>3})()",value->{
   if(id!=launchId)return;
   if("true".equals(value))clearCurtain();
   else view.postDelayed(()->watchOpen(id),400);
  });
 }
 @Override public void onCreate(Bundle b){
  super.onCreate(b);
  roblox=new Roblox(this);assets=new Assets(this);updates=new Updates(this);
  view=new WebView(this);setupDisplay();
  WebSettings s=view.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  view.setBackgroundColor(0xff0d0d11);
  view.setWebViewClient(new WebViewClient(){
   @Override public void onPageStarted(WebView v,String url,android.graphics.Bitmap icon){
    hideRibbon();
    if(url.startsWith(BASE+"index.html"))roblox.logout();
   }
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    String link=r.getUrl().toString();
    if(link.equals(BASE+"updates")){updates.check(true);return true;}
    if(!r.isForMainFrame())return false;
    if(link.startsWith(BASE+"index.html")||link.startsWith(BASE+"bridge.html"))return false;
    if(r.hasGesture()&&link.startsWith("https://"))try{startActivity(new Intent(Intent.ACTION_VIEW,r.getUrl()));}catch(Exception ignored){}
    return true;
   }
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    Uri u=r.getUrl();if(!u.toString().startsWith(BASE))return null;
    String path=u.getPath().substring(1);
    if(path.matches("(fonts/)?[a-zA-Z0-9_-]+([.][a-zA-Z0-9_-]+)+")){
     String ext=MimeTypeMap.getFileExtensionFromUrl(path);
     String type=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
     if(ext.equals("webp"))type="image/webp";
     if(ext.equals("html"))type="text/html";
     if(ext.equals("css"))type="text/css";
     if(ext.equals("js"))type="application/javascript";
     if(ext.equals("woff2"))type="font/woff2";
     if(type==null)type="application/octet-stream";
     try{return new WebResourceResponse(type,(type.startsWith("text/")||ext.equals("js"))?"UTF-8":null,streamFor(path));}catch(IOException ignored){}
    }
    return new WebResourceResponse("text/plain","UTF-8",404,"Missing",Collections.emptyMap(),null);
   }
  });
  view.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(picker!=null)picker.onReceiveValue(null);picker=cb;
    try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,p.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE),40);}
    catch(Exception e){picker=null;cb.onReceiveValue(null);}return true;
   }
   public boolean onJsPrompt(WebView v,String url,String message,String def,JsPromptResult result){
    if(!url.startsWith(BASE)||!message.startsWith("forma:"))return false;
    try{
     boolean launcher=(BASE+"index.html").equals(url.split("[?#]",2)[0]);
     if(launcher&&message.equals("forma:classic")){toast("Desktop panels unavailable. Opening the original editor.");result.confirm("ok");return true;}
     if(launcher&&message.equals("forma:ribbon")){showRibbon();result.confirm("ok");return true;}
     if(launcher&&message.equals("forma:collapse")){hideRibbon();toast("Press Back to restore the ribbon");result.confirm("ok");return true;}
     if(launcher&&message.equals("forma:updates")){updates.check(true);result.confirm("ok");return true;}
     if(launcher&&message.equals("forma:account")){result.confirm(roblox.account());return true;}
     if(launcher&&message.equals("forma:login")){result.confirm("ok");view.post(roblox::login);return true;}
     if(launcher&&message.equals("forma:logout")){roblox.logout();result.confirm("ok");return true;}
     if(launcher&&message.equals("forma:upload")&&stream!=null){
      stream.close();stream=null;File upload=temp;temp=null;
      result.confirm("ok");view.post(()->roblox.review(upload,def));return true;
     }
     if(launcher&&message.equals("forma:opening")){opening();result.confirm("ok");return true;}
     if(launcher&&message.equals("forma:install")){
      assets.start(def);result.confirm(assets.status());return true;
     }
     if(launcher&&message.equals("forma:status")){
      result.confirm(assets.status());return true;
     }
     if(message.equals("forma:start")&&!saving){
      if(stream!=null)stream.close();if(temp!=null)temp.delete();
      temp=File.createTempFile("model-",".rbxm",getCacheDir());stream=new BufferedOutputStream(new FileOutputStream(temp));count=0;
     }else if(message.equals("forma:chunk")&&stream!=null&&def.length()<100000){
      byte[] data=android.util.Base64.decode(def,0);count+=data.length;
      if(count>67108864)throw new IOException();stream.write(data);
     }else if((message.equals("forma:save")||message.equals("forma:share"))&&stream!=null){
      stream.close();stream=null;
      if(message.equals("forma:share")){
       startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("application/octet-stream").putExtra(Intent.EXTRA_STREAM,Files.uri(temp)).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION),"Send model"));temp=null;
      }else{
       startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE,def.replaceAll("[^a-zA-Z0-9._-]","_")),41);saving=true;
      }
     }else throw new IOException();
     result.confirm("ok");
    }catch(Exception e){result.cancel();toast("File transfer failed");}return true;
   }
  });
  view.loadUrl(BASE+"index.html");updates.check(false);
 }
 @Override protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);
  if(code==42)updates.install(false);
  if(code==40&&picker!=null){
   ArrayList<Uri> list=new ArrayList<>();
   if(result==RESULT_OK&&data!=null){
    if(data.getClipData()!=null){ClipData clip=data.getClipData();for(int i=0;i<clip.getItemCount();i++)list.add(clip.getItemAt(i).getUri());}
    else if(data.getData()!=null)list.add(data.getData());
   }
   list.removeIf(u->u==null||!"content".equals(u.getScheme())||"studio.imo.forma.files".equals(u.getAuthority()));
   picker.onReceiveValue(list.isEmpty()?null:list.toArray(new Uri[0]));picker=null;
  }
  if(code==41){
   saving=false;File f=temp;temp=null;if(f==null)return;
   if(result!=RESULT_OK||data==null||data.getData()==null){f.delete();return;}
   new Thread(()->{
    try(InputStream in=new FileInputStream(f);OutputStream out=getContentResolver().openOutputStream(data.getData(),"wt")){
     byte[] buf=new byte[65536];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);
     runOnUiThread(()->toast("Saved"));
    }catch(Exception e){runOnUiThread(()->toast("Save failed"));}finally{f.delete();}
   }).start();
  }
 }
 @Override public void onBackPressed(){
  new AlertDialog.Builder(this).setTitle("Forma").setItems(new String[]{"Resume","Check for updates","Home (leave current project)","Exit","Toggle studio controls"},(d,w)->{
   if(w==4){
    if(ribbon!=null)hideRibbon();
    else view.evaluateJavascript("window.formaToggleStudio?(window.formaToggleStudio(),null):typeof window.formaStudioTab==='function'",x->{if("true".equals(x))showRibbon();else if("false".equals(x))toast("Open the editor first");});
   }
   if(w==1)updates.check(true);
   if(w==2||w==3)new AlertDialog.Builder(this).setMessage("Unsaved changes may be lost. Continue?").setNegativeButton("Cancel",null).setPositiveButton("Continue",(a,i)->{if(w==2){clearCurtain();view.loadUrl(BASE+"index.html?retry=1");}else finish();}).show();
  }).show();
 }
}

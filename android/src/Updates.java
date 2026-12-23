package studio.imo.forma;
import java.io.*;
import java.net.*;
import java.util.*;
import java.security.MessageDigest;
import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.provider.Settings;
import org.json.JSONObject;

final class Updates {
 static final String ROOT="https://forma-download.forma-studio-68e629.workers.dev/";
 final Studio app;
 boolean busy;
 File pending;
 Updates(Studio a){app=a;}
 private interface Progress{void set(int percent);}
 static void get(String path,OutputStream out,int limit)throws Exception{get(path,out,limit,null);}
 private static void get(String path,OutputStream out,int limit,Progress report)throws Exception{
  HttpURLConnection c=(HttpURLConnection)new URL(ROOT+path).openConnection();
  c.setUseCaches(false);c.setInstanceFollowRedirects(false);c.setConnectTimeout(20000);c.setReadTimeout(30000);
  try{
   if(c.getResponseCode()!=200)throw new IOException();
   try(InputStream in=c.getInputStream()){
    byte[] buf=new byte[32768];int n,total=0,last=-1;int length=c.getContentLength();
    while((n=in.read(buf))!=-1){if((limit-=n)<0)throw new IOException();out.write(buf,0,n);total+=n;
     if(report!=null&&length>0){
      int percent=(int)(total*100L/length);
      if(percent!=last){last=percent;report.set(percent);}
     }
    }
   }
  }finally{c.disconnect();}
 }
 void fallback(String reason){
  if(app.isFinishing()||app.isDestroyed())return;
  new AlertDialog.Builder(app).setTitle("Unreal Models update").setMessage(reason)
    .setPositiveButton("Open download page",(d,w)->{
     try{app.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(ROOT)));}
     catch(Exception e){app.toast("No browser available");}
    }).setNegativeButton("Close",null).show();
 }
 boolean showErrors;
 void check(boolean manual){
  if(manual)showErrors=true;
  if(busy){if(manual)app.toast("Update already in progress");return;}
  busy=true;showErrors=manual;
  if(manual)app.toast("Checking for updates…");
  new Thread(()->{
   try{
    ByteArrayOutputStream out=new ByteArrayOutputStream();
    get("update.json?t="+System.currentTimeMillis(),out,8192);
    JSONObject j=new JSONObject(out.toString("UTF-8"));
    int next=j.getInt("versionCode");String hash=j.getString("sha256");
    long current=app.getPackageManager().getPackageInfo(app.getPackageName(),0).getLongVersionCode();
    app.runOnUiThread(()->{
     busy=false;if(app.isDestroyed()||app.isFinishing())return;
     if(next<=current){if(showErrors)app.toast("Unreal Models is up to date");return;}
     new AlertDialog.Builder(app).setTitle("Unreal Models update available").setMessage("Build "+next+" is ready. Save your project before installing.")
      .setPositiveButton("Download",(d,w)->download(next,hash)).setNegativeButton("Later",null).show();
    });
   }catch(Exception e){app.runOnUiThread(()->{busy=false;if(showErrors)fallback("Could not reach the update feed. Check your connection or try the download page.");});}
  }).start();
 }
 void download(int next,String hash){
  if(busy)return;busy=true;
  android.widget.ProgressBar bar=new android.widget.ProgressBar(app,null,android.R.attr.progressBarStyleHorizontal);
  bar.setMax(100);bar.setIndeterminate(true);
  AlertDialog dialog=new AlertDialog.Builder(app).setTitle("Downloading Unreal Models").setView(bar).setCancelable(false).create();
  dialog.show();
  new Thread(()->{
   File file=new File(app.getCacheDir(),"update"+next+".apk");
   try{
    MessageDigest digest=MessageDigest.getInstance("SHA-256");
    try(OutputStream out=new java.security.DigestOutputStream(new FileOutputStream(file),digest)){
     get("Forma-"+next+".apk",out,96*1024*1024,percent->app.runOnUiThread(()->{
      if(!dialog.isShowing())return;
      bar.setIndeterminate(false);bar.setProgress(percent);
      dialog.setTitle(percent>=100?"Verifying update…":"Downloading Unreal Models · "+percent+"%");
     }));
    }
    StringBuilder actual=new StringBuilder();for(byte b:digest.digest())actual.append(String.format(Locale.US,"%02x",b&255));
    if(!actual.toString().equals(hash))throw new IOException();
    PackageManager pm=app.getPackageManager();
    PackageInfo installed=pm.getPackageInfo(app.getPackageName(),PackageManager.GET_SIGNING_CERTIFICATES);
    PackageInfo candidate=pm.getPackageArchiveInfo(file.getPath(),PackageManager.GET_SIGNING_CERTIFICATES);
    if(candidate==null||!installed.packageName.equals(candidate.packageName)||candidate.getLongVersionCode()!=next||
       next<=installed.getLongVersionCode()||!Arrays.equals(installed.signingInfo.getApkContentsSigners(),candidate.signingInfo.getApkContentsSigners()))throw new IOException();
    app.runOnUiThread(()->{busy=false;if(app.isDestroyed())return;dialog.dismiss();pending=file;install(true);});
   }catch(Exception e){file.delete();app.runOnUiThread(()->{busy=false;if(app.isDestroyed())return;dialog.dismiss();fallback("The download could not be verified. Nothing was installed. Try the official download page.");});}
  }).start();
 }
 void install(boolean ask){
  if(pending==null||app.isFinishing()||app.isDestroyed())return;
  try{
   if(!app.getPackageManager().canRequestPackageInstalls()){
    if(ask)app.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+app.getPackageName())),42);
    else app.toast("Update cancelled");
    return;
   }
   app.startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(Files.uri(pending),Files.APK).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));
   pending=null;
  }catch(Exception e){fallback("Android could not open the installer. Try downloading from your browser.");}
 }
}

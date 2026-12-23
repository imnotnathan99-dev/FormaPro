package studio.imo.forma;

import java.io.*;
import java.net.*;
import java.security.*;
import java.util.Locale;
import java.util.zip.*;
import java.nio.file.*;
import android.content.Context;

final class Assets {
 static final String HASH="ed6ed20c4887f192f1b92f8838b44c05e0e353a5697cc4d6a803f6a3583df2ba";
 static final int SIZE=2911233;
 static final String URL140="https://forma-private.forma-studio-68e629.workers.dev/unlock?build=148&files=140";
 private final File pack;
 private volatile ZipFile active;
 private volatile String progress="idle";
 Assets(Context context){pack=new File(context.getFilesDir(),"runtime-140.zip");}
 String status(){return progress;}
 InputStream open(String name)throws IOException{
  ZipFile file=active;
  if(file==null)return null;
  ZipEntry entry=file.getEntry(name);
  return entry==null?null:file.getInputStream(entry);
 }
 static boolean verified(File file)throws Exception{
  if(file.length()!=SIZE)return false;
  MessageDigest sha=MessageDigest.getInstance("SHA-256");
  try(InputStream input=new FileInputStream(file)){
   byte[] bytes=new byte[65536];int n;
   while((n=input.read(bytes))!=-1)sha.update(bytes,0,n);
  }
  StringBuilder hex=new StringBuilder();
  for(byte b:sha.digest())hex.append(String.format(Locale.US,"%02x",b&255));
  return HASH.equals(hex.toString());
 }
 synchronized void start(String session){
  if(active!=null){progress="ready";return;}
  if(!progress.equals("idle")&&!progress.equals("error"))return;
  progress="checking";
  new Thread(()->{
   File part=null;
   try{
    if(!verified(pack)){
     part=File.createTempFile("forma-",".part",pack.getParentFile());
     HttpURLConnection c=(HttpURLConnection)new URL(URL140).openConnection();
     c.setConnectTimeout(18000);c.setReadTimeout(60000);
     c.setRequestMethod("POST");c.setInstanceFollowRedirects(false);c.setUseCaches(false);
     c.setRequestProperty("X-Forma-Session",session);
     progress="0";
     try{
      if(c.getResponseCode()!=200)throw new IOException();
      try(InputStream input=c.getInputStream();FileOutputStream output=new FileOutputStream(part)){
       int n,total=0;byte[] buf=new byte[32768];
       while((n=input.read(buf))!=-1){
        total+=n;if(total>SIZE)throw new IOException();
        output.write(buf,0,n);progress=Integer.toString(total*100/SIZE);
       }
       output.getFD().sync();
      }
     }finally{c.disconnect();}
     progress="checking";
     if(!verified(part))throw new IOException();
     java.nio.file.Files.move(part.toPath(),pack.toPath(),StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING);
    }
    active=new ZipFile(pack);progress="ready";
   }catch(Exception e){progress="error";}
   finally{if(part!=null)part.delete();}
  }).start();
 }
}

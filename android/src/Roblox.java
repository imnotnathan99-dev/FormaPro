package studio.imo.forma;

import android.app.AlertDialog;
import android.content.*;
import android.net.Uri;
import android.os.SystemClock;
import android.util.Base64;
import android.widget.EditText;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.util.UUID;
import org.json.JSONObject;

final class Roblox {
 private static final String API="https://apis.roblox.com",BACK="studio.imo.forma://oauth/callback";
 private final Studio app;
 private String client="",state="",verifier="",who="",user="",token="";
 private long expiry,deadline;
 private boolean connecting,publishing;
 private volatile int generation;
 Roblox(Studio app){this.app=app;}
 private static String enc(String s){return Uri.encode(s);}
 private static String b64(byte[] b){return Base64.encodeToString(b,Base64.NO_PADDING|Base64.NO_WRAP|Base64.URL_SAFE);}
 private static String random(){byte[] b=new byte[32];new SecureRandom().nextBytes(b);return b64(b);}
 private static byte[] bytes(String s){return s.getBytes(StandardCharsets.UTF_8);}
 String account(){return SystemClock.elapsedRealtime()<expiry?who:"";}
 private void message(String m){
  if(app.isFinishing()||app.isDestroyed())return;
  app.view.evaluateJavascript("window.formaCloudMessage&&window.formaCloudMessage("+JSONObject.quote(m)+")",null);
 }
 void logout(){
  generation++;state=verifier=token=who=user="";expiry=0;connecting=false;
  message("Signed out of Unreal Models' Roblox connection.");
 }
 void login(){
  if(connecting||publishing)return;
  if(!client.isEmpty()){authorize(client);return;}
  connecting=true;int id=generation;message("Checking Roblox sign-in…");
  new Thread(()->{
   String configured="";
   try{
    ByteArrayOutputStream out=new ByteArrayOutputStream();
    Updates.get("update.json?t="+System.currentTimeMillis(),out,8192);
    configured=new JSONObject(out.toString("UTF-8")).optString("robloxClientId","");
   }catch(Exception ignored){}
   String chosen=configured;
   app.runOnUiThread(()->{
    if(id!=generation||app.isDestroyed())return;
    connecting=false;
    if(chosen.matches("[0-9]{4,40}")){authorize(chosen);return;}
    message("Roblox sign-in needs a registered OAuth app. Local export is available.");
    EditText field=new EditText(app);field.setHint("Public client ID");field.setInputType(android.text.InputType.TYPE_CLASS_NUMBER);
    new AlertDialog.Builder(app).setTitle("Roblox sign-in setup")
     .setMessage("No default client ID is configured. Creators can test with a registered Roblox public client. Use the callback below and enable openid, profile, asset:read and asset:write. Never enter a password or secret.\n\n"+BACK)
     .setView(field).setPositiveButton("Continue",(d,w)->authorize(field.getText().toString().trim()))
     .setNegativeButton("Cancel",null).setNeutralButton("Copy callback",(d,w)->copy(BACK)).show();
   });
  }).start();
 }
 private void authorize(String id){
  if(!id.matches("[0-9]{4,40}")){app.toast("Invalid client ID");return;}
  try{
   generation++;client=id;state=random();verifier=random();deadline=SystemClock.elapsedRealtime()+600000;
   String challenge=b64(MessageDigest.getInstance("SHA-256").digest(bytes(verifier)));
   Uri uri=Uri.parse(API+"/oauth/v1/authorize").buildUpon().appendQueryParameter("client_id",client)
    .appendQueryParameter("redirect_uri",BACK).appendQueryParameter("response_type","code")
    .appendQueryParameter("scope","openid profile asset:read asset:write").appendQueryParameter("state",state)
    .appendQueryParameter("code_challenge_method","S256").appendQueryParameter("code_challenge",challenge).build();
   message("Finish on Roblox, then return to Unreal Models.");
   app.startActivity(new Intent(Intent.ACTION_VIEW,uri).addCategory(Intent.CATEGORY_BROWSABLE));
  }catch(Exception e){state=verifier="";message("Could not open a browser.");}
 }
 void callback(Uri uri){
  if(uri==null||!uri.isHierarchical()||!BACK.equals(uri.buildUpon().clearQuery().fragment(null).build().toString())
    ||state.isEmpty()||!state.equals(uri.getQueryParameter("state"))||SystemClock.elapsedRealtime()>deadline)return;
  String code=uri.getQueryParameter("code"),v=verifier,id=client;state=verifier="";
  if(code==null||code.isEmpty()){client="";message("Roblox sign-in cancelled.");return;}
  connecting=true;int attempt=generation;message("Connecting to Roblox…");
  new Thread(()->{
   try{
    byte[] body=bytes("grant_type=authorization_code&client_id="+id+"&code="+enc(code)+"&code_verifier="+enc(v)+"&redirect_uri="+enc(BACK));
    JSONObject auth=request("/oauth/v1/token","","application/x-www-form-urlencoded",body,null,null);
    String access=auth.getString("access_token");
    JSONObject profile=request("/oauth/v1/userinfo",access,null,null,null,null);
    String uid=profile.getString("sub"),name=profile.optString("preferred_username",profile.optString("name",uid));
    if(!uid.matches("[1-9][0-9]*"))throw new IOException();
    app.runOnUiThread(()->{
     if(generation!=attempt)return;
     connecting=false;token=access;user=uid;who=name;
     expiry=SystemClock.elapsedRealtime()+1000L*Math.max(1,Math.min(900,auth.optInt("expires_in",900))-20);
     message("Connected to Roblox as "+name);
    });
   }catch(Exception e){app.runOnUiThread(()->{if(generation==attempt){connecting=false;client="";message("Sign-in failed. Check the client ID, callback and permissions.");}});}
  }).start();
 }
 static final class HttpError extends IOException{final int status;HttpError(int s){status=s;}}
 private static JSONObject request(String path,String access,String type,byte[] head,File file,byte[] tail)throws Exception{
  HttpURLConnection c=(HttpURLConnection)new URL(API+path).openConnection();
  c.setConnectTimeout(15000);c.setReadTimeout(45000);c.setInstanceFollowRedirects(false);c.setUseCaches(false);
  try{
   if(!access.isEmpty())c.setRequestProperty("Authorization","Bearer "+access);
   if(head!=null){
    c.setRequestMethod("POST");c.setDoOutput(true);c.setRequestProperty("Content-Type",type);
    c.setFixedLengthStreamingMode(head.length+(file==null?0:file.length()+tail.length));
    try(OutputStream out=c.getOutputStream()){
     out.write(head);
     if(file!=null){
      try(InputStream in=new FileInputStream(file)){byte[] buf=new byte[32768];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);}
      out.write(tail);
     }
    }
   }
   int status=c.getResponseCode();if(status<200||status>=300)throw new HttpError(status);
   ByteArrayOutputStream body=new ByteArrayOutputStream();
   try(InputStream in=c.getInputStream()){byte[] b=new byte[8192];int n;while((n=in.read(b))!=-1){if(body.size()+n>1048576)throw new IOException();body.write(b,0,n);}}
   return new JSONObject(body.toString("UTF-8"));
  }finally{c.disconnect();}
 }
 void review(File file,String name){
  if(account().isEmpty()||publishing||file.length()>20000000||file.length()<28||name.trim().isEmpty()||name.length()>50){
   file.delete();message("Check your connection, model size and account before uploading.");return;
  }
  try(DataInputStream in=new DataInputStream(new FileInputStream(file))){
   if(in.readInt()!=0x676c5446||Integer.reverseBytes(in.readInt())!=2||Integer.reverseBytes(in.readInt())!=file.length())throw new IOException();
  }catch(Exception e){file.delete();message("Invalid GLB file.");return;}
  int attempt=generation;
  new AlertDialog.Builder(app).setTitle("Upload to Roblox?")
   .setMessage("Create a new Model asset in "+who+"'s inventory?\n\n"+name+"\n"+((file.length()+999)/1000)+" KB · GLB\n\nRoblox moderation applies. This creates a model ID. Individual MeshIds may differ.")
   .setNegativeButton("Cancel",(d,w)->{file.delete();message("Upload cancelled.");})
   .setOnCancelListener(d->{file.delete();message("Upload cancelled.");})
   .setPositiveButton("Upload",(d,w)->{
    if(publishing||attempt!=generation||account().isEmpty()){file.delete();message("Sign in again.");return;}
    publishing=true;message("Uploading to Roblox…");
    String access=token,uid=user;
    new Thread(()->upload(access,uid,file,name,attempt)).start();
   }).show();
 }
 private void upload(String access,String uid,File file,String name,int attempt){
  String operation="";
  try{
   JSONObject creator=new JSONObject().put("userId",uid);
   JSONObject meta=new JSONObject().put("assetType","Model").put("displayName",name).put("description","Created in Unreal Models")
      .put("creationContext",new JSONObject().put("creator",creator));
   String boundary="Forma"+UUID.randomUUID().toString().replace("-","");
   String prefix="--"+boundary+"\r\nContent-Disposition: form-data; name=\"request\"\r\nContent-Type: application/json\r\n\r\n"+meta+
    "\r\n--"+boundary+"\r\nContent-Disposition: form-data; name=\"fileContent\"; filename=\"model.glb\"\r\nContent-Type: model/gltf-binary\r\n\r\n";
   JSONObject op=request("/assets/v1/assets",access,"multipart/form-data; boundary="+boundary,bytes(prefix),file,bytes("\r\n--"+boundary+"--\r\n"));
   operation=op.getString("path");
   if(!operation.matches("operations/[A-Za-z0-9_-]{1,160}"))throw new IOException();
   app.runOnUiThread(()->message("Roblox is processing the model…"));
   for(int i=0;i<24&&!op.optBoolean("done");i++){
    Thread.sleep(i<4?1500:3500);
    if(attempt!=generation)return;
    op=request("/assets/v1/"+operation,access,null,null,null,null);
   }
   if(op.has("error")){app.runOnUiThread(()->message("Roblox rejected this model. Check its size, geometry and creator permissions."));return;}
   String asset=op.getJSONObject("response").getString("assetId");
   if(!asset.matches("[1-9][0-9]*"))throw new IOException();
   app.runOnUiThread(()->{
    if(attempt!=generation||app.isDestroyed())return;
    message("Model asset ID · "+asset);
    new AlertDialog.Builder(app).setTitle("Roblox model created").setMessage("Model asset ID\n"+asset+"\n\nFor a MeshId, open the model in Studio and select its MeshPart in Properties.")
     .setPositiveButton("Copy ID",(d,w)->copy(asset)).setNeutralButton("Copy URI",(d,w)->copy("rbxassetid://"+asset)).setNegativeButton("Done",null).show();
   });
  }catch(Exception e){
   String error=operation.isEmpty()?"Could not confirm upload. Check Roblox inventory before retrying.":"Check Roblox inventory before retrying. "+operation;
   if(e instanceof HttpError){
    int status=((HttpError)e).status;
    if(status==401||status==403)error="Reconnect Roblox and allow asset access for your account.";
    else if(status==429)error="Roblox rate limit reached. Try later.";
    else if(status==400)error="Roblox rejected this request. Check the model and permissions.";
   }
   String reason=error;app.runOnUiThread(()->{if(generation==attempt)message(reason);});
  }finally{file.delete();app.runOnUiThread(()->publishing=false);}
 }
 private void copy(String text){app.getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Forma",text));app.toast("Copied");}
}

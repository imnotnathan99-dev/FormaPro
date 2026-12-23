package studio.imo.forma;
import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import java.io.*;
public class Files extends ContentProvider {
 static final String APK="application/vnd.android.package-archive";
 static Uri uri(File f){return Uri.parse("content://studio.imo.forma.files/").buildUpon().appendPath(f.getName()).build();}
 public boolean onCreate(){return true;}
 private File file(Uri u){
  String name=u.getLastPathSegment();
  if(name==null||!name.matches("update[0-9]+[.]apk|model-[a-zA-Z0-9_-]+[.]rbxm"))throw new SecurityException();
  return new File(getContext().getCacheDir(),name);
 }
 public String getType(Uri u){return file(u).getName().endsWith(".apk")?APK:"application/octet-stream";}
 public ParcelFileDescriptor openFile(Uri u,String mode)throws FileNotFoundException{
  if(!"r".equals(mode))throw new SecurityException();
  return ParcelFileDescriptor.open(file(u),ParcelFileDescriptor.MODE_READ_ONLY);
 }
 public Cursor query(Uri u,String[] columns,String a,String[] b,String c){
  File f=file(u);if(columns==null)columns=new String[]{"_display_name","_size"};
  MatrixCursor m=new MatrixCursor(columns);MatrixCursor.RowBuilder row=m.newRow();
  for(String s:columns)row.add(s.equals("_display_name")?f.getName():s.equals("_size")?Long.valueOf(f.length()):null);
  return m;
 }
 public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
 public int update(Uri u,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}
 public int delete(Uri u,String s,String[] a){throw new UnsupportedOperationException();}
}

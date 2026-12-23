import panel148 from './panel148.bin';
import panel147 from './panel147.bin';
import panel145 from './panel145.bin';
import panel144 from './panel144.bin';
import panel143 from './panel143.bin';
import previous from './panel142.bin';
import panel from './panel.bin';
import apk from './forma.bin';
import icon from './icon.bin';
import page from './page.txt';
const release={versionCode:149,versionName:'1.49',sha256:'d4b1fb54928d4c99f6f430ca3ada35a53801079b2a5a9515b51c0e29efde3e6a'};
export default {async fetch(req,env){
 const path=new URL(req.url).pathname;
 if(path==='/workspace-149'||path==='/workspace-148'||path==='/workspace-147'||path==='/workspace-146'||path==='/workspace-145'||path==='/workspace-144'||path==='/workspace-143'||path==='/workspace-142'){
  const headers={'Access-Control-Allow-Origin':'https://appassets.androidplatform.net','Access-Control-Allow-Headers':'X-Forma-Session','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
  const session=req.headers.get('X-Forma-Session')
  if(req.method!=='POST'||!session)return new Response(null,{status:401,headers})
  const check=await env.GATE.fetch('https://forma-private.forma-studio-68e629.workers.dev/balance',{method:'POST',headers:{'X-Forma-Session':session}})
  if(!check.ok)return new Response(null,{status:403,headers})
  return new Response(path==='/workspace-142'?previous:path==='/workspace-148'?panel148:(path==='/workspace-146'||path==='/workspace-147')?panel147:path==='/workspace-145'?panel145:path==='/workspace-144'?panel144:path==='/workspace-143'?panel143:panel,{headers:{...headers,'Content-Type':'application/json'}})
 }
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
 function send(body,type,extra={}){
  return new Response(req.method==='HEAD'?null:body,{headers:{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer',...extra}})
 }
 if(path==='/')return send(page,'text/html; charset=utf-8',{'Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'"});
 if(path==='/icon.webp')return send(icon,'image/webp',{'Cache-Control':'public, max-age=3600'});
 if(path==='/update.json')return send(JSON.stringify(release),'application/json');
 if(path==='/Unreal-Models-149.apk'||path==='/Forma-149.apk'||path==='/latest.apk')return send(apk,'application/vnd.android.package-archive',{'Content-Disposition':'attachment; filename="Unreal-Models-149.apk"','Content-Length':String(apk.byteLength)});
 return new Response('Not found',{status:404});
}};

import panel143 from './panel143.bin';
import previous from './panel142.bin';
import panel from './panel.bin';
import apk from './forma.bin';
import icon from './icon.bin';
import page from './page.txt';
const release={versionCode:144,versionName:'1.44',sha256:'58b4529f6082fe0d6247f19f1f84dc2e9f73834bb0f2b6789e78e7d6670ca23a'};
export default {async fetch(req,env){
 const path=new URL(req.url).pathname;
 if(path==='/workspace-144'||path==='/workspace-143'||path==='/workspace-142'){
  const headers={'Access-Control-Allow-Origin':'https://appassets.androidplatform.net','Access-Control-Allow-Headers':'X-Forma-Session','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
  const session=req.headers.get('X-Forma-Session')
  if(req.method!=='POST'||!session)return new Response(null,{status:401,headers})
  const check=await env.GATE.fetch('https://forma-private.forma-studio-68e629.workers.dev/balance',{method:'POST',headers:{'X-Forma-Session':session}})
  if(!check.ok)return new Response(null,{status:403,headers})
  return new Response(path==='/workspace-142'?previous:path==='/workspace-143'?panel143:panel,{headers:{...headers,'Content-Type':'application/json'}})
 }
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
 function send(body,type,extra={}){
  return new Response(req.method==='HEAD'?null:body,{headers:{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer',...extra}})
 }
 if(path==='/')return send(page,'text/html; charset=utf-8',{'Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'"});
 if(path==='/icon.webp')return send(icon,'image/webp',{'Cache-Control':'public, max-age=3600'});
 if(path==='/update.json')return send(JSON.stringify(release),'application/json');
 if(path==='/Forma-144.apk'||path==='/latest.apk')return send(apk,'application/vnd.android.package-archive',{'Content-Disposition':'attachment; filename="Forma-144.apk"','Content-Length':String(apk.byteLength)});
 return new Response('Not found',{status:404});
}};

import apk from './forma.bin';
import icon from './icon.bin';
import page from './page.txt';
const release={versionCode:141,versionName:'1.41',sha256:'74b21ae01c768643b3223b7cb643a3c6d98610de24b589edc628adad286b6503'};
export default {async fetch(req){
 const path=new URL(req.url).pathname;
 if(!['GET','HEAD'].includes(req.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
 function send(body,type,extra={}){
  return new Response(req.method==='HEAD'?null:body,{headers:{'Content-Type':type,'X-Content-Type-Options':'nosniff','Cache-Control':'no-store','Referrer-Policy':'no-referrer',...extra}})
 }
 if(path==='/')return send(page,'text/html; charset=utf-8',{'Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'"});
 if(path==='/icon.webp')return send(icon,'image/webp',{'Cache-Control':'public, max-age=3600'});
 if(path==='/update.json')return send(JSON.stringify(release),'application/json');
 if(path==='/Forma-141.apk'||path==='/latest.apk')return send(apk,'application/vnd.android.package-archive',{'Content-Disposition':'attachment; filename="Forma-141.apk"','Content-Length':String(apk.byteLength)});
 return new Response('Not found',{status:404});
}};

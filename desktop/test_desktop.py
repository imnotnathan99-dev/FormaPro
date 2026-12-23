from playwright.sync_api import sync_playwright
import http.server,threading,json,zipfile,io,hashlib,base64,os
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
key=AESGCM.generate_key(bit_length=128); iv=os.urandom(12)
b64=lambda data:base64.b64encode(data).decode()
sample=b'''<!doctype html><html><head><script src="three.min.js"></script></head><body style="margin:0"><script>
const S={name:"Workshop",parts:[{id:1,name:"Floor",shape:"Block"},{id:2,name:"Cube",shape:"Block",color:"#d71938",pos:[0,2,0],size:[4,4,4]}],sel:[2]}
const MENUS={edit:['Undo','Redo','Select','Move','Rotate','Scale','Add Part'].map(t=>[t,'',()=>S.name=t])}
const r=new THREE.WebGLRenderer({antialias:true}),s=new THREE.Scene(),c=new THREE.PerspectiveCamera(45,1,0.1,200)
s.background=new THREE.Color(0x8ba4c4);document.body.append(r.domElement);c.position.set(10,8,10);c.lookAt(0,1,0)
const m=new THREE.Mesh(new THREE.BoxGeometry(4,4,4),new THREE.MeshNormalMaterial());m.position.y=2;s.add(m,new THREE.GridHelper(90,90))
onresize=()=>{c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix();r.setSize(innerWidth,innerHeight);r.render(s,c)};onresize()
</script></body></html>'''
buf=io.BytesIO()
with zipfile.ZipFile('../android/release/runtime-140.zip') as old,zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as new:
 for f in old.namelist():
  if f!='bundle.js':new.writestr(f,old.read(f))
 new.writestr('bundle.js','window.encrypted="'+b64(iv+AESGCM(key).encrypt(iv,sample,None))+'"')
data=buf.getvalue()
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_POST(self):
  if self.path=='/desktop':d=json.dumps(dict(js=Path('dock.js').read_text()+'\n'+Path('studio.js').read_text(),css=Path('studio.css').read_text())).encode()
  elif 'files=' in self.path:d=data
  else:d=json.dumps(dict(payload=b64(key),session='mock',route='sample')).encode()
  self.send_response(200);self.end_headers();self.wfile.write(d)
 def do_GET(self):
  if self.path=='/desktop':return self.do_POST()
  if self.path=='/login.js':
   self.send_response(200);self.send_header('Content-Type','text/javascript');self.end_headers()
   self.wfile.write(Path('login.js').read_text().replace('https://forma-private.forma-studio-68e629.workers.dev','').replace('2911233',str(len(data))).replace('ed6ed20c4887f192f1b92f8838b44c05e0e353a5697cc4d6a803f6a3583df2ba',hashlib.sha256(data).hexdigest()).encode());return
  if self.path=='/icon.webp':self.send_response(204);self.end_headers();return
  super().do_GET()
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),H)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':1360,'height':780});p.set_default_timeout(6000)
 errors=[];p.on('pageerror',lambda e:errors.append(e))
 p.goto('http://127.0.0.1:'+str(server.server_port))
 def login():
  p.locator('input[type=password]').fill('F30-'+'0'*32);p.locator('form button').click()
  p.wait_for_timeout(1700)
  p.locator('header').first.wait_for()
 login()
 def drag(sel,x,y,cancel=False):
  q=p.locator(sel).first.bounding_box();p.mouse.move(q['x']+q['width']*.4,q['y']+q['height']/2);p.mouse.down();p.mouse.move(x,y,steps=10)
  if cancel:p.keyboard.press('Escape')
  p.mouse.up()
 a='article:nth-of-type(2)'
 drag(a+' header',550,320)
 assert p.locator(a+'.floating').count()
 drag(a+' header',5,360,True);assert p.locator(a+'.floating').count()
 drag(a+' header',5,360);assert p.locator(a).bounding_box()['x']==0
 drag('.sx',300,430)
 assert abs(p.locator(a).bounding_box()['width']-300)<3
 drag(a+' header',580,760)
 assert p.locator(a).bounding_box()['y']>500
 p.reload();login();assert p.locator(a).bounding_box()['y']>500
 p.locator(a+' header button').click();assert p.locator(a).is_hidden()
 p.locator('nav').get_by_text('Window').click();p.locator('aside').get_by_text('Reset layout').click()
 assert p.locator(a).bounding_box()['x']>900
 p.locator('.ribbon').get_by_text('Move',exact=True).click();p.wait_for_timeout(600);assert p.locator('.title span').inner_text()=='Move'
 assert not errors,errors
 print('PASS')

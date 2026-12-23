from playwright.sync_api import sync_playwright
import http.server,threading,json,zipfile,io,hashlib,base64,os
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
key=AESGCM.generate_key(bit_length=128); iv=os.urandom(12)
b64=lambda data:base64.b64encode(data).decode()
sample=b'''<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><script src="three.min.js"></script></head><body style="margin:0;background:#191a1f;color:white;font:13px system-ui"><nav style="height:27px">File &nbsp; Edit &nbsp; View &nbsp; Add &nbsp; Window &nbsp; Help</nav><div style="height:27px">Home &nbsp; Model &nbsp; Mesh &nbsp; Scenes &nbsp; VFX</div><div class="ribbon" style="height:45px">Select &nbsp; Move &nbsp; Scale &nbsp; Rotate &nbsp; Snap &nbsp; Grid</div><script>
const S={name:"Workshop",parts:[{id:1,name:"Floor",shape:"Block"},{id:2,name:"Cube",shape:"Block",color:"#d71938",pos:[0,2,0],size:[4,4,4]}],sel:[2]}
const MENUS={edit:['Undo','Redo','Select','Move','Rotate','Scale','Add Part'].map(t=>[t,'',()=>S.name=t])}
const r=new THREE.WebGLRenderer({antialias:true}),s=new THREE.Scene(),c=new THREE.PerspectiveCamera(45,1,0.1,200)
s.background=new THREE.Color(0x8ba4c4);document.body.append(r.domElement);r.domElement.style.maxWidth='100%';c.position.set(10,8,10);c.lookAt(0,1,0)
const m=new THREE.Mesh(new THREE.BoxGeometry(4,4,4),new THREE.MeshNormalMaterial());m.position.y=2;s.add(m,new THREE.GridHelper(90,90))
onresize=()=>{c.aspect=innerWidth/(innerHeight-125);c.updateProjectionMatrix();r.setSize(innerWidth,innerHeight-125);r.render(s,c)};onresize()
</script><footer>Select tool | MCP live</footer></body></html>'''
from urllib.parse import urlparse
import mimetypes
apk=zipfile.ZipFile('../android/out/Forma.apk')
runtime=zipfile.ZipFile('../android/release/runtime-140.zip')
bundle='window.encrypted="'+b64(iv+AESGCM(key).encrypt(iv,sample,None))+'"'
def intercept(route):
 u=urlparse(route.request.url);f=u.path[1:]
 if f=='workspace-143':return route.fulfill(body=__import__('subprocess').check_output(['python3','../android/workspace.py']),content_type='application/json',headers={'Access-Control-Allow-Origin':'https://appassets.androidplatform.net','Access-Control-Allow-Headers':'X-Forma-Session'})
 if f=='unlock':
  assert u.query=='build=143'
  return route.fulfill(json=dict(payload=b64(key),project='test',session='sample',route='mock'),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'})
 if f=='bundle.js':body=bundle
 elif 'assets/'+f in apk.namelist():body=apk.read('assets/'+f)
 elif f in runtime.namelist():body=runtime.read(f)
 else:return route.fulfill(status=404,body='missing')
 route.fulfill(body=body,content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':768,'height':347},has_touch=True,is_mobile=True);p.set_default_timeout(4000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('console',lambda m:print(m.text[:120]) if m.type=='error' else None)
 p.route('**/*',intercept)
 p.add_init_script("window.prompt=(cmd)=>{if(cmd==='forma:install')return 'ready';return 'ok'}")
 p.goto('https://appassets.androidplatform.net/index.html')
 p.fill('#access','F30-'+'0'*32);p.tap('#go');p.wait_for_timeout(1800)
 print(p.locator('body').inner_text()[:150])
 assert not errors,errors
 assert p.locator('nav').count()==1 and p.locator('.ribbon').count()==1
 assert not p.locator('iframe').count()
 assert p.locator('canvas').bounding_box()['width']==768
 assert p.locator('.area').is_hidden()
 p.tap('.chip');p.wait_for_timeout(300)
 assert p.locator('.area').bounding_box()['y']==99
 assert p.locator('.area').is_visible()
 assert p.locator('article').first.is_visible()
 c=p.context.new_cdp_session(p)
 def drag(selector,x,y):
  q=p.locator(selector).first.bounding_box()
  sx=q['x']+q['width']*.35;sy=q['y']+q['height']*.5
  for i in range(13):
   c.send('Input.dispatchTouchEvent',dict(type='touchStart' if i==0 else 'touchMove',touchPoints=[{'x':sx+(x-sx)*i/12,'y':sy+(y-sy)*i/12}]))
  c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
 a='article:nth-of-type(2)'
 drag(a+' header',380,160)
 assert p.locator(a+'.floating').count()
 drag(a+' header',10,165)
 assert p.locator(a).bounding_box()['x']==0
 drag('.sx',195,170)
 assert abs(p.locator(a).bounding_box()['width']-195)<5
 p.wait_for_timeout(600);p.tap('.chip');p.wait_for_timeout(300)
 assert p.locator('.area').is_hidden()
 p.tap('.more');p.tap('aside button:text("Reset layout")')
 p.wait_for_timeout(450)
 assert p.locator(a).bounding_box()['x']>500
 p.set_viewport_size({'width':375,'height':812});p.wait_for_timeout(750);print(p.evaluate('[innerWidth,document.documentElement.clientWidth,visualViewport.width]'))
 assert p.locator('canvas').bounding_box()['width']==375
 assert p.locator('nav').count()==1 and not p.locator('iframe').count()
 assert not errors,errors
 print('PASS')

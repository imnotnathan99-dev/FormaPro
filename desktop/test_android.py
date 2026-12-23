from playwright.sync_api import sync_playwright
import http.server,threading,json,zipfile,io,hashlib,base64,os
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
key=AESGCM.generate_key(bit_length=128); iv=os.urandom(12)
b64=lambda data:base64.b64encode(data).decode()
sample=b'''<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><script src="three.min.js"></script></head><body style="margin:0;background:#191a1f;color:white;font:13px system-ui"><div id="home"><div class="hw"><header class="hh"><b class="hb">Unreal Models</b></header><div class="hs"><h2>Files</h2><div class="hq2"><button id="himp" onclick="window.picked=true">Import</button><button id="hnew" class="pri" onclick="enter({})">New project</button></div></div>
<div class="fg"><div class="fc"><canvas width="160" height="80"></canvas><div class="nm">Workshop</div><button data-open="Workshop" onclick="enter({})">Open</button></div><div class="fc"><div class="nm">Airship</div><button data-open="Airship" onclick="enter({})">Open</button></div></div></div></div>
<div id="app" hidden><nav style="height:27px">File &nbsp; Edit &nbsp; View &nbsp; Add &nbsp; Window &nbsp; Help</nav><div style="height:27px"><button>Home</button><button>Model</button><button>Mesh</button><button>Scenes</button><button>VFX</button></div><div class="ribbon" style="height:45px"><button onclick="S.name='Moved'">Move</button> Select Scale Rotate Snap Grid</div><script>
const S={name:"Workshop",parts:[{id:1,name:"Floor",shape:"Block"},{id:2,name:"Cube",shape:"Block",color:"#d71938",pos:[0,2,0],size:[4,4,4]}],sel:[2]}
const MENUS={edit:['Undo','Redo','Select','Move','Rotate','Scale','Add Part','Rotate 90','Select all','Export project (.json)','Import project (.json)','Import model (.obj)'].map(t=>[t,'',()=>S.name=t])}
const r=new THREE.WebGLRenderer({antialias:true}),s=new THREE.Scene(),c=new THREE.PerspectiveCamera(45,1,0.1,200)
window.JV={x:0,y:0,s:0};s.background=new THREE.Color(0x8ba4c4);const vp=document.createElement('div');vp.id='vp';vp.style.position='relative';vp.innerHTML='<div id="joy" style="position:absolute"><div id="knob"></div></div><div id="jz" style="position:absolute"></div><div id="cam"><button>Slower</button><button>Look</button></div>'
function enter(d){document.getElementById('home').hidden=true;document.getElementById('app').hidden=false;if(d.open)Object.assign(S,d.open)}
const ACT={con:()=>window.connected=true}
document.getElementById('app').append(vp);r.domElement.id='cv';vp.prepend(r.domElement);r.domElement.style.maxWidth='100%';c.position.set(10,8,10);c.lookAt(0,1,0)
const m=new THREE.Mesh(new THREE.BoxGeometry(4,4,4),new THREE.MeshNormalMaterial());m.position.y=2;s.add(m,new THREE.GridHelper(90,90))
r.setSize(innerWidth,innerHeight-125)
onresize=()=>{const el=r.domElement;c.aspect=el.clientWidth/el.clientHeight;c.updateProjectionMatrix();r.setSize(el.clientWidth,el.clientHeight,false);r.render(s,c)};onresize()
r.domElement.onpointerdown=()=>S.name='Canvas touch'
</script><footer>Select tool | MCP live</footer></div></body></html>'''
from urllib.parse import urlparse
import mimetypes
apk=zipfile.ZipFile('../android/out/Forma.apk')
runtime=zipfile.ZipFile('../android/release/runtime-140.zip')
bundle='window.encrypted="'+b64(iv+AESGCM(key).encrypt(iv,sample,None))+'"'
def intercept(route):
 u=urlparse(route.request.url);f=u.path[1:]
 if f=='workspace-149':return route.fulfill(body=__import__('subprocess').check_output(['python3','../android/workspace.py']),content_type='application/json',headers={'Access-Control-Allow-Origin':'https://appassets.androidplatform.net','Access-Control-Allow-Headers':'X-Forma-Session'})
 if f=='unlock':
  assert u.query=='build=149'
  return route.fulfill(json=dict(payload=b64(key),project='test',session='sample',route='mock'),headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'})
 if f=='mock':
  assert route.request.post_data_json['method']=='tools/list'
  return route.fulfill(json={'result':{'tools':[{'name':'get_scene'}]}},headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*'})
 if f=='F-512.png':body=Path('../android/res/drawable/forma.png').read_bytes()
 elif f=='bundle.js':body=bundle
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
 assert p.locator('#templates,.caption').count()==0
 assert p.locator('.files h2').text_content()=='Files'
 assert p.locator('.files button').count()==3
 assert p.locator('footer,dialog,[data-action="connect"]').count()==0
 assert p.locator('header').inner_text()=='Updates'
 assert p.locator('#access').is_hidden()
 assert p.evaluate("document.fonts.check('14px UM') && getComputedStyle(document.body).fontFamily.startsWith('UM')")
 assert p.evaluate("getComputedStyle(document.getElementById('earth')).backgroundImage.includes('earth.webp')")
 p.tap('#new');assert p.locator('#access').is_visible()
 p.fill('#access','bad');p.tap('#go');assert 'full F30' in p.locator('#note').inner_text()
 p.tap('#back');p.tap('#new')
 p.fill('#access','F30-'+'0'*32);p.tap('#go');p.wait_for_timeout(1800)
 print('Checking the desktop workspace')
 assert not errors,errors
 assert p.locator('nav:visible').count()==1 and p.locator('.ribbon:visible').count()==1
 assert not p.locator('iframe').count()
 assert p.locator('#forma-desktop').count()==1
 assert p.locator('.area').is_visible()
 assert p.locator('article').first.is_visible()
 assert p.locator('#cam').is_hidden()
 p.tap('nav:visible button:text-is("View")')
 assert p.locator('aside').get_by_text('Look',exact=True).count()==1
 p.tap('nav:visible button:text-is("MCP")');p.tap('aside button:text-is("Connections")')
 assert p.evaluate('window.connected')
 notices=[]
 def alert(d):
  notices.append(d.message);d.dismiss()
 p.on('dialog',alert)
 p.tap('nav:visible button:text-is("MCP")');p.tap('aside button:text-is("Check MCP tools")');p.wait_for_timeout(400)
 assert notices and '1 tool.' in notices[-1],notices
 joy=p.locator('#joy').bounding_box()
 assert joy['x']>118
 p.tap('.ribbon:visible button:text-is("Toolbox")');p.wait_for_timeout(250)
 assert p.locator('#joy').bounding_box()['x']<20
 p.tap('.ribbon:visible button:text-is("Toolbox")');p.wait_for_timeout(250)
 assert p.locator('#joy').bounding_box()['x']==joy['x']
 assert p.locator('#cv').bounding_box()==p.locator('.render-slot').bounding_box()
 assert p.locator('.ribbon:visible button').evaluate_all('(bs)=>bs.every(b=>b.scrollWidth<=b.clientWidth+1)')
 assert p.locator('.ribbon:visible').get_by_text('Select',exact=True).count()==1
 p.tap('#cv');p.wait_for_timeout(650)
 assert p.locator('.title span').inner_text()=='Canvas touch'
 p.tap('.ribbon:visible button:text-is("Move")')
 p.wait_for_timeout(600)
 assert p.locator('.title span').inner_text()=='Moved'
 p.tap('nav:visible button:text-is("File")')
 p.tap('aside button:text-is("Import model (.obj)")')
 p.wait_for_timeout(600)
 assert p.locator('.title span').inner_text()=='Import model (.obj)'
 p.tap('nav:visible button:text-is("File")')
 p.tap('aside button:text-is("Export RBXM")')
 assert p.locator('#imo-link-root dialog[open]').count()==1
 p.evaluate('window.formaDismiss()')
 c=p.context.new_cdp_session(p)
 x=joy['x']+joy['width']/2;y=joy['y']+joy['height']/2
 for end in ['touchEnd','touchCancel']:
  c.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[{'x':x+1,'y':y}]))
  assert p.evaluate('JV.x===0 && JV.y===0')
  c.send('Input.dispatchTouchEvent',dict(type='touchMove',touchPoints=[{'x':x+60,'y':y-60}]))
  p.wait_for_timeout(100)
  assert p.evaluate('JV.x>.65 && JV.y<-.65 && JV.s===1'),p.evaluate('JV')
  c.send('Input.dispatchTouchEvent',dict(type=end,touchPoints=[]))
  assert p.evaluate('JV.x===0 && JV.y===0 && JV.s===0')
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
 assert not p.locator('.expand,.restore').count()
 assert not p.get_by_text('Viewport',exact=True).count()
 p.tap('nav:visible button:text-is("Window")')
 assert not p.get_by_text('Viewport',exact=True).count()
 p.tap('aside button:text("Reset layout")')
 p.wait_for_timeout(450)
 assert p.locator(a).bounding_box()['x']>500
 p.set_viewport_size({'width':375,'height':812});p.wait_for_timeout(750)
 assert p.locator('#cv').bounding_box()==p.locator('.render-slot').bounding_box()
 assert p.locator('nav:visible').count()==1 and not p.locator('iframe').count()
 assert not errors,errors
 for action in ['import','open','starred','device']:
  p.reload();p.tap('[data-action="'+action+'"]')
  p.fill('#access','F30-'+'0'*32);p.tap('#go')
  if action=='import':
   p.locator('#forma-desktop .render-slot').wait_for()
   assert p.evaluate('S.parts.length')==0
   assert p.locator('aside:visible button').count()>=1
   continue
  p.locator('.um-files').wait_for()
  assert not p.locator('#forma-desktop').count()
  if action=='open':
   p.fill('.um-files input','shop')
   assert p.locator('.fc:visible').count()==1
   p.tap('.um-star:visible')
   p.fill('.um-files input','')
   p.select_option('.um-files select','name')
   assert p.locator('.nm').first.text_content()=='Airship'
  if action=='starred':
   assert p.locator('.fc:visible .nm').all_text_contents()==['Workshop']
   p.tap('.fc:visible [data-open]')
   p.locator('#forma-desktop .render-slot').wait_for()
  if action=='device':
   p.tap('.um-device button')
   assert p.evaluate('window.picked')
 assert not errors,errors
 print('PASS')

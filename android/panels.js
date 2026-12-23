// Adapt the original engine in place. Its input listeners, project state, menus,
// file inputs and dialogs stay in this document. The UI has no second WebView.
function connectRenderer(slot){
 const canvas=installDocks.canvas
 const rect=canvas.getBoundingClientRect()
 let stage=canvas.closest('#vp')||canvas
 const legacy=new Set()
 const controls='button,.tool,.tab,[data-action],[data-cmd],[role=button],[role=tab],[data-tool],[data-tab],[onclick],a[title]'
 const text=el=>(el.textContent.trim()||el.getAttribute('aria-label')||el.title||el.dataset.tool||el.dataset.tab||el.dataset.action||'').replace(/\s+/g,' ').trim()
 const modal='dialog,[role=dialog],.modal,.popup,.popover,[role=menu],#imo-link-root,#forma-desktop'
 // Include the renderer's own orbit controls and overlays, never the main toolbar.
 for(let p=canvas.parentElement;stage===canvas&&p&&p!==document.body;p=p.parentElement){
  const r=p.getBoundingClientRect()
  if(Math.abs(r.top-rect.top)>6||Math.abs(r.bottom-rect.bottom)>8||Math.abs(r.width-rect.width)>12)break
  if(p.querySelector('nav,[role=menubar],.ribbon,#ribbon'))break
  stage=p
 }
 function suppress(el){
  if(el.contains(canvas)||el.closest(modal)||el.matches('script,style,link,input,template'))return
  legacy.add(el);el.setAttribute('data-forma-retired','')
 }
 for(let p=stage;p&&p!==document.body;p=p.parentElement){
  for(const el of p.parentElement.children){
   if(el===p||el.matches(modal)||el.contains(canvas))continue
   const r=el.getBoundingClientRect()
   if(!r.height||!r.width)continue
   const label=el.textContent.trim().slice(0,450)
   const row=r.bottom<=rect.top+6||r.top>=rect.bottom-6
   const side=r.right<=rect.left+4||r.left>=rect.right-4
   if(row||side||el.matches('nav,header,footer,[role=menubar],.ribbon,.toolbar,#toolbar,#ribbon')||
    (/File\s*Edit\s*View|Home\s*Model\s*Mesh|Select\s*Move\s*(?:Rotate|Scale)/i.test(label)&&r.height<=innerHeight*.6))suppress(el)
  }
 }
 for(const el of document.querySelectorAll('nav,header,footer,[role=menubar],.ribbon,#ribbon,.menubar,#menubar,.topbar,#topbar,[role=tablist]')){
  if(!stage.contains(el)&&!el.closest(modal))suppress(el)
 }
 for(const el of stage.querySelectorAll(controls))if(/^Panels$/i.test(text(el)))suppress(el)
 for(const el of document.querySelectorAll('#top,#bar2,#side,#stat,#tools,#dock,#hud,#ribbon,#ribbonTabs')){
  if(!el.contains(canvas)&&!el.closest('#home,dialog'))suppress(el)
 }
 const cameraNodes=new Set()
 function captureCamera(){
  for(const b of stage.querySelectorAll('button,[data-a],[data-k],[role=button]')){
   if(b.closest('#fly,#joy,#gz,dialog'))continue
   const label=[text(b),b.dataset.tip,b.title,b.dataset.a,b.dataset.k].join(' ')
   if(!/\b(look|orbit|focus|camera|camera speed|speed|camspd|camspeed)\b/i.test(label))continue
   const parent=b.parentElement
   const group=parent!==stage&&!parent.contains(canvas)&&!parent.querySelector('#joy,#fly,#gz')&&parent.querySelectorAll('button').length<=8?parent:b
   group.setAttribute('data-forma-retired','')
   cameraNodes.add(group)
  }
 }
 captureCamera()
 const sheet=document.createElement('style')
 sheet.textContent=`
 html,body{margin:0!important;overflow:hidden!important}
 #app:not([hidden]){padding:0!important;gap:0!important;position:fixed!important;inset:0!important;width:100%!important;height:100%!important}
 #vp[data-forma-stage]{border:0!important;border-radius:0!important;contain:layout paint}
 #vp #joy{width:var(--stick)!important;height:var(--stick)!important;transition:opacity .12s!important}
 #vp #joy:not(.act){left:10px!important;bottom:9px!important;top:auto!important}
 #vp #jz{left:0!important;bottom:0!important;width:min(43%,calc(var(--stick) + 44px))!important;height:min(64%,calc(var(--stick) + 36px))!important}
 #vp #knob{max-width:43%!important;max-height:43%!important}
 #vp #fly{bottom:7px!important;right:7px!important;gap:4px!important}
 #vp #fly button{width:clamp(26px,calc(var(--stick)*.45),38px)!important;height:clamp(26px,calc(var(--stick)*.45),38px)!important;min-height:0!important}
 #vp #gz{width:min(13%,48px)!important;height:auto!important;aspect-ratio:1}
 
 [data-forma-retired]{display:none!important}
 [data-forma-stage]{position:fixed!important;inset:auto!important;top:var(--fy)!important;left:var(--fx)!important;width:var(--fw)!important;height:var(--fh)!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;box-sizing:border-box!important;overflow:hidden!important;transform:none!important}
 [data-forma-renderer]:not([data-forma-stage]){width:100%!important;height:100%!important;max-width:none!important;max-height:none!important}
 `
 document.head.append(sheet)
 stage.setAttribute('data-forma-stage','')
 canvas.setAttribute('data-forma-renderer','')
 let last=''
 function resize(){
  const r=slot.getBoundingClientRect()
  const next=[r.left,r.top,r.width,r.height].map(Math.round)
  if(!next[2]||!next[3]||last===next.join(','))return
  last=next.join(',')
  next.forEach((n,i)=>stage.style.setProperty(['--fx','--fy','--fw','--fh'][i],n+'px'))
  stage.style.setProperty('--stick',Math.floor(Math.min(86,next[2]*.26,next[3]*.38))+'px')
  window.dispatchEvent(new Event('resize'))
  if(!document.querySelector('#joy.act'))window.JH?.()
 }
 new ResizeObserver(resize).observe(slot)
 new MutationObserver(resize).observe(slot.parentNode,{attributes:true,attributeFilter:['style']})
 requestAnimationFrame(resize)
 const tabs=new Map(),actions=new Map()
 function scan(){
  actions.clear();tabs.clear();captureCamera()
  for(const el of legacy){
   if(!el.isConnected)continue
   for(const b of [el,...el.querySelectorAll(controls)]){
    if(!b.matches(controls)||b.disabled)continue
    const label=(text(b)||b.dataset.tip||b.dataset.k||'').replace(/^(Select|Move|Rotate|Scale|Grid|Snap|Undo|Redo|Import)(?: tool|\s*\([A-Z]\))$/i,'$1')
    if(!label||label.length>58||/^(Look|Orbit|Sun|Focus|Panels|Camera speed|MCP|Connectors|Projects|My projects)$/i.test(label))continue
    if(/^(Home|Model|Mesh|Scenes?|VFX|Rig|Animation|Animate|Physics|Materials|Terrain|Script|UI|Plugins)$/i.test(label)){
     tabs.set(label,b);continue
    }
    if(/^(File|Edit|View|Add|Window|Help|Export|Panels|Forma)$/i.test(label))continue
    if(!actions.has(label))actions.set(label,b)
   }
  }
 }
 scan()
 const extraTabs=()=>[...tabs.keys()].filter(n=>!['Home','Model','View'].includes(n))
 const invoke=name=>()=>{scan();actions.get(name)?.click()}
 return {
  extraTabs,
  projects(){if(typeof showHome==='function')showHome();else document.querySelector('[data-a="home"]')?.click()},
  connect:openConnectors,
  checkMcp,
  camera(){
   const map=new Map()
   for(const el of cameraNodes){
    if(!el.isConnected)continue
    for(const b of el.matches('button')?[el]:el.querySelectorAll('button,[role=button]')){
     let label=text(b)||b.dataset.tip||b.dataset.a
     if(!label)continue
     if(/^(−|-|–)$/.test(label))label='Slower'
     if(label==='+')label='Faster'
     map.set(label,[label,()=>{b.click();slot.getRootNode().querySelector('.tabs button.on')?.textContent==='View'&&slot.getRootNode().querySelector('.tabs button.on').click()},'Move'])
    }
   }
   return Array.from(map.values())
  },
  chooseTab(name){tabs.get(name)?.click();scan()},
  tabActions(){return [...actions.keys()].map(n=>[n,invoke(n),n.split(' ')[0]])},
  desktopScene(){
   if(typeof S!=='undefined'&&Array.isArray(S?.parts))return S
   if(typeof data==='function')return data()
  },
  desktopMenus(){
   scan()
   const menus=typeof MENUS==='undefined'?{}:MENUS
   return {...menus,desktopTools:[...actions.keys()].map(n=>[n,'',invoke(n)])}
  },
  formaStudioTab:name=>window.formaStudioTab?.(name)
 }
}
function openConnectors(){
 if(typeof ACT!=='undefined'&&typeof ACT.con==='function')return ACT.con()
 if(typeof conDlg==='function')return conDlg()
 const button=document.querySelector('#hcon,[data-a="con"],[data-a="connectors"]')
 if(button)return button.click()
 alert('Open the project list and choose Connectors.')
}
async function checkMcp(log){
 const {base,project}=window.fpass||{}
 const route=window.umRoute
 if(!project||!route||base!=='https://forma-private.forma-studio-68e629.workers.dev')return alert('Reopen your project to refresh the connection.')
 const url=new URL('/'+route.replace(/^\/+/,''),base)
 if(url.origin!==base)return
 url.searchParams.set('key',project)
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),15000)
 try{
  log('Checking MCP…')
  const resp=await fetch(url,{method:'POST',credentials:'omit',redirect:'error',signal:ctrl.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/list',params:{}})})
  if(resp.status===429)throw Error('Daily request limit reached.')
  if(!resp.ok)throw Error('MCP returned '+resp.status+'. Reopen the project and check Connections.')
  const list=(await resp.json()).result?.tools
  if(!Array.isArray(list)||!list.length)throw Error('MCP returned no tools.')
  const message='MCP responded with '+list.length+(list.length===1?' tool.':' tools.')
  log(message);alert(message)
 }catch(e){
  const message=e.name==='AbortError'?'MCP timed out. Check your connection.':e.message
  log(message);alert(message)
 }finally{clearTimeout(timer)}
}
function starter(name){
 const sets={cube:['block'],parts:['block','wedge','ball','cyl'],sphere:['ball'],empty:[]}
 const names={cube:'Cube',parts:'Roblox parts',sphere:'Sphere',empty:'Untitled'}
 const parts=sets[name].map((shape,i)=>({
  id:i+1,name:shape==='cyl'?'Cylinder':shape[0].toUpperCase()+shape.slice(1),shape,
  pos:name==='parts'?[(i-1.5)*4,1.5,0]:[0,2,0],rot:[0,0,0],size:name==='parts'?[3,3,3]:[4,4,4],u:0,
  color:name==='sphere'?'#d89060':['#aaa9a7','#207aba','#e5ab3d','#c64b36'][i]
 }))
 return {name:names[name],scene:'unreal',parts,joints:[],nid:parts.length+1,uid:1,sel:[]}
}
function installDocks(css){
 if(document.getElementById('forma-desktop'))return
 const homeStyle=document.createElement('style')
 homeStyle.textContent=`
 :root{--a:#ec183b!important;--bg:#080809!important;--h:#151516!important;--p:#181819!important;--bd:#343435!important}
 html body,html body :is(button,input,select,dialog,header,footer,nav){font-family:IMO,system-ui,sans-serif!important;accent-color:#ec183b!important}
 #home{background:linear-gradient(#0005,#040611cf),url(earth.webp) center/cover fixed,#000!important;color:#eee!important}
 #home .hw{max-width:1100px!important;padding:0 4vw 24px!important;margin:auto}
 #home .hh{background:#101011!important;height:42px!important;padding:6px 8px!important}
 #home .hero{background:none!important;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:10px!important;text-align:center;padding:12px!important;margin:0!important;border:none!important}
 #home .hero h1{font:400 clamp(21px,4.7vw,42px) IMO,system-ui!important;letter-spacing:0;margin:0!important}
 #home .hero p,#home .hero small,#home .me,#home .hf,#home #hthm{display:none!important}
 #home .hs{margin:7px 0 12px!important}
 #home .fc,#home .fe,body dialog{background:#151516!important;border:1px solid #333!important;border-radius:10px!important}
 #home button{min-height:30px!important;box-shadow:none!important;font-size:12px!important}
 html body #home button.pri,html body button.primary,html body button.active{background:#cf1230!important;color:#ffffff!important;border-color:#f8405b!important}
 #home .hq{display:flex;gap:8px;justify-content:center}
 #home .fg{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(176px,100%),1fr));gap:10px}
 `
 document.head.append(homeStyle)
 document.title='Unreal Models'
 let intent=window.umIntent,host=null
 function mount(){
  const home=document.getElementById('home'),app=document.getElementById('app')
  const homeVisible=home&&!home.hidden&&home.getClientRects().length>0
  if(host)host.hidden=!!homeVisible||!!app?.hidden
  if(homeVisible){
   for(const n of home.querySelectorAll('.hb,.hero h1'))if(n.textContent!=='Unreal Models')n.textContent='Unreal Models'
   const con=home.querySelector('#hcon')
   if(con&&con.textContent!=='MCP connections')con.textContent='MCP connections'
   const create=home.querySelector('#hnew2,#hnew')
   if(!intent||!create)return
   const action=intent;intent=null
   if(action==='connect')openConnectors()
   else if(action==='new')create.click()
   else if(action==='import'){
    window.umImport=true
    if(typeof enter==='function')enter({open:starter('empty')})
    else create.click()
   }
   else if(['cube','parts','sphere','empty'].includes(action)){
    if(typeof enter==='function')enter({open:starter(action)})
    else create.click()
   }
   return
  }
  if(host||app?.hidden)return
  const visible=[...document.querySelectorAll('canvas')].filter(c=>!c.closest('#home,#splash,dialog,[role=dialog]')&&!['fx','gz'].includes(c.id)&&c.clientWidth>100&&c.clientHeight>48&&getComputedStyle(c).visibility!=='hidden')
  const canvas=visible.find(c=>c.id==='cv')||visible.sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0]
  if(!canvas)return
  installDocks.canvas=canvas
  host=document.createElement('div')
  host.id='forma-desktop'
  const surface=host.attachShadow({mode:'open'})
  const style=document.createElement('style');style.textContent=css;surface.append(style)
  document.body.append(host)
  if(intent==='import')window.umImport=true
  start(surface,null,window.fpass,true)
  if(intent==='connect')openConnectors()
  intent=null
 }
 function ready(){
  mount()
  const observer=new MutationObserver(mount)
  for(const id of ['home','app']){
   const el=document.getElementById(id)
   if(el)observer.observe(el,{attributes:true,attributeFilter:['hidden','style'],childList:true})
  }
  setInterval(()=>{if(!document.hidden&&!host)mount()},400)
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true})
 else ready()
}

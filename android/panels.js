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
 #vp #joy{position:absolute!important;width:var(--stick)!important;height:var(--stick)!important;box-sizing:border-box!important;border-radius:50%!important;pointer-events:none!important;opacity:1!important;transition:border-color .1s!important;background:radial-gradient(circle,#15192799 43%,#070911bd 44%,#141724bc 100%)!important;border:1px solid #ffffff80!important;box-shadow:0 3px 10px #0004,inset 0 0 0 3px #0003!important}
 #vp #joy:not(.act),#vp #joy.fixed-pad{left:10px!important;bottom:9px!important;top:auto!important}
 #vp #joy .ar{display:none!important}
 #vp #joy:before{content:"";position:absolute;inset:5%;border-radius:50%;background:repeating-conic-gradient(from -5deg,#fffc 0deg 10deg,transparent 10deg 90deg);mask:radial-gradient(closest-side,transparent 80%,black 82%);-webkit-mask:radial-gradient(closest-side,transparent 80%,black 82%)}
 #vp #joy.act{border-color:#ff3556!important}
 #vp #joy.sprint{box-shadow:0 0 0 2px #fb2249,0 0 13px #fa234c99!important}
 #vp #jz{position:absolute!important;left:4px!important;bottom:3px!important;width:calc(var(--stick) + 12px)!important;height:calc(var(--stick) + 12px)!important;border-radius:50%;touch-action:none;z-index:3}
 #vp #joy #knob{position:absolute!important;left:31%!important;top:31%!important;width:38%!important;height:38%!important;margin:0!important;border-radius:50%!important;box-sizing:border-box!important;background:radial-gradient(circle at 38% 26%,#fff,#ccd2dd)!important;border:2px solid #fff!important;box-shadow:0 2px 6px #0008!important;transition:none!important}
 #vp #joy.act #knob{background:linear-gradient(#ff516b,#d40933)!important}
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
 // Keep the engine's own controller as a fallback on builds without a shared axis object.
 const pad=stage.querySelector('#joy'),zone=stage.querySelector('#jz'),thumb=pad?.querySelector('#knob')
 if(pad&&zone&&thumb&&window.JV){
  pad.classList.add('fixed-pad')
  let pointer=null
  const axes=window.JV
  function move(e){
   if(e.pointerId!==pointer)return
   const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
   const distance=Math.hypot(x,y),travel=Math.max(1,r.width*.31)
   const power=Math.min(1,Math.max(0,(distance/travel-.12)/.88))
   const scale=power/(distance||1)
   axes.x=x*scale;axes.y=y*scale;axes.s=power>=.99?1:0
   thumb.style.transform='translate('+axes.x*travel+'px,'+axes.y*travel+'px)'
   pad.classList.toggle('sprint',!!axes.s)
  }
  function reset(){
   if(pointer===null)return
   const id=pointer;pointer=null
   axes.x=axes.y=axes.s=0
   pad.classList.remove('act','sprint');thumb.style.transform=''
   if(zone.hasPointerCapture(id))zone.releasePointerCapture(id)
  }
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
   zone.addEventListener(type,e=>{
    e.stopImmediatePropagation()
    if(type==='pointerdown'){
     if(pointer!==null||e.button!==0)return
     e.preventDefault();zone.setPointerCapture(e.pointerId)
     pointer=e.pointerId;pad.classList.add('act');move(e)
    }else if(type==='pointermove')move(e)
    else if(pointer===e.pointerId)reset()
   },true)
  }
  window.addEventListener('blur',reset)
  document.addEventListener('visibilitychange',reset)
  new ResizeObserver(reset).observe(stage)
 }
 let last=''
 function resize(){
  const r=slot.getBoundingClientRect()
  const next=[r.left,r.top,r.width,r.height].map(Math.round)
  if(!next[2]||!next[3]||last===next.join(','))return
  last=next.join(',')
  next.forEach((n,i)=>stage.style.setProperty(['--fx','--fy','--fw','--fh'][i],n+'px'))
  stage.style.setProperty('--stick',Math.floor(Math.max(0,Math.min(98,next[2]*.36,next[3]*.46,next[3]-16)))+'px')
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
// Enhance the project's existing file cards without copying model data to the launcher.
function setupFiles(home,mode){
 const list=home.querySelector('.fg,.fe')
 const browse=home.querySelector('#himp')
 if(browse&&browse.textContent!=='Browse device')browse.textContent='Browse device'
 if(!list||list.hasAttribute('data-um-files'))return
 list.setAttribute('data-um-files','')
 const cards=[...list.querySelectorAll('.fc')]
 const key='um.starred.v1.'+String(window.fpass?.slot??'local')
 const stars=new Set()
 try{for(const name of JSON.parse(localStorage.getItem(key)||'[]'))if(typeof name==='string')stars.add(name)}catch{}
 const controls=document.createElement('div')
 controls.className='um-files'
 controls.innerHTML='<div class="um-filters"><button type="button" data-filter="all">Recent</button><button type="button" data-filter="star">Starred</button></div><input type="search" aria-label="Search projects" placeholder="Search projects"><select aria-label="Sort projects"><option value="date">Recent first</option><option value="name">Name A–Z</option></select>'
 const empty=document.createElement('p')
 empty.className='um-no-files';empty.setAttribute('role','status')
 list.before(controls);list.after(empty)
 const input=controls.querySelector('input'),sort=controls.querySelector('select')
 let onlyStars=mode==='starred'
 const rows=cards.map((card,index)=>{
  const open=card.querySelector('[data-open],[data-last]')
  const name=open?.dataset.open||card.querySelector('.nm')?.textContent.trim()||''
  const pin=document.createElement('button')
  pin.type='button';pin.className='um-star'
  pin.setAttribute('aria-label','Star '+name)
  if(name&&!open?.hasAttribute('data-last'))card.append(pin)
  pin.onclick=e=>{
   e.stopPropagation()
   if(stars.has(name))stars.delete(name);else stars.add(name)
   try{localStorage.setItem(key,JSON.stringify([...stars]))}catch{}
   refresh()
  }
  return {card,index,name,pin}
 })
 function refresh(){
  const query=input.value.trim().toLocaleLowerCase()
  let count=0
  for(const {card,name,pin} of rows){
   const starred=stars.has(name)
   pin.setAttribute('aria-pressed',String(starred))
   pin.textContent=starred?'★':'☆'
   card.hidden=(onlyStars&&!starred)||!name.toLocaleLowerCase().includes(query)
   if(!card.hidden)count++
  }
  for(const b of controls.querySelectorAll('button'))b.setAttribute('aria-pressed',String((b.dataset.filter==='star')===onlyStars))
  empty.hidden=!!count||(!cards.length&&!onlyStars&&!query)
  if(list.classList.contains('fe'))list.hidden=!empty.hidden
  empty.textContent=query?'No matching projects.':'Star a saved project in Recent to see it here.'
 }
 controls.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();onlyStars=b.dataset.filter==='star';refresh()})
 input.oninput=refresh
 sort.onchange=()=>{
  rows.sort((a,b)=>sort.value==='name'?a.name.localeCompare(b.name,undefined,{numeric:true}):a.index-b.index)
  for(const item of rows)list.append(item.card)
 }
 refresh()
 if(mode==='device'&&browse){
  const prompt=document.createElement('div')
  prompt.className='um-device'
  prompt.innerHTML='<span>Open a project file from your device</span><button type="button">Choose file</button>'
  prompt.querySelector('button').onclick=e=>{e.stopPropagation();browse.click()}
  controls.before(prompt)
  browse.hidden=true
 }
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
 #home [hidden]{display:none!important}
 #home .hw{max-width:1080px!important}
 #home .hh{background:#080a10db!important;backdrop-filter:blur(14px)}
 #home .hero,#home #hnew2{display:none!important}
 #home .hs{margin:18px 0 12px!important;flex-wrap:wrap}
 #home .hs h2{font-weight:400!important;font-size:21px!important}
 #home .hs small{display:none}
 #home .hq2 button,#home .um-files button,#home .um-device button{padding:6px 10px!important;border-radius:8px!important}
 #home .um-files,#home .um-device{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:10px 0 14px}
 #home .um-filters{display:flex;gap:3px;background:#10131cdd;border:1px solid #ffffff24;padding:3px;border-radius:11px}
 #home .um-filters button{background:transparent!important;color:#b5bfcc!important;border:0!important}
 #home .um-filters button[aria-pressed=true]{background:#41202d!important;color:#ff8394!important}
 #home .um-files input,#home .um-files select{min-width:0;width:auto;font-size:12px;height:36px;background:#10131ce8!important;border:1px solid #ffffff30!important;padding:0 10px;border-radius:9px;color:white}
 #home .um-files input{flex:1 1 130px}
 #home .um-files select{flex:0 1 auto}
 #home .fc{position:relative;background:#10131ceb!important;border-color:#ffffff21!important;border-radius:13px!important;overflow:hidden}
 #home .fc .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #home .fc .um-star{font:20px system-ui!important;position:absolute;top:7px;right:7px;border-radius:9px!important;width:33px;height:33px;background:#07080bcf!important;color:#eee!important;padding:0!important}
 #home .fc .um-star[aria-pressed=true]{color:#ff4863!important}
 #home .um-no-files,#home .um-device{padding:14px;border-radius:12px;background:#10131ce8;border:1px solid #ffffff24;font-size:13px}
 #home .um-device{justify-content:space-between}
 #home .um-device button{background:#d91336!important;color:white!important}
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
   setupFiles(home,intent)
   const con=home.querySelector('#hcon')
   if(con&&con.textContent!=='MCP connections')con.textContent='MCP connections'
   const create=home.querySelector('#hnew2,#hnew')
   if(!intent||!create)return
   const action=intent;intent=null
   if(action==='new')create.click()
   else if(action==='import'){
    window.umImport=true
    if(typeof enter==='function')enter({open:{name:'Untitled',scene:'unreal',parts:[],joints:[],nid:1,uid:1,sel:[]}})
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

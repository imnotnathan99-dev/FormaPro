// Adapt the original engine in place. Its input listeners, project state, menus,
// file inputs and dialogs stay in this document. The UI has no second WebView.
function connectRenderer(slot){
 const canvas=installDocks.canvas
 const rect=canvas.getBoundingClientRect()
 let stage=canvas
 const legacy=new Set()
 const controls='button,.tool,.tab,[data-action],[data-cmd],[role=button],[role=tab],[data-tool],[data-tab],[onclick],a[title]'
 const text=el=>(el.textContent.trim()||el.getAttribute('aria-label')||el.title||el.dataset.tool||el.dataset.tab||el.dataset.action||'').replace(/\s+/g,' ').trim()
 const modal='dialog,[role=dialog],.modal,.popup,.popover,[role=menu],#imo-link-root,#forma-desktop'
 // Include the renderer's own orbit controls and overlays, never the main toolbar.
 for(let p=canvas.parentElement;p&&p!==document.body;p=p.parentElement){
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
 const sheet=document.createElement('style')
 sheet.textContent=`
 html,body{margin:0!important;overflow:hidden!important}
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
  window.dispatchEvent(new Event('resize'))
 }
 new ResizeObserver(resize).observe(slot)
 new MutationObserver(resize).observe(slot.parentNode,{attributes:true,attributeFilter:['style']})
 requestAnimationFrame(resize)
 const tabs=new Map(),actions=new Map()
 function scan(){
  actions.clear();tabs.clear()
  for(const el of legacy){
   if(!el.isConnected)continue
   for(const b of [el,...el.querySelectorAll(controls)]){
    if(!b.matches(controls)||b.disabled)continue
    const label=text(b).replace(/^(Select|Move|Rotate|Scale|Grid|Snap|Undo|Redo|Import)(?: tool|\s*\([A-Z]\))$/i,'$1')
    if(!label||label.length>58)continue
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
function installDocks(css){
 if(document.getElementById('forma-desktop'))return
 function mount(){
  const visible=[...document.querySelectorAll('canvas')].filter(c=>!c.closest('dialog,[role=dialog]')&&c.clientWidth>100&&c.clientHeight>48&&getComputedStyle(c).visibility!=='hidden')
  const canvas=visible.sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0]
  if(!canvas)return setTimeout(mount,180)
  installDocks.canvas=canvas
  const host=document.createElement('div')
  host.id='forma-desktop'
  const surface=host.attachShadow({mode:'open'})
  const style=document.createElement('style');style.textContent=css;surface.append(style)
  document.body.append(host)
  start(surface,null,window.fpass,true)
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true})
 else mount()
}

export async function start(root,html,account,android=false){
 const surface=android?root:document
 const $=s=>surface.querySelector(s)
 const add=(parent,tag,text='',cls='')=>{
  const el=document.createElement(tag);el.textContent=text;el.className=cls;parent.append(el);return el
 }
 const icon={
  Toolbox:'M2 7h20v14H2z M8 7V4h8v3 M2 12h20 M11 11h2v3h-2z',
  Explorer:'M4 3h6v5H4z M7 8v11h6 M7 12h6 M13 10h7v4h-7z M13 17h7v4h-7z',
  Properties:'M3 6h9m4 0h5M3 12h3m4 0h11M3 18h10m4 0h4 M12 4h4v4h-4zM6 10h4v4H6zM13 16h4v4h-4z',
  Output:'M2 4h20v16H2z M6 9l3 3-3 3m6 0h5',
  Model:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5m-9 5v10',
  Export:'M4 14v6h16v-6M12 16V3m-5 5 5-5 5 5',
  Import:'M4 14v6h16v-6M12 3v13m-5-5 5 5 5-5',
  Undo:'M4 10h10a6 6 0 0 1 0 12M9 5l-5 5 5 5',
  Redo:'M20 10H10a6 6 0 0 0 0 12m5-17 5 5-5 5',
  Move:'M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3m14 0 3-3-3-3M9 19l3 3 3-3',
  Rotate:'M4 12a8 8 0 1 0 3-6L4 9M4 3v6h6',
  Grid:'M3 3h18v18H3z M3 9h18M3 15h18M9 3v18M15 3v18',
  Snap:'M4 3v10a8 8 0 0 0 16 0V3h-5v10a3 3 0 0 1-6 0V3z M4 7h5m6 0h5',
  Multi:'M3 8h13v13H3z M8 8V3h13v13h-5',
  Scale:'M3 13h8v8H3z M13 11l8-8m-7 0h7v7',
  Select:'M4 3l16 10-7 1-4 7z',
  Reset:'M3 4h18v16H3zM15 4v16m0-8h6',
  Fullscreen:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  Save:'M4 3h13l4 4v14H4zM8 3v6h8V3M8 21v-7h9v7'
 }
 function symbol(el,key){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
  const p=document.createElementNS(svg.namespaceURI,'path')
  p.setAttribute('d',icon[key]||icon.Model);svg.append(p);el.prepend(svg)
 }
 function button(el,name,action,key){
  const b=add(el,'button',name);b.onclick=action;b.title=name
  if(key)symbol(b,key)
  return b
 }
 if(!android)$('#gate').hidden=true
 const app=add(android?root:document.body,'main','','app')
 app.innerHTML=`<nav><img src="/icon.webp" width="21" height="21"><span>Forma Studio</span></nav>
 <div class="tabs"><b>FORMA</b></div><div class="ribbon"></div>
 <div class="area"><section><div class="title"><span>Workspace</span></div>${android?'<div class="render-slot"></div>':'<iframe title="Forma editor" allow="fullscreen; clipboard-write"></iframe>'}</section></div>
 <footer><span>Opening editor…</span><span>Desktop</span></footer><aside hidden></aside>`
 if(android){
  app.style.color='#f7f7f8'
  app.classList.add('android')
  $('nav span').textContent='Unreal Models'
  $('.tabs b').textContent='UM'
  $('nav img').alt='Unreal Models'
  $('nav img').src='F-512.png'
 }
 const area=$('.area'),view=$('section'),frame=$('iframe'),nav=$('nav'),tabs=$('.tabs'),ribbon=$('.ribbon'),menu=$('aside')
 const panels={},body={}
 for(const name of ['Toolbox','Explorer','Properties','Output']){
  const p=panels[name]=add(area,'article'),h=add(p,'header')
  const label=add(h,'span',name);symbol(label,name)
  h.title='Drag to float or dock • Esc to cancel'
  button(h,'×',null).setAttribute('aria-label','Close '+name)
  body[name]=add(p,'div','','body')
 }
 const dock=docks(area,view,panels)
 const search=add(body.Explorer,'input');search.placeholder='Search workspace';search.type='search'
 const tree=add(body.Explorer,'div'),props=body.Properties
 if(android){
  const restore=button(app,'Studio',()=>window.formaToggleStudio(),'Reset')
  restore.className='restore'
 }
 const log=msg=>{
  $('footer span').textContent=msg
  add(body.Output,'div',new Date().toLocaleTimeString()+'   '+msg)
  if(body.Output.childElementCount>150)body.Output.firstChild.remove()
  body.Output.scrollTop=body.Output.scrollHeight
 }
 let w
 if(android){
  w=connectRenderer($('.render-slot'))
  window.formaToggleStudio=()=>app.classList.toggle('focus')
 }else{
 await new Promise(resolve=>{frame.onload=resolve;frame.src=root+"frame.html"})
 w=frame.contentWindow
 const doc=frame.contentDocument
 doc.open();w.fpass=account
 const originalPrompt=w.prompt.bind(w)
 w.prompt=(cmd,...args)=>{
  if(!String(cmd).startsWith('forma:'))return originalPrompt(cmd,...args)
  if(cmd==='forma:ribbon')return 'ok'
  if(cmd!=='forma:account')log('This action requires Forma for Android.')
  return ''
 }
 const bridge=`<script>
 window.desktopScene=()=>{
  if(typeof S!=='undefined'&&Array.isArray(S?.parts))return S
  if(typeof data==='function')return data()
 }
 window.desktopMenus=()=>typeof MENUS==='undefined'?{}:MENUS
 <\/script>`
 const extra=['imo-hash','imo-model','cloud-model','imo-link'].map(s=>'<script src="'+s+'.js"><\/script>').join('')
 const base=android?'':'<base href="'+root+'">'
 const page=/<head[^>]*>/i.test(html)?html.replace(/<head[^>]*>/i,m=>m+base):base+html
 doc.write(page+(android?'<link rel="stylesheet" href="safe.css">':'')+'<link rel="stylesheet" id="imo-editor-style" href="editor.css">'+bridge+extra)
 doc.close()
 }
 let inspected,previous='',selection='',commands=[],cmdKey='',tab='Home',fold=false
 const actions=()=>Object.entries(panels).map(([n])=>[n,()=>{dock.toggle(n);render()},n,!!dock.loc(n)])
 const full=android?['Viewport',()=>window.formaToggleStudio(),'Fullscreen']:['Fullscreen',()=>document.fullscreenElement?document.exitFullscreen():app.requestFullscreen().catch(()=>log('Fullscreen unavailable')),'Fullscreen']
 const reset=['Reset layout',()=>{dock.reset();fold=false;render();log('Default layout restored')},'Reset']
 const studio=name=>()=>w.formaStudioTab?w.formaStudioTab(name):log('Editor is still loading…')
 const exportAction=['Export RBXM',studio('Export'),'Export']
 function group(name){
  const filter=re=>commands.filter(([s])=>re.test(s))
  if(android&&name==='MCP')return [['Connections',w.connect,'Model'],['Check MCP tools',()=>w.checkMcp(log),'Output']]
  if(android&&w.extraTabs().includes(name))return w.tabActions(name)
  switch(name){
   case 'File':return [...(android?[['Projects',w.projects,'Toolbox'],['Roblox',studio('Roblox'),'Model'],['Check for updates',()=>window.prompt('forma:updates',''),'Import']]:[]),...filter(/^(open|save|import|new project|export)/i),exportAction]
   case 'Edit':return filter(/^(undo|redo|cut|copy|paste|duplicate|delete|select|group|ungroup)/i)
   case 'Model':return [...filter(/^(select|move|scale|rotate|part|add|insert|group|ungroup|duplicate|align)/i),exportAction]
   case 'Window':return [...actions(),reset,full]
   case 'View':return [...(android?w.camera():[]),...filter(/^(grid|snap|focus|camera|perspective|wireframe|frame)/i),...group('Window')]
   case 'Help':return [['How to dock panels',()=>{if(!dock.loc('Output'))dock.toggle('Output');log('Drag a title to an edge to dock, or release over the viewport to float. Drag borders to resize. Esc cancels. Window → Reset layout restores defaults.');render()}]]
   default:return [...['Select','Move','Scale','Rotate','Undo','Redo','Snap','Grid','Multi','Part','Add Part','Shapes','Import'].map(n=>commands.find(([label])=>label.toLowerCase()===n.toLowerCase())).filter(Boolean),...actions().slice(0,3),exportAction,...(android?[['Roblox',studio('Roblox'),'Model']]:[]),full]
  }
 }
 function render(){
  menu.hidden=true;nav.querySelectorAll('button').forEach(b=>b.remove())
  for(const name of ['File','Edit','View','Model','Window',...(android?['MCP']:[]),'Help']){
   const entries=group(name)
   if(!entries.length)continue
   const b=button(nav,name,()=>{
    if(!menu.hidden&&menu.dataset.name===name){menu.hidden=true;return}
    menu.dataset.name=name;menu.replaceChildren()
    for(const [label,run,,active] of entries)button(menu,(active?'✓  ':'')+label,()=>{menu.hidden=true;run()})
    menu.style.left=Math.max(0,Math.min(innerWidth-215,b.getBoundingClientRect().left))+'px';menu.hidden=false
   })
  }
  if(android){
   const expand=button(nav,'Viewport',()=>window.formaToggleStudio(),'Fullscreen')
   expand.className='expand'
  }
  tabs.querySelectorAll('button').forEach(b=>b.remove())
  for(const n of ['Home','Model',...(android?w.extraTabs():[]),'View'])button(tabs,n,()=>{tab=n;fold=false;if(android)w.chooseTab(n);render();ribbon.scrollLeft=0}).classList.toggle('on',n===tab)
  button(tabs,fold?'Show ribbon':'Hide ribbon',()=>{fold=!fold;render()})
  ribbon.replaceChildren();ribbon.hidden=fold
  for(const [name,run,key,active] of group(tab)){
   const b=button(ribbon,name,run,key)
   b.classList.toggle('active',!!active)
  }
  body.Toolbox.replaceChildren()
  for(const [label,list] of [['Project',group('File')],['Model',group('Model')],['Edit',group('Edit')],['More',commands.filter(c=>!['File','Model','Edit'].some(g=>group(g).includes(c)))]]){
   if(!list.length)continue
   add(body.Toolbox,'h4',label)
   for(const [name,run,key] of list)button(body.Toolbox,name,run,key)
  }
 }
 document.addEventListener('pointerdown',e=>{if(!e.composedPath().includes(menu)&&!e.composedPath().includes(nav))menu.hidden=true})
 window.addEventListener('blur',()=>menu.hidden=true)
 document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.hidden=true})
 function refresh(){
  let scene
  try{
   const list=Object.values(w.desktopMenus?.()||{}).flat().filter(c=>Array.isArray(c)&&typeof c[0]==='string'&&typeof c[2]==='function'&&!/IMO Studio · RBXM/.test(c[0]))
   const key=JSON.stringify([list.map(c=>c[0]),android?w.extraTabs():[]])
   if(android||key!==cmdKey){
    const changed=cmdKey!==key;cmdKey=key
    commands=Array.from(new Map(list.map(([label,,run])=>[label,[label,()=>{run();log(label)},label.split(' ')[0]]])).values())
    if(changed)render()
   }
   scene=w.desktopScene?.()
  }catch{return}
  if(!Array.isArray(scene?.parts))return
  const sel=Array.isArray(scene.sel)?scene.sel:[],parts=scene.parts
  if(android){const mcp=document.getElementById('st-mcp')?.textContent;if(mcp)$('footer span').textContent=mcp}
  const next=JSON.stringify(sel)
  if(next!==selection){selection=next;inspected=sel[sel.length-1]}
  const part=parts.find(p=>p.id===inspected)
  const title=scene.name||'Workspace'
  const digest=JSON.stringify([title,selection,parts.map(p=>[p.id,p.name,p.shape]),part?.id,part?.pos,part?.size,part?.rot,part?.mat,part?.color,part?.tr,part?.lk,part?.hid,search.value])
  if(previous===digest)return
  previous=digest
  $('.title span').textContent=title
  $('footer span:last-child').textContent=parts.length+' parts   ·   '+sel.length+' selected'
  tree.replaceChildren();props.replaceChildren()
  add(tree,'h4','⌄   '+title)
  const query=search.value.trim().toLowerCase()
  let count=0
  for(const p of parts){
   const name=p.name||p.shape||'Part'
   if(!String(name).toLowerCase().includes(query))continue
   const b=button(tree,name,()=>{inspected=p.id;previous='';refresh()},'Model')
   b.title='Inspect '+name;b.classList.toggle('inspected',p===part)
   if(sel.includes(p.id))b.classList.add('selected')
   count++
  }
  if(!count)add(tree,'p',query?'No matching parts':'No parts in this scene')
  if(!part){add(props,'p','Pick a part in Explorer or the viewport to inspect it.');return}
  function row(label,value){
   const line=add(props,'div','','prop');add(line,'span',label)
   const cell=add(line,'span',Array.isArray(value)?value.map(v=>Math.round(v*1000)/1000).join(',  '):String(value??'—'))
   if(label==='Color'&&/^#[a-f\d]{6}$/i.test(value))cell.style.borderLeft='12px solid '+value
  }
  add(props,'h4','Appearance');row('Name',part.name);row('Shape',part.shape);row('Color',part.color);row('Material',part.mat);row('Transparency',part.tr??0)
  add(props,'h4','Transform');row('Position',part.pos);row('Rotation',part.rot||[0,0,0]);row('Size',part.size)
  add(props,'h4','Behavior');row('Locked',!!part.lk);row('Visible',!part.hid)
 }
 search.oninput=refresh
 render();log('Workspace open');refresh();setInterval(refresh,450)
 if(android&&window.umImport){
  window.umImport=false
  const choices=commands.filter(([name])=>/^import/i.test(name))
  menu.replaceChildren()
  for(const [name,run] of choices)button(menu,name,()=>{menu.hidden=true;run()})
  if(!choices.length)button(menu,'Load JSON / OBJ',()=>{menu.hidden=true;studio('Export')()})
  menu.style.left='28px';menu.hidden=false
 }
}

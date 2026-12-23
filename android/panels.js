// The original editor owns the whole document. Only the panel layer lives here.
function installDocks(css){
 if(document.getElementById('forma-docks'))return
 const host=document.createElement('div')
 host.id='forma-docks'
 document.body.append(host)
 const shadow=host.attachShadow({mode:'open'})
 function add(parent,tag,text='',cls=''){
  const el=document.createElement(tag)
  el.textContent=text;el.className=cls;parent.append(el);return el
 }
 function button(parent,name,fn){
  const el=add(parent,'button',name)
  el.type='button';el.onclick=fn
  return el
 }
 add(shadow,'style',css)
 const layer=add(shadow,'div','','android')
 const area=add(layer,'div','','area')
 const view=add(area,'div','','space')
 const panels={},body={}
 for(const name of ['Toolbox','Explorer','Properties','Output']){
  const panel=panels[name]=add(area,'article')
  const header=add(panel,'header')
  add(header,'span',name)
  button(header,'×',null).setAttribute('aria-label','Close '+name)
  body[name]=add(panel,'div','','body')
 }
 const dock=docks(area,view,panels)
 const chip=button(layer,'Docks',()=>show(area.hidden))
 chip.className='chip'
 chip.setAttribute('aria-label','Toggle draggable docks')
 const more=button(layer,'⋯',()=>{menu.hidden=!menu.hidden})
 more.className='more';more.setAttribute('aria-label','Dock options')
 const menu=add(layer,'aside')
 menu.hidden=true
 const log=text=>{
  add(body.Output,'p',text)
  if(body.Output.childElementCount>50)body.Output.firstChild.remove()
 }
 function show(on){
  if(on&&!Object.keys(panels).some(n=>dock.loc(n)))dock.reset()
  area.hidden=!on;menu.hidden=true
  chip.textContent=on?'Hide docks':'Docks'
  chip.setAttribute('aria-expanded',String(on))
  if(on){position();refresh()}
 }
 window.formaToggleStudio=()=>show(area.hidden)
 for(const n of Object.keys(panels)){
  button(menu,n,()=>{dock.toggle(n);show(Object.keys(panels).some(k=>dock.loc(k)))})
 }
 button(menu,'Reset layout',()=>{dock.reset();show(true)})
 for(const [label,tab] of [['Export RBXM','Export'],['Roblox','Roblox']]){
  const launch=()=>{show(false);window.formaStudioTab?.(tab)}
  button(menu,label,launch);button(body.Toolbox,label,launch)
 }
 button(body.Toolbox,'Check for updates',()=>window.prompt('forma:updates',''))
 document.addEventListener('pointerdown',e=>{if(!e.composedPath().includes(host))menu.hidden=true},true)
 // Follow the actual renderer, including changes to the editor's ribbon height.
 // Never reparent the renderer or mutate its camera, zoom or touch coordinates.
 function position(){
  let best=0,rect
  for(const c of document.querySelectorAll('canvas')){
   const r=c.getBoundingClientRect()
   if(r.width*r.height>best&&r.bottom>0&&r.top<innerHeight&&r.width>100&&r.height>50){
    rect=r;best=r.width*r.height
   }
  }
  const top=Math.max(0,rect?.top??0),bottom=Math.min(innerHeight,rect?.bottom??innerHeight)
  const left=Math.max(0,rect?.left??0),right=Math.min(innerWidth,rect?.right??innerWidth)
  Object.assign(layer.style,{top:top+'px',height:Math.max(35,bottom-top)+'px',left:left+'px',width:Math.max(105,right-left)+'px'})
 }
 const search=add(body.Explorer,'input')
 search.type='search';search.placeholder='Search parts'
 const tree=add(body.Explorer,'div'),props=body.Properties
 let previous='',inspected,selection='',tools=''
 function refresh(){
  if(area.hidden)return
  let scene
  try{
   if(typeof S!=='undefined'&&Array.isArray(S?.parts))scene=S
   else if(typeof data==='function')scene=data()
   if(typeof MENUS!=='undefined'){
    const entries=Object.values(MENUS).flat().filter(v=>Array.isArray(v)&&typeof v[0]==='string'&&typeof v[2]==='function'&&/^(move|rotate|scale|select|add part|duplicate|group|undo|redo|import|save)\b/i.test(v[0]))
    const map=new Map(entries.map(([s,,fn])=>[s,fn]))
    const labels=JSON.stringify([...map.keys()])
    if(tools!==labels){
     tools=labels
     body.Toolbox.querySelectorAll('.command').forEach(el=>el.remove())
     for(const [label,fn] of map)button(body.Toolbox,label,()=>{fn();log(label)}).className='command'
    }
   }
  }catch{return}
  if(!Array.isArray(scene?.parts))return
  const sel=Array.isArray(scene.sel)?scene.sel:[],parts=scene.parts
  const next=JSON.stringify(sel)
  if(next!==selection){selection=next;inspected=sel[sel.length-1];log(parts.length+' parts · '+sel.length+' selected')}
  const part=parts.find(p=>p.id===inspected)
  const title=scene.name||'Workspace'
  const digest=JSON.stringify([title,selection,parts.map(p=>[p.id,p.name,p.shape]),part?.id,part?.pos,part?.size,part?.rot,part?.mat,part?.color,part?.tr,part?.lk,part?.hid,search.value])
  if(previous===digest)return
  previous=digest
  tree.replaceChildren();props.replaceChildren()
  add(tree,'h4','⌄   '+title)
  const query=search.value.trim().toLowerCase()
  let count=0
  for(const p of parts){
   const name=p.name||p.shape||'Part'
   if(!String(name).toLowerCase().includes(query))continue
   const b=button(tree,name,()=>{inspected=p.id;previous='';refresh()})
   b.classList.toggle('inspected',p===part)
   if(sel.includes(p.id))b.classList.add('selected')
   count++
  }
  if(!count)add(tree,'p',query?'No matches':'No parts')
  if(!part){add(props,'p','Select a part to inspect it.');return}
  function row(label,value){
   const line=add(props,'div','','prop');add(line,'span',label)
   const cell=add(line,'span',Array.isArray(value)?value.map(v=>Math.round(v*1000)/1000).join(',  '):String(value??'—'))
   if(label==='Color'&&/^#[a-f\d]{6}$/i.test(value))cell.style.borderLeft='10px solid '+value
  }
  row('Name',part.name);row('Shape',part.shape);row('Color',part.color);row('Material',part.mat)
  row('Position',part.pos);row('Rotation',part.rot||[0,0,0]);row('Size',part.size)
  row('Transparency',part.tr??0);row('Locked',!!part.lk);row('Visible',!part.hid)
 }
 search.oninput=refresh
 show(false);position()
 window.addEventListener('resize',position)
 setInterval(()=>{if(!document.hidden){position();refresh()}},500)
}

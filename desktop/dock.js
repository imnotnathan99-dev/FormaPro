export function docks(area,view,items){
 const touch=area.closest('.android')!==null
 const store=touch?'forma.android.layout.144':'forma.desktop.layout.1',names=Object.keys(items),sides=['left','right','bottom']
 const defaults=()=>({left:['Toolbox'],right:['Explorer','Properties'],bottom:[],floating:{},size:touch?{left:146,right:174,bottom:106}:{left:224,right:285,bottom:165},weights:{}})
 let state=defaults(),drag,z=4
 try{
  const saved=JSON.parse(localStorage.getItem(store))
  if(saved&&[...sides.flatMap(k=>saved[k]),...Object.keys(saved.floating)].every(n=>names.includes(n)))state=saved
 }catch{}
 const save=()=>{try{localStorage.setItem(store,JSON.stringify(state))}catch{}}
 let rail='right'
 const loc=n=>sides.find(s=>state[s].includes(n))||(state.floating[n]?'float':null)
 function remove(n){
  sides.forEach(s=>state[s]=state[s].filter(x=>x!==n))
  delete state.floating[n];delete state.weights[n]
 }
 function toggle(n){
  if(touch&&area.clientWidth<580&&['left','right'].includes(loc(n))&&items[n].hidden){rail=loc(n);layout();return}
  if(loc(n))remove(n)
  else {const s=n==='Toolbox'?'left':n==='Output'?'bottom':'right';state[s].push(n);if(s!=='bottom')rail=s}
  layout();save()
 }
 const reset=()=>{rail='right';state=defaults();layout();save()}
 const clamp=(n,a,b)=>Math.max(0,Math.min(b,Math.max(a,n)))
 function place(el,x,y,w,h){
  Object.assign(el.style,{left:x+'px',top:y+'px',width:Math.max(0,w)+'px',height:Math.max(0,h)+'px'})
 }
 function node(cls,parent=area){
  const el=document.createElement('div');el.className=cls;parent.append(el);return el
 }
 const guide=node('guide'),handles=node('handles')
 guide.hidden=true
 function start(e,move,finish=()=>{}){
  if(e.button!==0||drag)return
  e.preventDefault()
  const before=JSON.stringify(state)
  drag={move,finish,before}
  area.setPointerCapture(e.pointerId)
  area.classList.add('busy')
 }
 function end(cancel){
  if(!drag)return
  const d=drag;drag=null
  if(cancel)state=JSON.parse(d.before)
  else d.finish()
  guide.hidden=true;area.classList.remove('busy')
  layout();save()
 }
 area.onpointermove=e=>drag?.move(e.clientX-e.currentTarget.getBoundingClientRect().left,e.clientY-e.currentTarget.getBoundingClientRect().top,e)
 area.onpointerup=()=>end(false)
 area.onlostpointercapture=area.onpointercancel=()=>end(true)
 window.addEventListener('keydown',e=>{if(e.key==='Escape')end(true)})
 function resize(vertical,x,y,w,h,fn){
  const bar=node(vertical?'sx':'sy',handles)
  place(bar,x,y,w,h)
  bar.onpointerdown=e=>start(e,(_,__,m)=>{fn(vertical?m.clientX-e.clientX:m.clientY-e.clientY);layout()})
 }
 let L,R,B
 function layout(){
  const w=area.clientWidth,h=area.clientHeight
  handles.replaceChildren()
  const narrow=touch&&w<580
  if(!state[rail].length)rail=rail==='left'?'right':'left'
  const width=s=>state[s].length&&(!narrow||rail===s)?clamp(state.size[s],touch?112:150,w*.44):0
  L=width('left');R=width('right')
  const factor=Math.min(1,Math.max(0,w-(touch?Math.min(340,w*.49):350))/(L+R||1))
  L=Math.round(L*factor);R=Math.round(R*factor)
  B=state.bottom.length?clamp(state.size.bottom,85,h*.55):0
  const H=h-B
  place(view,L,0,w-L-R,H)
  const left=L,right=R,bottom=B
  if(L)resize(true,L-3,0,6,H,d=>state.size.left=left+d)
  if(R)resize(true,w-R-3,0,6,H,d=>state.size.right=right-d)
  if(B)resize(false,0,H-3,w,6,d=>state.size.bottom=bottom-d)
  for(const n of names){
   const p=items[n],f=state.floating[n]
   p.hidden=!loc(n)||(narrow&&['left','right'].includes(loc(n))&&loc(n)!==rail);p.classList.toggle('floating',!!f)
   if(f){
    const a=clamp(f.w,180,w),b=clamp(f.h,90,h)
    place(p,clamp(f.x,0,w-a),clamp(f.y,0,h-b),a,b)
   }else p.style.zIndex=''
  }
  for(const s of sides){
   const horizontal=s==='bottom',list=state[s],length=horizontal?w:H
   if(narrow&&s!=='bottom'&&s!==rail)continue
   const min=Math.min(horizontal?140:66,length/list.length)
   const weights=list.map(n=>state.weights[n]||1),sum=weights.reduce((a,b)=>a+b,0)
   const free=length-min*list.length
   let at=0
   list.forEach((n,i)=>{
    const size=min+free*weights[i]/sum
    if(horizontal)place(items[n],at,H,size,B)
    else place(items[n],s==='left'?0:w-R,at,s==='left'?L:R,size)
    at+=size
    if(i+1<list.length&&free>0){
     const change=d=>{
      const a=weights[i],b=weights[i+1]
      state.weights[n]=clamp(a+d*sum/free,.01,a+b-.01)
      state.weights[list[i+1]]=a+b-state.weights[n]
     }
     if(horizontal)resize(true,at-3,H,6,B,change)
     else resize(false,s==='left'?0:w-R,at-3,s==='left'?L:R,6,change)
    }
   })
  }
 }
 function target(x,y){
  const w=area.clientWidth,h=area.clientHeight
  const s=y>h-Math.max(B,35)?'bottom':x<Math.max(L,45)?'left':x>w-Math.max(R,45)?'right':null
  if(!s){guide.hidden=true;return}
  const row=s==='bottom',list=state[s]
  let i=list.findIndex(n=>{
   const p=items[n]
   return row?x<p.offsetLeft+p.offsetWidth/2:y<p.offsetTop+p.offsetHeight/2
  })
  if(i<0)i=list.length
  const span=(row?w:h-B)/(list.length+1),width=(s==='left'?L:R)||Math.min(245,w*.3)
  if(row)place(guide,i*span,h-(B||145),span,B||145)
  else place(guide,s==='left'?0:w-width,i*span,width,span)
  guide.hidden=false
  return {s,i}
 }
 for(const [n,p] of Object.entries(items)){
  const head=p.querySelector('header')
  head.querySelector('button').onclick=()=>toggle(n)
  p.addEventListener('pointerdown',()=>{if(state.floating[n])p.style.zIndex=++z},true)
  head.onpointerdown=e=>{
   if(e.target.closest('button'))return
   const box=p.getBoundingClientRect(),dx=e.clientX-box.left,dy=e.clientY-box.top
   let moving=false,drop
   start(e,(x,y,m)=>{
    if(!moving){
     if(Math.hypot(m.clientX-e.clientX,m.clientY-e.clientY)<5)return
     remove(n);moving=true;p.style.zIndex=++z
     state.floating[n]={w:Math.min(box.width,460),h:Math.min(box.height,450)}
    }
    const f=state.floating[n]
    f.x=x-Math.min(dx,f.w-26);f.y=y-dy
    layout();drop=target(x,y)
   },()=>{
    if(moving&&drop){remove(n);if(drop.s!=='bottom')rail=drop.s;state[drop.s].splice(drop.i,0,n)}
   })
  }
  node('corner',p).onpointerdown=e=>{
   const w=p.offsetWidth,h=p.offsetHeight
   start(e,(_,__,m)=>{
    const f=state.floating[n]
    f.w=clamp(w+m.clientX-e.clientX,180,area.clientWidth-p.offsetLeft)
    f.h=clamp(h+m.clientY-e.clientY,90,area.clientHeight-p.offsetTop)
    layout()
   })
  }
 }
 new ResizeObserver(layout).observe(area)
 layout()
 return {reset,toggle,loc}
}

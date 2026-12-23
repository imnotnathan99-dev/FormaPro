(()=>{
 const $=s=>document.querySelector(s)
 const titles={new:'New project',open:'Open project',import:'Import model',cube:'Cube',parts:'Roblox parts',sphere:'Sphere',empty:'Empty project',connect:'MCP connections'}
 function gate(action){
  $('#landing').hidden=$('footer').hidden=!!action
  $('#gate').hidden=!action
  $('#access').value='';$('#access').type='password';$('#reveal').textContent='Show'
  $('#intent').dataset.action=action
  $('#intent').textContent=titles[action]||''
  $('#note').className='';$('#note').textContent='Use your existing F30 key to continue.'
  if(action)$('#access').focus()
 }
 for(const b of document.querySelectorAll('[data-action]'))b.onclick=()=>gate(b.dataset.action)
 $('#back').onclick=()=>gate('')
 const cv=$('#waves'),c=cv.getContext('2d')
 function draw(){
  const W=innerWidth,H=innerHeight,d=Math.min(devicePixelRatio,2)
  cv.width=W*d;cv.height=H*d;c.scale(W*d/1000,H*d/560)
  for(const [y,end,curve] of [[-50,5,205],[158,54,195],[388,130,128],[460,370,120],[645,400,-88]]){
   for(let k=0;k<38;k++){
    c.beginPath();c.moveTo(-40,y+k)
    c.bezierCurveTo(400,y+curve-k*.45,620,end-curve*.45+k*1.35,1060,end+k*.56)
    c.strokeStyle='rgba(220,220,222,'+(k===0?.16:.013+.034*(1-k/38))+')';c.stroke()
   }
  }
  for(let i=1;i<86;i++){
   c.fillStyle=i%8?'#fff4':'#ff963f99'
   c.fillRect((i*4991%997),(i*i*479%555),i%3*.65,i%3*.65)
  }
 }
 draw();window.addEventListener('resize',draw)
})()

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
})()

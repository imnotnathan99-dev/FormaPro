(()=>{
'use strict';
const offline=document.getElementById('imo-standalone');
if(document.getElementById('imo-link-root'))return;
const host=document.createElement('div');host.id='imo-link-root';
(offline||document.body).append(host);
const ui=host.attachShadow({mode:'open'});
ui.innerHTML=`<style>
:host{all:initial;color-scheme:dark;font:14px/1.45 system-ui,sans-serif;color:#f8f6f8}
*{box-sizing:border-box}button,.pick{cursor:pointer;border:1px solid #403b42;border-radius:12px;background:#27242a;color:inherit;font:inherit;font-weight:650;min-height:46px;padding:11px 16px;text-align:center;touch-action:manipulation}
button:hover,.pick:hover{filter:brightness(1.15)}button:disabled{opacity:.42;cursor:default}
#launch{position:fixed;z-index:2147483645;right:14px;bottom:calc(env(safe-area-inset-bottom) + 75px);padding:6px 12px;min-height:34px;background:#c51433;border-color:#ff6177;box-shadow:0 3px 15px #0007;color:white;font-size:12px;border-radius:20px}
dialog,article{position:relative;width:min(430px,95vw);max-height:94dvh;overflow:auto;background:#19171c;border:1px solid #353139;border-radius:22px;color:inherit;padding:22px;margin:auto;box-shadow:0 20px 80px #0006}
dialog{position:fixed}dialog::backdrop{background:#060407aa;backdrop-filter:blur(5px)}
main{display:grid;align-items:center;min-height:100svh;background:radial-gradient(ellipse at 50% 0,#40141e,transparent 62%),#100f12;padding:12px 0}
header,section,.row{display:flex;align-items:center;gap:10px}header{font:bold 11px ui-monospace,monospace;letter-spacing:2px;color:#ff8a9b}header svg{width:23px}#close{margin-left:auto;min-height:32px;padding:1px 10px;font-size:21px;background:transparent}
h1{font-size:27px;letter-spacing:-1px;line-height:1.1;margin:20px 0 8px}
p{font-size:13px;color:#bdb6c0;margin:8px 0 15px}section{margin-top:18px}.row>*{flex:1}
#name{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:17px}
.summary{margin:16px 0;background:#100f13;padding:16px;border-radius:13px;border:1px solid #353239}
#count{display:block;color:#c5bec9;margin-top:5px;font-size:13px}
#send,#save{width:100%;margin-top:10px}
#send{background:#dc1739;border-color:#f23452;color:white}
#note{font-size:13px;line-height:1.5;color:#c9c2ca;margin-top:13px;overflow-wrap:anywhere}#note.bad{color:#ff8797}
input{accent-color:#eb2142}label{display:flex;align-items:center;gap:6px;font-size:13px}small{color:#a69eab;display:block;font-size:11px;margin-top:16px}
.pick{display:block;flex:1}#file{display:none}#demo,#live{font-size:12px}button:focus-visible,.pick:focus-within{outline:2px solid #ff5a72}
[hidden]{display:none!important}
 
:host{font-family:IMO,system-ui;color:#f7f7f8}
main{background:#0d0d11}
dialog,article{background:#191a1f;border:1px solid #353741;border-radius:10px;padding:18px}
button,.pick{border-radius:7px;background:#2c2d33;border-color:#353741;font-weight:400}
#launch,#send{background:#d71938;border-color:#d71938;color:white}
.summary{border-radius:8px;background:#121215;border-color:#353741}
header{font:14px IMO,system-ui;letter-spacing:0;color:#ff5464}
header a{margin-left:auto;color:white;text-decoration:none;padding:8px}
h1{font-size:23px;letter-spacing:0}p,#count,small,#note{color:#bfc1c9}
input{accent-color:#d71938}#theme{margin-top:14px;min-height:36px;width:100%;font-size:13px}
@media(max-width:380px){button,.pick{padding:8px}dialog,article{padding:13px}}
</style>
${offline?'<main><article>':'<button id="launch" title="Export to IMO Studio">IMO ↗</button><dialog>'}
<header><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 1 22 7v10l-10 6-10-6V7Z M2 7l10 6 10-6 M12 13v10"/></svg>FORMA &nbsp;/&nbsp; STUDIO ${offline?'':'<button id="close" aria-label="Close">×</button>'}${offline?'<a href="index.html">Home</a>':''}</header>
<h1>Export model</h1><p>Keep ordinary parts editable. Custom meshes travel inside the model for local use in IMO Studio.</p>
<div class="row"><button id="pick" class="pick">Load file</button><input id="file" type="file" accept=".json,.forma,.obj"><button id="demo">Try example</button><button id="live" hidden>Current scene</button></div>
<div class="summary"><b id="name"></b><span id="count"></span><section id="scope"><label><input type="radio" name="range" checked id="all">All parts</label><label><input type="radio" name="range" id="sel">Selection</label></section></div>
<div id="conversion" hidden><label><input type="checkbox" id="portable">Convert meshes to wedge parts</label><small style="margin:4px 0 8px 24px">For Roblox Studio. Approximates the surface and creates more parts.</small></div>
<button id="send">Send to IMO Studio ↗</button><button id="save">Download .rbxm</button>
<div id="note" role="status"></div><small>Save locally or share with another app<br>For sharing, choose IMO Studio Link in Android.</small>
${offline?'':'<button id="theme" type="button"></button>'}
${offline?'</article></main>':'</dialog>'}`;
const $=s=>ui.querySelector('#'+s),dialog=ui.querySelector('dialog');
let loaded=null,original=null;
const legacy=document.createElement('button');
legacy.textContent='Use original Forma export';
legacy.style.cssText='border:0;background:none;color:#c9c2ca;padding:8px 0;font-size:12px;min-height:32px;text-decoration:underline';
legacy.hidden=true;
$('note').after(legacy);
legacy.onclick=()=>{dialog?.close();try{original?.()}catch(e){note(e.message,true);dialog?.showModal()}};

function current(){
 if(loaded)return loaded;
 if(!offline&&typeof S!=='undefined'&&Array.isArray(S.parts))return S;
 if(!offline&&typeof data==='function'){const v=data();if(Array.isArray(v?.parts))return v}
 return {parts:[]}
}
function note(s,bad=false){$('note').className=bad?'bad':'';$('note').textContent=s}
function refresh(){
 legacy.hidden=!original||!!loaded;
 const scene=current(),n=scene.parts.length,sel=Array.isArray(scene.sel)?scene.sel:[],selCount=scene.parts.filter(p=>sel.includes(p.id)).length;
 $('scope').hidden=!!loaded||!selCount;
 if($('scope').hidden)$('all').checked=true;
 const list=$('sel').checked?scene.parts.filter(p=>sel.includes(p.id)):scene.parts;
 const m=list.filter(p=>p.mesh||p.shape==='mesh').length;
 $('conversion').hidden=!m;
 if(!m)$('portable').checked=false;
 $('name').textContent=scene.name||(n?'Untitled':'No model loaded');
 $('count').textContent=n?(list.length-m)+' standard part'+(list.length-m===1?'':'s')+'  ·  '+m+(m===1?' mesh':' meshes')+'  ·  '+list.length+' total':'Choose Forma JSON or a Wavefront OBJ file.';
 $('save').disabled=$('send').disabled=!list.length;
 $('demo').hidden=!!n&&!offline;$('live').hidden=offline||!loaded;
 note(n?'Stop Play before sending. If sharing is unavailable, open the downloaded RBXM from Files.':'Your original project stays unchanged.')
}
function open(){
 loaded=null;$('all').checked=true;refresh();
 if(dialog&&!dialog.open)dialog.showModal();window.formaRefreshCloud?.()
}
function obj(text,name){
 const v=[],f=[];
 for(const line of text.split(/\r?\n/)){
  const [tag,...args]=line.split('#')[0].trim().split(/\s+/);
  if(tag==='v')v.push(args.slice(0,3).map(Number));
  if(tag==='f')f.push(args.map(t=>{const n=Number(t.split('/')[0]);return n<0?v.length+n:n-1}))
 }
 if(!v.length||!f.length)throw Error('No mesh faces in this OBJ.');
 return {name,parts:[{id:1,name,shape:'mesh',mesh:{v,f}}]}
}
$('pick').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 try{
  if(file.size>32*1024*1024)throw Error('Choose a source file under 32 MiB.');
  const text=await file.text(),name=file.name.replace(/\.[^.]+$/,'');
  const parsed=/\.obj$/i.test(file.name)?obj(text,name):JSON.parse(text);
  const scene=parsed?.d?.parts?parsed.d:parsed;
  if(!Array.isArray(scene?.parts)||!scene.parts.every(p=>p&&typeof p==='object'))throw Error('Choose Forma JSON containing a parts array or an OBJ file.');
  loaded={...scene,name:scene.name||name};refresh();window.formaRefreshCloud?.()
 }catch(e){note(e.message,true)}
};
$('demo').onclick=()=>{loaded={"name":"Forma Test","parts":[{"id":1,"shape":"block","pos":[0,1,0],"size":[10,1,6],"color":"#b01834","name":"Base","mat":"Metal","u":1},{"id":2,"shape":"ball","name":"Ball","pos":[-3,2,0],"color":"#ffc051","u":1},{"id":3,"shape":"cyl","name":"Bar","pos":[0,2,0],"rot":[0,0,90],"size":[2,1,1]},{"id":4,"shape":"wedge","pos":[2,2,0]},{"id":5,"shape":"corner","pos":[3,2,0]},{"id":6,"shape":"mesh","pos":[0,3,0],"name":"Pyramid","mesh":{"v":[[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],[0,2,0]],"f":[[0,1,2,3],[0,4,1],[1,4,2],[2,4,3],[3,4,0]]},"color":"#f04658"}],"joints":[{"a":3,"b":6,"p":[0,3,0]}],"sel":[1,3]};refresh();window.formaRefreshCloud?.()};
$('live').onclick=open;
$('sel').onchange=$('all').onchange=refresh;
function save(file){
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
async function transfer(send){
 try{
  const r=FormaIMO.build(current(),$('sel').checked,$('portable').checked);
  const file=new File([r.bytes],r.name,{type:'application/octet-stream'});
  const info=r.count+' objects · '+file.name+' · '+Math.ceil(file.size/1024)+' KB. '+r.warnings.join(' ');
  if(location.origin==='https://appassets.androidplatform.net'){
   const call=(cmd,arg='')=>{if(prompt('forma:'+cmd,arg)!=='ok')throw Error('Transfer cancelled')};
   call('start');
   for(let i=0;i<r.bytes.length;i+=24576)call('chunk',btoa(String.fromCharCode(...r.bytes.subarray(i,i+24576))));
   call(send?'share':'save',r.name);note('Transfer requested. '+info);return
  }
  let shareFile=file;
  const can=f=>{try{return !!navigator.canShare?.({files:[f]})}catch{return false}};
  // Browsers can send a plain-text Forma Link document when they do not
  // recognize binary Roblox models. It carries the same local RBXM bytes.
  if(send && navigator.share && !can(file) && r.bytes.length<=16*1024*1024){
   const chunks=['FORMA-LINK-1\n'];
   for(let i=0;i<r.bytes.length;i+=24576)chunks.push(btoa(String.fromCharCode(...r.bytes.subarray(i,i+24576))));
   shareFile=new File(chunks,file.name.slice(0,-5)+'.forma.txt',{type:'text/plain'});
  }
  if(send && navigator.share && can(shareFile)){
   try{await navigator.share({files:[shareFile]});note('Shared '+info);return}
   catch(e){if(e.name==='AbortError'){note('Share canceled.');return}}
  }
  save(file);note((send?'File sharing unavailable. Download requested. ':'Download requested. ')+info+' Open the file in IMO Studio or share it from Files to IMO Studio Link.')
 }catch(e){note(e.message,true)}
}
$('save').onclick=()=>transfer(false);$('send').onclick=()=>transfer(true);
if(!offline){
 const native=(cmd,arg='')=>prompt('forma:'+cmd,arg);
 const css=document.createElement('style');css.textContent=`
 #launch{display:none}dialog{width:min(470px,96vw);padding:14px;border-radius:10px;background:#191a1f}
 #tools{width:min(370px,96vw);margin:4px auto auto 4px;max-height:calc(100dvh - 9px);padding:12px}
 #tools::backdrop{background:#08090c48;backdrop-filter:none}
 #title{font-size:17px;color:#fff;letter-spacing:0}#dismiss{margin-left:auto;padding:5px 12px;min-height:36px}
 #commands{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
 #commands button{font-size:14px;text-align:left;padding:9px;overflow-wrap:anywhere}
 #filter,#modelName{box-sizing:border-box;width:100%;font:14px IMO,system-ui;color:#fff;border:1px solid #41434d;border-radius:6px;background:#101115;padding:10px;margin:8px 0}
 #parts{max-height:44dvh;overflow:auto}
 details{border-bottom:1px solid #353741;padding:10px 0;font-size:14px;overflow-wrap:anywhere}
 details[open] summary{color:#ff6374}summary{cursor:pointer}
 .prop{color:#bec0c8;padding-top:6px;font-size:12px}
 #cloud{border-top:1px solid #353741;margin-top:14px;padding-top:12px}
 #cloud button,#glb{width:100%;margin-top:7px}
 #cloud button{font-size:14px}
 #publish{background:#d71938}
 #cloud p{margin:5px 0}#cloud label{margin-top:12px}#close{min-width:38px;padding:4px}dialog{padding-top:12px}
 #tabs{display:flex;gap:6px;margin:12px 0}#tabs button{flex:1;min-height:38px;padding:6px}
 #tabs .on{background:#47202a;color:#ff8593;border-color:#a53144}
 #cloudNote{overflow-wrap:anywhere;color:#ffb3ba}
 `;ui.append(css);
 const tools=document.createElement('dialog');tools.id='tools';ui.append(tools);
 tools.innerHTML='<header><b id="title"></b><button id="dismiss" aria-label="Close">×</button></header><p id="info"></p><div id="commands"></div><div id="explorer"><input id="filter" placeholder="Search parts" aria-label="Search parts"><div id="parts"></div></div>';
 $('dismiss').onclick=()=>tools.close();
 tools.onclick=e=>{if(e.target===tools&&e.clientX>tools.getBoundingClientRect().right)tools.close()};
 function liveScene(){const previous=loaded;loaded=null;try{return current()}finally{loaded=previous}}
 function explore(){
  const scene=liveScene(),needle=$('filter').value.toLowerCase(),parts=$('parts');
  parts.replaceChildren();
  const matches=scene.parts.filter(p=>String((p.name||'')+' '+(p.shape||'block')).toLowerCase().includes(needle));
  let offset=0;
  function more(){
   for(const p of matches.slice(offset,offset+60)){
    const line=document.createElement('details'),head=document.createElement('summary');
    head.textContent=(scene.sel?.includes(p.id)?'● ':'')+(p.name||p.shape||'Part');line.append(head);
    const prop=document.createElement('div');prop.className='prop';
    const fmt=a=>a?.map?.(v=>Number(v.toFixed?.(3)??v)).join(', ')||'—';
    prop.textContent=[p.shape||'block',p.mat||'Plastic',p.color,'Position '+fmt(p.pos),'Size '+fmt(p.size),'Rotation '+fmt(p.rot)].filter(Boolean).join('  ·  ');
    line.append(prop);parts.append(line);
   }
   offset+=60;
   if(matches.length>offset){const button=document.createElement('button');button.textContent='More parts';button.onclick=()=>{button.remove();more()};parts.append(button)}
  }
  more();if(!matches.length)parts.textContent='No matching parts';
 }
 $('filter').oninput=explore;
 const glb=document.createElement('button');glb.id='glb';glb.textContent='Save mesh model (.glb)';$('save').after(glb);
 const cloud=document.createElement('div');cloud.id='cloud';cloud.hidden=true;glb.after(cloud);
 cloud.innerHTML='<p id="account"></p><button id="connect">Sign in with Roblox</button><label for="modelName">Model name</label><input id="modelName" maxlength="50"><p>Uploads a 3D model to your own account. Includes geometry and base colors. Scripts, rigs, textures and animation stay local.</p><button id="publish">Review model upload</button><p id="cloudNote" role="status"></p>';
 const tabs=document.createElement('div');tabs.id='tabs';tabs.innerHTML='<button id="localTab">Local files</button><button id="cloudTab">Roblox</button>';ui.querySelector('h1').before(tabs);
 const subtitle=ui.querySelector('h1+p'),hint=$('note').nextElementSibling===legacy?legacy.nextElementSibling:$('note').nextElementSibling;
 function account(){
  const who=native('account')||'';
  $('account').textContent=who?'Connected as '+who:'Use the Roblox website to authorize your account.';
  $('connect').textContent=who?'Sign out':'Sign in with Roblox';
  $('publish').disabled=!who||!current().parts.length;
 }
 function mode(remote){
  cloud.hidden=!remote;
  for(const item of [$('send'),$('save'),glb,legacy,$('theme'),hint,$('conversion'),subtitle,$('note')])if(item)item.style.display=remote?'none':'';
  $('localTab').classList.toggle('on',!remote);$('cloudTab').classList.toggle('on',remote);
  ui.querySelector('h1').textContent=remote?'Roblox model':'Export model';
  if(remote){$('modelName').value=(current().name||'Forma model').slice(0,50);account()}
 }
 $('localTab').onclick=()=>mode(false);$('cloudTab').onclick=()=>mode(true);
 $('connect').onclick=()=>{native(native('account')?'logout':'login');account()};
 window.formaAccountChanged=()=>{if(!cloud.hidden)account()};
 window.formaCloudMessage=message=>{$('cloudNote').textContent=message;account()};
 async function mesh(upload){
  const button=upload?$('publish'):glb;
  const status=msg=>{if(upload)$('cloudNote').textContent=msg;else note(msg)};
  try{
   const name=(upload?$('modelName').value:current().name||'Forma').trim().slice(0,50);
   if(!name)throw Error('Enter a model name.');
   button.disabled=true;status('Preparing geometry…');
   await new Promise(done=>setTimeout(done,45));
   const bytes=formaGLB(current(),$('sel').checked);
   function call(cmd,arg){if(native(cmd,arg)!=='ok')throw Error('Transfer cancelled.')}
   call('start');
   for(let i=0;i<bytes.length;i+=49152){
    call('chunk',btoa(String.fromCharCode(...bytes.subarray(i,i+49152))));
    if(i%393216===0){status('Preparing model · '+Math.floor(i*100/bytes.length)+'%');await new Promise(done=>setTimeout(done,0))}
   }
   call(upload?'upload':'save',upload?name:name.replace(/[^A-Za-z0-9_-]/g,'_')+'.glb');
   status(upload?'Confirm the upload in Android.':'Choose where to save the GLB.');
  }catch(e){status(e.message)}finally{button.disabled=false}
 }
 glb.onclick=()=>mesh(false);$('publish').onclick=()=>mesh(true);
 function tabPage(tab){
  if(dialog.open)dialog.close();if(tools.open)tools.close();
  if(tab==='Export'||tab==='Roblox'){open();mode(tab==='Roblox');return}
  const scene=liveScene(),container=$('commands');container.replaceChildren();
  $('title').textContent=tab==='Model'?'Explorer':tab==='View'?'View':'Forma Studio';
  $('info').textContent=(scene.name||'Workspace')+'  ·  '+scene.parts.length+' parts  ·  '+(scene.sel?.length||0)+' selected';
  $('explorer').hidden=tab!=='Model';
  function cmd(name,fn){
   const b=document.createElement('button');b.textContent=name;b.onclick=()=>{tools.close();fn()};container.append(b);
  }
  if(tab==='Model'){
   $('filter').value='';explore();
   cmd('Export selection',()=>{tabPage('Export');if(!$('scope').hidden){$('sel').checked=true;refresh()}});
   if(!scene.sel?.length)container.lastChild.disabled=true;
   cmd('Save model',()=>tabPage('Export'));
  }else if(tab==='View'){
   cmd(document.documentElement.classList.contains('forma-classic')?'IMO Studio theme':'Original theme',()=>$('theme').click());
   cmd('Hide ribbon',()=>native('collapse'));
   cmd('Check updates',()=>native('updates'));cmd('Explorer',()=>tabPage('Model'));
  }else{
   cmd('Explorer',()=>tabPage('Model'));cmd('Export',()=>tabPage('Export'));
   cmd('Load JSON / OBJ',()=>{tabPage('Export');$('pick').click()});
   cmd('Roblox',()=>tabPage('Roblox'));
  }
  const allowed=tab==='Home'?/^(import|open|save|undo|redo|new project)/i:tab==='View'?/^(grid|wireframe|focus|frame|perspective|orthographic|camera)/i:/^(move|scale|rotate|select|duplicate|group|ungroup|add part)/i;
  const seen=new Set();
  if(typeof MENUS!=='undefined')for(const menu of Object.values(MENUS||{})){
   if(!Array.isArray(menu))continue;
   for(const entry of menu){
    if(!Array.isArray(entry))continue;
    const [label,,run]=entry;
    if(typeof label==='string'&&allowed.test(label)&&typeof run==='function'&&!seen.has(label)){seen.add(label);cmd(label,()=>run())}
   }
  }
  tools.showModal();
 }
 window.formaStudioTab=tabPage;window.formaDismiss=()=>{if(tools.open)tools.close();if(dialog.open)dialog.close()};
 window.formaRefreshCloud=()=>{if(!cloud.hidden){$('modelName').value=(current().name||'Forma model').slice(0,50);account()}};
 mode(false);if(native('ribbon')!=='ok')$('launch').style.display='block';
}

if(offline)open();
else{
 const theme=$('theme');
 function applyTheme(classic){
  document.documentElement.classList.toggle('forma-classic',classic);
  theme.textContent=classic?'Use IMO Studio theme':'Use original Forma theme';
 }
 let classic=false;
 try{classic=localStorage.getItem('forma.ui.classic')==='1'}catch{}
 applyTheme(classic);
 theme.onclick=()=>{
  const next=!document.documentElement.classList.contains('forma-classic');
  applyTheme(next);
  try{localStorage.setItem('forma.ui.classic',next?'1':'0')}catch{}
 };
 const tab=$('launch');let drag;
 tab.addEventListener('pointerdown',e=>{drag={y:e.clientY,top:tab.getBoundingClientRect().top,moved:false};tab.setPointerCapture(e.pointerId)});
 tab.style.touchAction='none';
 tab.addEventListener('pointermove',e=>{
  if(!drag||!tab.hasPointerCapture(e.pointerId))return;
  const dy=e.clientY-drag.y;if(!drag.moved&&Math.abs(dy)<6)return;
  drag.moved=true;tab.style.bottom='auto';tab.style.top=Math.max(8,Math.min(innerHeight-tab.offsetHeight-8,drag.top+dy))+'px';
 });
 tab.onclick=e=>{if(!drag?.moved||!e.detail)open();drag=null};$('close').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()});
 const attach=()=>{
  if(typeof MENUS!=='undefined'&&Array.isArray(MENUS.more)&&!MENUS.more.some(m=>m[0]==='IMO Studio · RBXM'))MENUS.more.unshift(['IMO Studio · RBXM','download',open]);
  if(typeof exportRbxm==='function'&&exportRbxm!==open){try{original??=exportRbxm;exportRbxm=open}catch{}}
 };
 attach();setTimeout(attach,1200);
 document.addEventListener('click',e=>{if(e.target.closest?.('#x12r')){e.preventDefault();e.stopImmediatePropagation();e.target.closest('dialog')?.close();open()}},true);
}
})();

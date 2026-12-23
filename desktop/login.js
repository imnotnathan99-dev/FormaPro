const form=document.querySelector('form'),meter=form.querySelector('progress'),note=form.querySelector('output')
const base='https://forma-private.forma-studio-68e629.workers.dev'
const utf=new TextDecoder(),bytes=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0))
const files=new Map()
function status(msg,n){note.textContent=msg;meter.hidden=false;meter.value=n}
async function unpack(response){
 const reader=response.body.getReader(),buf=new Uint8Array(2911233)
 let n=0
 while(true){
  const {value,done}=await reader.read()
  if(done)break
  buf.set(value,n);n+=value.length;status('Downloading editor… '+Math.round(n*100/buf.length)+'%',10+n*72/buf.length)
 }
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),v=>v.toString(16).padStart(2,'0')).join('')
 if(n!==buf.length||hash!=='ed6ed20c4887f192f1b92f8838b44c05e0e353a5697cc4d6a803f6a3583df2ba')throw Error('Editor verification failed. Please retry.')
 status('Preparing workspace…',86)
 // The hash pins this exact small ZIP. Read its central directory, including data descriptors.
 const v=new DataView(buf.buffer),u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true)
 const types={js:'text/javascript',css:'text/css',html:'text/html',woff2:'font/woff2',json:'application/json',mp3:'audio/mpeg',png:'image/png',webp:'image/webp'}
 let p=u32(n-6)
 for(let i=0;i<u16(n-12);i++){
  const name=utf.decode(buf.subarray(p+46,p+46+u16(p+28))),local=u32(p+42),start=local+30+u16(local+26)+u16(local+28)
  let blob=new Blob([buf.subarray(start,start+u32(p+20))])
  if(u16(p+10)===8)blob=await new Response(blob.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob()
  files.set(name,new Blob([blob],{type:types[name.split('.').pop()]||'application/octet-stream'}))
  p+=46+u16(p+28)+u16(p+30)+u16(p+32)
 }
}
async function mount(){
 const sw=navigator.serviceWorker
 if(!sw||!window.DecompressionStream)throw Error('Open in a current desktop browser with site data enabled.')
 sw.onmessage=e=>e.ports[0]?.postMessage(files.get(e.data)||null)
 await sw.register('/sw.js')
 await sw.ready
 if(!sw.controller)await new Promise(resolve=>sw.addEventListener('controllerchange',resolve,{once:true}))
 const ch=new MessageChannel()
 const id=await new Promise(resolve=>{ch.port1.onmessage=e=>resolve(e.data);sw.controller.postMessage('id',[ch.port2])})
 return '/studio/'+id+'/'
}
async function post(url,headers){
 const r=await fetch(url,{method:'POST',headers,cache:'no-store',signal:AbortSignal.timeout(45000)})
 if(!r.ok)throw Error(({401:'Check your Forma key.',403:'Access expired or disabled.',426:'Refresh to update the editor.',429:'Daily limit reached. Try again after midnight Bali time.'})[r.status]||'Studio unavailable. Try again.')
 return r
}
form.onsubmit=async e=>{
 e.preventDefault()
 const input=form.querySelector('input'),btn=form.querySelector('button')
 if(btn.disabled)return
 btn.disabled=true
 try{
  status('Connecting…',2)
  if(!/^F30-[0-9A-F]{32}$/i.test(input.value.replace(/\s/g,'')))throw Error('Check your Forma key.')
  const root=await mount(),url=base+'/unlock?build=141'
  status('Checking access key…',6)
  const auth=await (await post(url,{'X-Forma-Key':input.value.replace(/\s/g,'').toUpperCase()})).json()
  input.value=''
  const {session,payload,route,...account}=auth,headers={'X-Forma-Session':session}
  const [ui]=await Promise.all([fetch('/desktop').then(r=>r.json()),post(url+'&files=140',headers).then(unpack)])
  const source=await files.get('bundle.js').text()
  const data=bytes(source.match(/window\.encrypted\s*=\s*["']([^"']+)/)[1])
  const key=await crypto.subtle.importKey('raw',bytes(payload),'AES-GCM',false,['decrypt'])
  const html=utf.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12)},key,data.slice(12)))
  files.delete('bundle.js')
  files.set('frame.html',new Blob(['<!doctype html><title>Forma</title>'],{type:'text/html'}))
  status('Opening Studio…',97)
  const style=document.createElement('style')
  style.textContent=ui.css.replaceAll('RUNTIME/',root);document.head.append(style)
  const script=URL.createObjectURL(new Blob([ui.js],{type:'text/javascript'}))
  const {start}=await import(script)
  URL.revokeObjectURL(script)
  await start(root,html.replaceAll('ROUTETOKEN',route),{...account,session,base,store:'forma.desktop.session'})
 }catch(err){
  note.textContent=err.message==='Failed to fetch'?'Could not reach Forma. Check your connection and try again.':err.name==='TimeoutError'?'Connection timed out. Retry.':err.message
  meter.hidden=true;btn.disabled=false
 }
}

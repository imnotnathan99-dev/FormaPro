// Only the initiating tab holds its runtime. No archive, key or scene goes to disk.
self.oninstall=e=>e.waitUntil(self.skipWaiting())
self.onactivate=e=>e.waitUntil(self.clients.claim())
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(u.origin!==location.origin||!u.pathname.startsWith('/studio/'))return
 e.respondWith((async()=>{
  const [, ,id,...path]=u.pathname.split('/')
  const tab=await self.clients.get(id)
  if(!tab)return new Response(null,{status:404})
  const ch=new MessageChannel()
  const blob=await new Promise(resolve=>{
   const timer=setTimeout(()=>resolve(null),10000)
   ch.port1.onmessage=msg=>{clearTimeout(timer);resolve(msg.data)}
   tab.postMessage(path.join('/'),[ch.port2])
  })
  ch.port1.close()
  return new Response(blob,{status:blob?200:404,headers:{'Cache-Control':'no-store'}})
 })())
}
self.onmessage=e=>e.ports[0].postMessage(e.source.id)

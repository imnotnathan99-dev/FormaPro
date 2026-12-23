// Exercise the production gateway handlers with an isolated license and fake upstream.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash,randomBytes} from 'node:crypto'
const code=await readFile(new URL('worker.js',import.meta.url))
const {default:worker}=await import('data:text/javascript;base64,'+code.toString('base64'))
const secret='F30-'+randomBytes(16).toString('hex').toUpperCase()
const id=createHash('sha256').update(secret).digest('hex')
const env={
 CONFIG:JSON.stringify({users:{[id]:[100,'mock']}}),RELAY_TOKEN:randomBytes(16).toString('hex'),
 DB:{prepare:()=>({bind:()=>({first:async()=>({used:2,enabled:1,expires_bali:'2099-01-01 00:00:00'})})})},
 HUB:{idFromName:x=>x,get:key=>({fetch:async request=>{
  const call=await request.json()
  assert.equal(key,project);assert.equal(call.params.name,'get_scene')
  return Response.json({id:call.id,result:{content:[]}})
 }})}
}
const post=(url,data,headers={})=>worker.fetch(new Request('https://test.invalid/'+url,{method:'POST',headers,body:JSON.stringify(data)}),env,{})
const {project,route}=await (await post('unlock?build=145',{}, {'X-Forma-Key':secret})).json()
assert.ok(project)
assert.equal((await post(route+'?key=invalid',{})).status,403)
async function rpc(method,params={}){
 const r=await post(route+'?key='+project,{jsonrpc:'2.0',id:1,method,params})
 if(method==='notifications/initialized')return assert.equal(r.status,202)
 const data=await r.json()
 assert.equal(r.status,200,JSON.stringify(data.error));assert.equal(data.id,1)
 return data.result
}
assert.ok((await rpc('initialize')).capabilities.tools)
await rpc('notifications/initialized')
assert.deepEqual(await rpc('ping'),{})
const {tools}=await rpc('tools/list')
assert.ok(tools.some(t=>t.name==='get_scene'))
assert.deepEqual((await rpc('tools/call',{name:'get_scene',arguments:{}})).content,[])
console.log('MCP gateway passed, '+tools.length+' tools, simulated project storage and upstream')

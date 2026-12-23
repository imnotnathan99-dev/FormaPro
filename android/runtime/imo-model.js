// Forma → IMO Studio. Local RBXM writer, no remote asset service.
(function(){
'use strict';
const utf=new TextEncoder(), dv=new DataView(new ArrayBuffer(4));
class Writer {
 constructor(){this.b=new Uint8Array(512);this.n=0}
 grow(n){if(this.n+n>72*1024*1024)throw Error('Model too large. Export a smaller selection.');if(this.b.length<this.n+n){const b=new Uint8Array(Math.max(this.n+n,this.b.length*2));b.set(this.b);this.b=b}}
 u8(x){this.grow(1);this.b[this.n++]=x}
 u32(x){this.grow(4);for(let i=0;i<4;i++)this.b[this.n++]=x>>>(8*i)}
 float(x){if(!Number.isFinite(Math.fround(x)))throw Error('Invalid number in model');dv.setFloat32(0,x);this.u32(dv.getUint32(0))}
 raw(a){this.grow(a.length);this.b.set(a,this.n);this.n+=a.length}
 str(s){const v=typeof s==='string'?utf.encode(s):s;this.u32(v.length);this.raw(v)}
 finish(){return this.b.subarray(0,this.n)}
 chunk(id,w){this.raw(utf.encode(id.padEnd(4,'\0')));this.u32(0);this.u32(w.n);this.u32(0);this.raw(w.finish())}
 column(ns){for(let k=24;k>=0;k-=8)for(const x of ns)this.u8(x>>>k)}
 refs(ns){let last=0;this.column(ns.map(x=>{const d=x-last;last=x;return d<<1^d>>31}))}
 floats(ns){this.column(ns.map(x=>{if(!Number.isFinite(Math.fround(x)))throw Error('Invalid transform');dv.setFloat32(0,x);let n=dv.getUint32(0);return n<<1|n>>>31}))}
}
function encode(nodes){
 const groups=new Map(),out=new Writer();
 nodes.forEach((o,i)=>{o.id=i;if(!groups.has(o.cls))groups.set(o.cls,[]);groups.get(o.cls).push(o)});
 out.raw(utf.encode('<roblox!'));out.raw([137,255,13,10,26,10,0,0]);out.u32(groups.size);out.u32(nodes.length);out.u32(0);out.u32(0);
 let index=0;
 for(const [name,items] of groups){
  const w=new Writer();w.u32(index++);w.str(name);w.u8(0);w.u32(items.length);w.refs(items.map(n=>n.id));out.chunk('INST',w)
 }
 index=0;
 for(const items of groups.values()){
  for(const key of Object.keys(items[0].props)){
   const w=new Writer(), t=items[0].props[key][0], values=items.map(o=>o.props[key][1]);
   w.u32(index);w.str(key);w.u8(t);
   switch(t){
   case 1: for(const x of values)w.str(x);break;
   case 2: for(const x of values)w.u8(+x);break;
   case 4:w.floats(values);break;
   case 18:w.column(values);break;
   case 19:w.refs(values.map(n=>n.id));break;
   case 26:for(let j=0;j<3;j++)for(const x of values)w.u8(x[j]);break;
   case 14:for(let j=0;j<3;j++)w.floats(values.map(x=>x[j]));break;
   case 16:
    for(const m of values){w.u8(0);for(const j of [0,4,8,1,5,9,2,6,10])w.float(m.elements[j])}
    for(let j=12;j<15;j++)w.floats(values.map(m=>m.elements[j]));break;
   default:throw Error('Unknown property '+key)
   }
   out.chunk('PROP',w)
  }
  index++
 }
 const p=new Writer();p.u8(0);p.u32(nodes.length);p.refs(nodes.map(o=>o.id));p.refs(nodes.map(o=>o.parent?.id??-1));out.chunk('PRNT',p);
 const end=new Writer();end.raw(utf.encode('</roblox>'));out.chunk('END',end);return out.finish()
}
const materials={plastic:256,smoothplastic:272,neon:288,wood:512,woodplanks:528,marble:784,slate:800,concrete:816,granite:832,brick:848,sand:1296,metal:1088,diamondplate:1056,corrodedmetal:1040,foil:1072,grass:1280,fabric:1312,ice:1536,glass:1568};
const fail=m=>{throw new Error(m)};
function vec(a,d=[0,0,0]){
 a=a??d;if(!Array.isArray(a)||a.length<3||!a.slice(0,3).every(Number.isFinite))fail('Expected three finite coordinates');
 return new THREE.Vector3(...a)
}
function meshData(part,scale,portable){
 const m=part.mesh;if(!m?.v?.length||!m?.f?.length)fail('Missing vertices or faces');
 const verts=m.v.map(v=>vec(v).multiply(scale)),box=new THREE.Box3().setFromPoints(verts);
 const center=box.getCenter(new THREE.Vector3()),size=box.getSize(new THREE.Vector3()).toArray().map(x=>Math.max(0.001,x));
 const tris=[],accum=m.s?verts.map(()=>new THREE.Vector3()):null;
 for(const face of m.f){
  if(!Array.isArray(face)||face.length<3||face.length>4096||face.some(i=>!Number.isInteger(i)||!verts[i]))fail('Invalid mesh face');
  let list;
  if(face.length===3)list=[face];
  else{
   const n=new THREE.Vector3();
   face.forEach((i,k)=>n.add(new THREE.Vector3().crossVectors(verts[i],verts[face[(k+1)%face.length]])));
   const a=n.toArray().map(Math.abs),drop=a.indexOf(Math.max(...a));
   const pts=face.map(i=>new THREE.Vector2(...verts[i].toArray().filter((_,j)=>j!==drop)));
   list=THREE.ShapeUtils.triangulateShape(pts,[]).map(f=>f.map(i=>face[i]));
   for(const t of list)if(verts[t[1]].clone().sub(verts[t[0]]).cross(verts[t[2]].clone().sub(verts[t[0]])).dot(n)<0)t.reverse()
  }
  for(const t of list){
   const [a,b,c]=t.map(i=>verts[i]),n=b.clone().sub(a).cross(c.clone().sub(a));
   if(!n.lengthSq())continue;
   if(accum)for(const i of t)accum[i].add(n);
   tris.push([t,n.normalize()]);if(tris.length>300000)fail('Use a smaller mesh (maximum 300,000 triangles)')
  }
 }
 if(!tris.length)fail('Mesh has no nonzero faces');
 if(portable)return {verts,tris};
 const w=new Writer();w.raw(utf.encode('version 2.00\n'));w.raw([12,0,36,12]);w.u32(tris.length*3);w.u32(tris.length);
 for(const [t,n] of tris)for(const i of t){
  const normal=accum?.[i]?.lengthSq()?accum[i].normalize():n;
  const uv=m.uv?.[i];
  for(const x of [...verts[i].clone().sub(center).toArray(),...normal.toArray(),Number(uv?.[0])||0,Number(uv?.[1])||0])w.float(x);
  w.u32(0)
 }
 for(let i=0;i<tris.length*3;i++)w.u32(i);
 const bytes=w.finish();return {center,size,bytes,uri:'rbxtemp://rustudio/import/'+formaDigest(bytes)+'/forma.mesh'}
}
// Split a triangle at the altitude to its longest edge. Wedge local +Z
// is the tall end. Preserve the scene transform, including rotation.
function wedges(mesh,world,emit){
 for(const [ids] of mesh.tris){
  let [a,b,c]=ids.map(i=>mesh.verts[i]);
  for(let k=0;k<2;k++){
   if(b.distanceToSquared(c)>=a.distanceToSquared(c)&&b.distanceToSquared(c)>=a.distanceToSquared(b))break;
   [a,b,c]=[b,c,a];
  }
  const edge=c.clone().sub(b).normalize();
  const foot=b.clone().addScaledVector(edge,a.clone().sub(b).dot(edge));
  const up=a.clone().sub(foot),height=up.length();up.normalize();
  for(const end of [b,c]){
   const back=foot.clone().sub(end),depth=back.length();if(depth<1e-7)continue;
   back.normalize();
   const right=up.clone().cross(back).normalize();
   const local=new THREE.Matrix4().makeBasis(right,up,back).setPosition(a.clone().lerp(end,0.5));
   emit(world.clone().multiply(local),[0.05,Math.max(height,0.001),Math.max(depth,0.001)]);
  }
 }
}
function build(scene,selected=false,portable=false){
 let parts=scene.parts||[];
 if(selected)parts=parts.filter(p=>scene.sel?.includes(p.id));
 if(!parts.length)fail(selected?'Select at least one part.':'Add a part or load a project first.');
 const nodes=[],links=new Map(),groups=new Map(),seen=new Set(),warnings=new Set();
 function node(cls,name,parent,props={}){const n={cls,parent,props:{Name:[1,String(name||cls)],...props}};nodes.push(n);return n}
 const root=node('Model',scene.name||'Forma',null);
 let meshes=0,triangleCount=0;
 for(const [idx,p] of parts.entries()){
  try{
   const shape=String(p.shape||'block').toLowerCase(),hasMesh=!!p.mesh?.v?.length||shape==='mesh';
   const kind=hasMesh?'MeshPart':({wedge:'WedgePart',corner:'CornerWedgePart',cornerwedge:'CornerWedgePart'})[shape]||'Part';
   const scale=vec(p.size,[1,1,1]),rot=vec(p.rot).multiplyScalar(Math.PI/180);
   const cf=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rot.x,rot.y,rot.z,'XYZ')).setPosition(vec(p.pos));
   const mesh=hasMesh?meshData(p,scale,portable):null;
   if(mesh&&!portable){cf.multiply(new THREE.Matrix4().makeTranslation(...mesh.center.toArray()));meshes++}
   const size=mesh&&!portable?mesh.size:scale.toArray().map(v=>Math.max(0.001,Math.abs(v)));
   const hex=String(p.color??'#a0a0a0'),color=/^#?[a-f\d]{6}$/i.test(hex)?hex.replace('#','').match(/../g).map(x=>parseInt(x,16)):new THREE.Color(p.color??0xa0a0a0).toArray().map(x=>Math.round(x*255));
   const mat=typeof p.mat==='number'?p.mat:materials[String(p.mat||'plastic').toLowerCase()];
   if(!mat)warnings.add('Unrecognized materials use Plastic.');
   const props={size:[14,size],CFrame:[16,cf],Color3uint8:[26,color],Material:[18,mat||256],Transparency:[4,p.hid?1:Math.min(1,Math.max(0,Number(p.tr)||0))],Anchored:[2,p.anchored!==false],Locked:[2,!!p.lk],CanCollide:[2,p.canCollide!==false]};
   if(kind==='Part'){
    const code={ball:0,sphere:0,block:1,box:1,cube:1,cyl:2,cylinder:2}[shape];
    if(code===undefined)fail('Unsupported shape '+shape+'. Convert this shape to mesh first.');
    props.shape=[18,code]
   }
   if(mesh&&!portable){props.MeshId=[1,mesh.uri];props.InitialSize=[14,size]}
   if(p.u&&!groups.has(p.u))groups.set(p.u,{model:node('Model','Union '+p.u,root),items:[]});
   const g=groups.get(p.u);
   let obj;
   if(mesh&&portable){
    triangleCount+=mesh.tris.length;
    if(triangleCount>20000)fail('Portable mode supports up to 20,000 triangles. Choose IMO mesh mode or export a selection.');
    const assembly=node('Model',p.name||shape,g?.model||root);
    wedges(mesh,cf,(matrix,dimensions)=>{
     const wedge=node('WedgePart','Face',assembly,{...props,CFrame:[16,matrix],size:[14,dimensions]});
     if(!obj)obj=wedge;
     else node('WeldConstraint','Weld',assembly,{Part0Internal:[19,obj],Part1Internal:[19,wedge],Enabled:[2,true]});
    });
    if(!obj)fail('No usable wedges');
   }else obj=node(kind,p.name||shape,g?.model||root,props);
   if(g)g.items.push(obj);
   if(p.id!=null){if(links.has(p.id))fail('Duplicate part ID');links.set(p.id,obj)}
   if(mesh&&!portable&&!seen.has(mesh.uri)){seen.add(mesh.uri);node('BinaryStringValue',mesh.uri,obj,{Value:[1,mesh.bytes]})}
  }catch(e){fail((p.name||'Part '+(idx+1))+': '+e.message)}
 }
 for(const {model,items} of groups.values())for(const item of items.slice(1))node('WeldConstraint','Weld',model,{Part0Internal:[19,items[0]],Part1Internal:[19,item],Enabled:[2,true]});
 for(const j of scene.joints||[]){
  const a=links.get(j.a),b=links.get(j.b);if(!a||!b)continue;
  const pivot=new THREE.Matrix4().setPosition(vec(j.p)),offset=x=>x.props.CFrame[1].clone().invert().multiply(pivot);
  node('Motor6D',j.name||a.props.Name[1],b,{Part0:[19,a],Part1:[19,b],C0:[16,offset(a)],C1:[16,offset(b)]})
 }
 const bytes=encode(nodes);if(bytes.length>64*1024*1024)fail('Model exceeds 64 MiB. Export a selection.');
 return {bytes,meshes,count:parts.length,warnings:[...warnings],name:(String(scene.name||'Forma').replace(/[^a-zA-Z0-9_-]+/g,'_').slice(0,60)||'Forma')+'.rbxm'}
}
globalThis.FormaIMO={build,triangles:meshData};
})();

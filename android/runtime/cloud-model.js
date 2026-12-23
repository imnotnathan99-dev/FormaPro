// glTF 2.0 binary model for the Roblox Open Cloud model importer.
(function(){
const align=n=>(n+3)&~3;
const utf=new TextEncoder();
function geometry(part){
 const kind=String(part.shape||'block').toLowerCase();
 const x=part.size||[1,1,1];
 if(!x.every(Number.isFinite))throw Error('Invalid size');
 if(part.mesh||kind==='mesh'){
  const {verts,tris}=FormaIMO.triangles(part,new THREE.Vector3(...x),true);
  if(tris.length>250000)throw Error('Select a smaller mesh.');
  const arr=new Float32Array(tris.length*9);let i=0;
  for(const [face] of tris)for(const id of face){verts[id].toArray(arr,i);i+=3}
  return new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(arr,3));
 }
 let g;
 switch(kind){
 case 'cube':case 'box':case 'block':g=new THREE.BoxGeometry();break;
 case 'ball':case 'sphere':g=new THREE.SphereGeometry(.5,24,16);break;
 case 'cyl':case 'cylinder':g=new THREE.CylinderGeometry(.5,.5,1,32).rotateZ(-Math.PI/2);break;
 case 'cornerwedge':case 'corner':case 'wedge':{
  const a=[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1],[1,1,1],[-1,1,1]];
  const faces=kind==='wedge'?[0,1,2,0,2,3,3,2,4,3,4,5,0,3,5,1,4,2,0,5,4,0,4,1]:[0,1,2,0,2,3,3,2,4,1,4,2,0,3,4,0,4,1];
  g=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(faces.flatMap(i=>a[i].map(n=>n*.5)),3));break;
 }
 default:throw Error('Convert '+kind+' to a mesh first.');
 }
 return g.scale(...x);
}
window.formaGLB=function(scene,selected){
 const parts=scene.parts.filter(p=>!selected||scene.sel?.includes(p.id));
 if(!parts.length||parts.length>2500)throw Error('Choose 1–2500 parts.');
 const doc={asset:{version:'2.0',generator:'Forma'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],buffers:[],bufferViews:[],accessors:[]};
 const arrays=[];let length=0;
 function attr(array,extra={}){
  const id=arrays.length,bytes=new Uint8Array(array.buffer,array.byteOffset,array.byteLength);
  doc.bufferViews.push({buffer:0,byteOffset:length,byteLength:bytes.length,target:34962});
  doc.accessors.push({bufferView:id,componentType:5126,count:array.length/3,type:'VEC3',...extra});
  arrays.push(bytes);length+=bytes.length;
  if(length>20000000)throw Error('File exceeds 20 MB. Use a smaller selection.');
  return id;
 }
 for(const [i,p] of parts.entries()){
  const g=geometry(p),flat=g.index?g.toNonIndexed():g;
  if(!flat.attributes.normal)flat.computeVertexNormals();
  const r=(p.rot||[0,0,0]).map(n=>n*Math.PI/180);
  const pos=p.pos||[0,0,0];if(![...pos,...r].every(Number.isFinite))throw Error('Invalid transform');
  flat.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r,'XYZ')).setPosition(new THREE.Vector3(...pos)));
  flat.computeBoundingBox();
  const min=flat.boundingBox.min.toArray(),max=flat.boundingBox.max.toArray();
  if(![...min,...max].every(Number.isFinite))throw Error('Invalid geometry.');
  const POSITION=attr(flat.attributes.position.array,{min,max}),NORMAL=attr(flat.attributes.normal.array);
  const color=new THREE.Color(p.color??'#a0a0a0');
  if(!THREE.ColorManagement?.enabled)color.convertSRGBToLinear();
  const alpha=p.hid?0:Math.min(1,Math.max(0,1-(Number(p.tr)||0)));
  doc.materials.push({doubleSided:true,alphaMode:alpha<1?'BLEND':'OPAQUE',pbrMetallicRoughness:{baseColorFactor:[...color.toArray(),alpha],metallicFactor:0,roughnessFactor:.75}});
  doc.meshes.push({primitives:[{attributes:{POSITION,NORMAL},material:i}]});
  doc.nodes.push({name:String(p.name||'Part '+(i+1)).slice(0,80),mesh:i});doc.scenes[0].nodes.push(i);
  flat.dispose();g.dispose();
 }
 doc.buffers.push({byteLength:length});
 const json=utf.encode(JSON.stringify(doc)),end=20+align(json.length);
 if(end+8+length>20000000)throw Error('File exceeds 20 MB.');
 const bytes=new Uint8Array(end+8+length),d=new DataView(bytes.buffer);
 const put=(i,x)=>d.setUint32(i,x,true);
 put(0,0x46546c67);put(4,2);put(8,bytes.length);put(12,end-20);put(16,0x4e4f534a);
 bytes.fill(32,20,end);bytes.set(json,20);put(end,length);put(end+4,0x004e4942);
 let start=end+8;for(const a of arrays){bytes.set(a,start);start+=a.length}
 return bytes;
};
})();

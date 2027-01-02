// Mobile mesh library. Each triangle is nine normalised coordinates and one paint index.
// Cache by paint scheme as well as source so a room tint never leaks to another suit.
function kitGeometry(name,accent){
 const key='part/'+name+'/'+accent;
 if(suitParts.has(key))return suitParts.get(key);
 const paint=[0x151825,0x30354b,0x778499,0xf2efdd,0xff9e32,accent,0x74ecff].map(hex=>new THREE.Color(hex));
 const raw=atob(kitModels[name]),n=raw.length/10;
 const vertices=new Float32Array(n*9),colors=new Float32Array(n*9);
 for(let f=0;f<n;f++){
  for(let j=0;j<9;j++)vertices[f*9+j]=raw.charCodeAt(f*10+j)/255-.5;
  const tint=paint[raw.charCodeAt(f*10+9)];
  for(let i=0;i<3;i++)tint.toArray(colors,f*9+i*3)
 }
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(vertices,3));
 geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
 geo.computeVertexNormals();geo.computeBoundingSphere();suitParts.set(key,geo);
 return geo
}
function kitPart(parent,name,x,y,z,w,h,d,accent=0xff682e,material=null){
 const mesh=new THREE.Mesh(kitGeometry(name,accent),material||new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
 mesh.name='kit:'+name;mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);
 return mesh
}
// The albedo is used as a wear mask over the hull's graphic paint, not raw photoreal metal.
const steelMasks={};
function finishPlate(canvas,tex,floor){
 const id=floor?'tread':'hull';
 if(!steelMasks[id]){
  const img=new Image();img.src='kit/'+id+'.webp';
  steelMasks[id]=img.decode().then(()=>img,()=>null)
 }
 steelMasks[id].then(img=>{
  if(!img)return;
  const q=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  q.save();q.globalCompositeOperation='multiply';q.globalAlpha=floor ? .34 : .19;
  q.drawImage(img,0,0,w,h);q.restore();tex.needsUpdate=true
 })
}

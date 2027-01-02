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
 if(name==='PilotHead'){
  const uv=[];
  for(let i=0;i<vertices.length;i+=3)uv.push(vertices[i]+.5,.5+Math.atan2(vertices[i+2],vertices[i+1])/(Math.PI*2));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
 }
 geo.computeVertexNormals();if(name.startsWith('Pilot'))polishPilot(geo);geo.computeBoundingSphere();suitParts.set(key,geo);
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
// Keep the hard edge at machined seams. Smooth only adjacent facets of the same paint.
function polishPilot(geo){
 const {position:p,color:c,normal:n}=geo.attributes,groups=new Map(),raw=n.array.slice();
 for(let i=0;i<p.count;i++){
  const id=[p.getX(i),p.getY(i),p.getZ(i),c.getX(i),c.getY(i),c.getZ(i)].join('/');
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push(i)
 }
 const axis=new THREE.Vector3(),sum=new THREE.Vector3(),other=new THREE.Vector3();
 for(const group of groups.values())for(const i of group){
  axis.fromArray(raw,3*i);sum.copy(axis);
  for(const j of group)if(j!==i&&axis.dot(other.fromArray(raw,3*j))>.64)sum.add(other);
  sum.normalize().toArray(n.array,3*i)
 }
}

// Cylindrical helmet print. The UV seam is under the neck, away from the visor.
let helmetInk;
function helmetPrint(){
 if(helmetInk)return helmetInk;
 const c=document.createElement('canvas');c.width=512;c.height=1024;
 const ctx=c.getContext('2d');
 ctx.fillStyle='#fff';ctx.fillRect(0,0,512,1024);
 for(const x of [147,350]){
  ctx.fillStyle='#343751';ctx.fillRect(x,0,15,1024);
  ctx.fillStyle='#767981';ctx.fillRect(x-6,0,3,1024);
  for(let y=0;y<1024;y+=128){
   ctx.fillStyle='#ffb33c';ctx.fillRect(x,y,15,32);
   ctx.fillStyle='#272939';ctx.fillRect(x+19,y,9,4)
  }
 }
 ctx.fillStyle='#373b48';
 for(let i=0;i<6;i++)ctx.fillRect(200+i*19,731,10,53);
 helmetInk=new THREE.CanvasTexture(c);helmetInk.anisotropy=4;
 return helmetInk
}

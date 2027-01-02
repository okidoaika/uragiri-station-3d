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
// Two reusable panels across all maps. The gaskets and vents are authored on
// the hull canvas; the CC0 wear mask supplies fine variation, not panel depth.
const plates=new Map();
function finishPlate(canvas,tex,floor){
 const id=floor?'tread':'hull',w=canvas.width,h=canvas.height;
 const q=canvas.getContext('2d'),paint=q.getImageData(0,0,w,h).data;
 const orm=new Uint8Array(w*h*4),normal=new Uint8Array(w*h*4);
 const map=data=>{
  const t=new THREE.DataTexture(data,w,h);
  t.flipY=true;t.generateMipmaps=true;
  t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;
  return t
 };
 const depth=(x,y)=>paint[4*(Math.min(h-1,Math.max(0,y))*w+Math.min(w-1,Math.max(0,x)))]/255;
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
  const z=depth(x,y),joint=z<.58;
  const dx=(depth(x-1,y)-depth(x+1,y))*.84;
  const dy=(depth(x,y+1)-depth(x,y-1))*.84;
  const f=127/Math.hypot(dx,dy,1);
  normal[i]=128+dx*f;normal[i+1]=128+dy*f;normal[i+2]=128+f;normal[i+3]=255;
  const recess=Math.max(0,depth(x-2,y)-z,depth(x,y-2)-z);
  orm[i]=255-118*recess;
  orm[i+1]=joint?157:z>.98?93:floor?181:141;
  orm[i+2]=joint?70:z>.98?142:floor?36:15;orm[i+3]=255
 }
 const packed=map(orm);
 const shaded=new THREE.MeshStandardMaterial({map:tex,normalMap:map(normal),roughnessMap:packed,
  aoMap:packed,metalnessMap:packed,roughness:1,metalness:1});
 const pair={shaded,flat:new THREE.MeshLambertMaterial({map:tex})};
 plates.set(floor,pair);
 const img=new Image();img.src='kit/'+id+'.webp';
 img.decode().then(()=>{
  q.save();q.globalCompositeOperation='multiply';q.globalAlpha=floor ? .34 : .19;
  q.drawImage(img,0,0,w,h);q.restore();tex.needsUpdate=true;
  const worn=q.getImageData(0,0,w,h).data;
  for(let i=0;i<worn.length;i+=4)orm[i+1]=Math.min(225,orm[i+1]+(paint[i]-worn[i])*.55);
  packed.needsUpdate=true
 },()=>{});
 return pair
}
function selectPlate(pair,quality){return quality<1?pair.flat:pair.shaded}
function tunePlates(shell,quality){
 if(!shell)return;
 for(const o of shell.children){
  if(o.isInstancedMesh)for(const pair of plates.values()){
   if(o.material===pair.shaded||o.material===pair.flat)o.material=selectPlate(pair,quality)
  }
 }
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

// Static textures must be repainted after a cold font load.
function signTexture(canvas,draw){
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 const paint=()=>{const ctx=canvas.getContext('2d');ctx.save();draw(ctx,canvas.width,canvas.height);ctx.restore();tex.needsUpdate=true};
 paint();
 if(!document.fonts.check('900 23px ZenShip','監視')||!document.fonts.check('900 48px Flight','A')){
  Promise.all([document.fonts.load('900 23px ZenShip','監視'),document.fonts.load('900 48px Flight','A')]).then(paint,()=>{})
 }
 return tex
}
// Glass deck tiles replace the floor finish only. Navigation remains continuous.
// room index -> centre X, centre Z, width, depth, in metres
const deckWindows={3:[4,21,4,4],8:[32.5,30,3,6],11:[48.5,17.5,3,3],12:[59.5,21.5,5,5]};
function solidFloor(tile){
 const bounds=deckWindows[tile.r];
 if(!bounds)return true;
 const [x,z,w,d]=bounds;
 return Math.abs(tile.x-x)>=w/2||Math.abs(tile.z-z)>=d/2
}
// Local coordinates: +Z faces the aisle, Y is elevation in metres.
// Scenic hardware is mounted along the solid perimeter, clear of traversable cells.
function buildDecks(scene,rooms,cell,offsets,stage){
 const layout=[
 null,
 [50.5,2,0,0xff9a35,'ARMORY','rack'],
 [2,7.5,1,0xff593c,'DRIVE A','fan'],
 [4.5,17,0,0x44fbed,'REACTOR','core'],
 [17,18,0,0x94aaff,stage?.gates?'GATE LOG':'WATCH','cams'],
 [19.65,16,2,0x54ffbc,'MEDICAL','med'],
 [24,30.6,3,0xffd738,'POWER','grid'],
 [2,34.5,1,0xff8051,'DRIVE B','jets'],
 [28,30,1,0xffa656,'FREIGHT','cargo'],
 [41.5,21,0,0xdabcff,'CONTROL','map'],
 [39.5,45,2,0x49cdff,'RADIO','wave'],
 [48,20,2,0x81f892,'OXYGEN','plants'],
 [59,17,0,0x64baff,'NAV','space'],
 [48,35,2,0xf489ff,'BARRIER','shield']
 ];
 if(offsets)layout.forEach((fixture,i)=>{
  if(!fixture)return;
  fixture[0]+=offsets[i][0];fixture[1]+=offsets[i][1];
  if(!stage?.anchors)return;
  // Fit the wall display to a continuous span. Never put a cabinet across a doorway.
  const [,l,t,r,b]=rooms[i],fits=(x,z,s)=>{
   const a=s*Math.PI/2;
   for(let j=-2.4;j<=2.41;j+=.2)if(cell(x+j*Math.cos(a)-.45*Math.sin(a),z-j*Math.sin(a)-.45*Math.cos(a)))return false;
   return true
  };
  if(!fits(...fixture)){
   let best=0;
   for(let side=0;side<4;side++){
    const len=side%2?b-t:r-l;
    for(let j=2.5;j<=len-2.5;j+=.5){
     const x=[l+j,l,r-j,r][side],z=[t,b-j,b,t+j][side];
     const score=100-Math.abs(len/2-j);
     if(score>best&&fits(x,z,side)){best=score;fixture.splice(0,3,x,z,side)}
    }
   }
  }
  if(i===3)fixture[3]=stage.code==='FROST'?0x9befff:0xff542c
 });
 const gates=[],views=[],zones=buildInteriors(scene,rooms,layout,cell,gates,stage);
 const colors=layout.map(l=>'#'+(l?.[3]??0x6feafb).toString(16).padStart(6,'0'));
 const signal=doorSignal(scene,gates);
 const geo={box:new THREE.BoxGeometry(),tube:new THREE.CylinderGeometry(.5,.5,1,16),orb:new THREE.SphereGeometry(.5,16,10),ring:new THREE.TorusGeometry(.5,.039,6,32),hex:new THREE.CylinderGeometry(.5,.5,1,6)};
 const paint=new Map(),ink=0x131620,metal=0x404859,white=0xe4eee8;
 function mat(color,lit){
  const id=color+':'+lit;
  if(!paint.has(id))paint.set(id,lit?new THREE.MeshBasicMaterial({color}):new THREE.MeshLambertMaterial({color}));
  return paint.get(id)
 }
 for(let id=1;id<layout.length;id++){
  const [x,z,turn,color,name,kind]=layout[id],a=turn*Math.PI/2;
  const root=new THREE.Group(),moving=[];
  root.position.set(x,0,z);root.rotation.y=a;scene.add(root);
  const dist=id===9?3.85:3.65;
  views[id]={x:x+dist*Math.sin(a),z:z+dist*Math.cos(a),yaw:a+Math.PI};
  zones.push({root,moving});
  function part(shape,X,Y,Z,w,h,d,c,lit=false,parent=root){
   const m=new THREE.Mesh(geo[shape],mat(c,lit));m.position.set(X,Y,Z);m.scale.set(w,h,d);parent.add(m);return m
  }
  const box=(...args)=>part('box',...args);
  function arc(X,Y,r,c=color){return part('ring',X,Y,.32,r,r,.6,c,true)}
  function panel(X,Y,Z,w,h,draw){
   const canvas=document.createElement('canvas');canvas.width=720;canvas.height=Math.round(720*h/w);
   const tex=signTexture(canvas,draw);
   const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:true}));
   m.position.set(X,Y,Z);root.add(m);return m
  }
  const prop=(name,x,y,z,w,h,d)=>kitPart(root,name,x,y,z,w,h,d,color);
  const tint='#'+color.toString(16).padStart(6,'0');
  box(0,1.27,.14,4.84,2.5,.12,ink);
  box(0,.1,.29,4.54,.075,.1,color,true);
  for(const side of [-1,1]){
   const brace=box(2.075*side,1.88,.29,.46,.115,.14,metal);brace.rotation.z=-side*.71
  }
  for(let i=-2;i<=2;i++)box(i*.92,1.1,.2,.89,1.9,.025,0x292f3d);
  for(const side of [-1,1]){
   box(side*2.34,1.29,.23,.12,2.5,.09,metal);
   box(side*2.34,1.47,.28,.045,1.71,.025,color,true);
   for(let j=0;j<4;j++)box(side*2.34,.15+j*.11,.28,.14,.04,.01,color,true).rotation.z=.31;
  }
  panel(0,2.275,.25,4.55,.4,(c,w,h)=>{
   c.fillStyle=tint;c.fillRect(0,0,w,h);c.fillStyle='#101319';
   c.font='italic 1000 47px Flight,ZenShip';c.fillText(String(id+1).padStart(2,'0')+'   '+name,14,h-14);
   c.font='900 23px ZenShip';c.textAlign='right';c.fillText(rooms[id][0],w-16,h-20)
  });
  if(stage?.anchors){
   const cold=stage.code==='FROST';
   panel(0,2.035,.343,4.5,.126,(c,w,h)=>{
    c.fillStyle=cold?'#c2edff':'#ff9f42';c.fillRect(0,0,w,h);
    c.fillStyle='#1b202c';c.font='900 16px Flight,ZenShip';c.fillText(cold?'NORTH   /   CRYO RESEARCH      78° N':'BASALT   /   EXTRACTION      B-12',10,h-4);
    for(let j=0;j<22;j++)c.fillRect(w-12-j*10,1,j%3?3:7,h-2)
   });
   for(const s of [-1,1]){
    if(cold){
     for(let j=0;j<6;j++){
      const icicle=new THREE.Mesh(new THREE.ConeGeometry(.073,.14+.26*Math.sin(j*2+id)**2,5),mat(0xbde7fb,false));
      icicle.position.set(s*(2.25-.139*j),2.01,.38);icicle.rotation.z=Math.PI;root.add(icicle)
     }
    }else{
     for(let j=0;j<5;j++)box(2.28*s,.62+.21*j,.36,.23,.11,.075,j%2?ink:0xffba39).rotation.z=.32
    }
   }
  }
  const pad=panel(0,.012,1.32,4.52,1.86,(c,w,h)=>{
   c.strokeStyle=tint;c.lineWidth=6;c.setLineDash([44,12]);c.strokeRect(4,4,w-8,h-8);c.setLineDash([]);
   c.fillStyle=tint;c.font='italic 900 94px Flight,ZenShip';c.textAlign='center';c.fillText(String(id+1).padStart(2,'0'),360,180);
   for(let j=0;j<5;j++)for(const b of [-1,1]){
    c.beginPath();const sx=360+(130+j*40)*b;c.moveTo(sx,88);c.lineTo(sx+32*b,146);c.lineTo(sx,204);c.stroke()
   }
  });
  pad.rotation.x=-Math.PI/2;pad.material.opacity=.58;
  // Project a soft wash from the sign, with a tight occlusion strip at the wall.
  const pool=panel(0,.013,1.34,4.85,2.34,(c,w,h)=>{
   const edge=c.createLinearGradient(0,0,0,h);
   edge.addColorStop(0,'#070c1fef');edge.addColorStop(.13,'#070c1f77');edge.addColorStop(.32,'#070c1f00');
   c.fillStyle=edge;c.fillRect(0,0,w,h);
   c.scale(1,.54);
   for(const u of [.26,.74]){
    const g=c.createRadialGradient(w*u,126,0,w*u,126,182);
    g.addColorStop(0,tint+'72');g.addColorStop(1,tint+'00');
    c.fillStyle=g;c.fillRect(0,0,w,h*2)
   }
  });
  pool.rotation.x=-Math.PI/2;pool.material.depthWrite=false;
  // Overhead utility runs leave head height and travel paths unobstructed.
  const industrial=['jets','fan','core','cargo','grid','rack'].includes(kind);
  const sides=industrial?[-1.61,1.61]:[-1.88,1.88];
  for(const s of sides){
   if(industrial){
    const p=part('tube',s,2.38,2.45,.22,4.7,.22,metal);p.rotation.x=Math.PI/2;
    for(let j=0;j<5;j++){
     const clamp=part('tube',s,2.38,.53+j,.26,.095,.26,j%2?ink:color);clamp.rotation.x=Math.PI/2
    }
   }else{
    const lamp=box(s,2.43,1.79,.17,.035,2.59,color,true);
    box(s,2.49,1.79,.28,.069,2.69,ink);
    lamp.rotation.y=kind==='med'?0:.04*Math.sign(s);
   }
  }
  const trail=panel(0,.007,2.75,Math.min(5.4,rooms[id][3]-rooms[id][1]-.2),5,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h);
   g.addColorStop(0,tint+'77');g.addColorStop(.37,tint+'22');g.addColorStop(1,tint+'00');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   c.strokeStyle=tint;c.fillStyle=tint;c.lineWidth=5;
   if(['shield','core','wave','map','space'].includes(kind)){
    for(let j=0;j<3;j++){
     c.setLineDash(j===1?[12,7]:[]);c.beginPath();c.arc(w/2,h*.55,108+j*18,0,Math.PI*2);c.stroke()
    }
    c.setLineDash([]);c.fillRect(w/2-4,h*.55-25,8,50);c.fillRect(w/2-25,h*.55-4,50,8)
   }else if(kind==='med'){
    for(const side of [-1,1]){
     const cx=w/2+side*250;c.fillRect(cx-10,330,20,100);c.fillRect(cx-50,370,100,20)
    }
   }else if(kind==='plants'){
    for(let j=0;j<10;j++){c.beginPath();c.ellipse(360+Math.sin(j*2)*220,305+j*32,14,34,j,0,7);c.fill()}
   }else{
    for(const side of [-1,1]){
     const cx=w/2+side*218;
     c.fillRect(cx,222,6,h-222);
     for(let j=0;j<11;j++){
      c.beginPath();const y=240+j*39;c.moveTo(cx+side*12,y);c.lineTo(cx+side*68,y+25);c.lineTo(cx+side*68,y+42);c.lineTo(cx+side*12,y+17);c.fill()
     }
    }
   }
  });
  trail.rotation.x=-Math.PI/2;trail.material.opacity=.65;
  if(['med','core','space','plants'].includes(kind)){
   const halo=panel(0,1.19,.46,5.3,2.35,(c,w,h)=>{
    const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    g.addColorStop(0,tint+'55');g.addColorStop(1,tint+'00');c.fillStyle=g;c.fillRect(0,0,w,h)
   });
   halo.material.blending=THREE.AdditiveBlending;halo.material.depthWrite=false;
   moving.push(t=>halo.material.opacity=.38+.12*Math.sin(1.4*t))
  }
  function rotor(cx,cy,diam,rate){
   const hub=new THREE.Group();root.add(hub);hub.position.set(cx,cy,.27);
   arc(cx,cy,diam);arc(cx,cy,diam*.42,white);
   for(let j=0;j<9;j++){
    const r=j*Math.PI*2/9;
    box(Math.sin(r)*diam*.3,Math.cos(r)*diam*.3,0,diam*.13,diam*.34,.06,j%3?metal:color,false,hub).rotation.z=-r+.4
   }
   part('orb',cx,cy,.29,diam*.33,diam*.33,.22,ink);
   moving.push(t=>hub.rotation.z=t*rate)
  }
  function signal(cx,cy,w,h,mode,n){
   box(cx,cy,.25,w+.08,h+.08,.1,ink);
   panel(cx,cy,.31,w,h,(c,width,H)=>{
    c.fillStyle='#0d1925';c.fillRect(0,0,width,H);
    c.strokeStyle='#314054';c.lineWidth=2;
    for(let i=0;i<width;i+=36){c.strokeRect(i,0,36,H);c.strokeRect(0,i,width,36)}
    c.strokeStyle=tint;c.fillStyle=tint;c.lineWidth=6;
    if(mode==='map'){
     rooms.forEach((r,i)=>{const x=r[1]*10+32,y=r[2]*6+22;c.fillStyle=i===id?tint:'#637692';c.fillRect(x,y,(r[3]-r[1])*10-3,(r[4]-r[2])*6-3)});
    }else if(mode==='pulse'){
     c.beginPath();for(let i=0;i<width;i++){const u=i%245;c.lineTo(i,H*.52+(u<170?0:u<188?-30:u<203?85:u<216?-106:0))}c.stroke();
    }else if(mode==='space'){
     c.fillStyle='#ecfeff';for(let i=0;i<134;i++)c.fillRect((i*279.43)%width,(i*i*62.8)%H,2+i%3,2+i%3);
     c.beginPath();c.arc(523,H+92,261,0,7);const g=c.createRadialGradient(523,H+92,143,523,H+92,261);g.addColorStop(0,'#14152c');g.addColorStop(.94,'#3166ad');g.addColorStop(1,'#89edff');c.fillStyle=g;c.fill();c.stroke()
    }else{
     c.fillStyle='#303d59';c.beginPath();c.moveTo(0,H);c.lineTo(width*.43,H*.38);c.lineTo(width*.57,H*.38);c.lineTo(width,H);c.fill();
     for(let i=1;i<6;i++){const r=i*i*12;c.strokeRect(360-r,H*.44-r*.58,2*r,1.16*r)}
     c.fillStyle=tint;c.font='bold 46px Flight,ZenShip';c.fillText('REC   CAM 0'+n,16,H-20)
    }
   });
   const line=box(cx,cy,.323,w,.012,.01,color,true);moving.push(t=>line.position.y=cy+Math.sin(t*1.7+n)*h*.46)
  }
  if(kind==='fan'||kind==='jets'){
   if(kind==='fan')rotor(0,1.1,1.67,-.94);
   else for(let i=-1;i<=1;i++)rotor(i*1.37,1.1,1.13,i===0?1.74:-1.26);
   for(const s of [-1,1])for(let j=0;j<(kind==='jets'?1:3);j++){
    const pipe=part('tube',s*1.59,.6+j*.45,.26,kind==='fan'?.21:.095,1.1,.25,metal);
    if(kind==='fan')pipe.rotation.z=Math.PI/2;else pipe.position.set(s*2.16,1,.26)
   }
  }else if(kind==='core'){
   for(let j=-2;j<=2;j++){
    const cx=j*.79,h=1.85-Math.abs(j)*.28;
    part('tube',cx,1.04,.29,.43,h,.22,0x20747c);
    box(cx,1.04,.406,.086,h,.03,color,true);
    for(const s of [-1,1])part('tube',cx,1.04+h*.47*s,.27,.58,.17,.33,metal);
    const band=part('tube',cx,1,.32,.53,.083,.35,white,true);moving.push(t=>band.position.y=1.04+Math.tanh(1.7*Math.sin(t*2+j))*h*.35)
   }
  }else if(kind==='cams'){
   for(let j=0;j<6;j++)signal((j%3-1)*1.42,.63+Math.floor(j/3)*.93,1.27,.8,'cam',j+1)
  }else if(kind==='med'){
   box(-1.41,1.13,.31,1.12,.35,.14,color,true);box(-1.41,1.13,.31,.35,1.12,.14,color,true);
   signal(.72,1.15,2.63,1.22,'pulse',0)
  }else if(kind==='rack'){
   for(let j=-3;j<=3;j++){
    const cx=j*.58,h=1.15+(j%2===0?.29:0);
    part('tube',cx,.92,.28,.32,h,.29,white);
    part('tube',cx,.92,.3,.34,.22,.31,color,true);
    const top=new THREE.Mesh(new THREE.ConeGeometry(.16,.32,12),mat(color,false));top.position.set(cx,1.08+h/2,.28);root.add(top);
    box(cx,.29,.27,.44,.22,.26,ink)
   }
  }else if(kind==='cargo'){
   // Ribbed freight cases. Print the fasteners, manifests and straps in one pass.
   const loads=[[-1.45,.5,1.29,.67],[-1.53,1.136,1.13,.57],[-.29,.74,.96,1.15],
    [-.37,1.594,.78,.54],[.78,.423,1.14,.51],[.69,.955,.96,.526],[1.78,.773,.8,1.22]];
   for(const [n,[x,y,w,h]] of loads.entries()){
    const z=.327+.024*(n%3);
    prop(n%2?'cargo_A':'cargo_B_packed',x,y,z,w,h,.31);
    const lid=panel(x,y,z+.158,w*.68,h*.64,(c,W,H)=>{
     c.scale(W/360,H/300);
     c.fillStyle=['#ad5424','#ec9745','#335673','#617785','#d79e57','#e2732c','#264864'][n];
     c.fillRect(0,0,360,300);
     for(let k=0;k<6;k++){
      c.fillStyle='#00052144';c.fillRect(22+k*55,28,38,244);
      c.fillStyle='#fff7db55';c.fillRect(22+k*55,268,38,5)
     }
     for(const v of [0,278]){
      c.fillStyle='#182336';c.fillRect(0,v,360,22);
      c.fillStyle='#9eb2c1';c.fillRect(0,v+2,360,3)
     }
     for(const u of [34,295]){
      c.fillStyle='#141921';c.fillRect(u,0,31,300);
      c.fillStyle='#596172';c.fillRect(u+5,0,5,300);
      for(const v of [32,225]){
       c.fillStyle='#192535';c.fillRect(u-10,v,51,42);
       c.fillStyle='#c1cbd0';c.fillRect(u-4,v+4,39,13);
       c.fillStyle='#ffb639';c.fillRect(u+4,v+23,22,8)
      }
     }
     c.fillStyle='#fff2cd';c.fillRect(84,51,137,92);
     c.fillStyle='#172036';c.font='900 43px Flight,ZenShip';c.fillText('S–0'+(n+1),91,98);
     for(let j=0;j<24;j++)c.fillRect(94+j*5,106,1+(j*n+3*j)%4,26);
     c.fillStyle='#ffe5af';c.font='bold 28px Flight,ZenShip';c.fillText(n%2?'DRY':'LIFT',195,246)
    });
    lid.material.transparent=false
   }
  }else if(kind==='plants'){
   // Fold a tapered blade along its midrib. Bend the tip forward as it opens.
   const blade=new THREE.BufferGeometry(),vertices=[],faces=[],tones=[];
   for(let k=0;k<=10;k++){
    const t=k/10,r=Math.pow(Math.sin(t*Math.PI),.74)*(.19-.07*t);
    for(const side of [-1,0,1]){
     vertices.push(side*r+.08*t*t,t-.15*t**5,.21*t*t-.38*r*Math.abs(side));
     const v=(.65+.65*t)*(side===1?.72:1);tones.push(v,v,v)
    }
    for(let j=k*3;j<k*3+2&&k<10;j++)faces.push(j,j+1,j+3,j+1,j+4,j+3)
   }
   blade.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
   blade.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
   blade.setIndex(faces);blade.computeVertexNormals();
   const canopy=new THREE.InstancedMesh(blade,new THREE.MeshLambertMaterial({vertexColors:true,emissive:0x073521,side:THREE.DoubleSide}),45);
   const sprout=new THREE.Object3D(),pigment=new THREE.Color();
   root.add(canopy);canopy.frustumCulled=false;
   const stems=[];
   box(0,.36,.32,4.03,.41,.38,ink);
   for(let j=0;j<5;j++){
    const x=(j-2)*.79;
    box(x,.375,.44,.759,.33,.182,white);
    box(x,.425,.536,.34,.094,.015,metal);
    box(x-.094,.425,.548,.105,.035,.016,color,true);
    part('tube',x,.563,.36,.49,.095,.37,metal);
    for(let k=0;k<9;k++){
     const i=j*9+k;
     const h=(1.39-.083*k)*(.84+.19*Math.cos(i*3.8));
     stems.push([x,.56,.32+.019*k,h,Math.sin(i*4.3)*(.14+.112*k)]);
     canopy.setColorAt(i,pigment.setHex([0x98d943,0x34b679,0x009c76,0xbee85c,0x209353][(i+j*2)%5]))
    }
   }
   moving.push(t=>{
    for(let i=0;i<stems.length;i++){
     const [x,y,z,h,tilt]=stems[i];
     sprout.position.set(x,y,z);sprout.scale.set(1.14,h,1);
     sprout.rotation.set(.04,.47*Math.sin(i),tilt+.046*Math.sin(1.53*t+i*.63));
     sprout.updateMatrix();canopy.setMatrixAt(i,sprout.matrix)
    }
    canopy.instanceMatrix.needsUpdate=true
   });
   box(0,1.96,.37,4,.062,.23,color,true)
  }else if(kind==='grid'){
   for(let j=-3;j<=3;j++){
    const cx=j*.58;
    box(cx,1.1,.27,.45,1.54,.13,metal);box(cx,1.1,.34,.26,1.22,.02,ink);
    box(cx,j%3?1.47:.75,.38,.39,.23,.12,j%3?color:0xff5a43,true)
   }
  }else if(kind==='wave'){
   for(let j=-14;j<=14;j++){
    const bar=box(j*.139,1.04,.27,.084,1,.08,j%4?color:white,true);
    moving.push(t=>bar.scale.y=.13+Math.abs(Math.cos(t*2-j*.39)*Math.sin(t+j*.71))*1.54)
   }
  }else if(kind==='shield'){
   for(let j=-2;j<=2;j++)for(let k=0;k<2;k++){
    const cx=j*.75,y=.59+k*.82+.18*(j%2===0);
    const tile=part('hex',cx,y,.29,.84,.11,.84,color,true);tile.rotation.x=Math.PI/2;
    const face=part('hex',cx,y,.35,.73,.085,.73,metal);face.rotation.x=Math.PI/2;
    moving.push(t=>face.scale.x=face.scale.z=.66+.09*Math.sin(2*t+j+k))
   }
  }else signal(0,1.09,4.09,1.72,kind,0)
  // The hardware has its own cycle: a hold at the indexed position, fast
  // transfer, and a longer deceleration. Nothing solid projects into the aisle.
  function drive(t,rate,offset=0){
   // Hold at both stops, reverse continuously instead of resetting the mesh.
   const pos=(t*rate+offset)%2;
   const u=Math.min(1,Math.max(0,((1-Math.abs(1-pos))-.105)/.79));
   return TWEEN.Easing.Sinusoidal.InOut(u)
  }
  function orbit(cx,cy,cz,w,h,tilt,c){
   const rim=part('ring',cx,cy,cz,w,h,.48,c,true);
   rim.rotation.z=tilt;return rim
  }
  function loom(points,d,c,lit=false){
   const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
   root.add(new THREE.Mesh(new THREE.TubeGeometry(curve,20,d,6,false),mat(c,lit)))
  }
  // A single batch of illuminated rivets on the mechanical housings.
  const studs=[];
  for(const side of [-1,1]){
   for(const y of [.23,1.95])for(const dx of [0,.105])studs.push([side*(2.12+dx),y,.36]);
   if(industrial){
    loom([[side*2.08,2.72,1.6],[side*1.84,2.45,1.22],[side*2.17,2.4,.53],[side*2.14,1.55,.4]],.048,ink);
    box(side*2.13,1.49,.41,.21,.27,.16,metal);
    box(side*2.13,1.46,.5,.15,.08,.022,color,true)
   }
  }
  if(kind==='core'&&stage?.anchors){
   if(stage.code==='FROST'){
    for(let i=-2;i<=2;i++){
     const shard=new THREE.Mesh(new THREE.OctahedronGeometry(1),mat(i%2?0x5ec9ff:0xd8ffff,false));
     shard.position.set(i*.7,1.12,.61);shard.scale.set(.34,.89-Math.abs(i)*.16,.29);
     root.add(shard);moving.push(t=>{shard.rotation.y=t*.68+i;shard.position.y=1.12+.094*Math.sin(t*1.7+i)})
    }
    orbit(0,1.1,.93,3.66,1.04,-.18,0xf5ffff)
   }else{
    for(let j=-1;j<=1;j++){
     const X=j*1.27;
     part('hex',X,.49,.64,.95,.64,.87,ink);
     const molten=part('tube',X,1.05,.62,.54,1.53,.55,0xff8124,true);
     const ram=part('hex',X,1.72,.63,.91,.72,.87,metal);
     part('hex',X,1.94,.63,1.01,.14,.96,ink);
     for(let k=0;k<3;k++)box(X,.38+.102*k,1.06,.39,.032,.02,0xffb94e,true);
     moving.push(t=>{const h=drive(t+j*.49,.48);ram.position.y=1.69-.46*h;molten.scale.y=1.35-.52*h})
    }
   }
  }else if(kind==='core'){
   const heart=part('orb',0,1.12,.66,.73,.73,.58,0xe9fffc,true);
   const lens=part('ring',0,1.12,.67,1.03,1.03,1,ink);
   for(const side of [-1,1]){
    const arc=orbit(0,1.12,.71,1.66,.66,side*.77,color);
    moving.push(t=>arc.rotation.z=side*(.64+drive(t,.28)*Math.PI))
   }
   for(let j=0;j<18;j++)studs.push([.52*Math.sin(j*Math.PI/9),1.12+.52*Math.cos(j*Math.PI/9),.76]);
   moving.push(t=>{const f=Math.pow(Math.max(0,Math.sin(2.18*t)),4);heart.scale.setScalar(.59+.16*f);lens.scale.x=lens.scale.y=1+.1*f})
  }else if(kind==='space'||kind==='map'){
   const map=kind==='map',x=map?-1.12:-1,y=1.26;
   const planet=part('orb',x,y,.68,.96,.96,.83,map?0x7346ad:0x2377bf);
   orbit(x,y,.71,1.02,1.02,0,white);
   orbit(x,y,.98,1.96,.54,-.4,color);
   const tiny=part('orb',x,y,.86,.18,.18,.18,0xffb649,true);
   const meridian=orbit(x,y,.97,.42,.94,.22,color);
   moving.push(t=>{
    const a=t*.82;
    tiny.position.set(x+.9*Math.cos(a),y+.31*Math.sin(a)-.39*Math.cos(a),.99+.16*Math.sin(a));
    meridian.scale.x=.035+.86*Math.abs(Math.sin(a*.55));
    planet.position.y=y+.018*Math.sin(t*1.6)
   })
  }else if(kind==='shield'){
   // Project four bevelled plates on either side of the physical terminal.
   for(const side of [-1,1]){
    const cx=side*1.41;
    const badge=new THREE.Shape();
    badge.moveTo(0,.66);badge.lineTo(.51,.44);badge.lineTo(.45,-.18);
    badge.quadraticCurveTo(.4,-.45,0,-.7);badge.quadraticCurveTo(-.4,-.45,-.45,-.18);
    badge.lineTo(-.51,.44);badge.closePath();
    const shell=new THREE.ExtrudeGeometry(badge,{depth:.05,bevelSize:.048,bevelThickness:.052,bevelSegments:2});
    const field=new THREE.Group();root.add(field);field.position.set(cx,1.14,.56);
    for(const [c,size,depth] of [[ink,1.08,0],[color,1,.08],[0x352450,.86,.16]]){
     const tile=new THREE.Mesh(shell,mat(c,c===color));tile.scale.setScalar(size);tile.position.z=depth;field.add(tile)
    }
    for(const x of [-1,1])for(const y of [-1,1]){
     const plate=part('box',x*.124,.08+y*.124,.31,.196,.196,.035,x===y?color:white,true,field);
     moving.push(t=>{const a=drive(t,.31,x*y>0?0:.08);plate.position.z=.31+.075*Math.sin(a*Math.PI);plate.rotation.z=a*Math.PI*.5})
    }
    moving.push(t=>{field.position.y=1.17+.047*Math.sin(t*1.51);field.rotation.y=side*.14*Math.sin(t)})
   }
  }else if(kind==='med'){
   // Recessed diagnostic cradle with luminous guide rails and a folded service cable.
   box(-1.41,1.13,.258,1.47,1.52,.09,white);
   box(-1.41,1.13,.312,1.32,1.38,.03,0x18505d);
   for(const y of [.32,1.958]){
    box(.7,y,.48,2.8,.142,.43,white);
    box(.7,y,.704,2.11,.066,.032,ink);
    box(.7,y,.723,1.55,.035,.01,color,true)
   }
   for(const x of [-.56,1.98]){
    part('tube',x,1.14,.55,.102,1.54,.102,metal);
    part('tube',x,1.14,.58,.067,1.38,.067,white,true)
   }
   loom([[-1.99,.55,.4],[-1.92,.21,.53],[-1.41,.166,.52],[-1.1,.34,.4]],.035,ink);
   // Independent pair of coiled diagnostic traces.
   for(const side of [-1,1]){
    const points=[];
    for(let k=0;k<=32;k++){
     const phase=k*Math.PI/8;
     points.push([.7+Math.sin(phase)*.32*side,.42+1.43*k/32,.56+Math.cos(phase)*.16*side])
    }
    loom(points,.029,side>0?0x73c6ff:0xffffff,true)
   }
   const head=box(.7,1.2,.82,1.13,.055,.08,color,true);
   moving.push(t=>head.position.y=.4+1.51*drive(t,.31))
  }else if(kind==='plants'){
   for(const side of [-1,1]){
    const vine=[];
    for(let k=0;k<11;k++)vine.push([side*(1.64+.17*Math.sin(k*.86)),2.41-k*.126,.44+.05*Math.sin(.7*k)]);
    loom(vine,.022,0x46b77e);
    for(let j=0;j<5;j++){
     const [x,y,z]=vine[j*2+2];
     const leaf=part('orb',x+.116*side,y,z,.39,.18,.14,j%2?0x9ae773:0x43c595);
     leaf.rotation.z=side*(j%2?.56:-.6);
     if(j%2)part('orb',x-.075*side,y-.12,z+.05,.165,.2,.175,0xff9847)
    }
   }
   const mist=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({color:0xe6ffba,size:.034,transparent:true,opacity:.8,depthWrite:false}));
   const dust=new THREE.BufferAttribute(new Float32Array(72),3);
   mist.geometry.setAttribute('position',dust);root.add(mist);mist.frustumCulled=false;
   moving.push(t=>{for(let k=0;k<24;k++)dust.setXYZ(k,-1.96+.167*k+.095*Math.sin(t+k),.61+((k*.781+t*.21)%1.45),.59);dust.needsUpdate=true})
  }else if(kind==='cargo'){
   box(0,2.58,.78,4.14,.09,.14,ink);
   const cart=new THREE.Group();root.add(cart);
   box(0,2.47,.79,.72,.21,.24,0xffa33e,false,cart);
   for(const side of [-1,1])box(side*.2,2.45,.93,.12,.09,.024,ink,false,cart);
   box(0,2.19,.8,.09,.45,.1,metal,false,cart);
   box(0,1.98,.8,.39,.105,.16,color,true,cart);
   const scan=box(0,1.16,.69,.027,1.52,.024,0xffcf73,true,cart);
   moving.push(t=>{cart.position.x=-1.7+3.4*drive(t,.17);scan.visible=Math.abs(cart.position.x)<1.67})
  }else if(kind==='grid'){
   for(let k=0;k<4;k++){
    const a=-1.76+k*.56,b=.06+k*.56;
    loom([[a,.67,.41],[a+.08,.42,.62],[(a+b)/2,.21+k*.048,.72],[b,.53,.64],[b,.94,.42]],.044,[0xff4f52,0x729bff,0xffb449,0x46cb92][k]);
    part('tube',a,.67,.41,.17,.24,.17,ink)
   }
  }else if(kind==='cams'||kind==='wave'){
   const scope=new THREE.Group();root.add(scope);scope.position.set(-1.65,2.07,.8);
   box(-1.65,2.34,.81,.15,.59,.14,ink);
   box(0,0,0,.55,.37,.6,white,false,scope);
   part('tube',0,0,.37,.33,.25,.33,ink,false,scope).rotation.x=Math.PI/2;
   part('orb',0,.01,.48,.17,.17,.1,color,true,scope);
   part('orb',.21,.1,.31,.052,.052,.052,0xff4054,true,scope);
   moving.push(t=>{scope.rotation.y=.87*Math.tanh(2.6*Math.sin(t*.85));scope.rotation.x=.22+.07*Math.sin(t-.4)})
  }else if(kind==='rack'){
   const arm=box(0,.45,.6,4.15,.065,.12,ink);
   const light=box(0,.44,.685,.24,.06,.04,color,true);
   moving.push(t=>{light.position.x=-1.75+3.5*drive(t,.25);arm.position.y=.45+.01*Math.sin(t*2)})
  }else if(kind==='jets'||kind==='fan'){
   for(const side of [-1,1]){
    const tube=part('tube',1.26*side,2.33,2,.068,3.7,.068,color,true);
    tube.rotation.x=Math.PI/2;
    const band=part('tube',1.26*side,2.33,2,.124,.28,.124,white,true);
    band.rotation.x=Math.PI/2;
    moving.push(t=>band.position.z=.5+3.2*drive(t,.46,side<0?.18:0))
   }
  }
  // A different silhouette at each station. The aisle-side signs and task hitboxes stay clear.
  if(kind==='space'||kind==='map'){
   const vehicle=prop(kind==='space'?'spaceCraft5':'basemodule_E',1.17,.95,.64,1.24,.61,.64);
   vehicle.rotation.x=.41;
   moving.push(t=>{vehicle.position.y=1+.057*Math.sin(t*1.6);vehicle.rotation.y=.43*Math.sin(t*.55)})
  }else if(kind==='wave'){
   const antenna=prop('satelliteDish',.92,1.14,.69,1.47,1.23,.58);
   moving.push(t=>antenna.rotation.y=.46*Math.sin(t*.85))
  }else if(kind==='core'){
   const unit=prop(stage===STAGES.forge?'drill_structure':'drill_structure_drill_module',0,1.02,.57,1.21,1.52,.49);
   moving.push(t=>unit.position.y=1.055+.074*Math.sin(t*1.8))
  }else if(kind==='shield'){
   const brace=prop('portal',0,1.11,.54,1.95,1.82,.33);
   moving.push(t=>brace.rotation.z=.12*Math.sin(t))
  }else if(kind==='cams'){
   prop('roofmodule_solarpanels',0,.195,.52,2.53,.27,.47)
  }else if(kind==='cargo'){
   prop('cargo_A_stacked',1.44,.46,.61,1.16,.88,.5)
  }else if(kind==='rack'){
   prop('containers_B',0,.209,.508,3.72,.26,.38)
  }else if(kind==='grid'){
   prop('solarpanel',0,1.884,.42,2.76,.269,.24)
  }
  for(const side of [-1,1]){
   if(kind==='fan'||kind==='jets')prop('pipeSplit',side*1.99,1.11,.37,.4,1.66,.32);
   if(kind==='fan')prop('metalStructureCross',side*1.43,1.09,.32,.54,1.68,.27);
   if(kind==='med')prop('barrelLarge',side*1.78,.31,.45,.54,.53,.43);
   if(kind==='plants')prop('rocksOre',side*1.19,.32,.52,1.58,.44,.46)
  }
  const batch=new THREE.InstancedMesh(geo.orb,mat(white,true),studs.length);
  const tmp=new THREE.Object3D();tmp.scale.setScalar(.046);
  studs.forEach(([x,y,z],i)=>{tmp.position.set(x,y,z);tmp.updateMatrix();batch.setMatrixAt(i,tmp.matrix)});
  root.add(batch)
 }
 return {views,colors,signal,tick(camera,t,off,cams,me,route){
  signal.update(me,route,t,cams);
  for(const {root,moving} of zones){
   root.visible=cams||root.position.distanceToSquared(camera)<340;
   if(root.visible)for(const update of moving)update(off?0:t)
  }
 }}
}

// Per-room batches share materials and geometry. Wall kits stay within the
// player's collision margin. Open spans instead get a two-sided gateway.
function buildInteriors(scene,rooms,layout,cell,gates,stage){
 const geo={box:new THREE.BoxGeometry(),tube:new THREE.CylinderGeometry(.5,.5,1,10),leaf:new THREE.OctahedronGeometry(.5)};
 const paint=[new THREE.MeshLambertMaterial(),new THREE.MeshBasicMaterial()];
 const dark=0x171d2b,iron=0x41495c,porcelain=0xcedde4;
 const temp=new THREE.Object3D(),color=new THREE.Color(),zones=[];
 const shade=document.createElement('canvas');shade.width=2;shade.height=64;
 const ctx=shade.getContext('2d'),gradient=ctx.createLinearGradient(0,0,0,64);
 gradient.addColorStop(0,'#040a1acc');gradient.addColorStop(.34,'#05081961');gradient.addColorStop(1,'#05091b00');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,2,64);
 const shadowMaterial=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(shade),transparent:true,depthWrite:false});
 geo.shade=new THREE.PlaneGeometry(1,1);
 rooms.forEach(([room,L,T,R,B],id)=>{
  const [hx,hz,,accent,name,kind]=layout[id]||[32,2,0,0x6feafb,'OBSERVATORY','deck'];
  const cx=(L+R)/2,cz=(B+T)/2;
  const root=new THREE.Group(),batches=new Map(),moving=[];
  root.position.set(cx,0,cz);scene.add(root);zones.push({root,moving});
  let x,z,a;
  function piece(mesh,u,y,v,w,h,d,tint,lit=false,roll=0,pitch=0){
   const key=mesh+Number(lit);
   if(!batches.has(key))batches.set(key,{mesh,lit,items:[]});
   temp.position.set(x-cx+Math.cos(a)*u+Math.sin(a)*v,y,z-cz+Math.cos(a)*v-Math.sin(a)*u);
   temp.rotation.set(pitch,a,roll,'YXZ');temp.scale.set(w,h,d);temp.updateMatrix();
   batches.get(key).items.push([temp.matrix.clone(),tint])
  }
  const box=(...args)=>piece('box',...args),tube=(...args)=>piece('tube',...args);
  function portal(width){
   gates.push({width,x,z,a,sin:Math.sin(a),cos:Math.cos(a)});
   box(0,2.33,0,width,.47,.35,dark);
   box(0,.016,0,width,.017,.35,dark);
   for(const b of [-1,1]){
    const u=b*(width/2-.065);
    box(u,1.1,0,.13,2.2,.4,dark);
    box(u,1.05,0,.067,1.96,.42,accent,true);
    box(u-b*.2,2.02,0,.61,.14,.32,iron,false,b*.82);
    box(0,.029,.12*b,width,.01,.044,accent,true)
   }
   const c=document.createElement('canvas');c.width=512;c.height=80;
   const texture=signTexture(c,p=>{
   p.fillStyle='#'+accent.toString(16).padStart(6,'0');p.fillRect(0,0,512,80);
   p.fillStyle='#111622';p.font='italic 1000 48px Flight,ZenShip';p.fillText(String(id+1).padStart(2,'0')+'  '+name,14,57,330);
   p.textAlign='right';p.font='900 25px ZenShip,sans-serif';p.fillText(room,493,52,134);
   });
   const sign=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(2.36,width-.13),.35),new THREE.MeshBasicMaterial({map:texture}));
   sign.rotation.y=a+Math.PI;sign.position.set(x-cx-.18*Math.sin(a),2.33,z-cz-.18*Math.cos(a));root.add(sign)
  }
  function wall(j){
   piece('shade',0,.009,.49,1,.98,1,0xffffff,false,0,-Math.PI/2);
   box(0,2.45,.27,1,.29,.63,dark);
   box(0,2.283,.46,.99,.046,.042,accent,true);
   box(0,.19,.116,1,.38,.1,iron);
   box(0,.25,.176,.98,.036,.032,accent,true);
   if(j%4===0){
    box(0,1.21,.15,.28,2.39,.19,dark);
    box(0,1.22,.246,.18,1.46,.036,iron);
    box(0,2.28,.51,.22,.16,1.04,dark,false,0,-.56);
    for(let k=0;k<3;k++)box(0,.63+k*.09,.27,.152,.042,.018,accent,true,.32);
    return
   }
   if(kind==='jets'||kind==='fan'||kind==='grid'){
    for(let k=0;k<3;k++){
     const vertical=kind==='jets',d=kind==='grid'?.099:.232;
     const u=vertical?-.28+k*.28:0,y=vertical?1.32:.94+k*.33;
     tube(u,y,.148,d,vertical?1.88:1.01,d,k===1?accent:iron,false,vertical?0:Math.PI/2);
     tube(u,y,.148,d+.04,.13,d+.04,dark,false,vertical?0:Math.PI/2)
    }
    if(kind==='grid')for(let k=0;k<4;k++)box(-.32+.21*k,.61,.21,.13,.28,.1,k===1?accent:dark)
   }else if(kind==='plants'){
    box(0,.69,.117,.94,.49,.23,porcelain);
    box(0,.93,.153,.99,.105,.25,dark);
    box(0,2.16,.27,.77,.05,.22,0xbbffb0,true);
    for(let k=0;k<8;k++){
     const h=.37+.72*Math.abs(Math.cos(3.8*j+k*1.36));
     piece('leaf',-.4+.112*k,.87+h/2,.157,.24,h,.192,[0x167f71,0x56ce78,0xaddc63][k%3],false,Math.sin(k+j)*.55)
    }
   }else if(kind==='core'||kind==='rack'){
    const rack=kind==='rack';
    for(const side of [-1,1]){
     const u=side*.217;
     tube(u,1.29,.123,.31,1.54,.269,rack?iron:0x266e86);
     for(const y of [.61,1.96])tube(u,y,.119,.36,.18,.31,dark);
     if(rack)piece('leaf',u,1.85,.15,.36,.71,.23,accent);
     box(u,1.27,.255,rack?.11:.062,rack?.19:1.14,.02,accent,true)
    }
   }else if(kind==='cargo'){
    const n=1+(j*5+id)%3;
    for(let k=0;k<n;k++){
     const y=.65+.58*k;
     box(0,y,.141,.93,.56,.179,k%2?0x96623c:0xd28d49);
     for(const s of [-1,1])box(s*.313,y,.235,.06,.56,.021,dark);
     box(-.12,y+.046,.241,.21,.14,.026,porcelain);
     box(-.12,y+.06,.26,.15,.038,.01,iron)
    }
   }else if(kind==='med'){
    box(0,1.25,.144,.92,1.61,.15,porcelain);
    box(.32,1.21,.229,.047,.4,.034,iron);
    box(0,1.79,.226,.92,.09,.034,0x18b397);
    if(j%2)for(let k=0;k<2;k++)box(-.06,1.39,.228,k?.1:.34,k?.34:.1,.03,0x148978);
    else for(let k=0;k<4;k++)box(-.1,.78+k*.076,.238,.34,.033,.027,iron)
   }else if(kind==='shield'){
    for(let k=0;k<3;k++){
     const y=.67+k*.57;
     piece('leaf',0,y,.134,.81,.6,.29,dark);
     piece('leaf',0,y,.175,.55,.43,.24,k===j%3?accent:iron,k===j%3)
    }
   }else{
    const wide=kind==='space'||kind==='deck';
    box(0,1.35,.114,.97,wide?1.56:1.33,.11,dark);
    if(wide){
     box(0,1.35,.18,.86,1.43,.037,0x0b1737,true);
     for(let k=0;k<9;k++)box(.36*Math.sin(k*78+j),1.36+.61*Math.cos(k*39+j*3),.21,.022,.022,.02,k%2?accent:porcelain,true);
     if(j%3===1)tube(.051,1.43,.219,.44,.036,.44,kind==='space'?0x4877ad:0xff8667,true,0,Math.PI/2)
    }else if(kind==='cams'){
     for(let k=0;k<2;k++){
      box(0,1.041+.61*k,.183,.82,.48,.044,0x2d435c,true);
      box(-.3,1.18+.61*k,.214,.088,.043,.018,j%3?accent:0xff504c,true);
      box(.22,.87+.61*k,.214,.23,.02,.018,porcelain,true)
     }
    }else for(let k=0;k<7;k++){
     box(0,.82+k*.17,.184,.85,.131,.071,iron);
     box(-.36,.82+k*.17,.226,.052,.062,.022,accent,true);
     box(.14,.82+k*.17,.229,kind==='wave'?.19+.27*Math.abs(Math.sin(k*12+j)):.24,.031,.026,k===j%7?accent:dark,true)
    }
    box(0,.59,.145,.95,.132,.26,iron)
   }
  }
  for(let side=0;side<4;side++){
   a=side*Math.PI/2;
   const count=side%2?B-T:R-L;
   function place(j){
    x=[L+j,L,R-j,R][side];z=[T,B-j,B,T+j][side]
   }
   function isDoor(j){place(j+.5);return cell(x-.5*Math.sin(a),z-.5*Math.cos(a))}
   for(let j=0;j<count;j++){
    if(isDoor(j)){
     let end=j+1;while(end<count&&isDoor(end))end++;
     place((j+end)/2);portal(end-j);j=end-1;continue
    }
    if((!id&&side===0)||Math.hypot(hx-x,hz-z)<2.74)continue;
    wall(j)
   }
  }
  // Frost uses insulated triangular ribs. Forge uses staggered overhead extraction runs.
  if(stage?.anchors){
   const cold=stage.code==='FROST';
   x=cx;z=cz;a=0;
   for(const side of [-1,1]){
    const half=(R-L)/2;
    if(cold){
     for(let j=T+1;j<B;j+=2.4){
      box(side*(half-.65),2.31,j-cz,1.43,.12,.19,0xadcada,false,side*.39);
      box(side*(half-.65),2.218,j-cz,1.11,.03,.09,0x86e7ff,true,side*.39)
     }
     box(side*(half-1.24),2.48,0,.17,.16,B-T,0x244570);
     box(side*(half-1.24),2.386,0,.056,.03,B-T,0x83ddff,true)
    }else{
     for(let j=0;j<3;j++){
      const d=side*(half-.54-.28*j);
      tube(d,2.39,0,.23,B-T,.23,j===1?0xdf4e20:0x654643,false,0,Math.PI/2);
      for(let k=T+1;k<B;k+=2.4)tube(d,2.39,k-cz,.264,.12,.264,0x1e1621,false,0,Math.PI/2)
     }
     for(let j=T+1;j<B;j+=2.4){
      box(side*(half-.84),2.2,j-cz,1.6,.12,.25,0x211924);
      box(side*(half-.84),2.13,j-cz,.9,.025,.1,0xff8738,true)
     }
    }
   }
  }
  // A suspended segmented beacon marks the central meeting point from every entry.
  if(!id){
   const halo=new THREE.InstancedMesh(geo.box,paint[1],28);root.add(halo);
   for(let i=0;i<28;i++){
    const angle=i*Math.PI/14;
    temp.position.set(1.51*Math.sin(angle),2.27,1.51*Math.cos(angle));
    temp.rotation.set(0,angle,0);temp.scale.set(.286,.075,.08);temp.updateMatrix();
    halo.setMatrixAt(i,temp.matrix);halo.setColorAt(i,color.setHex(i%7===0?0xff5543:0x90ebff))
   }
   moving.push(t=>halo.rotation.y=t*.16);
   x=cx;z=cz;a=0;
   for(const y of [.08,.58,.69])tube(0,y,0,2.11,.074,2.11,y===.58?0xff5147:dark,y===.58)
  }
  // Window frames, equipment and lights share the existing room batches.
  const well=deckWindows[id];
  if(well){
   const [X,Z,w,d]=well;
   x=X;z=Z;a=0;
   box(0,-3.08,0,w,.16,d,dark);
   for(const s of [-1,1]){
    box(s*w/2,-1.5,0,.08,3,d,dark);
    box(0,-1.5,s*d/2,w,3,.08,dark);
    for(const h of [-.16,-.85,-1.63,-2.47]){
     box(s*(w/2-.06),h,0,.08,.085,d,accent,true);
     box(0,h,s*(d/2-.06),w,.085,.08,accent,true)
    }
    box(s*w/2,.012,0,.18,.04,d+.18,iron);
    box(0,.012,s*d/2,w,.04,.18,iron);
    for(let i=0;i<w;i++){
     box(i-w/2+.5,.036,s*d/2,.68,.01,.038,accent,true)
    }
   }
   // Reinforced glass seams sit below the luminous route markings.
   for(let j=1;j<d;j++){
    box(0,.002,j-d/2,w,.004,.024,iron);
    for(const s of [-1,1])box(s*(w/2-.17),.009,j-d/2,.29,.022,.09,dark)
   }
   for(let j=1;j<w;j++)box(j-w/2,.002,0,.018,.005,d,iron);
   const pane=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({
    color:accent,transparent:true,opacity:.092,depthWrite:false
   }));
   pane.position.set(X-cx,0,Z-cz);pane.rotation.x=-Math.PI/2;root.add(pane);
   const local=(shape,u,y,v,material)=>{
    const m=new THREE.Mesh(shape,material);
    m.position.set(X-cx+u,y,Z-cz+v);root.add(m);return m
   };
   const bright=c=>new THREE.MeshBasicMaterial({color:c});
   if(kind==='core'){
    // A rotor turns inside a stationary stack of induction coils.
    for(let i=0;i<6;i++){
     tube(0,-2.83+i*.43,0,3.42,.19,3.42,iron);
     tube(0,-2.72+i*.43,0,3.34,.054,3.34,accent,true)
    }
    tube(0,-.49,0,2.98,.15,2.98,dark);
    const rotor=new THREE.InstancedMesh(geo.box,paint[0],16);
    for(let i=0;i<16;i++){
     const r=i*Math.PI/8;
     temp.position.set(.97*Math.sin(r),0,.97*Math.cos(r));
     temp.rotation.set(.19,r+.32,.24,'YXZ');temp.scale.set(.29,.09,.99);temp.updateMatrix();
     rotor.setMatrixAt(i,temp.matrix);rotor.setColorAt(i,color.setHex(i%4?0x5e839a:porcelain))
    }
    root.add(rotor);rotor.position.set(X-cx,-.29,Z-cz);
    tube(0,-.28,0,1.18,.23,1.18,iron);
    tube(0,-.152,0,.92,.045,.92,accent,true);
    tube(0,-.12,0,.74,.04,.74,dark);
    const cap=local(new THREE.SphereGeometry(.25,16,10),0,-.23,0,bright(0xbbfffe));
    moving.push(t=>{rotor.rotation.y=-.83*t;cap.scale.y=.71+.14*Math.sin(t*3)});
    for(let i=0;i<12;i++){
     a=i*Math.PI/6;
     box(0,2.36,1.67,.83,.23,.36,iron);
     box(0,2.23,1.67,.69,.03,.13,accent,true)
    }
   }else if(kind==='cargo'){
    for(let i=0;i<14;i++){
     const v=-2.78+i*.43;
     piece('tube',0,-1.25,v,.34,2.56,.34,iron,false,Math.PI/2);
     box(0,-1.04,v,2.68,.055,.39,0x242b37)
    }
    // Recycle packages only under the opaque end covers.
    const freight=new THREE.InstancedMesh(geo.box,paint[0],21);
    root.add(freight);freight.position.set(X-cx,0,Z-cz);
    freight.frustumCulled=false;
    moving.push(t=>{
     let i=0;
     function slab(u,y,v,W,H,D,tint){
      temp.position.set(u,y,v);temp.rotation.set(0,0,0);temp.scale.set(W,H,D);temp.updateMatrix();
      freight.setMatrixAt(i,temp.matrix);if(!freight.userData.painted)freight.setColorAt(i,color.setHex(tint));i++
     }
     for(let k=0;k<3;k++){
      const v=(t*.74+k*3)%9-4.5;
      slab(0,-.69,v,1.86,.62,1.46,[0xeb6419,0x4285a0,0xe1a139][k]);
      for(const s of [-1,1]){
       slab(.56*s,-.68,v,.132,.66,1.5,dark);
       slab(0,-.68,v+.72*s,1.92,.68,.065,iron)
      }
      slab(.08,-.37,v,.54,.03,.38,porcelain);
      slab(.08,-.35,v,.39,.02,.12,dark)
     }
     freight.userData.painted=true;freight.instanceMatrix.needsUpdate=true
    });
    for(const s of [-1,1]){
     box(s*1.28,.014,0,.12,.04,d,dark);
     for(let i=-5;i<=5;i++)box(s*1.28,.038,i*.5,.065,.01,.26,accent,true);
     box(s*1.28,2.41,0,.18,.24,d,iron);
     box(s*1.28,2.28,0,.075,.03,d,accent,true)
    }
   }else if(kind==='plants'){
    for(let i=0;i<9;i++){
     const u=i%3-1,v=Math.floor(i/3)-1;
     tube(u,-1.64,v,.79,2,.79,iron);
     tube(u,-.66,v,.81,.085,.81,accent,true);
     for(let j=0;j<6;j++){
      const r=j*Math.PI/3+i;
      piece('leaf',u+.21*Math.sin(r),-.48,v+.21*Math.cos(r),.35,.7,.32,
       [0x25bc83,0x4cd973,0x0c927a][j%3],false,-Math.sin(r),Math.cos(r))
     }
     tube(u,-.28,v,.14,.31,.14,i%3===1?0xff9061:0xffec86,true)
    }
    for(const s of [-1,1])for(let j=-2;j<=2;j++){
     box(j,2.42,s*1.2,.95,.24,.42,iron);
     piece('leaf',j,2.31,s*.97,.76,.43,.51,0x34b87c,false,j*.19);
     box(j,2.28,s*.94,.82,.05,.07,accent,true)
    }
    const motes=new THREE.InstancedMesh(geo.leaf,bright(0xcaff94),28);
    root.add(motes);motes.position.set(X-cx,0,Z-cz);motes.frustumCulled=false;
    moving.push(t=>{
     for(let i=0;i<28;i++){
      const f=(t*.29+i*.618)%1;
      temp.position.set(1.24*Math.cos(i*17)+.12*Math.sin(t+i),-.84+.82*f,1.28*Math.sin(i*21));
      temp.rotation.set(0,0,.25);temp.scale.setScalar(.056*Math.sin(Math.PI*f));temp.updateMatrix();
      motes.setMatrixAt(i,temp.matrix)
     }
     motes.instanceMatrix.needsUpdate=true
    })
   }else if(kind==='space'){
    const sky=new THREE.BufferGeometry(),stars=[];
    for(let i=0;i<275;i++)stars.push(2.36*Math.sin(134*i),-2.97+Math.sin(i)*.04,2.36*Math.sin(i*37.34));
    sky.setAttribute('position',new THREE.Float32BufferAttribute(stars,3));
    const field=new THREE.Points(sky,new THREE.PointsMaterial({color:0xbfdfff,size:.029}));
    field.position.set(X-cx,0,Z-cz);root.add(field);
    const world=local(new THREE.SphereGeometry(1.08,36,22),0,-1.39,0,new THREE.ShaderMaterial({
     fog:true,uniforms:THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
     vertexShader:`
      #include <fog_pars_vertex>
      varying vec3 n,v;
      varying float latitude;
      void main(){
       n=normalMatrix*normal;
       latitude=dot(normal,normalize(vec3(.28,1.,-.23)));
       vec4 mvPosition=modelViewMatrix*vec4(position,1.);
       v=-mvPosition.xyz;
       gl_Position=projectionMatrix*mvPosition;
       #include <fog_vertex>
      }`,
     fragmentShader:`
      #include <fog_pars_fragment>
      varying vec3 n,v;
      varying float latitude;
      void main(){
       vec3 N=normalize(n);
       float rim=pow(1.-clamp(dot(N,normalize(v)),0.,1.),2.);
       float light=smoothstep(-.08,.12,dot(N,normalize(vec3(-.8,.7,.25))));
       float stripe=smoothstep(.35,.47,sin(24.*latitude+sin(latitude*11.)));
       vec3 day=mix(vec3(.11,.39,.88),vec3(.18,.56,1.),stripe);
       gl_FragColor=vec4(mix(vec3(.06,.08,.23),day,light)+rim*vec3(.62,.91,1.),1.);
       #include <fog_fragment>
      }`
    }));
    const orbit=local(new THREE.RingGeometry(1.32,1.61,64),0,-1.39,0,bright(0xffc684));
    orbit.rotation.x=-1.23;orbit.material.side=THREE.DoubleSide;
    const moon=local(new THREE.SphereGeometry(.15,16,8),0,-1,0,bright(porcelain));
    moving.push(t=>{
     moon.position.x=world.position.x+1.87*Math.cos(t*.48);
     moon.position.z=world.position.z+1.87*Math.sin(t*.48);
     moon.position.y=-1.39-.66*Math.sin(t*.48)
    })
   }
  }
  for(const {mesh,lit,items} of batches.values()){
   const m=new THREE.InstancedMesh(geo[mesh],mesh==='shade'?shadowMaterial:paint[Number(lit)],items.length);
   items.forEach(([matrix,tint],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color.setHex(tint))});
   root.add(m)
  }
 });
 return zones
}

// Illuminate only the first doorway crossed by the actual route. This also
// works for right-angle turns, even if the destination is behind a wall.
function doorSignal(scene,gates){
 const group=new THREE.Group(),metal=new THREE.MeshBasicMaterial({color:0x111419});
 const glow=new THREE.MeshBasicMaterial(),unit=new THREE.BoxGeometry();
 function slab(x,y,w,h,mat,roll=0){
  const bar=new THREE.Mesh(unit,mat);bar.position.set(x,y,0);
  bar.scale.set(w,h,mat===metal ? .50 : .53);bar.rotation.z=roll;group.add(bar);
  return bar
 }
 const sides=[-1,1].map(side=>{
  const post=slab(0,1.06,.195,2.1,metal);
  const strip=slab(0,1.06,.095,2.06,glow);
  const arrows=[];
  for(let j=0;j<3;j++)arrows.push(slab(0,1.01+j*.2,.29,.094,glow,side*.57));
  return {side,post,strip,arrows}
 });
 scene.add(group);
 function crossing(me,path){
  let from=me;
  for(const p of path){
   const dx=p.x-from.x,dz=p.z-from.z;
   let nearest,along=2;
   for(const gate of gates){
    const {x,z,sin,cos,width}=gate,forward=dx*sin+dz*cos;
    if(Math.abs(forward)<.00001)continue;
    const v=((x-from.x)*sin+(z-from.z)*cos)/forward;
    if(v<0||v>1||v>=along)continue;
    const u=(from.x+v*dx-x)*cos-(from.z+v*dz-z)*sin;
    if(Math.abs(u)>width*.5+.001)continue;
    along=v;nearest=gate
   }
   if(nearest)return nearest;
   from=p
  }
 }
 function update(me,route,t,cams){
  group.visible=false;
  if(!me?.alive||cams||!route.marks.visible||!route.state.target)return;
  const g=crossing(me,route.state.points);
  if(!g||Math.hypot(g.x-me.x,g.z-me.z)>12)return;
  group.visible=true;
  group.rotation.y=g.a;group.position.set(g.x,0,g.z);
  glow.color.setHex(route.state.target.fix?0xff793d:0xc2ff27);
  glow.color.multiplyScalar(.84+.16*Math.cos(t*4.6));
  for(const {side,post,strip,arrows} of sides){
   post.position.x=strip.position.x=side*(g.width*.5-.074);
   for(const bar of arrows)bar.position.x=side*(g.width*.5+.09)
  }
 }
 group.visible=false;
 return {group,update}
}

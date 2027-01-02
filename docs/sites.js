// The anchor of each room is its northwest corner. Terminals, service ducts,
// glass floors and wall machinery move together with their parent room.
const STAGES={
 orbit:{name:'軌道ステーション',code:'ORBIT',locks:[[31,16,34,17,'展望南口'],[45,22,46,25,'管理東通路']],brief:'外周ルート・監視カメラ4台',tone:0x4a5266,light:0x76ccee},
 frost:{name:'白夜観測所',code:'FROST',brief:'3つの橋・通過記録25秒',tone:0x528396,light:0x79f8ff,
  locks:[[5,16,8,17,'西橋南口'],[31,15,33,16,'中央橋北口']],
  anchors:[[24,2],[52,3],[2,3],[3,18],[15,19],[14,5],[14,32],[2,33],[27,20],[40,21],[29,38],[42,5],[52,18],[51,34]],
  paths:[[11,6,14,9],[21,6,24,9],[40,7,42,10],[50,7,52,10],[5,12,8,18],[5,27,8,33],[21,21,27,24],[11,35,14,38],[22,34,32,37],[30,32,33,35],[32,34,35,38],[31,14,33,20],[11,22,15,25],[47,22,52,25],[37,24,40,27],[54,11,57,18],[55,28,58,34],[36,38,51,41]],
  cameras:[],gates:[[5,15,8,'西橋'],[31,17,33,'中央橋'],[54,14,57,'東橋']],
  duct:[0,1,2,0,1,2,0,1,2,0,1,2]},
 forge:{name:'紅蓮採掘場',code:'FORGE',brief:'加速路・会議後は3室に分散',tone:0x81513f,light:0xff9334,
  locks:[[17,31,20,32,'西搬送路'],[54,28,57,29,'東搬送路']],
  anchors:[[24,2],[3,32],[50,3],[27,19],[41,6],[4,17],[15,4],[51,33],[14,16],[38,21],[4,5],[38,33],[26,34],[51,17]],
  paths:[[11,7,15,10],[23,7,24,10],[40,8,41,11],[47,8,50,11],[6,11,9,17],[11,18,14,21],[17,11,20,16],[24,21,27,24],[29,14,32,19],[24,15,42,18],[34,23,38,26],[34,29,41,31],[32,29,34,31],[42,12,45,21],[45,22,51,24],[54,12,57,17],[54,24,57,33],[46,35,51,38],[41,27,44,33],[34,36,38,39],[29,28,32,34],[17,28,20,38],[12,35,26,38],[6,23,9,32]],
  cameras:[[7.5,23.5,0,'西坑道'],[30.5,18.5,Math.PI,'炉前'],[55.5,24.5,0,'東坑道'],[25.5,36.5,-1.57,'搬送路']],
  lanes:[[24,15,42,18],[42,12,45,21],[17,28,20,35],[54,24,57,33],[12,35,26,38]],
  duct:[0,1,2,3,4,5,1,0,5,3,4,2]}
};
function stageInfo(id){return Object.hasOwn(STAGES,id)?STAGES[id]:STAGES.orbit}
function translateStage(stage,base,rooms,paths,points,cams){
 const offsets=base.rooms.map((r,i)=>stage.anchors?[stage.anchors[i][0]-r[1],stage.anchors[i][1]-r[2]]:[0,0]);
 rooms.forEach((r,i)=>{
  const [dx,dz]=offsets[i],b=base.rooms[i];
  r.splice(1,5,b[1]+dx,b[2]+dz,b[3]+dx,b[4]+dz,stage.anchors?new THREE.Color(b[5]).lerp(new THREE.Color(stage.tone),.45).getHex():b[5])
 });
 paths.splice(0,paths.length,...(stage.paths||base.paths));
 cams.splice(0,cams.length,...(stage.cameras||base.cams));
 points.forEach(([p,k,x,z])=>{
  const i=base.rooms.findIndex(([,l,t,r,b])=>x>=l&&x<r&&z>=t&&z<b);
  if(i<0)throw Error('Missing station anchor '+x+','+z);
  p[k]=+(x+offsets[i][0]).toFixed(3);p[k+1]=+(z+offsets[i][1]).toFixed(3)
 });
 return offsets
}

// Layered, seeded horizons. All graphics are drawn locally, no external textures.
function drawLandscape(q,cold){
 let seed=cold?701:904;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const gradient=(a,b,cols)=>{
  const g=q.createLinearGradient(0,a,0,b);cols.forEach((c,i)=>g.addColorStop(i/(cols.length-1),c));return g
 };
 function poly(col,...pts){
  q.fillStyle=col;q.beginPath();for(let i=0;i<pts.length;i+=2)q.lineTo(pts[i],pts[i+1]);q.closePath();q.fill()
 }
 q.fillStyle=gradient(0,355,cold?['#164596','#329be4','#a7faf0','#fffacb']:['#411942','#cc3853','#ff7535','#ffe688']);q.fillRect(0,0,2048,512);
 const sun=cold?1220:870;
 q.fillStyle=cold?'#ffffed':'#fff6ad';q.beginPath();q.arc(sun,173,cold?69:123,0,7);q.fill();
 for(let i=0;i<85;i++){
  const x=rand()*2100,y=rand()*287;
  poly(cold?'#e7ffff55':'#ffc36355',x,y,x+55,y-5,x+rand()*360,y-6,x+220,y+1)
 }
 for(let j=0;j<4;j++){
  const front=(cold?['#8dbde1','#518bc1','#365a99','#1e305c']:['#ea613c','#ad3450','#6e2646','#361937'])[j];
  const light=(cold?['#fafffa','#c8f7ff','#92daff','#5daade']:['#ffad4b','#ff7743','#ea4943','#ba343e'])[j];
  for(let x=-230;x<2300;x+=136+rand()*109){
   const y=45+j*81+rand()*123+Math.max(0,130-Math.abs(sun-x)*.58);
   const l=x-170-rand()*155,r=x+234+rand()*90;
   poly(front,l,512,l,345+j*53,x-53,y+42,x,y,x+68,y+69,x+112,y+85,r,382+j*35,r,512);
   poly(light,x,y,x-55,y+42,l,345+j*53,x-82,y+99,x-97,y+120,x-12,y+42,x+34,y+55);
   for(let k=0;k<6;k++){
    const xx=x+rand()*60,yy=y+(xx-x)*1.1+rand()*38;
    poly(light,xx,yy,xx-22,yy+36,xx-10,yy+23,xx-23,yy+49)
   }
  }
 }
 q.fillStyle=gradient(333,512,cold?['#c5f6fa','#6695db','#17476a']:['#ffd13d','#ff5621','#a11d34']);q.fillRect(0,350,2048,162);
 for(let i=0;i<390;i++){
  const x=rand()*2048,y=350+rand()*160;
  q.fillStyle=i%3?'#fff1aa77':'#261f5133';q.fillRect(x,y,rand()*140,rand()*5)
 }
 // Signal towers with guy wires and low service buildings.
 for(const x of [215,625,1550,1880]){
  const ink=cold?'#172c52':'#261733',y=75+rand()*97;
  q.fillStyle=ink;q.fillRect(x-5,y,11,400-y);
  for(let i=0;i<7;i++){
   const top=188+i*31;
   q.fillRect(x-22,top,44,5);
   poly(ink,x-21,top,x+20,top+32,x+14,top+32,x-21,top+6);
   poly(ink,x+21,top,x-20,top+32,x-14,top+32,x+21,top+6)
  }
  q.strokeStyle=ink;q.lineWidth=3;q.beginPath();q.moveTo(x-233,422);q.lineTo(x,y+35);q.lineTo(x+155,416);q.stroke();
  for(let i=0;i<20;i++){
   const X=x-145+rand()*275,Y=308+rand()*71;
   q.fillStyle=ink;q.fillRect(X,Y,62,413-Y);
   q.fillStyle='#ffd879';q.fillRect(X+9,Y+12,16,4);
  }
  q.fillStyle='#ff3d24';q.fillRect(x-6,y-8,13,9)
 }
}
function spanWindows(root,stage,walls){
 if(!stage.anchors)return;
 const cold=stage===STAGES.frost;
 const pano=document.createElement('canvas');pano.width=2048;pano.height=512;
 drawLandscape(pano.getContext('2d'),cold);
 const tex=new THREE.CanvasTexture(pano);tex.colorSpace=THREE.SRGBColorSpace;
 const glass=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide});
 const frame=new THREE.MeshLambertMaterial({color:cold?0x25415b:0x492636});
 const strip=new THREE.MeshBasicMaterial({color:stage.light});
 const geo=new THREE.BoxGeometry();
 const panes=[],beams=[],leds=[];
 for(const o of walls){
  if(o.r>=0)continue;
  const east=o.ry!==0;
  const v=(east?o.z:o.x)-.5;
  panes.push(o);
  const piece=(y,w,h,d,shift=0)=>({x:o.x+(east?0:shift),z:o.z+(east?shift:0),y,w,h,d,ry:o.ry});
  beams.push(piece(.52,1,.14,.26),piece(2.12,1,.18,.23));
  if(v%3===0)beams.push(piece(1.34,.119,1.66,.23,-.43));
  leds.push(piece(.63,.91,.035,.212))
 }
 const obj=new THREE.Object3D();
 for(const [items,material] of [[beams,frame],[leds,strip]]){
  const mesh=new THREE.InstancedMesh(geo,material,items.length);root.add(mesh);
  items.forEach((o,i)=>{obj.position.set(o.x,o.y,o.z);obj.rotation.y=o.ry;obj.scale.set(o.w,o.h,o.d);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)})
 }
 const pos=[],uv=[],index=[];
 for(const {x,z,ry,dx,dz} of panes){
  const along=(ry?z:x)-.5,u=(along%9)/9,k=pos.length/3;
  for(const y of [.58,2.1])for(const s of [-.5,.5]){
   pos.push(x+(ry?0:s)-dx*.081,y,z+(ry?s:0)-dz*.081);uv.push(u+(s+.5)/9,y<1?0:1)
  }
  index.push(k,k+1,k+2,k+1,k+3,k+2)
 }
 // Offset toward each aisle so that the glazing sits just above the hull.
 const wall=new THREE.BufferGeometry();wall.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 wall.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));wall.setIndex(index);
 const windowMesh=new THREE.Mesh(wall,glass);root.add(windowMesh)
}

// Shared by movement, station plan, floor markers and the route selector.
function stagePace(site,p){
 return site.lanes?.some(([l,t,r,b])=>p.x>=l&&p.x<r&&p.z>=t&&p.z<b)?1.65:1
}
function scanBridges(game,site,disabled){
 if(!site.gates)return;
 const log=game.passLog=disabled?[]:(game.passLog||[]).filter(a=>game.time-a.time<25);
 for(const e of game.ents){
  const prev=e.bridgePos;
  e.bridgePos=disabled||e.left||!e.alive||e.inVent!=null?null:{x:e.x,z:e.z};
  if(!prev||!e.bridgePos||Math.hypot(e.x-prev.x,e.z-prev.z)>3)continue;
  for(const [l,z,r,name] of site.gates){
   if((e.z<z)===(prev.z<z))continue;
   const x=prev.x+(e.x-prev.x)*(z-prev.z)/(e.z-prev.z);
   if(x>=l&&x<r)log.unshift({id:e.i,time:game.time,name,south:e.z>prev.z})
  }
 }
 log.length=Math.min(log.length,8)
}
function transitTiles(site){
 return site.gates?.map(([l,z,r])=>[l,z-.38,r,z+.38])||site.lanes||[]
}
function siteBadge(site,base){
 const rect=([x,y,r,b])=>`<rect x="${x}" y="${y}" width="${r-x}" height="${b-y}" rx=".7"/>`;
 const rooms=base.rooms.map(([,l,t,r,b],i)=>{
  const [x,y]=site.anchors?.[i]||[l,t];return [x,y,x+r-l,y+b-t]
 });
 return `<svg aria-hidden="true" viewBox="0 0 64 46"><g opacity=".58">${(site.paths||base.paths).map(rect).join('')}</g>${rooms.map(rect).join('')}<g fill="white" stroke="white">${transitTiles(site).map(rect).join('')}</g></svg>`
}
function transitLights(root,site){
 const tiles=transitTiles(site);
 if(!tiles.length)return null;
 const parts=[],cold=!!site.gates;
 function bar(x,y,z,w,h,d,angle=0,bright=true){
  parts.push({x,y,z,w,h,d,angle,bright})
 }
 for(const [l,t,r,b] of tiles){
  const x=(l+r)/2,z=(t+b)/2,w=r-l,d=b-t;
  if(cold){
   for(const u of [l+.09,r-.09]){
    bar(u,1.23,z,.19,2.46,.54,0,false);
    bar(u,1.36,z,.2,1.65,.56);
    for(const v of [-1,1])bar(u,.38,z+v*.33,.16,.25,.1)
   }
   bar(x,2.36,z,w,.26,.53,0,false);
   for(const v of [-1,1]){
    bar(x,2.32,z+v*.27,w-.48,.08,.04);
    bar(x,.034,z+v*.3,w,.022,.055)
   }
   for(let u=l+.3;u<r-.1;u+=.25)bar(u,.036,z,.07,.022,.32);
  }else{
   const across=w>d;
   for(const v of [-1,1])bar(x+(across?0:v*1.25),.032,z+(across?v*1.25:0),across?w:.08,.02,across?.08:d);
   for(let i=1;i<Math.max(w,d)-.5;i+=2){
    for(const v of [-1,1])for(const s of [-1,1]){
     const a=s*.34,k=v*.34;
     bar(across?l+i+k:x+a,.038,across?z+a:t+i+k,.12,.022,.84,(across?0:Math.PI/2)+(across?-1:1)*s*v*.62)
    }
   }
  }
 }
 const mat=new THREE.MeshBasicMaterial(),mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),mat,parts.length);
 const o=new THREE.Object3D();
 parts.forEach(({x,y,z,w,h,d,angle,bright},i)=>{
  o.position.set(x,y,z);o.rotation.y=angle;o.scale.set(w,h,d);o.updateMatrix();
  mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new THREE.Color(bright?(cold?0x74ffff:0xffac46):0x202437))
 });
 root.add(mesh);return mat
}

// One tween per surface. Replacing the destination cancels the previous wipe.
const siteWipes=new WeakMap();
function revealSite(surface,still){
 siteWipes.get(surface)?.stop();
 const shapes=surface.querySelectorAll('svg rect');
 const finish=()=>shapes.forEach(r=>r.style.removeProperty('opacity'));
 if(still||!window.TWEEN)return finish();
 const tween=new TWEEN.Tween({x:-8}).to({x:73},315).easing(TWEEN.Easing.Quintic.Out)
  .onUpdate(({x})=>shapes.forEach(r=>r.style.opacity=Math.max(.18,Math.min(1,(x-r.x.baseVal.value)/9))))
  .onComplete(finish).start();
 siteWipes.set(surface,tween);
 function frame(t){
  if(siteWipes.get(surface)===tween&&tween.update(t))requestAnimationFrame(frame)
 }
 frame(performance.now())
}

// The same one-tile-deep bay drives the model, the charts and navigation.
function buildShutters(root,site){
 const steel=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.49,side:THREE.DoubleSide});
 return site.locks.map(([l,t,r,b],index)=>{
  const frame=new THREE.Group(),leaf=new THREE.Group(),w=Math.max(r-l,b-t);
  frame.position.set((l+r)/2,0,(t+b)/2);if(r-l===1)frame.rotation.y=Math.PI/2;
  root.add(frame);frame.add(leaf);
  const dark=0x151929,silver=0xaebcd0;
  fixture('bay'+w,frame,steel,({panel})=>{
   panel(dark,0,2.37,0,w,.46,.98);
   for(const s of [-1,1]){
    panel(0x353d51,s*(w/2-.07),1.1,0,.14,2.2,.97);
    panel(silver,0,.025,s*.45,w,.018,.054);
    for(let i=-2;i<=2;i++)panel(0xffad39,i*.26,2.33,s*.5,.13,.19,.02,-.44)
   }
  });
  fixture('bulkhead'+w,leaf,steel,({panel})=>{
   panel(dark,0,1.11,0,w-.13,2.24,.83);
   for(const s of [-1,1]){
    for(let i=0;i<5;i++)panel(i===2?0x272d40:0x58657e,0,.24+i*.434,s*.43,w-.24,.404,.066);
    for(const k of [-1,1]){
     panel(dark,k*(w*.5-.28),1.1,s*.472,.14,1.97,.04);
     panel(silver,k*.29,1.12,s*.48,.43,.07,.03,k*.54);
     panel(silver,k*.29,1.32,s*.48,.43,.07,.03,k*.54)
    }
   }
  });
  const lights=new THREE.MeshBasicMaterial({color:0x83faff});
  for(const s of [-1,1]){
   const led=new THREE.Mesh(new THREE.BoxGeometry(.055,1.76,1),lights);
   led.position.set(s*(w*.5-.09),1.15,0);frame.add(led)
  }
  leaf.position.y=2.19;
  return (lock,time,dt,animate)=>{
   const active=lock?.i===index,closed=active&&lock.down;
   const end=closed?0:2.19;
   leaf.position.y+=Math.sign(end-leaf.position.y)*Math.min(Math.abs(end-leaf.position.y),animate?dt*10:3);
   leaf.visible=leaf.position.y<2.18;
   lights.color.setHex(!active?0x83faff:closed?0xff4024:0xffbc27);
   if(active&&!closed&&animate)lights.color.multiplyScalar(.72+.28*Math.sin(time*16))
  }
 })
}
function chartShutters(ctx,X,Z,site,lock){
 ctx.save();
 site.locks.forEach(([l,t,r,b],i)=>{
  const hot=lock?.i===i,x=X((l+r)/2),y=Z((t+b)/2);
  ctx.translate(x,y);if(r-l===1)ctx.rotate(Math.PI/2);
  const d=Math.max(4,Math.abs(X(Math.max(r-l,b-t))-X(0))*.5);
  ctx.fillStyle='#10141e';ctx.fillRect(-d-1,-3,2*d+2,6);
  ctx.fillStyle=!hot?'#89e6ff':lock.down?'#ff654f':'#ffbe35';
  if(hot)ctx.fillRect(-d,-2,2*d,4);
  else for(const s of [-1,1])ctx.fillRect(s*(d-1)-1,-2,2,4);
  if(r-l===1)ctx.rotate(-Math.PI/2);ctx.translate(-x,-y)
 });
 ctx.restore()
}

// Each console has a solid footprint and an adjacent, reserved working tile.
// Fixing the pose here keeps meshes, interaction points and route goals together.
function fitRooms(rooms,cell,offsets,stage){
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

  // Fit the wall display to a continuous span. Never put a cabinet across a doorway.
  const [,l,t,r,b]=rooms[i],fits=(x,z,s,width)=>{
   const a=s*Math.PI/2;
   for(let j=.5-width/2;j<width/2;j++){
    const u=x+j*Math.cos(a),v=z-j*Math.sin(a);
    if(cell(u-.5*Math.sin(a),v-.5*Math.cos(a)))return false;
    const X=u+.5*Math.sin(a),Z=v+.5*Math.cos(a);
    if((X<l+1&&cell(l-.5,Z))||(X>r-1&&cell(r+.5,Z))||(Z<t+1&&cell(X,t-.5))||(Z>b-1&&cell(X,b+.5)))return false
   }
   return true
  };
  // Align the five metre housing with the same tiles used for collision.
  {
   let best=0;
   for(let side=0;side<4;side++){
    const len=side%2?b-t:r-l;
    for(let width=5;width>=2;width--)for(let j=width/2;j<=len-width/2;j++){
     const x=[l+j,l,r-j,r][side],z=[t,b-j,b,t+j][side];
     const score=20*width-Math.hypot(x-fixture[0],z-fixture[1]);
     if(score>best&&fits(x,z,side,width)){best=score;fixture[6]=width;fixture.splice(0,3,x,z,side)}
    }
   }
  }
  if(i===3&&stage.anchors)fixture[3]=stage.code==='FROST'?0x9befff:0xff542c
 });
 return layout
}

// Lobby coordinates are independent of match positions. One renderer is reused on re-entry.
const hats=['ネコミミ','アンテナ','キャップ','ベア','ニット','ラビット','王冠','シルク帽','魔法使い','ベレー','コック','麦わら','発芽','花かんむり','キノコ','サボテン','ひよこ','金魚','プロペラ','土星','レーダー','作業帽','ゴーグル','ビーコン','デビル','天使','パンク','バイキング','リボン','雪だるま'];
const hatID=n=>Number.isInteger(n)&&n>=0&&n<hats.length?n:0;
const dockPoint=(x,z)=>({x:Math.min(4.5,Math.max(-4.5,+x||0)),z:Math.min(2.15,Math.max(-2.15,+z||0))});
function hangar(canvas,label,send){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true}),world=new THREE.Scene();

 const camera=new THREE.OrthographicCamera(-6,6,4,-4,.1,60);
 camera.position.set(0,11,13);camera.lookAt(0,1,0);
 world.background=new THREE.Color(0x101321);
 world.add(new THREE.HemisphereLight(0xf5f8ff,0x848beb,2));
 const key=new THREE.DirectionalLight(0xffdfbc,1.75);key.position.set(-6,8,3);world.add(key);
 const cube=new THREE.BoxGeometry(),mats=new Map();
 function panel(x,y,z,w,h,d,color){
  if(!mats.has(color))mats.set(color,new THREE.MeshLambertMaterial({color}));
  const a=new THREE.Mesh(cube,mats.get(color));a.position.set(x,y,z);a.scale.set(w,h,d);world.add(a);return a
 }
 panel(0,-.2,0,26,.3,14,0x161928);
 for(let i=-5;i<=5;i++)for(let j=-2;j<=2;j++)panel(1.96*i,-.055,1.28*j,1.934,.1,1.25,Math.abs(i)>2?0x242b40:0x374059);
 for(let i=-5;i<=5;i++){
  panel(1.96*i,1.3,-3.35,1.93,2.6,.3,0x202332);
  panel(1.96*i,1.6,-3.16,1.61,1.35,.13,0x121929);
  panel(1.96*i,2.31,-3.05,1.68,.055,.11,i%2?0xa7f1ff:0xd0ff55);
  panel(1.96*i,.48,-3,1.66,.45,.65,0x4b5269)
 }
 for(const s of [-1,1]){
  panel(0,.01,s*2.73,10.6,.02,.036,0xb8e9ed);
  panel(s*5.24,.01,0,.04,.02,5.46,0xb8e9ed);
  for(let j=-2;j<=2;j++){
   kitPart(world,j%2?'cargo_A':'cargo_B_packed',5.87*s,.33,j*1.08,.98,.68,.98,j%2?0xff782b:0xb9ec42)
  }
 }
 for(const side of [-1,1]){
  kitPart(world,'lights',side*4.64,1.19,-2.92,.83,2.38,.61);
  kitPart(world,'basemodule_E',side*3.36,1.03,-3.02,1.7,1.74,.46,0xff7732);
 }
 kitPart(world,'spaceCraft5',0,1.35,-3.01,3.31,1.29,.55,0xc0ff38).rotation.x=.39;
 for(const r of [1.93,2.07]){
  const ring=new THREE.Mesh(new THREE.RingGeometry(r,r+.05,64),new THREE.MeshBasicMaterial({color:0x9cacc9}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.012;world.add(ring)
 }
 // Stencilled deck markings on a single transparent surface.
 const decal=document.createElement('canvas');decal.width=1536;decal.height=768;
 const ink=decal.getContext('2d');
 ink.translate(768,384);ink.fillStyle='#90acc440';
 ink.textAlign='center';ink.font='italic 900 310px Flight, sans-serif';ink.fillText('01',-9,100);
 for(const side of [-1,1]){
  ink.save();ink.scale(side,1);
  for(let i=-2;i<=2;i++){
   ink.fillStyle='#b0d9fe60';ink.fillRect(355,i*123,210,3);
   ink.fillStyle='#dae4ff80';ink.fillRect(551,i*123,14,6)
  }
  for(let i=-9;i<=9;i++){
   ink.fillStyle=i%2?'#edac4c':'#161825';ink.fillRect(590,i*34-15,24,30)
  }
  ink.fillStyle='#dcf9ffbb';ink.fillRect(310,-304,172,6);ink.fillRect(310,300,172,6);
  ink.restore()
 }
 const map=new THREE.CanvasTexture(decal);map.colorSpace=THREE.SRGBColorSpace;
 const paint=new THREE.Mesh(new THREE.PlaneGeometry(12,6),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
 paint.rotation.x=-Math.PI/2;paint.position.y=.006;world.add(paint);
 const aim=new THREE.Mesh(new THREE.RingGeometry(.21,.27,32),new THREE.MeshBasicMaterial({color:0xcdff37}));
 aim.rotation.x=-Math.PI/2;world.add(aim);aim.visible=false;
 const ray=new THREE.Raycaster(),floor=new THREE.Plane(new THREE.Vector3(0,1,0),0);
 let pointer=null,goal=null,sendAt=0,dirty=false;
 function point(e){
  const r=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
  const v=ray.ray.intersectPlane(floor,new THREE.Vector3());
  if(v)goal=dockPoint(v.x,v.z)
 }
 // Inspect the actual equipped rig with a second camera, without moving the player.
 const inspect=document.getElementById('inspectHat'),bay=canvas.parentElement;
 const studio=new THREE.Scene(),portrait=new THREE.OrthographicCamera(-1,1,1,-1,.1,20);
 renderer.setClearColor(0x000000,0);
 studio.add(new THREE.HemisphereLight(0xfff9e7,0x8a8bb6,2));
 const keyLight=new THREE.DirectionalLight(0xffeede,1.6);
 keyLight.position.set(-3,6,4);studio.add(keyLight);
 let fitting=false,turn=-.33,anchor=0;
 function inspectMode(value){
  fitting=value;goal=null;pointer=null;turn=-.33;
  bay.classList.toggle('inspect',value);
  inspect.setAttribute('aria-pressed',String(value));
  inspect.textContent=value?'全体に戻る':'拡大試着';
  canvas.setAttribute('aria-label',value?'左右にドラッグして回転':'床をタップまたはWASDキーで移動')
 }
 inspect.onclick=()=>inspectMode(!fitting);
 canvas.onpointerdown=e=>{
  pointer=e.pointerId;canvas.setPointerCapture(pointer);
  if(fitting)anchor=e.clientX;else point(e)
 };
 canvas.onpointermove=e=>{
  if(e.pointerId!==pointer)return;
  if(!fitting)return point(e);
  turn+=(e.clientX-anchor)*5/Math.max(150,canvas.clientWidth);anchor=e.clientX
 };
 canvas.onlostpointercapture=()=>pointer=null;
 const crew=new Map();
 function drop(id){
  const {model}=crew.get(id);world.remove(model);
  model.traverse(o=>{
   if(o.geometry&&![...suitParts.values()].includes(o.geometry)&&!o.isSprite)o.geometry.dispose();
   if(o.material?.map!==helmetInk)o.material?.map?.dispose();
   o.material?.dispose()
  });crew.delete(id)
 }
 let w=0,h=0;
 return {reset(){inspectMode(false);goal=null;dirty=false;for(const id of crew.keys())drop(id)},tick(players,myId,keys,dt,t,animate){
  if(!canvas.clientWidth||!canvas.clientHeight)return;
  if(w!==canvas.clientWidth||h!==canvas.clientHeight){
   w=canvas.clientWidth;h=canvas.clientHeight;renderer.setPixelRatio(Math.min(2.5,devicePixelRatio,Math.sqrt(2100000/Math.max(1,w*h))));renderer.setSize(w,h,false);
   const size=Math.max(3.32,5.24*h/w);
   Object.assign(camera,{left:-size*w/h,right:size*w/h,top:size,bottom:-size});camera.updateProjectionMatrix()
  }
  for(const id of crew.keys())if(!players.some(p=>p.id===id))drop(id);
  players.forEach((p,i)=>{
   const me=myId===p.id,signature=JSON.stringify([p.name,p.ci,p.hat,me]);
   let row=crew.get(p.id);
   if(!row||row.signature!==signature){
    const model=podModel(p.color,hatID(p.hat));
    const tag=label(p.name,me?'#ccff40':'#fff',1.36);
    attachCallsign(model,tag);world.add(model);
    const initial=row?.model.position||p.dock||{x:0,z:0};
    model.position.set(initial.x,0,initial.z);
    if(row)drop(p.id);
    row={model,signature,walk:0,born:t};crew.set(p.id,row)
   }
   const m=row.model,a=m.position;
   let dest=p.dock||{x:0,z:0};
   if(me){
    let x=+(!!(keys.d||keys.arrowright))-(!!(keys.a||keys.arrowleft)),z=+(!!(keys.s||keys.arrowdown))-(!!(keys.w||keys.arrowup));
    if(fitting){turn+=x*dt*3;dest=a}
    else if(x||z){goal=null;dest=dockPoint(a.x+x,a.z+z)}
    else dest=goal||a;
    aim.visible=!!goal;if(goal)aim.position.set(goal.x,.035,goal.z)
   }
   const dx=dest.x-a.x,dz=dest.z-a.z,d=Math.hypot(dx,dz),moving=d>.015;
   if(moving){
    const step=Math.min(d,dt*(me?4.6:Math.max(5,d*9)));
    a.x+=dx/d*step;a.z+=dz/d*step;row.walk+=step*4.4;
    m.rotation.y=Math.atan2(dx,dz);if(me)dirty=true
   }else{if(me)goal=null;m.rotation.y*=Math.exp(-8*dt)}
   if(me&&dirty&&(t>=sendAt||!moving)){sendAt=t+.07;dirty=false;send(dockPoint(a.x,a.z))}
   const u=m.userData;
   if(!animate)u.blend=0;
   animateSuit(u,animate?t+i:1,row.walk,animate&&moving,1);
   const elapsed=t-p.wave;
   const hello=elapsed>=0&&elapsed<1.08;
   if(hello&&animate)pilotWave(u,1,elapsed/1.08);
   u.head.rotation.x-=.19;
   if(hello&&!moving)m.rotation.y=0;
   a.y=animate?.20*Math.max(0,1-(t-row.born)*4):0
  });
  if(fitting&&crew.has(myId)){
   const m=crew.get(myId).model,u=m.userData;
   const half=Math.max(1.10,1.24*h/w);
   Object.assign(portrait,{left:-half*w/h,right:half*w/h,top:half,bottom:-half});
   portrait.position.set(0,Math.max(1.17,2.49-half),9);portrait.updateProjectionMatrix();
   const {x,y,z}=m.position,oldAngle=m.rotation.y;
   studio.add(m);m.position.set(0,0,0);m.rotation.y=turn;
   u.callsign.tag.visible=false;u.shadow.visible=false;u.head.rotation.x+=.19;
   renderer.render(studio,portrait);
   world.add(m);m.position.set(x,y,z);m.rotation.y=oldAngle;
   return
  }
  placeCallsigns(camera,Array.from(crew.values(),row=>row.model),h);
  renderer.render(world,camera)
 }}
}

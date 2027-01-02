// Lobby coordinates are independent of match positions. One renderer is reused on re-entry.
const hats=['ネコミミ','アンテナ','キャップ','ベア','ニット','ラビット','王冠','シルク帽','魔法使い','ベレー','コック','麦わら','発芽','花かんむり','キノコ','サボテン','ひよこ','金魚','プロペラ','土星','レーダー','作業帽','ゴーグル','ビーコン','デビル','天使','パンク','バイキング','リボン','雪だるま'];
const hatID=n=>Number.isInteger(n)&&n>=0&&n<hats.length?n:0;
const dockPoint=(x,z)=>({x:Math.min(6,Math.max(-6,+x||0)),z:Math.min(3.8,Math.max(-2.38,+z||0))});
function hangar(canvas,label,send,onPanel){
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
 const alloyPaint=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
 const stations=[...document.querySelectorAll('[data-station]')].map((button,i)=>{
  const x=i?2.8:-2.8,z=-3.85,color=i?0x48defb:0xff8737;
  const base=new THREE.Group();world.add(base);base.position.set(x,0,z);base.rotation.y=i?-.18:.18;
  const sign=new THREE.Group();base.add(sign);
  fixture('counter'+i,base,alloyPaint,({kit,panel,band,rim,arc})=>{
   kit('dock',color,0,.09,0,2.35,.18,1.66);
   if(i){
    kit('depot',color,0,.53,0,1.54,.77,1.18);
    band(enamelInk,.98,1,.18,.72);band(color,1.09,.96,.05,.72);
    band(0x172d48,1.125,.84,.04,.66);
    for(let j=-1;j<=1;j++)panel(cyanGlass,j*.16,.82,.613,.11,.08,.04);
    rim(cyanGlass,0,1.2,0,.54,.017,1.57)
   }else{
    panel(enamelInk,0,1.23,-.32,1.8,2.25,.71);
    for(const k of [-1,1]){
     panel(color,k*.83,1.25,0,.21,2.16,.91);
     panel(pearl,k*.83,1.35,.465,.05,1.56,.03);
     panel(0x434455,k*.57,.43,.1,.39,.32,.54)
    }
    panel(color,0,2.34,0,1.82,.18,1);
    panel(pearl,0,2.21,.29,1.32,.06,.2);
    panel(alloy,0,.65,.13,1.51,.12,.73)
   }
  });
  if(i)kitPart(sign,'spaceCraft5',0,0,0,1.35,.53,.93,color);
  else gearFixture(2,sign,alloyPaint,[]);
  return {button,x,z,sign,id:button.dataset.station,base}
 });
 fixture('flight-deck',world,alloyPaint,({panel,kit})=>{
  panel(0x151928,0,-.24,0,27,.32,25);
  for(let i=-5;i<=5;i++){
   for(let j=-4;j<=6;j++)panel(Math.abs(i)>2?0x252b40:0x353e56,1.96*i,-.058,1.28*j,1.934,.1,1.25);
   panel(0x202332,1.96*i,1.7,-5.68,1.93,3.4,.38);
   panel(0x121929,1.96*i,1.65,-5.45,1.61,2.61,.13);
   panel(0x85c5ed,1.96*i,3,-5.36,1.55,.05,.08);
  }
  for(const k of [-1,1]){
   panel(0x91a8c3,0,.009,k*4.52,13,.013,.04);
   panel(0x91a8c3,k*6.5,.009,0,.04,.013,9);
   for(let j=-2;j<=2;j++)kit(j%2?'cargo_A':'cargo_B_packed',0xff782b,7.27*k,.47,j*1.6,1.33,.94,1.38);
   kit('lights',amber,k*5.08,1.4,-4.65,1,2.8,.81);
   kit('tankRack',alloy,k*3.8,.43,5.98,2.33,.86,1.4);
   kit('depot',alloy,k*1.27,.45,6.6,2.26,.9,1.5)
  }
  kit('basemodule_E',alloy,0,1.46,-5.29,3.31,2.92,.55);
 });
 const beacon=kitPart(world,'beacon',amber,0,3.23,-5.28,.5,.61,.5);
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
 const paint=new THREE.Mesh(new THREE.PlaneGeometry(15,9.7),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
 paint.rotation.x=-Math.PI/2;paint.position.y=.006;world.add(paint);
 const aim=new THREE.Mesh(new THREE.RingGeometry(.21,.27,32),new THREE.MeshBasicMaterial({color:0xcdff37}));
 aim.rotation.x=-Math.PI/2;world.add(aim);aim.visible=false;
 const ray=new THREE.Raycaster(),floor=new THREE.Plane(new THREE.Vector3(0,1,0),0);
 let target=null,open="",pointer=null,goal=null,sendAt=0,dirty=false;
 function point(e){
  const r=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera);
  const v=ray.ray.intersectPlane(floor,new THREE.Vector3());
  for(const st of stations)if(ray.intersectObject(st.base,true).length)return approach(st);
  target=null;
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
 function show(id){
  open=id;goal=target=null;inspectMode(id==='dress');onPanel(id)
 }
 function approach(st){
  if(open)return;
  target=st;
  // Fill the free approach positions first, so a second visitor stays visible.
  const xs=[0,-1.35,1.35].map(dx=>st.x+dx);
  const x=xs.find(x=>![...crew.values()].some(row=>Math.hypot(row.model.position.x-x,row.model.position.z+2.12)<1.14));
  goal={x:x??st.x,z:-2.12}
 }
 for(const st of stations)st.button.onclick=()=>approach(st);
 inspect.onclick=()=>show('');
 canvas.onpointerdown=e=>{
  if(open&&!fitting)return;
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
 return {show,use(){
  const st=stations.find(s=>s.button.classList.contains('near'));
  if(st&&!open)show(st.id)
 },reset(){show('');goal=null;dirty=false;for(const id of crew.keys())drop(id)},tick(players,myId,keys,dt,t,animate){
  if(!canvas.clientWidth||!canvas.clientHeight)return;
  if(w!==canvas.clientWidth||h!==canvas.clientHeight){
   w=canvas.clientWidth;h=canvas.clientHeight;renderer.setPixelRatio(Math.min(2.5,devicePixelRatio,Math.sqrt(2100000/Math.max(1,w*h))));renderer.setSize(w,h,false);
   const size=Math.max(4.56,4.64*h/w);
   Object.assign(camera,{left:-size*w/h,right:size*w/h,top:size,bottom:-size});camera.updateProjectionMatrix()
  }
  for(const st of stations){
   st.sign.position.set(0,(st.id==='dress'?.91:1.73)+(animate?.055*Math.sin(2*t):0),.12);
   if(animate)st.sign.rotation.y=st.id==='dress'?.4*Math.sin(t):t*.55;
  }
  if(animate)beacon.rotation.y=t;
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
    else if(open)dest=a;
    else if(x||z){goal=target=null;dest=dockPoint(a.x+x,a.z+z)}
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
   if(me){
    for(const st of stations)st.button.classList.toggle('near',Math.hypot(a.x-st.x,a.z+2.12)<1.55);
    if(target&&Math.hypot(a.x-dest.x,a.z-dest.z)<.1)show(target.id)
   }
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
   const half=Math.max(1.66,1.15*h/w);
   Object.assign(portrait,{left:-half*w/h,right:half*w/h,top:half,bottom:-half});
   portrait.position.set(0,1.18,9);portrait.updateProjectionMatrix();
   const {x,y,z}=m.position,oldAngle=m.rotation.y;
   studio.add(m);m.position.set(0,0,0);m.rotation.y=turn;
   u.callsign.tag.visible=false;u.shadow.visible=false;u.head.rotation.x+=.19;
   renderer.render(studio,portrait);
   world.add(m);m.position.set(x,y,z);m.rotation.y=oldAngle;
   return
  }
  const self=crew.get(myId)?.model.position;
  const cx=(self?.x||0)*Math.max(0,1-camera.right/8.5);
  const cz=(self?.z||0)*.26-(w>h?.74:0);
  camera.position.set(cx,12,12+cz);camera.lookAt(cx,.55,cz);camera.updateMatrixWorld();
  for(const st of stations){
   const pt=new THREE.Vector3(st.x,2.98,st.z).project(camera);
   st.button.style.left=Math.max(52,Math.min(w-52,w*(1+pt.x)/2))+'px';
   st.button.style.top=Math.max(w>h&&h<520?66:78,h*(1-pt.y)/2)+'px'
  }
  placeCallsigns(camera,Array.from(crew.values(),row=>row.model),h);
  renderer.render(world,camera)
 }}
}

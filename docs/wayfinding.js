// Grazing-angle highlight, calculated in view space before Three applies fog.
function edgePaint(base){
 const m=new THREE.MeshLambertMaterial({color:base});
 const edge={value:new THREE.Color(0)},strength={value:0};
 m.userData.light=(color,power)=>{edge.value.setHex(color);strength.value=power};
 m.onBeforeCompile=shader=>{
  shader.uniforms.edgeTint=edge;shader.uniforms.edgeWeight=strength;
  shader.fragmentShader='uniform vec3 edgeTint;uniform float edgeWeight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float facing=clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.);
   float rim=pow(1.-facing,2.6);
   outgoingLight += edgeTint * edgeWeight * (0.024+rim*1.75);
   #include <opaque_fragment>`)
 };
 return m
}
function consoleShell(){
 const outline=new THREE.Shape();
 outline.moveTo(-.23,0);outline.lineTo(.23,0);outline.lineTo(.28,.07);
 outline.lineTo(.28,.74);outline.lineTo(.22,.8);outline.lineTo(-.22,.8);
 outline.lineTo(-.28,.74);outline.lineTo(-.28,.07);outline.closePath();
 return new THREE.ExtrudeGeometry(outline,{depth:.31,bevelThickness:.07,bevelSize:.07,bevelSegments:3}).translate(0,.07,-.155)
}
// The same walkable polyline feeds the floor lamps, compass, task list and map.
function createRoute(scene,plan,straight,smooth){
 const marks=new THREE.Group();scene.add(marks);
 const geo=new THREE.BoxGeometry(.28,.012,.072),lamps=[];
 for(let i=0;i<6;i++){
  const g=new THREE.Group(),mat=new THREE.MeshBasicMaterial({color:0xc2ff27});
  for(const side of [-1,1]){
   const m=new THREE.Mesh(geo,mat);m.rotation.y=side*.59;m.position.x=.11*side;g.add(m)
  }
  marks.add(g);lamps.push({g,mat})
 }
 const state={target:null,points:[],distance:0};
 let origin=null,next=0;
 function clear(){marks.visible=false;state.points=[];state.target=null;origin=null}
 function update(me,options,time,animate){
  if(!options.length){clear();return}
  if(!origin||Math.hypot(me.x-origin.x,me.z-origin.z)>.52||time>next||!options.some(p=>p.id===state.target?.id)){
   origin={x:me.x,z:me.z};next=time+.65;
   let best=Infinity,choice;
   for(const option of options){
    const path=me.alive?plan(me.x,me.z,option.x,option.z):[option];
    if(!path)continue;
    const points=me.alive?smooth(path,me.x,me.z):path;
    let dist=0,prev=me;
    for(const p of points){dist+=Math.hypot(prev.x-p.x,prev.z-p.z);prev=p}
    const score=dist-(state.target?.id===option.id?1.4:0);
    if(score<best){best=score;choice={option,points}}
   }
   if(!choice){clear();return}
   state.target=choice.option;state.points=choice.points;
  }
  while(state.points.length>1&&straight(me.x,me.z,state.points[1].x,state.points[1].z))state.points.shift();
  let prev=me,total=0,index=0;
  const color=state.target.fix?0xff793d:0xbaff32;
  for(const p of state.points){
   const dx=p.x-prev.x,dz=p.z-prev.z,len=Math.hypot(dx,dz);
   while(index<lamps.length){
    const s=1.14+index*.9;
    if(s>total+len-.01||!len)break;
    const {g,mat}=lamps[index];
    g.rotation.y=Math.atan2(dx,dz);
    g.position.set(prev.x+dx*(s-total)/len,.043,prev.z+dz*(s-total)/len);
    g.visible=true;
    mat.color.setHex(color).multiplyScalar(animate ? .46+.54*(.5+.5*Math.cos(index*1.14-time*4.6)) : .85);
    index++
   }
   total+=len;prev=p
  }
  for(;index<lamps.length;index++)lamps[index].g.visible=false;
  state.distance=total;marks.visible=total>1.8&&me.alive
 }
 return {state,marks,clear,update}
}

// Move the compass to the console only when the last leg is visible.
// Projection is evaluated after camera motion, including third-person offsets.
function focusMarker(camera,goal,steps,me,range,consoles,los){
 const guide=document.getElementById('guide');
 if(!guide.classList.contains('on'))return;
 const p=goal&&steps===1&&(goal.fix?goal.screen:consoles[goal.id]);
 let lock=false;
 if(p&&Math.hypot(p.x-me.x,p.z-me.z)<Math.min(range*.9,7.5)&&los(me.x,me.z,p.x,p.z)){
  camera.updateMatrixWorld();
  const point=new THREE.Vector3(p.x,goal.fix?1.57:1.43,p.z).project(camera);
  if(point.z>0&&point.z<1&&Math.abs(point.x)<.74&&point.y<.56&&point.y>-.54){
   lock=true;
   guide.style.setProperty('--pin-x',point.x*50+'vw');
   guide.style.setProperty('--pin-y',-point.y*50+'vh')
  }
 }
 guide.classList.toggle('locked',lock)
}

// Printed stencil on the physical LCD. A slotted ticket, floor plan or lens
// distinguishes the nearby service terminals without adding another HUD label.
function displayInk(type){
 const c=document.createElement('canvas');c.width=256;c.height=160;
 const q=c.getContext('2d');q.fillStyle='white';q.fillRect(0,0,256,160);
 q.fillStyle=q.strokeStyle='#161a24';q.lineWidth=9;
 q.fillRect(12,12,34,8);
 for(let i=0;i<3;i++)q.fillRect(206+12*i,20-4*i,7,5+4*i);
 for(let i=0;i<11;i++)q.fillRect(16+i*6,135,i%3?3:5,10);
 q.fillRect(170,137,68,6);
 if(type==='admin'){
  for(const [x,y,w,h] of [[62,62,32,26],[112,33,42,32],[128,90,42,27],[179,53,26,28]])q.fillRect(x,y,w,h);
  q.strokeRect(88,56,96,46)
 }else if(type==='cams'){
  q.beginPath();q.arc(128,79,40,0,7);q.stroke();q.beginPath();q.arc(128,79,22,0,7);q.fill()
 }else if(type==='aster'||type==='chart'||type==='steer'||type==='align'){
  q.beginPath();q.arc(128,78,38,0,7);q.stroke();
  for(let i=0;i<4;i++){q.translate(128,78);q.rotate(Math.PI/2);q.translate(-128,-78);q.fillRect(123,22,10,32)}
 }else if(type==='scan'||type==='inspect'){
  q.fillRect(115,30,26,96);q.fillRect(80,65,96,26)
 }else if(type==='fill'||type==='pour'||type==='divert'||type==='calib'){
  q.beginPath();q.moveTo(128,30);q.lineTo(88,88);q.lineTo(121,88);q.lineTo(113,136);
  q.lineTo(170,67);q.lineTo(132,67);q.lineTo(164,30);q.fill()
 }else if(type!=='swipe'){
  q.beginPath();q.moveTo(62,77);q.lineTo(102,77);q.lineTo(121,35);q.lineTo(134,119);q.lineTo(152,77);q.lineTo(194,77);q.stroke()
 }else{
  q.beginPath();q.roundRect(67,37,122,78,9);q.stroke();
  q.fillRect(67,55,122,17);q.fillRect(80,86,52,10);q.fillRect(157,86,17,10)
 }
 return new THREE.CanvasTexture(c)
}

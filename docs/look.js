// Character materials retain Three's fog, transparency and kill-target emission.
function suitPaint(color){
 const mat=new THREE.MeshLambertMaterial({color,transparent:true});
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float lightBand = dot(normal,normalize(vec3(-.52,.78,.42)));
   float tone = .40 + .48*smoothstep(.06,.09,lightBand) + .45*smoothstep(.66,.70,lightBand);
   float edge = 1.-abs(dot(normal,normalize(vViewPosition)));
   vec3 lit = diffuseColor.rgb * tone * mix(vec3(.62,.68,.96),vec3(1.,.97,.88),step(.06,lightBand));
   outgoingLight = mix(outgoingLight,lit,.77) + totalEmissiveRadiance*.77;
   outgoingLight += vec3(.27,.54,.68)*smoothstep(.56,.65,edge);
   outgoingLight *= 1.-.95*smoothstep(.77,.80,edge);
   #include <opaque_fragment>`);
 };
 return mat;
}
const suitParts=new Map();
function podModel(color,variant){
 const g=new THREE.Group(),head=new THREE.Group(),mat=suitPaint(color),dark=suitPaint(0x232637);
 const led=new THREE.MeshBasicMaterial({color:0xccff46,transparent:true});
 function part(parent,kind,m,x,y,z,w,h,d){
  if(!suitParts.has(kind))suitParts.set(kind,kind==='round'?new THREE.SphereGeometry(.5,20,14):kind==='ear'?new THREE.ConeGeometry(.5,1,5):new THREE.BoxGeometry());
  const a=new THREE.Mesh(suitParts.get(kind),m);a.position.set(x,y,z);a.scale.set(w,h,d);parent.add(a);return a
 }
 const body=part(g,'round',mat,0,.65,0,.69,.84,.56);
 part(g,'box',dark,0,.73,-.29,.54,.62,.28);
 part(g,'box',mat,0,.77,-.43,.44,.44,.08);
 part(g,'round',dark,0,.46,0,.68,.26,.57);
 part(g,'box',dark,0,.68,.27,.32,.22,.06);
 part(g,'box',led,0,.69,.306,.19,.045,.01);
 part(g,'round',dark,0,.98,0,.8,.29,.68);
 head.position.y=1.3;g.add(head);
 part(head,'round',dark,0,0,0,.94,.88,.86);
 part(head,'round',mat,0,.014,.016,.93,.868,.891);
 part(head,'round',dark,0,-.038,.214,.87,.61,.53);
 const eyes=[],feet=[],arms=[];
 for(const s of [-1,1]){
  const eye=part(head,'round',led,s*.143,-.045,.462,.075,.173,.024);
  eye.rotation.z=-s*.24;eyes.push(eye);
  part(head,'round',dark,.434*s,0,0,.2,.4,.37);
  part(head,'round',mat,.49*s,0,0,.129,.32,.29);
  part(head,'box',led,.556*s,0,0,.012,.13,.04);
  if(variant===0){
   part(head,'ear',dark,s*.30,.36,0,.34,.46,.26).rotation.z=-s*.32;
   part(head,'ear',mat,s*.30,.38,.048,.21,.31,.22).rotation.z=-s*.32;
  }
  const arm=new THREE.Group();arm.position.set(.379*s,.84,0);g.add(arm);arms.push(arm);
  part(arm,'round',mat,0,-.117,0,.255,.39,.32);
  part(arm,'round',dark,0,-.33,.034,.23,.26,.26);
  part(arm,'box',led,0,-.31,.165,.093,.034,.014);
  part(g,'round',dark,.162*s,.28,0,.246,.4,.25);
  feet.push(part(g,'round',mat,.17*s,.132,.045,.3,.26,.43));
 }
 if(variant===1){
  part(head,'box',dark,.415,.315,0,.042,.5,.042).rotation.z=-.17;
  part(head,'round',led,.455,.55,0,.111,.111,.111)
 }
 if(variant===2){
  part(head,'round',dark,0,.29,.22,.97,.10,.76);
  part(head,'round',mat,0,.34,0,.90,.42,.86)
 }
 const shadow=part(g,'round',new THREE.MeshBasicMaterial({color:0x040611,transparent:true,opacity:.54,depthWrite:false}),0,.012,0,.99,.019,.72);
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,1.9,24,1,true),new THREE.MeshBasicMaterial({color:0x46e08a,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));beam.position.y=.95;beam.visible=false;g.add(beam);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.55,.03,6,28),new THREE.MeshBasicMaterial({color:0x9dffbf}));ring.rotation.x=Math.PI/2;ring.visible=false;g.add(ring);
 g.userData={mat,dark,head,fl:feet[0],fr:feet[1],body,beam,ring,shadow,led,eyes,arms};return g
}
function animateSuit(u,t,w,moving,op){
 u.led.opacity=op;u.shadow.visible=op===1;
 u.head.rotation.z=.035*Math.sin(t*2.25);
 u.eyes.forEach(a=>a.scale.y=(t%4.8)<.12?.028:.173);
 u.arms.forEach((a,i)=>a.rotation.x=(i?1:-1)*(moving?.56*Math.sin(w):.07*Math.sin(t*2-.4)));
 u.body.scale.y=.84+.025*Math.sin(t*2);
}
function buildDiner(scene){
 const group=new THREE.Group();group.position.set(32,0,2);scene.add(group);
 const warm=new THREE.PointLight(0xff823e,9,5,1.65);warm.position.set(0,1.6,1.2);group.add(warm);
 const cool=new THREE.PointLight(0x38ceff,6,5,1.5);cool.position.set(4,1.7,1.5);group.add(cool);
 const materials=new Map();
 function box(x,y,z,w,h,d,color,glow=false){
  const key=color+':'+glow;
  if(!materials.has(key))materials.set(key,glow?new THREE.MeshBasicMaterial({color}):new THREE.MeshLambertMaterial({color}));
  const a=new THREE.Mesh(suitParts.get('box')||new THREE.BoxGeometry(),materials.get(key));
  suitParts.set('box',a.geometry);a.position.set(x,y,z);a.scale.set(w,h,d);group.add(a);return a
 }
 const front=new THREE.TextureLoader().load('shop.webp');front.colorSpace=THREE.SRGBColorSpace;
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(5.92,2.47),new THREE.MeshBasicMaterial({map:front}));
 sign.position.set(0,1.28,.18);group.add(sign);
 box(0,.64,.54,6,.1,.87,0x2b1924);
 box(0,.69,.53,6,.036,.92,0xffbd71,true);
 box(0,.32,.52,5.94,.62,.74,0x184244);
 box(0,.56,.90,5.94,.039,.03,0xffae49,true);
 box(0,2.54,.43,6.1,.1,.85,0x151729);
 for(let i=-2;i<=2;i++)box(i*1.13,.31,.9,1.07,.39,.035,0x0b202b);
 for(const s of [-1,1]){
  box(2.96*s,1.3,.36,.125,2.6,.59,0x171824);
  box(2.96*s,1.3,.67,.051,2.3,.04,0xff5032,true);
  for(let i=0;i<3;i++){
   box(s*(3.55+i*1.05),1.22,.25,.96,2.43,.37,0x132132);
   box(s*(3.55+i*1.05),1.38,.46,.86,1.67,.06,0x1c405b);
   box(s*(3.55+i*1.05),2.24,.51,.82,.045,.04,0x79faff,true);
   box(s*(3.55+i*1.05),.32,.49,.68,.21,.05,0x060911)
  }
 }
 // Downward reflection, drawn as a single fading decal.
 const c=document.createElement('canvas');c.width=512;c.height=256;
 const ctx=c.getContext('2d');
 for(let x=0;x<512;x++){
  const g=ctx.createLinearGradient(0,0,0,256);
  g.addColorStop(0,Math.abs(x-256)>141?'#33ccffaa':x%90<45?'#ff632e99':'#ffb55077');
  g.addColorStop(1,'#00000000');ctx.fillStyle=g;ctx.fillRect(x,0,1,205+Math.random()*50)
 }
 const shine=new THREE.Mesh(new THREE.PlaneGeometry(11,3.5),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.48}));
 shine.rotation.x=-Math.PI/2;shine.position.set(0,.005,2.1);group.add(shine);
 return (t,off)=>{warm.intensity=off?0:8+.45*Math.sin(t*3);cool.intensity=off?0:5;shine.visible=!off;sign.material.color.setScalar(off?.15:1)}
}

// The title shares the gameplay renderer, geometry and character rig.
function titleStage(renderer){
 const stage=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,30);
 camera.position.z=10;
 stage.add(new THREE.HemisphereLight(0xfff9e7,0x8a8bb6,2));
 const key=new THREE.DirectionalLight(0xffeede,1.6);
 key.position.set(-3,6,4);stage.add(key);
 const cast=['#fffdf3','#ff542c','#8570ff'].map((color,i)=>{
  const pivot=new THREE.Group(),model=podModel(color,i);
  model.position.y=-1;model.userData.shadow.visible=false;
  pivot.add(model);stage.add(pivot);return {pivot,u:model.userData}
 });
 let last=-1,hover=0;
 return (t,still)=>{
  if(still)t=0;
  const aspect=innerWidth/innerHeight;
  if(last===t&&camera.right===aspect&&!still)return;
  last=t;
  const tall=aspect<=1,size=tall?Math.min(aspect*1.13,.48):Math.min(aspect*.455,.745);
  camera.left=-aspect;camera.right=aspect;camera.updateProjectionMatrix();
  const cx=tall?0:aspect*.43,cy=tall?.405:-.024;
  const focus=!still&&document.querySelector('.play:hover,.play:focus-visible');
  hover+=(Number(!!focus)-hover)*.14;
  cast.forEach(({pivot,u},i)=>{
   const phase=t*(1.38+i*.17)+i*2.5;
   const x=(tall?[0,.68,-.65]:[0,.87,-.99])[i],y=(tall?[0,.66,-.68]:[0,.53,-.55])[i];
   const k=(tall?[.94,.31,.31]:[1,.4,.4])[i];
   pivot.scale.setScalar(k*size);
   pivot.position.set(cx+size*(x+.023*Math.sin(phase*.73)),cy+size*(y+.06*Math.sin(phase)),i?-1:1);
   pivot.rotation.set([.08,.22,-.17][i]+.06*Math.cos(phase),[-.39,-.62,.49][i]+.14*Math.sin(phase*.56),[-.21,.38,.47][i]+.075*Math.sin(phase-.8));
   animateSuit(u,t+i*1.43,0,false,1);u.shadow.visible=false;
   const wave=Math.pow(Math.max(0,Math.sin(phase*.66)),3);
   u.head.rotation.y=.19*Math.sin(phase-.55)-(i?0:.36*hover);
   u.head.rotation.x=.08*Math.sin(phase-.82)+(i?0:.12*hover);
   u.head.position.y=1.3+.025*Math.sin(phase-.33);
   u.arms.forEach((arm,j)=>{
    const sign=j?1:-1;
    arm.rotation.x=-.64+.4*Math.sin(phase-.6+j);
    arm.rotation.z=sign*(.57+.18*Math.cos(phase-.4+j)+(j===i%2?wave*(1.55+.29*Math.sin(phase*6)):0));
   });
   [u.fl,u.fr].forEach((foot,j)=>{
    foot.position.z=.12+.17*Math.sin(phase-1.2+j*Math.PI);
    foot.position.y=.14+.09*Math.sin(phase-1.2+j*Math.PI);
    foot.rotation.x=.31*Math.sin(phase+j*Math.PI);
   });
  });
  renderer.render(stage,camera);
 }
}

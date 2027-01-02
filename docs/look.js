// Quantized key and fill. Compute Fresnel from the camera ray (constant in orthographic views).
function suitPaint(color,finish='paint'){
 const mat=new THREE.MeshLambertMaterial({color,transparent:true});
 mat.customProgramCacheKey=()=>finish;
 mat.onBeforeCompile=shader=>{
  const glass=finish==='glass',trim=finish==='trim';
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 N=normalize(normal);
   vec3 V=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
   float edge=1.-clamp(dot(N,V),0.,1.);
   float key=dot(N,normalize(vec3(-.54,.76,.44)));
   float band=smoothstep(.05,.105,key);
   float shine=smoothstep(.71,.77,key);
   float rim=smoothstep(.22,.63,edge)*smoothstep(-.4,.42,N.y-N.x*.45);
   vec3 enamel=diffuseColor.rgb*mix(vec3(.36,.41,.58),vec3(.91,.94,.99),band);
   enamel=mix(enamel,diffuseColor.rgb*1.18+vec3(.055,.05,.03),shine);
   vec3 ink=vec3(.005,.007,.016);
   ${glass?`
   float stripe=N.y+.19*N.x;
   vec3 glassColor=mix(vec3(.004,.006,.019),vec3(.023,.039,.089),smoothstep(-.04,.34,stripe));
   glassColor+=vec3(.041,.092,.16)*smoothstep(.24,.27,stripe)*(1.-smoothstep(.37,.39,stripe));
   glassColor+=vec3(.18,.36,.49)*smoothstep(.53,.60,stripe);
   outgoingLight=glassColor+vec3(.12,.42,.65)*rim;
   `:`
   outgoingLight=mix(enamel,min(outgoingLight,vec3(1.)),.12);
   outgoingLight+=vec3(.26,.54,.77)*rim*${trim?'0.21':'0.47'};
   `}
   outgoingLight=mix(outgoingLight,ink,smoothstep(.66,.81,edge))+totalEmissiveRadiance;
   #include <opaque_fragment>`);
 };
 return mat;
}
const suitParts=new Map();
// Shared contact falloff. A soft footprint avoids a hard disk on patterned floors.
function bootShadow(){
 if(!suitParts.has('footprint')){
  const c=document.createElement('canvas');c.width=c.height=96;
  const ctx=c.getContext('2d'),fade=ctx.createRadialGradient(48,48,0,48,48,48);
  fade.addColorStop(0,'#05091bf0');fade.addColorStop(.45,'#05091baf');fade.addColorStop(1,'#05091b00');
  ctx.fillStyle=fade;ctx.fillRect(0,0,96,96);
  suitParts.set('footprint',new THREE.PlaneGeometry(1.4,1.03));
  suitParts.set('falloff',new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false}))
 }
 const mesh=new THREE.Mesh(suitParts.get('footprint'),suitParts.get('falloff'));
 mesh.rotation.x=-Math.PI/2;mesh.position.y=.017;mesh.renderOrder=-1;return mesh
}
function podModel(color,variant){
 const g=new THREE.Group(),head=new THREE.Group(),mat=suitPaint(color),dark=suitPaint(0x232637,'trim');
 const led=new THREE.MeshBasicMaterial({color:0xccff46,transparent:true});
 function part(parent,kind,m,x,y,z,w,h,d){
  if(!suitParts.has(kind))suitParts.set(kind,kind==='round'?new THREE.SphereGeometry(.5,20,14):kind==='ear'?new THREE.ConeGeometry(.5,1,5):new THREE.BoxGeometry());
  const a=new THREE.Mesh(suitParts.get(kind),m);a.position.set(x,y,z);a.scale.set(w,h,d);parent.add(a);return a
 }
 // Cross sections for the gaskets and suit fasteners. Slightly squared profiles
 // leave a continuous gasket around the visor instead of intersecting spheres.
 function shell(parent,key,m,x,y,z,w,h,d,rings,power=.72){
  if(!suitParts.has(key)){
   const vertices=[],indices=[],N=32,warp=t=>Math.sign(t)*Math.abs(t)**power;
   rings.forEach(([height,width,depth,bias=0],j)=>{
    for(let i=0;i<N;i++){
     const a=i*Math.PI*2/N,k=j*N+i,l=j*N+(i+1)%N;
     vertices.push(.5*width*warp(Math.sin(a)),height,bias+.5*depth*warp(Math.cos(a)));
     if(j)indices.push(k-N,l-N,k,l-N,l,k)
    }
   });
   const geo=new THREE.BufferGeometry();
   geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);
   geo.computeVertexNormals();suitParts.set(key,geo)
  }
  return part(parent,key,m,x,y,z,w,h,d)
 }
 const visor=[[-.5,0,0],[-.48,.58,.62],[-.38,.87,.9],[-.18,.99,1],[.17,1,1],[.39,.85,.91],[.49,.57,.6],[.5,0,0]];
 const metal=new THREE.MeshLambertMaterial({color:0xe6e5d8,transparent:true});
 const lens=suitPaint(0xffffff,'glass');
 const torsoPaint=suitPaint(color);torsoPaint.vertexColors=true;
 const armor=suitPaint(0xffffff);armor.vertexColors=true;
 const mount=(root,id,x,y,z,w,h,d)=>kitPart(root,id,x,y,z,w,h,d,color,armor);
 const body=kitPart(g,'PilotTorso',0,.664,0,.798,.78,.58,0xffffff,torsoPaint);
 fixture('flight-pack',g,armor,({kit,panel,arc})=>{
  panel(enamelInk,0,.67,-.316,.575,.55,.188);
  kit('battery',amber,0,.676,-.424,.43,.212,.47,0,Math.PI/2);
  for(const side of [-1,1]){
   panel(alloy,side*.25,.676,-.39,.079,.391,.16);
   arc(amber,[[side*.235,.834,-.4],[side*.285,.833,-.49],[side*.28,.64,-.51],[side*.22,.568,-.49]],.018);
   panel(enamelInk,side*.193,.524,-.477,.063,.13,.1);
  }
  panel(enamelInk,0,.692,-.53,.258,.146,.04);
  for(let i=-1;i<=1;i++)panel(i?pearl:amber,.062*i,.692,-.555,.041,.089,.014,-.36)
 });
 shell(g,'belt',dark,0,.445,0,.735,.13,.596,visor);
 part(g,'box',metal,0,.45,.299,.11,.071,.028);
 part(g,'box',dark,0,.679,.282,.042,.36,.041);
 shell(g,'neck',dark,0,.953,0,.8,.24,.72,visor);
 shell(g,'neck',metal,0,.905,0,.782,.069,.71,visor);
 head.position.y=1.3;g.add(head);
 const helmet=suitPaint(0xffffff);
 helmet.vertexColors=true;helmet.map=helmetPrint();
 kitPart(head,'PilotHead',0,.008,0,1.012,.853,.866,color,helmet);
 shell(head,'visor',dark,0,-.034,.292,.935,.615,.412,visor);
 shell(head,'visor',lens,0,-.026,.34,.886,.548,.363,visor);
 const eyes=[],feet=[],arms=[],legs=[],elbows=[],wrists=[];
 // Offset radio latch and raised seams on the flight harness.
 const brass=new THREE.MeshPhongMaterial({color:0xff912d,shininess:26,transparent:true});
 shell(g,'cuff',dark,-.175,.556,.29,.182,.171,.085,visor);
 part(g,'box',brass,-.175,.588,.336,.13,.042,.016);
 part(g,'box',dark,.16,.58,.287,.15,.085,.045);
 for(let k=0;k<3;k++)part(g,'box',metal,.12+k*.04,.583,.314,.014,.043,.01).rotation.z=-.35;
 for(const s of [-1,1]){
  const eye=part(head,'round',led,s*.149,-.034,.521,.077,.173,.029);
  eye.rotation.z=-s*.18;eyes.push(eye);
  const pod=(m,x,w,h)=>shell(head,'cuff',m,s*x,0,-.022,w,h,h*.91,visor);
  pod(dark,.472,.174,.421);
  // Nested ear seals follow the helmet rather than the flat cargo crates.
  pod(metal,.538,.126,.366);
  pod(dark,.581,.083,.293);
  pod(mat,.606,.045,.222);
  part(head,'box',brass,s*.553,-.103,.105,.055,.049,.074).rotation.x=.5;
  part(head,'box',dark,s*.625,0,0,.024,.113,.067);
  part(head,'box',led,s*.64,0,0,.01,.069,.023);
  for(let k=0;k<2;k++)part(head,'box',k?metal:brass,s*(.272+.032*k),-.113,.506-.009*k,.016,.048,.013).rotation.z=-.36;
  // Shoulder cuff and inset hinge keep the upper arm connected at full wave.
  part(g,'round',dark,.337*s,.819,0,.231,.226,.25);
  part(g,'box',dark,.194*s,.709,.248,.082,.394,.073).rotation.z=-s*.24;
  part(g,'box',metal,.198*s,.712,.291,.091,.062,.02).rotation.z=-s*.24;
  const arm=new THREE.Group();arm.rotation.order="ZXY";arm.position.set(.397*s,.835,0);g.add(arm);arms.push(arm);
  const side=s>0?'.L':'.R';
  mount(arm,'PilotShoulder'+side,.023*s,-.034,0,.321,.284,.34);
  mount(arm,'PilotArm'+side,.032*s,-.128,0,.199,.247,.21);
  // Keep the hinge centred on both shells. Local -Y is the limb direction.
  const joint=new THREE.Group();joint.rotation.order="ZXY";joint.position.set(.038*s,-.213,0);arm.add(joint);elbows.push(joint);
  part(joint,'round',dark,0,0,0,.197,.197,.197);
  shell(joint,'cuff',mat,0,-.081,0,.218,.181,.225,visor);
  shell(joint,'cuff',dark,0,-.143,0,.234,.089,.242,visor);
  part(joint,'box',led,0,-.143,.122,.088,.023,.012);
  const wrist=new THREE.Group();wrist.position.y=-.175;joint.add(wrist);wrists.push(wrist);
  wrist.rotation.y=-s*1.34;
  shell(wrist,'cuff',dark,0,-.046,0,.183,.142,.125,visor);
  mount(wrist,'PilotHand'+side,.012*s,-.085,0,.222,.194,.135);
  part(wrist,'box',metal,0,-.062,-.061,.123,.053,.019);
  part(arm,'box',dark,.028*s,-.044,.158,.178,.082,.028).rotation.z=-.12*s;
  for(let k=-1;k<=1;k++)part(arm,'box',k===1?brass:metal,(.028+k*.041)*s,-.044-.005*k,.175,.022,.047,.009).rotation.z=-.35;
  const leg=mount(g,'PilotLeg'+side,.17*s,.315,0,.174,.324,.191);legs.push(leg);
  const boot=new THREE.Group();boot.position.set(.181*s,.13,.04);g.add(boot);feet.push(boot);
  mount(boot,'PilotLowerLeg'+side,0,.075,-.052,.262,.239,.271);
  mount(boot,'PilotFoot'+side,0,-.023,.037,.318,.182,.452);
  fixture('sole',boot,armor,({panel})=>{
   panel(enamelInk,0,-.081,.035,.331,.067,.464);
   panel(alloy,0,-.046,.244,.225,.056,.048);
   for(let i=0;i<5;i++)panel(0x343345,0,-.116,i*.09-.143,.309,.026,.064)
  });
  part(boot,'box',metal,0,.055,.178,.155,.037,.041).rotation.x=-.54;
  part(boot,'box',brass,s*.148,.003,-.041,.037,.06,.091)
 }
 part(head,'round',metal,-.204,.133,.49,.174,.024,.027).rotation.z=-.17;
 part(head,'round',metal,-.316,.111,.464,.042,.022,.031).rotation.z=-.17;
 part(g,'box',led,.097,.787,.29,.104,.041,.021);
 // Each accessory is attached to the head joint. Share primitives between suits.
 const gear=new THREE.Group();head.add(gear);
 const flex=[1,5,12,15,16,17,19,28,29].includes(variant);

 const palette=new Map([["armor",armor],["brass",brass],["metal",metal],["lens",lens]]),rotors=[];
 gearFixture(variant,gear,armor,rotors);
 const shadow=bootShadow();g.add(shadow);
 // Opaque suits write their depth before the visor and shoulder detail. Ghost only when required.
 const materials=new Set();
 g.traverse(o=>{if(o.isMesh&&o!==shadow)materials.add(o.material)});
 for(const m of materials)m.transparent=false;
 g.userData={gear,flex,materials,legs,elbows,wrists,palette,rotors,mat:torsoPaint,dark,head,fl:feet[0],fr:feet[1],body,shadow,led,eyes,arms};return g
}
function samplePose(track,phase){
 const x=Math.min(1,Math.max(0,phase))*(track.length-1),i=Math.min(track.length-2,Math.floor(x));
 return (track[i]+(track[i+1]-track[i])*(x-i))/255
}
function pilotWave(u,index,progress,strength=1){
 const [lift,fold,sweep,tilt]=pilotPose.Wave,sign=index?1:-1;
 const up=1-samplePose(lift,progress),bend=samplePose(fold,progress),flick=samplePose(sweep,progress);
 // Blend toward a constrained salute, never stack the wave on the idle angles.
 const arm=u.arms[index],elbow=u.elbows[index],wrist=u.wrists[index];
 const raise=up*strength,open=bend*strength;
 arm.rotation.z+=(sign*1.41-arm.rotation.z)*raise;
 arm.rotation.x+=(-.18-arm.rotation.x)*raise;
 elbow.rotation.x+=(-.17-elbow.rotation.x)*open;
 elbow.rotation.z=sign*strength*(1.39*bend+1.58*(flick-.81*bend));
 wrist.rotation.y=-sign*1.34*(1-open);
 u.head.rotation.z-=sign*strength*.145*(1-samplePose(tilt,progress))
}
function fitThigh(leg,foot,sign){
 const hip=.444,ankle=foot.position.y+.056;
 const dz=foot.position.z-.04,dy=hip-ankle;
 leg.position.set(.17*sign,(hip+ankle)*.5,dz*.5);
 leg.rotation.x=-Math.atan2(dz,dy);
 leg.scale.y=Math.hypot(dz,dy)+.12
}
function animateSuit(u,t,w,moving,op){
 for(const m of u.materials){
  if(m.transparent!==(op<1)){m.transparent=op<1;m.needsUpdate=true}
  m.opacity=op
 }
 for(const rotor of u.rotors)rotor.rotation.y=t*6;
 u.led.opacity=op;u.shadow.visible=op===1;
 const dt=Math.max(0,Math.min(.1,t-(u.lastTime??t)));
 u.lastTime=t;
 const target=moving?1:0;
 u.blend=(u.blend??target)+(target-(u.blend??target))*(1-Math.exp(-19*dt));
 const blend=u.blend,cycle=w/(Math.PI*2),rest=(t/3.35)%1;
 const [stride,rise,bob,swing,twist]=pilotPose.Walking;
 const breathe=samplePose(pilotPose.Idle[0],rest)-.5;
 if(u.flex){
  // Pivot from the mounting ring, so the ornament never leaves the helmet.
  const angle=.042*breathe+.048*blend*Math.sin(w-.43);
  u.gear.rotation.z=angle;
  u.gear.position.set(.4*Math.sin(angle),.4*(1-Math.cos(angle)),0)
 }
 const heave=.03*breathe*(1-blend)+.042*blend*(samplePose(bob,cycle%1)-.36);
 u.head.rotation.set(-breathe*.056,(samplePose(pilotPose.Idle[1],rest)-.33)*.44*(1-blend),breathe*.052);
 u.head.position.y=1.3+heave;
 u.body.rotation.y=(samplePose(twist,cycle%1)-.5)*.16*blend;
 u.body.scale.y=.78+heave;
 u.body.position.y=.664+heave*.5;
 const blink=Math.max(0,1-Math.abs(t%4.8-.11)/.105);
 u.eyes.forEach(a=>a.scale.y=.173-.145*blink*blink);
 for(let i=0;i<2;i++){
  const sign=i?1:-1,phase=(cycle+(i?0:.5))%1;
  const foot=i?u.fr:u.fl,leg=u.legs[i];
  const lift=Math.max(0,(samplePose(rise,phase)-.055)/.945)*blend;
  const advance=(samplePose(stride,phase)-.5)*.43*blend;
  foot.position.set(sign*.181,.13+.118*lift,.04+advance);
  foot.rotation.x=lift*(.18-advance*1.45);
  // Match the upper leg to the animated boot socket.
  fitThigh(leg,foot,sign);
  const arm=u.arms[i],sway=samplePose(swing,phase)-.5;
  arm.position.y=.835+heave*.68;
  arm.rotation.set(sway*.98*blend+.025+.04*breathe,0,sign*(.144+.05*breathe),'ZXY');
  u.wrists[i].rotation.y=-sign*1.34;
  u.elbows[i].rotation.set(-.23-.17*blend+.13*sway*blend,0,0,'ZXY')
 }
}
function buildObservatory(scene,stage){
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
 // A wide orbital sunrise, seen through an armoured panoramic window.
 const c=document.createElement('canvas');c.width=2048;c.height=512;
 const q=c.getContext('2d'),sky=q.createLinearGradient(0,0,2048,320);
 ['#090f25','#3d326a','#10172f','#05091a'].forEach((color,i)=>sky.addColorStop(i/3,color));
 q.fillStyle=sky;q.fillRect(0,0,2048,512);
 for(let i=0;i<1600;i++){
  const x=Math.random()*2048,y=Math.random()*512,r=Math.random()**6*2+.6;
  q.fillStyle=i%3?'#eef8ff':'#93bafd';q.fillRect(x,y,r,r)
 }
 const planet=q.createRadialGradient(1260,1300,0,1260,1300,1250);
 for(const [stop,color] of [[0,'#0e112b'],[.68,'#171537'],[.79,'#432542'],[.86,'#bf5263'],[.892,'#ffad68'],[.90,'#fffada'],[.906,'#ffb781'],[.92,'#f6776166'],[1,'#ee614400']])planet.addColorStop(stop,color);
 q.fillStyle=planet;q.fillRect(0,0,2048,512);
 q.save();q.beginPath();q.arc(1260,1300,1115,0,7);q.clip();
 for(let i=0;i<370;i++){
  q.beginPath();const a=Math.random()*2.2-2.65;
  q.arc(1260,1300,850+Math.random()*267,a,a+.004+Math.random()*.07);q.strokeStyle=i%2?'#ffeecc33':'#41193344';q.lineWidth=1+Math.random()*5;q.stroke()
 }
 q.restore();
 const landscape=stage?.anchors,cold=stage===STAGES.frost;
 if(landscape){
  drawLandscape(q,cold);
  warm.color.setHex(cold?0x59ddff:0xff5522);cool.color.setHex(cold?0xf1ffff:0xffbe34)
 }
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(12,2.9),new THREE.MeshBasicMaterial({map:tex}));
 sign.position.set(0,1.45,.08);group.add(sign);
 const flight=kitPart(group,cold?'lander_B':landscape?'lander_A':'spaceCraft3',0,1.63,.31,landscape?1.08:1.64,landscape?.84:.57,.35,cold?0x38cdff:0xff642f);
 flight.rotation.x=.24;flight.rotation.z=-.13;
 const moon=new THREE.Mesh(new THREE.SphereGeometry(.19,32,20),new THREE.MeshLambertMaterial({color:0x9b91d2}));
 moon.position.set(-1.52,1.98,.31);group.add(moon);moon.visible=!landscape;
 for(const side of [-1,1]){
  for(const x of [2.16,4.6]){
   const strut=box(side*x,1.5,.29,.16,3.24,.4,0x111622);strut.rotation.z=side*.21;
   box(side*x,1.5,.5,.036,2.81,.02,0x344257).rotation.z=side*.21;
   box(side*(x-.22),2.55,.52,.052,.36,.025,0x8cf6ff,true).rotation.z=side*.21
  }
  for(let i=0;i<3;i++){
   const x=side*(2.3+i*1.24);
   box(x,.38,.48,1.16,.76,.69,0x263449);
   box(x,.8,.57,1.17,.16,.71,0x131621).rotation.x=.34;
   box(x,.86,.56,.89,.063,.51,landscape&&!cold?0xbb5325:0x207888,true).rotation.x=.34;
   for(let j=0;j<4;j++)box(x-.32+j*.21,.814,.83,.14,.04,.06,j===i?0xffac45:0x99ffed,true)
  }
 }
 box(0,2.83,.44,12,.35,.85,0x0d1826);
 box(0,.18,.46,12,.36,.84,0x0f1726);
 box(0,.33,.89,12,.04,.04,0xff964a,true);
 box(0,.61,.81,3.6,.07,.1,0x72899f);
 for(const x of [-1.52,0,1.52])box(x,.47,.8,.06,.34,.08,0x243044);
 const plane=new THREE.Mesh(new THREE.PlaneGeometry(10,3),new THREE.MeshBasicMaterial({transparent:true,opacity:.15,color:cold?0x79ddff:0xfe8051,blending:THREE.AdditiveBlending,depthWrite:false}));
 plane.rotation.x=-Math.PI/2;plane.position.set(0,.007,2.5);group.add(plane);
 const specs=[];
 if(landscape){
  const geo=new THREE.BufferGeometry();
  for(let j=0;j<125;j++)specs.push(11.9*(Math.random()-.5),2.6*Math.random(),.14+.15*Math.random());
  geo.setAttribute('position',new THREE.Float32BufferAttribute(specs,3));
  group.add(new THREE.Points(geo,new THREE.PointsMaterial({color:cold?0xefffff:0xffbe43,size:cold?.037:.054})));
  specs.data=geo.attributes.position
 }
 return (t,off)=>{
  const phase=t*(landscape?.29:.23),drift=Math.sin(phase);
  flight.position.x=(landscape?.86:1.18)*drift;
  flight.position.y=1.61+.09*Math.sin(phase*2-.4);
  flight.rotation.z=-.11-.19*Math.cos(phase-.18);
  flight.rotation.y=.26*Math.cos(phase+.16);
  if(specs.data){
   for(let i=0;i<specs.length;i+=3){
    specs.data.setY(i/3,(specs[i+1]+(cold?-1:1)*t*(.22+.043*(i%8))%2.6+2.6)%2.6);
    specs.data.setX(i/3,specs[i]+.16*Math.sin(t+i))
   }
   specs.data.needsUpdate=true
  }
  warm.intensity=off?0:7+.45*Math.sin(t);cool.intensity=off?0:5;plane.visible=!off;moon.position.x=-1.25+.45*Math.sin(t*.08);moon.position.y=2.02+.09*Math.cos(t*.12)}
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
  const tall=aspect<=1,size=tall?Math.min(aspect*.95,.416):Math.min(aspect*.455,.72);
  camera.left=-aspect;camera.right=aspect;camera.updateProjectionMatrix();
  const cx=tall?0:aspect*.43,cy=tall?.378:-.024;
  const focus=!still&&document.querySelector('.play:hover,.play:focus-visible');
  hover+=(Number(!!focus)-hover)*.14;
  cast.forEach(({pivot,u},i)=>{
   const phase=t*(1.38+i*.17)+i*2.5;
   const spread=Math.min(.95,aspect/size-.29);
   const x=(tall?[0,spread,-spread]:[0,.91,-1.01])[i];
   const y=(tall?[0,.58,-.71]:[0,.56,-.62])[i];
   const k=(tall?[.93,.305,.305]:[1,.4,.4])[i];
   pivot.scale.setScalar(k*size);
   pivot.position.set(cx+size*(x+.023*Math.sin(phase*.73)),cy+size*(y+.06*Math.sin(phase)),i?-1:1);
   pivot.rotation.set([.08,.22,-.17][i]+.06*Math.cos(phase),[-.39,-.62,.49][i]+.14*Math.sin(phase*.56),[-.21,.38,.47][i]+.075*Math.sin(phase-.8));
   animateSuit(u,t+i*1.43,0,false,1);u.shadow.visible=false;
   const greeting=(phase%7.5)/2.78;
   u.head.rotation.y-=(i?0:.36*hover);
   u.head.rotation.x+=(i?0:.12*hover);
   u.arms.forEach((arm,j)=>{
    arm.rotation.x=-.14+.12*Math.sin(phase-.6+j);
    arm.rotation.z=(j?1:-1)*(.255+.07*Math.cos(phase-.4+j))
   });
   if(greeting<1)pilotWave(u,i%2,greeting);
   [u.fl,u.fr].forEach((foot,j)=>{
    foot.position.z=.12+.17*Math.sin(phase-1.2+j*Math.PI);
    foot.position.y=.14+.09*Math.sin(phase-1.2+j*Math.PI);
    foot.rotation.x=.24*Math.sin(phase+j*Math.PI);
    fitThigh(u.legs[j],foot,j?1:-1);
   });
  });
  renderer.render(stage,camera);
 }
}
// Sprite size is constant on screen in a match and world-sized in the hangar.
// Measure the animated silhouette in the same projection as the next render.
function attachCallsign(model,tag){
 const parts=[];
 model.traverse(o=>{
  if(!o.isMesh||o===model.userData.shadow)return;
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
  parts.push(o)
 });
 tag.position.y=1.65;
 tag.frustumCulled=false;
 // Keep the same projected position and fog, but put the text in front of
 // overhead fixtures. Match cameras also require a clear path to the wearer.
 if(!tag.material.sizeAttenuation)tag.material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('projectionMatrix * mvPosition;',
   'projectionMatrix * vec4(mvPosition.xyz * 0.64, 1.0);')
 };
 model.add(tag);
 model.userData.callsign={parts,tag}
}
const placeCallsigns=(()=>{
 const vp=new THREE.Matrix4(),clip=new THREE.Matrix4(),anchor=new THREE.Vector3();
 return (camera,models,height,enabled=true,clearPath)=>{
  camera.updateMatrixWorld();
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  for(const model of models){
   if(!model.visible)continue;
   const {tag,parts}=model.userData.callsign;
   tag.visible=false;
   if(!enabled)continue;
   if(clearPath&&!clearPath(camera.position.x,camera.position.z,model.position.x,model.position.z))continue;
   model.updateMatrixWorld(true);
   anchor.setFromMatrixPosition(tag.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
   const depth=-anchor.z;
   if(depth<=camera.near||depth>=camera.far)continue;
   anchor.applyMatrix4(camera.projectionMatrix);
   if(Math.abs(anchor.x)>1.5||anchor.y>1)continue;
   let top=-Infinity;
   // A projected box reaches its highest point at one of its eight corners.
   // Reuse local boxes even for rotating gear; never include the sprite itself.
   for(const part of parts){
    const {min,max}=part.geometry.boundingBox;
    const e=clip.multiplyMatrices(vp,part.matrixWorld).elements;
    for(let i=0;i<8;i++){
     const x=i&1?max.x:min.x,y=i&2?max.y:min.y,z=i&4?max.z:min.z;
     const w=e[3]*x+e[7]*y+e[11]*z+e[15];
     if(w>0)top=Math.max(top,(e[1]*x+e[5]*y+e[9]*z+e[13])/w)
    }
   }
   const h=tag.scale.y*camera.projectionMatrix.elements[5]/
    (camera.isPerspectiveCamera&&tag.material.sizeAttenuation?depth:1);
   const bottom=top+Math.max(6/height,.12*h);
   if(!Number.isFinite(bottom)||bottom>=1||bottom+h<=-1)continue;
   // Move the quad, retaining depth testing at the character's distance.
   tag.center.y=(anchor.y-bottom)/h;
   tag.visible=true
  }
 }
})();

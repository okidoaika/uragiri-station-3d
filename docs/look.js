// Character materials retain Three's fog, transparency and kill-target emission.
function suitPaint(color){
 const mat=new THREE.MeshLambertMaterial({color,transparent:true});
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float lightBand = dot(normal,normalize(vec3(-.52,.78,.42)));
   float tone = .40 + .48*smoothstep(.06,.09,lightBand) + .45*smoothstep(.66,.70,lightBand);
   float edge = 1.-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.,1.);
   vec3 lit = diffuseColor.rgb * tone * mix(vec3(.62,.68,.96),vec3(1.,.97,.88),step(.06,lightBand));
   outgoingLight = mix(outgoingLight,lit,.77) + totalEmissiveRadiance*.77;
   outgoingLight += vec3(.26,.51,.68)*pow(edge,3.25);
   outgoingLight *= 1.-.95*smoothstep(.69,.73,edge);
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
 const g=new THREE.Group(),head=new THREE.Group(),mat=suitPaint(color),dark=suitPaint(0x232637);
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
 const lens=new THREE.MeshPhongMaterial({color:0x101427,specular:0x63758e,shininess:68,transparent:true});
 mat.vertexColors=true;
 const armor=suitPaint(0xffffff);armor.vertexColors=true;
 const mount=(root,id,x,y,z,w,h,d)=>kitPart(root,id,x,y,z,w,h,d,color,armor);
 const body=kitPart(g,'PilotTorso',0,.664,0,.798,.78,.58,0xffffff,mat);
 mount(g,'cargo_B_packed',0,.691,-.353,.597,.663,.319);
 mount(g,'containers_B',0,.709,-.494,.477,.099,.46).rotation.x=Math.PI/2;
 shell(g,'belt',dark,0,.445,0,.735,.13,.596,visor);
 part(g,'box',metal,0,.45,.299,.11,.071,.028);
 part(g,'box',dark,0,.679,.282,.042,.36,.041);
 shell(g,'neck',dark,0,.953,0,.8,.24,.72,visor);
 shell(g,'neck',metal,0,.905,0,.782,.069,.71,visor);
 head.position.y=1.3;g.add(head);
 mount(head,'PilotHead',0,.008,0,1.012,.853,.866);
 shell(head,'visor',dark,0,-.034,.292,.935,.615,.412,visor);
 shell(head,'visor',lens,0,-.026,.34,.886,.548,.363,visor);
 const eyes=[],feet=[],arms=[],legs=[],elbows=[];
 // Offset radio latch and raised seams on the flight harness.
 const brass=new THREE.MeshPhongMaterial({color:0xff912d,shininess:26,transparent:true});
 shell(g,'cuff',dark,-.175,.556,.29,.182,.171,.085,visor);
 part(g,'box',brass,-.175,.588,.336,.13,.042,.016);
 part(g,'box',dark,.16,.58,.287,.15,.085,.045);
 for(let k=0;k<3;k++)part(g,'box',metal,.12+k*.04,.583,.314,.014,.043,.01).rotation.z=-.35;
 shell(g,'cuff',dark,0,.67,-.52,.32,.29,.056,visor);
 for(let k=-1;k<=1;k++)part(g,'box',k?metal:brass,0,.67+k*.059,-.55,.21,.026,.015);
 for(const s of [-1,1]){
  const eye=part(head,'round',led,s*.149,-.034,.521,.077,.173,.029);
  eye.rotation.z=-s*.18;eyes.push(eye);
  const pod=(m,x,w,h)=>shell(head,'cuff',m,s*x,0,-.022,w,h,h*.91,visor);
  pod(dark,.472,.174,.421);
  const ear=mount(head,'cargo_A',s*.549,.002,-.026,.112,.366,.335);
  ear.rotation.x=.22*s;
  pod(mat,.594,.032,.194);
  part(head,'box',brass,s*.553,-.103,.105,.055,.049,.074).rotation.x=.5;
  part(head,'box',dark,s*.602,0,0,.024,.113,.067);
  part(head,'box',led,s*.616,0,0,.01,.069,.023);
  part(head,'box',metal,s*.293,-.123,.502,.069,.014,.009).rotation.y=s*.38;
  if(variant===0){
   part(head,'ear',dark,s*.30,.38,0,.34,.46,.26).rotation.z=-s*.32;
   part(head,'ear',mat,s*.30,.39,.048,.21,.31,.22).rotation.z=-s*.32;
  }
  part(g,'box',dark,.194*s,.709,.248,.082,.394,.073).rotation.z=-s*.24;
  part(g,'box',metal,.198*s,.712,.291,.091,.062,.02).rotation.z=-s*.24;
  const arm=new THREE.Group();arm.position.set(.397*s,.835,0);g.add(arm);arms.push(arm);
  const side=s>0?'.L':'.R';
  mount(arm,'PilotShoulder'+side,.023*s,-.034,0,.321,.284,.34);
  mount(arm,'PilotArm'+side,.047*s,-.152,0,.196,.31,.23);
  shell(arm,'cuff',dark,.041*s,-.242,0,.245,.103,.243,visor);
  const joint=new THREE.Group();joint.position.set(.044*s,-.236,0);arm.add(joint);elbows.push(joint);
  mount(joint,'PilotHand'+side,.008*s,-.133,0,.249,.348,.276);
  part(joint,'box',led,0,-.059,.124,.092,.031,.014);
  part(arm,'box',s<0?brass:dark,.167*s,-.053,0,.036,.093,.15).rotation.z=.14*s;
  const leg=mount(g,'PilotLeg'+side,.17*s,.315,0,.174,.324,.191);legs.push(leg);
  const boot=new THREE.Group();boot.position.set(.181*s,.13,.04);g.add(boot);feet.push(boot);
  mount(boot,'PilotLowerLeg'+side,0,.075,-.052,.262,.239,.271);
  mount(boot,'PilotFoot'+side,0,-.023,.037,.318,.182,.452);
  mount(boot,'cargo_B_packed',0,-.092,.035,.33,.074,.465);
  part(boot,'box',metal,0,.055,.178,.155,.037,.041).rotation.x=-.54;
  part(boot,'box',brass,s*.148,.003,-.041,.037,.06,.091)
 }
 part(head,'round',metal,-.211,.144,.484,.153,.029,.027).rotation.z=.18;
 part(g,'box',led,.097,.787,.29,.104,.041,.021);
 if(variant===1){
  part(head,'box',dark,.415,.315,0,.042,.5,.042).rotation.z=-.17;
  part(head,'round',led,.455,.55,0,.111,.111,.111)
 }
 if(variant===2){
  part(head,'round',dark,0,.29,.22,.97,.10,.76);
  part(head,'round',mat,0,.34,0,.90,.42,.86)
 }
 if(variant===3){
  for(const side of [-1,1]){
   part(head,'round',dark,.34*side,.30,0,.36,.41,.27);
   part(head,'round',led,.34*side,.30,.065,.23,.28,.18)
  }
 }
 if(variant===4){
  part(head,'round',dark,0,.32,0,1.03,.37,.98);
  part(head,'round',mat,0,.40,0,.92,.35,.83);
  part(head,'round',led,0,.56,0,.19,.19,.19);
 }
 if(variant===5){
  for(const side of [-1,1]){
   part(head,'box',dark,.32*side,.39,0,.21,.68,.18).rotation.z=-side*.32;
   part(head,'box',led,.34*side,.44,.096,.097,.4,.03).rotation.z=-side*.32
  }
 }
 // Each accessory is attached to the head joint. Share primitives between suits.
 const gear=new THREE.Group();head.add(gear);
 const gold=0xffb035,ivory=0xfff2ce,red=0xff404e,mint=0x52dc80,sky=0x58ceff,pink=0xff759d;
 const palette=new Map([["armor",armor],["brass",brass],["metal",metal],["lens",lens]]),rotors=[];
 function add(kind,col,x,y,z,w,h,d,rz=0,parent=gear){
  if(typeof col==='number'){
   if(!palette.has(col))palette.set(col,new THREE.MeshLambertMaterial({color:col,transparent:true}));
   col=palette.get(col)
  }
  if(!suitParts.has(kind)&&kind==='disc')suitParts.set(kind,new THREE.CylinderGeometry(.5,.5,1,24));
  if(!suitParts.has(kind)&&kind==='hoop')suitParts.set(kind,new THREE.TorusGeometry(.46,.04,7,32));
  const a=part(parent,kind,col,x,y,z,w,h,d);a.rotation.z=rz;return a
 }
 const ball=(...args)=>add('round',...args),plate=(...args)=>add('disc',...args);
 const pair=f=>[-1,1].forEach(f);
 function brim(col,size=1.1){plate(col,0,.338,0,size,.06,size*.96)}
 function eyesOn(y,z){pair(s=>ball(dark,s*.079,y,z,.047,.061,.036))}
 switch(variant){
  case 6:
   plate(gold,0,.411,0,.74,.15,.74);
   for(let j=0;j<7;j++){
    const a=j*Math.PI*2/7;
    add('ear',gold,.299*Math.sin(a),.54,.299*Math.cos(a),.22,.27,.2);
    ball(ivory,.299*Math.sin(a),.66,.299*Math.cos(a),.064,.064,.064)
   }
   add('box',red,0,.43,.382,.096,.096,.04,.785);break;
  case 7:
   brim(dark);plate(dark,0,.56,0,.67,.45,.67);plate(red,0,.426,0,.69,.092,.69);plate(dark,0,.79,0,.74,.04,.74);break;
  case 8:
   brim(0x602db3,1.24);add('ear',0x522991,-.043,.58,0,.85,.69,.85,.23);
   plate(gold,0,.4,0,.75,.058,.75);ball(gold,-.147,.873,0,.11,.11,.11);break;
  case 9:
   ball(red,-.07,.374,0,.99,.307,.84,.24);plate(dark,0,.3,0,.78,.065,.79);
   ball(ivory,.213,.397,.35,.112,.11,.05);break;
  case 10:
   plate(ivory,0,.45,0,.74,.26,.71);
   for(let j=-1;j<2;j++)ball(ivory,j*.27,.635-.05*Math.abs(j),0,.49,.46,.7);break;
  case 11:
   brim(0xe6a83a,1.35);ball(0xffcb6c,0,.4,0,.81,.52,.8);plate(red,0,.422,0,.819,.084,.82);break;
  case 12:
   add('box',mint,0,.565,0,.05,.34,.05);
   pair(s=>ball(s>0?mint:0xc0fb43,s*.16,.7,0,.41,.16,.22,s*.49));break;
  case 13:
   for(let j=-2;j<=2;j++){
    const x=j*.19,y=.49-j*j*.054,z=.33-j*j*.041;
    for(let k=0;k<5;k++)ball(j%2?pink:ivory,x+.088*Math.sin(k*1.257),y+.088*Math.cos(k*1.257),z,.115,.115,.1);
    ball(gold,x,y,z+.057,.125,.125,.079)
   }break;
  case 14:
   plate(ivory,0,.436,0,.52,.18,.5);ball(red,0,.617,0,1.13,.49,.97);
   for(let j=-1;j<=1;j++)ball(ivory,j*.279,.703,.426-Math.abs(j)*.063,.161,.146,.061);break;
  case 15:
   plate(0xd47c4a,0,.452,0,.55,.147,.47);ball(mint,0,.677,0,.266,.55,.266);
   pair(s=>{ball(mint,.154*s,.616,0,.25,.1,.11);ball(mint,.237*s,.687,0,.107,.23,.12)});
   ball(pink,.099,.9,0,.15,.15,.15);break;
  case 16:
   ball(gold,0,.619,0,.52,.496,.51);eyesOn(.65,.242);ball(0xff7026,0,.562,.255,.15,.085,.101);
   pair(s=>ball(ivory,s*.237,.554,0,.141,.153,.22));break;
  case 17:
   ball(0xff7830,.06,.614,0,.68,.356,.41);ball(ivory,.22,.665,.177,.108,.108,.066);ball(dark,.22,.665,.211,.055,.055,.036);
   pair(s=>ball(red,-.31,.604+s*.078,0,.32,.14,.169,-s*.51));add('ear',red,0,.79,0,.23,.157,.16);break;
  case 18:{
   plate(dark,0,.568,0,.06,.31,.06);
   const rotor=new THREE.Group();gear.add(rotor);rotor.position.y=.737;rotors.push(rotor);
   pair(s=>add('round',s>0?red:sky,s*.26,0,0,.57,.061,.21,0,rotor));ball(gold,0,.764,0,.14,.14,.14);break}
  case 19:
   ball(0xa294ff,0,.654,0,.52,.52,.52);add('hoop',gold,0,.66,0,1,.94,1,.32).rotation.x=1.21;break;
  case 20:
   plate(dark,0,.515,0,.107,.28,.1);ball(ivory,0,.665,0,.717,.12,.54,.52);
   add('box',dark,-.056,.752,0,.033,.26,.033,.52);ball(red,-.12,.87,0,.109,.11,.11);break;
  case 21:
   brim(gold,.999);ball(gold,0,.35,0,.914,.585,.864);
   add('box',0xffce47,0,.535,0,.123,.233,.703);ball(dark,0,.398,.403,.261,.25,.097);ball(led,0,.398,.45,.171,.171,.049);break;
  case 22:
   plate(dark,0,.273,0,.944,.106,.899);
   pair(s=>{ball(dark,s*.215,.301,.35,.421,.328,.189);ball(sky,s*.215,.301,.397,.333,.246,.137);ball(ivory,s*.215-.062,.354,.463,.073,.07,.03)});break;
  case 23:
   plate(dark,0,.444,0,.624,.1,.56);ball(red,0,.557,0,.5,.419,.45);plate(0xff8958,0,.533,0,.524,.07,.486);
   ball(ivory,-.079,.65,.166,.063,.125,.042,-.25);break;
  case 24:
   pair(s=>{add('ear',red,.343*s,.412,0,.337,.53,.28,-.55*s);add('ear',dark,.439*s,.629,0,.174,.282,.179,.17*s)});break;
  case 25:
   add('hoop',gold,0,.697,0,.841,.851,1.3).rotation.x=1.3;
   pair(s=>{for(let i=0;i<3;i++)ball(ivory,(.49-i*.046)*s,.21+i*.106,0,.536,.146,.163,s*(.48+i*.19))});break;
  case 26:
   for(let j=-2;j<=2;j++)add('ear',j%2?pink:red,0,.586-.035*j*j,j*.168,.251,.495,.282).rotation.x=j*.265;break;
  case 27:
   ball(0x7789a1,0,.331,0,.916,.422,.944);brim(gold,.94);
   pair(s=>{ball(ivory,s*.51,.336,0,.417,.2,.222,s*.331);add('ear',ivory,.657*s,.469,0,.165,.337,.183,-s*.155)});break;
  case 28:
   pair(s=>ball(pink,s*.209,.507,.198,.469,.322,.238,s*.355));
   ball(red,0,.483,.267,.204,.215,.2);break;
  case 29:
   ball(ivory,0,.568,0,.441,.376,.427);ball(ivory,0,.808,0,.335,.331,.334);eyesOn(.843,.135);
   plate(red,0,.686,0,.335,.06,.322);ball(0xff7925,0,.79,.18,.073,.071,.114);break
 }
 const shadow=bootShadow();g.add(shadow);
 g.userData={legs,elbows,palette,rotors,mat,dark,head,fl:feet[0],fr:feet[1],body,shadow,led,eyes,arms};return g
}
function animateSuit(u,t,w,moving,op){
 for(const m of u.palette.values())m.opacity=op;
 for(const rotor of u.rotors)rotor.rotation.y=t*6;
 u.led.opacity=op;u.shadow.visible=op===1;
 u.head.rotation.z=.038*Math.tanh(1.4*Math.sin(t*2.25-.35));
 const blink=Math.max(0,1-Math.abs(t%4.8-.11)/.105);
 u.eyes.forEach(a=>a.scale.y=.173-.145*blink*blink);
 u.arms.forEach((a,i)=>a.rotation.x=(i?1:-1)*(moving?.56*Math.sin(w):.07*Math.sin(t*2-.4)));
 for(let i=0;i<2;i++){
  const phase=w+i*Math.PI,swing=moving?Math.sin(phase):0;
  const foot=i?u.fr:u.fl,leg=u.legs[i];
  // Lift only on the forward pass. The other sole stays planted.
  const lift=moving?Math.max(0,Math.cos(phase)):0;
  foot.position.set(i?.181:-.181,.13+.075*lift,.04+.157*swing);
  foot.rotation.x=lift*(.24-.38*swing);
  leg.position.z=.073*swing;leg.rotation.x=-.43*swing;
  leg.scale.y=.324-.061*lift+.031*swing*swing;
  u.elbows[i].rotation.x=moving?-.32+.23*swing:-.19-.06*Math.sin(t*2-.8)
 }
 u.body.scale.y=.78+.027*Math.tanh(1.45*Math.sin(t*2));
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
  flight.position.x=landscape?.76*Math.sin(t*.26):1.09*Math.sin(t*.22);
  flight.position.y=1.61+.12*Math.sin(t*.8);
  flight.rotation.z=-.16+.09*Math.cos(t*.46);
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
   const beat=(phase*.66)%(Math.PI*2);
   const prep=Math.max(0,1-Math.abs(beat-.36)/.36);
   const lift=Math.min(1,Math.max(0,(beat-.36)/.52));
   const release=Math.min(1,Math.max(0,(beat-2.03)/.94));
   const wave=lift*lift*(3-2*lift)*(1-release*release*(3-2*release))-.115*prep;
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
    u.legs[j].position.z=foot.position.z*.47;
    u.legs[j].rotation.x=-foot.position.z*1.9;
    foot.position.y=.14+.09*Math.sin(phase-1.2+j*Math.PI);
    foot.rotation.x=.31*Math.sin(phase+j*Math.PI);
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

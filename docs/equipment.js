// A fixture is baked into one indexed mesh. Moving parts are separate fixtures.
// Work in metres, +Z forward. Preserve normals across curves, split at hard folds.
function fixture(id,root,material,build){
 const key='fixture/'+id;
 if(!suitParts.has(key)){
  const points=[],normals=[],colors=[],indices=[];
  const m=new THREE.Matrix4(),normal=new THREE.Matrix3(),v=new THREE.Vector3();
  const scale=new THREE.Vector3(),offset=new THREE.Vector3(),q=new THREE.Quaternion(),angle=new THREE.Euler();
  function put(g,c,x=0,y=0,z=0,w=1,h=1,d=1,rz=0,rx=0,ry=0){
   m.compose(offset.set(x,y,z),q.setFromEuler(angle.set(rx,ry,rz,'ZXY')),scale.set(w,h,d));
   normal.getNormalMatrix(m);
   const base=points.length/3,attr=g.attributes,col=new THREE.Color(c);
   for(let i=0;i<attr.position.count;i++){
    v.fromBufferAttribute(attr.position,i).applyMatrix4(m).toArray(points,points.length);
    v.fromBufferAttribute(attr.normal,i).applyNormalMatrix(normal).toArray(normals,normals.length);
    if(attr.color)col.fromBufferAttribute(attr.color,i);
    col.toArray(colors,colors.length)
   }
   const a=g.index?.array;
   for(let i=0;i<(a?.length??attr.position.count);i++)indices.push(base+(a?a[i]:i))
  }
  const globe=new THREE.SphereGeometry(.5,16,10);
  const oval=(...args)=>put(globe,...args);
  const arc=(c,pts,r=.012,loop=false)=>{
   const path=new THREE.CatmullRomCurve3(pts.map(a=>new THREE.Vector3(...a)),loop);
   put(new THREE.TubeGeometry(path,Math.max(6,pts.length*2),r,6,loop),c)
  };
  const cut=(c,pts,depth,x,y,z,rz=0,rx=0,ry=0,b=.009)=>{
   const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p)));
   const g=new THREE.ExtrudeGeometry(s,{depth:depth-2*b,bevelSegments:2,bevelSize:b,bevelThickness:b});
   g.translate(0,0,b-depth*.5);put(g,c,x,y,z,1,1,1,rz,rx,ry)
  };
  const panel=(c,x,y,z,w,h,d,rz=0,rx=0,ry=0)=>{
   const b=Math.min(.013,w*.14,h*.14,d*.23),a=w/2-b,k=h/2-b,t=Math.min(a,k)*.31;
   cut(c,[[-a+t,-k],[a-t,-k],[a,-k+t],[a,k-t],[a-t,k],[-a+t,k],[-a,k-t],[-a,-k+t]],d,x,y,z,rz,rx,ry,b)
  };
  // Horizontal rings [height, radius, centre offset, side tilt, fore/aft tilt].
  function form(c,rings,depth=1,x=0,z=0,folds=0,amount=0){
   const pos=[],idx=[],n=Math.max(32,folds*6);
   rings.forEach(([y,r,cx=0,lean=0,bow=0],j)=>{
    for(let i=0;i<n;i++){
     const t=i*2*Math.PI/n,a=Math.sin(t),b=Math.cos(t);
     const radius=r*(1+amount*Math.cos(t*folds));
     pos.push(x+cx+radius*a,y+lean*a+bow*b,z+depth*radius*b);
     const k=j*n+i,l=j*n+(i+1)%n;
     if(j)idx.push(k-n,l-n,k,l-n,l,k)
    }
   });
   const g=new THREE.BufferGeometry();
   g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();put(g,c)
  }
  function band(c,y,r,h,depth=1,x=0,z=0){
   const b=Math.min(.016,h*.24,r*.22),a=y-h/2,k=y+h/2;
   form(c,[[a,0],[a,r-b],[a+b,r],[k-b,r],[k,r-b],[k,0]],depth,x,z)
  }
  function rim(c,x,y,z,r,wire,rx=0,ry=0,rz=0){
   put(new THREE.TorusGeometry(r,wire,7,32),c,x,y,z,1,1,1,rz,rx,ry)
  }
  function kit(name,tint,...args){put(kitGeometry(name,tint),0xffffff,...args)}
  build({oval,cut,panel,arc,form,band,rim,kit});
  const g=new THREE.BufferGeometry();
  for(const [name,data] of [['position',points],['normal',normals],['color',colors]])g.setAttribute(name,new THREE.Float32BufferAttribute(data,3));
  g.setIndex(indices);g.computeBoundingSphere();suitParts.set(key,g)
 }
 const mesh=new THREE.Mesh(suitParts.get(key),material);mesh.name=key;root.add(mesh);return mesh
}
const enamelInk=0x18192a,pearl=0xfff4d8,alloy=0x909bb5,amber=0xffb322,vermillion=0xff5327,cyanGlass=0x55ecff;
function gearFixture(id,gear,armor,rotors){
 const black=enamelInk,white=pearl,grey=alloy,gold=amber,red=0xef323e,orange=vermillion,blue=0x4174ef,cyan=cyanGlass;
 const green=0x44cf84,lime=0xc8ff2f,pink=0xff6caa,plum=0x6640c6,navy=0x2c3047;
 const sides=fn=>[-1,1].forEach(fn),pi=Math.PI;
 const ringPts=(n,fn)=>Array.from({length:n},(_,i)=>fn(2*pi*i/n,i));
 fixture('headgear'+id,gear,armor,({oval:ball,cut,panel,arc,form,band,rim,kit})=>{
  const star=(x,y,z,r,c=gold)=>cut(c,ringPts(10,(t,i)=>[Math.sin(t)*r*(i%2?.5:1),Math.cos(t)*r*(i%2?.5:1)]),.025,x,y,z,0,0,0,.004);
  const dot=(x,y,z,r,c=white)=>ball(c,x,y,z,r,r,r);
  function mount(r=.21){
   band(black,.395,r+.014,.086);band(grey,.444,r,.041);band(orange,.467,r*.81,.025);
   sides(s=>panel(black,s*r*.62,.431,r*.77,.062,.073,.06))
  }
  function crest(y,z,c=gold){
   panel(black,0,y,z,.217,.165,.043);
   star(0,y,z+.03,.074,c)
  }
  function eye(x,y,z){
   ball(black,x,y,z,.053,.075,.041);dot(x-.009,y+.016,z+.019,.018)
  }
  function brim(c,r=.58,depth=.94){
   form(black,[[.3,.18],[.285,r-.028],[.302,r],[.336,r],[.34,.26]],depth);
   form(c,[[.314,r-.002],[.329,r+.005],[.351,r-.024],[.375,.21]],depth)
  }
  function seam(c,y,r,depth=1){
   arc(c,ringPts(20,t=>[r*Math.sin(t),y,depth*r*Math.cos(t)]),.009,true)
  }
  function tabs(y,z){
   panel(black,0,y,z,.19,.084,.036);
   for(let i=-1;i<=1;i++)panel(i===1?orange:white,i*.045,y,z+.02,.022,.05,.016,-.39)
  }
  switch(id){
   case 0: // Pressure-sealed cat headset with an inset acoustic baffle.
    sides(s=>{
     const ear=(c,w,h,z,d)=>cut(c,[[-w*.53,0],[-w*.33,h*.46],[0,h],[w*.17,h*.97],[w*.46,h*.32],[w*.53,0]],d,s*.264,.286,z,-s*.29,0,-s*.13);
     ear(black,.342,.388,0,.207);ear(white,.287,.355,.052,.151);
     ear(0x2d314b,.211,.288,.1,.11);ear(orange,.144,.219,.142,.07);
     for(let j=0;j<3;j++)panel(black,s*(.298+j*.009),.4+.033*j,.187,.093-.02*j,.014,.014,-s*.3);
     panel(grey,s*.386,.33,0,.147,.082,.282,-s*.28);
     dot(s*.4,.333,.143,.042,black)
    });
    rim(gold,-.456,.401,.074,.068,.014,.14,-.4);break;
   case 1:
    mount(.235);band(navy,.513,.16,.1);
    arc(black,[[0,.53,0],[.216,.59,0],[.286,.82,0]],.031);
    arc(grey,[[.286,.82,0],[.3,.895,0]],.018);
    dot(.306,.919,0,.139,orange);dot(.286,.948,.04,.04);
    sides(s=>{panel(black,s*.352,.399,0,.129,.255,.145,-s*.29);panel(cyan,s*.37,.444,.072,.04,.13,.026,-s*.29)});
    tabs(.512,.157);break;
   case 2:{
    // Bent peak, stitched six-panel crown and underside.
    const peak=[[-.45,-.06],[-.454,.137],[-.395,.285],[-.24,.37],[.24,.37],[.395,.285],[.454,.137],[.45,-.06]];
    cut(black,peak,.065,0,.306,.266,0,pi/2+.12);
    cut(orange,peak,.032,0,.336,.268,0,pi/2+.12);
    arc(white,[[-.423,.323,.41],[-.352,.301,.537],[0,.307,.618],[.352,.301,.537],[.423,.323,.41]],.008);
    band(navy,.319,.503,.118,.925);
    form(blue,[[.332,.498],[.407,.495],[.503,.441],[.588,.32],[.647,.169],[.655,0]],.925,0,0,6,.02);
    for(let i=0;i<6;i++){const t=(i+.5)*pi/3;
     arc(navy,[[.49,.349],[.451,.474],[.322,.582],[.171,.639],[0,.66]].map(([r,y])=>[r*Math.sin(t),y,.925*r*Math.cos(t)]),.009)}
    band(orange,.66,.063,.056);crest(.469,.448,white);break}
   case 3:
    kit('bear',0xa8522e,0,.468,0,1.11,.548,.99);
    sides(s=>{ball(black,s*.352,.658,0,.305,.293,.21);ball(0xff9a78,s*.355,.666,.05,.202,.187,.155)});
    ball(0xf5be81,0,.46,.47,.248,.139,.121);ball(black,0,.487,.524,.102,.075,.038);break;
   case 4:
    form(0xe66a36,[[.32,.48],[.492,.483],[.618,.399],[.71,.206],[.739,0]],.93,0,0,16,.032);
    form(navy,[[.264,.409],[.297,.526],[.435,.528],[.465,.483]],.93,0,0,26,.023);
    seam(orange,.313,.53,.93);tabs(.39,.492);
    dot(0,.792,0,.213,white);for(let j=0;j<7;j++)dot(.079*Math.cos(j*.9),.798,.079*Math.sin(j*.9),.098,white);break;
   case 5:
    sides(s=>{
     const path=[[-.091,0],[-.133,.35],[-.104,.557],[-.051,.632],[.048,.641],[.11,.54],[.121,.39],[.081,0]];
     const a=-s*(s===1?.28:.145);
     cut(black,path,.142,s*.222,.308,0,a);
     cut(white,path,.101,s*.222,.31,.05,a);
     cut(s<0?pink:cyan,[[-.058,.119],[-.067,.466],[0,.578],[.058,.465],[.047,.122]],.039,s*.222,.31,.105,a);
     ball(navy,s*.235,.381,.013,.257,.16,.266);dot(s*.232,.393,.144,.073,gold)
    });break;
   case 6:
    band(black,.377,.413,.143,.94);band(gold,.434,.426,.148,.94);
    for(let i=0;i<8;i++){
     const t=i*pi/4,x=Math.sin(t),z=Math.cos(t),height=i%2?.627:.755;
     arc(gold,[[.353*x,.44,.34*z],[.412*x,.559,.396*z],[.453*x,height,.433*z]],.045);
     dot(.453*x,height,.433*z,.102,white);
     panel(black,.427*x,.458,.407*z,.122,.122,.026,pi/4,0,t);
     dot(.446*x,.457,.426*z,.096,i%2?cyan:red)
    }
    form(0xab2047,[[.451,.358],[.561,.286],[.633,.123],[.642,0]],.96,0,0,8,.036);break;
   case 7:
    brim(navy,.564);form(black,[[.33,.362],[.49,.335],[.774,.383],[.847,.421],[.86,.411],[.86,0]],.928);
    band(0xb3204b,.458,.365,.134,.925);seam(gold,.404,.366,.925);seam(grey,.839,.418,.925);
    panel(gold,0,.464,.344,.188,.126,.046);panel(black,0,.464,.368,.118,.069,.021);
    cut(white,[[0,0],[-.166,.153],[-.196,.384],[-.04,.25],[.015,.09]],.046,-.313,.515,.219,.14);break;
   case 8:
    kit('witch',plum,0,.62,0,1.368,.788,1.286);
    band(black,.414,.384,.092,.93);
    rim(gold,.045,.459,.361,.09,.022);star(.045,.459,.367,.065);
    star(-.137,.669,.286,.066,white);star(.144,.576,.306,.047,white);break;
   case 9:
    band(black,.311,.466,.101,.917);
    form(red,[[.313,.432],[.348,.493,-.036,.027],[.413,.536,-.068,.049],[.537,.431,-.099,.044],[.571,.128,-.065,.016],[.58,0]],.85,0,0,6,.017);
    dot(-.098,.592,0,.091,black);kit('insignia',gold,.184,.422,.394,.232,.224,.061,-.13);star(.185,.425,.431,.062);break;
   case 10:
    band(white,.458,.367,.267,.918);band(red,.394,.377,.072,.92);
    for(let j=0;j<7;j++){const t=j*pi*2/7;ball(white,.301*Math.sin(t),.675+.032*Math.sin(t*2),.272*Math.cos(t),.423,.417,.415)}
    ball(white,0,.793,0,.614,.372,.598);tabs(.46,.351);break;
   case 11:
    form(0xe89832,[[.26,.198],[.271,.61],[.298,.689],[.34,.677],[.36,.397],[.581,.353],[.64,.243],[.649,0]],.957,0,0,14,.012);
    for(let j=0;j<4;j++)seam(0xffcf72,.327+j*.01,.657-.059*j,.956);
    band(0xe93628,.419,.399,.112,.947);star(-.154,.423,.365,.085,white);break;
   case 12:
   case 15:{
    band(black,.404,.252,.075);form(0xdc6940,[[.39,.193],[.577,.25],[.611,.246],[.61,0]]);
    band(0xffb15f,.572,.27,.068);band(0x482941,.612,.216,.034);tabs(.493,.22);
    if(id===12){
     arc(green,[[0,.618,0],[-.04,.739,0],[.02,.839,0]],.029);
     sides(s=>{
      const pts=[[0,0],[s*.17,.148],[s*.386,.165],[s*.316,.04],[s*.176,-.041]];
      cut(s>0?green:lime,pts,.095,-.012,.762,0,s*.12);
      arc(0x11775b,[[0,.768,.046],[s*.145,.824,.061],[s*.319,.934,.05]],.012)
     })
    }else{
     form(green,[[.603,.108],[.88,.132],[.956,.084],[.977,0]],1,0,0,7,.088);
     sides(s=>{arc(green,[[s*.081,.694,0],[s*.213,.727,0],[s*.218,.84,0]],.059);eye(.058*s,.791,.113)});
     for(let i=0;i<5;i++)dot(.073+.054*Math.sin(i*1.257),.963+.054*Math.cos(i*1.257),.026,.081,pink);
     dot(.073,.963,.069,.067,gold)
    }break}
   case 13:
    band(0x177550,.387,.436,.064,.929);
    for(let j=0;j<10;j++){
     const a=j*pi/5,x=.417*Math.sin(a),z=.392*Math.cos(a),y=.507-.132*Math.sin(a)**2;
     ball(green,x,y-.082,z,.23,.095,.186,a);
     for(let k=0;k<5;k++){
      const q=k*1.257;
      ball([pink,white,orange,white][j%4],x+.078*Math.sin(q)*Math.cos(a),y+.078*Math.cos(q),z-.078*Math.sin(q)*Math.sin(a),.114,.139,.104,-q)
     }
     dot(x+.057*Math.sin(a),y,z+.057*Math.cos(a),.125,gold)
    }break;
   case 14:
    band(white,.486,.233,.212);sides(s=>eye(s*.09,.472,.213));
    form(0xc92937,[[.532,.228],[.529,.485],[.58,.588],[.684,.552],[.827,.391],[.901,.17],[.913,0]],.926);
    seam(0xffc38b,.542,.515,.926);
    for(let i=0;i<7;i++){const a=i*2*pi/7;
     ball(white,.494*Math.sin(a),.72,.462*Math.cos(a),.198,.164,.055,0,-.64,a)}
    ball(white,-.08,.894,.089,.23,.062,.18);break;
   case 16:
    band(0x8a4825,.408,.321,.094);seam(gold,.441,.325);
    ball(gold,0,.674,0,.613,.557,.593);sides(s=>{
     eye(s*.11,.71,.278);ball(0xff7944,s*.168,.639,.242,.08,.039,.025);
     ball(0xffcf47,s*.281,.61,0,.179,.172,.262,-s*.32)
    });
    ball(orange,0,.631,.312,.181,.083,.127);ball(0xe58b19,.026,.944,0,.081,.153,.08,-.57);
    arc(black,[[-.309,.649,0],[-.276,.862,0],[0,.985,0],[.276,.862,0],[.309,.649,0]],.026);
    sides(s=>ball(navy,.298*s,.681,0,.112,.211,.226));break;
   case 17:
    mount(.29);band(cyan,.489,.228,.036);
    ball(orange,.049,.697,0,.722,.438,.413);
    for(const a of [-.131,.127])ball(white,a,.697,0,.113,.426,.417,-.18);
    sides(s=>{
     ball(white,.249,.731,.153*s,.128,.137,.085);dot(.27,.736,.197*s,.071,black);
     cut(0xff9224,[[0,0],[-.187,-.131],[-.208,.014],[-.067,.081]],.064,.026,.657,s*.193,-.14)
    });
    cut(red,[[0,.055],[-.244,.186],[-.205,.022],[-.264,-.19],[.027,-.064]],.092,-.253,.705,0);
    cut(red,[[0,0],[-.261,.028],[-.189,.179],[-.059,.122]],.066,.077,.851,0);break;
   case 18:
    band(navy,.382,.446,.115,.955);
    form(blue,[[.424,.446],[.534,.358],[.597,.176],[.613,0]],.955,0,0,6,.018);
    band(black,.677,.036,.19);band(gold,.63,.102,.087);tabs(.391,.433);break;
   case 19:
    mount(.207);arc(grey,[[0,.458,0],[0,.56,0]],.029);
    ball(0x9070ff,0,.743,0,.556,.537,.556);
    band(0xe2a1ff,.746,.28,.045);
    rim(gold,0,.729,0,.447,.035,1.25,0,.36);rim(white,0,.729,0,.528,.011,1.25,0,.36);
    star(-.225,.842,.178,.067);break;
   case 20:
    mount(.281);band(navy,.548,.129,.154);
    ball(black,0,.712,0,.794,.165,.616,.456);ball(white,0,.745,0,.762,.158,.59,.456);
    ball(cyan,-.018,.777,0,.587,.117,.455,.456);
    arc(navy,[[0,.774,0],[-.106,.978,0]],.018);
    dot(-.109,.978,0,.12,red);tabs(.554,.147);break;
   case 21:
    brim(0xffa314,.522);
    form(gold,[[.322,.479],[.489,.451],[.623,.316],[.669,0]],.951);
    for(const x of [-.158,0,.158])arc(0xffc545,[[x,.455,.359],[x,.624,.219],[x,.667,0],[x,.624,-.219],[x,.455,-.359]],.035);
    band(black,.388,.495,.087,.94);ball(navy,0,.448,.448,.244,.255,.152);
    rim(grey,0,.452,.516,.098,.018);ball(lime,0,.452,.516,.158,.158,.056);break;
   case 22:
    band(black,.328,.523,.135,.962);band(orange,.338,.527,.038,.963);
    sides(s=>{
     const x=.213*s;
     ball(navy,x,.364,.408,.443,.407,.22);
     rim(orange,x,.376,.49,.168,.024,0,s*.113);
     ball(0x175283,x,.38,.495,.315,.311,.13);
     ball(cyan,x-.024,.427,.527,.243,.162,.057,.26);
     ball(white,x-.063,.46,.541,.116,.043,.047,.31)
    });
    panel(grey,0,.367,.473,.087,.094,.079);break;
   case 23:
    mount(.32);kit('beacon',red,0,.649,0,.567,.561,.567);
    ball(red,0,.618,0,.447,.366,.447);band(0xffb127,.618,.231,.046);
    ball(white,-.092,.675,.19,.043,.125,.03,-.152);break;
   case 24:
   case 27:
    if(id===27)kit('viking',grey,0,.521,0,1.388,.67,1.016);
    else sides(s=>{
     const profile=[[.299,.116],[.395,.14,.032*s],[.517,.094,.129*s],[.693,.058,.134*s],[.811,.007,.054*s]];
     form(0xbe1d38,profile,1,s*.261);band(black,.376,.163,.092,1,s*.289);band(gold,.429,.147,.042,1,s*.31)
    });
    crest(id===27?.47:.381,.433,id===27?gold:red);break;
   case 25:
    rim(gold,0,.819,0,.446,.042,1.303);rim(white,0,.816,0,.377,.013,1.303);
    sides(s=>{
     for(let i=0;i<3;i++){
      const a=(.36+i*.292)*s;
      cut(i===1?0xccdcfa:white,[[0,0],[s*.176,-.058],[s*.395,.033],[s*.507,.172],[s*.23,.129]],.073,s*.312,.237+i*.04,.02+i*.035,a)
     }
     dot(s*.392,.34,.123,.162,gold)
    });break;
   case 26:
    arc(black,[[0,.277,-.356],[0,.409,0],[0,.28,.354]],.115);
    for(let j=-2;j<=2;j++){
     const y=.391-.027*j*j;
     form(j%2?pink:red,[[y,.101],[y+.167,.122],[y+.345,.065],[y+.48,0]],.756,0,j*.159)
    }
    tabs(.346,.455);break;
   case 28:
    sides(s=>{
     cut(0xae2457,[[0,0],[s*.149,-.182],[s*.264,-.17],[s*.229,-.059],[s*.345,-.033],[s*.141,.143]],.078,s*.035,.453,.231);
     const loop=[[0,-.045],[s*.235,-.15],[s*.361,-.121],[s*.391,.139],[s*.309,.192],[s*.171,.167],[0,.035]];
     cut(pink,loop,.174,s*.029,.558,.191,s*.24,0,0,.026);
     arc(0xdb2d63,[[s*.07,.556,.287],[s*.22,.631,.29],[s*.357,.62,.291]],.018)
    });
    ball(red,0,.551,.253,.237,.247,.199);star(0,.551,.354,.085);break;
   case 29:
    ball(white,0,.584,0,.525,.425,.495);ball(white,0,.844,0,.395,.357,.38);
    band(red,.711,.24,.076);panel(red,.124,.636,.208,.074,.199,.051,.25);
    sides(s=>{eye(.077*s,.878,.173);dot(s*.121,.824,.147,.041,pink)});
    ball(orange,0,.819,.207,.071,.065,.131);band(black,1.003,.235,.047);
    band(navy,1.066,.151,.112);band(gold,1.034,.154,.026);break
  }
 });
 if(id===18||id===19){
  const motor=new THREE.Group();gear.add(motor);rotors.push(motor);
  motor.position.y=id===18?.777:.742;
  fixture('motor'+id,motor,armor,({oval,cut})=>{
   if(id===19){oval(white,.432,.155,0,.114,.114,.114);return}
   sides(s=>cut(s>0?red:cyan,[[0,0],[.184,.105],[.493,.089],[.566,.026],[.522,-.058],[.13,-.066]],.051,0,0,0,0,pi/2,s>0?0:pi));
   oval(gold,0,.03,0,.179,.147,.179)
  })
 }
}

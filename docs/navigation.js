// The large map uses the same room and corridor rectangles as the collision grid.
// Room geometry stays fixed while progress and positions change independently.
function stationPlan(canvas,rooms,corridors,width,height,colors,onSelect){
 const ctx=canvas.getContext('2d');
 let pins=[];
 canvas.addEventListener('click',e=>{
  const r=canvas.getBoundingClientRect();
  let candidate,best=24;
  for(const pin of pins){
   const d=Math.hypot(e.clientX-r.left-pin.x,e.clientY-r.top-pin.y);
   if(d<best){best=d;candidate=pin}
  }
  if(candidate)onSelect(candidate.index)
 });
 const names=['展望','武器庫','上部機関','原子炉','監視','医務室','電気室','下部機関','倉庫','管理室','通信室','酸素','ナビ','シールド'];
 function paint(me,route,targets,vents,t,site,palette=colors,cameras,lock){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(w<1||h<1)return;
  const dpr=Math.min(2,devicePixelRatio||1);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);
  ctx.lineCap='round';ctx.lineJoin='round';
  const scale=Math.min((w-20)/width,(h-20)/height),dx=(w-width*scale)/2,dy=(h-height*scale)/2;
  const X=x=>dx+x*scale,Z=z=>dy+z*scale;
  const lime='#c2ff27',alert='#ff8650',dark='#101217';
  const tone=route.target?.fix?alert:lime;
  function trace(x,y,w,h,r,fill,outline,lineWidth=1){
   ctx.beginPath();ctx.roundRect(x,y,w,h,r);
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   if(outline){ctx.lineWidth=lineWidth;ctx.strokeStyle=outline;ctx.stroke()}
  }
  function dot(x,y,r,c){
   ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
  }
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const [l,u,r,b] of corridors)trace(X(l),Z(u),(r-l)*scale,(b-u)*scale,1,'#454954','#82838b');
  for(const [l,u,r,b] of transitTiles(site)){
   const tint=site.gates?'#75e4ff':'#ffaf68';
   trace(X(l),Z(u),(r-l)*scale,(b-u)*scale,1,tint+'88',tint);
   const horizontal=r-l>b-u;
   for(let k=1;k<Math.max(r-l,b-u);k+=1.35){
    dot(X(horizontal?l+k:(r+l)/2),Z(horizontal?(b+u)/2:u+k),1.2,tint)
   }
  }
  if(site===STAGES.orbit)for(const [x,z] of cameras)dot(X(x),Z(z),3.4,lime);
  const labels=[];
  const loc=route.target;
  rooms.forEach(([name,l,u,r,b],i)=>{
   const x=X(l),y=Z(u),sw=(r-l)*scale,sh=(b-u)*scale;
   const primary=loc&&loc.x>=l&&loc.x<r&&loc.z>=u&&loc.z<b;
   const tint=primary?tone:palette[i];
   trace(x,y+3,sw,sh,scale*.7,'#090a0c');
   trace(x,y,sw,sh,scale*.7,'#1b1e26',tint,primary?3:1.25);
   trace(x,y,sw,sh,scale*.7,tint+(primary?'52':'22'));
   trace(x+sw*.32,y-1,sw*.36,3,1,tint);
   const label=scale>9?name:names[i];
   const sz=Math.min(16,Math.max(10,scale*1.22));
   labels.push([label,x+sw/2,y+sh/2,sz,sw-4]);
  });
  if(loc){
   ctx.beginPath();ctx.moveTo(X(me.x),Z(me.z));
   for(const p of route.points)ctx.lineTo(X(p.x),Z(p.z));
   ctx.lineWidth=7;ctx.strokeStyle=dark;ctx.stroke();
   ctx.lineWidth=4;ctx.strokeStyle=tone;ctx.stroke();
   ctx.setLineDash([3,15]);ctx.lineDashOffset=-t*21;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.setLineDash([])
  }
  chartShutters(ctx,X,Z,site,lock);
  for(const v of vents)trace(X(v.x)-4,Z(v.z)-3,8,6,1,'#321a1a','#ff8891');
  const radius=Math.max(9,Math.min(15,scale*1.7));
  pins=targets.map(g=>({...g,x:X(g.x),y:Z(g.z)}));
  const mx=X(me.x),my=Z(me.z);
  for(const [label,x,y,sz,span] of labels){
   ctx.font='900 '+sz+'px ZenShip,sans-serif';
   const half=Math.min(ctx.measureText(label).width,span)/2;
   const free=k=>![...pins,{x:mx,y:my}].some(p=>Math.abs(p.x-x)<half+radius&&Math.abs(p.y-k)<radius+sz*.55);
   const baseline=[y,y+sz*1.38,y-sz*1.38,y+sz*2,y-sz*2].find(free)??y;
   ctx.strokeStyle=dark;ctx.lineWidth=3;ctx.strokeText(label,x,baseline,span);
   ctx.fillStyle='#fafaf8';ctx.fillText(label,x,baseline,span)
  }
  for(const pin of pins){
   const {x,y,index,fix}=pin,selected=fix?loc?.id===pin.id:loc?.index===index;
   const tint=fix?alert:selected?lime:'#f8ce54';
   if(selected)dot(x,y,radius+5+Math.cos(t*4),tint+'44');
   dot(x,y,radius+2,dark);dot(x,y,radius,tint);
   ctx.fillStyle=dark;ctx.font='900 '+(radius*1.42)+'px Flight,ZenShip,sans-serif';
   ctx.fillText(fix?'!':index+1,x,y+.5)
  }
  ctx.save();ctx.translate(mx,my);ctx.rotate(-me.yaw);
  const r=Math.max(7,radius*.78);
  dot(0,0,r+5,'#0e111bdd');
  ctx.beginPath();ctx.moveTo(0,r+2);ctx.lineTo(-r,-r*.86);ctx.lineTo(0,-r*.52);ctx.lineTo(r,-r*.86);ctx.closePath();
  ctx.fillStyle=me.color;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='white';ctx.stroke();ctx.restore()
 }
 return paint
}

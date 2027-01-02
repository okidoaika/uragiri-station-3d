// Drive the same sweep and pathfinder as the browser, without a renderer.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert');
const html=fs.readFileSync('docs/index.html','utf8');
const env={assert,console,THREE:require('../docs/lib/three.min.js')};
vm.runInNewContext(fs.readFileSync('docs/sites.js','utf8')+'\n'+
 fs.readFileSync('docs/hangar.js','utf8')+'\n'+
 html.slice(html.indexOf('const W=64'),html.indexOf('const cv='))+'\n('+exercise+')()',env);
function exercise(){
 for(const site of Object.values(STAGES)){
  const offsets=translateStage(site,sitesBase,ROOMS,CORR,anchors,CAMS);
  raster(site,offsets);
  let impacts=0,diagonals=0,routes=0;
  const terminals=[...facesByKey.values(),...repairBases.values()];
  assert.equal(terminals.length,46);
  const targets=[...ports,...CAMS];
  for(const {u,v,dx,dz} of terminals){
   assert(!canStand(u,v));
   assert(canStand(u+dx,v+dz));
   const me={x:u+dx,z:v+dz};
   slideBody(me,-dx*2,-dz*2);
   assert(canStand(me.x,me.z)&&Math.hypot(me.x-u,me.z-v)>=.79);
   targets.push([u+dx,v+dz])
  }
  for(const [x,z,t,,,,w] of site.fittings.slice(1)){
   assert(w>=4);
   const a=t*Math.PI/2;
   for(let j=.5-w/2;j<w/2;j++){
    const u=x+j*Math.cos(a),v=z-j*Math.sin(a);
    assert(!cell(u-.5*Math.sin(a),v-.5*Math.cos(a)),'display crosses door');
    assert(!canStand(u+.5*Math.sin(a),v+.5*Math.cos(a)))
   }
  }
  for(let i=0;i<pass.length;i++)if(pass[i]){
   const x=i%W+.5,z=(i>>6)+.5;
   assert(canStand(x,z));
   for(const [dx,dz] of DIRS){
    if(!walkCell(x+dx,z+dz)){
     const me={x,z};
     slideBody(me,dx,dz);
     assert(canStand(me.x,me.z));
     if(!dx||!dz){
      assert(!clearLine(x,z,x+dx*2,z+dz*2));
      assert(Math.hypot(me.x-x,me.z-z)<.21);
      impacts++
     }
    }else if(dx&&dz&&(!walkCell(x+dx,z)||!walkCell(x,z+dz))){
     assert(!clearLine(x,z,x+dx,z+dz));
     diagonals++
    }
   }
  }
  // Check every playable room against every destination, also under closure.
  for(const bay of [null,...site.locks]){
   raster(site);
   if(bay){
    const [l,t,r,b]=bay;
    for(let z=t;z<b;z++)for(let x=l;x<r;x++)grid[z*W+x]=pass[z*W+x]=0;
    const X=(l+r)/2,Z=(t+b)/2,wide=r-l>1;
    assert(!clearLine(X-!wide,Z-wide,X+!wide,Z+wide))
   }
   for(let room=0;room<ROOMS.length;room++){
    const start=room?roomC(room):{x:32.5,z:10.5};
    for(const [x,z] of targets){
     const p=astar(start.x,start.z,x,z);assert(p);
     let a=start;
     for(const b of smooth(p,a.x,a.z)){
      assert(clearLine(a.x,a.z,b.x,b.z),JSON.stringify([site.code,bay,room,a,b]));
      a=b
     }
     assert(Math.hypot(a.x-x,a.z-z)<.01);routes++
    }
   }
  }
  console.log(site.code,{impacts,diagonals,routes})
 }
 for(let x=-8;x<=8;x+=.1){
  const p=dockPoint(x,-9);
  assert(Math.abs(p.x)<=6&&p.z>=-2.38&&dockPoint(x,9).z<=3.8)
 }
}

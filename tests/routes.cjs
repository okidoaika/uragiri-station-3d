// Run the same raster and pathfinder as the game. One sample per room pair.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert');
const baseline=process.argv.includes('--baseline');
const read=p=>baseline?require('node:child_process').execFileSync('git',['show','39681c1:'+p],{encoding:'utf8'}):fs.readFileSync(p,'utf8');
const html=read('docs/index.html');
const stageCode=read('docs/sites.js');
const context={assert,console,THREE:require('../docs/lib/three.min.js')};
const stats=vm.runInNewContext(stageCode+'\n'+html.slice(html.indexOf('const W=64'),html.indexOf('const cv='))+'\n('+evaluate+')()',context);
console.log(JSON.stringify(stats));
function evaluate(){
 return Object.values(STAGES).map(site=>{
  const offsets=translateStage(site,sitesBase,ROOMS,CORR,anchors,CAMS);raster(site,offsets);
  const doors=ROOMS.map(([,l,t,r,b])=>{
   const out=[];
   for(const [d,s,e,line,h] of [['N',l,r,t,true],['S',l,r,b,true],['W',t,b,l,false],['E',t,b,r,false]]){
    const q=line+('NW'.includes(d)?-.5:.5);
    let start=null;
    for(let j=s;j<=e;j++){
     if(j<e&&(h?cell(j+.5,q):cell(q,j+.5))){start??=j;continue}
     if(start!=null){out.push([d,start,j,line]);start=null}
    }
   }return out
  });
  const nodes=ROOMS.map((_,i)=>i===0?{x:32.5,z:10.5}:roomC(i));
  let pairs=[],heat=new Array(W*H).fill(0);
  for(const [a,p] of nodes.entries())for(const [b,q] of nodes.entries())if(a<b){
   let x=p.x,z=p.z,dist=0,cost=0;
   const path=astar(x,z,q.x,q.z);assert(path,site.code+' '+a+' '+b);
   for(const v of path){
    heat[Math.floor(v.z)*W+Math.floor(v.x)]++;
    const len=Math.hypot(v.x-x,v.z-z);
    dist+=len;cost+=len/stagePace(site,v);x=v.x;z=v.z
   }
   pairs.push([a,b,+dist.toFixed(2),+(cost/4).toFixed(2)])
  }
  const locks=site.locks||[];
  const closedHeat=[];
  const detours=locks.map(([l,t,r,b])=>{
   for(let z=t;z<b;z++)for(let x=l;x<r;x++){
    assert.equal(rid[z*W+x],-1);assert(pass[z*W+x]);pass[z*W+x]=grid[z*W+x]=0
   }
   // Four-connected flood fill also rules out diagonal squeezing at corners.
   const seen=new Set([6*W+32]);
   for(const i of seen)for(const k of [i+W,i-W,i+1,i-1])if(pass[k])seen.add(k);
   assert.equal(seen.size,pass.reduce((a,b)=>a+b,0),site.code+' isolated tile');
   const transit=heat.map(()=>0);closedHeat.push(transit);
   const result=pairs.map(([a,b])=>{
    let {x,z}=nodes[a],cost=0;
    for(const v of astar(x,z,nodes[b].x,nodes[b].z)){
     transit[Math.floor(v.z)*W+Math.floor(v.x)]++;
     cost+=Math.hypot(v.x-x,v.z-z)/stagePace(site,v);x=v.x;z=v.z
    }
    return +(cost/4).toFixed(2)
   });
   raster(site);return result
  });
  if(locks.length){
   assert(doors.every(ds=>ds.length&&ds.every(([,a,b])=>b-a>=2&&b-a<=5)));
   assert.equal(locks.length,2);
   assert(detours.every(d=>d.some((sec,i)=>sec>pairs[i][3]+1)),site.code);
  }
  return {solids:typeof fixtures==='undefined'?[]:[...fixtures.keys()].filter(i=>fixtures[i]),locks,detours,closedHeat,lanes:site.lanes,gates:site.gates,name:site.code,rooms:ROOMS.map(r=>r.slice()),corr:CORR.slice(),doors,pairs,heat};
 })
}

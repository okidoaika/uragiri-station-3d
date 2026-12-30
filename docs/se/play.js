// One decoded sound sprite. The voice stream never goes through this bus.
function effects(context,output,enabled){
 const raw=fetch('se/kit.mp3').then(r=>r.arrayBuffer()).catch(()=>null);
 let pending,buffer,duck=0;
 function unlock(){
  const a=context();if(!a)return;
  pending??=raw.then(bytes=>bytes&&a.decodeAudioData(bytes)).then(b=>buffer=b).catch(()=>null);
  return a
 }
 addEventListener('pointerdown',unlock,{once:true});
 function play(id,n=1,pan=0){
  if(!enabled())return;
  const a=unlock();if(!a)return;
  if(!buffer){const start=performance.now();pending.then(b=>{if(b&&performance.now()-start<220)play(id,n,pan)});return}
  const [offset,duration]=cues[id],t=a.currentTime;
  if(['report','win','lose','done','zap','sab'].includes(id))duck=t+.45;
  let level=({step:.27,soft:.24,click:.65,tick:.62,msg:.52,alarm:.73})[id]??1;
  if(['vent','zap'].includes(id))level*=n;
  if(t<duck&&level<.7)level*=.36;
  const src=a.createBufferSource(),g=a.createGain(),filter=a.createBiquadFilter();
  src.buffer=buffer;
  const rate=(.975+Math.random()*.05)*(id==='tick'?1+.023*(n%6):id==='tone'?.86+n*.09:1);
  src.playbackRate.value=rate;filter.frequency.value=9000+Math.random()*4500;
  g.gain.value=level*(.92+.08*Math.random());
  src.connect(filter).connect(g);
  if(pan&&a.createStereoPanner){const p=a.createStereoPanner();p.pan.value=pan;g.connect(p).connect(output())}
  else g.connect(output());
  src.start(t,offset,duration)
 }
 return Object.fromEntries(Object.keys(cues).map(id=>[id,(...args)=>play(id,...args)]))
}

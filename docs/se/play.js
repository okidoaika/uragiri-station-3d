// One decoded effects bus. Voice keeps its own gain and is never ducked.
const effectsUrl=new URL('kit.mp3?v=8',document.currentScript.src);
function effects(context,output,enabled,preview=false){
 const raw=fetch(effectsUrl).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
 const last=new Map();
 const spacing={click:.04,tick:.042,vote:.09,msg:.08,wrong:.105,wipe:.093,jet:.07,lock:.4};
 const foreground=new Set(['report','meeting','win','lose','done','stage','fix','strike','down','sab','trigger']);
 const background=new Set(['soft','step','click','msg','alarm','vote','wipe']);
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
  const [offset,duration,,gain]=cues[id],t=a.currentTime;
  if(!preview&&t-last.get(id)<spacing[id])return;
  last.set(id,t);
  if(foreground.has(id))duck=Math.max(duck,t+Math.min(duration,.7));
  let level=gain;
  if(id==='vent'||id==='zap')level*=n;
  if(id==='alarm'&&!n)level*=.67;
  if(!preview&&t<duck&&background.has(id))level*=.32;
  const src=a.createBufferSource(),g=a.createGain(),filter=a.createBiquadFilter();
  src.buffer=buffer;
  // Memory pads keep a consistent pitch per symbol.
  const variance=.984+Math.random()*.032;
  const rate=id==='tone'?.87+n*.085:variance*(id==='tick'?1+.022*(n%6):1);
  src.playbackRate.value=rate;filter.frequency.value=10300+Math.random()*2900;
  g.gain.value=level*(.94+.06*Math.random());
  src.connect(filter).connect(g);
  if(pan&&a.createStereoPanner){const p=a.createStereoPanner();p.pan.value=pan;g.connect(p).connect(output())}
  else g.connect(output());
  src.start(t,offset,duration);
  return src
 }
 return Object.fromEntries(Object.keys(cues).map(id=>[id,(...args)=>play(id,...args)]))
}

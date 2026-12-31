// Do not cancel pointer/touch events. The game needs their complete press durations.
for(const type of ['selectstart','dragstart','contextmenu']){
 document.addEventListener(type,event=>{
  const el=event.target;
  if(!(el instanceof Element)||el.closest('input:not([type=range]),textarea,select,[contenteditable=true]'))return;
  if(type==='contextmenu'&&event.pointerType==='mouse'&&el.closest('a'))return;
  event.preventDefault()
 },true)
}

// Timing in milliseconds. Only presentation is delayed, never scoring or transport.
const cadence={
 still:()=>document.documentElement.hasAttribute('data-still')||matchMedia('(prefers-reduced-motion: reduce)').matches,
 cut(enterOnly=false){
  if(this.still()||!document.body.animate)return;
  const veil=document.createElement('div');
  veil.className='sceneVeil';veil.ariaHidden='true';
  document.body.append(veil);
  const frames=enterOnly?[{opacity:.95},{opacity:0}]:[{opacity:0},{opacity:.94,offset:.28},{opacity:.94,offset:.42},{opacity:0}];
  const a=veil.animate(frames,{duration:enterOnly?300:410,easing:'ease-in-out'});
  a.onfinish=a.oncancel=()=>veil.remove()
 },
 clear(panel,alive,impact,settle){
  const reduced=this.still();
  panel.classList.add('sealing');
  const screen=panel.querySelector('#tbody');
  if(screen)screen.inert=true;
  const pause=reduced?0:340;
  setTimeout(()=>{
   if(!alive())return;
   panel.classList.remove('sealing');
   panel.classList.add('ok');
   setTimeout(()=>{if(alive())impact()},reduced?0:132);
   if(settle)setTimeout(()=>{if(alive())settle()},reduced?0:230)
  },pause)
 }
};
addEventListener('pageshow',()=>cadence.cut(true));

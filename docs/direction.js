// A single transient marker. New input supersedes pending guidance.
const direction=(()=>{
 let wire,scheduled,marker,mask,previous;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const still=()=>reduced.matches||document.documentElement.hasAttribute('data-still');
 function clear(){
  wire?.remove();wire=null;
  document.querySelector('#mVote.receiving')?.classList.remove('receiving');
  cancelAnimationFrame(scheduled);
  marker?.remove();marker=null;
  mask?.cancel();mask=null
 }
 function cue(target,tone='',heading=false){
  clear();
  if(still())return;
  scheduled=requestAnimationFrame(()=>{
   const el=typeof target==='string'?document.querySelector(target):target;
   if(!el?.isConnected||still()||!el.getClientRects().length)return;
   const r=el.getBoundingClientRect();
   if(!r.width||r.y<0||r.bottom>innerHeight||getComputedStyle(el).visibility==='hidden')return;
   const modal=el.closest('dialog[open]');
   if(heading||modal){
    // Native dialogs occupy the top layer. Keep the accent inside their surface.
    mask=el.animate(heading?[
     {clipPath:'polygon(0 0,14% 0,0 100%,0 100%)'},
     {clipPath:'polygon(0 0,116% 0,100% 100%,0 100%)'}
    ]:[{boxShadow:'inset 0 -1px #bfff2700'},{boxShadow:'inset 0 -5px #bfff27',offset:.47},{boxShadow:'inset 0 -2px #bfff2700'}],
    {duration:heading?245:335,easing:'cubic-bezier(.22,1,.36,1)'});
    return
   }
   const ink=marker=document.createElement('div');
   const x=r.left+r.width/2;
   const reverse=r.right>innerWidth-24||r.left>24&&previous!=null&&previous>x+10;
   previous=x;
   ink.className='focusInk '+tone+(reverse?' left':'')+(r.width<1.32*r.height?' round':'');
   ink.setAttribute('aria-hidden','true');
   Object.assign(ink.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
   ink.innerHTML='<i></i><b></b><u></u><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="22"/></svg>';
   ink.onanimationend=e=>{if(e.target===ink)ink.remove()};
   document.body.append(ink);
   setTimeout(()=>ink.remove(),520)
  })
 }
 const next={
  title:'#bSolo',lobby:'#lStart:enabled',rules:'#rules h2',set:'#set header b',task:'#tTitle',
  map:'#routeBoard header',splash:'#splash b',meet:'#mTitle',
  eject:'#ejT',result:'#result h2',menu:'#mRes',school:'#schoolHeading'
 };
 // A ballot originates at the chosen player. Never move a hit target.
 function vote(card,button){
  clear();
  if(still()||button.disabled)return;
  const r=card.getBoundingClientRect(),b=button.getBoundingClientRect();
  if(!b.width||r.bottom>innerHeight||r.top<0)return;
  const x=r.left+r.width*.5,y=r.bottom,u=b.left+b.width*.5,v=b.top;
  if(v<=y)return cue(button);
  const svg=wire=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.classList.add('voteWire');svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('pathLength','100');
  path.setAttribute('d',`M${x} ${y} Q${x} ${v} ${u} ${v}`);
  svg.append(path,path.cloneNode());
  document.body.append(svg);
  button.classList.add('receiving');
  button.addEventListener('animationend',()=>button.classList.remove('receiving'),{once:true});
  path.onanimationend=()=>{svg.remove();if(wire===svg)wire=null}
 }
 function identify(panel){
  const title=panel.querySelector('h2');
  title.classList.add('orbitID');
  title.insertAdjacentHTML('afterbegin',`<svg viewBox="0 0 420 135" preserveAspectRatio="none" aria-hidden="true">
   <g transform="rotate(-7 210 67)">
    <ellipse class="track" cx="210" cy="67" rx="193" ry="50"/>
    <ellipse class="wake" cx="210" cy="67" rx="193" ry="50" pathLength="100"/>
    <circle class="orb" cx="403" cy="67" r="5"/>
    <path class="orb" d="M44 79l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/>
    <path class="disc" d="M68 20H356L342 110H54Z"/>
   </g></svg>`);
  panel.querySelectorAll('.who .pod').forEach((el,i)=>el.style.setProperty('--unit',i))
 }
 function enter(id){
  previous=null;
  if(next[id])cue(next[id],id==='splash'?'warn':'',!['title','lobby','menu'].includes(id));
  else clear()
 }
 const interactive='button:not(:disabled),a.play,.card,[data-station],.pill';
 document.addEventListener('pointerdown',e=>{
  const el=e.target.closest(interactive);
  if(el&&!el.closest('.machine,#lcols,#pcols'))cue(el)
 },true);
 document.addEventListener('focusin',e=>{
  if(e.target.matches(interactive)&&e.target.matches(':focus-visible'))cue(e.target,'cool')
 });
 document.addEventListener('scroll',clear,true);
 window.addEventListener('resize',clear);
 reduced.addEventListener?.('change',clear);
 return {cue,enter,clear,vote,identify}
})();

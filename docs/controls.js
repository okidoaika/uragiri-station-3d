// Do not cancel pointer/touch events. The game needs their complete press durations.
for(const type of ['selectstart','dragstart','contextmenu']){
 document.addEventListener(type,event=>{
  const el=event.target;
  if(!(el instanceof Element)||el.closest('input:not([type=range]),textarea,select,[contenteditable=true]'))return;
  if(type==='contextmenu'&&event.pointerType==='mouse'&&el.closest('a'))return;
  event.preventDefault()
 },true)
}
